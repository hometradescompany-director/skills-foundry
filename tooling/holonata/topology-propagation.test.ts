import { describe, expect, test } from 'bun:test';
import {
  implicitPropagationIsEmpty,
  propagateContextConstraints,
  topologyPropagationFindings,
  type TopologyPropagationRule,
} from '../../src/lib/holonata/topology-propagation';
import type { SemanticTopologyEdge } from '../../src/lib/holonata/engineering-dynamics';
import type { WeightedContextConstraint } from '../../src/lib/holonata/constraint-field';

const topology: SemanticTopologyEdge[] = [
  {
    id: 'edge:parent-child',
    fromRef: 'context:parent',
    relation: 'parent',
    toRef: 'context:child',
    basisEventRef: 'event:created-child',
    provenanceRef: 'prov:created-child',
  },
  {
    id: 'edge:siblings',
    fromRef: 'context:child',
    relation: 'sibling',
    toRef: 'context:peer',
    basisEventRef: 'event:paired',
    provenanceRef: 'prov:paired',
  },
];

const constraints: WeightedContextConstraint[] = [
  {
    id: 'constraint:winter',
    contextRef: 'context:parent',
    effect: 'include',
    match: { tag: 'shelter' },
    basisEventRef: 'event:winter',
    provenanceRef: 'prov:winter',
    pressure: 'hard',
    strength: 1,
  },
];

describe('HOLNAANATA topology propagation', () => {
  test('parentage alone propagates nothing', () => {
    expect(implicitPropagationIsEmpty(topology, constraints)).toBe(true);
  });

  test('an explicit rule can propagate one named context constraint without authority inheritance', () => {
    const rules: TopologyPropagationRule[] = [
      {
        id: 'rule:winter-to-child',
        topologyEdgeId: 'edge:parent-child',
        constraintId: 'constraint:winter',
        direction: 'forward',
        carries: 'context-constraint',
        basisEventRef: 'event:inherit-winter',
        provenanceRef: 'prov:inherit-winter',
      },
    ];

    const result = propagateContextConstraints(topology, constraints, rules);
    expect(result).toHaveLength(1);
    expect(result[0]?.sourceContextRef).toBe('context:parent');
    expect(result[0]?.targetContextRef).toBe('context:child');
    expect(result[0]?.constraint.contextRef).toBe('context:child');
    expect(result[0]?.authorityInherited).toBe(false);
    expect(result[0]?.truthInherited).toBe(false);
    expect(result[0]?.ownershipInherited).toBe(false);
  });

  test('sibling topology also propagates nothing unless explicitly named', () => {
    expect(propagateContextConstraints(topology, constraints, [])).toEqual([]);
  });

  test('propagation fails when the source context does not own the named constraint', () => {
    const rules: TopologyPropagationRule[] = [
      {
        id: 'rule:wrong-direction',
        topologyEdgeId: 'edge:parent-child',
        constraintId: 'constraint:winter',
        direction: 'reverse',
        carries: 'context-constraint',
        basisEventRef: 'event:reverse',
        provenanceRef: 'prov:reverse',
      },
    ];

    expect(() => propagateContextConstraints(topology, constraints, rules)).toThrow(
      'not propagation source',
    );
  });

  test('unknown topology or constraint references are rejected', () => {
    const rules: TopologyPropagationRule[] = [
      {
        id: 'rule:missing',
        topologyEdgeId: 'edge:missing',
        constraintId: 'constraint:missing',
        direction: 'forward',
        carries: 'context-constraint',
        basisEventRef: 'event:x',
        provenanceRef: 'prov:x',
      },
    ];

    const findings = topologyPropagationFindings(topology, constraints, rules);
    expect(findings.some((x) => x.code === 'unknown-topology-edge')).toBe(true);
  });
});
