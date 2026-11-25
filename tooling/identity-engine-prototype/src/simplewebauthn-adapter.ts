import { createHash } from "node:crypto";

import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
  type WebAuthnCredential,
} from "@simplewebauthn/server";

import type {
  JsonObject,
  StoredCredential,
  WebAuthnAdapter,
} from "./types.ts";

const BASE64URL = /^[A-Za-z0-9_-]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasBaseResponse(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value) || !isRecord(value.response)) return false;
  return (
    typeof value.id === "string" &&
    BASE64URL.test(value.id) &&
    value.rawId === value.id &&
    value.type === "public-key"
  );
}

function registrationResponse(value: unknown): RegistrationResponseJSON {
  if (
    !hasBaseResponse(value) ||
    typeof value.response.clientDataJSON !== "string" ||
    typeof value.response.attestationObject !== "string"
  ) {
    throw new Error("Malformed registration response");
  }
  return value as RegistrationResponseJSON;
}

function authenticationResponse(value: unknown): AuthenticationResponseJSON {
  if (
    !hasBaseResponse(value) ||
    typeof value.response.clientDataJSON !== "string" ||
    typeof value.response.authenticatorData !== "string" ||
    typeof value.response.signature !== "string"
  ) {
    throw new Error("Malformed authentication response");
  }
  return value as AuthenticationResponseJSON;
}

function stableUserID(tenantId: string, principalId: string): Uint8Array {
  return createHash("sha256")
    .update(tenantId)
    .update("\0")
    .update(principalId)
    .digest();
}

function webAuthnCredential(credential: StoredCredential): WebAuthnCredential {
  return {
    id: credential.id,
    publicKey: credential.publicKey.slice(),
    counter: credential.counter,
    transports: [...credential.transports],
  };
}

export const simpleWebAuthnAdapter: WebAuthnAdapter = {
  async generateRegistrationOptions(input): Promise<JsonObject> {
    const options = await generateRegistrationOptions({
      rpName: input.rpName,
      rpID: input.rpID,
      userName: input.principal.userName,
      userID: stableUserID(
        input.principal.tenantId,
        input.principal.id,
      ),
      userDisplayName: input.principal.displayName,
      attestationType: "none",
      excludeCredentials: input.excludeCredentials.map((credential) => ({
        id: credential.id,
        transports: [...credential.transports],
      })),
      authenticatorSelection: {
        residentKey: "required",
        userVerification: "required",
      },
    });
    return { ...options };
  },

  async verifyRegistration(input) {
    const verification = await verifyRegistrationResponse({
      response: registrationResponse(input.response),
      expectedChallenge: input.expectedChallenge,
      expectedOrigin: input.expectedOrigin,
      expectedRPID: input.expectedRPID,
      requireUserPresence: true,
      requireUserVerification: true,
    });
    if (!verification.verified) return { verified: false };

    return {
      verified: true,
      credential: {
        id: verification.registrationInfo.credential.id,
        publicKey:
          verification.registrationInfo.credential.publicKey.slice(),
        counter: verification.registrationInfo.credential.counter,
        ...(verification.registrationInfo.credential.transports === undefined
          ? {}
          : {
              transports: [
                ...verification.registrationInfo.credential.transports,
              ],
            }),
        deviceType: verification.registrationInfo.credentialDeviceType,
        backedUp: verification.registrationInfo.credentialBackedUp,
      },
    };
  },

  async generateAuthenticationOptions(input): Promise<JsonObject> {
    const options = await generateAuthenticationOptions({
      rpID: input.rpID,
      userVerification: "required",
    });
    return { ...options };
  },

  credentialIdFromAuthenticationResponse(response): string | undefined {
    if (!isRecord(response) || typeof response.id !== "string") {
      return undefined;
    }
    return BASE64URL.test(response.id) ? response.id : undefined;
  },

  async verifyAuthentication(input) {
    const response = authenticationResponse(input.response);
    const expectedUserHandle = Buffer.from(
      stableUserID(input.principal.tenantId, input.principal.id),
    ).toString("base64url");
    if (response.response.userHandle !== expectedUserHandle) {
      throw new Error("Authentication user handle did not match the principal");
    }
    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: input.expectedChallenge,
      expectedOrigin: input.expectedOrigin,
      expectedRPID: input.expectedRPID,
      credential: webAuthnCredential(input.credential),
      requireUserVerification: true,
    });
    return {
      verified: verification.verified,
      newCounter: verification.authenticationInfo.newCounter,
    };
  },
};
