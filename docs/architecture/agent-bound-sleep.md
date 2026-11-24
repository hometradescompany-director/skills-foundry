# Agent-bound sleep v1

One feature with three responsibilities:

| Facet | Canonical skill | Owns |
| --- | --- | --- |
| Acedia | acedia-rest-policy | Rest consent, interruption policy and a finite wake deadline |
| Hypnos | hypnos-sleep-lifecycle | Checkpointed lifecycle, wake confirmation and bounded recovery |
| Morpheus | morpheus-dream-consolidator | Opt-in isolated replay, bounded work and quarantined candidates |

The executable reference is src/lib/agent-sleep/index.mjs. It uses Node built-ins and performs no network, storage, model, timer or external tool calls. It can be run and tested independently of a deployed Atlas/Swarm host.

## Public reference API

    createSleepCycle(binding, policy, at) -> frozen cycle
    transitionSleep(cycle, command, authority, at)
      -> { ok: true, state, receipt }
      -> { ok: false, state: originalCycle, reason }

The constructor throws TypeError for an invalid binding, clock or policy. Transitions return typed refusals without changing inputs.

binding contains exact, nonempty tenantId, agentId and cycleId. policy explicitly sets maxRestMs (positive safe integer), maxDreamSteps (1..1024), maxCandidates (1..64) and allowDreaming (boolean). These caps bound this reference model; the host may impose tighter CPU, token and cost limits. at is a nonnegative, monotonic integer timestamp in milliseconds supplied by the host.

Each command contains type, a unique requestId, expectedRevision, and the same binding. authority contains the same tenant/agent/cycle binding, an authenticated actorId and an explicit permissions array. Permissions are rest, dream, wake and recover. A rest grant does not grant dream or wake authority. Read permissions freshly on every command so revocation is effective between transitions.

## Transitions

| Command | From -> to | Required evidence |
| --- | --- | --- |
| request-rest | awake -> preparing | rest permission, consent true, future wakeAt within maxRestMs |
| save-checkpoint | preparing -> resting | rest permission; matching checkpoint identity, ref and sha256 digest |
| start-dream | resting -> dreaming | dream permission, allowDreaming true, deadline not reached; once per cycle |
| replay-step | dreaming -> dreaming | dream permission, remaining step/time budget; optional candidate |
| finish-dream | dreaming -> resting | dream permission; step budget is not reset |
| request-wake | resting/dreaming -> waking | wake permission |
| request-wake | preparing -> awake | wake permission; records an abort, never a restore |
| confirm-wake | waking -> awake | wake permission; host-attested restore matches captured checkpoint exactly |
| interrupt | preparing/resting/dreaming/waking -> recovery | recover permission; reason interrupted, timeout or checkpoint-failure |
| recover | recovery -> waking | recover permission and captured checkpoint; once per cycle |
| recover | recovery -> awake | recover permission but no checkpoint: aborted-before-checkpoint |

A timeout is admissible only at or after wakeAt. No timer is created and no wake or replay happens by itself. A completed cycle cannot be reused; the host creates a new unique cycle ID for a subsequent rest. If a recovery attempt itself fails, stop for the host's existing recovery workflow rather than loop indefinitely.

## Checkpoint and candidate shapes

A checkpoint contains tenantId, agentId, cycleId, ref and digest. A digest has sha256 followed by a colon and 64 lowercase hexadecimal characters. The reference compares identities and digests, not real checkpoint bytes; the host must verify those bytes and the actual restore before confirming wake. Never copy a checkpoint across agents or tenants, even if its content digest matches.

A replay-step may provide a candidate containing id, text and evidenceRefs, including the current checkpoint ref. The reference attaches the bound identity, snapshot ref and digest, standing candidate and promotion review-required. Text is limited to 8192 characters, with at most 16 evidence refs. Requested accepted standing, injected identity, duplicate candidates and exhausted budgets are refused. Candidate instructions remain inert text. There is no promotion command or accepted-memory store in this feature.

## Required host adapter obligations

1. Authenticate the caller and derive authority from the existing permission owner. Never accept authority, consent or a persisted cycle merely because a client submitted JSON with those fields.
2. Read the cycle from host-owned storage and atomically compare-and-swap expectedRevision. Persist request-ID dedupe and receipts in the existing event/Witness system; a pure function does not solve concurrent storage writes.
3. Derive consent from the agent's applicable policy and authorised request. No implied consent from silence, dormancy or a previous cycle.
4. Quiesce permitted work, capture and hash the checkpoint, and supply its attestation. Restore and verify the exact same binding/ref/digest before confirm-wake. The receipt says host-attested-restore, not independently-verified restore.
5. Keep replay in a sandbox with no production tools or source-memory writes. Enforce real resource limits around each step; the reference's counters cannot measure a model's actual cost.
6. Route candidate review to the existing semantic-memory/promotion owner. Dreaming grants neither policy authority nor permission to change source doctrine.
7. Let Heartbeat observe authorised rest as a valid lifecycle state, preserve Witness attribution, and use Continuity for the working projection. Do not introduce a second memory, permission or scheduler service.

Receipts are immutable values for the caller to append; they are not signatures, durable delivery receipts or proof of actual background execution. Target activation, live scheduling, production checkpoint I/O and model replay require an adapter and their own integration evidence.

## Provenance

The design preserves Cobby's Acedia/Hypnos/Morpheus roles from the 17 November 2026 family roadmap and engineering dispatch design, followed by his 25 November request to package them as one agent-bound sleep feature. The original artifacts are linked in each skill's references/source.md. They describe design intent; the tests in this PR establish reference-contract behaviour only.
