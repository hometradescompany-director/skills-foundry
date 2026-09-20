import { describe, expect, test } from 'bun:test';
import { addIdentity, createHIR } from '../../src/lib/holonata/hir';
import {
  recordHolonFission,
  recordHolonFusion,
} from '../../src/lib/holonata/holon-transformation';
import {
  reconstructActiveBoundary,
  transformationFieldQuery,
} from '../../src/lib/holonata/transformation-field-query';

const fixture = () => {
  let doc = createHIR('query-fixture');
  for (const id of ['a', 'b', 'c', 'd']) {
    doc = addIdentity(doc, { id, kind: 'agent' });
  }

  const first = recordHolonFusion(doc, {
    id: 'event:fuse-ab',
    at: '2026-09-20T08:00:00+10:00',
    standing: 'observed',
    provenanceId: 'prov:fuse-ab',
    provenanceSource: 'fixture://fuse-ab',
    declaredLoss: [],
    sourceRefs: ['a', 'b'],
    output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
  });

  const second = recordHolonFusion(first.document, {
    id: 'event:fuse-cd',
    at: '2026-09-20T08:05:00+10:00',
    standing: 'declared',
    provenanceId: 'prov:fuse-cd',
    provenanceSource: 'fixture://fuse-cd',
    declaredLoss: ['temporary-order'],
    sourceRefs: ['c', 'd'],
    output: { mode: 'create', identity: { id: 'cd', kind: 'composite' } },
  });

  const third = recordHolonFusion(second.document, {
    id: 'event:fuse-all',
    at: '2026-09-20T08:10:00+10:00',
    standing: 'observed',
    provenanceId: 'prov:fuse-all',
    provenanceSource: 'fixture://fuse-all',
    declaredLoss: [],
    sourceRefs: ['ab', 'cd'],
    output: { mode: 'create', identity: { id: 'all', kind: 'composite' } },
  });

  return recordHolonFission(third.document, {
    id: 'event:split-all',
    at: '2026-09-20T08:15:00+10:00',
    standing: 'observed',
    provenanceId: 'prov:split-all',
    provenanceSource: 'fixture://split-all',
    declaredLoss: [],
    sourceRef: 'all',
    outputs: [
      { mode: 'reuse', identity: { id: 'ab', kind: 'composite' } },
      { mode: 'reuse', identity: { id: 'cd', kind: 'composite' } },
    ],
  }).document;
};

describe('Holoñata transformation field query', () => {
  test('filters by lineage root and preserves chronological ordering', () => {
    const receipt = transformationFieldQuery(fixture(), {
      sourceRef: 'a',
    });

    expect(receipt.matchedEventRefs).toEqual([
      'event:fuse-ab',
      'event:fuse-all',
      'event:split-all',
    ]);
    expect(receipt.lineage?.descendantRefs).toEqual([
      'ab',
      'all',
      'cd',
    ]);
    expect(receipt.chronologyComplete).toBe(true);
  });

  test('lineage query does not retroactively absorb earlier events touching identities that become descendants later', () => {
    const receipt = transformationFieldQuery(fixture(), {
      sourceRef: 'a',
    });

    expect(receipt.lineage?.descendantRefs).toContain('cd');
    expect(receipt.matchedEventRefs).not.toContain('event:fuse-cd');
    expect(receipt.matchedEventRefs).toEqual([
      'event:fuse-ab',
      'event:fuse-all',
      'event:split-all',
    ]);
  });

  test('filters lossless and lossy transformation subsets independently', () => {
    const lossless = transformationFieldQuery(fixture(), {
      lossMode: 'lossless-only',
    });
    const lossy = transformationFieldQuery(fixture(), {
      lossMode: 'lossy-only',
    });

    expect(lossless.matchedEventRefs).toEqual([
      'event:fuse-ab',
      'event:fuse-all',
      'event:split-all',
    ]);
    expect(lossy.matchedEventRefs).toEqual(['event:fuse-cd']);
  });

  test('filters by event standing and time window', () => {
    const receipt = transformationFieldQuery(fixture(), {
      standing: ['observed'],
      from: '2026-09-20T08:09:00+10:00',
      to: '2026-09-20T08:16:00+10:00',
    });

    expect(receipt.matchedEventRefs).toEqual([
      'event:fuse-all',
      'event:split-all',
    ]);
  });

  test('active boundary reconstruction uses the filtered field instead of every event', () => {
    const receipt = reconstructActiveBoundary(
      fixture(),
      ['a', 'b', 'c', 'd'],
      {
        lossMode: 'lossless-only',
      },
    );

    expect(receipt.queryReceipt.matchedEventRefs).toEqual([
      'event:fuse-ab',
      'event:fuse-all',
      'event:split-all',
    ]);
    expect(receipt.chain.applicable).toBe(false);
    expect(receipt.chain.firstFailureEventRef).toBe('event:fuse-all');
  });

  test('invalid time windows fail closed', () => {
    expect(() =>
      transformationFieldQuery(fixture(), {
        from: '2026-09-20T09:00:00+10:00',
        to: '2026-09-20T08:00:00+10:00',
      }),
    ).toThrow('query.from must not be later than query.to');
  });
});
