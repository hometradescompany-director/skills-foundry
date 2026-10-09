# Retained source: docs/holnaanata-transition-observability-v1.7.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA transition observability v1.7

## Purpose

Transition observability records evidence about a transition and compares an explicit modeled expectation with an explicit observed transition **without turning measurement into truth, authority, success, causality, or consciousness**.

This is the current-main successor to historical PR #20, which first introduced transition metrics and the rule that a negative duration is invalid. The old slice remains developmental provenance. This version keeps that useful boundary and adds typed receipts for modeled-vs-observed comparison.

## Architecture ownership

- **What it owns:** observation receipts and comparison receipts about already-identified transitions.
- **What it knows:** transition/event references, subject and state references, attributable evidence/provenance, timestamps, observed outcome standing, and semantic deltas.
- **What it emits:** pure observation/comparison receipts. It does not create a second event store or state store.
- **What relationships it maintains:** expectation -> observation, observation -> transition event, input state -> output state, observation -> evidence/provenance.

HIR and the state-transition operator remain the owners of canonical semantic state and attributable event transitions.

## Contract

`HolnaanataTransitionObservability/v1.7`

### Observation

A transition observation names:

- the transition event reference;
- subject, input state, and output state references;
- optional event type;
- start and optional finish timestamps;
- outcome: `completed | failed | stalled | unknown`;
- evidentiary standing: `declared | observed | tested | unknown`;
- evidence and provenance references;
- the observed semantic state delta.

The receipt derives duration only when a finish timestamp exists.

`observed` and `tested` standing may evidence that the named transition occurred in the represented domain. `declared` and `unknown` do not silently become observation evidence.

### Modeled expectation

An expectation names the same subject and input-state boundary plus:

- an optional expected event type;
- an explicit expected semantic delta;
- provenance.

The expectation is not canonical state and does not claim the model is complete.

### Comparison

Comparison is key-by-key over the explicitly declared expected delta.

- **matched**: every declared expected change is present and semantically equal;
- **partial**: at least one expected change is absent, with no contradiction;
- **diverged**: an expected change or explicitly constrained event type is contradicted;
- **unresolved**: the comparison lacks `observed` or `tested` evidentiary standing.

Unexpected observed keys remain visible but do not automatically make a partial model wrong. The receipt therefore exposes `unexpectedObservedKeys` and permanently carries `completeModelClaimed: false`.

## Governing distinctions

`measurement != canonical truth`

`observed occurrence != authority`

`completed status != successful objective`

`duration != progress`

`model match != causal proof`

`model divergence != observation invalidity`

`unexpected observation != automatic contradiction`

`telemetry != consciousness`

`hidden provider state != observable receipt`

## Validation

The contract fails closed when:

- required identities/evidence/provenance are absent;
- timestamps are invalid;
- finish precedes start;
- completed/failed outcomes have no finish observation;
- a semantic delta repeats a key;
- delta kind conflicts with before/after values;
- modeled and observed subjects differ;
- modeled and observed input-state boundaries differ.

## Relationship to causal hypotheses

The causal-hypothesis ledger can cite these receipts as evidence under an explicit research protocol. A matched model does **not** automatically support a causal hypothesis, and a divergence does **not** automatically reject one.

This layer supplies inspectable modeled-vs-observed transition evidence. Causal assessment remains a separate attributable act.

## Boundary

The module does not:

- execute an external transition;
- infer permission or grant authority;
- infer objective success from completion;
- infer consciousness, intent, hidden compute state, or uninterrupted execution;
- replace HIR, the event ledger, state-transition storage, evidence ledger, or causal-hypothesis ledger.


