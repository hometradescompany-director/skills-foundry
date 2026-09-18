# HOLNAANATA Authority Receipts v1.3

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataAuthorityReceipt/v1.3`

## Purpose

Make authority standing explicit without collapsing typed absence into explicit denial, or later occurrence into retroactive permission.

The core distinction is:

`no matching authority != explicit deny`

Both fail closed for execution, but they are not the same historical fact.

## Request

An authority request names:

- actor;
- capability;
- resource;
- evaluation time;
- optional candidate transition.

## Matching decisions

The evaluator reads existing `StewardshipDecision` records and preserves:

- matched decision identities;
- effects;
- issuers;
- evidence references;
- validity window.

## Standing

v1.3 emits:

- `allowed`
- `denied`
- `conditional`
- `absent`
- `conflicted`

### allowed

At least one active allow exists and no active require or deny overrides it.

### conditional

At least one active require exists and no deny exists.

An allow may also exist, but the additional requirement remains visible.

### denied

An explicit active deny exists without a contradictory allow/require state.

### conflicted

An active deny coexists with allow and/or require.

Effective behavior remains fail-closed deny, but the contradiction is preserved.

### absent

No matching active authority record exists.

This is not rewritten into an explicit deny.

## Why absence matters

Legacy convenience helpers may reasonably fail closed by returning deny when no authority exists.

That operational choice should not destroy provenance.

These statements are different:

> "No one granted this."

and:

> "An authorised steward explicitly denied this."

v1.3 preserves the distinction while still returning:

`authorityGranted: false`

for both.

## Authority versus occurrence

A second receipt compares authority history with later event observation.

Possible relationships include:

- authorised and observed;
- authorised but not observed;
- observed without authority;
- denied but observed;
- conditional but observed;
- no occurrence.

This prevents later reality from rewriting earlier permissions.

An event can happen despite:

- absent authority;
- explicit denial;
- unmet requirement.

Recording that occurrence must not silently claim it was permitted.

## Relationship to state transition operator

The state transition operator records:

`before -> event -> after`

Authority receipts answer a different question:

> **What explicit scoped authority existed for the actor/capability/resource at the relevant time?**

The two records can be compared but neither replaces the other.

## Invariants

`absence != deny`

`allow != occurrence`

`deny != impossibility`

`observed occurrence != retroactive permission`

`conflict != silent precedence loss`

## Next deepening

1. requirement-satisfaction receipts;
2. authority source lineage and supersession;
3. delegated authority with non-transitive default;
4. authority expiry and renewal as attributable events;
5. multi-resource transactional authority;
6. comparison of planned, authorised, selected and observed transition sets.
