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
