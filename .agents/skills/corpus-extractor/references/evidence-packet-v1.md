# Corpus evidence packet v1

`CorpusEvidencePacket/v1` is a versioned, machine-readable extraction derivative. It
does not establish target-system truth. Keep the original artifact immutable and store
the packet as a new derivative linked to its source and transformation.

## Packet shape

- `packetType`, `version`, and `scope` identify the contract and bounded pass.
- `sources[]` records artifact identity, custody, attribution, license, access, and
  typed gaps. A missing hash is not an empty string.
- `transformations[]` records method/version, actor, time, and inputs.
- `claims[]` is the source ledger. Each claim carries an evidence layer, standing,
  source reference, locator (page/section or typed unknown), paraphrase/term status,
  confidence or typed unknown, and transformation reference.
- `graph.nodes[]` represents entities or explicitly unidentified cardinality slots.
  Every node references claims.
- `graph.edges[]` is the structural extraction matrix. Each edge records source and
  target, relation type, direction, cardinality, flow, boundary/gate, transition
  implication, cross-coordinate correspondence, projections, claims, and source
  locators. Keep separate projection labels for `structure`, `flow`,
  `correspondence`, `function`, `boundary`, `transformation`, and `cycle`.
- `cardinalityGroups[]` state source-reported counts without requiring unknown members
  to be invented.
- `variantComparisons[]` name both claims, the comparison result, and resolution
  standing. Contradictions remain contradictory until reviewed.
- `transformationCandidates[]` label inference separately from source statements and
  name enabling constraints.

## Typed gaps and claim standing

Use the Foundry vocabulary: `known`, `unknown`, `not_searched`,
`searched_no_match`, `inaccessible`, `superseded`, `contradictory`, and
`provenance_lost`. Each non-known state carries a reason and scope. Do not turn a
search miss into non-existence.

Claim layers are `source_reported`, `translation_annotation`,
`architectural_inference`, and `outside_research`. Claim standing is independently
`verified`, `asserted`, `inferred`, `unverified`, `contradicted`, or `unknown`.
Confidence is either a number in `[0,1]` with its subject stated, or a typed unknown.

## Comparison

For two assertions with the same subject and predicate, equal objects are
`equivalent`; unequal objects are `contradictory`. Different subjects or predicates
are `distinct`, not contradictions. The comparison is a report only: it never edits
claims, chooses a winner, or erases a variant.

## Atlas / Swarm boundary

The packet retains claim- and edge-level provenance so a later Atlas ingestion can
map its fields to the existing evidence/handoff contract. This packet does not assert
that a mapping has been tested. The consuming integration must use the established
Atlas/Swarm contract and retain source references; it must not create a second
handoff protocol.
