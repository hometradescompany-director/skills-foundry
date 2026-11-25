import assert from "node:assert/strict";
import { test } from "node:test";

import {
  IdentityEngine,
  PrototypeError,
  type PrototypeErrorCode,
} from "../src/engine.ts";
import type {
  AuthenticationVerification,
  JsonObject,
  RegistrationVerification,
  StoredCredential,
  WebAuthnAdapter,
} from "../src/types.ts";

class FakeAdapter implements WebAuthnAdapter {
  registrationChallenge = "registration-challenge-0001";
  authenticationChallenge = "authentication-challenge-0001";
  registrationVerification: RegistrationVerification = {
    verified: true,
    credential: {
      id: "credential-a",
      publicKey: new Uint8Array([1, 2, 3]),
      counter: 0,
      transports: ["internal"],
      deviceType: "singleDevice",
      backedUp: false,
    },
  };
  authenticationVerification: AuthenticationVerification = {
    verified: true,
    newCounter: 1,
  };
  authenticationWait?: Promise<void>;
  authenticationStarted?: () => void;
  lastRegistrationInput?: Parameters<WebAuthnAdapter["verifyRegistration"]>[0];
  lastAuthenticationInput?: Parameters<WebAuthnAdapter["verifyAuthentication"]>[0];

  async generateRegistrationOptions(): Promise<JsonObject> {
    return { challenge: this.registrationChallenge };
  }

  async verifyRegistration(
    input: Parameters<WebAuthnAdapter["verifyRegistration"]>[0],
  ): Promise<RegistrationVerification> {
    this.lastRegistrationInput = input;
    const response = input.response as { challenge?: unknown };
    if (response.challenge !== input.expectedChallenge) {
      return { verified: false };
    }
    return this.registrationVerification;
  }

  async generateAuthenticationOptions(): Promise<JsonObject> {
    return { challenge: this.authenticationChallenge };
  }

  credentialIdFromAuthenticationResponse(
    response: unknown,
  ): string | undefined {
    if (!response || typeof response !== "object") return undefined;
    const id = Reflect.get(response, "id");
    return typeof id === "string" ? id : undefined;
  }

  async verifyAuthentication(
    input: Parameters<WebAuthnAdapter["verifyAuthentication"]>[0],
  ): Promise<AuthenticationVerification> {
    this.lastAuthenticationInput = input;
    this.authenticationStarted?.();
    if (this.authenticationWait) await this.authenticationWait;
    const response = input.response as { challenge?: unknown };
    if (response.challenge !== input.expectedChallenge) {
      return { verified: false };
    }
    return this.authenticationVerification;
  }
}

function harness(overrides: {
  now?: () => number;
  adapter?: FakeAdapter;
  challengeTtlMs?: number;
  freshAuthenticationMs?: number;
} = {}) {
  let nextId = 0;
  const adapter = overrides.adapter ?? new FakeAdapter();
  const engine = new IdentityEngine({
    rpName: "Prototype",
    rpID: "localhost",
    origin: "http://localhost:4177",
    challengeTtlMs: overrides.challengeTtlMs ?? 60_000,
    sessionTtlMs: 300_000,
    adapter,
    now: overrides.now ?? (() => Date.parse("2026-11-24T20:00:00.000Z")),
    idFactory: () => `id-${++nextId}`,
    receiptSalt: new Uint8Array([9, 8, 7]),
    ...(overrides.freshAuthenticationMs === undefined
      ? {}
      : { freshAuthenticationMs: overrides.freshAuthenticationMs }),
  });
  return { adapter, engine };
}

async function authenticate(
  engine: IdentityEngine,
  adapter: FakeAdapter,
): Promise<string> {
  const anonymous = engine.createAnonymousSession();
  const begin = await engine.beginAuthentication(anonymous.id);
  const result = await engine.finishAuthentication({
    sessionId: anonymous.id,
    ceremonyId: begin.ceremonyId,
    response: {
      id: "credential-a",
      challenge: adapter.authenticationChallenge,
    },
  });
  return result.session.id;
}

async function register(
  engine: IdentityEngine,
  adapter: FakeAdapter,
): Promise<{ sessionId: string; credential: StoredCredential }> {
  const session = engine.createLocalTestSession();
  const begin = await engine.beginRegistration(session.id);
  const credential = await engine.finishRegistration({
    sessionId: session.id,
    ceremonyId: begin.ceremonyId,
    response: {
      challenge: adapter.registrationChallenge,
      principalId: "attacker-controlled",
      role: "founder",
      authorityGranted: true,
    },
  });
  return { sessionId: session.id, credential };
}

async function expectCode(
  promise: Promise<unknown>,
  code: PrototypeErrorCode,
): Promise<void> {
  await assert.rejects(
    promise,
    (error) => error instanceof PrototypeError && error.code === code,
  );
}

test("registration uses the server-owned principal and stores only verified metadata", async () => {
  const { adapter, engine } = harness();
  const { sessionId, credential } = await register(engine, adapter);

  assert.equal(credential.principalId, engine.principal.id);
  assert.notEqual(credential.principalId, "attacker-controlled");
  assert.equal(credential.status, "active");
  assert.deepEqual([...credential.publicKey], [1, 2, 3]);
  assert.equal(adapter.lastRegistrationInput?.expectedOrigin, "http://localhost:4177");
  assert.equal(adapter.lastRegistrationInput?.expectedRPID, "localhost");
  assert.equal(engine.getSessionPrincipal(sessionId)?.id, engine.principal.id);
  assert.equal("role" in credential, false);
  assert.equal("authorityGranted" in credential, false);
});

test("authentication resolves the credential server-side and rotates the session", async () => {
  const { adapter, engine } = harness();
  await register(engine, adapter);
  const anonymous = engine.createAnonymousSession();
  const begin = await engine.beginAuthentication(anonymous.id);
  const result = await engine.finishAuthentication({
    sessionId: anonymous.id,
    ceremonyId: begin.ceremonyId,
    response: {
      id: "credential-a",
      challenge: adapter.authenticationChallenge,
      principalId: "attacker-controlled",
      tenantId: "attacker-tenant",
    },
  });

  assert.equal(engine.getSession(anonymous.id), undefined);
  assert.equal(result.session.kind, "authenticated");
  assert.equal(result.session.principalId, engine.principal.id);
  assert.equal(result.credential.counter, 1);
  assert.equal(adapter.lastAuthenticationInput?.credential.principalId, engine.principal.id);
});

test("a consumed ceremony cannot be replayed after success or failure", async () => {
  const { adapter, engine } = harness();
  const session = engine.createLocalTestSession();
  const begin = await engine.beginRegistration(session.id);
  adapter.registrationVerification = { verified: false };
  await expectCode(
    engine.finishRegistration({
      sessionId: session.id,
      ceremonyId: begin.ceremonyId,
      response: { challenge: adapter.registrationChallenge },
    }),
    "verification_failed",
  );
  await expectCode(
    engine.finishRegistration({
      sessionId: session.id,
      ceremonyId: begin.ceremonyId,
      response: { challenge: adapter.registrationChallenge },
    }),
    "ceremony_replayed",
  );

  const second = await engine.beginRegistration(session.id);
  adapter.registrationVerification = {
    verified: true,
    credential: {
      id: "credential-a",
      publicKey: new Uint8Array([1, 2, 3]),
      counter: 0,
      transports: ["internal"],
      deviceType: "singleDevice",
      backedUp: false,
    },
  };
  await engine.finishRegistration({
    sessionId: session.id,
    ceremonyId: second.ceremonyId,
    response: { challenge: adapter.registrationChallenge },
  });

  const authenticatedSessionID = await authenticate(engine, adapter);
  adapter.registrationVerification = {
    verified: true,
    credential: {
      id: "credential-b",
      publicKey: new Uint8Array([4, 5, 6]),
      counter: 0,
      transports: ["usb"],
      deviceType: "singleDevice",
      backedUp: false,
    },
  };
  const third = await engine.beginRegistration(authenticatedSessionID);
  await engine.finishRegistration({
    sessionId: authenticatedSessionID,
    ceremonyId: third.ceremonyId,
    response: { challenge: adapter.registrationChallenge },
  });
  await expectCode(
    engine.finishRegistration({
      sessionId: authenticatedSessionID,
      ceremonyId: third.ceremonyId,
      response: { challenge: adapter.registrationChallenge },
    }),
    "ceremony_replayed",
  );
});

test("ceremonies are bound to purpose, session, and expiry", async () => {
  let now = Date.parse("2026-11-24T20:00:00.000Z");
  const { adapter, engine } = harness({
    now: () => now,
    challengeTtlMs: 100,
  });
  const first = engine.createLocalTestSession();
  const second = engine.createLocalTestSession();
  const registration = await engine.beginRegistration(first.id);

  await expectCode(
    engine.finishRegistration({
      sessionId: second.id,
      ceremonyId: registration.ceremonyId,
      response: { challenge: adapter.registrationChallenge },
    }),
    "ceremony_mismatch",
  );

  const anonymous = engine.createAnonymousSession();
  const authentication = await engine.beginAuthentication(anonymous.id);
  await expectCode(
    engine.finishRegistration({
      sessionId: first.id,
      ceremonyId: authentication.ceremonyId,
      response: { challenge: adapter.authenticationChallenge },
    }),
    "ceremony_mismatch",
  );

  const expiring = await engine.beginRegistration(first.id);
  now += 101;
  await expectCode(
    engine.finishRegistration({
      sessionId: first.id,
      ceremonyId: expiring.ceremonyId,
      response: { challenge: adapter.registrationChallenge },
    }),
    "ceremony_expired",
  );
});

test("expired and revoked sessions cannot start ceremonies", async () => {
  let now = Date.parse("2026-11-24T20:00:00.000Z");
  const { engine } = harness({ now: () => now });
  const session = engine.createLocalTestSession();
  engine.logout(session.id);
  await expectCode(
    engine.beginRegistration(session.id),
    "session_required",
  );

  const expiring = engine.createAnonymousSession();
  now += 300_001;
  await expectCode(
    engine.beginAuthentication(expiring.id),
    "session_expired",
  );
});

test("duplicate and revoked credentials fail closed", async () => {
  const { adapter, engine } = harness();
  const first = await register(engine, adapter);
  await expectCode(
    engine.beginRegistration(first.sessionId),
    "registration_forbidden",
  );

  const authenticatedSessionID = await authenticate(engine, adapter);
  const duplicate = await engine.beginRegistration(authenticatedSessionID);
  await expectCode(
    engine.finishRegistration({
      sessionId: authenticatedSessionID,
      ceremonyId: duplicate.ceremonyId,
      response: { challenge: adapter.registrationChallenge },
    }),
    "credential_conflict",
  );

  engine.revokeCredential(authenticatedSessionID, first.credential.id);
  assert.equal(engine.getSession(authenticatedSessionID), undefined);

  const retrySession = engine.createAnonymousSession();
  const retry = await engine.beginAuthentication(retrySession.id);
  await expectCode(
    engine.finishAuthentication({
      sessionId: retrySession.id,
      ceremonyId: retry.ceremonyId,
      response: {
        id: first.credential.id,
        challenge: adapter.authenticationChallenge,
      },
    }),
    "verification_failed",
  );
});

test("later registration requires recent passkey authentication", async () => {
  let now = Date.parse("2026-11-24T20:00:00.000Z");
  const { adapter, engine } = harness({
    now: () => now,
    freshAuthenticationMs: 1_000,
  });
  await register(engine, adapter);
  const authenticatedSessionID = await authenticate(engine, adapter);
  now += 1_001;
  await expectCode(
    engine.beginRegistration(authenticatedSessionID),
    "registration_forbidden",
  );
});

test("revocation during verification cannot create an authenticated session", async () => {
  const { adapter, engine } = harness();
  const first = await register(engine, adapter);
  const revokerSessionID = await authenticate(engine, adapter);

  let releaseVerification!: () => void;
  adapter.authenticationWait = new Promise<void>((resolve) => {
    releaseVerification = resolve;
  });
  let verificationStarted!: () => void;
  const started = new Promise<void>((resolve) => {
    verificationStarted = resolve;
  });
  adapter.authenticationStarted = verificationStarted;

  const anonymous = engine.createAnonymousSession();
  const begin = await engine.beginAuthentication(anonymous.id);
  const finishing = engine.finishAuthentication({
    sessionId: anonymous.id,
    ceremonyId: begin.ceremonyId,
    response: {
      id: first.credential.id,
      challenge: adapter.authenticationChallenge,
    },
  });
  await started;
  engine.revokeCredential(revokerSessionID, first.credential.id);
  releaseVerification();
  await expectCode(finishing, "verification_failed");
});

test("concurrent assertions cannot move a credential counter backwards", async () => {
  const { adapter, engine } = harness();
  await register(engine, adapter);

  let releaseVerification!: () => void;
  adapter.authenticationWait = new Promise<void>((resolve) => {
    releaseVerification = resolve;
  });
  let startedCount = 0;
  let bothStarted!: () => void;
  const started = new Promise<void>((resolve) => {
    bothStarted = resolve;
  });
  adapter.authenticationStarted = () => {
    startedCount += 1;
    if (startedCount === 2) bothStarted();
  };

  const sessions = [
    engine.createAnonymousSession(),
    engine.createAnonymousSession(),
  ];
  const ceremonies = await Promise.all(
    sessions.map((session) => engine.beginAuthentication(session.id)),
  );
  const attempts = sessions.map((session, index) =>
    engine.finishAuthentication({
      sessionId: session.id,
      ceremonyId: ceremonies[index]!.ceremonyId,
      response: {
        id: "credential-a",
        challenge: adapter.authenticationChallenge,
      },
    }),
  );
  await started;
  releaseVerification();
  const outcomes = await Promise.allSettled(attempts);
  assert.equal(
    outcomes.filter((outcome) => outcome.status === "fulfilled").length,
    1,
  );
  assert.equal(
    outcomes.filter(
      (outcome) =>
        outcome.status === "rejected" &&
        outcome.reason instanceof PrototypeError &&
        outcome.reason.code === "verification_failed",
    ).length,
    1,
  );
});

test("unknown credentials and malformed responses use one enumeration-safe error", async () => {
  const { adapter, engine } = harness();
  await register(engine, adapter);

  for (const response of [{ id: "unknown" }, {}, null]) {
    const anonymous = engine.createAnonymousSession();
    const begin = await engine.beginAuthentication(anonymous.id);
    await assert.rejects(
      engine.finishAuthentication({
        sessionId: anonymous.id,
        ceremonyId: begin.ceremonyId,
        response,
      }),
      (error) =>
        error instanceof PrototypeError &&
        error.code === "verification_failed" &&
        error.message === "Authentication could not be verified",
    );
  }
});

test("witness receipts retain no raw payload and never grant authority", async () => {
  const { adapter, engine } = harness();
  await register(engine, adapter);
  const receipts = engine.receipts();

  assert.ok(receipts.length >= 2);
  assert.ok(receipts.every((receipt) => receipt.authorityGranted === false));
  assert.ok(receipts.every((receipt) => receipt.rawPayloadRetained === false));
  assert.ok(receipts.every((receipt) => !("response" in receipt)));
  assert.ok(receipts.some((receipt) => receipt.principalRef));
  assert.ok(
    receipts.every(
      (receipt) => receipt.principalRef !== engine.principal.id,
    ),
  );
});

test("witness receipt retention is bounded", async () => {
  const { adapter, engine } = harness();
  const session = engine.createLocalTestSession();
  for (let index = 0; index < 105; index += 1) {
    const begin = await engine.beginRegistration(session.id);
    adapter.registrationVerification = { verified: false };
    await expectCode(
      engine.finishRegistration({
        sessionId: session.id,
        ceremonyId: begin.ceremonyId,
        response: { challenge: adapter.registrationChallenge },
      }),
      "verification_failed",
    );
  }
  assert.equal(engine.receipts().length, 200);
});
