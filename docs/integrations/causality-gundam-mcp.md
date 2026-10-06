# Causality Gundam MCP adapter

Thin, stateless, read-only MCP endpoint over the canonical plugin `plugins/causality-gundam` (v0.2.0, eight skills). The plugin stays the source of truth; the adapter only serves its text.

## Surface

| Item | Value |
| --- | --- |
| Route | `POST /mcp` (Streamable HTTP, stateless, JSON responses). `GET`/`DELETE` → 405 |
| Auth | `Authorization: Bearer <token>` on every request, discovery included |
| Server env key | `CAUSALITY_GUNDAM_MCP_TOKEN` (server-only secret) |
| Unset key | `503` — fails closed |
| Missing/wrong token | `401` + `WWW-Authenticate: Bearer` |
| Foreign browser `Origin` | `403`; no CORS headers are emitted |
| Body limit | 64 KiB → `413` |
| Malformed JSON | `400`, JSON-RPC `-32700` |
| Caching | `Cache-Control: no-store` on every response |
| SDK | `@modelcontextprotocol/sdk` 1.32.1, `WebStandardStreamableHTTPServerTransport` |
| Protocol versions | `2025-11-25`, `2025-06-18`, `2025-03-26`, `2024-11-05`, `2024-10-07` |

Tools (both `readOnlyHint: true`):

- `causality_gundam_list_skills` — names, descriptions, source paths, sha256, plugin version.
- `causality_gundam_get_skill` — `{ skill }` from a fixed enum of the eight names; returns the exact canonical `SKILL.md` text with source, version and sha256. Arbitrary paths are not accepted.

Every response says these are methodologies for the client to execute, not server memory operations.

## Skill import (OpenAI Scan Tools)

Implements the bounded static subset of draft SEP-2640 that OpenAI documents. Everything below also requires the bearer token.

- `initialize` advertises `capabilities.extensions["io.modelcontextprotocol/skills"] = {}`.
- `skills/list({})` returns **one** composite skill, `skill://causality-gundam/causality-gundam/SKILL.md` (the importer accepts at most five, so the eight members are not listed separately). Any `cursor` is rejected because there is a single page.
- `skills/get({ uri })` returns `{ resultType: "complete", skill: <entry> }` for that URI only, where the entry shape matches a `skills/list` entry (per SEP-2640).
- `resources/read({ uri })` matches the 10 listed URIs exactly. It returns one text item, and normalised aliases (such as `../`) are refused. The 10 URIs are the wrapper `SKILL.md`, `skills/<member>/SKILL.md` ×8 and `plugin/README.md`.
- Digests are `sha256:<hex>` of the UTF-8 text. Frontmatter is the parsed YAML of the wrapper (`name`, `description`).
- The wrapper source is `tooling/mcp/export-wrappers/causality-gundam/SKILL.md`. It is an export artifact only: no doctrine, no ownership, no runtime claims. The packaged members are byte-identical to `plugins/causality-gundam`.
- Unverified: a real OpenAI Scan Tools import against the deployed endpoint. The `skills/get` envelope follows SEP-2640 (`{ resultType: "complete", skill }`), but end-to-end import remains untested until the token is provisioned and the app is published.

## Payload custody

- `src/lib/mcp/causality-gundam-payload.server.ts` is a generated, server-only projection. Regenerate with `bun run mcp:payload`. Drift fails `bun run mcp:payload -- --check` and the fidelity test.
- The Foundry viewer excludes the `atlas-*` and `semantic-gravity` skill bodies from its glob imports, so no browser asset contains them. The test suite checks this against `dist/client`.
- This repository is private. Do not copy the payload into public repositories.

## Verify

```sh
bun run test:mcp   # payload drift check, build, 28 integration tests incl. client-bundle scan
```

## Known limitations

- Static bearer token: no OAuth, no per-user identity, no scopes. Rotation means changing the secret and every client.
- No rate limiting.
- The published Lovable site's visibility settings sit in front of `/mcp`. A workspace-restricted publish may block external clients. Verify after deployment.
- Stateless: no sessions, no server-sent notifications, no resumability.

## Deployment status

Not deployed or connected yet. Connection-form values (URL, auth) will be added here only after a deployed endpoint has been verified with a real token.

## Request body bounds and token runtime (hardening pass)

- Body size: `Content-Length` is only a fast reject. The body is always read as a stream with a hard 64 KiB cap; chunked or mislabelled bodies are cancelled at the cap and answered with HTTP 413 (tests: chunked no-Content-Length, lying Content-Length).
- Token: read per request via `process.env['CAUSALITY_GUNDAM_MCP_TOKEN']` inside the route handler (the hosting Worker runtime injects project secrets into `process.env` at request time; module-scope reads are not used). Unset or empty token => 503 fail-closed. Verified in local dev/preview only; the deployed read is unverified until the secret is provisioned and the app is published.
