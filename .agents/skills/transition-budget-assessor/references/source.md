# Retained source: docs/holnaanata-transition-cost-v0.3.md

Snapshot: 06988a9928d4947ca4e61bfe8b53445696e9774e

# HOLNAANATA Transition Cost and Agency Optionality v0.3

**Date:** 2026-09-19  
**Repository:** Skills Foundry  
**Status:** bounded experimental architecture  
**Contract:** `HolnaanataTransitionCost/v0.3`

## Purpose

Deepen transitionability by distinguishing:

- what is reachable;
- what an actor can afford inside an explicit transition budget;
- and how much modeled optionality remains after both context and budget are applied.

The core sequence is:

`candidate events -> context reachability -> explicit cost model -> budget admissibility -> agency optionality`

## Cost dimensions

v0.3 supports declared non-negative costs across:

- time;
- energy;
- money;
- risk;
- information;
- coordination.

These are model dimensions, not universal units. A domain may choose to leave dimensions unspecified rather than invent values.

## Weighted cost

A caller may apply explicit non-negative weights to declared cost dimensions.

Weighted cost is an accounting projection only.

It does not mean:

- utility;
- preference;
- optimality;
- recommendation;
- moral value;
- authority;
- probability of success.

## Transition budget

A budget gives an actor explicit upper bounds on one or more cost dimensions.

A candidate is budget-admissible only when every declared bounded dimension remains within the explicit limit.

Budget admissibility does not restore an event already eliminated by context.

That gives the ordering:

`context reachability first -> budget admissibility second`

not:

`budget capacity -> magical reachability`

## Agency optionality

For one actor:

`optionality = admissible reachable candidates / reachable candidates`

This measures only how many currently reachable modeled moves remain within the declared budget.

It does not mean:

- freedom in a philosophical sense;
- quality of life;
- desire;
- competence;
- recommendation;
- authority;
- occurrence.

## Separation invariants

The implementation keeps these distinctions explicit:

`reachable != affordable`

`affordable != selected`

`selected != authorised`

`authorised != occurred`

`occurred != succeeded`

This pass is useful precisely because it makes those missing arrows visible instead of silently flattening them.

## Research direction

The next deeper questions include:

1. whether one transition changes the later cost surface;
2. path dependence, where two actors in the same visible state may inherit different future costs from different histories;
3. hysteresis, where removing a prior constraint does not restore the original reachable or affordable set;
4. cost transfer across parent / subsidiary / sibling context boundaries;
5. endogenous capability acquisition, where paying one cost expands later transitionability.


