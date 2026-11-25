import { isIP } from "node:net";

const DEFAULT_PORT = 4177;
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "::1"]);

export interface PrototypeConfig {
  bindHost: string;
  port: number;
  rpID: string;
  origin: string;
  rpName: string;
  localOnly: boolean;
  challengeTtlMs: number;
  sessionTtlMs: number;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

function positiveInteger(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new ConfigError(`${name} must be a positive integer`);
  }
  return parsed;
}

function text(value: string | undefined, fallback: string, name: string): string {
  const resolved = value ?? fallback;
  if (!resolved || resolved.trim() !== resolved) {
    throw new ConfigError(`${name} must be non-empty text without surrounding whitespace`);
  }
  return resolved;
}

function isLoopbackHost(host: string): boolean {
  return host === "localhost" || LOOPBACK_HOSTS.has(host);
}

export function loadConfig(
  env: NodeJS.ProcessEnv = process.env,
): PrototypeConfig {
  const port = positiveInteger(env.IDENTITY_PROTOTYPE_PORT, DEFAULT_PORT, "IDENTITY_PROTOTYPE_PORT");
  if (port > 65_535) throw new ConfigError("IDENTITY_PROTOTYPE_PORT must be at most 65535");

  const bindHost = text(env.IDENTITY_PROTOTYPE_BIND, "127.0.0.1", "IDENTITY_PROTOTYPE_BIND");
  const rpID = text(env.IDENTITY_PROTOTYPE_RP_ID, "localhost", "IDENTITY_PROTOTYPE_RP_ID").toLowerCase();
  const origin = text(
    env.IDENTITY_PROTOTYPE_ORIGIN,
    `http://localhost:${port}`,
    "IDENTITY_PROTOTYPE_ORIGIN",
  );
  const rpName = text(
    env.IDENTITY_PROTOTYPE_RP_NAME,
    "Foundry Identity Engine Prototype",
    "IDENTITY_PROTOTYPE_RP_NAME",
  );

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    throw new ConfigError("IDENTITY_PROTOTYPE_ORIGIN must be an absolute URL");
  }
  if (parsedOrigin.pathname !== "/" || parsedOrigin.search || parsedOrigin.hash) {
    throw new ConfigError("IDENTITY_PROTOTYPE_ORIGIN must not include a path, query, or fragment");
  }
  if (!["http:", "https:"].includes(parsedOrigin.protocol)) {
    throw new ConfigError("IDENTITY_PROTOTYPE_ORIGIN must use HTTP or HTTPS");
  }

  const effectiveOriginPort = Number(
    parsedOrigin.port ||
      (parsedOrigin.protocol === "https:" ? "443" : "80"),
  );
  if (
    !isLoopbackHost(bindHost) ||
    rpID !== "localhost" ||
    parsedOrigin.hostname !== "localhost" ||
    isIP(rpID) !== 0
  ) {
    throw new ConfigError(
      "the isolated prototype supports only a loopback bind with localhost as both RP ID and origin host",
    );
  }
  if (effectiveOriginPort !== port) {
    throw new ConfigError(
      "IDENTITY_PROTOTYPE_ORIGIN port must match IDENTITY_PROTOTYPE_PORT",
    );
  }

  return {
    bindHost,
    port,
    rpID,
    origin: parsedOrigin.origin,
    rpName,
    localOnly: true,
    challengeTtlMs: positiveInteger(
      env.IDENTITY_PROTOTYPE_CHALLENGE_TTL_MS,
      120_000,
      "IDENTITY_PROTOTYPE_CHALLENGE_TTL_MS",
    ),
    sessionTtlMs: positiveInteger(
      env.IDENTITY_PROTOTYPE_SESSION_TTL_MS,
      15 * 60_000,
      "IDENTITY_PROTOTYPE_SESSION_TTL_MS",
    ),
  };
}

export function allowedHostHeaders(config: PrototypeConfig): ReadonlySet<string> {
  return new Set([new URL(config.origin).host]);
}
