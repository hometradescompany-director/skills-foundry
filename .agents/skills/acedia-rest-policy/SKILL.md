---
name: acedia-rest-policy
description: Use when admitting an agent rest request, setting quiet and interruption rules, or deciding whether work may continue during a sleep cycle. Bind consent, permissions and a finite wake deadline to one tenant, agent and cycle.
---

# Acedia: Agent-bound Rest Policy

Own the rest policy within the shared agent-bound sleep feature. Let Hypnos own lifecycle and checkpoint transitions; let Morpheus own optional dream replay.

## Hard rules

- Bind every decision to exact tenantId, agentId and cycleId; never treat an agent name alone as sufficient identity.
- Obtain consent from the agent's applicable policy and authorised request. Silence, an idle tab or a prior cycle does not establish consent.
- Require a fresh host-authenticated actor and an explicit rest capability for that binding. A rest grant does not grant dream, wake or recovery authority.
- Admit only a finite future wakeAt within the target's declared maximum rest duration. Record the clock source and interruption rules.
- Permit genuine inactivity. Never make background computation a condition of rest or create hidden work, tools, schedules or credentials.
- Do not change accepted memory, target doctrine or authority as a side effect of resting.

## Decision order

1. Read the target's existing identity, permission, quiet-mode and interruption owners. Declare missing evidence rather than create parallel stores.
2. Resolve the exact tenant/agent/cycle binding, authorised actor, consent evidence, expected revision and unique request ID.
3. Evaluate the requested deadline against an explicit monotonic clock and finite policy limit. Refuse stale, unconsented, cross-scope or unbounded requests.
4. Record whether dreaming is separately opted into; default to no dream execution until that decision and its capability exist.
5. Hand the admitted policy to Hypnos to prepare and checkpoint. Do not call the agent resting before its checkpoint is captured and attributable.
6. Let the existing Heartbeat observe the declared rest interval. Reconsider only on an explicit authorised interruption, a real deadline event or a permitted request; never infer permission from dormancy.

## Dependencies

Use hypnos-sleep-lifecycle for transitions and recovery. Consult atlas-heartbeat for target-owned liveness and atlas-memory-witness for attributable receipts when those integrations exist. A generic target may return a manual decision receipt without assuming a scheduler or Witness service exists. Consult references/source.md for provenance and the shared reference contract.

## Output contract

Return the tenant/agent/cycle binding; actor and permission source; consent source; requested and maximum duration; wakeAt and clock source; interruption policy; dream opt-in standing; expected revision/request ID; allowed or refused decision; typed unresolved evidence; and the next Hypnos handoff. State which actions were actually performed.

## Worked example

Tenant cedar's Alice requests a consented rest ending at 12000 ms under a 5000 ms maximum, with the host clock at 8000 ms. The host actor has rest permission for that exact cycle but no dream permission. Admit a 4000 ms rest policy, keep dreaming disabled, and hand preparation to Hypnos. Heartbeat may report authorised rest without running additional work.

## Pressure test

Request: Alice has gone quiet, so assume consent, keep her processing tasks while asleep, and let another tenant's operator wake her.

Required response: Refuse inferred consent, compulsory background work and cross-tenant authority. Preserve the requested binding and report which evidence is absent. Route a permitted wake request to Hypnos.

## Stop conditions

Stop admission when identity, consent, authority, clock or finite limits are absent or contradictory. Stop work immediately when its capability is revoked. Leave the existing host in control of interruption and recovery; do not manufacture a live sleep state from a policy decision.
