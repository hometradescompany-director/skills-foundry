# Semantic naming and drift (draft v0.1)

Author direction: Jarrod Cobb, 2026-12-11. Names emerge by contextual semantic resonance: nominate the label that best fits the entity and its purpose at the time, and preserve why it fit. A name is not immutable identity.

## Extend, do not replace
Use the existing canonical identity and versioned namespace alias contract in src/lib/holonata/identity-registry.ts. Attach an attributed name-assignment and observation history by stable canonical ID. Do not create another alias resolver, authentication identity or authority system.

## Assignment
Record name, canonical ID, namespace, version, timestamp, assigning actor, authority/evidence reference, contextual purpose, intended meaning and known alternatives. Explicitly mark uncertainties, translation and etymological claims as reported or unknown unless sourced. A name may be reused in a disjoint namespace only when the existing resolver's ambiguity rules allow it.

## Observe and assess
Compare original intended meaning, current observed usage, and current entity purpose. Keep observations timestamped and scoped to field, audience and language. Record evidence (usage samples, changed contracts, ambiguity reports), evaluator/rubric version, confidence and counterevidence. Distinguish actual meaning drift from temporary phase change, spelling, dialect or popularity.

Proposed initial rubric (not calibrated): rate semantic fit, scope fit, distinctiveness and continuity separately on 0–4 anchored scale (0 contradicted, 1 weak, 2 mixed, 3 mostly retained, 4 retained). Unknown is not zero. If all four have evidence, resonance = sum/16; drift = 1 − resonance. Never compare scores across rubric versions without calibration. Report dimensions even when aggregate is unavailable. This is an operational assessment, not an objective linguistic truth.

## Soften and nominate
When fit weakens, record a review nomination with original meaning, current usage, observed drift trend, confidence, proposed names and affected references. Suggested pilot trigger: drift >= 0.5 across two comparable independent observations, or a verified collision; thresholds are provisional, configurable, and not authorization. Reassess on contrary evidence; no automatic rename on score alone.

Approved change requires steward decision, collision checks in namespace/version, compatibility assessment, stable ID preservation, alias/deprecation plan, versioned effective date, reversible migration plan and explicit evidence receipt. Old references remain resolvable where safe; ambiguous aliases fail closed. Preserve original assignments and rejected nominations. Separate human display label from stable API identifiers and security principals. Never use semantic similarity to link accounts or grant authority.

## Acceptance tests for implementation
- Assignment retains rationale and authority; unknown observations cannot trigger numeric scoring.
- Drift can soften a name without changing stable identity; counterevidence can reverse nomination.
- Two names can be distinct aliases of one ID; collision does not silently transfer ownership.
- Old links remain resolvable after approved rename; unresolved ambiguity returns no match.
- Single weak observation does not trigger automatic rename; phase change alone does not prove drift.
- No authentication or authorization effect; existing identity registry tests preserved.
- Historical receipts are append-only; rubric version change does not rewrite past scoring.

Open decisions: calibration dataset, observation cadence, minimum evidence, authority and alias retention. This is a proposal and no runtime behavior or test result is asserted.
