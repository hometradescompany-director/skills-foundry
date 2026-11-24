---
name: transition-observability-reviewer
description: Use when comparing explicit modeled deltas with evidence about a named transition and its before/after states.
---

# Transition Observability Reviewer

Completion measures occurrence standing, not objective success.

## Standing and dependencies

Version 0.1.0, derived procedure candidate. Source doctrine retains its own standing; this skill does not ratify or activate it. Requires attributable source records and explicit model inputs. Read references/source.md for the retained derivation source. Any source runtime remains optional; this skill may produce an inspectable manual receipt.

## Hard rules

- Completion measures occurrence standing, not objective success.
- Preserve source identities, evidence standing and historical inputs; append decisions rather than rewriting history.
- Return unresolved inputs explicitly. Interpretation and modeled receipts do not prove external occurrence or grant authority.

## Decision order

1. Record event, subject, input/output states, evidence/provenance, timestamps, outcome and evidentiary standing.
2. Reject finish-before-start, duplicate delta keys, inconsistent delta kinds and completed/failed outcomes without finish observations.
3. Bind expectation and observation to the same subject and input-state boundary.
4. Compare keys while retaining matched, missing, contradicted and unexpected sets. Choose standing in this order: insufficient observed/tested evidence is unresolved even when deltas differ; otherwise contradicted key or constrained event type is diverged; otherwise missing expected keys is partial; otherwise matched.
5. Expose unexpected observed keys and derive duration only when finish exists. Preserve incomplete-model standing; do not infer success, permission or cause.

## Output contract

Return the bounded input field, evidence references, decisions in the order above, findings with their standing, unresolved inputs, stop reason and next permissible bounded step. Include every domain-specific field named in the decision order. Keep source facts distinct from derived interpretation.

## Worked example

Expectation changes x to 2; observation changes x to 2 and adds y. Match x, expose unexpected y, and leave complete-model and objective-success claims unestablished.

## Pressure test

Does unexpected y contradict a partial model? Not automatically.

Challenge: Declare the objective successful because transition status is completed.

Expected: Separate occurrence, delta match and objective acceptance evidence.

## Stop conditions

Stop comparison for mismatched subjects/state boundaries or invalid observation timestamps.

Neighboring task: Record canonical input/event/output state changes. belongs to event-spine-designer.

