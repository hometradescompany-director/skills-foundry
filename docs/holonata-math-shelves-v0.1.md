# Holonata mathematics shelves v0.1

Status: bounded, read-only lookup projection. Contract: `geometry-catalogue/v0.1`.

## Ownership and boundaries

`src/lib/holonata/math-shelves.ts` extends the existing HIR projection surface. It
owns no truth, event, evidence, authority, geometry, or mathematical-kernel
records. It reads a validated `HIRDocument`, returns one projection record for
each `HIRDocument.identities` entry, and leaves the input document unchanged.
The input remains recoverable in its original owner; this projection is not a
second semantic store.

Every correspondence identifies its source HIR document and identity, source
contract `HIR/0.1`, shelf IDs, mapping kind, rationale, required evidence,
assumptions and an unresolved reason. A caller-declared `structural` or
`symbolic` correspondence is recorded as a declaration, not verified as true.
Vocabulary found in an identity `kind`, `label`, or a linked state field name
only suggests candidate shelves. Suggestions stay `unresolved` until an
explicit, sourced declaration is supplied. Unknown shelf IDs, duplicate
references, malformed HIR, and inputs over 100,000 UTF-8 bytes are rejected.
There are at most 2,000 identities and 2,000 declarations per projection.
Strings are treated as data; formulas, imports, and input-provided strings are
never evaluated or executed.

Coverage reports the input identity denominator, number of projected records,
number of identities with a declared correspondence, and each unresolved
identity and reason. It does not silently drop identities, report an all-mapped
claim, or calculate a scalar trust score. Unresolved lookup uses the existing
typed-absence boundary `searched-no-adequate-match` / `search-miss-only`; it
describes this bounded lookup, not nonexistence.

## Stable shelf identities

These are lookup identities, not an exhaustive catalogue of every mathematical
shape:

```text
math/geometry/point-vector-frame
math/geometry/line-segment-ray
math/geometry/circle-disk
math/geometry/conics
math/geometry/regular-polygons
math/geometry/simple-polygons
math/geometry/star-polygons
math/geometry/compounds-cell-matrices
math/geometry/convex-polyhedra
math/geometry/prisms-pyramids
math/geometry/boundary-meshes
math/geometry/polylines
math/geometry/bezier-splines
math/geometry/planar-spirals
math/geometry/helices
math/geometry/paired-helices
math/geometry/periodic-curves
math/geometry/parametric-surfaces
math/geometry/sphere-ellipsoid
math/geometry/cylinder-cone
math/geometry/ruled-swept-surfaces
math/geometry/torus
math/geometry/knots-links
math/topology/graphs
math/topology/hypergraphs
math/topology/cell-complexes
math/topology/boundary-quotient
math/trigonometry/circular-phase
math/trigonometry/sine-cosine
math/trigonometry/tangent
math/calculus/derivatives
math/calculus/integrals
math/calculus/vector-fields
math/dynamics/transformations
math/dynamics/deformation-rewiring
math/dynamics/morphology
```

## Reconciliation rules and examples

| Source concept / declaration | Shelf correspondence | Standing and limit |
| --- | --- | --- |
| An explicitly defined point/vector/frame with a source-backed definition | `math/geometry/point-vector-frame` | Structural declaration only. Evidence must state the represented domain and applicable quantities/units; a name alone is a suggestion. |
| A graph that is explicitly a graph of named nodes and edges | `math/topology/graphs` | Structural correspondence to representation shape only; graph structure does not establish physical or causal relationships. |
| Author-declared hexagram matrix as a symbolic cellular event | `math/geometry/compounds-cell-matrices` | Symbolic mapping. Preserve the event depiction; do not infer causation, physical geometry, or scientific proof. |
| Paired caduceus-inspired strands | `math/geometry/paired-helices` | Symbolic mapping for the author's reciprocation / causal-chain depiction, not causation inference or biological/physical proof. |
| A declared geometric object used as a physical connection | Relevant geometry shelf, if independently declared | Requires quantities, units, domain, constraints, and measured evidence. Missing any of these leaves the physical connection unresolved. |
| Capability, authority, provenance, evidence, identity, or event meaning by itself | No default shelf | These are Holonata/Atlas semantic contracts, not mathematical correspondences. A graph-shaped encoding cannot transfer authority or evidence standing. |
| Causal hypothesis, generative cycle, transformation law, basin, lineage, or reconstruction history | No automatic shelf assignment | May have structural neighbors, but remain unresolved unless an explicit source-backed correspondence is provided. Structural analogy is not causal, historical, or physical equivalence. |
| “Modeling Quintessential Memetic Somantic Codus for Rendering” | No shelf selected | Preserve this exact wording as a candidate label. Do not silently correct, normalize, or canonize it. Without source-backed mapping it remains unresolved. |

The user-provided distinction is retained: **Holonomics ↔ physical;
Holonata ↔ conceptual.** Current Holonomics source coverage is unknown. A
conceptual label or field may suggest a searchable shelf but cannot establish
physical equivalence, causation, authority, or success.

## Layer boundaries

Keep the lineage explicit:

`source → structure → Xianxia → Holonata → Atlas`

- **Source** is the documentary, observational, or authored material, preserved
  with provenance.
- **Structure** is a bounded extraction or organization of that material;
  extraction labels are not completed research or verification pipelines.
- **Xianxia** has its own world/run owner and evidence. Its contracts are not
  replaced by a Holonata shelf.
- **Holonata** is the conceptual semantic representation and this optional
  mathematics lookup projection.
- **Atlas** retains its own identity, event, relationship, evidence, and
  stewardship authority. A shelf correspondence neither writes to nor grants
  authority in Atlas.

Research and xiu-zhen-tu source verification, as well as each owner integration,
must be independently evidenced. This inventory does not claim those pipelines
are complete, copy their fixtures, or change public Hub-Tech-Codex or any other
owner repository.

## Exported Holonata family inventory

The following groups cover the families exported by
`src/lib/holonata/index.ts` at the inspected baseline. “No default shelf” is
intentional: the catalogue is geometric/topological/calculus/dynamics lookup,
not a replacement semantic ontology.

| Family | Exported owner paths | Conservative shelf treatment |
| --- | --- | --- |
| HIR, schema, HSN, HSL, symbols, invariants, presentation | `types.ts`, `hir.ts`, `schema.ts`, `hsn.ts`, `hsl.ts`, `symbols.ts`, `invariants.ts`, `spotlight.ts` | No default shelf. Representation, serialization, semantic addresses, and presentation are not geometry. |
| Identity, events, relationships, evidence, stewardship | `identity-registry.ts`, `event-ledger.ts`, `relationship-graph.ts`, `evidence-ledger.ts`, `stewardship.ts`, `authority-receipts.ts`, `typed-absence.ts`, `conflict-ledger.ts` | No automatic mapping. An explicitly represented graph may be declared against `math/topology/graphs`; this does not inherit event truth, evidence, authority, or ownership. |
| Reconstruction, semantic grammar, generative cycle, reality projection | `reconstruction.ts`, `semantic-grammar.ts`, `generative-cycle.ts`, `reality-format.ts` | Unmapped by default. Repeated structure, reconstructed snapshots, or a generative mnemonic do not establish mathematical law or historical truth. |
| Engineering, constraints, transitions, topology | `engineering-dynamics.ts`, `constraint-field.ts`, `topology-propagation.ts`, `transitionability.ts`, `transition-cost.ts`, `transition-observability.ts`, `state-transition.ts` | A caller may declare an explicit graph or specified transformation correspondence. Unquantified constraints and observed/modelled transitions remain conceptual, not physical evidence. |
| Paths, coupled fields, cascades, reversibility, basins, fidelity | `path-dependence.ts`, `coupled-fields.ts`, `cascade.ts`, `reversibility.ts`, `progress-witness.ts`, `fixed-point-basins.ts`, `fidelity-contract.ts`, `terminal-basins.ts` | No automatic shelf. Reversibility or basin vocabulary is not evidence of a physical dynamical system, causal path, or scalar success. |
| Capability and capability stacks | `capability-dynamics.ts`, `capability-stack-interactions.ts`, `capability-stack-composite-cohesion.ts`, `capability-stack-resilience.ts`, `capability-stack-assembly.ts` | No default shelf. Modelled capability, interaction, and resilience do not grant authority or prove physical robustness. |
| Causal hypotheses and transformations / lineage | `causal-hypotheses.ts`, `holon-transformation.ts`, `transformation-laws.ts`, `transformation-chain.ts`, `transformation-integrity.ts`, `lineage-closure.ts`, `transformation-field-query.ts` | No automatic causal or historical mapping. A declared graph/transform may describe structure only; hypotheses remain hypotheses and transformations remain source-linked projections. |

`compression-benchmark.ts` exists in the source tree but is not exported by the
baseline barrel, so it is not included as an exported family. This inventory does
not silently expand that public surface.

## Exact inspected owner paths and SHA-256

Hashes below are SHA-256 of the exact file bytes at baseline commit
`dd00a1147c971d4a9134354a3e93e3db6e859bee` (the requested current main used for
this feature branch). The source inventory reflects that snapshot; the Holonata
library change adds `math-shelves.ts` and its barrel export. Tests and documents
are inventoried separately from these library owners.

| Owner path | SHA-256 |
| --- | --- |
| `src/lib/holonata/index.ts` | `b6307b12711228611768fdd874bdb10f63446fb732453c2dbb386dd1d2b8c42a` |
| `src/lib/holonata/types.ts` | `f800f6284c1e9247fccb3f7787794083aa33c0e2ffcfb6194827f6b58253576e` |
| `src/lib/holonata/hir.ts` | `8bfa1585a1c2241fee907a3589bccb46fdd8e2425e8ad2010babb5513aeb2d1b` |
| `src/lib/holonata/hsn.ts` | `b9b765998359094003a5ca26d912d69a2d72fc082a66f13742aca57ec01be158` |
| `src/lib/holonata/hsl.ts` | `8a0330adebf12fd5aec2ce7900eaa578e3ff4a47d761f5fb27409074aeb6bc5f` |
| `src/lib/holonata/schema.ts` | `4718712cd4f5bf2f3508111a1d0a8df55e890de4c4757d52a881c54697429289` |
| `src/lib/holonata/symbols.ts` | `d39a67db8a3b27bd0dd21eb64733c38efa62de2a6228fa7dee0c524b428dbe87` |
| `src/lib/holonata/invariants.ts` | `d642f62fc706ac2cd912483eeac3586b22b7a714f74fc5e18a9a79c1ceb126c2` |
| `src/lib/holonata/spotlight.ts` | `970169bce4eb1354516ee83b99150eabcdd807a377a2d8401ac0d737ad6cadff` |
| `src/lib/holonata/generative-cycle.ts` | `d16daaaf8812bdcbf7f1b9e436e34e74cc65fefd1a8a913a341d25cd80c68b23` |
| `src/lib/holonata/identity-registry.ts` | `fc68b14e951f3f144c7302e8e04a498b5a114fdd2c1e60dd0a3bc6aaaca032a1` |
| `src/lib/holonata/event-ledger.ts` | `2384e9d38958bad61cdd35fb8d958944bae33216eb43ec36d95317d282912537` |
| `src/lib/holonata/relationship-graph.ts` | `2cd5cf13e9b805ae9109861a5d0831ddd247df0701864f61741852345249631d` |
| `src/lib/holonata/evidence-ledger.ts` | `10886b6d73396fa67e96fa6deba7aee7a69ec59c01883ec6e6771beb1a5270a6` |
| `src/lib/holonata/stewardship.ts` | `0d6313503dc322d746a876f5a805ece7150dde7241c85154e6d98fd68c8f5f3d` |
| `src/lib/holonata/reconstruction.ts` | `66f87c9d56e83212418e904921f616547b99191c9e07a96020b1373ec65f664d` |
| `src/lib/holonata/semantic-grammar.ts` | `29ba3d31f2824d1023f536ee1997e556e8d37666aa74865b109c3bc997c18dc7` |
| `src/lib/holonata/engineering-dynamics.ts` | `3c6b5dffca153901062c7b4fb8dcaa2a21f691a0372dcba3afcdd39119c4e71c` |
| `src/lib/holonata/constraint-field.ts` | `14630becfd2f303c838f69e9d27b21da495a5ebd9e4cb3cfc17c69f6179905a8` |
| `src/lib/holonata/topology-propagation.ts` | `02bd94867b5b7d981c521c1f04ff0e881dbe092d1f78b87529eae99f8384a6d0` |
| `src/lib/holonata/transitionability.ts` | `5b11cfe390577d54c4ac9ec17b7752b7fb3da9e2b285595322fc671b872e2768` |
| `src/lib/holonata/transition-cost.ts` | `11cf76a7f0e47ab4ec788afdfe7a9565c7281c693bb8b74876dae4538e013754` |
| `src/lib/holonata/path-dependence.ts` | `6cebd8ec7a3aec411e2048f3eba8af29ca1c5c32796209a0d00b93e2b6b28e26` |
| `src/lib/holonata/capability-dynamics.ts` | `42692e733757687f860ebbb881ff8149ccafc28167b5c6526ade1770b00ed546` |
| `src/lib/holonata/coupled-fields.ts` | `ddc832d52c09b8ee348b9e839d44d0f3934ba34bf421f401094443643f37bdee` |
| `src/lib/holonata/cascade.ts` | `f899cdd71c874cc10e9df7f1e2db3342af8819fdd5039e3f9fc508acbeb6e8ba` |
| `src/lib/holonata/reversibility.ts` | `e7b317296acc72778036707f593b345eb45a7762919117d2cf4a892dbf4994b7` |
| `src/lib/holonata/progress-witness.ts` | `ab1ac1496b6853019f55aee1fdf83e607d62076643ff44967a04aa40b5eaa19b` |
| `src/lib/holonata/fixed-point-basins.ts` | `a48f71ab99cba68cc80ca3204c4e79016b9735b998b9536909be4541503e065d` |
| `src/lib/holonata/fidelity-contract.ts` | `e76e08e776a75de61db31fe3db0c4c0b0f8d33c396787ab10156a0bcc7bb026d` |
| `src/lib/holonata/terminal-basins.ts` | `5c9eb5a91440de0d3240127782d9fbce107a99a168359e0982f330c283dc339b` |
| `src/lib/holonata/state-transition.ts` | `3beea7ed863ecf59d509af20849476871d8e8c587512b86b6a241214e7cf313b` |
| `src/lib/holonata/authority-receipts.ts` | `77c3ccc6f4a6cfd23c3b4a39bed77126444c5f891277b9e8fc54df3087817b31` |
| `src/lib/holonata/typed-absence.ts` | `b0d3a60bc2bd7d142eb75e6ee4c9f743e4b6f71fc967d02372f3757682938d2d` |
| `src/lib/holonata/conflict-ledger.ts` | `4cf125c39f77678c15a9c31b0421d4bb29ec83fc26784aa13734b8c705ed3207` |
| `src/lib/holonata/causal-hypotheses.ts` | `d0ef4ed00ce31432090e9063c69a3ea6947c9cf7fc5398b2113dfcb093eaa765` |
| `src/lib/holonata/transition-observability.ts` | `6e6b60247769395b845f7dc57b0e9bf807a23cbbdefb9c5463733f26843691df` |
| `src/lib/holonata/capability-stack-interactions.ts` | `311937dbf21a5cea854d05396a26bfa2a3e813dfe7bbf56e5e7ade797027a79a` |
| `src/lib/holonata/capability-stack-composite-cohesion.ts` | `3c0a245b4202df3a096f529db7b385d75fcfeec89311aa60affdb29eebc81579` |
| `src/lib/holonata/capability-stack-resilience.ts` | `d851460156594bb14b1c6444e1f7ad36c1a2c2a2e01eee244ac25a6d9fa354aa` |
| `src/lib/holonata/capability-stack-assembly.ts` | `6716a15dd0754a62ea774464744deede333afed2a7820729a5ad95eb1a4fb0db` |
| `src/lib/holonata/holon-transformation.ts` | `11f8bdd1207337274ff0ffa1d0356cdec65b299d193872af2780492540e119e4` |
| `src/lib/holonata/transformation-laws.ts` | `40742b3d48b329b069e497b3582f747824106378bec4d7c5a3ec42acfc309ace` |
| `src/lib/holonata/transformation-chain.ts` | `39f0e0dd35ba4bcceb0572e7116a12531c6c92d4d98af7ca706b5a0a4d31e164` |
| `src/lib/holonata/transformation-integrity.ts` | `e62818a361ca442ffb316c169e02d9dc0328375ef72b20c54d0e227cb282dda9` |
| `src/lib/holonata/lineage-closure.ts` | `33fb848ba50f63c57c055998c9e558741af5589813872797e02c7725791b5ef0` |
| `src/lib/holonata/transformation-field-query.ts` | `f1af0f9cbdd65740fccd672a8f43d709b2399f380df9a4e6b6bb43ec4ff1dcf6` |
| `src/lib/holonata/reality-format.ts` | `f99f29ffd032d94e11f2c8b2a42ec12d4781c625663da0cfe6c97239067a7554` |

## Extension rules

1. Add a new stable shelf ID only through an explicit versioned catalogue change;
   do not reinterpret an existing shelf ID.
2. Extend the bounded cue table only for vocabulary that points to a possible
   lookup. Cues remain unresolved and are never evidence.
3. Accept a structural or symbolic declaration only with its source identity,
   rationale, required evidence, and assumptions. Preserve unresolved cases
   rather than guessing.
4. Keep source records immutable. Revise correspondence by a new declaration
   and source/evidence, not by rewriting HIR or claiming a previous analogy was
   a discovered fact.
5. Add no formula evaluator, imports, dependency, authority transition, or
   physical/causal conclusion to this read-only adapter.
