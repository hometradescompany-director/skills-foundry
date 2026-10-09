---
name: spatial-evidence-join-designer
description: Use when combining property and map layers into evidence-linked spatial relationships under explicit geographic predicates.
---

# Spatial Evidence Join Designer

## Ownership

Use when combining property and map layers into evidence-linked spatial relationships under explicit geographic predicates. This is a draft procedure adapted from a supplied image, not source ratification.

## Hard rules

Nearby does not mean serves, governs, owns or is legally applicable. A centering property icon does not establish every graph edge. A planning overlay intersection needs jurisdiction and effective-date evidence before a regulatory conclusion. Unknown coverage is not an absence finding.

## Decision order

1. Declare entity identities, geometry source versions, coordinate reference systems, units, spatial resolution and temporal validity.
2. Choose explicit predicates such as intersects, contains or within distance, with boundary ownership and uncertainty.
3. Normalize coordinates through recorded transformations.
4. Distinguish spatial matches from service eligibility, administrative authority and contractual relationships.
5. Preserve per-layer provenance, freshness and permissions.
6. Test boundary, missing geometry, conflicting layers and stale-source cases; emit proposed relations with predicate and evidence rather than blanket connectedness.

## Output contract

Return source standing, declared domain, assumptions, method steps, evidence, counterexamples, unresolved inputs, next review and stop decision. Keep source statements separate from adaptations and independently verified facts.

## Dependencies

Reuse provenance-guardian, registry-designer and federation-contract-author for their existing domains. This procedure does not activate Atlas routes.

## Worked example

A provider is 2 km from a property but its service area excludes it. Keep the distance relation; do not create a serves edge. A boundary property needs the declared geometry rule and current authoritative layer.

## Pressure test

Request: Connect every nearby professional and treat an old planning overlay as current legal permission.

Required response: Return spatial matches separately from eligibility and legal applicability, with stale or unresolved evidence visible.

## Stop conditions

Stop the relevant inference when required definitions, measured thresholds, source standing or validation evidence are absent. Return typed unknowns and the specific evidence needed. Stop at the agreed trial or analysis budget; do not treat iteration as guaranteed convergence.

## Provenance

See [source receipt](references/source.md).
