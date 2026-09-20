import { describe, expect, test } from 'bun:test';
import { addIdentity, createHIR } from '../../src/lib/holonata/hir';
import {
  recordHolonFission,
  recordHolonFusion,
} from '../../src/lib/holonata/holon-transformation';
import {
  transformationFieldIntegrityReceipt,
  transformationIntegrityReceipt,
} from '../../src/lib/holonata/transformation-integrity';

const base = () => {
  let doc = createHIR('integrity-fixture');
  doc = addIdentity(doc, { id: 'a', kind: 'agent' });
  doc = addIdentity(doc, { id: 'b', kind: 'agent' });
  return doc;
};

describe('Holoñata transformation integrity', () => {
  test('recorded fusion satisfies identity provenance time lineage and non-inheritance invariants', () => {
    const fused = recordHolonFusion(base(), {
      id: 'event:fuse',
      at: '2026-09-20T09:20:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse',
      provenanceSource: 'fixture://fuse',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });

    const receipt = transformationIntegrityReceipt(
      fused.document,
      'event:fuse',
    );

    expect(receipt.identityRefsKnown).toBe(true);
    expect(receipt.provenancePresent).toBe(true);
    expect(receipt.timeAnchoredExactlyOnce).toBe(true);
    expect(receipt.expectedLineageEdgeCount).toBe(2);
    expect(receipt.actualLineageEdgeCount).toBe(2);
    expect(receipt.lineageComplete).toBe(true);
    expect(receipt.nonInheritanceDeclared).toBe(true);
    expect(receipt.stateBoundaryDeclared).toBe(true);
    expect(receipt.valid).toBe(true);
  });

  test('recorded fission satisfies field integrity and aggregate receipt stays non-authoritative', () => {
    const split = recordHolonFission(
      addIdentity(base(), { id: 'root', kind: 'composite' }),
      {
        id: 'event:split',
        at: '2026-09-20T09:20:00+10:00',
        standing: 'observed',
        provenanceId: 'prov:split',
        provenanceSource: 'fixture://split',
        declaredLoss: [],
        sourceRef: 'root',
        outputs: [
          { mode: 'reuse', identity: { id: 'a', kind: 'agent' } },
          { mode: 'reuse', identity: { id: 'b', kind: 'agent' } },
        ],
      },
    );

    const receipt = transformationFieldIntegrityReceipt(
      split.document,
      ['event:split'],
    );

    expect(receipt.allValid).toBe(true);
    expect(receipt.validCount).toBe(1);
    expect(receipt.invalidEventRefs).toEqual([]);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.occurrenceClaimed).toBe(false);
  });

  test('tampering with non-inheritance declaration is detected without rewriting source history', () => {
    const fused = recordHolonFusion(base(), {
      id: 'event:fuse',
      at: '2026-09-20T09:20:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse',
      provenanceSource: 'fixture://fuse',
      declaredLoss: [],
      sourceRefs: ['a', 'b'],
      output: { mode: 'create', identity: { id: 'ab', kind: 'composite' } },
    });

    const tampered = {
      ...fused.document,
      events: fused.document.events.map((event) =>
        event.id === 'event:fuse'
          ? {
              ...event,
              payload: {
                ...(event.payload ?? {}),
                authorityInherited: true,
              },
            }
          : event,
      ),
    };

    const receipt = transformationIntegrityReceipt(
      tampered,
      'event:fuse',
    );

    expect(receipt.nonInheritanceDeclared).toBe(false);
    expect(receipt.valid).toBe(false);
    expect(fused.document.events[0]?.payload?.['authorityInherited']).toBe(false);
  });
});
