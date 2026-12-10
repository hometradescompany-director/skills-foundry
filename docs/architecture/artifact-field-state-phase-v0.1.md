# Artifact field/state/phase registry extension (draft v0.1)

Author direction: Jarrod Cobb, 2026-12-11. Working description only; “hagiographic” denotes an attributed history of emergence and transformation, not a fixed product name or historical assertion.

## Placement and authority
Extend the existing catalog sidecar contract (catalog/README.md, src/lib/foundry.ts); no second catalog, database, or automatic activation. Existing skill/tooling/plugin classes and lifecycleStatus remain intact. Extensions/add-ons classify under the existing artifact class until a reviewed class migration is needed. Foundry owns derived procedure, source owns doctrine, consumer owns activation. Immutable releases are not rewritten.

## Proposed optional observation
Each artifact version may carry an append-only observation stream keyed by stable artifact ID plus version, not display name. Existing rows without observations are typed unknown. Do not fabricate historic state.
```json
{"artifactId":"<stable-id>","version":"0.1.0","eventId":"<unique-id>","previousEventId":null,"at":"2026-12-11T00:00:00Z","field":{"scope":"repository-issue-resolution","target":"generic","authorityRef":"<explicit decision>"},"state":"unknown","phase":"entry","assessment":{"grade":{"state":"unknown"},"level":{"state":"unknown"},"rubricRef":{"state":"unknown"}},"evidenceRefs":[],"reason":"initial observation"}
```
Field is bounded context (subject, target, constraints, authority); state is observed condition (unknown, ready, active, blocked, verified, superseded); phase is work activity (entry, incubation, harden, soften, exit). Grade and level remain independent rubric-backed assessments, not permission or lifecycleStatus. Multiple concurrent fields may exist for the same artifact; key observations accordingly. No permanent king state.

## Transition and integrity rules
- Append unique events, preserve predecessor and timestamp, permit loops but not cyclic event references. Reject duplicate IDs and cross-artifact predecessor links.
- Record evidence standing (verified/reported/hypothesis/unknown); require evidence and rubric for verified assessments; never infer grade from field presence.
- A lifecycle release remains gated by existing validation, content hash and owner approval. A passing score grants no activation or write authority.
- A field change is an explicit new observation; old scope and evidence remain queryable. Separate event time from observation time; tolerate late evidence without rewriting history.
- Index by stable identity/version, field and event time; project latest state by field only after deterministic ordering and conflict handling. Ambiguity remains typed, never silently last-writer-wins.
- Migration: introduce optional metadata, preserve existing sidecars and exports, backfill unknown only, validate shadow projection before enabling viewer filters. No production DB migration in this proposal.

## Acceptance tests for implementation
1. Existing catalog and release checks remain green with no new fields.
2. Same grade can be blocked in one field and verified in another.
3. Same state can recur in a different phase without losing history.
4. Invalid predecessor, duplicate event, unsupported rubric and fabricated verification are rejected.
5. Out-of-order events and contradictory observations remain attributable.
6. Export stays portable (only name/description in SKILL.md frontmatter); no activation.
7. Skill Doctor distinguishes structural presence, semantic conformance and observed behavior.

Open decisions: exact stable-ID mapping, rubric registry owner, field vocabulary, persistence/storage strategy, event retention. Review before implementing or migrating. This document is a proposal, not a claim that these tests ran.
