# Agent-bound Sleep Implementation Plan

> For agentic workers: execute the authorised plan task by task with test-first changes and verification before completion. Native implementation in this session; use a fresh reader for skill forward-validation.

**Goal:** Add Acedia, Hypnos and Morpheus as three skills around one agent-bound sleep reference feature.

**Architecture:** One pure lifecycle model emits immutable decision receipts and quarantined candidates. Existing hosts retain authentication, persistent memory, checkpoint I/O, scheduling and promotion authority.

**Tech stack:** Existing Foundry Markdown/JSON conventions and Node built-ins only.

**Spec:** docs/superpowers/specs/2026-11-25-agent-bound-sleep-design.md

## Global constraints

Exact tenantId/agentId/cycleId binding. Explicit scoped capabilities and consent. Finite time/step/candidate limits. Same-checkpoint restoration. No automatic memory promotion, external effects, new database, activation or release. Preserve canonical memory-suite bytes.

## Review focus

- A command with the right agent name in the wrong tenant must be refused.
- Missing permissions and revocations between transitions must take effect immediately.
- A copied checkpoint from another cycle must never restore the current agent.
- An instruction inside a replay candidate must remain inert candidate content.
- Recovery without a checkpoint must report an aborted pre-checkpoint cycle, not a successful restore.

## Tasks

- [x] Add behavioural tests for createSleepCycle(binding, policy, at) and transitionSleep(state, command, authority, at); observe the missing-feature failures.
- [x] Implement src/lib/agent-sleep/index.mjs against those tests; add the shared API/adapter document and run the lifecycle tests.
- [x] Author acedia-rest-policy, hypnos-sleep-lifecycle and morpheus-dream-consolidator with required sections, provenance, catalog records and boundary fixtures.
- [x] Test structure, per-skill generic export and source preservation; integrate the new checks into the aggregate runner and add a dependency-free focused CI job.
- [x] Forward-test the skills with a fresh reader, resolve findings, rerun affected checks and record exact evidence and inherited baseline failures.
- [x] Prepare the verified patch for a feature branch based on the inspected canonical SHA. Record the actual PR and hosted check status in its description after publication; leave merge and target activation to their existing workflows.
