# Retained source: docs/holnaanata-transitionability-v0.2.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Transitionability v0.2

**Date:** 2026-09-18  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataTransitionability/v0.2`

## Purpose

Deepen the semantic-engineering layer from simple reachability into measurable transitionability without turning the measure into psychology, preference, authority, probability or metaphysics.

The core question is narrow:

> **Given an explicitly declared event possibility-space and an explicitly declared context field, how much movement remains available?**

## Transitionability

For a declared candidate set:

`transitionability = reachable candidates / total declared candidates`

This is computed globally and per actor.

It means only:

- how much of the declared possibility-space remains reachable inside the current model.

It does not mean:

- freedom in a philosophical sense;
- competence;
- desire;
- moral worth;
- authority;
- probability of action;
- actual future behavior.

## Context perturbation

Two context fields can be compared without rewriting either one.

The perturbation receipt records:

- reachable count before;
- reachable count after;
- gained possibilities;
- lost possibilities;
- retained possibilities;
- symmetric difference;
- normalized difference.

This gives an explicit measure of how strongly a changed context reshapes the currently modeled event-space.

## Constraint-candidate matrix

The matrix exposes the declared relationship between every constraint and candidate event.

For each pair it records only:

- whether that hard constraint eliminates the candidate;
- whether that soft constraint adds modeled pressure.

The matrix is deliberately inspectable so a surprising convergence can be traced back to declared constraints rather than hidden narrative assumptions.

## Structural attractor

A **structural attractor** in this contract has an intentionally narrow meaning:

> an event possibility that remains reachable across more of the declared context scenarios than its alternatives.

For candidate `e` across scenarios `S`:

`persistence(e) = reachable scenarios / declared scenarios`

The name does not imply:

- physical attraction;
- probability;
- inevitability;
- preference;
- desire;
- hidden motive;
- causal proof.

It is a cross-scenario structural persistence measure.

## Snow / bluff example

A toy set may contain:

- waterhole;
- bluff;
- cave;
- ridge.

Across ordinary conditions, snow, and snow-plus-cave-collapse scenarios, the bluff may remain reachable in every declared scenario while other options disappear under one or more constraint fields.

The computational result is:

`bluff persistence = 1.0`

That means only:

> **within those explicitly declared scenarios and candidate definitions, bluff remained reachable every time.**

It does not establish that a real horse, person, organisation or model must select it.

## Relationship to agency engineering

Transitionability measures the size and shape of the modeled reachable event-space.

Agency engineering remains separate:

`reachable possibility != selected possibility`

and:

`selected possibility != authorised transition`

and:

`authorised transition != occurred event`

and:

`occurred event != successful outcome`

Preserving those gaps is part of the architecture, not missing implementation.

## Research value

This layer creates a falsifiable surface for claims that previously existed only as narrative phrases such as:

- "hardship narrows the available moves";
- "the snow sends everything toward the bluff";
- "a static state has low transitionability";
- "new capability opens more reachable states";
- "context changes what an agent can meaningfully do next".

Each claim can now be decomposed into:

1. declared candidate events;
2. declared context constraints;
3. reachable-set projection;
4. optional per-actor transitionability;
5. optional scenario perturbation;
6. optional structural-persistence comparison.

If the result depends entirely on hand-picked candidates or constraints, that weakness remains visible in the model rather than being hidden in prose.

## Next falsification targets

1. **Candidate-set sensitivity:** add or remove plausible event candidates and measure whether the conclusion survives.
2. **Constraint sensitivity:** perturb strength, hard/soft standing and match scope.
3. **Independent encoding:** have another implementation reconstruct equivalent results from HSN.
4. **Control scenarios:** test unrelated domains to see whether "structural attractor" becomes trivially easy to manufacture.
5. **Observed-outcome comparison:** where real event records exist, compare modeled reachability with later occurrence without converting correlation into causal proof.


