# Retained source: docs/holnaanata-terminal-basins-v1.1.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Terminal Basin Projection v1.1

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataTerminalBasins/v1.1`

## Purpose

Project fixed-point scenarios into a deliberately lossy terminal-only view while preserving an explicit fidelity receipt for what survived and what was discarded.

The governing idea is:

`full fixed-point signal set -> terminal-only projection + fidelity receipt`

The full source remains recoverable elsewhere. This projection never replaces it.

## Terminal signal

Within one declared cascade scenario, a terminal signal is a signal present in the final modeled signal set that is not used as an input to any declared rule in that scenario.

This is a graph-local definition.

It does not imply:

- final truth;
- ultimate cause;
- semantic importance;
- physical equilibrium;
- preferred outcome.

## Why this projection exists

Full fixed-point basin identity retains seed and intermediate signal identities.

That is useful for provenance, but it can prevent two scenarios from being recognized as sharing the same terminal outcome shape.

v1.1 therefore permits a second projection:

`different retained histories -> same terminal signal set`

but only with declared loss.

## Fidelity requirements

Each terminal projection is evaluated through `HolnaanataFidelityContract/v1`.

Typical preserved invariants include:

- scenario identity;
- halt standing;
- fixed-point standing;
- terminal signal identity;
- authority standing;
- causal standing.

Typical permitted losses include:

- seed signal identity;
- intermediate signal identity.

A projection that loses undeclared or forbidden semantics remains inspectable but fails fidelity.

## Important distinction

A fidelity-passing terminal projection means only:

> the declared invariants survived and the declared losses were respected.

It does not mean:

- the compressed view is a new source of truth;
- the histories were equivalent;
- the scenarios had the same causes;
- the basin is desirable;
- the basin is stable outside the declared model.

## Unresolved scenarios

Cycle, max-depth and max-signals halts remain unresolved.

They are not silently promoted into fixed-point terminal basins.

## Relationship to full basins

The two views coexist:

### Full basin

Preserves complete retained signal identity.

Useful for:

- reconstruction;
- provenance;
- path-sensitive comparison.

### Terminal basin

Preserves terminal signal identity under explicit fidelity loss.

Useful for:

- comparing outcome shape;
- identifying convergence hidden by different retained histories;
- controlled semantic compression.

Neither view is sovereign.

## Invariant

> **A projection may forget only what its fidelity contract explicitly permits it to forget.**


