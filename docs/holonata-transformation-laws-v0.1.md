# Holoñata Transformation Laws v0.1

**Date:** 2026-09-20

## Purpose

Fusion and fission are now first-class Holoñata topology transformations. This note defines the next layer: how to evaluate a forward transformation together with an explicit opposite-kind reverse transformation.

The key distinction is:

- **topology restoration** asks whether the original holon boundary and identity set are restored;
- **semantic restoration** additionally asks whether declared information loss occurred;
- **historical equivalence** asks whether the timeline is identical.

A real forward/reverse pair can restore topology exactly while never restoring history. The two events remain part of the append-only path.

## Placement

This is not a registry and not a new Atlas spine layer.

**Owns:** derived restoration/fidelity receipts for already-recorded fusion/fission pairs.

**Knows:** HIR transformation events, identities, lineage relations, provenance, and declared loss.

**Emits:** derived receipts only. It does not create a new truth event, grant authority, or claim external occurrence.

**Relationships:** references existing fusion/fission events and their explicit `reverses-event` relationship.

## Laws encoded

### 1. Opposite-kind law

A declared reverse of fusion must be fission. A declared reverse of fission must be fusion.

Same-kind repetition may be meaningful, but it is not treated as the inverse operation.

### 2. Explicit reverse-link law

A reverse candidate is not inferred from visual similarity. The later transformation must carry an explicit `reverses-event` relationship to the earlier transformation.

### 3. Boundary-closure law

For fusion:

`A + B -> C -> A + B`

the reverse fission must begin from `C`.

For fission:

`C -> A + B -> C`

the reverse fusion must end at `C`.

### 4. Identity-set restoration law

Boundary closure alone is insufficient.

`A + B -> C -> A + D`

closes the composite boundary but does not restore the original topology. The receipt exposes persistent loss `B` and persistent gain `D` through the existing path-dependence/hysteresis machinery.

### 5. Loss law

An exactly restored identity topology may still be semantically non-exact if either transformation declared loss.

Example:

`A + B -> C [loss: transient-cohesion] -> A + B`

Topological restoration: exact.

Historical equivalence: false.

Semantic exact restoration: false.

### 6. History law

A reverse transformation never deletes the forward event. Therefore:

`historyEquivalent = false`

for every real recorded forward/reverse pair.

This is intentional. Holoñata preserves the path.

## Existing machinery reused

The law layer deliberately reuses:

- `hysteresisReceipt` for persistent topology gains/losses;
- `evaluateFidelity` for required invariant and declared-loss accounting;
- HIR relationships for explicit reverse linkage;
- transformation payloads for source/output identity topology.

No parallel restoration store is introduced.

## Current restoration receipt

`transformationRestorationReceipt(doc, forwardEventRef, reverseEventRef)`

reports:

- opposite transformation kinds;
- boundary closure;
- exact topology restoration;
- history equivalence;
- losslessness;
- exact semantic restoration;
- persistent topology losses;
- persistent topology gains;
- combined declared loss;
- fidelity receipt;
- hysteresis receipt;
- explicit non-grant of authority and non-claim of occurrence.

## Why this matters

The distinction prevents a common compression error:

> same-looking present state != same path != same semantics

That rule applies beyond fusion/fission. It is a reusable causal invariant for recovery, rollback, reconciliation, migration, identity restoration, world-state generation, and any later Holoñata transformation family.


## Composition layer added in the same lineage

The executable surface now also includes transformation-chain, chronology, integrity, and lineage-closure receipts.

### Transformation chains

`transformationChainReceipt` replays an explicit sequence over an active identity boundary and reports:

- applicability;
- first failed transformation;
- boundary before/after each step;
- cumulative declared loss;
- identities introduced and removed from the active projection;
- net boundary delta;
- branch/composite peaks;
- exact boundary restoration.

`chronologicalTransformationChainReceipt` derives order from canonical event-time anchors and exposes equal-time ambiguity instead of using insertion order as hidden causality.

### Commutation

`transformationCommutationReceipt` evaluates whether two transformations can be replayed in either order over the same boundary and produce the same final topology.

This is deliberately weaker than causal independence or execution safety. It is a topology-level statement only.

### Integrity

`transformationIntegrityReceipt` verifies the recorded transformation itself:

- every input/output identity exists;
- provenance exists;
- the event has exactly one time anchor;
- lineage-edge cardinality matches the transformation arity;
- capability, authority, ownership and truth inheritance remain explicitly false;
- fusion does not silently synthesize state;
- fission does not silently partition state.

`transformationFieldIntegrityReceipt` aggregates those checks over a selected transformation field.

### Lineage closure

`lineageClosureReceipt` computes transitive descendants and ancestors across recorded fusion/fission events, including terminal descendants and minimum lineage depth.

`recombinationReceipt` asks whether a later fusion covers a declared set of contributing sources either directly or through transitive descendants.

These receipts are projections over the event field. They do not create ownership, biological ancestry, authority inheritance, causal sufficiency, or occurrence claims.

## Generative-cycle correction

The Piñata operation set now includes `compose`.

This repairs an earlier grammar mismatch in which the invariants referred to repeated composition while no explicit composition operator existed.

The bridge is:

`fusion -> compose`

`fission -> differentiate`

The concrete Holoñata transformation events remain richer than the generic Piñata operators. The bridge connects the layers without flattening them.


## Temporal lineage correction

Lineage traversal is event-time aware.

A source may not acquire an identity at a later transformation and then use that identity to traverse an older transformation. This prevents retroactive lineage contamination.

In other words:

`A -> B @ t2`

does not permit Holoñata to infer:

`A -> B -> C`

from a separate `B -> C @ t1` where `t1 < t2`.

### Lineage path witness

`lineagePathWitness(doc, sourceRef, targetRef)` returns the shortest temporally valid transformation path, including:

- identity path;
- exact transformation event references;
- event timestamps;
- chronology completeness;
- temporal monotonicity.

A missing path remains a negative result. It is not upgraded into proof that no relationship could ever exist outside the selected transformation field.

## Query-path rule

A lineage-scoped transformation query follows the actual lineage event path. It does not include an earlier unrelated event merely because that event touched an identity which became a descendant later.

This rule prevents future topology from rewriting past lineage.
