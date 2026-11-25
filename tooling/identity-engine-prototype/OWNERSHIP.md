# Owns

- Disposable in-memory prototype sessions, WebAuthn ceremonies, verified credential metadata, and minimized prototype receipts.
- The localhost-only test-session bootstrap used to demonstrate registration without inventing a production identity source.

# Knows

- WebAuthn verification results supplied by the pinned SimpleWebAuthn adapter.
- The proposed principal, credential, session, authority, and witness boundaries owned by `modules/identity-engine/`.
- The existing Foundry application only as a boundary that must not import or route to this prototype.

# Emits

- `registration-options`, `registration-verification`, `authentication-options`, `authentication-verification`, and `credential-revocation` receipts consumed only by local prototype inspection.
- Every receipt explicitly records `authorityGranted: false` and retains no raw ceremony payload.

# Relates

- Credentials reference one server-owned synthetic principal by opaque ID.
- Ceremonies reference one prototype session and optional principal by opaque ID.
- No relationship grants application authority, founder status, tenant membership, or a production session.
