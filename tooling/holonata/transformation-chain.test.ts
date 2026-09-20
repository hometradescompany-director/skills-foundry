import { describe, expect, test } from 'bun:test';
import { addIdentity, createHIR } from '../../src/lib/holonata/hir';
import {
  recordHolonFission,
  recordHolonFusion,
} from '../../src/lib/holonata/holon-transformation';
import {
  chronologicalTransformationChainReceipt,
  transformationChainReceipt,
  transformationCommutationReceipt,
} from '../../src/lib/holonata/transformation-chain';

const base = () => {
  let doc = createHIR('chain-fixture');
  for (const id of ['a', 'b', 'c', 'd']) {
    doc = addIdentity(doc, { id, kind: 'agent' });
  }
  return doc;
};

describe('Holoñata transformation chain algebra', () => {
  test('nested fusion and fission compose over an explicit active boundary', () => {
    const first = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T09:10:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });
    const second = recordHolonFusion(first.document, {
      id: 'event:fuse-abc',
      at: '2026-09-20T09:11:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-abc',
      provenanceSource: 'fixture://fuse-abc',
      declaredLoss: [],
      sourceRefs: ['ab', 'c'],
      output: { mode: 'create', identity: { id: 'abc', kind: 'composite' } },
    });
    const third = recordHolonFission(second.document, {
      id: 'event:split-abc',
      at: '2026-09-20T09:12:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:split-abc',
      provenanceSource: 'fixture://split-abc',
      declaredLoss: [],
      sourceRef: 'abc',
      outputs: [
        { mode: 'reuse', identity: { id: 'ab', kind: 'composite' } },
        { mode: 'reuse', identity: { id: 'c', kind: 'agent' } },
      ],
    });

    const receipt = transformationChainReceipt(
      third.document,
      ['a', 'b', 'c', 'd'],
      ['event:fuse-ab', 'event:fuse-abc', 'event:split-abc'],
    );

    expect(receipt.applicable).toBe(true);
    expect(receipt.finalBoundaryRefs).toEqual(['ab', 'c', 'd']);
    expect(receipt.branchCountPeak).toBe(4);
    expect(receipt.compositeCountPeak).toBe(1);
    expect(receipt.netBoundaryDelta).toBe(-1);
    expect(receipt.historyEquivalent).toBe(false);
  });

  test('partial reverse leaves explicit residual topology', () => {
    const fused = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T09:10:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: ['temporary-order'],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });
    const split = recordHolonFission(fused.document, {
      id: 'event:split-ab',
      at: '2026-09-20T09:11:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:split-ab',
      provenanceSource: 'fixture://split-ab',
      declaredLoss: ['handoff-detail'],
      sourceRef: 'ab',
      outputs: [
        { mode: 'reuse', identity: { id: 'a', kind: 'agent' } },
        { mode: 'create', identity: { id: 'x', kind: 'agent' } },
      ],
    });

    const receipt = transformationChainReceipt(
      split.document,
      ['a', 'b'],
      ['event:fuse-ab', 'event:split-ab'],
    );

    expect(receipt.applicable).toBe(true);
    expect(receipt.finalBoundaryRefs).toEqual(['a', 'x']);
    expect(receipt.exactBoundaryRestoration).toBe(false);
    expect(receipt.cumulativeDeclaredLoss).toEqual([
      'handoff-detail',
      'temporary-order',
    ]);
    expect(receipt.identitiesIntroduced).toEqual(['a', 'ab', 'x']);
  });

  test('chain refuses impossible order without mutating the active projection', () => {
    const fused = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T09:10:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });

    const receipt = transformationChainReceipt(
      fused.document,
      ['a', 'b'],
      ['event:fuse-ab', 'event:fuse-ab'],
    );

    expect(receipt.applicable).toBe(false);
    expect(receipt.firstFailureEventRef).toBe('event:fuse-ab');
    expect(receipt.steps[1]?.missingInputs).toEqual(['a', 'b']);
    expect(receipt.finalBoundaryRefs).toEqual(['ab']);
  });

  test('independent transformations commute over disjoint branches', () => {
    const left = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T09:10:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });
    const right = recordHolonFusion(left.document, {
      id: 'event:fuse-cd',
      at: '2026-09-20T09:11:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-cd',
      provenanceSource: 'fixture://fuse-cd',
      declaredLoss: [],
      sourceRefs: ['c', 'd'],
      output: { mode: 'create', identity: { id: 'cd', kind: 'composite' } },
    });

    const receipt = transformationCommutationReceipt(
      right.document,
      ['a', 'b', 'c', 'd'],
      'event:fuse-ab',
      'event:fuse-cd',
    );

    expect(receipt.commute).toBe(true);
    expect(receipt.leftThenRightBoundary).toEqual(['ab', 'cd']);
    expect(receipt.rightThenLeftBoundary).toEqual(['ab', 'cd']);
  });

  test('chronological replay derives event order from canonical time anchors', () => {
    const first = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T09:10:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });
    const second = recordHolonFusion(first.document, {
      id: 'event:fuse-abc',
      at: '2026-09-20T09:11:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-abc',
      provenanceSource: 'fixture://fuse-abc',
      declaredLoss: [],
      sourceRefs: ['ab', 'c'],
      output: { mode: 'create', identity: { id: 'abc', kind: 'composite' } },
    });

    const receipt = chronologicalTransformationChainReceipt(
      second.document,
      ['a', 'b', 'c'],
      ['event:fuse-abc', 'event:fuse-ab'],
    );

    expect(receipt.chronologyComplete).toBe(true);
    expect(receipt.orderedEventRefs).toEqual([
      'event:fuse-ab',
      'event:fuse-abc',
    ]);
    expect(receipt.applicable).toBe(true);
    expect(receipt.finalBoundaryRefs).toEqual(['abc']);
  });

  test('equal event times remain visible as chronology ambiguity instead of being hidden by array order', () => {
    const first = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T09:10:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });
    const second = recordHolonFusion(first.document, {
      id: 'event:fuse-cd',
      at: '2026-09-20T09:10:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-cd',
      provenanceSource: 'fixture://fuse-cd',
      declaredLoss: [],
      sourceRefs: ['c', 'd'],
      output: { mode: 'create', identity: { id: 'cd', kind: 'composite' } },
    });

    const receipt = chronologicalTransformationChainReceipt(
      second.document,
      ['a', 'b', 'c', 'd'],
      ['event:fuse-cd', 'event:fuse-ab'],
    );

    expect(receipt.ambiguousTimestampGroups).toEqual([
      ['event:fuse-ab', 'event:fuse-cd'],
    ]);
    expect(receipt.applicable).toBe(true);
    expect(receipt.finalBoundaryRefs).toEqual(['ab', 'cd']);
  });

  test('dependent transformations do not commute merely because both are valid somewhere in the graph', () => {
    const first = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T09:10:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });
    const second = recordHolonFusion(first.document, {
      id: 'event:fuse-abc',
      at: '2026-09-20T09:11:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-abc',
      provenanceSource: 'fixture://fuse-abc',
      declaredLoss: [],
      sourceRefs: ['ab', 'c'],
      output: { mode: 'create', identity: { id: 'abc', kind: 'composite' } },
    });

    const receipt = transformationCommutationReceipt(
      second.document,
      ['a', 'b', 'c'],
      'event:fuse-ab',
      'event:fuse-abc',
    );

    expect(receipt.leftThenRightApplicable).toBe(true);
    expect(receipt.rightThenLeftApplicable).toBe(false);
    expect(receipt.commute).toBe(false);
  });
});
