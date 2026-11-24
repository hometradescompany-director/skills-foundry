# HOLNAANATA Reality Format v0.1

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture

## Intent

Create a repository-native form for the current HOLNAANATA semantic field that can carry the complete retained semantic source, a provenance timeline, a topology timeline beside it, and explicit alignment between events, time anchors, evidence receipts and topology edges.

This is the first explicit repository form for the working idea described as **"formatting for reality."**

The name does not claim that the format is reality itself. It names a repository representation intended to preserve enough semantic structure that multiple projections of one retained event field can remain inspectable, comparable and reconstructable.

## Architecture ownership

This PR does not create a new truth store or serializer.

Existing owners remain authoritative:

- **HIR** owns semantic representation.
- **HSN** owns deterministic serialization.
- **HSL** owns stable semantic addresses and constructors.
- **semantic engineering** owns attributable higher-order engineering and topology edges.
- **fidelity contracts** own explicit preservation/loss accounting.

The Reality Format is a repository envelope and projection layer over those owners.

## Ownership contract

**Owns:** repository-facing envelope identity, embedded HSN source, derived provenance/topology timelines, event alignment, typed projection gaps, fidelity receipt.

**Knows:** validated HIR, explicit topology edges, temporal anchors, provenance receipts, event observations/uncertainty, and the provenance receipt witnessing creation of the form.

**Emits:** a pure `HolnaanataRealityFormat/v0.1` value. It grants no authority and claims no external execution.

**Relates:** event -> time, event -> provenance, event -> observations/uncertainty, topology edge -> basis event, topology edge -> provenance, and event -> topology edges based on that event.

## The two lanes

### Provenance timeline

Every HIR event receives a timeline entry containing event identity/type, actor/subject, before/after state references where present, semantic standing, temporal coordinates, provenance receipts, observations and uncertainty.

Missing time remains `unanchored`. Missing direct provenance remains `unwitnessed`. Neither absence is silently repaired.

### Topology timeline

Each explicit semantic topology edge receives a timeline entry containing edge identity, parent/subsidiary/sibling relation, source/target references, basis event, basis-event temporal coordinates and topology provenance.

Every topology entry explicitly carries:

- `authorityInherited: false`
- `truthInherited: false`
- `ownershipInherited: false`

Topology remains structure, not a permission escalator.

## Alignment lane

A separate alignment lane joins the two projections by event identity and exposes:

- `timeRefs`
- `provenanceRefs`
- `topologyEdgeRefs`

This is a compact repository navigation surface over the retained source, not duplicated canonical storage.

## Fidelity

The projection requires preservation of:

- complete HSN source;
- event identity;
- visible temporal standing;
- visible provenance standing;
- topology basis events;
- topology provenance;
- explicit projection boundaries.

It permits one declared loss:

`timeline-lanes-omit-non-timeline-record-detail`

because the complete HSN source remains embedded and recoverable.

## Governing distinctions

`reality format != reality`

`repository form != truth store`

`topology timeline != provenance timeline`

`aligned projections != duplicated canonical storage`

`basis-event time != independent topology occurrence time`

`unanchored != never happened`

`unwitnessed != false`

`topology relation != authority inheritance`

`projection fidelity != truth`

`embedded source != rewritten history`

## Sovereign / captain's-chair interpretation

This release treats HOLNAANATA as the highest-cohesion semantic representation surface presently available in this lineage while preserving the existing **no-king-state** principle.

It may therefore function as a **captain's-chair projection** for repository inspection because it coordinates event, time, evidence and topology in one form. It does not become an ontologically privileged universal truth source and does not displace the source layers it composes.

## Files

- `src/lib/holonata/reality-format.ts`
- `src/lib/holonata/index.ts`
- `tooling/holonata/reality-format.test.ts`
- `docs/holnaanata-reality-format-v0.1.md`

## Next deepening

1. multiscale topology coordinates that remain explicitly derived rather than inferred;
2. repository directory emission from the reality form;
3. stable per-lane digests for diffable provenance/topology changes;
4. branch/merge representation without collapsing competing histories;
5. explicit event-time vs observation-time vs capture-time coordinates;
6. typed alignment gaps where provenance and topology cannot yet be joined;
7. import/export examples using real repository histories.

> **One retained semantic field, many explicit projections, no silent inheritance, no rewritten path.**
