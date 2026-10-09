# Retained source: docs/holnaanata-coupled-fields-v0.7.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Coupled Fields v0.7

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCoupledField/v0.7`

## Purpose

Represent one actor's attributable event as an explicit modeled change to another actor's context without collapsing that relationship into authority, occurrence, or causal proof.

The bounded chain is:

`source actor event -> explicit coupling rule -> target context mutation -> target reachable-field change`

No arrow is inferred from mere co-occurrence.

## Coupling rule

A coupling rule names:

- source actor;
- source event;
- target actor;
- target context;
- effect;
- constraint identity;
- standing;
- provenance.

Effects are currently:

- `add-constraint`
- `remove-constraint`

The rule applies only when the named source event is present in the source event set supplied by the caller.

## Standing

v0.7 supports:

- `declared`
- `observed`
- `tested`
- `hypothesis`

A hypothesis may still be represented and pressure-tested, but the receipt always preserves:

`causalProofClaimed: false`

## Target field

The target actor's candidate event-space is projected:

1. before coupling;
2. after explicit coupling rules are applied.

This makes the cross-agent consequence inspectable without pretending the target actor acted.

Receipts preserve:

- `authorityGranted: false`
- `occurrenceClaimedForTarget: false`
- `causalProofClaimed: false`

## Why this matters

A semantic system that models each actor in isolation cannot represent coupled possibility fields such as:

- one actor locks or opens a shared resource;
- one system changes a protocol another system must operate under;
- one participant publishes information that changes another's information context;
- one agent consumes a scarce resource and changes another actor's available options.

Those examples motivate the representation. They do not assert a universal coupling law.

## Separation invariants

`source event observed != target event occurred`

`target reachability changed != target selected an action`

`coupling rule applied != causal mechanism proven`

`context change != authority transfer`

`relationship != sovereignty`

## Next deepening

1. coupled cost surfaces;
2. simultaneous multi-actor events;
3. feedback loops where B's response changes A's field;
4. bounded cascade depth;
5. cycle detection;
6. multi-agent equilibrium / non-equilibrium analysis without pretending descriptive stability is normative optimality.


