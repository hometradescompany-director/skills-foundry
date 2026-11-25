import assert from "node:assert/strict";
import {
  createServer,
  request as httpRequest,
  type Server,
} from "node:http";
import { test } from "node:test";

import type { PrototypeConfig } from "../src/config.ts";
import { IdentityEngine } from "../src/engine.ts";
import { createPrototypeApiHandler } from "../src/http.ts";
import type {
  AuthenticationVerification,
  JsonObject,
  RegistrationVerification,
  WebAuthnAdapter,
} from "../src/types.ts";

class FakeAdapter implements WebAuthnAdapter {
  readonly registrationChallenge = "registration-challenge-http-0001";
  readonly authenticationChallenge = "authentication-challenge-http-0001";

  async generateRegistrationOptions(): Promise<JsonObject> {
    return { challenge: this.registrationChallenge };
  }

  async verifyRegistration(
    input: Parameters<WebAuthnAdapter["verifyRegistration"]>[0],
  ): Promise<RegistrationVerification> {
    const response = input.response as { challenge?: unknown };
    if (response.challenge !== input.expectedChallenge) {
      return { verified: false };
    }
    return {
      verified: true,
      credential: {
        id: "credential-http-a",
        publicKey: new Uint8Array([1, 2, 3]),
        counter: 0,
        transports: ["internal"],
        deviceType: "singleDevice",
        backedUp: false,
      },
    };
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
    const response = input.response as { challenge?: unknown };
    return {
      verified: response.challenge === input.expectedChallenge,
      newCounter: 1,
    };
  }
}

interface Harness {
  server: Server;
  origin: string;
  close: () => Promise<void>;
}

async function harness(localOnly = true): Promise<Harness> {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "localhost", () => {
      server.off("error", reject);
      resolve();
    });
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Expected an IP test server");
  }
  const origin = `http://localhost:${address.port}`;
  const config: PrototypeConfig = {
    bindHost: "127.0.0.1",
    port: address.port,
    rpID: "localhost",
    origin,
    rpName: "HTTP Test Prototype",
    localOnly,
    challengeTtlMs: 60_000,
    sessionTtlMs: 300_000,
  };
  const engine = new IdentityEngine({
    rpName: config.rpName,
    rpID: config.rpID,
    origin: config.origin,
    challengeTtlMs: config.challengeTtlMs,
    sessionTtlMs: config.sessionTtlMs,
    adapter: new FakeAdapter(),
  });
  server.on("request", createPrototypeApiHandler({ config, engine }));
  return {
    server,
    origin,
    close: () =>
      new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

function cookie(response: Response): string {
  const value = response.headers.get("set-cookie");
  assert.ok(value, "expected Set-Cookie");
  return value.split(";", 1)[0]!;
}

async function json(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

async function post(
  origin: string,
  path: string,
  body: unknown,
  sessionCookie?: string,
  requestOrigin = origin,
): Promise<Response> {
  return fetch(`${origin}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: requestOrigin,
      ...(sessionCookie ? { cookie: sessionCookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

async function getStatusWithHost(
  origin: string,
  path: string,
  host: string,
): Promise<number> {
  const url = new URL(path, origin);
  return new Promise<number>((resolve, reject) => {
    const request = httpRequest(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: "GET",
        headers: { host },
      },
      (response) => {
        response.resume();
        resolve(response.statusCode ?? 0);
      },
    );
    request.once("error", reject);
    request.end();
  });
}

test("state bootstrap creates a strict anonymous cookie and grants no authority", async (t) => {
  const app = await harness();
  t.after(app.close);

  const response = await fetch(`${app.origin}/api/state`);
  assert.equal(response.status, 200);
  const setCookie = response.headers.get("set-cookie") ?? "";
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  assert.doesNotMatch(setCookie, /Secure/);
  const body = await json(response);
  assert.equal(
    (body.session as Record<string, unknown>).kind,
    "anonymous",
  );
  assert.equal(body.authorityGranted, false);
});

test("local bootstrap accepts no client identity and requires same origin", async (t) => {
  const app = await harness();
  t.after(app.close);

  const forged = await post(app.origin, "/api/local-session", {
    principalId: "attacker",
    role: "founder",
    authorityGranted: true,
  });
  assert.equal(forged.status, 400);

  const crossOrigin = await post(
    app.origin,
    "/api/local-session",
    {},
    undefined,
    "https://attacker.example",
  );
  assert.equal(crossOrigin.status, 403);

  const accepted = await post(app.origin, "/api/local-session", {});
  assert.equal(accepted.status, 200);
  const body = await json(accepted);
  assert.equal(
    (body.session as Record<string, unknown>).kind,
    "local-test",
  );
  assert.equal(body.authorityGranted, false);
});

test("registration and authentication rotate server sessions without trusting identity fields", async (t) => {
  const app = await harness();
  t.after(app.close);

  const bootstrap = await post(app.origin, "/api/local-session", {});
  const localCookie = cookie(bootstrap);

  const registrationOptions = await post(
    app.origin,
    "/api/registration/options",
    {},
    localCookie,
  );
  assert.equal(registrationOptions.status, 200);
  const registration = await json(registrationOptions);

  const registered = await post(
    app.origin,
    "/api/registration/verify",
    {
      ceremonyId: registration.ceremonyId,
      response: {
        challenge: "registration-challenge-http-0001",
        principalId: "attacker",
        tenantId: "attacker",
        authorityGranted: true,
      },
    },
    localCookie,
  );
  assert.equal(registered.status, 200);
  assert.equal((await json(registered)).authorityGranted, false);

  const secondBootstrap = await post(app.origin, "/api/local-session", {});
  const secondLocalCookie = cookie(secondBootstrap);
  const forbiddenEnrollment = await post(
    app.origin,
    "/api/registration/options",
    {},
    secondLocalCookie,
  );
  assert.equal(forbiddenEnrollment.status, 403);

  const anonymousResponse = await fetch(`${app.origin}/api/state`);
  const anonymousCookie = cookie(anonymousResponse);
  const authenticationOptions = await post(
    app.origin,
    "/api/authentication/options",
    {},
    anonymousCookie,
  );
  const authentication = await json(authenticationOptions);
  const authenticated = await post(
    app.origin,
    "/api/authentication/verify",
    {
      ceremonyId: authentication.ceremonyId,
      response: {
        id: "credential-http-a",
        challenge: "authentication-challenge-http-0001",
        principalId: "attacker",
        role: "founder",
      },
    },
    anonymousCookie,
  );
  assert.equal(authenticated.status, 200);
  const authenticatedCookie = cookie(authenticated);
  assert.notEqual(authenticatedCookie, anonymousCookie);
  const authenticatedBody = await json(authenticated);
  assert.equal(
    (authenticatedBody.session as Record<string, unknown>).authenticated,
    true,
  );
  assert.equal(authenticatedBody.authorityGranted, false);

  const revoked = await post(
    app.origin,
    "/api/credentials/credential-http-a/revoke",
    {},
    authenticatedCookie,
  );
  assert.equal(revoked.status, 200);
  assert.equal((await json(revoked)).authorityGranted, false);

  const revokedSession = await fetch(`${app.origin}/api/state`, {
    headers: { cookie: authenticatedCookie },
  });
  assert.equal(
    ((await json(revokedSession)).session as Record<string, unknown>).kind,
    "anonymous",
  );

  const oldSession = await fetch(`${app.origin}/api/state`, {
    headers: { cookie: anonymousCookie },
  });
  assert.equal(
    ((await json(oldSession)).session as Record<string, unknown>).kind,
    "anonymous",
  );
  assert.ok(oldSession.headers.get("set-cookie"));
});

test("missing origin, Host mismatch, and logout rotation fail safely", async (t) => {
  const app = await harness();
  t.after(app.close);

  const bootstrap = await post(app.origin, "/api/local-session", {});
  const localCookie = cookie(bootstrap);
  const missingOrigin = await fetch(`${app.origin}/api/logout`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: localCookie,
    },
    body: "{}",
  });
  assert.equal(missingOrigin.status, 403);

  assert.equal(
    await getStatusWithHost(app.origin, "/api/state", "attacker.example"),
    421,
  );

  const logout = await post(
    app.origin,
    "/api/logout",
    {},
    localCookie,
  );
  assert.equal(logout.status, 200);
  assert.notEqual(cookie(logout), localCookie);
  assert.equal(
    ((await json(logout)).session as Record<string, unknown>).kind,
    "anonymous",
  );
});

test("local bootstrap route is unavailable outside local-only mode", async (t) => {
  const app = await harness(false);
  t.after(app.close);

  const response = await post(app.origin, "/api/local-session", {});
  assert.equal(response.status, 404);
  assert.deepEqual(await json(response), {
    error: {
      code: "not_found",
      message: "Route was not found",
    },
  });
});

test("option endpoints reject extra identity-bearing fields", async (t) => {
  const app = await harness();
  t.after(app.close);
  const bootstrap = await post(app.origin, "/api/local-session", {});
  const sessionCookie = cookie(bootstrap);

  for (const path of [
    "/api/registration/options",
    "/api/authentication/options",
  ]) {
    const response = await post(
      app.origin,
      path,
      { principalId: "attacker" },
      sessionCookie,
    );
    assert.equal(response.status, 400);
  }
});

test("JSON media type and local bootstrap rate limits fail closed", async (t) => {
  const app = await harness();
  t.after(app.close);

  const badMediaType = await fetch(`${app.origin}/api/local-session`, {
    method: "POST",
    headers: {
      "content-type": "application/jsonx",
      origin: app.origin,
    },
    body: "{}",
  });
  assert.equal(badMediaType.status, 415);

  for (let index = 0; index < 9; index += 1) {
    const accepted = await post(app.origin, "/api/local-session", {});
    assert.equal(accepted.status, 200);
  }
  const limited = await post(app.origin, "/api/local-session", {});
  assert.equal(limited.status, 429);
  assert.equal(
    ((await json(limited)).error as Record<string, unknown>).code,
    "rate_limited",
  );
});
