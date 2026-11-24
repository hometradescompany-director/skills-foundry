# Retained source: docs/holnaanata-fidelity-contract-v1.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Fidelity Contracts v1

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataFidelityContract/v1`

## Purpose

Make projection/compression loss explicit.

A smaller representation does not pass merely because it is smaller. It passes only when its declared invariants survive and every observed loss is accounted for.

## Fidelity contract

A fidelity contract names:

- source references;
- projection identity;
- required invariants;
- permitted loss;
- forbidden loss;
- provenance.

The contract itself may not declare the same invariant both required and lossy, or both forbidden and permitted.

## Evaluation

A projection is evaluated against:

- preserved invariants;
- observed losses.

The receipt reports:

- missing required invariants;
- undeclared loss;
- forbidden loss observed;
- final satisfaction state.

Every receipt also preserves:

- `authorityGranted: false`
- `truthClaimed: false`

Passing fidelity means only that the projection met its declared preservation/loss contract.

## Why this matters

HOLNAANATA increasingly supports multiple projections over one retained event field.

Without an explicit fidelity contract, a projection can become visually convenient while silently losing the exact semantics needed for later reconstruction.

This layer makes the question operational:

> **What was the projection allowed to forget, and what was it required never to lose?**

## Relationship to HSN

HSN already provides deterministic serialization of HIR.

Fidelity contracts do not create another serialization format or truth store.

They govern the semantic standing of a transformation/projection around that substrate.

## Relationship to fixed-point basins

A terminal-only basin projection may intentionally discard seed or intermediate signals.

That is legitimate only when the loss is declared.

For example:

- required: terminal signal identity, provenance, scenario identity;
- permitted loss: intermediate model signals;
- forbidden loss: authority, uncertainty standing.

The terminal projection can then be evaluated rather than treated as automatically equivalent to the full retained basin.

## Historical lineage

Skills Foundry PR #30 introduced the early invariant:

> required invariant cannot also be declared lost.

v1 preserves that idea while adding source/projection identity, forbidden loss, undeclared-loss detection and an explicit evaluation receipt.

## Invariant

> **Compression is only a saving when the semantics you promised to preserve still survive.**


