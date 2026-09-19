import { describe, expect, test } from 'bun:test';
import { createHIR } from '../../src/lib/holonata/hir';
import {
  buildHolnaanataRealityFormat,
  HOLNAANATA_REALITY_FORMAT,
  HOLNAANATA_REALITY_FORMAT_CONTRACT,
  renderHolnaanataRealityFormat,
} from '../../src/lib/holonata/reality-format';
import type { SemanticTopologyEdge } from '../../src/lib/holonata/engineering-dynamics';

const specimen = () => {
  let doc = createHIR('hir:reality-format');
  doc = {
    ...doc,
    identities: [
      { id: 'identity:atlas', kind: 'system', label: 'Atlas' },
      { id: 'identity:forge', kind: 'system', label: 'Forge' },
    ],
    states: [
      {
        id: 'state:before',
        subject: 'identity:atlas',
        phase: 'before',
        values: { mode: 'seed' },
        standing: 'observed',
      },
      {
        id: 'state:after',
        subject: 'identity:atlas',
        phase: 'after',
        values: { mode: 'formed' },
        standing: 'observed',
      },
    ],
    events: [
      {
        id: 'event:formed',
        type: 'hsl://engineering/forms@0.1',
        actor: 'identity:atlas',
        subject: 'identity:atlas',
        inputState: 'state:before',
        outputState: 'state:after',
        standing: 'observed',
      },
      {
        id: 'event:unanchored',
        type: 'hsl://engineering/considered@0.1',
        actor: 'identity:atlas',
        subject: 'identity:forge',
        standing: 'declared',
      },
    ],
    time: [
      {
        id: 'time:formed',
        event: 'event:formed',
        sequence: 2,
        at: '2026-09-19T12:39:00+10:00',
        clock: 'conversation',
      },
    ],
    provenance: [
      {
        id: 'prov:formed',
        target: 'event:formed',
        source: 'conversation:2026-09-19',
        standing: 'observed',
      },
      {
        id: 'prov:topology',
        target: 'event:formed',
        source: 'conversation:2026-09-19',
        standing: 'declared',
      },
      {
        id: 'prov:form',
        target: 'event:formed',
        source: 'conversation:2026-09-19',
        standing: 'declared',
      },
    ],
    observations: [
      {
        id: 'obs:formed',
        observer: 'identity:atlas',
        target: 'event:formed',
        channel: 'conversation',
        value: 'formatting for reality',
        standing: 'observed',
      },
    ],
    uncertainty: [
      {
        id: 'uncertainty:unanchored',
        target: 'event:unanchored',
        kind: 'unknown',
        note: 'No explicit temporal anchor supplied.',
      },
    ],
  };
  return doc;
};

const topology: SemanticTopologyEdge[] = [
  {
    id: 'topology:atlas-forge',
    fromRef: 'identity:atlas',
    relation: 'parent',
    toRef: 'identity:forge',
    basisEventRef: 'event:formed',
    provenanceRef: 'prov:topology',
    standing: 'declared',
  },
];

describe('HOLNAANATA reality format', () => {
  test('retains canonical HSN while projecting aligned provenance and topology timelines', () => {
    const form = buildHolnaanataRealityFormat(specimen(), topology, {
      id: 'reality:atlas',
      formProvenanceRef: 'prov:form',
    });

    expect(form.contract).toBe(HOLNAANATA_REALITY_FORMAT_CONTRACT);
    expect(form.format).toBe(HOLNAANATA_REALITY_FORMAT);
    expect(form.source.retained).toBe(true);
    expect(form.source.hsn.startsWith('🪅HSN/0.1|')).toBe(true);

    expect(form.provenanceTimeline[0]?.eventRef).toBe('event:formed');
    expect(form.provenanceTimeline[0]?.temporalStanding).toBe('anchored');
    expect(form.provenanceTimeline[0]?.evidenceStanding).toBe('witnessed');
    expect(form.provenanceTimeline[0]?.provenanceRefs).toEqual([\n      'prov:form',\n      'prov:formed',\n      'prov:topology',\n    ]);

    expect(form.topologyTimeline[0]?.basisEventRef).toBe('event:formed');
    expect(form.topologyTimeline[0]?.basisTemporalStanding).toBe('anchored');
    expect(form.topologyTimeline[0]?.authorityInherited).toBe(false);
    expect(form.topologyTimeline[0]?.truthInherited).toBe(false);
    expect(form.topologyTimeline[0]?.ownershipInherited).toBe(false);

    expect(form.alignment[0]).toEqual({
      eventRef: 'event:formed',
      timeRefs: ['time:formed'],
      provenanceRefs: ['prov:form', 'prov:formed', 'prov:topology'],
      topologyEdgeRefs: ['topology:atlas-forge'],
    });

    expect(form.fidelity.satisfied).toBe(true);
    expect(form.projectionIsTruthStore).toBe(false);
    expect(form.sourceHistoryRewritten).toBe(false);
  });

  test('keeps missing time and provenance visible instead of fabricating them', () => {
    const form = buildHolnaanataRealityFormat(specimen(), topology, {
      id: 'reality:atlas',
      formProvenanceRef: 'prov:form',
    });

    expect(form.unanchoredEventRefs).toEqual(['event:unanchored']);
    expect(form.unwitnessedEventRefs).toEqual(['event:unanchored']);

    const unanchored = form.provenanceTimeline.find(
      (entry) => entry.eventRef === 'event:unanchored',
    );
    expect(unanchored?.temporalStanding).toBe('unanchored');
    expect(unanchored?.evidenceStanding).toBe('unwitnessed');
    expect(unanchored?.uncertaintyRefs).toEqual([
      'uncertainty:unanchored',
    ]);
  });

  test('topology must still satisfy existing semantic engineering validation', () => {
    expect(() =>
      buildHolnaanataRealityFormat(
        specimen(),
        [
          {
            ...topology[0]!,
            id: 'topology:broken',
            basisEventRef: 'event:missing',
          },
        ],
        {
          id: 'reality:broken',
          formProvenanceRef: 'prov:form',
        },
      ),
    ).toThrow('unknown-basis-event');
  });

  test('repository rendering is deterministic JSON with the complete source embedded', () => {
    const form = buildHolnaanataRealityFormat(specimen(), topology, {
      id: 'reality:atlas',
      formProvenanceRef: 'prov:form',
    });

    const rendered = renderHolnaanataRealityFormat(form);
    expect(rendered.endsWith('\n')).toBe(true);
    expect(JSON.parse(rendered).source.hsn).toBe(form.source.hsn);
  });
});
