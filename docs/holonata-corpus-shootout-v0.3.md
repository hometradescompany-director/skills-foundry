# Holoñata Corpus Shootout v0.3

Status: executable comparative benchmark.

This rung extends the v0.2 compression economics harness. It does not introduce a second compressor or a new truth store.

## Comparison surface

Every corpus case compares three representations over the same bounded state history:

1. repeated complete snapshots;
2. an ordinary structural-diff chain built from the existing `stateValueDelta` / `StatePatch` machinery;
3. the Holoñata semantic delta chain with fidelity evaluation and bounded reconstruction.

The ordinary structural baseline is intentionally competitive. Holoñata receives no credit merely for being the system under test.

## Cold versus amortized cost

Shared semantic overhead is counted in full for cold-start cost:

```text
cold = representation + shared_overhead
```

When the same shared semantic structure is reused across multiple legitimate reconstructions, amortized cost is also reported:

```text
amortized = representation + shared_overhead / reuse_count
```

The cold value is never discarded. Amortization is a second view, not a replacement history.

## Claim gate

A Holoñata specimen may only mark `admissibleCompressionClaim=true` when all of the following hold:

- every requested snapshot reconstructs exactly;
- the declared fidelity contract is satisfied;
- the amortized Holoñata representation is smaller than the repeated full-snapshot baseline.

That flag does not claim general superiority, truth, authority, or information-theoretic novelty.

## Current corpus classes

The test suite includes:

- a highly repetitive state history, where shared structure should have a chance to pay for itself;
- a mixed-change history, where ordinary structural diffs are a serious competitor;
- a tiny state history, where compression overhead should often lose.

A benchmark that cannot report a loss is not a falsification harness.

## Still missing before a strong compression claim

v0.3 still does not measure:

- tokenizer-specific token counts;
- CPU time;
- wall-clock reconstruction latency;
- peak memory;
- cross-implementation reconstruction;
- dictionary authenticity and version drift under real corpora;
- general-purpose compressors such as gzip or zstd;
- model-prior dependence.

Those remain separate experimental rungs.
