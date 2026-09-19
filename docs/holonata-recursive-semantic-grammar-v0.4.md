# Holoñata Recursive Semantic Grammar v0.4

Status: bounded experimental implementation  
Lineage: Broken Arrow semantic reconstruction ladder  
Parent rung: corpus compression shootout v0.3

## Purpose

This rung implements the first executable `grammar -> generative rule` step from the recursive compression ladder.

It does not create a new truth store and it does not replace the authoritative event field. It factors repeated semantic subtrees into deterministic reusable rules, then reconstructs exact source values through explicit references.

## Architecture

**Owns:** one derived semantic grammar document plus reconstruction receipts.

**Knows:** bounded JSON-semantic snapshots, deterministic canonical ordering, fidelity contracts, and reconstruction budgets.

**Emits:** no runtime events and grants no authority. The benchmark emits only descriptive receipts.

**Relationships:** extends the existing Holoñata reconstruction and fidelity machinery. It is intended to sit after the v0.3 corpus shootout and before any stronger claim about generative semantic compression.

## Rule selection

Candidate subtrees are counted across the supplied snapshots. A rule is eligible only when:

- it occurs at least `minOccurrences` times;
- its canonical source form meets `minSourceBytes`;
- it survives the deterministic maximum-rule budget.

Candidates are ranked by estimated repeated-source potential, then by source size, then canonical lexical order. Selected rules are encoded smallest-first so larger rules may reference already-defined smaller rules.

That permits bounded recursive factorisation without forward references.

## Reconstruction safety

Reconstruction fails closed on:

- missing rule references;
- duplicate rule identities;
- duplicate root identities;
- rule cycles;
- depth exhaustion;
- node-budget exhaustion;
- rule-expansion exhaustion;
- output-byte exhaustion;
- duplicate object keys inside the encoded grammar.

Compact input is therefore not permission for unbounded expansion.

## Fidelity and claim gate

The benchmark may mark a specimen as an admissible bounded compression claim only when:

1. every snapshot reconstructs exactly;
2. the supplied fidelity contract is satisfied;
3. the complete serialized grammar is smaller than the canonical source representation.

This standing is local to the tested specimen. It does not establish superiority over ordinary diffs, gzip/zstd, token compression, model-native priors, or information-theoretic limits.

## Explicit non-claims

This implementation does not establish that:

- Holoñata is generally the best compressor;
- recursive grammar extraction is mathematically optimal;
- byte savings imply token savings;
- a grammar rule is historically or ontologically true;
- a repeated pattern gains authority by recurrence;
- generated projections may overwrite source events;
- a synthetic benchmark proves production-scale economics.

## Next legitimate rung

Measure the v0.4 grammar against the same corpus surface as v0.3 and add:

- ordinary structural-diff comparison;
- gzip/zstd comparison;
- tokenizer-specific counts;
- reconstruction latency and CPU time;
- peak memory;
- independent implementation reconstruction;
- dictionary/version drift tests;
- adversarial near-duplicate semantics where cheaper merging would be wrong.

The grammar is useful only if the accounting remains allowed to say **no**.
