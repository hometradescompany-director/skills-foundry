# HOLNAANATA Source Witness Comparison v0.5

Status: append-only bounded comparison receipts over source-witness reconciliation.

## Why this is separate

Witness reconciliation says which concrete locators are being compared.

Comparison says what an attributable review actually found.

These are different events and must not be collapsed.

## Architecture ownership

- **Owns:** comparison events, evidence references, comparison chronology and explicit predecessor/supersession lineage.
- **Knows:** an existing locator alignment, its locator pair, existing provenance receipts and an attributable comparison actor.
- **Emits:** HIR events, time anchors, provenance and derived comparison relations.
- **Relates:** comparison event -> alignment; successor comparison -> predecessor comparison.

It does not own conflict resolution. Parallel incompatible comparison results belong in the existing HOLNAANATA Conflict Ledger.

## Comparison methods

v0.5 names the method rather than pretending all comparisons are equivalent:

- `metadata-review`
- `digest-exact`
- `bounded-text`
- `manual-text`
- `semantic-review`

## Results

- `equivalent`
- `variant`
- `contradicted`
- `unresolved`

The result is the result of the bounded comparison event. It is not an upgrade of the source document into universal truth.

## Append-only supersession

The first comparison has no predecessor.

A later comparison for the same alignment must explicitly reference the latest comparison as `predecessorComparisonRef`.

The earlier comparison remains in the event history.

A new comparison cannot arrive earlier in time than the latest comparison.

A parallel result without predecessor is rejected by this module. If genuinely independent comparison results must coexist, represent their competing claims through the existing Conflict Ledger rather than silently selecting a winner here.

## Corpus-zero standing

The first Oahspe comparison fixture is intentionally modest:

- scan locator vs transcription locator;
- metadata review only;
- result remains `unresolved`;
- evidence references point to the two existing locator provenance receipts.

No exact textual equivalence is claimed by the corpus fixture.

## Invariants

`comparison != source truth`

`new comparison != deletion of old comparison`

`supersession != erasure`

`parallel disagreement != automatic winner`

`comparison occurrence != execution authority`

`metadata review != textual equivalence`

`semantic review != byte identity`

## Next deepening

Run a real bounded-text comparison against a located passage, then route any genuine cross-witness contradiction through the existing Conflict Ledger.
