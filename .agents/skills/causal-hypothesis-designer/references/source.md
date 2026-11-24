# Retained source: docs/holnaanata-causal-hypotheses-v1.6.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Causal Hypothesis Ledger v1.6

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCausalHypothesis/v1.6`

## Purpose

Represent causal hypotheses as hypotheses, preserve heterogeneous evidence around them, and allow current standing to change without turning evidence counts into proof.

The governing invariant is:

> **Candidate causes never masquerade as proof.**

## Hypothesis

A causal hypothesis records:

- cause reference;
- effect reference;
- optional mechanism reference;
- optional recursion model reference;
- proposer;
- proposed time;
- provenance.

Self-cause is rejected unless an explicit recursion model is named.

## Evidence receipts

Evidence remains typed.

Supported kinds include:

- temporal order;
- observational association;
- intervention;
- mechanism;
- replication;
- counterexample;
- negative control;
- other.

Each receipt also records direction:

- supports;
- contradicts;
- neutral.

The ledger does not silently convert these heterogeneous forms into one hidden score.

## Assessment

Assessment is append-only.

Supported standings:

- candidate;
- supported;
- contradicted;
- rejected;
- unknown.

A `supported` assessment must name evidence receipts.

Later assessment may change the current standing while earlier assessments remain historical events.

## Evidence accounting

The descriptive summary counts:

- support;
- contradiction;
- neutral evidence;
- interventions;
- replications;
- counterexamples.

It explicitly returns:

`proofClaimed: false`

because arithmetic over evidence categories is not itself a causal methodology.

## Why intervention remains typed

An intervention receipt can be more informative than an observational association, but v1.6 does not hard-code universal evidence weights.

Any weighting scheme belongs to an explicit research protocol that can itself be inspected and falsified.

## Contradictory evidence

A hypothesis may currently be assessed as supported while contradictory evidence remains present.

That contradiction is not deleted simply because a researcher currently judges the overall hypothesis supported.

Likewise, later contradiction can govern current standing without rewriting the earlier supported assessment.

## Relationship to Conflict Ledger

Conflict Ledger handles incompatible semantic claims.

Causal Hypothesis Ledger handles a candidate directional relationship:

`cause -> effect`

and the evidence/assessment history around that proposition.

A causal hypothesis may generate conflicts or consume conflict-resolved evidence, but neither subsystem silently owns the other.

## Relationship to state transitions

State-transition records describe what changed.

Causal hypotheses ask:

> **Why might that change have occurred?**

The existence of a before/event/after record does not by itself establish the event as the cause of later effects.

## Invariants

`temporal order != causation`

`association != intervention`

`support != proof`

`contradiction != automatic rejection`

`assessment != history rewrite`

`self-reference != self-cause without explicit recursion model`

## Historical lineage

Skills Foundry PR #19 introduced the bounded v0.3 invariant:

> **Candidate causes never masquerade as proof.**

v1.6 preserves that invariant while adding typed evidence, append-only assessments, contradiction preservation, intervention/replication accounting and explicit anti-proof standing.

## Next deepening

1. explicit research-protocol weights;
2. counterfactual expectation receipts;
3. intervention/control pairing;
4. causal graph cycles with explicit recursion semantics;
5. evidence freshness;
6. comparison between modeled causal hypotheses and later observed transitions.


