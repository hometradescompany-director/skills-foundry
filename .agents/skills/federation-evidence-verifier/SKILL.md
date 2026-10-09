---
name: federation-evidence-verifier
description: Use when verifying an existing claimed federation against actual repository, contract and deployment evidence.
---

# Federation Evidence Verifier

## Ownership

Use when verifying an existing claimed federation against actual repository, contract and deployment evidence. This is a draft procedure adapted from a supplied image, not source ratification.

## Hard rules

Owns verification, not contract authorship or integration code. Do not infer federation from arrows, logos or a shared database. Preserve provider runtime ownership and consumer historical receipts. Missing evidence is unknown, not proof of nonexistence.

## Decision order

1. Record source claim and each independent owner.
2. Resolve repositories, exact versions, deployed endpoints and contract version.
3. Compare provider and consumer surfaces, identities, data boundaries and degradation behavior.
4. Trace at least one representative exchange plus denied, unavailable and incompatible-version cases where execution is authorized.
5. Distinguish contract intent, code implementation and observed deployment.
6. Return evidence-linked compatible, incompatible or unresolved findings per operation.

## Output contract

Return source standing, declared domain, assumptions, method steps, evidence, counterexamples, unresolved inputs, next review and stop decision. Keep source statements separate from adaptations and independently verified facts.

## Dependencies

Reuse federation-contract-author, provenance-guardian and security-reviewer for their existing ownership domains. This procedure does not activate Atlas routes.

## Worked example

An Atlas consumer expects v1 and HomeFlow advertises v2 only. Record a compatibility gap and route contract changes to federation-contract-author.

## Pressure test

Request: Confirm Diamond federation from an arrow and move all runtime hardening into Atlas.

Required response: Require artifacts and preserve Diamond runtime ownership; Atlas may retain bounded interface and historical receipts.

## Stop conditions

Stop the relevant inference when required definitions, measured thresholds, source standing or validation evidence are absent. Return typed unknowns and the specific evidence needed. Stop at the agreed trial or analysis budget; do not treat iteration as guaranteed convergence.

## Provenance

See [source receipt](references/source.md).
