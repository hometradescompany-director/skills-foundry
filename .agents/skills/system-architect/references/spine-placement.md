# Spine placement

Absorbed capability: the routing procedure once proposed as a separate
`spine-layer-router` skill. It is not separate, because placement and the
architecture gate share one trigger.

## The Atlas spine

Atlas's permanent layers: **Identity · Events · Relationships · Evidence ·
Stewardship**.

Registries are specialised organs. The event stream is the nervous system.
Interfaces are temporary windows into an always-living system.

| Layer | Owns | Signals it is the right layer |
| --- | --- | --- |
| Identity | Who or what a thing is; its persistent handle | New entity type, resolution, deduplication, aliasing, pseudonymous references |
| Events | What happened, when, attributed to whom | Verbs in the request; state transitions; anything with a timestamp and an actor |
| Relationships | How two existing things connect | Joins, membership, hierarchy, assignment, containment |
| Evidence | What substantiates a claim | Documents, hashes, captures, attestations, verification, audit trails |
| Stewardship | Care, permission, continuity, succession | Roles, ownership transfer, obligations, lifecycle, handover, knowledge transmission |

## The HTC Hub spine

**Operations (write) · Intelligence (read) · Communication · Strategy · Steward.**

The same rules apply: branches extend the spine, never duplicate a pillar's
responsibility. Note that Operations/Intelligence encode a write/read split, so a
feature that both records and interprets is two branches, not one.

## Routing procedure

1. Reduce the request to one sentence with an explicit verb.
2. Ask the five questions in `SKILL.md` step 3, in order. Take the first yes.
3. If two layers both answer yes, the concept is two concepts — split it and route
   each half.
4. If none answer yes, stop and report. Do not invent a sixth layer.

## Worked placements

| Request | Layer | Why |
| --- | --- | --- |
| "Track which apprentice worked on which job" | Relationships | Both entities exist; the work is the connection |
| "Record that an inspection was signed off" | Events | A verb with an actor and a time |
| "Store the signed-off inspection PDF and prove it wasn't altered" | Evidence | Substantiates a claim |
| "Let a supervisor hand their properties to another supervisor" | Stewardship | Continuity of care |
| "Merge two duplicate customer records" | Identity | Resolution of who something is |
| "Show a property's full maintenance timeline" | none — projection | Derived read over Events; owns nothing |
| "Notify the client when a job completes" | none in Atlas — product layer | Orchestration emits the event; the product reacts |

## Failure patterns

- **Sixth-layer creep.** "Notifications" or "reporting" proposed as a peer of the
  spine. Both are consumers of Events, not layers.
- **Layer duplication.** A module that stores its own copy of who-owns-what beside
  Stewardship.
- **Projection mistaken for ownership.** A derived view given a table, which then
  drifts from the events it was derived from.
- **Verb hiding.** A request phrased entirely in nouns ("a maintenance register")
  that is really an event stream. Force the verb out before routing.
