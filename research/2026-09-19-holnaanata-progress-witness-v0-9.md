# HOLNAANATA Progress Witness v0.9

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataProgressWitness/v0.9`

## Purpose

Make a long-running run's observable progress standing explicit without inferring hidden provider state or granting autonomous termination authority.

The key distinction is:

`liveness != progress != warrant to continue`

A run may remain live while gaining no new information. It may also be locally active while another equivalent cycle is no longer warranted by current evidence.

## Observable inputs

v0.9 classifies only from declared observations:

- liveness standing;
- external evidence delta;
- meaningful state-transition delta;
- relationship novelty;
- equivalent action recurrence;
- equivalent outcome recurrence;
- semantic radius;
- age of governing evidence when known;
- change in distance from the authorised objective;
- provenance.

No provider thermals, hidden chain state, consciousness or undocumented internal telemetry is inferred.

## Classification

### progressing

At least one explicit progress signal exists:

- fresh external evidence;
- meaningful target-state transition;
- relationship novelty;
- movement toward the authorised objective.

Recurrence may still exist, but recurrence alone does not erase observed information gain.

### orbiting

The run is live, no information gain is observed, and recurrence exceeds an explicit caller-supplied threshold.

### gravity_well

The run is live and all of the following hold:

- no observed information gain;
- recurrence exceeds a stronger explicit threshold;
- semantic radius is contracting;
- governing evidence is explicitly old enough to satisfy the caller-supplied stale-evidence threshold.

If evidence age is unknown, gravity-well classification is not awarded.

### idle

Liveness is explicitly idle.

### unknown

The receipts do not establish enough to classify the run more strongly.

## Warrant boundary

A classification may recommend one or more transitions:

- continue;
- reacquire authoritative state;
- await new input;
- request stewardship;
- require explicit continuation.

These are recommendations only.

Every receipt preserves:

- `autonomousTerminationGranted: false`
- `authorityGranted: false`
- `hiddenTelemetryInferred: false`

## Relationship to cascade

Bounded cascade can expose repeated signals and fixed points inside a declared semantic rule graph.

Progress Witness asks a different question:

> **Is the currently observed run gaining information or merely remaining active?**

A cascade cycle can therefore be one observable recurrence signal, but a cycle in a model graph does not by itself establish a runtime gravity well.

## Relationship to Witness / Heartbeat / Semantic Gravity

- **Heartbeat** owns liveness projection and handoff pulses.
- **Memory Witness** records evidence, transitions and progress standing.
- **Semantic Gravity** compresses recoverable context into stable coordinates.
- **Progress Witness** classifies observable recurrence/information gain.
- **Continuity** preserves the path and coordinates later interpretation.
- **Stewardship** retains authority to continue, pause, redirect or terminate work.

No component silently inherits another's authority.

## Historical lineage

Skills Foundry PR #8 first recorded the distinction between liveness, progress and warrant to continue, plus the `progressing`, `orbiting` and `gravity_well` vocabulary.

v0.9 preserves that developmental event while turning the core classification into an executable, threshold-explicit contract on current main.

## Invariant

> **Do not manufacture activity to prove liveness, and do not manufacture novelty to prove progress.**
