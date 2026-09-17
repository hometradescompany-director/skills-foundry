# Broken Arrow Supplement S — Semantic Reconstruction Compression

Date: 2026-09-17  
Status: research and falsification supplement  
Target: HIR / HSN / HSL / Holoñata semantic core  
Branch lineage: `harden/holonata-broken-arrow-v0-1`

## Purpose

This supplement records a stronger, testable compression hypothesis discovered after the first Broken Arrow hardening pass.

The claim under test is **not** that arbitrary high-entropy data can be losslessly compressed without bound. The claim is narrower:

> Repeated semantic workloads may spend large amounts of storage, context and transmission budget re-describing structure that is already shared. If HIR makes that shared structure explicit, HSL gives it stable semantic identity, and HSN serializes references/deltas canonically, then future representations may increasingly pay for novelty rather than repeatedly paying for invariant structure.

This is an architectural compression hypothesis by reconstruction, not a claim to defeat information theory.

## Working model

A naive representation often behaves conceptually like:

```text
A = complete description of world/state A
B = complete description of world/state B
C = complete description of world/state C
```

The candidate Holoñata shape is:

```text
R  = shared semantic structure
A  = R + delta(A)
B  = R + delta(B)
C  = R + delta(C)
```

A later form may additionally express:

```text
delta(B) = transform(delta(A), event_427)
```

The expected gain, if any, comes from factoring repeated structure into stable semantic identity, relations, transformations and deltas. The gain must be measured with the cost of the shared structure included.

## Recursive compression ladder

The candidate ladder is:

```text
instance
  -> pattern
    -> family
      -> relationship
        -> transformation
          -> grammar
            -> generative rule
```

Each higher layer is permitted only when it preserves the lower-layer semantics required by the declared fidelity contract. A smaller representation is not automatically a better one.

## Governing invariants

Compression may change representation. It must not silently rewrite the authoritative event field.

At minimum, a valid experiment must preserve or explicitly declare loss for:

- identity;
- state;
- event identity and temporal ordering;
- relationships;
- time semantics;
- authority and stewardship;
- observation status;
- provenance and attribution;
- disagreement and contradiction;
- uncertainty and confidence;
- typed absence;
- projection boundaries;
- the distinction between source events and derived views.

The source event field remains authoritative. A compressed semantic projection is never allowed to become retroactive proof that its own abstraction was historically true.

## Primary falsification question

Can HIR / HSL / HSN represent a real semantic workload with less total storage/context/transmission cost while preserving the declared semantics and without moving a larger hidden cost into reconstruction?

Use total system cost, not token count alone:

```text
C_total = C_storage + C_transmission + C_context + C_reconstruction
```

Any reported result must state which terms are measured directly, which are estimated, and which are not yet measured.

## Broken Arrow experiment A — one event field, many projections

### Setup

1. Select one bounded authoritative event field.
2. Produce multiple legitimate projections of the same field for different models, users or tasks.
3. Baseline the cost of constructing and transmitting each projection independently.
4. Represent the field once in HIR, serialize canonically through HSN, reference shared HSL semantics, then derive the same projections.
5. Compare semantic fidelity and total cost.

### Required measurements

- baseline source bytes and tokens;
- HIR bytes/tokens;
- HSN bytes/tokens;
- HSL dictionary/address cost;
- one-time shared cost versus amortized repeated cost;
- projection bytes/tokens;
- reconstruction CPU time;
- reconstruction latency;
- peak memory;
- event recall;
- temporal-order recall;
- relationship recall;
- provenance recall;
- authority recall;
- uncertainty recall;
- typed-absence recall;
- contradiction/disagreement preservation;
- canonical round-trip status.

### Failure condition

If the representation looks small only because the dictionary, prompt, model prior, cache or reconstruction machinery is excluded from the accounting, the result is invalid.

## Broken Arrow experiment B — repeated-state delta chain

Use a sequence where most structure is stable and a minority of facts change over time.

Compare:

1. repeated complete snapshots;
2. ordinary structural diffs;
3. HIR event/relationship deltas with HSL semantic addresses and canonical HSN encoding.

The test should reveal whether semantic deltas outperform ordinary byte/JSON diffs because they reuse meaning rather than only repeated character sequences.

A result that wins only because the corpus is artificially repetitive is not sufficient. Repeat on heterogeneous real workloads.

## Broken Arrow experiment C — independent reconstruction

Compression that can only be reconstructed by the system that authored it may be prompt caching in ceremonial clothing.

For each candidate compressed representation:

1. author the source representation in one implementation/model boundary;
2. hand only the declared HIR/HSN/HSL contract plus required dictionaries to an independent implementation/model;
3. reconstruct the target projection;
4. score semantic invariants against the authoritative source.

Record any undeclared outside knowledge required for success.

## Broken Arrow experiment D — adversarial semantic collapse

Deliberately construct cases where surface similarity is high but meaning must remain distinct:

- same actor, different authority;
- same action, different time;
- same wording, contradictory evidence;
- same state, different provenance;
- same event description, different observer;
- same relationship label, different direction;
- absence versus unknown versus deleted versus superseded;
- two aliases that appear synonymous but carry different versions or namespaces.

The compression layer fails if it merges these merely because they are cheaper to encode together.

## Broken Arrow experiment E — expansion-bomb resistance

A tiny semantic payload must not be able to force unbounded reconstruction.

Any future recursive/dictionary compression design must define and enforce, before runtime admission:

- maximum reconstruction depth;
- maximum expanded node/record count;
- maximum total expanded bytes;
- maximum expansion ratio;
- cycle detection;
- per-request reconstruction budget;
- deterministic cancellation on budget exhaustion;
- namespace/dictionary authenticity checks;
- version pinning;
- fail-closed handling for unresolved semantic references.

The system should be able to generate large useful projections from compact descriptions without becoming a decompression bomb.

## Benchmark accounting rules

Every result must report at least four columns:

| Component | Baseline | Holoñata candidate | Notes |
| --- | ---: | ---: | --- |
| Stored representation | | | Include shared dictionaries proportionally and in full |
| Context/transmission | | | Record tokenization/model used |
| Reconstruction compute | | | CPU/GPU time, latency, peak memory |
| Semantic fidelity | | | Invariant-by-invariant, not one opaque score |

Also record cold-start and warm/amortized performance separately. Shared structure is allowed to amortize, but the first-copy cost must not disappear from the report.

## Explicit non-claims

This supplement does **not** establish that:

- arbitrary data can be compressed without information-theoretic limits;
- model weights or data centres cease to matter;
- Fibonacci sequencing is mathematically optimal for compression;
- semantic reconstruction is automatically cheaper than token transmission;
- Holoñata already achieves major compression ratios;
- synthetic round-trip success proves real-world generality;
- semantic similarity permits destruction of source events or provenance.

Fibonacci-style sequencing may remain a design heuristic or corpus-generation heuristic until measurement establishes a stronger mathematical role.

## Candidate success statement

A legitimate positive result must look like:

> For workload W, under fidelity contract F, Holoñata reduced measured total representation/context/transmission cost by X while adding reconstruction cost Y, preserved invariants I, explicitly declared losses L, and reproduced the result across implementations/models Z.

Anything stronger should wait for evidence.

## Candidate kill statements

The hypothesis should be weakened or rejected for a workload if any of the following survives attempted repair:

- semantic/provenance/authority loss is required to obtain the compression ratio;
- reconstruction compute exceeds the savings at realistic scale;
- dictionary growth approaches the size of the supposedly compressed corpus;
- the result depends materially on undocumented model priors;
- the result disappears under independent reconstruction;
- the gain is no better than ordinary deduplication/delta encoding after fair accounting;
- cross-version HSL drift makes old representations ambiguous;
- adversarial aliases or recursive references can cause unsafe expansion.

## Next research artifact

Build a benchmark corpus with three tiers:

1. **hand-adjudicated micro cases** for exact semantic invariants;
2. **real bounded event fields** for repeated-projection and repeated-state tests;
3. **large synthetic stress corpora** only after the first two tiers establish the grammar and scoring method.

The benchmark harness should report both compression economics and semantic survival. Do not optimize the encoding before the scoring contract can detect a lie.

## Broken Arrow disposition

The hypothesis is now precise enough to attack.

The next legitimate step is measurement, not proclamation: determine whether semantic factoring and reconstruction actually lower total system cost on realistic workloads while preserving the event/provenance contract.

If it survives, promote the mechanism with the evidence attached. If it fails, keep the failure path as part of the Holoñata provenance rather than sanding it out of history.
