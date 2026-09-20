import { describe, expect, test } from 'bun:test';
import { addIdentity, createHIR } from '../../src/lib/holonata/hir';
import {
  recordHolonFission,
  recordHolonFusion,
} from '../../src/lib/holonata/holon-transformation';
import {
  lineageClosureReceipt,
  recombinationReceipt,
} from '../../src/lib/holonata/lineage-closure';

const base = () => {
  let doc = createHIR('lineage-fixture');
  for (const id of ['a', 'b', 'c']) {
    doc = addIdentity(doc, { id, kind: 'agent' });
  }
  return doc;
};

describe('Holoñata lineage closure and recombination', () => {
  test('transitive lineage follows nested fusion and later fission', () => {
    const first = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T11:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });
    const second = recordHolonFusion(first.document, {
      id: 'event:fuse-abc',
      at: '2026-09-20T11:01:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-abc',
      provenanceSource: 'fixture://fuse-abc',
      declaredLoss: [],
      sourceRefs: ['ab', 'c'],
      output: { mode: 'create', identity: { id: 'abc', kind: 'composite' } },
    });
    const third = recordHolonFission(second.document, {
      id: 'event:split-abc',
      at: '2026-09-20T11:02:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:split-abc',
      provenanceSource: 'fixture://split-abc',
      declaredLoss: [],
      sourceRef: 'abc',
      outputs: [
        { mode: 'create', identity: { id: 'x', kind: 'agent' } },
        { mode: 'create', identity: { id: 'y', kind: 'agent' } },
      ],
    });

    const receipt = lineageClosureReceipt(third.document, 'a');

    expect(receipt.descendantRefs).toEqual(['ab', 'abc', 'x', 'y']);
    expect(receipt.terminalDescendantRefs).toEqual(['x', 'y']);
    expect(receipt.maxDepth).toBe(3);
    expect(receipt.cycleDetected).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
  });

  test('recombination proves source coverage through transitive descendants', () => {
    const first = recordHolonFission(
      addIdentity(base(), { id: 'root', kind: 'composite' }),
      {
        id: 'event:split-root',
        at: '2026-09-20T11:00:00+10:00',
        standing: 'observed',
        provenanceId: 'prov:split-root',
        provenanceSource: 'fixture://split-root',
        declaredLoss: [],
        sourceRef: 'root',
        outputs: [
          { mode: 'create', identity: { id: 'left', kind: 'agent' } },
          { mode: 'create', identity: { id: 'right', kind: 'agent' } },
        ],
      },
    );
    const second = recordHolonFusion(first.document, {
      id: 'event:recombine',
      at: '2026-09-20T11:01:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:recombine',
      provenanceSource: 'fixture://recombine',
      declaredLoss: [],
      sourceRefs: ['left', 'right'],
      output: { mode: 'create', identity: { id: 'restored', kind: 'composite' } },
    });

    const receipt = recombinationReceipt(
      second.document,
      'restored',
      ['root'],
    );

    expect(receipt.recombined).toBe(true);
    expect(receipt.sourceCoverageComplete).toBe(true);
    expect(receipt.missingSourceRefs).toEqual([]);
    expect(receipt.transformationEventRef).toBe('event:recombine');
  });

  test('missing contributing lineage stays explicit', () => {
    const fused = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T11:00:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fuse-ab',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });

    const receipt = recombinationReceipt(
      fused.document,
      'ab',
      ['a', 'b', 'c'],
    );

    expect(receipt.recombined).toBe(true);
    expect(receipt.sourceCoverageComplete).toBe(false);
    expect(receipt.missingSourceRefs).toEqual(['c']);
  });
});
