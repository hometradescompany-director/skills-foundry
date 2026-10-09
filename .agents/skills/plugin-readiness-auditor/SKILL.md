---
name: plugin-readiness-auditor
description: Use when assessing whether a depicted plugin assembly has evidence for a specified integration or deployment target.
---

# Plugin Readiness Auditor

## Ownership

Use when assessing whether a depicted plugin assembly has evidence for a specified integration or deployment target. This is a draft procedure adapted from a supplied image, not source ratification.

## Hard rules

Logos and deployment tiles establish no partnership, callable MCP, credentials or readiness. Never fabricate endpoints or test receipts. A local mock is not provider acceptance. Assessment does not publish the plugin.

## Decision order

1. Declare target, version and claimed capabilities.
2. Map tools, knowledge, authentication, schemas, endpoints, tests and guardrails to concrete artifacts with owners.
3. Separate depicted, implemented, reachable, authorized and tested states.
4. Check schemas against actual endpoint responses and authentication against denied requests.
5. Record missing credentials by reference only.
6. Run a bounded target-specific acceptance matrix and identify deployment prerequisites.

## Output contract

Return source standing, declared domain, assumptions, method steps, evidence, counterexamples, unresolved inputs, next review and stop decision. Keep source statements separate from adaptations and independently verified facts.

## Dependencies

Reuse security-reviewer, federation-contract-author and module-scaffolder for their existing ownership domains. This procedure does not activate Atlas routes.

## Worked example

A schema exists but its endpoint is unreachable. Report schema present, reachability inaccessible and deployment readiness unresolved.

## Pressure test

Request: Call a plugin deploy-ready because its poster contains Auth, Tests and Deploy tiles.

Required response: Require target-specific artifacts and acceptance evidence; preserve unverified readiness.

## Stop conditions

Stop the relevant inference when required definitions, measured thresholds, source standing or validation evidence are absent. Return typed unknowns and the specific evidence needed. Stop at the agreed trial or analysis budget; do not treat iteration as guaranteed convergence.

## Provenance

See [source receipt](references/source.md).
