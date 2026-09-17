# Holoñata Semantic Core v0.1

Status: experimental implementation. This is a semantic representation library, not a replacement truth store for Atlas.

## Layers

- **HIR** — canonical semantic intermediate representation. It carries identity, state, event, relation, time, authority, observation, provenance, uncertainty, and projection records.
- **HSN** — deterministic tagged serialization of HIR. HSN v0.1 favors inspectability and exact round-trip over maximum compression. Later compression dictionaries must preserve HIR semantics.
- **HSL** — standard-library constructors and stable semantic addresses for common semantic patterns. v0.1 ships a witnessed-transition adapter, typed-absence and projection helpers, and a versioned `hsl://` semantic address space.

## Boundary

Atlas remains responsible for continuity and authoritative event/provenance history. Holoñata can encode, project, compare, compress, reconstruct, or test those semantics, but it must not silently become a second source of truth.

Presentation remains separate from canonical state. Tone, genre, renderer, audience, and medium belong in projection affordances unless a domain explicitly defines them as state.

Typed absence is explicit. Unknown, missing, contradicted, absent, forbidden, and estimated are not collapsed into an empty field.

Authority is explicit. A semantic representation must not infer permission from identity, proximity, narrative plausibility, or successful execution.

## Piñata generative mechanic

Holoñata now records the author-declared generative lineage that motivated the notation and its mechanics. The runtime contract starts at the **first distinguishable one**. It does not attempt to decide how an undifferentiated source, unknown, or Dao becomes that one. That origin remains explicitly outside the contract.

The working arity ladder is:

`1 -> 2 -> 3 -> many`

This is not a claim that every real process follows one compulsory path. It is the smallest reusable generative grammar currently being tested: one distinguishable event or holon can differentiate into two; relation/context can produce a third structure; repeated composition can yield arbitrarily larger semantic structures.

The process is represented through explicit operators rather than hidden model behavior:

`abstract -> bound -> receive -> incubate -> differentiate -> transform -> project -> recur`

These operations are composable rather than a mandatory fixed sequence. In particular:

- **abstract** selects a distinguishable object, event, relation, state, or question;
- **bound** establishes a holon/context boundary;
- **receive** admits an input without automatically accepting it as truth;
- **incubate** preserves unresolved material, contradiction, uncertainty, or potential transformation;
- **differentiate** makes a typed distinction explicit;
- **transform** records a change from one semantic form/state to another;
- **project** renders a view without rewriting canonical state;
- **recur** permits the output to become new input.

### Lineage mnemonic

The project records this symbolic sequence as provenance for the mechanic:

`• -> ○ -> ◉ -> ☯`

- **Point (`•`)**: the first distinguishable one, such as a seed, event, observation, or selected abstraction.
- **Circle (`○`)**: a boundary creates a holon, giving the selected one an inside, outside, and context.
- **Differentiated circle (`◉`)**: an interior distinction appears, such as self/other, source/receiver, before/after, or another typed relationship.
- **Taiji (`☯`)**: differentiated complements enter dynamic transformation, exchange, projection, and recurrence without either pole becoming permanent sovereign state.

This sequence is recorded as an author-declared lineage mnemonic and design provenance. It is **not** presented as an exhaustive history of Daoist symbolism or as a universal physical law. The mechanics are useful only to the extent that their semantic contracts and transformations survive testing.

The corresponding executable contract is `PinataGenerativeMechanic/v0` in `src/lib/holonata/generative-cycle.ts`.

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

The tags are compact aliases, not the semantic identity of the concepts. Their stable semantic addresses live in HSL, for example:

- `I` -> `hsl://core/identity@0.1`
- `E` -> `hsl://core/event@0.1`
- `A` -> `hsl://core/authority@0.1`
- `P` -> `hsl://core/provenance@0.1`

This is deliberately **not Unicode** and does not claim to replace Unicode. Unicode assigns interoperable code points to textual characters. HSL assigns versioned interoperable addresses to semantic concepts. HSN may use Unicode glyphs or ASCII aliases as a rendering and serialization surface while the semantic identity remains independent of either.

## Broken Arrow hardening pass

v0.1 now has three distinct validation layers:

1. **Runtime structural schema** — Zod validates record shape, finite numeric values, non-empty identifiers, enums and confidence bounds before an unknown input becomes HIR.
2. **HIR semantic validation** — validates global id uniqueness and semantic references across identity, state, event, relation, authority, observation, provenance, uncertainty and projection records.
3. **Representation invariants** — checks canonical HIR -> HSN -> HIR -> HSN round-trip, canonical encoding, HSL symbol-address collisions and an explicit authority invariant that an `allow` envelope cannot exist without a source.

This is intentionally fail-closed at the semantic boundary. TypeScript types are developer ergonomics, not a trust boundary.

## HSL semantic addresses

Format:

`hsl://<namespace>/<name>@<version>`

v0.1 begins with the `core` namespace and uses semantic version-like identifiers such as `0.1`.

Properties:

- semantic identity is independent of glyph, source language, database, model vendor and transport;
- aliases such as `E` or `P` are convenience renderings, not canonical meaning;
- duplicate addresses and duplicate namespace-local aliases are validation failures;
- namespaces permit later domain vocabularies without mutating the core address space;
- version changes are explicit rather than silently redefining an old symbol.

The address space is deliberately small in v0.1. HSL grows by repeated, evidenced semantic reuse rather than by pre-declaring an enormous ontology.

## Failure model

Holoñata treats these as different failure families:

- invalid record shape;
- invalid or empty identifiers;
- duplicate and cross-kind id collisions;
- dangling semantic references;
- non-canonical serialization;
- round-trip semantic drift;
- semantic-address collisions;
- authority grants without an attributable source;
- invalid uncertainty confidence;
- future projection/compression losses that cannot be declared and reconstructed.

A future compression layer is not considered successful merely because it uses fewer tokens. It must preserve the declared semantic invariants or explicitly declare loss.

## Initial research use

The Media Forge deterministic causal-seed corpora can be adapted into HIR cases and used as a large transition quarry after a small hand-adjudicated benchmark establishes the grammar. Synthetic scale must not be mistaken for independent empirical truth.

The first evaluation loop is:

`natural language -> gold HIR -> HSN -> independent reconstruction -> HIR comparison`

Score identity, relation, temporal order, authority, observation, provenance, uncertainty, state-transition fidelity, and downstream task performance separately. Compression is only useful when those invariants survive.
