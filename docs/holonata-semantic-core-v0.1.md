# Holoñata Semantic Core v0.1

Status: experimental implementation. This is a semantic representation library, not a replacement truth store for Atlas.

## Layers

- **HIR** — canonical semantic intermediate representation. It carries identity, state, event, relation, time, authority, observation, provenance, uncertainty, and projection records.
- **HSN** — deterministic tagged serialization of HIR. HSN v0.1 favors inspectability and exact round-trip over maximum compression. Later compression dictionaries must preserve HIR semantics.
- **HSL** — standard-library constructors for common semantic patterns. v0.1 ships a witnessed transition adapter plus typed-absence and projection helpers.

## Boundary

Atlas remains responsible for continuity and authoritative event/provenance history. Holoñata can encode, project, compare, compress, reconstruct, or test those semantics, but it must not silently become a second source of truth.

Presentation remains separate from canonical state. Tone, genre, renderer, audience, and medium belong in projection affordances unless a domain explicitly defines them as state.

Typed absence is explicit. Unknown, missing, contradicted, absent, forbidden, and estimated are not collapsed into an empty field.

Authority is explicit. A semantic representation must not infer permission from identity, proximity, narrative plausibility, or successful execution.

## HSN v0.1 record tags

- `I` identity
- `S` state
- `E` event
- `R` relation
- `T` temporal anchor
- `A` authority envelope
- `O` observation
- `P` provenance receipt
- `U` uncertainty / typed absence
- `X` projection affordance
- `M` metadata

A document starts with `🪅HSN/0.1|<json-document-id>`.

## Initial research use

The Media Forge deterministic causal-seed corpora can be adapted into HIR cases and used as a large transition quarry after a small hand-adjudicated benchmark establishes the grammar. Synthetic scale must not be mistaken for independent empirical truth.

The first evaluation loop is:

`natural language -> gold HIR -> HSN -> independent reconstruction -> HIR comparison`

Score identity, relation, temporal order, authority, observation, provenance, uncertainty, state-transition fidelity, and downstream task performance separately. Compression is only useful when those invariants survive.
