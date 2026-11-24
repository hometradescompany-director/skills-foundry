import { describe, expect, test } from 'bun:test';
import { addIdentity, createHIR } from '../../src/lib/holonata/hir';
import {
  HOLNAANATA_FISSION_EVENT_TYPE,
  HOLNAANATA_FUSION_EVENT_TYPE,
  holonFissionFindings,
  holonFusionFindings,
  recordHolonFission,
  recordHolonFusion,
} from '../../src/lib/holonata/holon-transformation';

const base = () => {
  let doc = createHIR('fusion-fission');
  doc = addIdentity(doc, { id: 'agent:a', kind: 'agent' });
  doc = addIdentity(doc, { id: 'agent:b', kind: 'agent' });
  doc = addIdentity(doc, { id: 'steward', kind: 'human' });
  return doc;
};

describe('Holoñata fusion and fission', () => {
  test('fusion creates a composite without erasing or canonicalising its sources', () => {
    const receipt = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      actorRef: 'steward',
      at: '2026-09-20T06:00:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fusion',
      declaredLoss: [],
      sourceRefs: ['agent:b', 'agent:a'],
      output: {
        mode: 'create',
        identity: { id: 'stack:ab', kind: 'composite' },
      },
    });

    expect(receipt.event.type).toBe(HOLNAANATA_FUSION_EVENT_TYPE);
    expect(receipt.sourceRefs).toEqual(['agent:a', 'agent:b']);
    expect(receipt.outputRef).toBe('stack:ab');
    expect(receipt.document.identities.map((x) => x.id).sort()).toEqual([
      'agent:a',
      'agent:b',
      'stack:ab',
      'steward',
    ]);
    expect(receipt.lineageRelationRefs).toHaveLength(2);
    expect(receipt.sourceIdentitiesPreserved).toBe(true);
    expect(receipt.stateSynthesized).toBe(false);
    expect(receipt.capabilityInherited).toBe(false);
    expect(receipt.authorityInherited).toBe(false);
    expect(receipt.ownershipInherited).toBe(false);
    expect(receipt.truthInherited).toBe(false);
  });

  test('fusion is not identity merge and refuses to fuse into one of its sources', () => {
    expect(
      holonFusionFindings(base(), {
        id: 'event:bad-fuse',
        at: '2026-09-20T06:00:00+10:00',
        standing: 'declared',
        provenanceId: 'prov:bad-fuse',
        provenanceSource: 'fixture://bad-fusion',
        declaredLoss: [],
        sourceRefs: ['agent:a', 'agent:b'],
        output: {
          mode: 'reuse',
          identity: { id: 'agent:a', kind: 'agent' },
        },
      }),
    ).toContain(
      'fusion output must be distinct from every source identity; use identity merge for canonicalisation',
    );
  });

  test('fission creates distinct descendants without partitioning state or inheriting authority', () => {
    const fused = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T06:00:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fusion',
      declaredLoss: [],
      sourceRefs: ['agent:a', 'agent:b'],
      output: {
        mode: 'create',
        identity: { id: 'stack:ab', kind: 'composite' },
      },
    });

    const receipt = recordHolonFission(fused.document, {
      id: 'event:split-ab',
      at: '2026-09-20T06:01:00+10:00',
      standing: 'observed',
      provenanceId: 'prov:split-ab',
      provenanceSource: 'fixture://fission',
      declaredLoss: ['transient-cohesion'],
      reversesEventRef: 'event:fuse-ab',
      sourceRef: 'stack:ab',
      outputs: [
        { mode: 'reuse', identity: { id: 'agent:b', kind: 'agent' } },
        { mode: 'reuse', identity: { id: 'agent:a', kind: 'agent' } },
      ],
    });

    expect(receipt.event.type).toBe(HOLNAANATA_FISSION_EVENT_TYPE);
    expect(receipt.outputRefs).toEqual(['agent:a', 'agent:b']);
    expect(receipt.createdOutputRefs).toEqual([]);
    expect(receipt.reusedOutputRefs).toEqual(['agent:a', 'agent:b']);
    expect(receipt.reverseRelationRef).toBe('event:split-ab:reverses');
    expect(receipt.declaredLoss).toEqual(['transient-cohesion']);
    expect(receipt.sourceIdentityPreserved).toBe(true);
    expect(receipt.statePartitioned).toBe(false);
    expect(receipt.capabilityInherited).toBe(false);
    expect(receipt.authorityInherited).toBe(false);
  });

  test('reverse links must point to the opposite transformation kind', () => {
    const fused = recordHolonFusion(base(), {
      id: 'event:fuse-ab',
      at: '2026-09-20T06:00:00+10:00',
      standing: 'declared',
      provenanceId: 'prov:fuse-ab',
      provenanceSource: 'fixture://fusion',
      declaredLoss: [],
      sourceRefs: ['agent:a', 'agent:b'],
      output: {
        mode: 'create',
        identity: { id: 'stack:ab', kind: 'composite' },
      },
    });

    expect(
      holonFusionFindings(fused.document, {
        id: 'event:fuse-again',
        at: '2026-09-20T06:01:00+10:00',
        standing: 'declared',
        provenanceId: 'prov:fuse-again',
        provenanceSource: 'fixture://again',
        declaredLoss: [],
        reversesEventRef: 'event:fuse-ab',
        sourceRefs: ['agent:a', 'agent:b'],
        output: {
          mode: 'create',
          identity: { id: 'stack:again', kind: 'composite' },
        },
      }).some((finding) => finding.includes(HOLNAANATA_FISSION_EVENT_TYPE)),
    ).toBe(true);
  });

  test('fission requires one source and at least two unique outputs', () => {
    expect(
      holonFissionFindings(base(), {
        id: 'event:bad-split',
        at: '2026-09-20T06:00:00+10:00',
        standing: 'declared',
        provenanceId: 'prov:bad-split',
        provenanceSource: 'fixture://bad-fission',
        declaredLoss: [],
        sourceRef: 'agent:a',
        outputs: [
          { mode: 'create', identity: { id: 'child:a', kind: 'agent' } },
        ],
      }),
    ).toContain('fission requires at least two output identities');

    expect(
      holonFissionFindings(base(), {
        id: 'event:dup-split',
        at: '2026-09-20T06:00:00+10:00',
        standing: 'declared',
        provenanceId: 'prov:dup-split',
        provenanceSource: 'fixture://dup-fission',
        declaredLoss: [],
        sourceRef: 'agent:a',
        outputs: [
          { mode: 'create', identity: { id: 'child:a', kind: 'agent' } },
          { mode: 'create', identity: { id: 'child:a', kind: 'agent' } },
        ],
      }),
    ).toContain('duplicate fission output identity: child:a');
  });
});
