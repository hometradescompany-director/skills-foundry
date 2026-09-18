# HOLNAANATA Capability Stack Transition Cost v1.1

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCapabilityStackTransitionCost/v1.1`

## Purpose

The stack-assembly line can now propose a hand that fits the terrain.

v1.1 adds the next question:

> What does it cost to move from the current hand to a candidate hand?

This extends the existing transition-cost owner rather than creating a parallel cost system.

The governing chain becomes:

`current hand -> explicit recomposition actions -> attributable cost basis -> optional budget test -> transition-cost receipt`

The receipt is descriptive accounting. It does not recommend a hand, select a hand, authorise a hand, or claim that the change occurred.

## Search and ownership result

The repository already has `HolnaanataTransitionCost/v0.3`, which owns non-negative transition-cost dimensions and explicit budget admissibility.

The stack line repeatedly names "transition cost from current hand to candidate hand" as the next deepening.

Therefore v1.1 **extends the transition-cost owner**.

No second cost registry, budget registry, identity store, relationship store, or assembly engine is introduced.

## Architecture ownership

### Owns

- derived recomposition actions between two explicit stack-configuration projections;
- attributable cost basis for those actions;
- aggregate known cost totals;
- explicit unknown-cost surfaces;
- budget admissibility for the modeled hand change.

### Knows

Only:

- one current stack-configuration projection;
- one target stack-configuration projection;
- explicit cost-basis records;
- optional explicit stack-transition budget.

### Emits

A pure `CapabilityStackTransitionCostReceipt`.

### Relationships

`current configuration -> delta actions -> cost evidence -> optional budget -> receipt`

Stack members and relationships remain opaque references to their existing owners.

## Configuration projection

A stack configuration names:

- stack identity;
- context reference;
- member references;
- relationship references;
- provenance.

It is a projection, not a new registry.

The two configurations must share the same context in v1.1. Cross-context cost comparison fails closed because a context change may alter the meaning of the cost model itself.

## Recomposition actions

The delta is deterministic and contains only actual configuration changes:

- `add-member`
- `remove-member`
- `add-relationship`
- `remove-relationship`

Retained members and relationships remain visible in the final receipt but do not create fictional transition actions.

Action IDs are deterministic, for example:

`add-member:agent:c`

`remove-relationship:relation:a-b`

## Cost basis

Each modeled action may have an attributable cost-basis record using the existing cost dimensions:

- time;
- energy;
- money;
- risk;
- information;
- coordination.

Every basis record requires:

- identity;
- target action reference;
- basis event;
- provenance.

Costs remain non-negative.

A cost basis is descriptive evidence about the modeled transition. It is not utility, preference, desirability, or moral value.

## Unknown cost is not zero cost

This is the central boundary of v1.1.

If a recomposition action has no cost-basis record, the receipt exposes it under:

`unpricedActionRefs`

and sets:

`actionPricingComplete: false`

It does **not** insert a zero.

Likewise, a basis record may declare only some cost dimensions. An omitted dimension remains unknown for that action rather than becoming an established zero.

The receipt therefore exposes:

`unknownCostDimensions`

Known totals are exactly that: totals over declared values only.

## Budget semantics

A stack-transition budget is optional and explicit.

When no budget is supplied:

`budgetStanding: 'not-applied'`

When every bounded budget dimension is known for every action, the receipt may resolve:

- `admissible`
- `inadmissible`

When an action is unpriced or a bounded dimension is unknown:

`budgetStanding: 'unknown'`

This prevents incomplete evidence from masquerading as affordability.

## Zero change

If the two configurations have identical member and relationship sets, the derived action set is empty.

That case is explicitly:

`zeroChange: true`

With no recomposition actions, the modeled transition cost is known to be zero across the declared cost dimensions. This is not an assumption about external operational overhead. It is the cost of the modeled configuration delta, which is empty.

## Governing distinctions

`candidate hand != chosen hand`

`configuration delta != observed occurrence`

`missing cost evidence != zero cost`

`known cost total != complete cost truth`

`affordable != preferred`

`affordable != authorised`

`lower cost != better hand`

`transition cost != utility`

`transition cost != recommendation`

`modeled hand change != executed hand change`

## Permanent non-inference boundaries

Every receipt carries:

- `transitionOccurredClaimed: false`
- `authorityGranted: false`
- `preferenceClaimed: false`
- `recommendationClaimed: false`
- `optimalityClaimed: false`

The hand can therefore be compared economically without turning the accounting layer into a chooser.

## Relationship to assembly

v1.0 stack assembly generates bounded candidate hands.

v1.1 does not yet rewrite or rank those assembly receipts.

It supplies the cost primitive required for the next composition:

`candidate hand + explicit target configuration + attributable transition-cost evidence -> cost-aware candidate projection`

That later projection must continue to keep cohesion, cost, preference, authority, and execution distinct.

## Next deepening

1. attach explicit transition-cost receipts to assembly candidates without hidden ranking;
2. budget-gate candidate surfaces while preserving "unknown" separately from "inadmissible";
3. context perturbation -> proposal recomputation;
4. evidence freshness / decay on capability, relationship, and cost inputs;
5. measured transition outcomes to compare modeled cost with observed cost after an authorised change.
