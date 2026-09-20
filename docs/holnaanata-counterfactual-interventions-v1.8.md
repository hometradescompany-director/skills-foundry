# HOLNAANATA Counterfactual Intervention Field v1.8

**Date:** 2026-09-20  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCounterfactualIntervention/v1.8`

## Purpose

Wire together existing HOLNAANATA constraint, cascade, path, basin and causal-hypothesis machinery into a bounded counterfactual branch comparison.

The core sequence is:

`historical anchor -> declared intervention -> alternate cascade -> divergence receipt -> terminal comparison -> optional observer-memory reconciliation -> bounded minimal intervention search`

This is a model of declared counterfactual structure. It is not a time-travel model, prediction engine or proof of causation.

## Counterfactual anchor

An anchor names the source event under discussion plus evidence and provenance references. It does not grant authority to rewrite history. It marks the point from which a caller may construct a hypothetical branch.

## Branch divergence

A baseline and counterfactual scenario are simulated with the existing bounded cascade engine. The receipt records:

- first divergence depth;
- cumulative signal-set difference by depth;
- Jaccard similarity by depth;
- full-closure similarity;
- terminal-only similarity;
- affected actors;
- changed signal identities;
- depth change;
- bounded structural amplification ratios.

The amplification ratio is deliberately weaker than a physical Lyapunov exponent or causal effect estimate.

`structural amplification != Lyapunov exponent`

`modeled divergence != causal proof`

## Basin relation

If both runs halt at fixed points, the terminal projections are compared.

Possible standing:

- `same-terminal-basin`
- `different-terminal-basin`
- `unresolved`

This allows a small upstream change to be classified as disappearing, preserving the same terminal outcome, or landing in a different modeled terminal basin.

## Observer branch memory

An observer-memory receipt can compare remembered branch references against the current branch.

This models asymmetric continuity such as:

`memory(branch A) + current state(branch B)`

The receipt separates compatible current references from branch-foreign references and explicitly preserves:

- `memoryTruthClaimed: false`
- `causalProofClaimed: false`
- `authorityGranted: false`

A remembered branch is evidence of a declared memory record, not automatic truth about the current branch.

## Minimal intervention cuts

The bounded cut search asks:

> Among the explicitly supplied intervention variants, which smallest intervention set reaches a declared terminal target?

The receipt intentionally carries:

- `suppliedVariantSpaceOnly: true`
- `globalMinimalityClaimed: false`

Therefore a one-change result means only that one supplied one-change variant satisfied the target. It does not prove no smaller intervention exists outside the tested set.

## Relationship to existing layers

This module composes rather than replaces:

`constraint field`
-> `transitionability`
-> `path dependence / hysteresis`
-> `coupled fields`
-> `bounded cascade`
-> `fixed-point / terminal basins`
-> `causal hypothesis ledger`
-> **counterfactual intervention field**

No new truth store, authority layer or event registry is introduced.

## Butterfly-effect interpretation

The ordinary phrase "butterfly effect" is operationalized here as a bounded question:

> When two declared scenarios differ by a small explicit intervention, how quickly and how far do their modeled trajectories diverge, and do they finally settle into the same or a different terminal basin?

The architecture refuses the stronger shortcuts:

`small difference + large divergence != destiny`

`repeated convergence != inevitability`

`counterfactual success != causal mechanism proven`

`modeled minimal cut != globally minimal cause`

## Next deepening

1. integrate explicit constraint-field perturbation receipts before cascade;
2. track cross-actor coupling hops directly rather than through actor-bearing signals alone;
3. connect observer branch memory to HIR evidence and correction ledgers;
4. add path/hysteresis comparison after apparent branch reconvergence;
5. generate bounded intervention variants from declared candidate changes rather than requiring all variants from callers;
6. compare counterfactual receipts against later observed event sequences without retroactively turning matches into proof.
