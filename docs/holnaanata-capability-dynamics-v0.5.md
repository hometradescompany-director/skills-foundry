# HOLNAANATA Capability Dynamics v0.5

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCapabilityDynamics/v0.5`

## Purpose

Deepen agency engineering by separating identity, capability, authority and occurrence.

The governing chain is:

`identity -> attributable capability standing -> candidate prerequisite satisfaction -> independent authority decision -> possible occurrence`

No arrow is automatic.

## Capability standing

A capability record has one of four standings:

- `declared`
- `observed`
- `tested`
- `revoked`

Only `observed` and `tested` are treated as usable in v0.5.

A declaration alone does not create operational capability.

## Capability prerequisites

A candidate event may name a set of required capabilities.

Evaluation produces:

- satisfied prerequisites;
- missing prerequisites;
- `capabilitySatisfied`.

The receipt also explicitly preserves:

- `authorityGranted: false`
- `occurrenceClaimed: false`

Capability therefore remains weaker than permission and weaker than evidence that an event happened.

## Endogenous capability

Capability may change through attributable events.

A capability transition names:

- actor;
- capability;
- prior standing;
- next standing;
- basis event;
- provenance.

Examples include training completed, test passed, capability observed, or capability revoked.

The transition fails closed if the recorded prior standing does not match the declared `from` state.

## Capability expansion

The expansion receipt compares one actor before and after capability transitions.

It records:

- active capabilities before;
- active capabilities after;
- gained capabilities;
- lost capabilities;
- candidate events newly attemptable on capability grounds;
- candidate events newly blocked on capability grounds.

"Attemptable" is intentionally weak.

It does not mean:

- reachable in the current context;
- affordable;
- authorised;
- selected;
- occurred;
- succeeded.

## Relationship to transitionability

The larger semantic stack can now express:

`context`
-> reachable event-space
-> transitionability
-> transition cost / budget
-> capability prerequisites
-> agency selection
-> authority
-> occurrence
-> outcome
-> later capability/context changes

Each layer preserves its own standing.

## Supersession lineage

An earlier bounded Skills Foundry PR (#17) introduced a minimal capability graph whose useful invariant was:

> identity does not imply capability.

v0.5 preserves that invariant and deepens it into attributable capability standing, prerequisite evaluation, capability transitions, revocation and expansion receipts.

The earlier PR should remain historical provenance rather than being silently rewritten.

## Next deepening

1. irreversible and asymmetric transitions;
2. cost-paid capability acquisition;
3. capabilities that decay or require refresh evidence;
4. multi-agent capability composition;
5. delegation without authority leakage;
6. capability transfer that preserves source lineage and local stewardship.
