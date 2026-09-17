import { describe, expect, test } from 'bun:test';
import { activeRelationships, relationshipFindings } from '../../src/lib/holonata/relationship-graph';

describe('Holoñata relationship graph', () => {
  const edges = [{ id: 'r1', from: 'a', type: 'stewards', to: 'b', effectiveFrom: '2026-01-01', evidenceRef: 'p1' }];
  test('preserves directed active relationships', () => {
    expect(relationshipFindings(edges)).toEqual([]);
    expect(activeRelationships(edges, '2026-09-18')).toHaveLength(1);
  });
  test('rejects inverted time and forward supersession', () => {
    expect(relationshipFindings([{ ...edges[0], effectiveTo: '2025-01-01' }])).toContain('r1: invalid effective interval');
    expect(relationshipFindings([{ ...edges[0], supersedesId: 'r0' }])).toContain('r1: superseded relationship must precede successor');
  });
});
