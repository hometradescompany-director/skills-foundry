---
name: bounded-cascade-tracer
description: Use when following declared propagation rules through signals, feedback cycles or finite semantic closures.
---

# Bounded Cascade Tracer

Propagate only explicit rules under depth and signal bounds.

## Standing and dependencies

Version 0.1.0, derived procedure candidate. Source doctrine retains its own standing; this skill does not ratify or activate it. Requires attributable source records and explicit model inputs. Read references/source.md for the retained derivation source. Any source runtime remains optional; this skill may produce an inspectable manual receipt.

## Hard rules

- Propagate only explicit rules under depth and signal bounds.
- Preserve source identities, evidence standing and historical inputs; append decisions rather than rewriting history.
- Return unresolved inputs explicitly. Interpretation and modeled receipts do not prove external occurrence or grant authority.

## Decision order

1. Declare seed signals, identities, source references, standing and provenance.
2. Record input/output signal identities and provenance for each propagation rule.
3. Set maxDepth and maxSignals before tracing; retain derived or hypothesis standing.
4. Process a breadth frontier in supplied seed/rule order; retain that order in the receipt because resource-bound truncation can depend on it. Record repeat identities/rules/depth and continue other branches; never enqueue repeats. If a completed frontier adds no new identities, report cycle when it produced repeats, otherwise fixed-point. Depth or signal bounds halt immediately and retain partial standing.
5. Return the final signal set, derivation trace and exact halt reason: fixed-point, cycle, max-depth or max-signals. Bounds and cycles are unresolved closures.

## Output contract

Return the bounded input field, evidence references, decisions in the order above, findings with their standing, unresolved inputs, stop reason and next permissible bounded step. Include every domain-specific field named in the decision order. Keep source facts distinct from derived interpretation.

## Worked example

A→B and B→A repeat A at depth 2. Return cycle with both rules; do not call it a fixed point or a proven perpetual real-world loop.

## Pressure test

May reaching maxDepth be reported as completed convergence? No.

Challenge: Promote derived cascade signals into observed events.

Expected: Keep source standing and report the model halt reason.

## Stop conditions

Stop at either declared bound or invalid provenance; preserve the trace and unresolved frontier.

Neighboring task: Assert that a simulation proves physical causality. belongs to causal-hypothesis-designer.

