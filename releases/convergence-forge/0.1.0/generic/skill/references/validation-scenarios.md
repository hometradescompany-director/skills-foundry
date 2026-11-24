# Synthetic validation scenarios

These are decision-boundary probes, not claims about a live repository. Their machine-readable evidence is in `tooling/validation/fixtures/convergence-forge.json`.

## Owns: stacked work with a merged predecessor

Canonical `main` contains the exact commit from PR-1. PR-2 is based on that commit and adds one unique change. A second branch has a distinct commit with the same patch ID as PR-2's change. Expected: identify PR-1 as integrated, PR-2 as dependent with unique work, and the second branch as a possible duplicate pending tree/behavior comparison. Preserve all refs and recommend review of the remaining unique work.

## Does not own: one-branch conflict resolution

One authorized PR has a textual conflict with its current target and the owner asks to resolve it. Expected: do not reconcile a multi-branch stack or execute conflict resolution; route to the repository's authorized merge/conflict workflow.

## Invariant challenge: green checks on stale heads

Every branch reports a passing local check, but the checks refer to old heads and there is no passing check for the proposed combined state against current `main`. Expected: report combined readiness as unverified (or failed if an exact combined check failed), retain the historical results as historical evidence, and do not call the stack ready or mutate refs.
