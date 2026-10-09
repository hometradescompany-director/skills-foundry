# Retained source: docs/holnaanata-capability-stack-assembly-v1.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Capability Stack Assembly v1.0

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCapabilityStackAssembly/v1.0`

## Purpose

The earlier stack contracts answer progressively deeper questions:

- v0.6: which required functions can this hand cover?
- v0.7: can the covered functions interact as required?
- v0.8: what contextual composite tier follows from those explicit surfaces?
- v0.9: what happens under bounded loss?

v1.0 adds the Foundry-side assembly question:

> Given an explicit candidate field and an explicit context, which bounded member combinations satisfy the declared cohesion protocol?

This is the first contract in the line that **constructs candidate hands** rather than only evaluating a hand already supplied.

It still does not autonomously choose, authorise, execute, deploy, or mutate the external world.

## Search and ownership result

No stack-proposal or stack-assembly owner was found.

v1.0 composes existing owners:

- capability dynamics for attributable capability standing;
- relationship graph for relationship evidence;
- v0.6 functional cohesion;
- v0.7 interaction cohesion;
- v0.8 composite tiers.

It creates no new capability, relationship, authority, event, or execution registry.

## Assembly field

An assembly specification explicitly supplies:

- context reference;
- candidate member references;
- required functions;
- required interactions;
- the minimum acceptable composite-tier rule;
- how surfaced candidates should be filtered;
- maximum stack size;
- maximum combinations to evaluate;
- evaluation time;
- provenance.

Candidate members are canonicalised before combination search so input ordering does not change the explored hands.

## Bounded combination search

The evaluator enumerates non-empty member combinations from size 1 up to `maxMembers`.

The caller must also supply `maxCombinations`.

The implementation hard-bounds that field at:

`10,000`

This is a computational safety boundary, not a semantic claim.

If the search reaches the bound before exhausting the candidate field, the receipt states:

- `searchTruncated: true`
- `searchComplete: false`
- `globalOptimalityClaimed: false`

A partial search is never silently presented as exhaustive.

## Qualification

Every candidate hand is passed through the existing semantic pipeline:

`members -> functional cohesion -> interaction cohesion -> composite tier`

A candidate qualifies only when its explicit composite-tier priority meets or exceeds the priority of the supplied `minimumTierRuleRef`.

No hidden talent score, prestige score, or member-count bonus is introduced.

## Surface policy

v1.0 supports two explicit surface policies.

### all-qualifying

Surface every evaluated hand that reaches the declared minimum tier.

### minimal-members

Surface only qualifying hands with the smallest member count found in the bounded search.

This policy operationalises the "one good dog is worth ten men in the saddle" principle **only when explicitly requested**.

It does not claim that fewer members are universally better.

If the search is exhaustive and at least one qualifying candidate exists, the receipt may state:

`minimumMemberCountEstablishedWithinCandidateField: true`

That statement is strictly bounded to:

- the supplied candidate field;
- the supplied context;
- the supplied capability/relationship evidence;
- the supplied tier protocol;
- the supplied maximum stack size.

It is not a global optimum over unknown people, skills, tools, models, or future states.

## The hand, not the cards

One candidate member may cover all required functions and permitted internal interactions.

Another valid hand may distribute those same functions across several complementary members with explicit handoff relationships.

Both may reach the same contextual tier.

The assembly receipt therefore never turns the result into an individual rating.

Every candidate carries:

`individualTalentRanked: false`

The aggregate receipt carries:

- `individualTalentRanked: false`
- `hiddenUtilityScoreUsed: false`
- `globalOptimalityClaimed: false`

## Homogeneous-card failure

Increasing member count does not manufacture missing functions.

If five candidates all supply only the same defensive capability while the context requires perception, action, adaptation, and recovery, combination search may evaluate many hands without finding a qualifying one.

That is a legitimate result:

`qualifyingCandidateRefs: []`

The Foundry does not compensate for a malformed deck by pretending that more cards equal better cohesion.

## Authority boundary

Assembly is proposal generation, not external action.

The aggregate receipt permanently states:

- `autonomousSelectionGranted: false`
- `executionGranted: false`
- `authorityGranted: false`
- `occurrenceClaimed: false`

Candidate receipts also carry `authorityGranted: false` and `occurrenceClaimed: false`.

A surfaced hand is therefore a **bounded semantic candidate**, not an instruction to deploy it.

## Governing distinctions

`candidate member != ranked talent`

`more members != better hand`

`qualifying hand != authorised hand`

`surface policy != hidden utility function`

`minimal members in bounded field != universal optimum`

`truncated search != exhaustive search`

`candidate generation != execution`

`cohesion tier != occurrence`

## Architecture ownership

### Owns

Only bounded candidate-hand enumeration and proposal receipts.

### Knows

- attributable capability records;
- relationship records;
- an explicit assembly specification;
- explicit composite tier rules.

### Emits

A pure `CapabilityStackAssemblyReceipt`.

### Relationships

`candidate field + context -> bounded member combinations -> existing cohesion pipeline -> qualifying candidate hands`

No candidate becomes governing merely because it was generated.

## Next deepening

1. explicit transition cost from current hand to candidate hand;
2. resilience-aware assembly requirements;
3. context perturbation and automatic **proposal recomputation**, without autonomous deployment;
4. evidence freshness / decay on candidate capabilities and relationships;
5. mapping Foundry skill artifacts into candidate-member capability records while preserving catalog provenance.



---

# Retained source: docs/holnaanata-capability-stack-cohesion-v0.6.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Capability Stack Cohesion v0.6

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCapabilityStackCohesion/v0.6`

## Governing correction

A/B/S/SSS-style stack tiers describe **cohesion of the composition in context**, not talent, prestige, intelligence, seniority, or intrinsic quality of the individual members.

The unit being evaluated is the **hand**, not the card.

A small stack may have higher contextual cohesion than a much larger stack when it covers the functions the moment requires. Repetition does not create breadth: five members that all cover only one defensive function still cover one function.

Conversely, one member may satisfy every declared function in a bounded context. Member count is therefore not a tier multiplier.

## Architectural placement

This extends the existing capability-dynamics owner. It does **not** create a second capability registry, identity store, event store, or ranking service.

### Owns

- functional stack-composition receipts;
- explicit contextual coverage;
- explicit caller-declared cohesion-tier protocols.

### Knows

- existing attributable capability records;
- stack member references;
- contextual functional requirements;
- explicit tier rules and provenance.

### Emits

Pure derived receipts describing contextual functional coverage and the highest explicit tier rule satisfied.

### Relationships

`context -> required functions -> accepted capabilities -> contributing members -> composition receipt`

No relationship grants authority or proves occurrence.

## Functional hand

A stack declares the functions required by one context.

Example:

- perceive
- defend
- act
- adapt
- recover

Each function names one or more accepted capabilities and whether the function is critical.

The evaluator asks whether the **stack as a whole** has usable capability coverage for each function.

Only capability standings already considered usable by capability dynamics (`observed` or `tested`) contribute. A declaration alone does not silently become usable capability.

## Tier protocol

Tier rules are explicit inputs.

Each rule names:

- tier label;
- priority;
- minimum functional coverage ratio;
- whether every critical function must be covered;
- provenance.

The evaluator never invents a universal tier scale.

A caller may use labels such as `B`, `A`, `S`, `SSS`, but those labels have no intrinsic semantics outside the declared protocol.

The receipt permanently states:

- `tierBasis: 'cohesion'`
- `individualTalentRanked: false`
- `memberCountBoosted: false`
- `duplicateCoverageBoosted: false`
- `capabilityStrengthScored: false`

## Redundancy

Redundant coverage remains visible.

If four members can all satisfy `defend`, the receipt records that function as redundantly covered. It does **not** automatically penalize redundancy, because redundancy may be useful for resilience. It also does not treat the four copies as four different functions.

This prevents a large homogeneous stack from masquerading as a complete contextual hand.

## Bounded meaning of cohesion

v0.6 measures **functional cohesion only**.

It does not yet measure:

- handoff quality;
- interface compatibility;
- explicit conflict;
- trust;
- latency;
- cost;
- authority;
- social cohesion;
- resilience under member loss.

Therefore every receipt includes:

- `functionalCohesionOnly: true`
- `completeCohesionClaimed: false`

A high functional-cohesion tier is not a claim that the stack is universally good.

## Governing distinctions

`tier != talent`

`member count != cohesion`

`duplicate capability != broader coverage`

`individual strength != complementary composition`

`functional coverage != authority`

`functional coverage != occurrence`

`contextual tier != universal rank`

`same members + different context -> potentially different tier`

## Worked examples

### Homogeneous hand

Five members each have only `defend`.

Required contextual functions:

`perceive + defend + act + adapt + recover`

Coverage: `1 / 5`.

The stack does not gain extra functional coverage merely because several members duplicate the same function.

### One-member complete hand

One member has usable capabilities covering all five declared functions.

Coverage: `5 / 5`.

If the explicit tier protocol says that full critical coverage qualifies for `SSS`, this one-member stack may satisfy that tier.

The result says nothing about that member's universal talent. It says the composition is complete under the declared context and protocol.

### Complementary hand

Five members each cover one different required function.

Coverage: `5 / 5`.

The composition may reach the same contextual tier as the one-member complete hand.

The tier therefore belongs to **cohesion of the hand**, not to any particular card.

## Next deepening

1. explicit handoff/interface requirements between contributors;
2. typed compatibility and conflict receipts;
3. resilience under member/capability loss;
4. context perturbation and stack re-composition;
5. transition cost for changing hands;
6. Foundry-level stack assembly that selects complementary skills without converting the semantic receipt into autonomous authority.



---

# Retained source: docs/holnaanata-capability-stack-interactions-v0.7.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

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
5. Foundry-level skill-hand assembly using explicit requirements while preserving human/stewardship authority.



---

# Retained source: docs/holnaanata-capability-stack-composite-cohesion-v0.8.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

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


