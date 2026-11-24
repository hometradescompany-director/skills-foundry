# Skills Foundry release policy

Status: operating policy, not a release.

A release candidate must have:
- complete Foundry validation passing;
- relevant retained semantic/core workflows passing;
- export artifacts reproducible from the recorded source commit;
- provenance and version metadata present;
- experimental claims bounded by their actual benchmark evidence.

Use semantic version tags for the Foundry itself and explicit versions for exported skills/capabilities. Record source SHA, validation receipts, known limitations, and rollback/replacement path.

A merge is not automatically a release.
