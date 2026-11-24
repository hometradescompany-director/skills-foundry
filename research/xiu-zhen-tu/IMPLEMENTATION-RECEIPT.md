# Xīuzhēntú extraction implementation receipt

**Standing:** verified for the artifacts and checks listed here; corpus claims remain
asserted from issue #78, not verified against the PDF.

## Built

- Added the reusable `corpus-extractor` skill and `CorpusEvidencePacket/v1`
  reference format.
- Added a machine-readable seed ledger and multi-view graph for the structures
  reported in issue #78, with claim/node/edge provenance links, directed Zàng cycle,
  stated cardinalities, typed unknown locators/confidence, and an explicit
  architectural transformation candidate.
- Added deterministic packet validation and executable checks for cardinality,
  cycle direction, source/claim provenance, view projections, variant comparison,
  and the “Nine authentic” non-progression boundary.
- No Atlas Doctrine, Boundary, Morphology, or Code Movement States were changed.
  No new Swarm or Atlas handoff was implemented.

## Evidence standing and custody

The supplied checkout search found no `XiuZhenTu-en.pdf`, `修真图` filename, or PDF
artifact. Therefore:

- The dataset contains paraphrased **issue-reported** claims only. Each is
  `source_reported` / `asserted`, cites the issue handoff, and has an unknown PDF
  locator and confidence.
- Translation/annotation claims are not independently inspected. The dataset marks
  their status unknown; it does not promote any rendering to source text.
- The graph and waterwheel candidate are extraction representations, not target
  doctrine or literal supernatural capabilities.
- The issue reports CC BY-NC-SA and unknown author/origin for the PDF. Exact license
  version, attribution, and source bytes remain unavailable. Review those obligations
  before redistributing any source-derived material; this receipt and seed do not
  resolve that licensing question.
- The reported source-copy warnings have not been checked. Variant search is typed
  `not_searched`; no source contradiction has been invented or reconciled.

## Unresolved / next bounded pass

1. Obtain the exact PDF under documented custody; record immutable SHA-256, byte size,
   receipt actor/time, attribution, and license details.
2. Verify the issue-reported seed against page and diagram locators. Separate source
   text, graphic observations, translator annotations, and inferences claim by claim.
3. Compare available copies without overwriting either claim; record contradictory
   placements and leave them open pending review.
4. Expand only the next verified graph slice (including unnamed Fǔ, Zàng/Hún/Pò
   cardinalities, nine-coordinate groups, skull correspondences, navel junction, and
   waterwheel direction), then rerun packet tests.
5. Map a reviewed evidence packet to the existing Atlas/Swarm handoff contract only
   after inspecting that contract. This repository change does not implement or prove
   that mapping.

## Validation

- `corpusPacketFindings()` returned no findings for the seed.
- The new skill passed its individual structural and fixture validation.
- The repository-wide structure check reports 27 pre-existing problems across other
  skill artifacts; none were attributed to `corpus-extractor`.
- The Node-based aggregate runner reports 14/15 checks passing; its only failure is
  that same pre-existing repository-wide structure check. All four new corpus checks
  pass.
- Bun is unavailable in this environment, so the Bun-based aggregate command could
  not be run. The `node` aggregate runner and direct syntax/JSON checks were used
  instead.
