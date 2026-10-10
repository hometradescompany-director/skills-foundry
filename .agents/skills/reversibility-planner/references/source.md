# Retained source: docs/holnaanata-reversibility-v0.6.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Reversibility v0.6

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataReversibility/v0.6`

## Purpose

Represent reversibility without turning missing reverse evidence into a false claim of irreversibility.

The central distinction is:

`no known reverse != irreversible`

## Reversibility standing

v0.6 supports four explicit standings:

- `declared-reversible`
- `declared-asymmetric`
- `declared-irreversible`
- `unknown`

A missing rule projects to `unknown`.

Only an attributable rule may declare reversibility or irreversibility.

## Reverse candidate

A reversible or asymmetric rule must name the reverse candidate.

An irreversible rule must not name one.

A reverse candidate means only:

> the model has an explicitly declared reverse transition.

It does not mean:

- the actor has authority to execute it;
- the actor has the capability to execute it;
- the transition is affordable;
- the reverse event occurred;
- the original state will be restored.

## Asymmetric reversal cost

Forward and reverse transitions may carry different cost vectors.

The comparison preserves per-dimension deltas across:

- time;
- energy;
- money;
- risk;
- information;
- coordination.

This provides a direct representation for cases where:

`A -> B`

is available cheaply while:

`B -> A`

is available only at higher cost.

The existence of a reverse path therefore does not imply symmetry.

## Restoration boundary

The implementation hard-codes:

`restorationClaimed: false`

on reversibility evaluation and reversal-attempt receipts.

This matters because path dependence and hysteresis may mean that performing a reverse-looking event does not reconstruct the earlier full state.

So:

`reverse event != restored history`

and:

`reverse event != restored context`

and:

`reverse event != restored cost surface`

## Research direction

The next useful layer is irreversible capability and coupled transition effects:

1. an event may create a capability that persists after context restoration;
2. one actor's transition may change another actor's reachable event-space;
3. reverse cost may depend on the path taken into the current state;
4. a system may expose a nominal reverse event while retaining hysteresis residue;
5. reconstructed state may need to declare which invariants were restored and which were not.


