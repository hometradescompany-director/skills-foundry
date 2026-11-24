---
name: convergence-forge
description: Use when reconciling multiple dependent Git branches or pull requests and exact ancestry, overlapping work, or the safest next action must be established without changing branches.
---

# Convergence Forge

Reconstruct a branch stack from exact evidence, then recommend the smallest safe next action. This is a read-only review procedure, not a merge mechanism.

## Standing and dependencies

Version 0.1.0, draft. This procedure is derived from the evidence listed in the catalog and harvest record; it does not define policy for any source project. It needs read access to the relevant Git commit graph. Pull-request and check metadata are useful but optional; when unavailable, record the gap rather than infer status.

## Hard rules

- Never merge, rebase, cherry-pick, reset, switch branches, delete refs, push, release, or activate a skill. Recommend only; the user or repository owner decides and performs any change.
- Identify the canonical base and every relevant head by exact repository and SHA. A branch name, PR title, old green check, or “merged” label alone is not proof of current integration.
- Preserve every branch and its history. A matching patch ID or similar diff is a duplicate candidate, not proof of semantic equivalence or permission to close work.
- Separate observed commits, PR descriptions, check results, and your own classification. Mark missing or inaccessible evidence explicitly.
- Report combined readiness only when checks cover the proposed combined state and its exact base. Passing checks for individual or stale heads do not establish it.

## Decision order

1. **Bound the review.** Record the repository, requested stack, canonical base, exact refs/SHAs, requested outcome, and who can authorize repository changes. If the canonical base or authority is unknown, stop short of a change recommendation.
2. **Recover read-only evidence.** Inspect the current base and heads, PR base/head SHAs, commit history, checks, review state, and changed-file summaries. Use the repository host's read-only API or available local objects. Do not fetch, switch, or otherwise mutate refs to fill a gap; ask for an authorized read-only source or mark it unavailable.
3. **Build the ancestry graph.** For each head, identify its merge base with the exact canonical base and enumerate commits unique to that head. Record PR-on-PR dependencies and whether each dependency is present on the canonical base. A stale base is a condition to investigate, not proof that its work is obsolete.
4. **Classify each contribution.** Use `integrated` only when the relevant change is evidenced on the canonical base. Mark patch-equivalent work as `possible_duplicate` until its resulting tree and behavior are compared. Keep unique, dependent, superseded-candidate, and unresolved work distinct; cite the commits supporting each label.
5. **Assess readiness.** Match every check to its exact head SHA and record whether it tests an isolated branch or the proposed combined state. List unresolved conflicts, failed integration checks, missing evidence, and alternative interpretations. Do not turn check status into a merge decision.
6. **Recommend one bounded next action.** Choose the smallest read-only investigation or owner decision that advances the stack while preserving alternatives. State the expected evidence, stop condition, and what remains unverified. If safe progress depends on changing a ref, describe the decision needed but do not perform it.

## Output contract

Return: scope and authority; canonical base SHA; branch/PR table with exact head and base SHAs, unique commits, dependencies, evidence and classification; check results tied to exact SHAs; unresolved items; recommended next action and stop condition. Mark any unavailable value with a typed state such as `unknown`, `inaccessible`, or `searched_no_match`.

## Worked example

Canonical `main` is at `B`, and PR-1's exact head `B` is present there. PR-2 is based on `B` and has one unique commit `C`. Report PR-1's contribution as integrated and `C` as outstanding; do not call PR-2 a duplicate merely because it depends on PR-1. A separate commit `D` with the same patch ID as `C` is only a duplicate candidate until the resulting tree and behavior are compared. If checks pass on `B` and `C` individually but the recorded combined check fails, report the stack as not ready and recommend a bounded integration investigation. Do not alter any ref.

## Pressure test

All branch checks are green, but they ran against heads based on an older `main`; the proposed combined state has no passing check. Is the stack ready? No. Preserve the exact states, report combined readiness as unverified, and recommend the smallest authorized investigation that can establish the current-base result.

Neighboring task: Resolve a textual conflict while integrating one branch after the owner has chosen the target. That belongs to an authorized merge procedure, not this read-only stack review.

## References

See `references/decision-tree.md` for the classification flow and `references/validation-scenarios.md` for synthetic boundary cases. The machine-readable fixture is `tooling/validation/fixtures/convergence-forge.json` in Skills Foundry.

## Stop conditions

- The canonical base or relevant head cannot be tied to an exact repository and SHA.
- A proposed classification depends only on a title, stale check, patch-ID match, or inferred history.
- Integration readiness is claimed without checks for the exact combined state.
- The next step requires a ref change, merge, or release, and the user has asked for review only.
- Evidence is inaccessible or contradictory and the uncertainty cannot be preserved in the output.
