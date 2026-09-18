import { describe, expect, test } from 'bun:test';
import {
  appendSemanticEngineering,
  projectReachableEvents,
  selectReachableEvent,
  semanticEngineeringFindings,
  type ContextConstraint,
  type EventPossibility,
  type SemanticEngineeringEdge,
  type SemanticTopologyEdge,
} from '../../src/lib/holonata/engineering-dynamics';
import {
  addEvent,
  addIdentity,
  addProvenance,
  createHIR,
  validateHIR,
} from '../../src/lib/holonata/hir';
import { encodeHSN, decodeHSN } from '../../src/lib/holonata/hsn';

const specimen = () => {
  let doc = createHIR('semantic-engineering-specimen');
  doc = addIdentity(doc, { id: 'identity:agent', kind: 'agent' });
  doc = addIdentity(doc, { id: 'identity:context', kind: 'context' });
  doc = addIdentity(doc, { id: 'identity:entity', kind: 'entity' });
  doc = addEvent(doc, {
    id: 'event:pressure',
    type: 'constraint.intensified',
    actor: 'identity:context',
    subject: 'identity:entity',
    standing: 'observed',
  });
  doc = addProvenance(doc, {
    id: 'provenance:pressure',
    target: 'event:pressure',
    source: 'fixture://pressure',
    standing: 'observed',
  });
  return doc;
};

describe('HOLNAANATA semantic engineering dynamics', () => {
  test('context, event, agency and entity remain roles over the existing HIR substrate', () => {
    const doc = specimen();
    const engineering: SemanticEngineeringEdge[] = [
      {
        id: 'relation:context-conditions-event',
        fromRef: 'identity:context',
        fromRole: 'context',
        verb: 'conditions',
        toRef: 'event:pressure',
        toRole: 'event',
        basisEventRef: 'event:pressure',
        provenanceRef: 'provenance:pressure',
      },
      {
        id: 'relation:event-transforms-entity',
        fromRef: 'event:pressure',
        fromRole: 'event',
        verb: 'transforms',
        toRef: 'identity:entity',
        toRole: 'entity',
        basisEventRef: 'event:pressure',
        provenanceRef: 'provenance:pressure',
      },
    ];

    const topology: SemanticTopologyEdge[] = [
      {
        id: 'relation:context-parent-entity',
        fromRef: 'identity:context',
        relation: 'parent',
        toRef: 'identity:entity',
        basisEventRef: 'event:pressure',
        provenanceRef: 'provenance:pressure',
      },
      {
        id: 'relation:agent-sibling-entity',
        fromRef: 'identity:agent',
        relation: 'sibling',
        toRef: 'identity:entity',
        basisEventRef: 'event:pressure',
        provenanceRef: 'provenance:pressure',
      },
    ];

    expect(semanticEngineeringFindings(doc, engineering, topology)).toEqual([]);

    const projected = appendSemanticEngineering(doc, engineering, topology);
    expect(validateHIR(projected)).toEqual({ ok: true, issues: [] });
    expect(projected.relations).toHaveLength(4);
    expect(projected.relations[0]?.type).toBe(
      'hsl://engineering/context-conditions-event@0.1',
    );
    expect(projected.relations[2]?.type).toBe(
      'hsl://engineering/topology-parent@0.1',
    );

    const encoded = encodeHSN(projected);
    expect(encoded).toContain('hsl://engineering/context-conditions-event@0.1');
    expect(decodeHSN(encoded).document.relations).toEqual(
      [...projected.relations].sort((a, b) => a.id.localeCompare(b.id)),
    );
  });

  test('engineering edges require an attributable basis event and provenance receipt', () => {
    const doc = specimen();
    const edges: SemanticEngineeringEdge[] = [
      {
        id: 'relation:bad',
        fromRef: 'identity:context',
        fromRole: 'context',
        verb: 'conditions',
        toRef: 'identity:entity',
        toRole: 'entity',
        basisEventRef: 'event:missing',
        provenanceRef: 'provenance:missing',
      },
    ];

    const findings = semanticEngineeringFindings(doc, edges);
    expect(findings.some((x) => x.code === 'unknown-basis-event')).toBe(true);
    expect(findings.some((x) => x.code === 'unknown-provenance')).toBe(true);
  });

  test('event role cannot be assigned to a non-event identity', () => {
    const doc = specimen();
    const edges: SemanticEngineeringEdge[] = [
      {
        id: 'relation:false-event',
        fromRef: 'identity:context',
        fromRole: 'event',
        verb: 'transforms',
        toRef: 'identity:entity',
        toRole: 'entity',
        basisEventRef: 'event:pressure',
        provenanceRef: 'provenance:pressure',
      },
    ];

    expect(
      semanticEngineeringFindings(doc, edges).some(
        (x) => x.code === 'event-role-not-event',
      ),
    ).toBe(true);
  });

  test('context engineering changes modeled reachable event-space without claiming authority or occurrence', () => {
    const candidates: EventPossibility[] = [
      {
        id: 'candidate:waterhole',
        actorRef: 'identity:agent',
        eventType: 'move.to-waterhole',
        tags: ['lowland'],
      },
      {
        id: 'candidate:bluff',
        actorRef: 'identity:agent',
        eventType: 'move.to-bluff',
        tags: ['highland', 'shelter'],
      },
      {
        id: 'candidate:cave',
        actorRef: 'identity:agent',
        eventType: 'move.to-cave',
        tags: ['shelter'],
      },
    ];
    const constraints: ContextConstraint[] = [
      {
        id: 'constraint:snow',
        contextRef: 'identity:context',
        effect: 'include',
        match: { tag: 'shelter' },
        basisEventRef: 'event:snow',
        provenanceRef: 'provenance:snow',
      },
      {
        id: 'constraint:blocked-cave',
        contextRef: 'identity:context',
        effect: 'exclude',
        match: { eventType: 'move.to-cave' },
        basisEventRef: 'event:rockfall',
        provenanceRef: 'provenance:rockfall',
      },
    ];

    const projection = projectReachableEvents(candidates, constraints);
    expect(projection.reachable.map((x) => x.id)).toEqual(['candidate:bluff']);
    expect(projection.convergence).toBe('single-reachable');
    expect(projection.authorityGranted).toBe(false);
    expect(projection.truthGranted).toBe(false);

    const selection = selectReachableEvent(
      projection,
      'identity:agent',
      'candidate:bluff',
    );
    expect(selection.authorityGranted).toBe(false);
    expect(selection.occurrenceClaimed).toBe(false);
  });

  test('agency cannot select an event removed by context or belonging to another actor', () => {
    const candidates: EventPossibility[] = [
      {
        id: 'candidate:a',
        actorRef: 'identity:a',
        eventType: 'move.a',
      },
      {
        id: 'candidate:b',
        actorRef: 'identity:b',
        eventType: 'move.b',
      },
    ];
    const projection = projectReachableEvents(candidates, [
      {
        id: 'constraint:only-b',
        contextRef: 'identity:context',
        effect: 'include',
        match: { eventType: 'move.b' },
        basisEventRef: 'event:constraint',
        provenanceRef: 'provenance:constraint',
      },
    ]);

    expect(() =>
      selectReachableEvent(projection, 'identity:a', 'candidate:a'),
    ).toThrow('unreachable');

    expect(() =>
      selectReachableEvent(projection, 'identity:a', 'candidate:b'),
    ).toThrow('owned by actor');
  });

  test('topology forbids self-sibling while preserving parent and subsidiary as typed relations', () => {
    const doc = specimen();
    const topology: SemanticTopologyEdge[] = [
      {
        id: 'relation:self-sibling',
        fromRef: 'identity:entity',
        relation: 'sibling',
        toRef: 'identity:entity',
        basisEventRef: 'event:pressure',
        provenanceRef: 'provenance:pressure',
      },
    ];

    expect(
      semanticEngineeringFindings(doc, [], topology).some(
        (x) => x.code === 'self-sibling',
      ),
    ).toBe(true);
  });
});
