# Harvest record — Convergence Forge, 2026-11-24

## Sources

| Source | Snapshot | Access | Standing |
| --- | --- | --- | --- |
| Skills Foundry (`hometradescompany-director/skills-foundry`) | `fbf07218de24d7405273d861d8a058243f4a4f2d` | Local checkout; `.agents/skills/corpus-extractor/SKILL.md` and the commission | Known for the cited paths |
| Swarm Home Hub (`hometradescompany-director/Swarm-Home-Hub`) | `main` at `f7a0b8e3cdfe6e7c4960da5924db78c25263f2a7`; PR branch commits listed below | Public repository and PR metadata read through GitHub | Known for the cited paths and commit records; PR changes are not treated as canonical-main integration |
| Atlas | `unknown` | No public Atlas repository was identified in the accessible account repository search; private source paths and session history were not located or consulted in this pass | `unknown`; this does not establish that no private source exists |
| Runtime-supplied `merge-branch` skill | `unknown` | Skill text supplied in the task context; no immutable repository path or commit was available | Available as unversioned context, not as a pinned repository snapshot |

Nothing in the source repositories was modified.

## Sweep coverage

Paths read:

- Skills Foundry `.agents/skills/corpus-extractor/SKILL.md` (especially the Dory, Broken Arrow, and Kyubi section).
- Swarm Home Hub PR #406: `docs/PROVISIONING_TO_PLACEMENT.md`, `src/integrations/execution-provider/provisioned-placement.ts`, and `tests/provisioned-placement.test.ts`.
- Swarm Home Hub PR #410: `docs/ARCHITECT_THREAT_MODEL.md`, `src/policy/no-king.ts`, and `tests/no-king-authority.test.ts`.
- Swarm Home Hub `docs/COPILOT_HOUSEKEEPING_LEDGER_2026-10-14.md` and the current repository root listing, for bounded Atlas/source availability context.
- Runtime-supplied `merge-branch` skill text for its shallow-clone branch/commit inspection context.

Paths not read: the full Swarm Home Hub tree or all refs/PR history; any Atlas repository or private task/session history; original Dory, Broken Arrow, or Kyubi source artifacts beyond the cited bounded records; and a versioned source file for the runtime-supplied skill.

Search terms used: `Dory Method`, `Dory`, `Broken Arrow`, `Kyūbi`, `Kyubi`, `Kiyubi`, `No Cutscene`, `branch stack`, and `merge branch`. Searches for `Kyubi`, `Kiyubi`, and `No Cutscene` in the accessible Swarm Home Hub PR records returned no match. This is a scoped search result, not evidence that the source material does not exist.

## Candidates

| Candidate | Source paths | Evidence class | Disposition | Reason |
| --- | --- | --- | --- | --- |
| Read-only reconciliation of dependent branch/PR stacks from exact commit identities | Runtime-supplied `merge-branch` skill; synthetic fixture | `documented_doctrine` in unversioned runtime context; `inference` tested on a synthetic Git graph | Standalone skill | A distinct forensic trigger and decision sequence: determine ancestry, unique contributions, possible duplicates, and exact-state readiness without mutating refs. |
| Bounded forward motion when a path or assumption is blocked | Skills Foundry `.agents/skills/corpus-extractor/SKILL.md` | `documented_doctrine` in a secondary Foundry interpretation | Incorporated as a guardrail, not a separate skill | The source describes preserving the current state, trying a bounded alternative, or recalculating from observed state. Original source attribution remains unresolved. |
| Dory / Broken Arrow applications in Swarm Home Hub | Swarm Home Hub PR #406 and PR #410 paths listed above | `observed_code`, `tests`, and PR-description intent | Supporting examples only | These PRs evidence bounded proof slices and tested invariants in other domains; they do not prove a branch-stack algorithm or source-method lineage. |
| Kyubi No Cutscene | Skills Foundry `.agents/skills/corpus-extractor/SKILL.md`; no primary source recovered | `documented_doctrine` only for the existing secondary interpretation; original-source evidence `unknown` | No separate claim beyond the cited guardrail | The scoped spelling searches found no public Swarm PR record. The skill does not present the original method as verified. |
| Safe next-action and no-mutation boundary | `docs/harvest/convergence-forge.md`; runtime-supplied procedure | `project_convention` and unversioned `documented_doctrine` | Hard boundary in the skill | The commission requires preservation of alternatives and forbids destructive operations or automatic merges. |

## Swarm Home Hub source references

- PR #406, “Proof 406: bridge provisioning into placement constraints,” calls itself an “Order 666 / Dory-method next proof tooth.” Its commit set is `94f8ad970028a0fd8f2b1ee1be48d491f485a9b3`, `fcd37abba22ac0605eed107abd3a50f4fc1eae2a`, `9d75bd7d29fd6d7c1bbcd2d3ca725a4c1c68c5ca`, and `0060b219443b6eabfdd9c03b375f3220d9a2a9f7`. The cited code and test constrain a placement bridge; they do not establish the Dory source history.
- PR #410, “Swarm: capability does not grant permission,” contains a Broken Arrow authority probe. Its commit set is `1c767b8d43760f1502c1a5477c22a511aa884163`, `cdd3bf68f8af9c0e57ec9f702ccb47ce64543f48`, `4bccdbfb4de475e0d32214c48c57c4d8dfadc245`, and `d3bc9fb95fa6628eae77574a0dda65cdb768b71d`. Its tests show the stated authority invariant in that domain; they do not establish the source method's full lineage.
- The runtime-supplied `merge-branch` content gives branch-ref/merge-base inspection guidance, but has no immutable commit identifier in the available context. Convergence Forge authors a distinct read-only stack-review procedure and does not reproduce its merge/commit execution steps.

## Dependencies detected

| Candidate | Requires | Portable? |
| --- | --- | --- |
| Convergence Forge | Read access to exact commits and refs through Git or an equivalent repository API; PR/check metadata is optional | Yes for a generic repository with read access; it does not require write permission |

## Duplication and disposition

The existing Foundry `worm` skill covers ongoing bounded progress across interacting systems and advances a verified start line after reconciliation. The runtime `merge-branch` procedure covers executing a chosen single-branch merge. Convergence Forge is limited to read-only, multi-branch/PR stack forensics and makes no ref changes; its trigger and output boundary are therefore distinct. Dory, Broken Arrow, and Kyubi are consolidated as guardrails rather than split into competing method-specific skills.

## Candidates deliberately not made standalone

| Candidate | Disposition | Reason |
| --- | --- | --- |
| Dory, Broken Arrow, and Kyubi methods as separate skills | Reference/guardrails only | The available Foundry interpretation co-locates them, and the recovered source evidence does not establish distinct branch-stack procedures. |
| Git merge/rebase/conflict execution | Outside this skill | The scope is read-only reconciliation; execution belongs to an explicitly authorized repository workflow. |

## Contradictions

No contradiction was surfaced in the bounded review. The source sweep is partial, so this is not a claim that the source systems contain no conflicting interpretations.

## Rights and redistribution

The Swarm Home Hub root listing returned `LEGAL.md` but no root `LICENSE` file. No redistribution grant was established for source-derived material. No upstream code or extended source passage is copied into the skill; the internal export candidate remains unpromoted and unpublished pending owner rights review. This record makes no legal clearance claim.

## Not elevated

Nothing recorded here is governing truth for Swarm Home Hub, Atlas, or the runtime. The skill is a derived procedure; each source system remains authoritative for itself.

## Validation receipt

- Targeted `validateSkill('convergence-forge')` via the existing exporter validator — passed; the new skill has the required files and valid frontmatter/references.
- `node tooling/validation/run-all.mjs` — 15/16 checks passed. The Convergence Forge synthetic Git graph probe passed: it identified the integrated predecessor as merge base, one dependent unique commit, a distinct patch-equivalent commit, and unchanged refs during read-only inspection. The sole aggregate failure is the repository-wide structural check reporting 30 findings in nine unrelated, unmodified skills.
- `node tooling/skill-exporter/index.mjs convergence-forge --target generic --dry-run` — passed; the generic target accepted the skill.
- `node tooling/skill-exporter/index.mjs convergence-forge --target generic` — passed; generated `releases/convergence-forge/0.1.0/generic/release.json` as an unpromoted candidate with skill hash `sha256:366059a6289735d05d3dae85a43ce9df9ce936dcf9874562cef6916f62ad3ff3`. No external publication or activation occurred.
- `npm run lint` and `npm run build` could not run because `eslint` and `vite` are not installed. `npm run typecheck` could not resolve `vite/client`. The package test script requires Bun, which is not installed; the existing Node validation runner was invoked directly instead.
- `git diff --check` — passed.
