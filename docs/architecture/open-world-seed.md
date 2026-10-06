# Open-world seed: avatar and class entry

## Scope and evidence

This is a bounded Skills Foundry design response to
`hometradescompany-director/skills-foundry#76`, not a game-world specification.
Repository search found no avatar-creation or game-class owner. `src/components/ui/avatar.tsx`
is a presentation primitive, not an identity or character system. The target profile
is `generic`, whose architecture and runtime infrastructure are explicitly unknown.
Therefore this seed authors procedures and validation fixtures, not runtime schemas,
registries, storage, UI, or game rules.

The Foundry is authoritative for these skill procedures and their provenance only.
The eventual world project owns its identities, definitions, runtime rules, player
authority, and governing truth.

## Smallest useful skill family

| Skill | Owns this procedure | Does not own |
| --- | --- | --- |
| `open-world-avatar-author` | Create a player/entity-facing avatar identity and configure bounded, player-directed presentation; attach class and source references | Class definitions, source traditions, permission grants, runtime actions |
| `open-world-class-composer` | Define versioned customizable class packages and compose independent world/content modules by reference | Avatar identity/presentation, canon authority, target runtime execution |

The split follows two distinct owners and change lifecycles: an avatar is an identity
with personal choices; a class or pack is reusable versioned content. Combining these
into one artifact would couple a player's identity lifecycle to content releases.

## Ownership and change model

The following is a placement proposal for a future target, not a claim that these
registries or a particular spine already exist:

| Concern | Proposed owner | Knows / relates | Change evidence |
| --- | --- | --- | --- |
| Avatar identity | Target identity owner | Player/entity reference; class and content references | Target-attributed creation/configuration events; current view is derived |
| Personal presentation | Existing player/entity preference owner where available; otherwise explicitly assigned by target | Avatar reference and field-level visibility | Player-confirmed updates, preserving prior choices |
| Class and pack versions | Each target-owned class or content owner | Other versions only by stable reference and declared dependency | Publish, supersede, attach, detach, and composition-proposal history |
| Cultural or mythological source | Source owner; adaptation belongs to the adapting pack | Citation, scope, attribution, uncertainty, and transformation | Source and adaptation remain distinguishable; corrections supersede rather than erase |
| Composition result | Target-selected proposal/projection owner | Candidate references, context, compatibility, constraints | Bounded proposal receipt; no implicit authority or occurrence |

The exact spine layer, persistence, event vocabulary, identifiers, access policy, and
registry boundaries must be selected by the target's `system-architect` and
`registry-designer` process. Do not create parallel Foundry runtime storage.

## Reusable Foundry primitives

- `system-architect`: search, ownership, spine placement, and extend-before-create.
- `registry-designer`: stable identity, one owner per fact, and registry-vs-branch
  decisions.
- `module-scaffolder`: declared ownership, framework-free domain logic, curated
  surface, and behavior tests when a target later implements modules.
- `event-spine-designer`: attributed state-change history and derived snapshots.
- `provenance-guardian`: source/interpretation separation, typed uncertainty, and
  supersession.
- `federation-contract-author`: versioned boundaries if independently owned worlds
  or providers later exchange content.
- `Holnaanata Capability Stack Assembly v1.0` and composite cohesion v0.8:
  bounded candidate combinations in explicit context. These are experimental
  Foundry contracts, not required schemas or game authority.
- `Holnaanata Reversibility v0.6`: explicit reverse candidates and asymmetric costs;
  a reverse path does not prove restoration.

## Boundaries and extension seams

- **No canon gate:** packs may introduce any attributable cultural, mythological,
  folkloric, creature, archetypal, technological, futuristic, Eastern, Western, or
  other influence. No starter set is exhaustive or authoritative.
- **Personalization is bounded, not assigned:** the player chooses among target-
  permitted options; constraints identify their owner and reason. A selected
  reference never silently supplies personality, ancestry, ability, or authority.
- **Modularity is reference-based:** add/remove/replace/recombine independently
  versioned modules where target dependencies allow. Declare conflicts, migration
  effects, and retained history; unresolved dependencies remain visible.
- **Composition is not execution:** compatibility, cohesion, or a generated candidate
  does not grant permission, select an outcome, execute an action, or prove it
  occurred.
- **Provenance travels:** retain original source, attribution, adaptation, uncertainty,
  and supersession links. A failed search means not found in that search, not
  non-existence.
- **Future target work:** choose identity and class ownership; define target-specific
  field visibility and consent; specify migration/removal behavior for dependent
  content; add runtime implementations only after those owners and authority rules
  are known.

The fixture cases under `tooling/validation/fixtures/` check each skill's trigger,
neighbor boundary, and invariant challenge. They are structural design tests, not
evidence that a runtime or complete game world exists.
