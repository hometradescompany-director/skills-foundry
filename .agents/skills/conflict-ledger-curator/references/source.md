# Retained source: docs/holnaanata-conflict-ledger-v1.5.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Conflict Ledger v1.5

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataConflictLedger/v1.5`

## Purpose

Preserve incompatible claims as first-class concurrent evidence until an attributable resolution event says otherwise.

The governing invariant is:

> **Conflict is a relationship between claims, not permission to delete one of them.**

## Claims

A semantic claim records:

- target;
- predicate;
- value;
- standing;
- source;
- observation time;
- provenance.

## Conflict candidates

The direct detector only creates a **candidate** when two claims:

- address the same target;
- use the same predicate;
- assert different values.

The detector does not decide which claim is true.

It emits:

`standing: candidate`

and:

`requiresReview: true`

## Conflict record

A conflict explicitly links two claims and records:

- conflict kind;
- opened time;
- provenance;
- optional note.

Supported kinds include:

- contradictory value;
- authority conflict;
- identity conflict;
- temporal conflict;
- relationship conflict;
- other.

## Resolution

Resolution is append-only.

Supported modes:

- `left-governs`
- `right-governs`
- `both-contextual`
- `superseded-by`
- `unresolved-after-review`

A resolution changes the **current projection**, not the historical claims.

## Contextual coexistence

Some apparent contradictions are projection/context problems rather than one side simply being false.

`both-contextual` preserves both claim identities as currently governing while requiring their contextual interpretation to remain external to the raw claim records.

## Unresolved review

A review may legitimately conclude that the conflict remains unresolved.

This is represented directly rather than forcing a winner.

## Supersession

A `superseded-by` resolution requires an explicit superseding claim.

The earlier pair remains recoverable.

## Non-deletion boundary

Every projection preserves:

- both historical claim references;
- `claimsDeleted: false`
- `truthInvented: false`
- `authorityGranted: false`

## Relationship to typed absence

Typed absence preserves what is unknown, inaccessible or not found.

Conflict Ledger preserves what is **present but incompatible**.

These are different failure modes:

`missing evidence != contradictory evidence`

## Historical lineage

Skills Foundry PR #21 introduced the bounded v0.3 rule:

> **Concurrent claims remain visible until resolved.**

v1.5 preserves that rule and deepens it into candidate detection, append-only resolution, contextual coexistence, explicit unresolved review and supersession.

## Invariants

`conflict != winner`

`resolution != deletion`

`review != forced certainty`

`superseded != erased`

`candidate contradiction != proven falsehood`

## Next deepening

1. contextual qualifiers on claims;
2. authority-weighted evidence without authority becoming truth;
3. temporal contradiction detection;
4. conflict queues tied to retrieval/absence recovery;
5. contradiction pressure on confidence;
6. automated regression tests that historical claims remain reconstructable after resolution.


