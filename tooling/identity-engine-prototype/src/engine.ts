import { createHash, randomBytes, randomUUID } from "node:crypto";

import type {
  CeremonyPurpose,
  CeremonyRecord,
  JsonObject,
  PrototypePrincipal,
  PrototypeSession,
  StoredCredential,
  WebAuthnAdapter,
  WitnessReceipt,
} from "./types.ts";

export type PrototypeErrorCode =
  | "invalid_request"
  | "session_required"
  | "session_expired"
  | "registration_forbidden"
  | "ceremony_not_found"
  | "ceremony_mismatch"
  | "ceremony_expired"
  | "ceremony_replayed"
  | "verification_failed"
  | "credential_conflict"
  | "credential_not_found";

export class PrototypeError extends Error {
  readonly code: PrototypeErrorCode;
  readonly status: number;

  constructor(
    code: PrototypeErrorCode,
    status: number,
    message: string,
  ) {
    super(message);
    this.name = "PrototypeError";
    this.code = code;
    this.status = status;
  }
}

export interface IdentityEngineOptions {
  rpName: string;
  rpID: string;
  origin: string;
  challengeTtlMs: number;
  sessionTtlMs: number;
  adapter: WebAuthnAdapter;
  principal?: PrototypePrincipal;
  now?: () => number;
  idFactory?: () => string;
  receiptSalt?: Uint8Array;
  freshAuthenticationMs?: number;
}

const defaultPrincipal: PrototypePrincipal = Object.freeze({
  id: "prototype:principal:local",
  tenantId: "prototype:tenant:localhost",
  userName: "local-prototype",
  displayName: "Local Prototype User",
  status: "active",
});

function challengeFromOptions(options: JsonObject): string {
  const challenge = options.challenge;
  if (typeof challenge !== "string" || challenge.length < 16) {
    throw new Error("WebAuthn adapter returned an invalid challenge");
  }
  return challenge;
}

function cloneCredential(credential: StoredCredential): StoredCredential {
  return {
    ...credential,
    publicKey: credential.publicKey.slice(),
    transports: [...credential.transports],
  };
}

export class IdentityEngine {
  readonly principal: PrototypePrincipal;

  readonly #sessions = new Map<string, PrototypeSession>();
  readonly #ceremonies = new Map<string, CeremonyRecord>();
  readonly #credentials = new Map<string, StoredCredential>();
  readonly #receipts: WitnessReceipt[] = [];
  readonly #adapter: WebAuthnAdapter;
  readonly #now: () => number;
  readonly #idFactory: () => string;
  readonly #receiptSalt: Uint8Array;
  readonly #rpName: string;
  readonly #rpID: string;
  readonly #origin: string;
  readonly #challengeTtlMs: number;
  readonly #sessionTtlMs: number;
  readonly #receiptLimit: number;
  readonly #freshAuthenticationMs: number;

  constructor(options: IdentityEngineOptions) {
    this.#adapter = options.adapter;
    this.#now = options.now ?? Date.now;
    this.#idFactory = options.idFactory ?? randomUUID;
    this.#receiptSalt = options.receiptSalt?.slice() ?? randomBytes(32);
    this.#rpName = options.rpName;
    this.#rpID = options.rpID;
    this.#origin = options.origin;
    this.#challengeTtlMs = options.challengeTtlMs;
    this.#sessionTtlMs = options.sessionTtlMs;
    this.#receiptLimit = 200;
    this.#freshAuthenticationMs = options.freshAuthenticationMs ?? 5 * 60_000;
    this.principal = Object.freeze({ ...(options.principal ?? defaultPrincipal) });
  }

  createLocalTestSession(): PrototypeSession {
    return this.#createSession("local-test", this.principal.id);
  }

  createAnonymousSession(): PrototypeSession {
    return this.#createSession("anonymous");
  }

  getSession(sessionId: string): PrototypeSession | undefined {
    const session = this.#sessions.get(sessionId);
    if (!session || session.revokedAt) return undefined;
    if (Date.parse(session.expiresAt) <= this.#now()) return undefined;
    return { ...session };
  }

  getSessionPrincipal(sessionId: string): PrototypePrincipal | undefined {
    const session = this.getSession(sessionId);
    return session?.principalId === this.principal.id ? this.principal : undefined;
  }

  logout(sessionId: string): void {
    const session = this.#sessions.get(sessionId);
    if (session && !session.revokedAt) {
      session.revokedAt = this.#isoNow();
    }
  }

  async beginRegistration(
    sessionId: string,
  ): Promise<{ ceremonyId: string; options: JsonObject }> {
    const session = this.#requireSession(sessionId);
    if (!this.#registrationAllowed(session)) {
      throw new PrototypeError(
        "registration_forbidden",
        403,
        "First-credential bootstrap or fresh prototype authentication is required",
      );
    }

    const options = await this.#adapter.generateRegistrationOptions({
      rpName: this.#rpName,
      rpID: this.#rpID,
      principal: this.principal,
      excludeCredentials: [...this.#credentials.values()]
        .filter(
          (credential) =>
            credential.principalId === this.principal.id &&
            credential.status === "active",
        )
        .map((credential) => ({
          id: credential.id,
          transports: [...credential.transports],
        })),
    });
    const ceremony = this.#createCeremony(
      "registration",
      challengeFromOptions(options),
      session.id,
      this.principal.id,
    );
    this.#recordReceipt("registration-options", "started", this.principal.id);
    return { ceremonyId: ceremony.id, options };
  }

  async finishRegistration(input: {
    sessionId: string;
    ceremonyId: string;
    response: unknown;
  }): Promise<StoredCredential> {
    const session = this.#requireSession(input.sessionId);
    if (!this.#registrationAllowed(session)) {
      throw new PrototypeError(
        "registration_forbidden",
        403,
        "First-credential bootstrap or fresh prototype authentication is required",
      );
    }
    const ceremony = this.#consumeCeremony(
      input.ceremonyId,
      "registration",
      input.sessionId,
    );

    let verification;
    try {
      verification = await this.#adapter.verifyRegistration({
        response: input.response,
        expectedChallenge: ceremony.challenge,
        expectedOrigin: this.#origin,
        expectedRPID: this.#rpID,
      });
    } catch {
      this.#recordReceipt(
        "registration-verification",
        "failed",
        this.principal.id,
        "verification_failed",
      );
      throw new PrototypeError(
        "verification_failed",
        400,
        "Registration could not be verified",
      );
    }

    if (!verification.verified || !verification.credential) {
      this.#recordReceipt(
        "registration-verification",
        "failed",
        this.principal.id,
        "verification_failed",
      );
      throw new PrototypeError(
        "verification_failed",
        400,
        "Registration could not be verified",
      );
    }
    if (this.#credentials.has(verification.credential.id)) {
      this.#recordReceipt(
        "registration-verification",
        "failed",
        this.principal.id,
        "credential_conflict",
      );
      throw new PrototypeError(
        "credential_conflict",
        409,
        "Credential is already registered",
      );
    }

    const credential: StoredCredential = {
      id: verification.credential.id,
      principalId: this.principal.id,
      publicKey: verification.credential.publicKey.slice(),
      counter: verification.credential.counter,
      transports: [...(verification.credential.transports ?? [])],
      deviceType: verification.credential.deviceType,
      backedUp: verification.credential.backedUp,
      status: "active",
      createdAt: this.#isoNow(),
    };
    this.#credentials.set(credential.id, credential);
    this.#recordReceipt(
      "registration-verification",
      "succeeded",
      this.principal.id,
    );
    return cloneCredential(credential);
  }

  async beginAuthentication(
    sessionId: string,
  ): Promise<{ ceremonyId: string; options: JsonObject }> {
    const session = this.#requireSession(sessionId);
    const options = await this.#adapter.generateAuthenticationOptions({
      rpID: this.#rpID,
    });
    const ceremony = this.#createCeremony(
      "authentication",
      challengeFromOptions(options),
      session.id,
    );
    this.#recordReceipt("authentication-options", "started");
    return { ceremonyId: ceremony.id, options };
  }

  async finishAuthentication(input: {
    sessionId: string;
    ceremonyId: string;
    response: unknown;
  }): Promise<{ credential: StoredCredential; session: PrototypeSession }> {
    this.#requireSession(input.sessionId);
    const ceremony = this.#consumeCeremony(
      input.ceremonyId,
      "authentication",
      input.sessionId,
    );
    const credentialId =
      this.#adapter.credentialIdFromAuthenticationResponse(input.response);
    const credential =
      credentialId === undefined ? undefined : this.#credentials.get(credentialId);

    if (!credential || credential.status !== "active") {
      this.#recordReceipt(
        "authentication-verification",
        "failed",
        undefined,
        "verification_failed",
      );
      throw new PrototypeError(
        "verification_failed",
        400,
        "Authentication could not be verified",
      );
    }

    let verification;
    try {
      verification = await this.#adapter.verifyAuthentication({
        response: input.response,
        expectedChallenge: ceremony.challenge,
        expectedOrigin: this.#origin,
        expectedRPID: this.#rpID,
        principal: this.principal,
        credential: cloneCredential(credential),
      });
    } catch {
      this.#recordReceipt(
        "authentication-verification",
        "failed",
        credential.principalId,
        "verification_failed",
      );
      throw new PrototypeError(
        "verification_failed",
        400,
        "Authentication could not be verified",
      );
    }

    if (!verification.verified || verification.newCounter === undefined) {
      this.#recordReceipt(
        "authentication-verification",
        "failed",
        credential.principalId,
        "verification_failed",
      );
      throw new PrototypeError(
        "verification_failed",
        400,
        "Authentication could not be verified",
      );
    }
    if (credential.status !== "active") {
      this.#recordReceipt(
        "authentication-verification",
        "failed",
        credential.principalId,
        "verification_failed",
      );
      throw new PrototypeError(
        "verification_failed",
        400,
        "Authentication could not be verified",
      );
    }
    if (
      verification.newCounter > 0 &&
      verification.newCounter <= credential.counter
    ) {
      this.#recordReceipt(
        "authentication-verification",
        "failed",
        credential.principalId,
        "verification_failed",
      );
      throw new PrototypeError(
        "verification_failed",
        400,
        "Authentication could not be verified",
      );
    }

    credential.counter = verification.newCounter;
    credential.lastUsedAt = this.#isoNow();
    this.logout(input.sessionId);
    const authenticatedSession = this.#createSession(
      "authenticated",
      credential.principalId,
      true,
      credential.id,
    );
    this.#recordReceipt(
      "authentication-verification",
      "succeeded",
      credential.principalId,
    );
    return {
      credential: cloneCredential(credential),
      session: authenticatedSession,
    };
  }

  listCredentials(sessionId: string): StoredCredential[] {
    const session = this.#requireSession(sessionId);
    if (session.principalId !== this.principal.id) {
      throw new PrototypeError(
        "session_required",
        401,
        "Prototype authentication is required",
      );
    }
    return [...this.#credentials.values()]
      .filter((credential) => credential.principalId === this.principal.id)
      .map(cloneCredential);
  }

  revokeCredential(sessionId: string, credentialId: string): StoredCredential {
    const session = this.#requireSession(sessionId);
    if (
      session.principalId !== this.principal.id ||
      session.kind !== "authenticated"
    ) {
      throw new PrototypeError(
        "registration_forbidden",
        403,
        "Authenticated prototype session is required",
      );
    }
    const credential = this.#credentials.get(credentialId);
    if (!credential || credential.principalId !== this.principal.id) {
      throw new PrototypeError(
        "credential_not_found",
        404,
        "Credential was not found",
      );
    }
    credential.status = "revoked";
    credential.revokedAt = this.#isoNow();
    for (const relatedSession of this.#sessions.values()) {
      if (
        relatedSession.credentialId === credential.id &&
        !relatedSession.revokedAt
      ) {
        relatedSession.revokedAt = this.#isoNow();
      }
    }
    this.#recordReceipt(
      "credential-revocation",
      "succeeded",
      credential.principalId,
    );
    return cloneCredential(credential);
  }

  receipts(): readonly WitnessReceipt[] {
    return this.#receipts.map((receipt) => ({ ...receipt }));
  }

  #requireSession(sessionId: string): PrototypeSession {
    const session = this.#sessions.get(sessionId);
    if (!session || session.revokedAt) {
      throw new PrototypeError(
        "session_required",
        401,
        "Prototype session is required",
      );
    }
    if (Date.parse(session.expiresAt) <= this.#now()) {
      throw new PrototypeError(
        "session_expired",
        401,
        "Prototype session expired",
      );
    }
    return session;
  }

  #createSession(
    kind: PrototypeSession["kind"],
    principalId?: string,
    authenticated = false,
    credentialId?: string,
  ): PrototypeSession {
    this.#sweepExpiredState();
    const now = this.#now();
    const session: PrototypeSession = {
      id: this.#idFactory(),
      kind,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + this.#sessionTtlMs).toISOString(),
      ...(principalId ? { principalId } : {}),
      ...(credentialId ? { credentialId } : {}),
      ...(authenticated ? { authenticatedAt: new Date(now).toISOString() } : {}),
    };
    this.#sessions.set(session.id, session);
    return { ...session };
  }

  #createCeremony(
    purpose: CeremonyPurpose,
    challenge: string,
    sessionId: string,
    principalId?: string,
  ): CeremonyRecord {
    this.#sweepExpiredState();
    const now = this.#now();
    const ceremony: CeremonyRecord = {
      id: this.#idFactory(),
      purpose,
      challenge,
      sessionId,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + this.#challengeTtlMs).toISOString(),
      ...(principalId ? { principalId } : {}),
    };
    this.#ceremonies.set(ceremony.id, ceremony);
    return ceremony;
  }

  #consumeCeremony(
    ceremonyId: string,
    purpose: CeremonyPurpose,
    sessionId: string,
  ): CeremonyRecord {
    const ceremony = this.#ceremonies.get(ceremonyId);
    if (!ceremony) {
      throw new PrototypeError(
        "ceremony_not_found",
        400,
        "Authentication ceremony was not found",
      );
    }
    if (ceremony.consumedAt) {
      throw new PrototypeError(
        "ceremony_replayed",
        400,
        "Authentication ceremony was already consumed",
      );
    }
    if (ceremony.purpose !== purpose || ceremony.sessionId !== sessionId) {
      throw new PrototypeError(
        "ceremony_mismatch",
        400,
        "Authentication ceremony did not match this session",
      );
    }
    if (Date.parse(ceremony.expiresAt) <= this.#now()) {
      ceremony.consumedAt = this.#isoNow();
      throw new PrototypeError(
        "ceremony_expired",
        400,
        "Authentication ceremony expired",
      );
    }
    ceremony.consumedAt = this.#isoNow();
    return { ...ceremony };
  }

  #recordReceipt(
    eventType: WitnessReceipt["eventType"],
    outcome: WitnessReceipt["outcome"],
    principalId?: string,
    failureCode?: string,
  ): void {
    this.#receipts.push({
      eventId: this.#idFactory(),
      ...(principalId ? { principalRef: this.#pseudonym(principalId) } : {}),
      eventType,
      outcome,
      ...(failureCode ? { failureCode } : {}),
      at: this.#isoNow(),
      policyVersion: "FoundryIdentityPrototype/v0",
      authorityGranted: false,
      rawPayloadRetained: false,
    });
    if (this.#receipts.length > this.#receiptLimit) {
      this.#receipts.splice(0, this.#receipts.length - this.#receiptLimit);
    }
  }

  #pseudonym(principalId: string): string {
    return createHash("sha256")
      .update(this.#receiptSalt)
      .update(principalId)
      .digest("hex")
      .slice(0, 24);
  }

  #isoNow(): string {
    return new Date(this.#now()).toISOString();
  }

  #sweepExpiredState(): void {
    const now = this.#now();
    for (const [id, session] of this.#sessions) {
      const expiredLongEnough =
        Date.parse(session.expiresAt) + this.#sessionTtlMs <= now;
      const revokedLongEnough =
        session.revokedAt !== undefined &&
        Date.parse(session.revokedAt) + this.#sessionTtlMs <= now;
      if (expiredLongEnough || revokedLongEnough) {
        this.#sessions.delete(id);
      }
    }
    for (const [id, ceremony] of this.#ceremonies) {
      const expiredLongEnough =
        Date.parse(ceremony.expiresAt) + this.#challengeTtlMs <= now;
      const consumedLongEnough =
        ceremony.consumedAt !== undefined &&
        Date.parse(ceremony.consumedAt) + this.#challengeTtlMs <= now;
      if (expiredLongEnough || consumedLongEnough) {
        this.#ceremonies.delete(id);
      }
    }
  }

  #registrationAllowed(session: PrototypeSession): boolean {
    if (session.principalId !== this.principal.id) return false;
    if (session.kind === "local-test") {
      return ![...this.#credentials.values()].some(
        (credential) =>
          credential.principalId === this.principal.id &&
          credential.status === "active",
      );
    }
    return (
      session.kind === "authenticated" &&
      session.authenticatedAt !== undefined &&
      Date.parse(session.authenticatedAt) + this.#freshAuthenticationMs >
        this.#now()
    );
  }
}
