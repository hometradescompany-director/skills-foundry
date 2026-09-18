# HOLNAANATA Capability Stack Interaction Cohesion v0.7

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCapabilityStackInteraction/v0.7`

## Purpose

Functional coverage is necessary for a useful stack, but it is not sufficient.

A hand can contain every card the moment requires and still fail because the cards cannot pass work between one another. v0.7 therefore adds an explicit **interaction-cohesion projection** over v0.6 capability-stack cohesion.

It answers a narrower question:

> Given the members that can cover the required functions, are the required interactions between those functions explicitly supported, missing, blocked, conflicted, or unresolved?

It does not silently upgrade this answer into complete cohesion.

## Search and ownership result

Existing repository responsibilities already cover the underlying truths:

- **capability dynamics** owns attributable capability standing and functional stack composition;
- **relationship graph** owns directed effective relationships and their evidence;
- **Atlas Heartbeat** owns runtime liveness and handoff pulses.

This layer therefore stores none of those again.

It consumes the v0.6 functional cohesion receipt plus existing relationship records and produces a derived interaction receipt.

## Architecture ownership

### Owns

- interaction requirements for one stack projection;
- derived interaction standing;
- explicit distinction between missing, blocked, conflicted, and unresolved interaction evidence.

### Knows

- the existing functional-cohesion receipt;
- existing relationship-graph records;
- an evaluation time;
- an explicit interaction protocol and its provenance.

### Emits

A pure `CapabilityStackInteractionReceipt`.

### Relationships

`functional contributors -> required interaction -> active relationship evidence -> interaction standing`

No new relationship registry, event store, capability registry, or Heartbeat is introduced.

## Interaction requirement

Each interaction requirement names:

- source function;
- target function;
- relationship types that may satisfy the interaction;
- optional relationship types that explicitly block it;
- whether the interaction is critical;
- whether one member covering both functions may satisfy the interaction internally;
- provenance.

The protocol is explicit because terms such as `hands-off-to`, `compatible-with`, or `incompatible-with` are domain semantics, not universal magic words.

## Standing

### satisfied

At least one eligible source contributor and eligible target contributor are connected by an active accepted relationship, or the same contributor covers both functions and the requirement explicitly allows internal satisfaction.

### missing

Both functional endpoints have eligible contributors, but the supplied active relationship field contains no satisfying or blocking relationship.

**Missing does not mean incompatible.**

### blocked

At least one active explicit blocking relationship is present and no satisfying evidence is present.

### conflicted

Satisfying and blocking evidence are both active.

The receipt preserves the conflict instead of inventing precedence.

### unresolved

At least one functional endpoint has no eligible contributor, so the interaction cannot yet be meaningfully evaluated.

Uncovered capability therefore does not masquerade as an interaction failure.

## Temporal boundary

Only relationships active at the explicit evaluation time contribute.

An expired handoff relation remains historical evidence but does not silently satisfy a present interaction requirement.

## One-member stacks

A stack may deliberately allow the same member to satisfy an interaction internally.

That does not create a fictional handoff event. The receipt names the member under `internallySatisfiedMemberRefs` and leaves `satisfyingRelationshipRefs` empty unless a real relationship record exists.

This preserves the same governing principle as v0.6: one well-fitted member may sometimes form the right hand, while ten poorly connected members may not.

## Relationship and Heartbeat boundaries

The module calls the existing relationship graph for active relationships. It does not copy relationship storage.

It also does not infer runtime liveness. Heartbeat remains responsible for witnessed liveness, stalled/orphaned handoffs, and pulse receipts.

Every receipt therefore states:

- `relationshipGraphReferenced: true`
- `relationshipStorageDuplicated: false`
- `heartbeatLivenessClaimed: false`
- `functionalCoverageRecomputed: false`

## Governing distinctions

`functional coverage != interaction cohesion`

`missing relationship != incompatibility`

`blocking evidence != missing evidence`

`support + block != forced winner`

`expired relationship != current handoff`

`internal satisfaction != observed handoff event`

`interaction cohesion != authority`

`interaction cohesion != occurrence`

`interaction cohesion != runtime liveness`

`interaction cohesion != complete cohesion`

## Relationship to stack tiering

v0.6 tier rules remain explicitly **functional-cohesion-only**.

v0.7 does not retroactively rewrite those receipts.

Instead it supplies the second observable surface needed for a later composite cohesion protocol:

`functional coverage + interaction coverage -> composite contextual cohesion`

A later protocol may require both surfaces before granting a higher contextual tier, but that policy must be explicit rather than silently injected into historical receipts.

## Next deepening

1. composite cohesion tiers that explicitly bind functional and interaction thresholds;
2. resilience under member or relationship loss;
3. context perturbation and stack re-composition;
4. transition cost of replacing/reconnecting members;
5. Foundry-level skill-hand assembly using explicit requirements while preserving human/steewardship authority.
