# Atlas: Coherence-Gated Multi-Path Decision Matrix

**Status:** Design proposal; not production implementation.  
**Scope:** Atlas, Alice, Diamond, Swarm, federation, MTP orchestration and agent/tool dispatch.

## Principle

A failed route is not necessarily a failed objective. A single API returning an error does not prove that every legitimate route has failed. MTP orchestration may evaluate any number of eligible tools, APIs, agents or environments, subject to identical authority and policy constraints.

**Connection is not authority. Route substitution is not permission escalation.**

## Decision outcomes

1. **SELECT:** A single admissible candidate clearly leads the others by more than the configured coherence separation threshold.
2. **PARALLEL:** Multiple admissible candidates have near-equivalent coherence, verified mutual compatibility, sufficient budgets and no conflicting side effects. A bounded subset may proceed concurrently.
3. **INCUBATE:** Evidence is insufficient, scores are too close but candidates conflict, or route availability is unresolved. Collect evidence and reassess.
4. **REFUSE:** The objective violates policy, authority, ownership or safety constraints. Never bypass refusal through another provider.

No ranking, score or model judgment overrides mandatory authorization or provenance checks.

## Candidate model

Each candidate includes: stable ID, objective ID, strategy, expected outcome, normalized coherence score [0,1], confidence and evidence references, hard-constraint admissibility, compatibility set, side-effect classification, reversibility, cost and compute estimates, and available execution routes.

A route includes: provider/tool/API identifier, capability declaration, authorization scope, health and readiness, expected cost/latency, idempotency key policy, error taxonomy, and evidence/receipt contract. Multiple routes may implement one candidate strategy; multiple candidate strategies may be explored concurrently.

## Coherence drift

Persist timestamped, attributable assessments. For candidate i:

- `drift_i(t) = coherence_i(t) - coherence_i(t-1)` (signed score movement).
- `absolute_drift_i(t) = abs(drift_i(t))`.
- `pair_gap_ij(t) = abs(coherence_i(t) - coherence_j(t))`.
- `gap_drift_ij(t) = pair_gap_ij(t) - pair_gap_ij(t-1)`.
- `rank_flip_ij` flags changes in relative ordering.

Do not equate score drift with real-world change: record model version, rubric version, evidence changes, freshness and uncertainty. Scores computed under different rubrics are not directly comparable without calibration. Consider hysteresis and minimum observation windows to avoid oscillating between SELECT and PARALLEL. A material evidence change triggers reassessment; it does not silently authorize action.

## Evaluation sequence

1. Identify the objective and its authorised scope; register an immutable objective ID.
2. Discover all eligible candidates and routes; do not cap discovery at two providers.
3. Enforce policy, consent, ownership, data handling and tool-specific scopes before scoring.
4. Evaluate evidence-backed coherence, uncertainty, cost, reversibility and dependencies.
5. Compare the best eligible candidates and historical drift using versioned thresholds.
6. Choose SELECT, PARALLEL, INCUBATE or REFUSE. Close scores alone never prove concurrency safety.
7. For execution, separately require explicit execution authority, budget and idempotency/side-effect controls.
8. Record attempt receipts, errors, evidence, decision revisions and final outcomes.
9. Reassess after new evidence or route failures, with bounded retries and circuit breakers.

## Multi-path fallback semantics

- Transient failure (timeout, 429, temporary 5xx): bounded retry/backoff, or another equally authorised compatible route.
- Capability mismatch or unavailable provider: search other eligible routes and preserve the failed-route receipt.
- Validation/schema failure: correct the request only with validated mappings; never silently alter objective meaning.
- Authentication/authorization denial: stop that route. Do not switch credentials, identities or providers to evade the denial. Alternative execution requires independently valid authority for the same objective.
- Policy refusal, prohibited action or absent consent: REFUSE the objective, not merely the route.
- Non-idempotent or externally visible actions: require duplicate-prevention, approval as applicable, and reconciliation before fallback. Never send the same payment, message, deletion or mutation twice merely because an acknowledgment was lost.

## Parallelism and arbitration

Parallel exploration can run read-only checks, simulations, isolated branches and independent evidence gathering. Concurrent mutations require explicit compatibility, ownership of disjoint resources or a transaction/coordination strategy. If branches disagree, preserve each result and evidence; arbitrate under a declared rubric. Do not majority-vote away hard constraints. Apply concurrency caps, cancellation rules, timeouts and spend ceilings.

## Proposed TypeScript contract

```ts
type Outcome = 'select' | 'parallel' | 'incubate' | 'refuse';
type RouteError = 'transient' | 'unavailable' | 'schema' | 'auth' | 'policy' | 'unknown';
type Assessment = {
  candidateId: string;
  coherence: number;
  assessedAt: string;
  rubricVersion: string;
  evidenceIds: string[];
  admissible: boolean;
  compatibleWith: string[];
};
type DecisionReceipt = {
  objectiveId: string;
  outcome: Outcome;
  selectedCandidateIds: string[];
  attemptedRouteIds: string[];
  rationale: string;
  evidenceIds: string[];
  policyVersion: string;
  rubricVersion: string;
  requiresExecutionAuthorization: true;
};
```

An initial pure evaluator should never call tools, spend credits or grant permissions. Dispatch belongs in a separate explicitly authorised executor.

## Acceptance tests

- One clear admissible leader => SELECT.
- Two or more near-equivalent mutually compatible options => bounded PARALLEL.
- Close incompatible candidates => INCUBATE, not unsafe concurrent execution.
- No adequate evidence => INCUBATE; policy/authority failure => REFUSE.
- Score drift, widening/narrowing gaps, rank flips and rubric changes are tracked without misleading comparisons.
- First API returns 503; a second equally authorised route succeeds; receipts retain both attempts.
- First API returns 403; fallback does not bypass the denied authority.
- Non-idempotent action times out after possible commit; reconciliation prevents duplicate execution.
- All routes fail; final state reports exhausted routes, not a fabricated success.
- N > 2 routes are evaluated with deterministic tie-breaking and bounded concurrency.
- No remote claim acquires canonical local state ownership.

## Integration proposal

Start with an isolated, pure TypeScript module and unit tests in Atlas. Integrate with the existing event/evidence chain and federation receipts only after interface reconciliation. Extend Diamond orchestration and Swarm handoff through reviewable adapters; do not silently change live send semantics. Prefer separate PRs for evaluator, drift history, route registry and authorised executor. Preserve existing repository conventions, security boundaries and deployment holds.

## Doctrine

**Choose decisively when the evidence separates the options. Explore concurrently when multiple options remain coherent and compatible. Incubate when uncertainty is material. Refuse when authority or policy is absent.**

**A failed route is a receipt, not a verdict.**
