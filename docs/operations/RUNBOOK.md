# Skills Foundry operational runbook

## Severity
- SEV-1: released capability bypasses authority/safety boundary, provenance is corrupted, or exported artifact cannot be traced to source.
- SEV-2: validation/export pipeline materially broken or produces inconsistent artifacts.
- SEV-3: bounded validation/tooling degradation with workaround.

## First response
1. Stop release/export of the affected capability.
2. Preserve source commit, generated artifact, validation receipts, and provenance chain.
3. Reproduce with the exact toolchain/version.
4. Withdraw or supersede the affected artifact rather than rewriting its history.
5. Re-run the retained validation set before restoration.

Until a formal on-call rotation exists, repository ownership is the escalation path.
