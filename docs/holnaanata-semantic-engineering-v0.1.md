# HOLNAANATA Semantic Engineering v0.1

**Date:** 2026-09-18  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataSemanticEngineering/v0.1`

## Purpose

Make the current engineering vocabulary executable without inventing a second semantic substrate:

- context engineering;
- event engineering;
- agency engineering;
- entity engineering;
- identity engineering;
- parent / subsidiary / sibling semantic topology.

The governing move is deliberately conservative:

> **Do not add another HSN record kind merely because a new interpretation exists. Express the interpretation through typed HIR relations with attributable basis events and provenance.**

HSN already serializes HIR relations canonically. HSL already provides stable semantic addresses. This pass therefore deepens the meaning carried through the existing substrate rather than creating an HSN2 beside HSN.

## Working definitions

### Context engineering

Represent the explicit conditions that change the modeled set of reachable events.

A context constraint may include or exclude event possibilities by actor, event type, subject or tag.

This does **not** mean the context causes the event, grants authority, proves the event will occur, or chooses an actor's action.

Operational projection:

`event possibility set + explicit context constraints -> reachable event possibility set`

### Event engineering

Represent attributable transitions and the relationships by which events condition, transform, recontextualize or otherwise relate to identities, entities, contexts and agency.

Events remain events. A semantic relation about an event does not replace the event itself.

### Agency engineering

Represent selection among currently reachable event possibilities.

Agency selection is intentionally weaker than execution:

- selection is not authority;
- selection is not occurrence;
- selection is not evidence that the selected event later happened.

A later attributable event is still required for occurrence.

### Entity engineering

Represent changes to embodied / object-like semantic subjects through events and relationships.

This pass does not decide the larger unresolved Identity vs Entity ontology. It keeps `entity` and `identity` separate roles so later evidence can reconcile or preserve their distinction.

### Identity engineering

Represent persistence, aliasing, correction and continuity of semantic identity across transformations and projections.

The existing identity registry remains the implementation owner for canonical identity mechanics. This pass references the identity role rather than duplicating that registry.

## Semantic topology

The following topology relations are introduced as HSL-addressed relation types:

- `parent`
- `subsidiary`
- `sibling`

They describe semantic / architectural relationship only.

They do not imply:

- ownership;
- inheritance of authority;
- runtime containment;
- process parenthood;
- corporate hierarchy;
- truth precedence.

Every topology edge requires:

1. existing source and target semantic references;
2. an existing HIR event as the basis event;
3. an existing HIR provenance receipt.

A sibling edge may not point from a semantic object to itself.

## HSN relationship

No new HSN tag is introduced.

A semantic-engineering edge becomes an ordinary HIR relation with a stable HSL-style relation type, for example:

`hsl://engineering/context-conditions-event@0.1`

or:

`hsl://engineering/topology-parent@0.1`

HSN v0.1 therefore serializes the relation using its existing `R` record.

This preserves the current layering:

- **HIR** owns semantic representation;
- **HSN** owns deterministic serialization;
- **HSL** owns stable semantic addresses and constructors;
- **HOLNAANATA semantic engineering** composes those pieces into higher-order engineering dynamics.

## Constraint convergence

The "snow / bluff" specimen motivates a bounded computational claim:

A stronger context constraint can reduce the modeled event possibility-space until many previously reachable trajectories disappear and one or a small number remain.

That is modeled as:

`possibilities -> context constraints -> reachable possibilities -> optional agency selection`

The implementation reports whether the result is:

- `none-reachable`;
- `single-reachable`;
- `multiple-reachable`.

The result is a projection over modeled possibilities, not a claim of destiny, psychology, physical law or inevitable behavior.

## Architecture boundary

This pass must not:

- create a second event store;
- create a second relationship graph;
- make HSN the source of truth;
- confuse agency with authority;
- confuse selection with occurrence;
- infer a causal relation merely because context and event co-occur;
- promote parent/subsidiary/sibling topology into authority inheritance;
- collapse entity and identity without an explicit later decision;
- claim that semantic convergence proves metaphysical or psychological universals.

## Falsification / pressure tests

A meaningful next pass should attack at least these cases:

1. **Context null test:** removing a declared constraint should restore the eliminated possibilities predicted by that constraint.
2. **Segmentation sensitivity:** equivalent event candidates expressed with different labels should produce the same reachability result when matched through stable semantic addresses rather than surface wording.
3. **Authority separation:** an event may be reachable and selected while still denied by the independent stewardship layer.
4. **Occurrence separation:** a selected event that never occurs must remain a selection receipt, not be promoted into an event.
5. **Topology non-inheritance:** a parent relation must not silently pass authority, truth standing or ownership to subsidiaries.
6. **Independent reconstruction:** another implementation given only the HIR / HSN / relation vocabulary should recover equivalent topology and reachable-state projections.

## Current implementation

`src/lib/holonata/engineering-dynamics.ts`

The implementation currently provides:

- semantic engineering roles and verbs;
- attributable engineering edges;
- parent / subsidiary / sibling topology edges;
- projection of those edges into existing HIR relations;
- context-constraint projection over candidate events;
- agency selection receipts over reachable events;
- explicit `authorityGranted: false` and `occurrenceClaimed: false` boundaries;
- focused Bun tests.

## Historical naming

Older repository paths and historical artifacts use `holonata` / `Holoñata`.

The current author-supplied research name is **HOLNAANATA**.

Historical code paths are not renamed in this bounded pass because path migration is a separate event and should not be mixed with semantic-engineering implementation.

## Deepening pass: constraint fields

The first reachability model used hard include/exclude constraints. The deeper pass separates:

- **hard constraint**: changes modeled reachability;
- **soft pressure**: leaves an event reachable but increases its modeled pressure;
- **context transition**: compares the reachable set before and after a changed constraint field;
- **constraint contribution**: removes one declared hard constraint at a time and measures how many possibilities return.

This gives a bounded structural analogue for statements such as "the snow arrives and trajectories collapse toward the bluff" without pretending the model has established motive, destiny, probability, preference or universal causal law.

The distinction is:

`reachable != likely != preferred != authorised != occurred`

A single reachable event is therefore a **modeled convergence**, not proof that an actor must perform it.

## Deepening pass: semantic topology propagation

Parent / subsidiary / sibling topology now has an explicit propagation contract.

The default rule is:

> **Topology inherits nothing.**

A parent relation does not automatically transmit context, authority, truth, ownership, identity or capability.

A sibling relation transmits nothing merely because two forms share a parent or stand beside each other.

A subsidiary receives a constraint only when an attributable propagation rule explicitly names:

- the topology edge;
- the source constraint;
- the direction;
- the carried semantic kind;
- the basis event;
- the provenance receipt.

v0.1 permits only `context-constraint` propagation. Every propagated result explicitly retains:

- `authorityInherited: false`
- `truthInherited: false`
- `ownershipInherited: false`

This is intended to make family/topology language useful without smuggling social, corporate or runtime semantics into the graph.

## Engineering cycle now represented

The executable pieces now support this bounded cycle:

`context field`
→ constrains
`reachable event space`
→ agency may select
`candidate transition`
→ later attributable event may occur
→ event changes entity / identity / context relationships
→ changed context can produce a new field
→ recur

No arrow is automatic.

In particular:

- context constraint does not equal cause;
- reachability does not equal warrant;
- agency selection does not equal authority;
- authority does not equal execution;
- execution does not equal successful outcome;
- observation does not equal canonical truth;
- topology does not equal inheritance.

That separation is the core of this pass.

