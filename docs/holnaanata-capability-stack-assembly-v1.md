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
