# Agent-bound sleep harvest and verification receipt

Date: 2026-11-25, Australia/Brisbane. Source repository base: c2f720a8882646b3dd33ff3af76e4c924a5e4405; source tree: 74e4689c5ec93137f9ea2ac353be2ff15bc74614.

## Delivered shape

One agent-bound-sleep/v1 feature with three portable authored skills:

- Acedia / acedia-rest-policy: consented rest policy, finite deadlines and interruption boundaries.
- Hypnos / hypnos-sleep-lifecycle: matching-checkpoint lifecycle, wake verification and bounded recovery.
- Morpheus / morpheus-dream-consolidator: opt-in isolated replay and review-required candidate consolidation.

The shared reference is src/lib/agent-sleep/index.mjs; the contract and required host adapter obligations are in docs/architecture/agent-bound-sleep.md. Each skill has frontmatter, human UI metadata, retained provenance, a catalog sidecar and the established invocation/neighbor/invariant fixtures. All three remain draft, with release fields pending_export. No existing memory-suite original was rewritten and no skill was activated or released.

## Provenance retained

Cobby's 17 November family roadmap and engineering dispatch design record Acedia, Hypnos and Morpheus with these distinct responsibilities. His 25 November request authorises packaging them as three aspects of one agent-bound feature. Each skill's references/source.md links the exact saved documents. Copilot's Dreaming announcement is contextual inspiration, not an asserted origin or implementation receipt.

## Executed evidence

Runtime: Node v24.22.3. The source snapshot's 783 materialised text files were individually verified against Git blob SHA-1 values before editing. Dependency lock/cache/binary assets were not needed for these dependency-free checks.

| Check | Observed result |
| --- | --- |
| Initial reference test run before implementation | 26 assertions failed on the missing reference feature |
| Initial packaging run before authoring | 6 assertions failed on absent skill packages |
| Malformed command regression before correction | Failed: array command type was incorrectly accepted |
| node --test tooling/agent-sleep/*.test.mjs | 37 passed, 0 failed |
| node --check src/lib/agent-sleep/index.mjs | Passed |
| Generic and Atlas export of each new skill, twice per profile | Passed; equal hashes and canonical source unchanged |
| Structural validation of the three new skills | No findings |
| Aggregate runner before changes, under Node | 15/16 checks passed; existing structural failure |
| Aggregate runner after changes, under Node | 16/17 checks passed, including the new lifecycle/package check; same existing structural failure |

The aggregate check runs the repository's existing Node-compatible tooling directly; this is not a claim that a Bun install, frontend production build, full Holonata suite or hosted Actions runner passed. No UI, dependency manifest, target profile, deployed endpoint or production adapter is changed.

## Review and boundary checks

A fresh-context reader applied all three skills to an admitted rest, cross-tenant/stale restore, and injected dream instruction. The decisions preserved the facet boundaries and named missing actor/revision/checkpoint evidence instead of inventing it. A separate code review found command-type coercion before switch dispatch; the string guard and malformed-type regression now cover arrays, JSON-like objects, null-prototype values, null and numbers.

Tests also cover exact tenant/agent/cycle binding for commands and authority; independent rest/dream/wake/recovery capabilities; explicit rest consent; time/step/candidate bounds; genuine non-computing rest; checkpoint scope and digest mismatch; replay dedupe and revision conflicts; no automatic candidate promotion; immutable and deserialised inputs; cancelled preparation; revocation during wake; and a failed recovery that cannot retry forever.

## Inherited aggregate failure

The unchanged structure check reports 34 missing-section/fixture findings across atlas-continuity, atlas-episodic-memory, atlas-heartbeat, atlas-memory-witness, atlas-procedural-memory, atlas-semantic-memory, atlas-working-memory, semantic-gravity, breathalyzer and plan-fidelity-gate. These existed on the inspected base. They are preserved, not waived or counted as passing.

## Integration boundary

The reference consumes trusted host authority, consent decisions, monotonic time and checkpoint attestations. A host adapter must authenticate, persist revisions atomically, perform and verify actual checkpoint I/O, enforce sandbox/model resource limits and append receipts using existing owners. The reference itself performs no background job, real model replay, memory promotion or production activation. The original Foundry and Lovable replacement histories still require their existing source-reconciliation workflow; this PR does not merge that separate import.
