# Retained source: docs/holnaanata-capability-stack-resilience-v0.9.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Capability Stack Resilience v0.9

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCapabilityStackResilience/v0.9`

## Purpose

Cohesion in one observed configuration does not establish resilience.

A one-member stack can be exactly the right hand for a context and still contain a single point of failure. A larger stack can contain useful redundancy, useless duplication, or even a blocking relationship whose removal improves the hand.

v0.9 therefore asks:

> What happens to the same contextual stack projection under explicit bounded member, relationship, or capability-loss scenarios?

The answer remains a modeled perturbation receipt. It is not an observed outage, causal proof, authority decision, or universal resilience score.

## Search and ownership result

No stack-resilience owner existed.

Existing owners remain unchanged:

- capability dynamics owns capability standing and functional stack coverage;
- relationship graph owns relationship evidence;
- v0.7 owns interaction cohesion;
- v0.8 owns composite contextual tiering;
- Heartbeat owns runtime liveness.

v0.9 composes those existing projections under explicit perturbations. It stores no replacement capability, relationship, event, or liveness registry.

## Perturbations

v0.9 supports three bounded scenario operations:

### remove-member

Project the stack without one named member.

This does not delete the member, rewrite identity, or claim an actual departure occurred.

### remove-relationship

Project the stack without one named relationship record.

This does not erase the historical relationship. The omission exists only inside the scenario.

### suppress-capability

Project one actor as if one named capability were unavailable.

This does not append a revocation to canonical capability history. It is a counterfactual suppression inside the scenario.

Every perturbation requires provenance.

## Scenario standing

The baseline composite tier and each scenario composite tier are compared by the explicit tier-rule priority already supplied to v0.8.

### preserved

The scenario remains at the same tier priority.

### degraded

The scenario still satisfies a tier, but at a lower priority.

### tier-collapsed

The scenario no longer satisfies any declared tier, or member removal leaves zero members.

This is a collapse of the **modeled tier projection**, not a claim of real-world system failure.

### improved

The scenario satisfies a higher-priority tier.

This is deliberately allowed. Removal is not assumed harmful.

For example, removing an explicit blocking relationship can improve interaction cohesion while leaving functional coverage intact.

### unresolved

Neither baseline nor scenario resolves to a declared tier.

## Redundancy

v0.6 deliberately refused to reward duplicated capability merely because it existed.

v0.9 gives redundancy a legitimate evidence path:

> redundancy matters when an explicit perturbation shows that required cohesion survives loss.

A two-member stack whose function and interaction coverage remains intact after either member is removed can produce preserved scenarios.

A five-member stack containing five copies of one irrelevant capability still gains nothing unless those copies preserve required contextual functions/interactions under the declared perturbation.

The receipt therefore states:

`redundancyRewardedWithoutEvidence: false`

## One good dog

One sufficiently capable, internally coherent member may still form an SSS contextual hand under the explicit v0.8 protocol.

If removing that sole member leaves zero members, v0.9 records a single-point tier collapse.

Those statements do not contradict one another:

`present cohesion != loss resilience`

A small hand can be excellent now and fragile under loss. A larger hand can be resilient or merely crowded.

## Counterfactual boundary

Perturbations are projections, not occurrences.

Each scenario carries:

- `scenarioOnly: true`
- `externalOccurrenceClaimed: false`

The aggregate receipt carries:

- `perturbationModelOnly: true`
- `resilienceScoreClaimed: false`
- `removalAssumedHarmful: false`
- `causalProofClaimed: false`
- `authorityGranted: false`
- `occurrenceClaimed: false`

## Governing distinctions

`cohesion != resilience`

`redundancy != resilience until tested by a declared perturbation`

`duplicate capability != automatic robustness`

`single-member excellence != single-member fault tolerance`

`modeled member loss != observed departure`

`modeled capability suppression != canonical revocation`

`modeled relationship removal != historical deletion`

`tier collapse != real-world failure claim`

`removal != necessarily harm`

`perturbation result != causal proof`

## Architecture ownership

### Owns

Only bounded perturbation scenarios and their derived resilience comparison receipts.

### Knows

- capability records;
- one stack specification;
- relationship records;
- interaction requirements;
- explicit composite tier rules;
- explicit perturbations;
- evaluation time.

### Emits

A pure `CapabilityStackResilienceReceipt`.

### Relationships

`baseline stack -> explicit perturbation -> projected stack -> existing cohesion pipeline -> tier comparison`

The same stack identity is preserved across scenarios. The perturbation is a projection over that identity, not a replacement identity.

## Next deepening

1. context perturbation, not only component loss;
2. bounded re-composition after degradation;
3. transition cost for replacing/reconnecting members;
4. evidence freshness and capability/relationship decay;
5. Foundry-level stack proposal generation under explicit context and stewardship constraints.


