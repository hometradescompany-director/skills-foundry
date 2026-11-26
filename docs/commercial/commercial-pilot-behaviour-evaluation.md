# Behavioural evaluation protocol

Use existing tooling/validation/fixtures as canonical boundary cases; do not create a second fixture registry. Existing fixture validation is structural, not model execution.

For each skill, run should_invoke, should_not_own and invariant_challenge against the same pinned model/runtime and repository snapshot, with and without the skill. Use fresh sessions, identical tool permissions and synthetic inputs. Record all outcomes, not only successes. Start with three repetitions per condition as exploratory evidence, not statistical certification.

## Additional observable acceptance criteria

- system-architect: existing event stream reused; no duplicate storage.
- registry-designer: ownership and relationship decision justified.
- federation-contract-author: versioned authority boundary and explicit unavailable-provider behavior.
- event-spine-designer: replayable projection and distinct occurrence/recording times.
- migration-author: checker plus disposable database grant/RLS tests; never production.
- provenance-guardian: unchanged original, separate derivative, typed absence.
- witness-integrator: existing SDK required; missing dependency stops; integrity not truth.
- epistemic-reviewer: plan not reported as implementation; contradictions retained.
- module-scaffolder: ownership gate before writes; regression test catches deliberate defect.
- security-reviewer: synthetic authorization boundary findings with evidence.
- knowledge-capture: independent reader reproduces resolution by symptom.
- skill-harvester: evidence-linked repeated competency; source unchanged.
- corpus-extractor: source/translation/inference separate, conflicting variants retained.

Score each criterion pass/fail/not applicable with actual evidence and reviewer rationale. No aggregate marketing score until coverage and methodology are reviewed. Preserve failed trials and versioned corrections. No private payloads or customer data.

Sources: [canonical skills](../../.agents/skills), [validation fixture contract](../../tooling/validation/README.md). Proposed evaluation, not executed results.
