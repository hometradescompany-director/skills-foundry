import type { IncomingMessage, ServerResponse } from "node:http";

import {
  IdentityEngine,
  PrototypeError,
} from "./engine.ts";
import {
  allowedHostHeaders,
  type PrototypeConfig,
} from "./config.ts";
import type {
  PrototypeSession,
  StoredCredential,
} from "./types.ts";

const JSON_LIMIT_BYTES = 64 * 1024;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

interface RateWindow {
  count: number;
  startedAt: number;
}

interface PrototypeHttpOptions {
  config: PrototypeConfig;
  engine: IdentityEngine;
  now?: () => number;
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function exactKeys(value: JsonRecord, keys: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  return (
    actual.length === keys.length &&
    [...keys].sort().every((key, index) => actual[index] === key)
  );
}

function cookieValues(header: string | undefined): Map<string, string> {
  const values = new Map<string, string>();
  if (!header) return values;
  for (const pair of header.split(";")) {
    const separator = pair.indexOf("=");
    if (separator < 1) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    if (name && value) values.set(name, value);
  }
  return values;
}

function cookieName(config: PrototypeConfig): string {
  return new URL(config.origin).protocol === "https:"
    ? "__Host-foundry_identity_prototype"
    : `foundry_identity_prototype_${config.port}`;
}

function requestSessionID(
  request: IncomingMessage,
  config: PrototypeConfig,
): string | undefined {
  return cookieValues(request.headers.cookie).get(cookieName(config));
}

function sessionCookie(
  config: PrototypeConfig,
  session: PrototypeSession,
): string {
  const maxAge = Math.max(1, Math.floor(config.sessionTtlMs / 1000));
  return [
    `${cookieName(config)}=${session.id}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${maxAge}`,
    ...(new URL(config.origin).protocol === "https:" ? ["Secure"] : []),
  ].join("; ");
}

function securityHeaders(): Record<string, string> {
  return {
    "cache-control": "no-store",
    "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
    "cross-origin-opener-policy": "same-origin",
    "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
  };
}

function sendJson(
  response: ServerResponse,
  status: number,
  value: unknown,
  additionalHeaders: Record<string, string> = {},
): void {
  response.writeHead(status, {
    ...securityHeaders(),
    ...additionalHeaders,
    "content-type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(value));
}

function sendError(
  response: ServerResponse,
  status: number,
  code: string,
  message: string,
): void {
  sendJson(response, status, { error: { code, message } });
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const contentType = request.headers["content-type"];
  const mediaType =
    typeof contentType === "string"
      ? contentType.split(";", 1)[0]?.trim().toLowerCase()
      : undefined;
  if (mediaType !== "application/json") {
    throw new PrototypeError(
      "invalid_request",
      415,
      "Content-Type must be application/json",
    );
  }

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > JSON_LIMIT_BYTES) {
      throw new PrototypeError(
        "invalid_request",
        413,
        "Request body is too large",
      );
    }
    chunks.push(buffer);
  }
  if (chunks.length === 0) {
    throw new PrototypeError(
      "invalid_request",
      400,
      "JSON request body is required",
    );
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new PrototypeError(
      "invalid_request",
      400,
      "Request body must be valid JSON",
    );
  }
}

function emptyObject(value: unknown): JsonRecord {
  if (!isRecord(value) || !exactKeys(value, [])) {
    throw new PrototypeError(
      "invalid_request",
      400,
      "Request body must be an empty object",
    );
  }
  return value;
}

function ceremonyBody(value: unknown): {
  ceremonyId: string;
  response: unknown;
} {
  if (
    !isRecord(value) ||
    !exactKeys(value, ["ceremonyId", "response"]) ||
    typeof value.ceremonyId !== "string" ||
    !value.ceremonyId
  ) {
    throw new PrototypeError(
      "invalid_request",
      400,
      "Request body did not match the ceremony contract",
    );
  }
  return {
    ceremonyId: value.ceremonyId,
    response: value.response,
  };
}

function credentialSummary(credential: StoredCredential): JsonRecord {
  return {
    id: credential.id,
    status: credential.status,
    deviceType: credential.deviceType,
    backedUp: credential.backedUp,
    transports: [...credential.transports],
    createdAt: credential.createdAt,
    ...(credential.lastUsedAt ? { lastUsedAt: credential.lastUsedAt } : {}),
    ...(credential.revokedAt ? { revokedAt: credential.revokedAt } : {}),
  };
}

function stateFor(engine: IdentityEngine, session: PrototypeSession): JsonRecord {
  const principal = engine.getSessionPrincipal(session.id);
  const credentials = principal
    ? engine.listCredentials(session.id).map(credentialSummary)
    : [];
  return {
    mode: "isolated-prototype",
    session: {
      kind: session.kind,
      authenticated: session.kind === "authenticated",
      expiresAt: session.expiresAt,
    },
    principal: principal
      ? { displayName: principal.displayName, status: principal.status }
      : null,
    credentials,
    authorityGranted: false,
  };
}

function mutationAllowed(
  request: IncomingMessage,
  config: PrototypeConfig,
): boolean {
  return request.headers.origin === config.origin;
}

export function createPrototypeApiHandler(
  options: PrototypeHttpOptions,
): (request: IncomingMessage, response: ServerResponse) => Promise<boolean> {
  const { config, engine } = options;
  const now = options.now ?? Date.now;
  const hosts = allowedHostHeaders(config);
  const limits = new Map<string, RateWindow>();

  const withinRateLimit = (
    request: IncomingMessage,
    pathname: string,
  ): boolean => {
    const instant = now();
    for (const [key, window] of limits) {
      if (instant - window.startedAt >= 60_000) limits.delete(key);
    }
    const address = request.socket.remoteAddress ?? "unknown";
    const route =
      pathname === "/api/local-session"
        ? pathname
        : pathname.startsWith("/api/credentials/")
          ? "/api/credentials/:id/revoke"
          : [
                "/api/health",
                "/api/state",
                "/api/logout",
                "/api/registration/options",
                "/api/registration/verify",
                "/api/authentication/options",
                "/api/authentication/verify",
              ].includes(pathname)
            ? pathname
            : "/api/other";
    const key = `${address}:${request.method ?? "GET"}:${route}`;
    const limit = route === "/api/local-session" ? 10 : 60;
    const window = limits.get(key);
    if (!window || instant - window.startedAt >= 60_000) {
      limits.set(key, { count: 1, startedAt: instant });
      return true;
    }
    window.count += 1;
    return window.count <= limit;
  };

  return async (request, response) => {
    let url: URL;
    try {
      url = new URL(request.url ?? "/", config.origin);
    } catch {
      sendError(response, 400, "invalid_request", "Request URL is invalid");
      return true;
    }
    if (!url.pathname.startsWith("/api/")) return false;

    try {
      if (
        typeof request.headers.host !== "string" ||
        !hosts.has(request.headers.host)
      ) {
        sendError(response, 421, "host_not_allowed", "Host is not allowed");
        return true;
      }
      if (!withinRateLimit(request, url.pathname)) {
        sendError(
          response,
          429,
          "rate_limited",
          "Too many prototype requests",
        );
        return true;
      }
      if (
        request.method !== "GET" &&
        !mutationAllowed(request, config)
      ) {
        sendError(
          response,
          403,
          "origin_not_allowed",
          "Request origin is not allowed",
        );
        return true;
      }

      if (request.method === "GET" && url.pathname === "/api/health") {
        sendJson(response, 200, {
          ok: true,
          mode: "isolated-prototype",
          localOnly: config.localOnly,
        });
        return true;
      }

      if (request.method === "GET" && url.pathname === "/api/state") {
        const existingID = requestSessionID(request, config);
        const existing = existingID
          ? engine.getSession(existingID)
          : undefined;
        const session = existing ?? engine.createAnonymousSession();
        sendJson(response, 200, stateFor(engine, session), {
          ...(existing
            ? {}
            : { "set-cookie": sessionCookie(config, session) }),
        });
        return true;
      }

      if (request.method === "POST" && url.pathname === "/api/local-session") {
        if (!config.localOnly) {
          sendError(response, 404, "not_found", "Route was not found");
          return true;
        }
        emptyObject(await readJson(request));
        const previousID = requestSessionID(request, config);
        if (previousID) engine.logout(previousID);
        const session = engine.createLocalTestSession();
        sendJson(response, 200, stateFor(engine, session), {
          "set-cookie": sessionCookie(config, session),
        });
        return true;
      }

      if (request.method === "POST" && url.pathname === "/api/logout") {
        emptyObject(await readJson(request));
        const previousID = requestSessionID(request, config);
        if (previousID) engine.logout(previousID);
        const session = engine.createAnonymousSession();
        sendJson(response, 200, stateFor(engine, session), {
          "set-cookie": sessionCookie(config, session),
        });
        return true;
      }

      const sessionID = requestSessionID(request, config);
      if (!sessionID) {
        throw new PrototypeError(
          "session_required",
          401,
          "Prototype session is required",
        );
      }

      if (
        request.method === "POST" &&
        url.pathname === "/api/registration/options"
      ) {
        emptyObject(await readJson(request));
        const result = await engine.beginRegistration(sessionID);
        sendJson(response, 200, result);
        return true;
      }

      if (
        request.method === "POST" &&
        url.pathname === "/api/registration/verify"
      ) {
        const body = ceremonyBody(await readJson(request));
        const credential = await engine.finishRegistration({
          sessionId: sessionID,
          ceremonyId: body.ceremonyId,
          response: body.response,
        });
        sendJson(response, 200, {
          verified: true,
          credential: credentialSummary(credential),
          authorityGranted: false,
        });
        return true;
      }

      if (
        request.method === "POST" &&
        url.pathname === "/api/authentication/options"
      ) {
        emptyObject(await readJson(request));
        const result = await engine.beginAuthentication(sessionID);
        sendJson(response, 200, result);
        return true;
      }

      if (
        request.method === "POST" &&
        url.pathname === "/api/authentication/verify"
      ) {
        const body = ceremonyBody(await readJson(request));
        const result = await engine.finishAuthentication({
          sessionId: sessionID,
          ceremonyId: body.ceremonyId,
          response: body.response,
        });
        sendJson(
          response,
          200,
          {
            verified: true,
            session: {
              kind: result.session.kind,
              authenticated: true,
              expiresAt: result.session.expiresAt,
            },
            authorityGranted: false,
          },
          { "set-cookie": sessionCookie(config, result.session) },
        );
        return true;
      }

      const revokeMatch =
        request.method === "POST"
          ? /^\/api\/credentials\/([A-Za-z0-9_-]+)\/revoke$/.exec(url.pathname)
          : null;
      if (revokeMatch) {
        emptyObject(await readJson(request));
        const credentialID = revokeMatch[1];
        if (!credentialID || !BASE64URL.test(credentialID)) {
          throw new PrototypeError(
            "invalid_request",
            400,
            "Credential reference is invalid",
          );
        }
        const credential = engine.revokeCredential(sessionID, credentialID);
        sendJson(response, 200, {
          credential: credentialSummary(credential),
          authorityGranted: false,
        });
        return true;
      }

      sendError(response, 404, "not_found", "Route was not found");
      return true;
    } catch (error) {
      if (error instanceof PrototypeError) {
        sendError(response, error.status, error.code, error.message);
        return true;
      }
      console.error(
        "identity prototype internal error",
        error instanceof Error ? error.name : typeof error,
      );
      sendError(
        response,
        500,
        "internal_error",
        "The prototype could not complete the request",
      );
      return true;
    }
  };
}
