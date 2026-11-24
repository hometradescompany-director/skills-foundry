# Retained source: docs/holnaanata-fixed-point-basins-v1.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Fixed-Point Basins v1

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataFixedPointBasins/v1`

## Purpose

Deepen bounded cascade analysis by asking whether different declared initial conditions settle into the same modeled fixed-point signal set.

The core question is:

> **Do multiple explicitly declared semantic scenarios converge to the same bounded closure under the same rule grammar?**

## Fixed point

A scenario counts as a fixed point only when bounded cascade halts with:

`haltedReason = fixed-point`

These do **not** count as fixed points:

- cycle;
- max-depth;
- max-signals.

Those remain unresolved scenarios.

## Basin

A basin is a set of scenarios whose completed fixed-point signal sets are exactly identical after canonical identity sorting.

The basin therefore groups:

`different scenario identity -> same final modeled signal set`

It does not mean:

- physical equilibrium;
- social equilibrium;
- optimality;
- desirability;
- stability in every perturbation;
- proven causation.

Every projection preserves:

- `equilibriumClaimed: false`
- `optimalityClaimed: false`
- `causalProofClaimed: false`

## Why seeds remain visible

The current v1 fixed-point signature includes seed identities because the cascade receipt preserves the complete modeled signal set.

Therefore two scenarios that both derive a common terminal signal but retain different seed signals are **not** silently collapsed into one basin.

That is intentional.

A later projection may define a narrower terminal-only equivalence class, but that would be a separate declared projection with explicit loss.

## Perturbation similarity

Two final signal sets may also be compared with Jaccard similarity:

`|intersection| / |union|`

This is a structural set comparison only.

It does not establish semantic equivalence of the elements, causal similarity of the histories, or equal downstream behavior.

## Relationship to prior layers

The current line now supports:

`context constraints`
-> reachable event-space
-> transitionability
-> transition cost / optionality
-> path dependence / hysteresis
-> capability dynamics
-> coupled fields
-> bounded cascade
-> progress witness
-> fixed-point basin comparison

Each layer is a projection over explicit records rather than a replacement truth store.

## Research direction

1. terminal-only versus full-history basin projections;
2. perturb one constraint at a time and measure basin changes;
3. measure whether a fixed point survives source-event substitution;
4. connect fixed-point recurrence to Progress Witness without equating recurrence with gravity-well standing;
5. distinguish attractive basin size from normative desirability;
6. compare modeled basin structure against later observed event sequences.


