---
name: coupled-field-reviewer
description: Use when one actor's event may change another actor's constraints or available moves across a shared boundary.
---

# Coupled Field Reviewer

Cross-actor effects require explicit coupling rules, not co-occurrence.

## Standing and dependencies

Version 0.1.0, derived procedure candidate. Source doctrine retains its own standing; this skill does not ratify or activate it. Requires attributable source records and explicit model inputs. Read references/source.md for the retained derivation source. Any source runtime remains optional; this skill may produce an inspectable manual receipt.

## Hard rules

- Cross-actor effects require explicit coupling rules, not co-occurrence.
- Preserve source identities, evidence standing and historical inputs; append decisions rather than rewriting history.
- Return unresolved inputs explicitly. Interpretation and modeled receipts do not prove external occurrence or grant authority.

## Decision order

1. Name source actor/event, target actor/context, effect, constraint identity, rule standing and provenance.
2. Check that the named source event is present in the supplied source event set.
3. Project the target candidate field before coupling; apply only declared add/remove-constraint effects.
4. Project it afterward and record gained/lost/retained moves plus the applied rule references.
5. Preserve declared, observed, tested or hypothesis standing. Report no target occurrence, permission transfer or causal proof from this projection.

## Output contract

Return the bounded input field, evidence references, decisions in the order above, findings with their standing, unresolved inputs, stop reason and next permissible bounded step. Include every domain-specific field named in the decision order. Keep source facts distinct from derived interpretation.

## Worked example

A's observed lock event triggers a declared rule adding B's unavailable-resource constraint. B loses a candidate; no B action is recorded.

## Pressure test

Does an observed A event mean B acted? No.

Challenge: Treat changed B reachability as an observed B action.

Expected: Emit a before/after field projection and preserve occurrence uncertainty.

## Stop conditions

Stop applying absent-source-event rules or rules with unnamed targets; report them as unresolved.

Neighboring task: Infer causal influence from temporal coincidence. belongs to causal-hypothesis-designer.

