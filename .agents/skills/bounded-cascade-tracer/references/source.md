# Retained source: docs/holnaanata-cascade-v0.8.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Bounded Cascade v0.8

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataCascade/v0.8`

## Purpose

Represent bounded semantic propagation and feedback loops without turning a modeled consequence into an observed event.

The core sequence is:

`seed signal -> declared propagation rule -> derived signal -> further declared rules -> fixed point / cycle / bound`

## Signals

Signals may represent:

- source events;
- context changes;
- capability changes;
- generic model signals.

Each signal carries:

- standing;
- source reference;
- provenance.

Supported standings:

- `observed`
- `declared`
- `derived`
- `hypothesis`

A derived or hypothetical signal remains exactly that. It is not promoted into an observed event merely because the cascade engine propagated it.

## Rules

A rule names:

- one input signal;
- one output signal;
- provenance.

The engine applies only explicitly declared rules. It does not infer semantic causation from adjacency, timing, correlation, or shared actors.

## Bounds

Every simulation requires:

- `maxDepth`
- `maxSignals`

The engine may halt because it reaches:

- a fixed point;
- a repeated-signal cycle;
- maximum depth;
- maximum signal count.

This prevents a semantic feedback model from expanding without a declared resource boundary.

## Cycle handling

A repeated signal is recorded rather than duplicated indefinitely.

The receipt preserves:

- which signal repeated;
- which rule produced the repeat;
- depth;
- final signal set;
- halt reason.

A detected cycle means only that the declared rule graph recurred onto an already represented signal identity.

It does not mean the underlying world will oscillate forever.

## Standing boundaries

Every cascade receipt preserves:

- `authorityGranted: false`
- `occurrenceClaimed: false`
- `causalProofClaimed: false`

So:

`modeled propagation != authority`

`modeled propagation != event occurrence`

`cycle in rule graph != proven causal loop in reality`

## Relationship to coupled fields

Coupled fields model one explicit cross-actor context mutation.

Bounded cascade models what happens when multiple such modeled consequences can feed into further declared semantic rules.

The architecture therefore deepens from:

`A event -> B context`

into:

`A signal -> B field signal -> A/C/... model signals -> bounded closure`

without granting any derived signal the standing of an observed event.

## Next deepening

1. cascade cost accounting;
2. information gain per propagation step;
3. orbiting / gravity-well detection over repeated semantic states;
4. stable fixed-point comparison across perturbations;
5. explicit wake conditions for paused cascades;
6. coupling with evidence freshness and warrant-to-continue.


