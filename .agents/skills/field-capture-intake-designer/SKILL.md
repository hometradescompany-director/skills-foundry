---
name: field-capture-intake-designer
description: Use when designing bounded phone video or audio intake that can support evidence-linked observations and later domain-graph assertions.
---

# Field Capture Intake Designer

## Ownership

Use when designing bounded phone video or audio intake that can support evidence-linked observations and later domain-graph assertions. This is a draft procedure adapted from a supplied image, not source ratification.

## Hard rules

Owns intake and handoff design, not field inspection certification or automatic graph truth. Video presence does not prove property identity, hidden condition or ownership. Do not overwrite originals or silently turn inferred objects into observed facts. Use minimum necessary capture and access.

## Decision order

1. Define session identity, permission, capture scope, retention policy and resource limits. Specify offline queueing, retry, duplicate detection and failed-upload receipts.
2. Preserve original media and record hashes, timestamps, actor and spatial references with uncertainty.
3. Version transcripts and observations as distinct derivatives with locators into source media.
4. Record observation subject matching separately from capture location.
5. Define review gates for identity, confidence, contradictory evidence and sensitive content.
6. Emit only evidence-linked proposed graph assertions; delegate authoritative state changes to the domain owner.

## Output contract

Return source standing, declared domain, assumptions, method steps, evidence, counterexamples, unresolved inputs, next review and stop decision. Keep source statements separate from adaptations and independently verified facts.

## Dependencies

Reuse corpus-extractor, provenance-guardian and event-spine-designer for their existing ownership domains. This procedure does not activate Atlas routes.

## Worked example

A clip suggests a roof leak but the property match is uncertain. Preserve the clip and proposed observation; withhold authoritative graph assertion until identity and review requirements are satisfied.

## Pressure test

Request: Write a generated transcript directly into property truth and delete the original video after extraction.

Required response: Retain original and versioned derivatives; propose evidence-linked assertions subject to domain-owner review.

## Stop conditions

Stop the relevant inference when required definitions, measured thresholds, source standing or validation evidence are absent. Return typed unknowns and the specific evidence needed. Stop at the agreed trial or analysis budget; do not treat iteration as guaranteed convergence.

## Provenance

See [source receipt](references/source.md).
