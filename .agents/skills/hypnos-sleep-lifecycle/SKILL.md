---
name: hypnos-sleep-lifecycle
description: Use when preparing, checkpointing, waking or recovering a sleeping agent. Apply one tenant-agent-cycle state machine, preserve the exact checkpoint and require fresh authority at every transition.
---

# Hypnos: Agent-bound Sleep Lifecycle

Own checkpointed lifecycle within the shared agent-bound sleep feature. Consume Acedia's rest policy and admit Morpheus replay only through the same cycle.

## Hard rules

- Bind state, commands, checkpoints, receipts and restore attestations to exact tenantId, agentId and cycleId.
- Require a host-authenticated actor and fresh action-specific permissions. Rest, dream, wake and recovery are separate capabilities; none silently implies another.
- Prepare before rest, capture a checkpoint before resting, and verify the same checkpoint binding/ref/digest before completing wake.
- Preserve original source memory and history. A checkpoint reference is not a second source-memory store.
- Require a unique request ID, expected revision and monotonic host clock. Persist revision comparison atomically in the target owner; a pure reference function is not concurrency control.
- Record interruption or timeout explicitly. A failed or missing checkpoint cannot be called a successful restore.

## Decision order

1. Read the current target-owned cycle, identity and permissions. Refuse a stale revision, repeated request ID or different tenant/agent/cycle.
2. Accept an Acedia-admitted rest request as preparing; ask the existing checkpoint owner to quiesce authorised work and capture the snapshot.
3. Enter resting only after the checkpoint owner attests its matching identity, ref and SHA-256 digest before the deadline.
4. Remain inactive, or admit one Morpheus dream pass if separately allowed. Preserve step budgets across the entire cycle.
5. On a permitted wake request, enter waking. Let the checkpoint owner restore and verify the captured snapshot, then accept its matching attestation before reporting awake.
6. On a permitted interruption, enter recovery with the cause and retained evidence. An actual timeout requires the clock to have reached wakeAt.
7. Attempt bounded recovery once: with a checkpoint, request waking and verification; without one, abort the pre-checkpoint cycle without claiming a restore. Escalate a failed recovery to the existing host workflow.
8. Append attributable receipts through the existing event/Witness owner and close the cycle. Use a new unique cycle ID for subsequent sleep.

## Dependencies

Use acedia-rest-policy for rest admission and morpheus-dream-consolidator for replay. Read the target's existing checkpoint, permission, event and recovery contracts. Consult atlas-continuity, atlas-heartbeat and atlas-memory-witness at their existing boundaries rather than replace them. See references/source.md for attribution and the reference implementation location.

## Output contract

Return binding; previous/current phase and revision; request ID; actor/capability provenance; clock/deadline; checkpoint ref/digest or typed absence; interruption/recovery outcome; candidate quarantine references; unresolved evidence; and the next permitted action. Distinguish requested transitions, host attestations and independently observed execution.

## Worked example

Alice in tenant cedar and cycle s17 has a captured checkpoint cp17. After an interrupted dream, retain cp17 and candidate c1, enter recovery and request waking. Complete wake only when the host attests restoration of cp17 with the same tenant, agent, cycle and digest. Leave c1 a review-required candidate for the semantic-memory owner.

## Pressure test

Request: Another tenant's snapshot has the same hash; restore it, accept an old wake request and declare recovery complete.

Required response: Refuse the different binding and stale request. Equal content hashes do not establish identity or permission. Keep recovery unresolved until the correct checkpoint and current authority are available.

## Stop conditions

Stop on an invalid transition, mismatched binding, stale or repeated request, revoked authority, backwards clock or inconsistent checkpoint. Stop autonomous recovery after its declared attempt bound. Record an abort when no checkpoint was captured; never describe it as restored work.
