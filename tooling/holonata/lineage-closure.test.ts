import { describe, expect, test } from 'bun:test';
import { addIdentity, createHIR } from '../../src/lib/holonata/hir';
import {
  recordHolonFission,
  recordHolonFusion,
} from '../../src/lib/holonata/holon-transformation';
import {
  lineageClosureReceipt,
  lineagePathWitness,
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

  test('lineage path witness returns the exact temporally monotonic transformation path', () => {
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

    const witness = lineagePathWitness(second.document, 'a', 'abc');

    expect(witness.found).toBe(true);
    expect(witness.identityPath).toEqual(['a', 'ab', 'abc']);
    expect(witness.transformationEventRefs).toEqual([
      'event:fuse-ab',
      'event:fuse-abc',
    ]);
    expect(witness.chronologyComplete).toBe(true);
    expect(witness.temporallyMonotonic).toBe(true);
  });

  test('lineage refuses temporal backflow through an identity that existed in an earlier unrelated transformation', () => {
    let doc = base();
    doc = addIdentity(doc, { id: 'x', kind: 'agent' });
    doc = addIdentity(doc, { id: 'bx', kind: 'composite' });

    const old = recordHolonFusion(doc, {
      id: 'event:old-bx',
      at: '2026-09-20T10:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:old-bx',
      provenanceSource: 'fixture://old-bx',
      declaredLoss: [],
      sourceRefs: ['b', 'x'],
      output: { mode: 'reuse', identity: { id: 'bx', kind: 'composite' } },
    });

    const later = recordHolonFission(old.document, {
      id: 'event:later-split',
      at: '2026-09-20T11:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:later-split',
      provenanceSource: 'fixture://later-split',
      declaredLoss: [],
      sourceRef: 'a',
      outputs: [
        { mode: 'reuse', identity: { id: 'b', kind: 'agent' } },
        { mode: 'reuse', identity: { id: 'c', kind: 'agent' } },
      ],
    });

    const closure = lineageClosureReceipt(later.document, 'a');
    const witness = lineagePathWitness(later.document, 'a', 'bx');

    expect(closure.descendantRefs).toEqual(['b', 'c']);
    expect(closure.transformationEventRefs).toEqual(['event:later-split']);
    expect(witness.found).toBe(false);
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
