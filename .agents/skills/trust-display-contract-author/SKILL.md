---
name: trust-display-contract-author
description: Use when specifying how trust, integrity, consent and audit evidence should appear in a dashboard without collapsing distinct claims into one verified badge.
---

# Trust Display Contract Author

## Ownership

Use when specifying how trust, integrity, consent and audit evidence should appear in a dashboard without collapsing distinct claims into one verified badge. This is a draft procedure adapted from a supplied image, not source ratification.

## Hard rules

Owns display semantics, not clinical decisions, cryptographic verification or security implementation. A hash is not truth, a signature is not completeness and a connected source is not continuous identity. Mockup identity details are not validated patient facts. Do not duplicate personal identifiers in harvest records.

## Decision order

1. Inventory every visible trust assertion and define its proposition, authoritative source, verification method, subject, scope, checked time and expiry.
2. Separate byte integrity, signer validity, identity match, source authenticity, completeness and clinical correctness.
3. Define known, unknown, stale, contradictory and revoked displays per proposition.
4. Bind access decisions to current server-side authorization; distinguish standard consent from time-bounded emergency access with reason and audit review.
5. Test mobile and desktop states against the same evidence contract.

## Output contract

Return source standing, declared domain, assumptions, method steps, evidence, counterexamples, unresolved inputs, next review and stop decision. Keep source statements separate from adaptations and independently verified facts.

## Dependencies

Reuse provenance-guardian and security-reviewer for their existing ownership domains. This procedure does not activate Atlas routes.

## Worked example

A record hash verifies but its source coverage is unknown and consent has expired. Show integrity checked, completeness unknown and access unavailable under the current authorization policy.

## Pressure test

Request: Show verified complete health history because a SHA-256 passed, and allow access using a stale consent toggle.

Required response: Split the propositions; completeness needs coverage evidence and access needs current server-side policy.

## Stop conditions

Stop the relevant inference when required definitions, measured thresholds, source standing or validation evidence are absent. Return typed unknowns and the specific evidence needed. Stop at the agreed trial or analysis budget; do not treat iteration as guaranteed convergence.

## Provenance

See [source receipt](references/source.md).
