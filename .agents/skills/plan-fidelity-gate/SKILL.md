---
name: plan-fidelity-gate
description: Mandatory pre-handover guard for collaboratively agreed builds and prototypes. Use before delegating or executing a researched plan in Lovable, Codex, GitHub or another agent, especially when editing an existing project, spending credits, or claiming completion. Prevents silent target, scope, sequence, permission and acceptance-criteria substitution.
---

# Plan Fidelity Gate

A jointly settled plan is an execution contract. Do not silently rewrite it at the moment of handover. A technically attractive deliverable on the wrong project is a failed delivery.

## Trigger boundary

Run this skill when collaborators have explored options, exchanged constraints and approved a plan, and the next step will send an instruction to a builder or mutate a system. Run it again for each material new execution slice or amended contract. For small delegated tasks without a jointly locked plan, use bounded autonomy; do not manufacture approval gates.

This skill does not authorise builds, deployments, publication, merges, deletion, migrations, new projects or spending. It checks the scope of authorisation already given.

## Required inputs

Retrieve the actual approved plan and its latest amendments, source discussion or linked decision ledger, exact target project/repository IDs and baseline, protected capabilities, action authority, and acceptance tests. If unavailable, mark `inaccessible` or `not_searched`; do not reconstruct missing approval from intuition or a previous summary. The founder-owned contract is authoritative for the founder's decisions. The source project remains authoritative for its actual state. This derived skill owns only procedure.

## Preflight procedure

1. **Recover the contract.** Read the canonical plan and most recent approved decisions, including rejected options and material constraints. Preserve source URLs, timestamps, and version.
2. **Inspect the live target when possible.** Identify existing project ID, repository, branch, deployment and relevant current capabilities. Distinguish live observations from assumptions.
3. **Freeze a handover receipt** with the following fields:
   - `contract_url`, `contract_version`, `approval_evidence`
   - `target_project_id`, `target_repo`, `target_branch`, `baseline`
   - `operation`: research / prototype / edit-existing / create-new / merge / deploy
   - `must_preserve`, `required_scope`, `excluded_scope`, `ordered_dependencies`
   - `read_write_boundary`, `security_constraints`, `spend_boundary`
   - `acceptance_tests`, `verification_evidence`, `unknowns`
4. **Compose the outgoing builder instruction from that receipt**, keeping the target and constraints explicit. Attach or link the full plan; do not substitute a new, shorter creative brief for it.
5. **Diff intent against instruction.** For every receipt field, answer whether the instruction preserves the agreed value. Check especially: edit vs create; real backend vs visual mock; approved technology vs convenient alternative; existing provenance, MCP, authentication and records vs replacement; planned work vs authorised implementation; and read-only vs write.
6. **Fail closed on material mismatch.** Do not send or mutate. Repair the instruction to match the approved plan, or request an explicit amendment. Tool errors, cost concerns, time pressure, a missing connector, or an easier implementation never grant authority to change the target.
7. **Execute bounded slices** only after the gate passes. Require builders to restate target, preservation requirements, exclusions and tests before consequential mutations when the tool supports it.
8. **Verify against the contract.** Inspect project ID, changed files/commits, preserved features, real tests, preview behaviour, provenance and spending when observable. Report `verified`, `unverified`, `blocked` and `deviated` separately. A screenshot, successful dispatch or agent's "done" is not proof of delivery.

## Hard stops

- New project, clone, repository, branch, tenant or deployment replacing an approved existing target without explicit consent.
- Silent narrowing of a full implementation into a plan, stub, mock or unrelated partial fix.
- Omission of protected data, security gates, read-only defaults, existing integrations or agreed dependency order.
- Any instruction that says "do not modify the original" when the contract says "edit the original".
- Unauthorised write, merge, publish, deploy, deletion or spend escalation.
- Missing source contract or unresolved contradiction on a material decision.

## Output contract

Emit a concise receipt before handoff:

```text
PLAN-FIDELITY-GATE
contract: <verified URL and version>
target: <exact ID and repository>
operation: <approved operation>
preserve: <protected assets and capabilities>
sequence: <ordered work>
tests: <acceptance evidence>
authority: <read/write and spending boundary>
comparison: PASS | FAIL
deviation: NONE | STOP_AND_ASK
```

Only a `PASS` with `NONE` permits the intended handoff. A pass is a procedural comparison, not proof that the downstream agent obeyed it. Verify after execution.

## Provenance and examples

Source protocol: https://docs.google.com/document/d/1OOKv52pxxF5R-hCFV_zoOwGkwnGiKlyO6ymj5WFwqws/edit
Source Atlas guardrail: https://github.com/hometradescompany-director/atlas/blob/main/docs/governance/COLLABORATIVE_PLAN_FIDELITY.md

Recorded incidents: 17 November 2026 Playwright replacement narrowed to an Ubuntu runner-pin fix; 18 November 2026 existing Founder Morning Compass project `2429f7fa-3f0f-40b1-89d1-365074876afa` was replaced at handoff by standalone project `71056194-5cc9-4606-88de-d8562f30066f`. These are cautionary examples, not authority to modify or delete either project.

## Foundry boundary

This is a reusable procedure harvested from the founder-owned plan, not a replacement for its source. Foundry authors and versions the skill; target projects decide activation. Do not manually populate generated `.workspace/skills/`, claim release hash or passing tests without running the Foundry exporter/validator, or claim this PR automatically activates agents.
