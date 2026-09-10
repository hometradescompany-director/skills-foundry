---
name: epistemic-reviewer
description: Review whether a claim is actually supported before acting on it or reporting it as done. Use when reporting completion, when a plan or UI suggests something exists, when a search returns nothing, or when two sources disagree.
---

# Epistemic Reviewer

Most false statements in software are not lies. They are claims that outran their
evidence — a plan mistaken for an implementation, a rendered screen mistaken for a
working backend, an empty search mistaken for absence.

Review the claim, not the intention.

## Hard rules

Each of these is a specific, common error, not general caution.

- **Unknown stays unknown.** A gap is filled by evidence or it stays a gap.
- **Intent does not prove state.** "We decided to add validation" is not "validation
  exists".
- **A UI rendering does not prove backend state.** A form that submits without error
  proves the form submitted.
- **A generated plan does not prove implementation.** Neither does a diff that was
  written but never run.
- **A retrieval miss does not prove non-existence.** It proves this search, with
  these terms, found nothing.
- **Passing tests prove what they assert**, and nothing adjacent.
- **Contradictions stay visible** until reconciled by something that can actually
  settle them.
- **Exit code 0 with error text in the output is a failure.**

## Claim maturity

Assign every consequential claim a standing, and carry it wherever the claim goes:

| Standing | Basis | Safe to act on |
| --- | --- | --- |
| `verified` | Directly observed after the change, by a check that would have failed otherwise | Yes |
| `asserted` | Stated by a source with authority, not independently checked | With the source named |
| `inferred` | Concluded from other facts | Only where being wrong is cheap |
| `intended` | Planned or requested; not built | No |
| `unverified` | Built but never exercised | No |
| `contradicted` | Sources disagree | No — reconcile first |
| `unknown` | No basis | No |

The most dangerous standing is `unverified`, because it feels like `verified` to the
person who just did the work.

## Procedure

1. **Isolate the claim.** One sentence, no hedging, no compound claims. "The export
   button works" is three claims.
2. **Name the evidence** that would make it `verified`, before looking. This prevents
   accepting whatever evidence happens to be nearby.
3. **Check whether that evidence exists.** Not similar evidence. That evidence.
4. **Assign the standing** honestly.
5. **Check the negative case.** Would the evidence you have also appear if the claim
   were false? If yes, it is not evidence.
6. **Type any absence** rather than resolving it (`not_searched`,
   `searched_no_match`, `inaccessible`).
7. **Report the standing with the claim**, in the same sentence, whenever it is below
   `verified`.

## The verification asymmetry

To claim something works, exercise the path that would fail if it did not.

- Backend behaviour: call it and read the result, or read the stored row.
- UI behaviour: drive it and observe the outcome, not the render.
- A fix: reproduce the original failure first, then show it gone.
- Absence: state the search performed — the terms, the scope — so the reader can
  judge the miss. "No `priority` column found" is weak; "no match for
  `priority|urgency|severity` across `supabase/migrations/`" is checkable.

## Worked example

*Situation: an agent reports "user profiles now save correctly."*

1. **Isolate.** Three claims: the form submits; the write reaches the database; the
   saved value is read back on reload.
2. **Required evidence.** A row in the profiles table with the new value, observed
   after a submit.
3. **Available evidence.** A screenshot of a success toast.
4. **Negative check.** Would the toast appear if the write silently failed under a
   row-level-security denial? Yes — optimistic UI shows success on request
   dispatch. So the toast is not evidence of any of the three claims.
5. **Standing.** `unverified`.
6. **Action.** Query the row. If it is absent, the real claim is "the form submits
   and the write is denied" — a completely different bug from the one anyone was
   looking at.

## Pressure tests

- What observation would have changed the conclusion? If none, it was not a review.
- Is any part of the claim supported only by the fact that no error appeared?
- Is a plan, a diff, or a design document being cited as an implementation?
- Is an empty result being reported as "there is none"?
- Where two sources disagree, has one been chosen silently — by recency, by
  convenience, or by which was read first?
- Is a claim's standing being upgraded by repetition across a conversation?

## Stop conditions

- The claim is being reported as complete at standing `intended` or `unverified` —
  stop and either verify it or report the standing.
- Absence is being reported as non-existence without the search stated.
- A contradiction is about to be resolved by preference rather than evidence.
- The only available evidence is the absence of an error.
