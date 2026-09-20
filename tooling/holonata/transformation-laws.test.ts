import { describe, expect, test } from 'bun:test';
import { addIdentity, createHIR } from '../../src/lib/holonata/hir';
import {
  recordHolonFission,
  recordHolonFusion,
} from '../../src/lib/holonata/holon-transformation';
import {
  transformationLawFindings,
  transformationRestorationReceipt,
  transformationShape,
} from '../../src/lib/holonata/transformation-laws';

const base = () => {
  let doc = createHIR('law-fixture');
  doc = addIdentity(doc, { id: 'a', kind: 'agent' });
  doc = addIdentity(doc, { id: 'b', kind: 'agent' });
  return doc;
};

describe('Holoñata transformation laws', () => {
  test('fusion followed by explicit reverse fission restores topology but not history', () => {
    const fused = recordHolonFusion(base(), {
      id: 'event:fuse',
      at: '2026-09-20T09:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse',
      provenanceSource: 'fixture://fuse',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: {
        mode: 'create',
        identity: { id: 'ab', kind: 'composite' },
      },
    });

    const split = recordHolonFission(fused.document, {
      id: 'event:split',
      at: '2026-09-20T09:01:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:split',
      provenanceSource: 'fixture://split',
      declaredLoss: [],
      reversesEventRef: 'event:fuse',
      sourceRef: 'ab',
      outputs: [
        { mode: 'reuse', identity: { id: 'a', kind: 'agent' } },
        { mode: 'reuse', identity: { id: 'b', kind: 'agent' } },
      ],
    });

    const receipt = transformationRestorationReceipt(
      split.document,
      'event:fuse',
      'event:split',
    );

    expect(receipt.boundaryClosed).toBe(true);
    expect(receipt.topologyRestoredExactly).toBe(true);
    expect(receipt.lossless).toBe(true);
    expect(receipt.restorationExact).toBe(true);
    expect(receipt.historyEquivalent).toBe(false);
    expect(receipt.hysteresis.restoredExactly).toBe(true);
    expect(receipt.persistentTopologyLossRefs).toEqual([]);
    expect(receipt.persistentTopologyGainRefs).toEqual([]);
    expect(receipt.fidelity.satisfied).toBe(true);
  });

  test('declared loss makes a topologically exact inverse semantically non-exact', () => {
    const fused = recordHolonFusion(base(), {
      id: 'event:fuse',
      at: '2026-09-20T09:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse',
      provenanceSource: 'fixture://fuse',
      declaredLoss: ['transient-cohesion'],
      sourceRefs: ['a', 'b'],
      output: {
        mode: 'create',
        identity: { id: 'ab', kind: 'composite' },
      },
    });

    const split = recordHolonFission(fused.document, {
      id: 'event:split',
      at: '2026-09-20T09:01:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:split',
      provenanceSource: 'fixture://split',
      declaredLoss: [],
      reversesEventRef: 'event:fuse',
      sourceRef: 'ab',
      outputs: [
        { mode: 'reuse', identity: { id: 'a', kind: 'agent' } },
        { mode: 'reuse', identity: { id: 'b', kind: 'agent' } },
      ],
    });

    const receipt = transformationRestorationReceipt(
      split.document,
      'event:fuse',
      'event:split',
    );

    expect(receipt.topologyRestoredExactly).toBe(true);
    expect(receipt.lossless).toBe(false);
    expect(receipt.restorationExact).toBe(false);
    expect(receipt.declaredLoss).toEqual(['transient-cohesion']);
    expect(receipt.fidelity.satisfied).toBe(true);
  });

  test('reverse fission that returns a different component set exposes hysteresis', () => {
    let doc = base();
    doc = addIdentity(doc, { id: 'c', kind: 'agent' });

    const fused = recordHolonFusion(doc, {
      id: 'event:fuse',
      at: '2026-09-20T09:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse',
      provenanceSource: 'fixture://fuse',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: {
        mode: 'create',
        identity: { id: 'ab', kind: 'composite' },
      },
    });

    const split = recordHolonFission(fused.document, {
      id: 'event:split',
      at: '2026-09-20T09:01:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:split',
      provenanceSource: 'fixture://split',
      declaredLoss: [],
      reversesEventRef: 'event:fuse',
      sourceRef: 'ab',
      outputs: [
        { mode: 'reuse', identity: { id: 'a', kind: 'agent' } },
        { mode: 'reuse', identity: { id: 'c', kind: 'agent' } },
      ],
    });

    const receipt = transformationRestorationReceipt(
      split.document,
      'event:fuse',
      'event:split',
    );

    expect(receipt.boundaryClosed).toBe(true);
    expect(receipt.topologyRestoredExactly).toBe(false);
    expect(receipt.restorationExact).toBe(false);
    expect(receipt.persistentTopologyLossRefs).toEqual(['b']);
    expect(receipt.persistentTopologyGainRefs).toEqual(['c']);
    expect(receipt.hysteresis.hysteresisObserved).toBe(true);
    expect(receipt.fidelity.satisfied).toBe(false);
  });

  test('pair evaluation requires an explicit reverse relation and opposite kinds', () => {
    const first = recordHolonFusion(base(), {
      id: 'event:fuse-one',
      at: '2026-09-20T09:00:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-one',
      provenanceSource: 'fixture://one',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: {
        mode: 'create',
        identity: { id: 'ab', kind: 'composite' },
      },
    });

    const second = recordHolonFusion(first.document, {
      id: 'event:fuse-two',
      at: '2026-09-20T09:01:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-two',
      provenanceSource: 'fixture://two',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: {
        mode: 'create',
        identity: { id: 'ab-two', kind: 'composite' },
      },
    });

    const findings = transformationLawFindings(
      second.document,
      'event:fuse-one',
      'event:fuse-two',
    );

    expect(findings).toContain(
      'reverse transformation must use the opposite transformation kind',
    );
    expect(
      findings.some((finding) => finding.includes('no explicit reverses-event relation')),
    ).toBe(true);
  });

  test('shape extraction refuses ordinary events and malformed transformation payloads', () => {
    expect(() => transformationShape(base(), 'event:missing')).toThrow(
      'unknown transformation event',
    );
  });

  test('fission followed by reverse fusion restores the original single boundary', () => {
    let doc = createHIR('reverse-direction');
    doc = addIdentity(doc, { id: 'root', kind: 'composite' });

    const split = recordHolonFission(doc, {
      id: 'event:split',
      at: '2026-09-20T09:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:split',
      provenanceSource: 'fixture://split',
      declaredLoss: [],
      sourceRef: 'root',
      outputs: [
        { mode: 'create', identity: { id: 'left', kind: 'part' } },
        { mode: 'create', identity: { id: 'right', kind: 'part' } },
      ],
    });

    const fused = recordHolonFusion(split.document, {
      id: 'event:fuse',
      at: '2026-09-20T09:01:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse',
      provenanceSource: 'fixture://fuse',
      declaredLoss: [],
      reversesEventRef: 'event:split',
      sourceRefs: ['left', 'right'],
      output: {
        mode: 'reuse',
        identity: { id: 'root', kind: 'composite' },
      },
    });

    const receipt = transformationRestorationReceipt(
      fused.document,
      'event:split',
      'event:fuse',
    );

    expect(receipt.boundaryClosed).toBe(true);
    expect(receipt.topologyRestoredExactly).toBe(true);
    expect(receipt.restorationExact).toBe(true);
    expect(receipt.historyEquivalent).toBe(false);
  });
});
