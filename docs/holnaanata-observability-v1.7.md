# HOLNAANATA Observability Receipts v1.7

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataObservability/v1.7`

## Purpose

Measure observable transition behavior without promoting observations into canonical event truth, hidden telemetry, authority, or consciousness claims.

The governing invariant is:

> **Measure transitions without claiming consciousness.**

## Observation record

A transition observation records:

- event reference;
- observer;
- channel;
- observed status;
- observation start;
- optional observation end;
- evidence;
- provenance;
- optional finite numeric metrics.

Supported statuses:

- started;
- completed;
- failed;
- stalled;
- unknown.

## Event time versus observation time

The receipt records the observer's window.

It does not silently claim that:

- observation start equals event start;
- observation end equals event end;
- the observer saw the entire transition;
- the observation is the canonical backend state.

This is especially important for rendered interfaces, asynchronous systems and stale views.

## Duration

Duration exists only when both observation timestamps exist.

An open observation window yields:

`durationMs: null`

rather than an invented duration.

Negative observation duration fails closed.

## Metric boundary

Metrics must be finite numeric values.

Their presence does not establish hidden model/provider telemetry.

Every receipt preserves:

- `eventOccurrenceClaimed: false`
- `hiddenTelemetryInferred: false`
- `consciousnessClaimed: false`
- `authorityGranted: false`

## Observation summary

Multiple observations of one event remain visible.

The summary records:

- observation identities;
- observed statuses;
- completed/failed/stalled/unknown counts;
- latest observation by observation time.

It explicitly preserves:

`canonicalEventStateClaimed: false`

## Conflict candidates

Two terminal observations may disagree, for example:

`completed`

versus:

`failed`

v1.7 emits a conflict **candidate** requiring review rather than selecting a winner.

Different observers may have seen:

- different time windows;
- different surfaces;
- stale renders;
- partial data;
- genuinely contradictory states.

## Relationship to Progress Witness

Observability Receipts operate at the transition-observation level.

Progress Witness operates at the longer-running work/run level.

A stalled transition observation may contribute evidence to a Progress Witness classification, but does not automatically imply orbiting or gravity-well standing.

## Relationship to Conflict Ledger

Observation conflict candidates can later be promoted into explicit Conflict Ledger records when review determines that the observations represent a material contradiction.

Candidate generation itself does not create truth.

## Historical lineage

Skills Foundry PR #20 introduced the bounded v0.3 statement:

> **Measure transitions without claiming consciousness.**

v1.7 preserves that developmental invariant and deepens it into timestamped observation windows, evidence/provenance requirements, finite metrics, summaries and conflict candidates.

## Invariants

`observation != event`

`rendered state != canonical state`

`duration unknown != duration zero`

`completed observation != canonical completion proof`

`measurement != consciousness claim`

## Next deepening

1. event-time / render-time / capture-time / ingestion-time receipts;
2. source-authority ranking;
3. stale-view detection;
4. observation-to-state-transition reconciliation;
5. latency distributions without hidden telemetry inference;
6. observability quality / coverage measures.
