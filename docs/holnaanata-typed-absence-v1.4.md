# HOLNAANATA Typed Absence v1.4

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataTypedAbsence/v1.4`

## Purpose

Represent missingness without turning navigation failure, access failure or search failure into a claim that the target never existed.

The governing invariant is:

> **A retrieval miss is an event about the search, not proof about the historical existence of the target.**

## Absence kinds

v1.4 distinguishes:

- `not-searched`
- `searched-no-adequate-match`
- `inaccessible`
- `unavailable`
- `cannot-locate`
- `outside-scope`
- `evidenced-deleted`
- `superseded`
- `corrupted`
- `contradictory`
- `provenance-lost`
- `status-unknown`

These are intentionally more precise than one generic `missing` flag.

## Claim boundary

Every absence kind maps to a bounded claim.

For example:

`searched-no-adequate-match -> search-miss-only`

not:

`searched-no-adequate-match -> never existed`

Even `evidenced-deleted` means there is evidence of deletion, which logically presupposes a prior object/event rather than proving non-existence.

Every claim boundary therefore preserves:

`mayClaimNeverExisted: false`

## Resolution

Absence resolution is append-only.

The original absence record remains intact while a later resolution may mark current standing as:

- `resolved`
- `superseded`

This permits:

`search miss at t0 -> source recovered at t1`

without rewriting the fact that the earlier search genuinely missed.

## Current projection

The current absence projection contains:

- original absence event;
- current standing;
- latest resolution when any;
- explicit preservation of source absence;
- explicit non-claim that the target never happened.

## Search-miss receipt

The convenience search-miss receipt exists because this failure mode is particularly dangerous in continuity work.

It records:

- query identity;
- searched scope;
- target;
- absence identity;
- bounded claim standing.

## Relationship to continuity

Typed absence is useful wherever navigation/index/search layers are weaker than the underlying event field.

Examples include:

- conversation retrieval;
- file/library retrieval;
- connector access;
- historical artifact lookup;
- repository lineage;
- stale indexes.

A miss may influence the current answer, but it must not silently erase history.

## Invariants

`not searched != missing`

`search miss != historical absence`

`inaccessible != nonexistent`

`deleted != never existed`

`resolved != rewritten past`

`superseded != erased`

## Historical lineage

Skills Foundry PR #28 introduced the bounded v0.3 statement:

> **Missing evidence remains typed.**

v1.4 preserves that developmental invariant and expands it into an executable absence taxonomy, append-only resolution model and search-miss claim boundary.

## Next deepening

1. map typed absence into HIR uncertainty without losing detailed kind;
2. source-specific retrieval receipts;
3. absence confidence and authority standing;
4. contradiction queues linking incompatible evidence;
5. stale-index detection;
6. recovery-rate benchmarks for continuity systems.
