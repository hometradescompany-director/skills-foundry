# Holoñata Compression Economics v0.2

Status: executable falsification layer.

## Ownership

This module owns measurement of a candidate semantic representation against repeated full snapshots. It does not own source truth, authority, provenance, or event history. Those remain in Atlas and the source event field.

## What it knows

It accepts bounded snapshots, a fidelity contract, optional shared overhead, and reconstruction limits.

## What it emits

It emits a measurement receipt containing baseline bytes, candidate bytes, shared overhead, reconstructed bytes, net savings, compression ratio, exact-reconstruction status, fidelity evaluation, and a descriptive winner for the measured byte accounting only.

## Relationships

It depends on the existing Holoñata reconstruction and fidelity-contract modules. It does not create a parallel semantic store.

## v0.2 invariant

A candidate may be smaller and still fail Holoñata.

The measured representation is only acceptable when:

1. every target snapshot reconstructs exactly under the bounded reconstruction contract;
2. the declared fidelity contract passes;
3. shared dictionary / contract overhead is included;
4. byte savings are reported separately from semantic validity;
5. the receipt grants neither authority nor truth.

## Why explicit deletion matters

A delta chain that can assign but cannot delete is not a general state-transition encoding. v0.2 adds explicit `unset` semantics, rejects ambiguous assign-and-unset operations, and keeps reconstruction bounded by depth, record and byte limits.

## Current scope

This benchmark intentionally measures serialized JSON bytes, not tokens, latency, CPU, peak memory, or model-prior dependence yet. Those remain required before any strong Pied-Piper-style claim is justified.

The next experimental rung is a corpus harness that compares:

- repeated snapshots;
- ordinary structural diffs;
- Holoñata semantic deltas;
- shared grammar / dictionary forms;

under cold-start and amortized accounting, with invariant-by-invariant reconstruction scoring.
