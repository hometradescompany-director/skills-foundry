# Retained source: docs/holnaanata-path-dependence-v0.4.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Path Dependence and Hysteresis v0.4

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataPathDependence/v0.4`

## Purpose

Make historical path a first-class input to future transition cost without confusing path history with present visible state.

The core claim is deliberately narrow:

> **Two paths may arrive at the same visible state while retaining different historical transition chains, and those different histories may change the modeled cost of later transitions.**

This does not imply that every equal visible state is path-dependent. It creates a representation that can detect and test the possibility.

## Path signature

A path signature contains:

- actor identity;
- current visible state reference;
- ordered historical transition references.

The transition chain must be continuous and attributable.

Two path signatures may therefore satisfy:

`same visible state = true`

while:

`same history = false`

That distinction is the minimum semantic surface required for path dependence.

## Path-conditioned transition cost

A future candidate transition begins with a declared base cost vector.

Historical path may then apply evidenced deltas to that cost surface.

Example:

`base information cost = 5`

Path A may carry prior learning:

`delta = -2`

Path B may carry fragmentation:

`delta = +3`

The visible current state may be identical while the modeled future information cost differs.

The base cost remains recoverable. Path adjustments do not rewrite it.

## Hysteresis

The bounded hysteresis test uses three reachable sets:

`baseline -> constrained -> attempted restoration`

If the restored set differs from baseline, the receipt records:

- persistent losses;
- persistent gains;
- whether exact restoration occurred.

This is structural hysteresis only.

It does not decide:

- why the residue exists;
- whether it is desirable;
- whether a psychological mechanism exists;
- whether a physical hysteresis law applies;
- whether the earlier constraint caused the residue.

The receipt explicitly carries:

`causalClaimed: false`

## Why this matters

Without path history, a system can flatten:

`same visible state -> same future surface`

even when the historical transition chain matters.

HOLNAANATA v0.4 instead allows:

`same visible state + different path -> potentially different future cost surface`

This is especially relevant to:

- learned capability;
- accumulated debt;
- prior injury or degradation;
- cached knowledge;
- trust or coordination history;
- migration lineage;
- prior permissions and revocations;
- reconstruction history.

Those are examples of domains where path dependence may be testable, not claims that all such domains are governed by this model.

## Separation invariants

`same visible state != same history`

`same history != same cost surface`

`different cost surface != different authority`

`hysteresis observed != cause established`

`historical event != current state rewrite`

## Next deepening

The next research layer should test endogenous capability and irreversible transitions:

1. whether paying a transition cost creates a new capability;
2. whether capability expansion permanently changes future reachable sets;
3. whether some transitions are reversible only at higher cost;
4. whether multi-agent interactions create coupled hysteresis;
5. whether path compression can preserve enough history to reconstruct future cost surfaces without retaining every raw event in working context.


