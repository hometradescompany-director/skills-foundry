# Proposed integration contracts
These are conceptual interfaces, not implemented endpoints.
- Principal: stable opaque ID, tenant scope, lifecycle status.
- Credential: opaque ID, principal ID, RP ID, public key, lifecycle status, creation and revocation timestamps.
- Ceremony: server challenge reference, purpose, expiry, consumed state; no reusable challenges.
- Session: principal ID, tenant, authentication time, assurance context, expiry and revocation state.
- Authority: independently evaluated application-scoped permissions; deny by default.
- Delegation: bounded scope, audience, expiry, revocation; separate from human authentication. Agents use workload credentials, not simulated biometrics.
- Witness receipt: event ID, pseudonymous principal reference, event type, outcome, timestamp and policy version. Evidence only, not an authorization grant. Minimize retention and restrict access.

## Atlas adapter
Map existing user IDs explicitly to stable principal IDs; prevent silent account linking. Preserve existing access controls and rollback path. Keep browser fixtures isolated from production, with explicit test-only session injection and negative tests proving the bypass cannot ship. Verify authenticated shell bootstrap before downstream browser suites. No changes to Atlas in this PR.

## Isolated prototype mapping

`tooling/identity-engine-prototype/` exercises the Principal, Credential, Ceremony,
Session, and Witness receipt shapes with one synthetic principal and in-memory
state. Its HTTP endpoints are tooling contracts, not application endpoints. The
local bootstrap chooses the principal entirely server-side; registration and
authentication request bodies cannot supply identity, tenant, role, founder, or
authority facts.

The prototype does not implement the Authority or Delegation contracts. Every
result and receipt states that authority is not granted. The separate
`tooling/identity-engine-proof/` resolves attributed account links as data
consistency only and likewise cannot issue authentication, authority, or sessions.

## Acceptance tests
Registration, login, invalid origin/RP, expired and replayed challenge, missing user verification, duplicate credentials, credential revocation, multi-device recovery, tenant isolation, session expiry, unauthorized delegation, keyboard/mobile accessibility, and failure-safe audit receipts. Production release requires executed tests and review evidence.
