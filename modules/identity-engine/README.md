# Foundry Identity Engine
Status: proposed, not operational. A portable human identity and passwordless authentication module for Atlas and other applications. Use WebAuthn/FIDO2 with local device verification; never collect biometric templates. Google sign-in is optional, not a prerequisite. Stable principal IDs are separate from credentials, roles and delegation.

## Architecture
Client -> WebAuthn relying party -> credential registry -> session issuer -> application adapter. Use established audited libraries, not custom cryptography. For federation use OpenID Connect authorization code with PKCE. Start with an adapter to existing Atlas authentication; no replacement until parity is demonstrated. Choose a durable HTTPS relying-party domain before enrollment; credentials are scoped to the RP. Synced passkeys may depend on a platform provider; offer device-bound security keys as an independent alternative.

## Delivery gates
1. Inventory existing authentication and test fixtures; select library and RP domain.
2. Implement isolated registration and authentication prototype with server-side verification.
3. Implement multi-credential enrollment, revocation and recovery.
4. Integrate Atlas in staging, then independent application SDK.
5. Independent security review, privacy review, accessibility and recovery drills before production.
No production claims, biometric enrollment, credentials, dependencies or runtime changes in this proposal.
