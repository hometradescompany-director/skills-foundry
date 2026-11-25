import { describe, expect, test } from 'bun:test';
import { addIdentity, createHIR } from '../../src/lib/holonata/hir';
import {
  recordHolonFission,
  recordHolonFusion,
} from '../../src/lib/holonata/holon-transformation';
import {
  composeTransformationQueries,
  equalTimeBoundaryAlternatives,
  transformationFieldSnapshotAtEvent,
  transformationFieldSnapshotAtTime,
} from '../../src/lib/holonata/field-reconstruction';

const fixture = () => {
  let doc = createHIR('snapshot-fixture');
  for (const id of ['a', 'b', 'c']) {
    doc = addIdentity(doc, { id, kind: 'agent' });
  }

  const first = recordHolonFusion(doc, {
    id: 'event:fuse-ab',
    at: '2026-09-20T10:00:00+10:00',
    standing: 'observed',
    provenanceId: 'prov:fuse-ab',
    provenanceSource: 'fixture://fuse-ab',
    declaredLoss: [],
    sourceRefs: ['a', 'b'],
    output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
  });

  const second = recordHolonFusion(first.document, {
    id: 'event:fuse-abc',
    at: '2026-09-20T10:05:00+10:00',
    standing: 'observed',
    provenanceId: 'prov:fuse-abc',
    provenanceSource: 'fixture://fuse-abc',
    declaredLoss: ['temporary-order'],
    sourceRefs: ['ab', 'c'],
    output: { mode: 'create', identity: { id: 'abc', kind: 'composite' } },
  });

  return recordHolonFission(second.document, {
    id: 'event:split-abc',
    at: '2026-09-20T10:10:00+10:00',
    standing: 'observed',
    provenanceId: 'prov:split-abc',
    provenanceSource: 'fixture://split-abc',
    declaredLoss: [],
    sourceRef: 'abc',
    outputs: [
      { mode: 'reuse', identity: { id: 'ab', kind: 'composite' } },
      { mode: 'reuse', identity: { id: 'c', kind: 'agent' } },
    ],
  }).document;
};

describe('Holoñata field reconstruction', () => {
  test('query composition intersects filters instead of widening them', () => {
    const receipt = composeTransformationQueries([
      {
        kinds: ['fusion', 'fission'],
        standing: ['observed'],
        from: '2026-09-20T09:00:00+10:00',
        lossMode: 'any',
      },
      {
        kinds: ['fusion'],
        standing: ['observed', 'declared'],
        from: '2026-09-20T09:30:00+10:00',
        to: '2026-09-20T11:00:00+10:00',
        lossMode: 'lossless-only',
      },
    ]);

    expect(receipt.composed.kinds).toEqual(['fusion']);
    expect(receipt.composed.standing).toEqual(['observed']);
    expect(receipt.composed.from).toBe('2026-09-20T09:30:00+10:00');
    expect(receipt.composed.to).toBe('2026-09-20T11:00:00+10:00');
    expect(receipt.composed.lossMode).toBe('lossless-only');
  });

  test('time-window composition compares instants rather than raw offset strings', () => {
    const receipt = composeTransformationQueries([
      {
        from: '2026-09-20T10:00:00+10:00',
        to: '2026-09-20T12:00:00+10:00',
      },
      {
        from: '2026-09-20T00:30:00Z',
        to: '2026-09-20T01:30:00Z',
      },
    ]);

    expect(Date.parse(receipt.composed.from!)).toBe(
      Date.parse('2026-09-20T00:30:00Z'),
    );
    expect(Date.parse(receipt.composed.to!)).toBe(
      Date.parse('2026-09-20T01:30:00Z'),
    );
  });

  test('conflicting binary filters fail closed', () => {
    expect(() =>
      composeTransformationQueries([
        { lossMode: 'lossless-only' },
        { lossMode: 'lossy-only' },
      ]),
    ).toThrow('incompatible lossMode query intersection');
  });

  test('snapshot at time reconstructs only transformations at or before the cut', () => {
    const receipt = transformationFieldSnapshotAtTime(
      fixture(),
      ['a', 'b', 'c'],
      '2026-09-20T10:06:00+10:00',
    );

    expect(receipt.includedEventRefs).toEqual([
      'event:fuse-ab',
      'event:fuse-abc',
    ]);
    expect(receipt.excludedFutureEventRefs).toEqual(['event:split-abc']);
    expect(receipt.boundaryRefs).toEqual(['abc']);
    expect(receipt.applicable).toBe(true);
    expect(receipt.authorityGranted).toBe(false);
  });

  test('snapshot before an event stops strictly before its event-time cut', () => {
    const receipt = transformationFieldSnapshotAtEvent(
      fixture(),
      ['a', 'b', 'c'],
      'event:fuse-abc',
      'before',
    );

    expect(receipt.cut.mode).toBe('event-before');
    expect(receipt.includedEventRefs).toEqual(['event:fuse-ab']);
    expect(receipt.boundaryRefs).toEqual(['ab', 'c']);
  });

  test('snapshot after an event includes the event and later events remain excluded', () => {
    const receipt = transformationFieldSnapshotAtEvent(
      fixture(),
      ['a', 'b', 'c'],
      'event:fuse-abc',
      'after',
    );

    expect(receipt.cut.mode).toBe('event-after');
    expect(receipt.includedEventRefs).toEqual([
      'event:fuse-ab',
      'event:fuse-abc',
    ]);
    expect(receipt.boundaryRefs).toEqual(['abc']);
    expect(receipt.excludedFutureEventRefs).toEqual(['event:split-abc']);
  });

  test('event cuts expose equal-time ambiguity instead of inventing an order', () => {
    let doc = createHIR('ambiguous-cut');
    for (const id of ['a', 'b', 'c', 'd']) {
      doc = addIdentity(doc, { id, kind: 'agent' });
    }

    const left = recordHolonFusion(doc, {
      id: 'event:left',
      at: '2026-09-20T10:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:left',
      provenanceSource: 'fixture://left',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });
    const right = recordHolonFusion(left.document, {
      id: 'event:right',
      at: '2026-09-20T10:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:right',
      provenanceSource: 'fixture://right',
      declaredLoss: [],
      sourceRefs: ['c', 'd'],
      output: { mode: 'create', identity: { id: 'cd', kind: 'composite' } },
    });

    const before = transformationFieldSnapshotAtEvent(
      right.document,
      ['a', 'b', 'c', 'd'],
      'event:left',
      'before',
    );
    const after = transformationFieldSnapshotAtEvent(
      right.document,
      ['a', 'b', 'c', 'd'],
      'event:left',
      'after',
    );

    expect(before.includedEventRefs).toEqual([]);
    expect(before.ambiguousTimestampGroups).toEqual([
      ['event:left', 'event:right'],
    ]);
    expect(after.includedEventRefs).toEqual(['event:left', 'event:right']);
    expect(after.boundaryRefs).toEqual(['ab', 'cd']);
    expect(after.boundaryDeterministic).toBe(true);
    expect(after.ambiguityAlternatives[0]?.possibleBoundaryRefs).toEqual([
      ['ab', 'cd'],
    ]);
  });

  test('equal-time dependent transformations expose multiple possible boundaries or failed orderings', () => {
    let doc = createHIR('order-sensitive-cut');
    for (const id of ['a', 'b', 'c']) {
      doc = addIdentity(doc, { id, kind: 'agent' });
    }

    const first = recordHolonFusion(doc, {
      id: 'event:fuse-ab',
      at: '2026-09-20T10:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });
    const second = recordHolonFusion(first.document, {
      id: 'event:fuse-abc',
      at: '2026-09-20T10:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-abc',
      provenanceSource: 'fixture://fuse-abc',
      declaredLoss: [],
      sourceRefs: ['ab', 'c'],
      output: { mode: 'create', identity: { id: 'abc', kind: 'composite' } },
    });

    const alternatives = equalTimeBoundaryAlternatives(
      second.document,
      ['a', 'b', 'c'],
      '2026-09-20T10:00:00+10:00',
      ['event:fuse-ab', 'event:fuse-abc'],
    );

    expect(alternatives.permutationCount).toBe(2);
    expect(alternatives.possibleBoundaryRefs).toEqual([['abc']]);
    expect(alternatives.deterministic).toBe(true);
  });
});
