---
name: corpus-extractor
description: Extract provenance-preserving, variant-aware structures from documentary corpora without collapsing source evidence, translation, or architectural inference. Use for bounded source-to-graph research passes.
---

# Corpus Extractor

Turn a bounded corpus pass into a recoverable evidence packet, not an authoritative
ontology. The source, its diagram, its translation or annotation, and our inference
remain distinct throughout.

## Ownership

- **Owns:** the extraction procedure and its derived, versioned evidence packet.
- **Reads:** source artifacts, their custody/licensing information, and existing
  target-system contracts.
- **Emits:** an evidence packet and a receipt describing what changed, what remains
  unresolved, and the next bounded pass.
- **Does not own:** the source's truth, target-system doctrine, or the execution and
  authority of Atlas or Swarm.

Use the source system's established evidence and handoff contracts when one exists.
Do not create a parallel Atlas/Swarm handoff protocol. An extraction packet is not an
Atlas assertion and does not grant authority to change doctrine.

## Evidence layers

Every claim has one standing:

| Layer | Use for | Never imply |
| --- | --- | --- |
| `source_reported` | A legible source statement, diagram feature, or source-reported tradition | That a translation or interpretation is unambiguous |
| `translation_annotation` | A translator's or annotator's rendering or explanation | That it is the source text itself |
| `architectural_inference` | A proposed structural, software, or state-transition reading | That it is source doctrine or literal software capability |
| `outside_research` | Material independently researched outside the supplied corpus | That it came from the corpus |

Record exact terms separately from paraphrase. Cite the received artifact, page/section,
and extraction transformation at claim or edge level. If a location, author, variant,
or confidence cannot be established, use a typed state and reason; never fill it in
from memory. Keep contradictions open and linked to both claims.

## Procedure

1. **Custody first.** Record the artifact identity, immutable hash/size when bytes are
   available, receipt channel/time, attribution, reported license, and access state.
   A hash proves byte identity, not truth. Do not redistribute source-derived text or
   images until attribution and license obligations are reviewed.
2. **Bound the pass.** Name the corpus slice, question, stopping condition, and
   expected output. Preserve the original; every extraction run gets its own method
   and version.
3. **Ledger before model.** For each candidate claim, record the source wording or
   clearly marked paraphrase, source locator, evidence layer, uncertainty, confidence
   or typed unknown, translator/annotation standing, and transformation provenance.
   The issue summary is not a substitute for the supplied source.
4. **Extract relations without flattening.** Build the structural matrix with node,
   relation, cardinality, direction, flow, boundary/gate, transition implication,
   cross-coordinate correspondence, claim reference, and page reference. Preserve
   separate structure, flow, correspondence, function, boundary, transformation, and
   cycle projections. A missing relation is not a negative claim.
5. **Compare variants without reconciliation.** Compare only claims with compatible
   subjects and relation types. Record equivalent, distinct, or contradictory results;
   preserve both source claims and keep contradictions unresolved until evidence and
   an authorised reviewer settle them.
6. **Label candidates.** Distinguish explicit source statements from interpretation
   and architectural inference. A transition candidate names its enabling constraint
   and evidence. Do not encode supernatural language as a literal software capability.
7. **Validate and receipt.** Run the packet checks, then record what was verified,
   what was merely reported, contradictions, typed gaps, licensing questions, and the
   next bounded pass. Export only through an established target contract.

## Forward-motion discipline

- **Dory / Just Keep Swimming:** on a blocked page or path, preserve the current state,
  try a bounded alternate angle, and type the access gap. Local failure is not
  permission to guess or stop all other work.
- **Broken Arrow:** when evidence invalidates the approach, stop claiming the original
  trajectory is intact. Recalculate from the observed state; preserve the objective
  and the failed assumption.
- **Kyubi No Cutscene:** do not wait for a prescribed transition. Build the smallest
  evidenced bridge to the next state and continue, without inventing a source claim.

Bound recursion: each pass must add verified structure, reduce uncertainty, expose a
contradiction, or establish its stopping condition.

## Worked example

An issue summary reports three named gates, but the cited PDF is not in the workspace.
Record the issue as the source of the report, preserve the three names as unverified
targets, set PDF/page availability to `searched_no_match`/`unknown`, and create no
page-specific source claims. Add a receipt asking for the original PDF before the
next source-verification pass.

## Pressure tests

- Can every node, edge, and candidate be traced to a claim, transformation, source,
  and locator or typed gap?
- Can a reader distinguish the source's words, the translator's account, and our
  inference without relying on prose elsewhere?
- Are variant conflicts still visible, with no recency-based winner?
- Does the graph preserve multiple projections and directed flow?
- Would any derived material exceed the source license or attribution boundary?
- Does the packet merely offer future evidence, or is it falsely treated as target
  authority?

## Stop conditions

- The source artifact is missing or unreadable but a claim is being labelled
  source-verified.
- A contradiction is being silently selected, averaged, or rewritten.
- A source, translation, annotation, or inference is being collapsed into another.
- A metaphor or supernatural claim is being made into a literal software capability.
- The requested handoff would duplicate an existing Atlas/Swarm contract.
- Redistribution or licensing obligations are uncertain and source-derived material
  would be published without review.
