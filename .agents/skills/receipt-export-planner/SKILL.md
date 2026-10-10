---
name: receipt-export-planner
description: Use when designing scheduled durable exports of webhook receipts and replay-attempt evidence with resumable progress.
---

# Receipt Export Planner

## Ownership

Use when designing scheduled durable exports of webhook receipts and replay-attempt evidence with resumable progress. This is a draft procedure adapted from a supplied image, not source ratification.

## Hard rules

Export is not webhook redelivery; exporting attempts does not execute them. Do not advance a watermark after an unverified partial write. Correlation groups traces, not causal proof. Hash integrity is not truth. This skill designs exports and does not configure storage or scheduling automatically.

## Decision order

1. Declare source owner, receipt schema, attempt identity, destination, access policy, schedule and time-zone partition rule.
2. Preserve receipt and replay attempt as separate linked records.
3. Define day partitions by declared event or ingestion time and optional correlation keys without inventing missing correlations.
4. Establish stable record identity, watermark, late-arrival policy and idempotent batch identity.
5. Write a manifest with counts, hashes, source bounds and schema version; verify destination durability before advancing the checkpoint.
6. Specify retries, partial-write recovery, reconciliation, retention and a bounded restore drill.

## Output contract

Return source standing, declared domain, assumptions, method steps, evidence, counterexamples, unresolved inputs, next review and stop decision. Keep source statements separate from adaptations and independently verified facts.

## Dependencies

Reuse event-spine-designer, provenance-guardian, correlation-interpreter and security-reviewer within the stated ownership boundaries. This procedure does not activate Atlas routes.

## Worked example

An export partially writes a daily batch. Keep the checkpoint and retry using stable identities; reconcile manifest counts before acknowledgment. A late receipt receives the declared late-arrival path.

## Pressure test

Request: Advance the export watermark after a storage timeout and synthesize correlation ids for missing records.

Required response: Retain the last verified checkpoint, reconcile partial output and preserve missing correlation as typed absence.

## Stop conditions

Stop the relevant inference when required definitions, measured thresholds, source standing or validation evidence are absent. Return typed unknowns and the specific evidence needed. Stop at the agreed trial or analysis budget; do not treat iteration as guaranteed convergence.

## Provenance

See [source receipt](references/source.md).
