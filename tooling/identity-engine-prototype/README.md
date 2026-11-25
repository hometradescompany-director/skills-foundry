# Foundry Identity Engine localhost prototype

Status: isolated, disposable, and not operational authentication for Foundry or
Atlas. This tooling surface demonstrates the WebAuthn registration and
discoverable-authentication boundary proposed in PR #94 without adding auth to the
Foundry application.

## Ownership and deletion

This directory owns only in-memory prototype sessions, ceremonies, credential
metadata, and minimized receipts. It reads the proposed contracts in
`modules/identity-engine/`; it does not own application users, tenants, roles,
authority, founder status, or Atlas sessions. Deleting this directory removes the
entire prototype without data migration because no state survives the process.

The Foundry application under `src/` does not import this directory. The isolation
test fails if that boundary changes.

## Runtime

- Node.js 22 or newer.
- `@simplewebauthn/server` 14.1.0.
- `@simplewebauthn/browser` 14.0.0.
- Vite 8 for the standalone browser bundle and local middleware.

Install only this isolated package:

```sh
npm install --prefix tooling/identity-engine-prototype
```

Run the checks:

```sh
npm run identity:prototype:test
npm run identity:prototype:check
```

Start the local server:

```sh
npm run identity:prototype
```

Then open `http://localhost:4177`. The server binds to `127.0.0.1`; the RP ID and
origin default to `localhost`.

## Demonstrated flow

1. `GET /api/state` creates an opaque anonymous HttpOnly session.
2. `POST /api/local-session` selects the one server-owned synthetic principal.
   The body must be `{}`; client identity, role, tenant, founder, and authority
   claims are rejected. This session can bootstrap only the first active
   credential.
3. Later registration requires a passkey-authenticated session no more than five
   minutes old. The options require a discoverable credential and user
   verification.
4. Registration verification checks challenge, origin, RP ID, presence, user
   verification, signature, and duplicate credential ownership through
   SimpleWebAuthn.
5. Authentication options contain no user ID or credential allow-list. The
   returned credential ID is resolved against server-owned state, verified through
   SimpleWebAuthn, and used to rotate the anonymous session.
6. Credential revocation requires an authenticated prototype session and revokes
   every prototype session established with that credential.

Every receipt carries `authorityGranted: false`. A successful ceremony produces
only a prototype session; it does not produce application authority.

## Stored data

Process memory retains:

- one synthetic principal;
- opaque sessions and short-lived one-time ceremonies;
- credential ID, public key, counter, transports, device/backup metadata, lifecycle
  timestamps, and revocation state;
- at most 200 pseudonymous receipts with no raw ceremony payload.

The prototype does not retain private keys, biometric templates, fingerprints,
face data, raw WebAuthn responses, recovery material, email addresses, roles, or
application permissions. Restarting the process clears all state.

## Configuration

| Variable | Default | Boundary |
| --- | --- | --- |
| `IDENTITY_PROTOTYPE_BIND` | `127.0.0.1` | Loopback by default. |
| `IDENTITY_PROTOTYPE_PORT` | `4177` | Positive TCP port. |
| `IDENTITY_PROTOTYPE_RP_ID` | `localhost` | Must match the origin host. |
| `IDENTITY_PROTOTYPE_ORIGIN` | `http://localhost:4177` | Exact origin used for mutation and WebAuthn verification. |
| `IDENTITY_PROTOTYPE_RP_NAME` | `Foundry Identity Engine Prototype` | Browser-visible RP label. |
| `IDENTITY_PROTOTYPE_CHALLENGE_TTL_MS` | `120000` | One-time ceremony lifetime. |
| `IDENTITY_PROTOTYPE_SESSION_TTL_MS` | `900000` | Prototype session lifetime. |
The current prototype refuses non-loopback binds, non-`localhost` RP IDs, origin
hosts other than `localhost`, and origin/listener port mismatches. A separately
governed staging adapter is required before any non-local experiment.

## HTTP controls

- exact Host allow-list;
- exact same-origin checks for every mutation;
- strict HttpOnly cookies, with `Secure` on HTTPS;
- bounded JSON bodies and strict request shapes;
- per-address route rate limits;
- consumed-before-verification challenges, preventing success and failure replay;
- enumeration-safe authentication errors;
- no stack traces, raw responses, or secrets in HTTP errors or logs.

## Open gates

This prototype does not complete durable RP selection, persistence, recovery codes,
multi-party privileged recovery, federation/OIDC, Atlas integration, founder
enrollment, accessibility review with assistive technology, staging deployment,
independent security review, or production authorization. Those remain separate
delivery gates in PR #94.
