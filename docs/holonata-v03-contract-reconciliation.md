# Holoñata v0.3 contract reconciliation

This note reconciles the requested contract slices with their current owners in
Skills Foundry. The linked source PRs remain unchanged; this reconciliation adds
only behavior absent from the existing owner modules. It does not create a
second Atlas truth store or change import authority, deployment, or private
plugin payloads.

## Dispositions

### PR #15 — Temporal semantics

Source: [Temporal semantics for Holoñata](https://github.com/hometradescompany-director/skills-foundry/pull/15).

**Existing owners:** `src/lib/holonata/types.ts` (`TemporalAnchor`) and
`schema.ts` own HIR temporal shape; `reality-format.ts` owns timeline ordering;
`transformation-field-query.ts` owns transformation time windows.
`src/lib/holonata/event-ledger.ts` separately owns `SemanticEvent` timestamps.

**Mainline coverage:** HIR anchors carry sequence, point/interval strings, and
clock metadata; the reality timeline sorts those anchors, while transformation
queries require one unambiguous `at` anchor. The separate event ledger already
distinguishes `occurredAt` from `recordedAt`. None provides observation/capture
fields or normalized instant comparisons for that event-ledger contract.

**Disposition — integrated:** retain the existing event ledger as owner, add
optional observation and capture times, normalize all supplied times to UTC in
a returned projection, and compare ordering by instant. Event inputs are not
modified. Focused tests cover normalization, impossible capture ordering,
ingestion ordering, and invalid timestamps. Canonical HIR anchors and reality
timeline behavior are unchanged.

**Owner decision needed:** decide whether timestamp validation and
normalization should also apply to canonical HIR anchors and reality timeline
ordering, or remain scoped to the event-ledger ingestion contract.

### PR #16 — Correction ledger

Source: [Correction ledger for Holoñata](https://github.com/hometradescompany-director/skills-foundry/pull/16).

**Existing owner:** `src/lib/holonata/conflict-ledger.ts`
(`SemanticClaim`, `ConflictResolution`, `appendConflictResolution`), with the
append-only boundary documented in
`docs/holnaanata-conflict-ledger-v1.5.md`.

**Mainline coverage:** conflict resolutions already preserve historical claims
and require an attributable successor for `superseded-by`. They do not model
non-conflict claim corrections as separate records.

**Disposition — integrated:** add `ClaimCorrection` records referencing both
the corrected and replacement claims, source, provenance, effect, and time.
Appending validates the references and preserves the prior claims and record
array.

### PR #18 — Semantic query plans

Source: [Semantic query plans for Holoñata](https://github.com/hometradescompany-director/skills-foundry/pull/18).

**Existing owner:** `src/lib/holonata/transformation-field-query.ts`
(`TransformationFieldQuery`, `transformationFieldQuery`).

**Mainline coverage:** optional event, standing, lineage, and time filters
already scope transformation queries, but callers had no strict plan that
required scope and capped returned results.

**Disposition — integrated:** add `scopedTransformationFieldQuery`, requiring
explicit event references and an integer result limit from 1 through 1,000;
existing unplanned query behavior remains compatible.

**Owner decision needed:** the source proposal's `includeSuperseded` flag has no
defined meaning for transformation-event queries. Decide whether this belongs
to a future claim/evidence query owner before adding it; it is not inferred here.
Also decide whether PR #18 is limited to transformation-field queries or
intends a broader query API across HIR record types; no general query owner is
established by the current modules.

### PR #22 — Schema migration contracts

Source: [Schema migration contracts for Holoñata](https://github.com/hometradescompany-director/skills-foundry/pull/22).

**Existing owners:** `src/lib/holonata/schema.ts` owns HIR structural parsing,
`src/lib/holonata/hir.ts` owns semantic validation, and
`src/lib/holonata/hsn.ts` owns HSN wire-version parsing.

**Mainline coverage:** HIR and HSN declare version `0.1` and reject unsupported
formats; no migration contract or migration receipts existed.

**Disposition — integrated, declarative only:** add version-transition
contracts requiring forward, reverse, and evidence references. Append-only
receipts bind a transition to a subject and evidence, check version continuity,
and normalize receipt time. This does not execute migrations or alter HIR/HSN
parsing.

**Owner decision needed:** choose the runtime version-dispatch owner and the
policy for transformations that cannot be losslessly reversed before adding
executable migration behavior.

### PR #24 — Benchmark accounting

Source: [Benchmark accounting for Holoñata](https://github.com/hometradescompany-director/skills-foundry/pull/24).

**Existing owner:** `src/lib/holonata/compression-benchmark.ts`, with its
measurement boundary documented in
`docs/holonata-compression-economics-v0.2.md`.

**Mainline coverage:** it already measures serialized representation,
shared-overhead, reconstruction, cold/amortized byte cost, and fidelity; the
existing focused benchmark tests exercise these receipts. The documented scope
explicitly excludes tokens, latency, CPU, memory, and model-prior dependence.

**Disposition — covered within the existing byte-accounting contract; broader
total-system-cost work deferred.** The source slice's four raw numeric cost
terms do not define comparable units or a measurement boundary, so summing them
would create a misleading total.

**Owner decision needed:** define the system boundary, evidence sources, and
normalization/weighting for non-byte costs. Also decide separately whether the
benchmark module should become a public barrel export.

### PR #26 — Namespace federation

Source: [Namespace federation for Holoñata](https://github.com/hometradescompany-director/skills-foundry/pull/26).

**Existing owners:** `src/lib/holonata/identity-registry.ts` owns canonical
identities and aliases; `src/lib/holonata/symbols.ts` owns versioned HSL
addresses and address collision checks.

**Mainline coverage:** aliases already carry namespace, version, and evidence,
and HSL addresses are namespace/version-qualified. Alias resolution, however,
did not accept a namespace/version scope, and there was no source-linked
namespace owner registry.

**Disposition — integrated, bounded:** make alias resolution scope-aware and
add `namespace-federation.ts` to validate versioned mounts, provenance, and
conflicting owners. This does not define cross-system translation or admission
policy.

**Owner decision needed:** assign an owner and contract for federation
handshakes, translation, and cross-boundary import policy before extending this
mount registry into those capabilities.

### PR #29 — Receipt chain

Source: [Receipt chain for Holoñata](https://github.com/hometradescompany-director/skills-foundry/pull/29).

**Existing owners:** `src/lib/holonata/authority-receipts.ts` owns scoped
authority evaluation; `src/lib/holonata/evidence-ledger.ts` owns evidence
standing. Neither linked receipts into a tamper-evident ordered sequence.

**Disposition — integrated:** add an ordered SHA-256 continuity receipt chain
using Web Crypto, with predecessor linkage and timestamp checks. The module
contains no Node-only imports. Verification also requires a separately retained
expected head hash so mutations to the final receipt are detectable; a digest
establishes byte continuity, not payload truth or authority.

## Evidence and limits

The original PR descriptions are the source for each requested slice. Existing
owners and gaps above are assessed from the named current-main modules and
their focused tests. New records link to source/evidence references rather than
rewriting source claims or canonical events. Deferred clauses remain explicit
owner decisions and are not represented as implemented.
