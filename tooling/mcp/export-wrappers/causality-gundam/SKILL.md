---
name: causality-gundam
description: Export wrapper that routes continuity, memory, provenance, liveness and semantic-compression work to the eight bounded Causality Gundam methodologies packaged beneath it. Use when a task needs recovered history, a bounded current-state projection, witnessed memory transitions, handoff liveness or loss-bounded compression.
---

# Causality Gundam (export wrapper)

This file is a packaging wrapper for skill import. It adds no doctrine, owns no memory, and claims no runtime capability. The eight methodologies below are the canonical content; they are included byte-for-byte from `plugins/causality-gundam` v0.2.0. If this wrapper and a packaged skill ever disagree, the packaged skill wins.

All methodologies are executed by the client agent. Nothing here implies a server-side memory store, background process or new authority.

## Routing

Read the packaged skill that owns the task, then follow it exactly.

| Need | Open |
| --- | --- |
| Coordinate the whole memory cycle or build a current-state projection | `skills/atlas-continuity/SKILL.md` |
| Smallest task-ready active context | `skills/atlas-working-memory/SKILL.md` |
| Immutable, time-aware experience records and event recovery | `skills/atlas-episodic-memory/SKILL.md` |
| Promote evidence into qualified reusable meaning | `skills/atlas-semantic-memory/SKILL.md` |
| Turn qualified knowledge into versioned procedures | `skills/atlas-procedural-memory/SKILL.md` |
| Receipts for promotion, retrieval, compaction, supersession, omission | `skills/atlas-memory-witness/SKILL.md` |
| Liveness, handoffs and stalled-chain detection | `skills/atlas-heartbeat/SKILL.md` |
| Loss-bounded compression into recoverable relational coordinates | `skills/semantic-gravity/SKILL.md` |

Package overview from the canonical plugin: `plugin/README.md`.

## Order of use

1. Start with `skills/atlas-continuity/SKILL.md` unless the task clearly belongs to exactly one member.
2. Hand off to the owning member; do not perform one member's job under another's name.
3. Record transitions as `skills/atlas-memory-witness/SKILL.md` directs.

## Stop conditions

Stop and report when a request would treat this wrapper as a source of doctrine, merge the members into one undifferentiated memory, or claim that a server stores or remembers anything on the user's behalf.
