# HOLNAANATA State Transition Operator v1.2

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataStateTransition/v1.2`

## Purpose

Make event engineering explicit at the state boundary.

HIR already has state records and event records with input/output state references. This operator turns that representation into a tested transition contract:

`input state -> attributable event -> output state`

without pretending the model executed the event in the external world or that observed occurrence implies permission.

## State patch

A transition may:

- set semantic keys;
- remove semantic keys.

The input state is immutable.

The output state is a new HIR state record.

The event links:

- actor when known;
- subject;
- input state;
- output state;
- event standing.

## Delta

The operator emits an explicit semantic value delta:

- added;
- changed;
- removed.

This makes the transition inspectable without requiring consumers to diff arbitrary state blobs themselves.

## Occurrence standing

The caller supplies event standing.

For example:

- `observed`
- `declared`
- `derived`
- `hypothesis`

The transition operator preserves that standing rather than upgrading it.

## Critical authority boundary

Recording an observed event does **not** imply the event was authorised.

Every receipt explicitly preserves:

- `authorityGranted: false`
- `permissionInferred: false`
- `externalExecutionClaimed: false`

This distinction matters for provenance systems because reality can contain events that were unauthorised, accidental, adversarial or simply outside the recorder's permission model.

## Validation

A transition fails before recording when:

- event/output/provenance ids collide;
- input state does not exist;
- input state belongs to another subject;
- actor or subject reference is unknown;
- one patch key is both set and unset;
- provenance identity is missing;
- the resulting HIR document violates HIR invariants.

## Relationship to context and agency engineering

The current line can now express:

`context`
-> reachable possibilities
-> capability / cost / optionality
-> agency selection
-> authority decision
-> **event occurrence**
-> **state transition**
-> changed context / entity / capability relations
-> later reachable possibilities

The event-state operator owns only the bolded representation boundary.

It does not decide whether an event should occur.

## Invariants

`event != state`

`input state != output state`

`observed occurrence != permission`

`recorded transition != external execution`

`state projection != rewritten history`

## Next deepening

1. authority-decision receipts that stay distinct from occurrence;
2. precondition contracts for planned transitions;
3. event bundles where one occurrence changes multiple subjects;
4. transactional all-or-none semantic transition groups;
5. transition rollback as a new event rather than history deletion;
6. observed-outcome comparison against previously modeled candidates.
