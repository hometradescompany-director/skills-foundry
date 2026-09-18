# HOLNAANATA Capability Stack Composite Cohesion v0.8

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCapabilityStackCompositeCohesion/v0.8`

## Governing purpose

The Foundry tier vocabulary belongs to the **cohesion of the hand in context**, not to the talent of the cards.

v0.6 established functional coverage. v0.7 established interaction/handoff coverage. v0.8 composes those two evidenced surfaces under an explicit tier protocol.

The governing projection is now:

`context -> functions -> contributors -> required interactions -> composite cohesion -> contextual tier`

The tier is derived from the composition. It is never copied onto an individual member.

## Search and ownership result

No existing composite-cohesion owner was found.

The inputs already have owners:

- capability dynamics owns functional capability standing and the v0.6 stack projection;
- relationship graph owns relationship evidence;
- v0.7 owns the derived interaction-cohesion projection;
- Heartbeat continues to own runtime liveness/handoff pulses.

v0.8 owns only the **derived composite projection and explicit tier protocol**. It creates no new persistent registry.

## Composite tier protocol

Every tier rule explicitly declares:

- tier label;
- priority;
- minimum functional coverage ratio;
- minimum interaction-satisfaction ratio;
- whether every critical function must be covered;
- whether every critical interaction must be satisfied;
- whether blocked interactions are forbidden;
- whether conflicted interactions are forbidden;
- whether unresolved interactions are forbidden;
- provenance.

The evaluator chooses the highest-priority rule whose complete declared predicate is satisfied.

Nothing in the contract gives `A`, `S`, `SSS`, or any other label universal mathematical meaning.

## Historical functional tiers are not rewritten

A v0.6 functional receipt may already carry a tier under a functional-only policy.

v0.8 deliberately ignores that label and re-evaluates from the underlying evidenced surfaces.

The receipt therefore states:

`functionalReceiptTierIgnored: true`

This preserves the historical v0.6 event while preventing a functionally complete but disconnected stack from masquerading as a highly cohesive hand.

Example:

- functional coverage: 100%;
- required handoff coverage: 0%;
- old functional-only label: `SSS`;
- composite protocol: may resolve to `B`, `A`, no tier, or another explicit label depending on the declared rules.

No history is rewritten. The newer projection simply answers a deeper question.

## One good dog

Member count is not a multiplier.

A single member may cover every required function and every explicitly permitted internal interaction. A large stack may cover many of the same functions repeatedly while leaving critical gaps or broken handoffs.

The composite receipt therefore permanently carries:

- `individualTalentRanked: false`
- `memberCountBoosted: false`
- `duplicateCoverageBoosted: false`
- `capabilityStrengthScored: false`

The tier belongs to the right stack for the terrain.

## Bounded cohesion

v0.8 models two cohesion dimensions:

1. functional coverage;
2. interaction coverage.

It does not claim those two dimensions exhaust every meaning of cohesion.

Trust, cost, latency, resilience, authority, dynamic adaptation, human preference, and domain-specific constraints may still matter.

The receipt therefore carries:

- `modeledCohesionDimensions: ['functional', 'interaction']`
- `completeCohesionClaimed: false`
- `contextBound: true`

## Governing distinctions

`tier != talent`

`tier != member count`

`functional completeness != composite cohesion`

`interaction evidence != runtime liveness`

`historical tier != silently rewritten tier`

`composite tier != universal rank`

`same stack + different context/protocol -> potentially different tier`

`high cohesion != authority`

`high cohesion != occurrence`

## Architecture ownership

### Owns

The derived composite cohesion receipt and explicit composite tier policy.

### Knows

Only:

- one v0.6 functional-cohesion receipt;
- one v0.7 interaction-cohesion receipt for the same stack/context;
- explicit tier rules with provenance.

### Emits

A pure `CapabilityStackCompositeCohesionReceipt`.

### Relationships

`functional receipt + interaction receipt + explicit protocol -> contextual composite tier`

Stack and context references must match exactly. Unrelated receipts fail closed.

## Next deepening

1. resilience under member or relationship loss;
2. context perturbation and recomposition;
3. transition cost of changing the hand;
4. evidence freshness / decay for capability and relationship inputs;
5. Foundry-level hand assembly that proposes complementary stacks while leaving selection and authority explicit.
