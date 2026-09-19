# Holoñata Document Intake v0.1 — Oahspe as Corpus Zero

Status: bounded source-to-HIR adapter and first real document corpus fixture.

## Why this exists

Holoñata already owns semantic representation, deterministic serialization, event lineage, relationships, evidence, typed absence, conflicts, reconstruction and related derived projections.

It did not yet have a current-main owner for the narrow boundary:

`external document -> attributable source record -> bounded semantic seed -> HIR/HSN`

This slice adds that boundary without creating another truth store or a generic autonomous ingestion service.

## Architecture ownership

- **Owns:** validation and projection of a bounded document-intake bundle into existing HIR records.
- **Knows:** source identity, edition/URI/license metadata, explicitly supplied semantic nodes, source-declared events, derived source-order relationships and source locators.
- **Emits:** one HIR document plus the ordinary HSN representation when callers choose to serialize it.
- **Relates:** source document -> extracted semantic record -> source locator -> source-order topology.

It owns no persistent registry. Atlas remains authoritative for continuity when these records cross into Atlas.

## Corpus zero: Oahspe

The first fixture is John Ballou Newbrough's **Oahspe**, first published in 1882 and available in the public domain.

Primary scan record:

- https://commons.wikimedia.org/wiki/File:Oahspe.pdf

Textual cross-check:

- https://sacred-texts.com/oah/oah/index.htm

The initial hand-adjudicated seed uses only the opening five numbered statements. It represents:

1. a source-declared actor;
2. a source-declared subject;
3. a source-declared sequence of actions;
4. explicit directed predecessor topology derived from source order;
5. provenance locators for every imported event and relation.

This is deliberately tiny. A thousand-page corpus is not made trustworthy by parsing all of it at once.

## Epistemic boundary

The adapter distinguishes **observing the document** from **believing the document**.

The intake event itself may be `observed`: the system received a source record from a specified URI.

Claims extracted from the text may only enter v0.1 as:

- `declared`
- `derived`
- `hypothesis`
- `unknown`
- `contradicted`

They cannot enter as `observed` external reality.

Likewise:

`document statement != historical fact`

`sequence in text != causal proof`

`religious authority in text != execution authority`

`genealogy != verified biological lineage`

`named realm != verified physical location`

`repeated claim != increased evidence standing`

The source imports **zero authority envelopes**.

## Why Oahspe is a useful stress corpus

The work contains long-range chronology, named actors, successions, realms, command relationships, parallel heavenly/earthly narratives, unusual vocabulary, genealogical/lineage structures and many claims whose epistemic standing must remain distinct from their structural usefulness.

That makes it unusually good for testing whether Holoñata can preserve topology without swallowing ontology whole.

The operator also remembers an early passage/edition framing the material explicitly in terms of **chains**. That recollection is provenance-relevant, but this slice does **not** promote the exact wording or location to a textual fact because the precise passage/edition has not yet been adjudicated.

## Next intake steps

1. Resolve the remembered explicit "chains" passage and preserve the exact edition/locator.
2. Add section/chapter identities without copying the whole source into HIR.
3. Add lineage edges as directed source-declared relationships.
4. Distinguish source chronology from publication chronology and modern observation time.
5. Add contradictions across editions as parallel source records, never silent reconciliation.
6. Benchmark reconstruction from HSN against the original passage and an independent reader.
7. Scale only after the small gold set survives round-trip, provenance and topology tests.

## Files

- `src/lib/holonata/document-intake.ts`
- `research/corpora/oahspe-1882-intake-v0.1.json`
- `tooling/holonata/document-intake.test.ts`


## v0.2 source document topology

The intake surface now admits explicit source sections without creating a parallel document store.

Each section can carry:

- stable semantic identity;
- label and section kind;
- an explicit parent;
- sibling order;
- a source locator.

The adapter derives only structural relationships:

- `source-section-child-of`
- `source-section-precedes`
- `source-section-contains-event`
- `source-section-contains-relation`

These are observations about the document's rendered/source structure, not claims that the document's content is true.

### Topology failure boundaries

The adapter rejects:

- section self-parenting;
- section-parent cycles;
- unknown section parents;
- duplicate sibling order numbers under one parent;
- event or relation claims anchored to unknown sections.

The first Oahspe fixture now records two top-level source sections, **Oahspe** and **The Voice of Man**, and anchors the opening five claims to the **Oahspe** section.

This gives later lineage work somewhere precise to attach instead of treating a thousand-page source as one undifferentiated blob.
