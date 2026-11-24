# Convergence Forge decision tree

Apply the questions in order. A later answer never repairs a missing earlier identity.

```text
Can the canonical repository, base, and each relevant head be named by exact SHA?
├─ No → report unknown/inaccessible evidence; stop before classifying or recommending mutation.
└─ Yes
   Is the purported base the current canonical target?
   ├─ No / unknown → record the observed base and seek a read-only current-base reference.
   │                  Do not call the branch obsolete or ready.
   └─ Yes
      Is the exact contribution evidenced on that base?
      ├─ Yes → classify integrated; retain the commit/PR provenance.
      └─ No
         Does it depend on another unintegrated branch?
         ├─ Yes → retain as dependent; inspect the full stack and each unique commit.
         └─ No → inspect its unique commits and changed behavior.
            Does another contribution have an equivalent patch or result?
            ├─ Possible only → classify possible_duplicate; compare tree, intent, and tests.
            ├─ No → classify unique.
            └─ Proven equivalent on the exact base → report the evidence and request
               the owner's disposition; do not close or delete either branch.
      Do checks cover the proposed combined state at the exact base?
      ├─ No → combined readiness is unverified.
      ├─ Failed → not ready; retain the failure and recommend a bounded investigation.
      └─ Passed → report that exact evidence; do not infer merge authority.
      Recommend the smallest read-only next step; stop before branch mutation.
```

## Read-only evidence checklist

- Repository identity and canonical base SHA.
- PR base/head SHAs and their review/check status at the time observed.
- Merge bases and commits unique to each branch.
- Commit/tree comparison for duplicate candidates; a patch ID is a lead, not a semantic verdict.
- Checks tied to the exact head and to the combined state, separately.
- Missing, stale, contradictory, or inaccessible evidence and its effect on the conclusion.
