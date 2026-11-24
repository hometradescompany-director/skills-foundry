---
name: conflict-ledger-curator
description: Use when explicit claims about the same target disagree and both histories must remain inspectable.
---

# Conflict Ledger Curator

Conflict detection proposes review; resolution changes the projection without deleting claims.

## Standing and dependencies

Version 0.1.0, derived procedure candidate. Source doctrine retains its own standing; this skill does not ratify or activate it. Requires attributable source records and explicit model inputs. Read references/source.md for the retained derivation source. Any source runtime remains optional; this skill may produce an inspectable manual receipt.

## Hard rules

- Conflict detection proposes review; resolution changes the projection without deleting claims.
- Preserve source identities, evidence standing and historical inputs; append decisions rather than rewriting history.
- Return unresolved inputs explicitly. Interpretation and modeled receipts do not prove external occurrence or grant authority.

## Decision order

1. Record target, predicate, value, standing, source, observation time and provenance for each claim.
2. Flag same-target/same-predicate/different-value pairs as candidate conflicts; inspect context and time before judging.
3. Record conflict kind, claim refs, opened time and review provenance.
4. Append a resolution: left-governs, right-governs, both-contextual, superseded-by or unresolved-after-review. Require a named successor for supersession.
5. Return current projection and both recoverable historical claim refs. A detector chooses no winner and grants no truth or authority.

## Output contract

Return the bounded input field, evidence references, decisions in the order above, findings with their standing, unresolved inputs, stop reason and next permissible bounded step. Include every domain-specific field named in the decision order. Keep source facts distinct from derived interpretation.

## Worked example

East and West placements for the same diagram feature open a conflict. Distinct source editions may justify both-contextual; keep both claims.

## Pressure test

May the tidy diagram silently replace the untidy source? No.

Challenge: Delete the losing claim during resolution.

Expected: Append review standing while retaining both original claims.

## Stop conditions

Stop forced resolution without attributable review or a named superseding claim.

Neighboring task: Recover an inaccessible source file. belongs to corpus-extractor.

