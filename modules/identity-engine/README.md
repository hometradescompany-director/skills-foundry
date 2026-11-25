# Foundry Identity Engine
Status: isolated localhost prototype, not operational. A portable human identity and passwordless authentication module for Atlas and other applications. Use WebAuthn/FIDO2 with local device verification; never collect biometric templates. Google sign-in is optional, not a prerequisite. Stable principal IDs are separate from credentials, roles and delegation.

## Architecture
Client -> WebAuthn relying party -> credential registry -> session issuer -> application adapter. Use established audited libraries, not custom cryptography. For federation use OpenID Connect authorization code with PKCE. Start with an adapter to existing Atlas authentication; no replacement until parity is demonstrated. Choose a durable HTTPS relying-party domain before enrollment; credentials are scoped to the RP. Synced passkeys may depend on a platform provider; offer device-bound security keys as an independent alternative.

The reversible implementation under `tooling/identity-engine-prototype/` is a
separate Node/Vite package using pinned SimpleWebAuthn server and browser packages.
It binds to loopback, stores state only in memory, uses one server-owned synthetic
principal, and never grants application authority. Nothing under `src/` imports it.
The account-to-principal consistency proof remains separately isolated under
`tooling/identity-engine-proof/`.

## Delivery gates
1. Inventory existing authentication and test fixtures; select library and durable production RP domain. The prototype library is selected; the durable domain remains open.
2. Implement and execute isolated registration and authentication prototype with server-side verification. The surface and dependency-free contract tests exist; installed-library build and real ceremonies still require execution.
3. Implement multi-credential enrollment, revocation and recovery.
4. Integrate Atlas in staging, then independent application SDK.
5. Independent security review, privacy review, accessibility and recovery drills before production.
No production claims, biometric enrollment, durable credentials, application runtime changes, or deployment are made by the prototype.
