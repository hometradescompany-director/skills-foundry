# HOLONATA Semantic Bootstrapper Experiment v0.1

**Branch:** `experiment/holonata-semantic-bootstrapper-v0-1`  
**Status:** isolated research branch / falsification surface  
**Merge standing:** not merge-ready by default  
**Purpose:** test the missing bridge between repeated semantic structure and trustworthy compression without turning the whole Swarm into a test harness.

## Why this branch exists

Holoñata already has:

- HIR semantic representation;
- HSN deterministic serialization;
- HSL stable semantic addresses;
- reconstruction and fidelity contracts;
- corpus compression accounting;
- recursive semantic grammar extraction.

What is still missing is the **bootstrap loop** that decides which recurring semantic structures are worth promoting into reusable addressed units, how those units are challenged for decomposability, and how the resulting dictionary is allowed to evolve without pretending that recurrence equals truth.

This branch isolates that problem.

The governing loop is:

```text
retained semantic corpus
  -> recurrence discovery
  -> candidate semantic units
  -> adversarial factorisation attempts
  -> composite / unresolved / candidate-prime standing
  -> candidate stable addresses
  -> re-encode corpus
  -> reconstruct
  -> measure fidelity + economics
  -> expose larger recurring structures
  -> repeat
```

No step grants authority. No failed decomposition proves mathematical irreducibility.

## The blanks this experiment fills

### 1. Unit of analysis

A candidate is a bounded semantic value with:

- stable candidate identity;
- retained source references;
- support / recurrence count;
- explicit context;
- an optional proposed semantic address.

Surface wording is not the identity test.

### 2. Declared algebra

Irreducibility is meaningless without saying what counts as composition.

Every prime challenge therefore declares:

- **context / lens**;
- **composition rule**;
- **loss policy**;
- **protocol generation**;
- **required semantic invariants**.

Working notation:

```text
Prime(S | C, x, L, V)
```

where:

- `S` = semantic candidate;
- `C` = context / lens;
- `x` = declared composition rule;
- `L` = allowed information loss;
- `V` = protocol / dictionary generation.

The notation is a research shorthand, not a theorem.

### 3. Factorisation test

A candidate is **composite** when at least one declared factorisation reconstructs the candidate under the current algebra while preserving the required invariants and respecting the declared loss policy.

The identity of the proposer is provenance only. It does not alter semantic equivalence.

### 4. Candidate semantic prime

A candidate may be labelled **candidate-prime** only when:

- no admissible factorisation has been found;
- a configured minimum number of distinct adversarial decompositions has failed;
- the context, algebra, loss policy and protocol generation are recorded.

This standing is provisional.

```text
candidate-prime != mathematical proof of irreducibility
```

A later protocol generation may discover a valid factorisation and move the same candidate from candidate-prime to composite without rewriting the older receipt.

### 5. Multiple valid decompositions

Semantic factorisation is not assumed to have unique prime factorisation.

If several decompositions reconstruct the same semantic candidate under the same declared rules, all valid decompositions remain visible.

The experiment must not silently choose one merely because it is cheaper, prettier or proposed first.

### 6. Stable-address promotion

A candidate may carry a proposed HSL-style semantic address, but the bootstrapper does not ratify that address.

Address ratification remains a separate governance / dictionary event.

This keeps:

```text
discovery != naming != authority
```

### 7. Rolling dictionary evolution

The dictionary is allowed to evolve by generation.

A unit that is irreducible under `V3` may be decomposable under `V7`.

Historical receipts remain addressable. New generations supersede projections rather than rewriting the old test.

### 8. Compression accounting

A semantic dictionary only earns its keep if reconstruction and fidelity survive.

Every serious run must compare at least:

- repeated full snapshots;
- ordinary structural diffs;
- Holoñata semantic deltas;
- recursive semantic grammar;
- bootstrapper-addressed representation;
- general-purpose compression where practical;
- tokenizer-specific counts where practical.

Cold-start dictionary cost must remain visible beside amortized cost.

## The 128 question

The current Holoñata semantic grammar compiler already defaults to a `maxRules` budget of **128**.

That is an implementation parameter, not evidence that 128 is a natural semantic constant.

This experiment should deliberately sweep around it instead of worshipping it:

```text
32 -> 64 -> 96 -> 128 -> 192 -> 256 -> 512
```

For each budget, record:

- selected rule count;
- dictionary bytes;
- encoded corpus bytes;
- token counts where available;
- exact reconstruction;
- invariant survival;
- cold-start cost;
- amortized cost;
- cross-corpus stability;
- dictionary churn between generations.

If 128 repeatedly emerges as a useful knee in the curve, that becomes evidence. If it does not, the number gets no special treatment.

## Experimental sequence

### Gate A: hand-adjudicated gold corpus

Start small enough that a human can inspect every candidate and every accepted factorisation.

Required outcome: the bootstrapper may say **no**.

### Gate B: deterministic recurrence quarry

Feed the existing recursive semantic grammar output into the candidate surface.

Required outcome: repeated syntax must not automatically become semantic identity.

### Gate C: adversarial decomposition

Use multiple independent decomposition strategies.

LLMs may propose and attack decompositions, but model failure to find a decomposition is not proof.

Required outcome: proposer identity is retained as provenance but ignored by the semantic equivalence test.

### Gate D: address candidates

Only candidates that survive the prior gates may propose stable semantic addresses.

Required outcome: the bootstrapper itself cannot ratify its own names.

### Gate E: re-encode and reconstruct

Re-encode the same retained corpus with the candidate dictionary.

Required outcome: exact reconstruction or explicitly declared bounded loss.

### Gate F: delayed / foreign reconstruction

A separate implementation or later run receives the protocol, dictionary and encoded corpus without hidden conversation state.

Required outcome: equivalent reconstruction and invariant scoring.

### Gate G: cross-corpus transfer

Test on material not used to discover the dictionary.

Required outcome: compression benefits that disappear outside the training quarry are reported as overfit rather than success.

## Stop conditions

Stop or roll back a candidate generation when any of these appear:

- semantic invariant loss;
- authority or provenance collapse;
- dictionary growth faster than savings;
- unstable addresses for equivalent structure;
- dependence on one model's hidden prior;
- repeated near-duplicate merges that erase meaningful distinctions;
- inability to reconstruct under bounded resources;
- cold-start economics that never recover under legitimate reuse;
- benchmark gains that vanish on held-out corpora.

## What v0.1 code does

The executable slice on this branch does **not** attempt to discover universal semantic primes.

It only evaluates declared factorisation attempts and emits a bounded receipt with one of three standings:

- `composite`;
- `unresolved`;
- `candidate-prime`.

It also preserves these hard negatives:

- `mathematicalProof: false`;
- `uniqueFactorizationClaimed: false`;
- `addressRatified: false`;
- `authorityGranted: false`;
- `truthClaimed: false`.

That is enough to test the state machine before building a larger discovery engine around it.

## Success criterion for this branch

This branch succeeds if it gives Holoñata a falsifiable, versioned bridge from:

```text
recurrence
```

to:

```text
candidate reusable semantic structure
```

without smuggling in:

```text
recurrence -> truth
failed search -> proof
name -> authority
compression -> semantic validity
```

The next branch should only deepen discovery once this receipt model survives its own tests.
