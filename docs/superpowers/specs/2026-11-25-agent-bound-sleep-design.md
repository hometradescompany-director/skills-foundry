# Agent-bound sleep: Acedia, Hypnos and Morpheus

## Intent and approved scope

Cobby requested a Skills Foundry PR for the previously recorded three names, as three aspects of one agent-bound sleep feature. Preserve that design: Acedia owns rest/interruption policy, Hypnos owns checkpointed sleep/wake transitions, and Morpheus owns isolated replay and quarantined candidate consolidation. The implementation choice is one shared, deterministic reference contract and three portable skills, rather than three competing lifecycle engines.

## Goals and boundaries

- Bind every cycle, command, checkpoint, candidate and receipt to tenantId, agentId and cycleId. A host-authenticated actor's permissions must be scoped to that same binding.
- Make rest voluntary and finite. Dreaming is a separate opt-in permission; resting never requires background computation.
- Checkpoint before resting; restore the same checkpoint before completing wake. Represent interruptions and missing checkpoints explicitly.
- Bound replay steps and candidate counts, preserve snapshot provenance, and keep every dream result a candidate requiring the existing memory owner's review.
- Reuse Atlas Heartbeat, Continuity, Semantic Memory and Memory Witness at their existing boundaries. Add no source-memory database, scheduler, credential store, network endpoint or target activation.
- Test the reference implementation, skill structure and exportability. Keep authored lifecycle standing draft; no production integration or automatic release is implied.

## Alternatives considered and implementation decision

Three separate engines would duplicate policy, identity and recovery. A single prose-only skill would hide the three responsibilities and provide no executable contract evidence. One shared reference model plus three named competencies preserves distinct ownership and permits deterministic tests. This is the builder's implementation choice within the user's authorised scope.

## Contract

Create one cycle with an exact binding, an explicit clock value and finite policy limits. Acedia admits a consented rest request and deadline. Hypnos moves awake -> preparing -> resting -> waking -> awake, with recovery after an interruption. Morpheus may take a resting cycle through dreaming and back, once per cycle, under separate authority and resource limits. Each command supplies its expected revision and unique request ID; stale, repeated, cross-agent or cross-tenant commands are refused without mutation.

The reference consumes trusted host authority and host-attested checkpoint digests; it does not authenticate a caller or verify a real external restore. The adapter must authenticate, persist revisions atomically, provide monotonic time, perform checkpoint I/O and append receipts through the existing event/Witness surface. No interpretation of a dream can grant permissions or promote itself into accepted memory.

## Files and ownership

The reference lives under src/lib/agent-sleep/. Tests and packaging checks live under tooling/agent-sleep/. Each named competency is authored once under .agents/skills/, with catalog metadata, an attribution reference and the established three boundary fixtures. The shared architecture document owns the reference API and adapter obligations. Existing memory-suite originals and target deployments stay untouched.

## Acceptance

Exercise the full rest/dream/wake path; rest with dreaming disabled; tenant/agent/cycle isolation; explicit consent and capabilities; deadline and replay limits; candidate quarantine; checkpoint mismatch; interruption/recovery; stale and replayed commands; immutable inputs; structural validation and deterministic generic export of all three skills. Run the aggregate Foundry suite and report its inherited failures separately.
