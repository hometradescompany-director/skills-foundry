# HOLNAANATA Source Witness Reconciliation v0.4

Status: append-only derived reconciliation over an existing HIR document.

## Purpose

Document intake and witness reconciliation are deliberately separate transitions.

A source may be ingested once, then later gain:

- a scan;
- a transcription;
- another edition;
- a translation;
- a mirror;
- a revised witness;
- a contradictory witness.

Reconciliation therefore appends structure onto an existing HIR document. It never rewrites the original intake.

## Ownership

- **Owns:** source-witness identities, witness-specific locators and explicit cross-witness locator alignment.
- **Knows:** an existing document identity, existing source-span identities, witness URIs/edition labels, witness-specific locators and an explicit reconciliation basis.
- **Emits:** derived HIR identities, relations, provenance receipts and uncertainty records.
- **Relates:** document -> witness -> locator -> source span -> alternate locator.

It owns no canonical text store and grants no authority.

## Core identities

### Witness

A witness is one concrete manifestation of a source, such as a scan, transcription, translation or revision.

Different witnesses remain different identities even when a human or tool later judges bounded spans equivalent.

### Locator

A locator is an address inside one witness.

A locator points to one existing semantic source span through:

`source-locator-addresses-span`

This permits the same semantic span to be found at different addresses in different witnesses without changing the span identity.

## Alignment standings

Cross-witness locator reconciliation is explicit:

- `equivalent`
- `variant`
- `contradicted`
- `unresolved`

These project to typed relations. No two locator identities are silently merged.

`unresolved` also emits typed uncertainty.

`contradicted` preserves the contradiction rather than selecting a winner.

## Corpus-zero use

The Oahspe fixture currently registers:

- the 1882 scan witness;
- the Sacred Texts transcription witness;
- bounded locators for the first two opening spans.

Their cross-witness alignment is intentionally **unresolved**.

The two witnesses address the same hand-adjudicated semantic spans, but v0.4 does not claim exact textual equivalence until that comparison is actually performed.

## Invariants

`same semantic span != identical witness text`

`equivalent locator != merged locator identity`

`later edition != automatic supersession`

`translation != transcription`

`contradiction != deletion`

`reconciliation != authority`

`reconciliation != historical truth`

## Next deepening

1. add bounded textual comparison receipts;
2. allow a later reconciliation event to supersede an earlier unresolved alignment without deleting it;
3. then locate and ingest the remembered explicit chain/genealogy passage against at least one concrete witness.
