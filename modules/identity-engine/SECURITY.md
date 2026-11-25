# Security and recovery design
Treat browser, network, clients and identity assertions as untrusted until verified. Require unpredictable short-lived single-use server challenges bound to ceremony and session; verify origin, RP ID, signature, user verification and credential ownership using a maintained WebAuthn library. Handle authenticator counters according to library guidance, including synced credentials. Store public keys and credential metadata only; never store fingerprints, face scans or private keys. Use secure HttpOnly cookies, session rotation, CSRF protections, rate limits, revocation and short-lived scoped tokens. Do not log secrets or raw authentication payloads.

The localhost prototype implements these boundaries with SimpleWebAuthn, exact
Host/origin checks, strict HttpOnly cookies, bounded JSON, route rate limits, and
challenges consumed before verification. Its local test-session bootstrap accepts
no client identity and can enroll only the first active credential. Later
enrollment requires recent passkey authentication. It is a demonstration control,
not a production authentication mechanism.

## Recovery
Enroll multiple independent credentials while authenticated with fresh verification. Offer offline high-entropy single-use recovery codes stored hashed, and hardware keys. Recovery must not rely on a fingerprint on an unregistered device, email alone for privileged accounts, or a single cloud provider. Apply notification, cooldown and additional independent approval for privileged recovery. Revoke lost credentials and affected sessions. Test device loss, stolen session, replay, phishing, account enumeration, recovery abuse and cross-tenant access.

## Founder enrollment
Verify founder identity through an existing trusted administrative process before binding the first credential. Require a second independent credential and offline recovery material before enabling privileged operations. No hardcoded founder identity, biometric collection, permanent superuser bypass or automatic authority escalation. Founder status and permissions are separately governed. Never commit recovery material.

## Prototype limitations

Prototype state is process-local and disappears on restart. The server keeps at
most 200 pseudonymous receipts, each explicitly non-authorizing, and retains no raw
WebAuthn response. The prototype refuses non-loopback and non-`localhost`
configuration. Durable storage, RLS/grants, recovery approval, Atlas authorization,
deployment, and independent review require separate designs.
