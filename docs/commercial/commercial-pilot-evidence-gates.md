# Commercial pilot evidence gates

Research baseline: 2026-11-26. Scope: 13 canonical public-source skill definitions listed in README, not a verified live storefront inventory.

## Observed catalog standing

System Architect 2.0.0: released. Remaining twelve: 1.0.0, tested. All thirteen sidecars report pending_export for contentHash and generatedArtifact and not_searched for consumer activation. Structural/fixture status is asserted by sidecars, not freshly executed. Corpus Extractor lastVerified 2026-10-06; others 2026-09-10. Migration Author additionally records checker execution.

Compatibility: Witness Integrator atlas only, existing Witness infrastructure required. Migration Author generic/atlas/htc-hub with Postgres/RLS/Data API requirements. Other eleven declare generic/atlas/htc-hub/harmony-hub.

Sources: [catalog](../../catalog), [validation](../../tooling/validation/README.md), [exporter](../../tooling/skill-exporter/README.md).

## Acceptance protocol

1. Reconcile storefront SKU, license, version and canonical source.
2. Use existing exporter for the declared target; capture release.json, manifest and content hash. An incompatible skip is not a successful installation.
3. Independently install exported bytes in a clean target; record runtime version and invocation.
4. Separate structural validation, deterministic tool tests and behavioural model trials. Existing prose fixtures do not execute models.
5. Capture negative case, actual output and evidence link. Keep unknowns typed.
6. Publish only claims supported by receipts; repeat after version changes.

Receipt fields: claim ID, artifact/version, commit, release digest, target/runtime, fixture, expected/actual outcome, evidence link, standing, reviewer, date, supersedes.

No private payloads, live credentials or production mutations. No tests executed in this research pass.
