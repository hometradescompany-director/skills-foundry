# Holoñata firmament lifecycle — v0.1 research supplement

Status: proposed, documentation only; companion to semantic bootstrapper experiment (PR #75). This is a falsifiable boundary policy, not a new semantic core, runtime, registry, authority source or proof of truth.

## Placement

Every holon may expose a local firmament: the boundary at which proposed capability-state transitions are evaluated. The core retains its identity and semantic records. The boundary does not own them. The existing HIR, HSN and HSL meanings remain unchanged; Atlas remains canonical for authority and event history. The Piñata generative mechanics (abstract, bound, receive, incubate, differentiate, transform, project, recur) remain composable and distinct from this promotion policy.

```mermaid
flowchart TD
  F[Firm up] --> G{Integrity gate}
  G -->|pass| C[Commoditise]
  G -->|hold| F
  C --> H{Reuse gate}
  H -->|pass| P[Play]
  H -->|hold| C
  P --> D[Discover]
  D --> J{Admission gate}
  J -->|new generation| F
  J -->|hold| P
```

The diagram belongs at each holon's boundary, not inside the semantic identity. Local sequence, global concurrency: unrelated capabilities can occupy different stages simultaneously.

## Proposed transition contract

Scope each lifecycle to (holon reference, capability reference, generation). References are resolved through existing contracts; this proposal introduces no new glyph or address format. A discovery creates a candidate generation, not a mutation of the established generation.

| Transition | Guardian requirements |
| --- | --- |
| Firm up → Commoditise | Explicit contract, reproducible verification, known limitations, evidence references, version identity and applicable authority decision |
| Commoditise → Play | Consumable interface, interoperability evidence, permitted sandbox, bounded resources and explicit use scope |
| Play → Discover | Observable result, provenance, assumptions, uncertainty and counterexamples; no implicit promotion |
| Discover → Firm up | Explicit candidate admission, lineage to prior generation, falsification criteria and applicable authority decision |

Commoditise means make a capability reliably reusable; monetisation is optional. Play means permitted experimentation, not unrestricted execution. Discover is an output/admission event, not a shortcut to maturity.

Missing or malformed evidence returns a typed hold; contradictory or stale evidence blocks promotion pending review. Revocation or invalidation may suspend an active generation independently of the forward lifecycle. Reinstatement requires revalidation, not stage skipping.

## Recursive invariants

- A child cannot inherit readiness or privilege merely because its parent is mature; likewise children cannot automatically promote a parent.
- A composite, split or fused capability needs its own scoped evidence and applicable authority. Constituent evidence may be referenced but does not automatically transfer validity.
- Stage transitions are proposed decisions, not permission grants. External authority checks must remain authoritative; scope, identity and policy version bind every decision.
- Spine/Atlas records the transition history through existing receipt/event interfaces where available. No parallel canonical ledger is introduced.
- Concurrent transitions for the same scoped generation must reject stale predecessor versions. Replay of an identical decision is idempotent; conflicting replay is rejected.
- A projection can report observed stage but must not manufacture authority or evidence. Explicit absence remains explicit.

## Receipt proposal (not an implemented schema)

A transition recommendation carries the scoped references, generation, prior stage and version, proposed stage, policy version, evidence references, authority decision reference, outcome (pass/hold/deny), reasons, and lineage where relevant. Bind the recommendation to the exact evidence snapshot using existing canonical serialization and integrity contracts. An evaluator does not attest to factual truth merely by producing a receipt.

## Relation to semantic bootstrapper

Candidate-prime evaluation and the rule-budget sweep in PR #75 remain experiments. Repeated semantic compression may supply evidence for firming up an experimental capability; frequency, compression ratio or rule-budget performance alone cannot promote it. A candidate can remain in incubation indefinitely. Independent reproduction, negative controls and counterexamples must remain distinguishable from positive results.

Example: a compression rule is firmed up with fixtures and deterministic replay; its versioned contract becomes reusable after review; permitted consumers then experiment against it. A newly observed counterexample produces a new candidate generation while the prior one is suspended if its guarantees no longer hold.

## First executable slice (future)

Use a pure bounded evaluator and synthetic fixtures adjacent to the existing experiment only after inspecting current types and resolving the authoritative integration seam. No I/O, deployment, permission changes or production state mutation in that slice.

Acceptance cases:
- Valid ordered progression with exact evidence and authority references.
- Reject a skipped stage and a missing or expired authority decision.
- Hold absent evidence, reject conflicting evidence, and retain uncertainty.
- Distinguish repeatable compression from independently verified readiness.
- Parent ready / child unready, sibling concurrency, composition without inherited promotion.
- Discovery creates a distinct generation; invalidation does not erase history.
- Reject stale predecessor and conflicting replay; identical replay is idempotent.
- Preserve existing semantic addresses, bootstrapper outputs and rule-budget behavior.

Open questions: existing receipt schema compatibility, evidence trust policy, generation identity binding, and which Atlas authority interface can verify admission without expanding privileges. Resolve these before implementation.

**Design lens:** Firm up → Commoditise → Play. Discoveries seed the subsequent cycle. The firmament governs transition; the core preserves identity.
