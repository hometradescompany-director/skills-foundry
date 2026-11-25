export type JsonObject = Record<string, unknown>;

export type SessionKind = "local-test" | "anonymous" | "authenticated";
export type CredentialStatus = "active" | "revoked";
export type CeremonyPurpose = "registration" | "authentication";

export interface PrototypePrincipal {
  id: string;
  tenantId: string;
  userName: string;
  displayName: string;
  status: "active";
}

export interface StoredCredential {
  id: string;
  principalId: string;
  publicKey: Uint8Array;
  counter: number;
  transports: readonly string[];
  deviceType: string;
  backedUp: boolean;
  status: CredentialStatus;
  createdAt: string;
  lastUsedAt?: string;
  revokedAt?: string;
}

export interface PrototypeSession {
  id: string;
  kind: SessionKind;
  principalId?: string;
  credentialId?: string;
  createdAt: string;
  expiresAt: string;
  authenticatedAt?: string;
  revokedAt?: string;
}

export interface CeremonyRecord {
  id: string;
  purpose: CeremonyPurpose;
  challenge: string;
  sessionId: string;
  principalId?: string;
  createdAt: string;
  expiresAt: string;
  consumedAt?: string;
}

export interface WitnessReceipt {
  eventId: string;
  principalRef?: string;
  eventType:
    | "registration-options"
    | "registration-verification"
    | "authentication-options"
    | "authentication-verification"
    | "credential-revocation";
  outcome: "started" | "succeeded" | "failed";
  failureCode?: string;
  at: string;
  policyVersion: "FoundryIdentityPrototype/v0";
  authorityGranted: false;
  rawPayloadRetained: false;
}

export interface RegistrationVerification {
  verified: boolean;
  credential?: {
    id: string;
    publicKey: Uint8Array;
    counter: number;
    transports?: readonly string[];
    deviceType: string;
    backedUp: boolean;
  };
}

export interface AuthenticationVerification {
  verified: boolean;
  newCounter?: number;
}

export interface WebAuthnAdapter {
  generateRegistrationOptions(input: {
    rpName: string;
    rpID: string;
    principal: PrototypePrincipal;
    excludeCredentials: readonly Pick<StoredCredential, "id" | "transports">[];
  }): Promise<JsonObject>;
  verifyRegistration(input: {
    response: unknown;
    expectedChallenge: string;
    expectedOrigin: string;
    expectedRPID: string;
  }): Promise<RegistrationVerification>;
  generateAuthenticationOptions(input: {
    rpID: string;
  }): Promise<JsonObject>;
  credentialIdFromAuthenticationResponse(response: unknown): string | undefined;
  verifyAuthentication(input: {
    response: unknown;
    expectedChallenge: string;
    expectedOrigin: string;
    expectedRPID: string;
    principal: PrototypePrincipal;
    credential: StoredCredential;
  }): Promise<AuthenticationVerification>;
}
