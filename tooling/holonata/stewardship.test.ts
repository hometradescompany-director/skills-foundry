import { describe, expect, test } from 'bun:test';
import { decide, stewardshipFindings } from '../../src/lib/holonata/stewardship';

describe('Holoñata stewardship', () => {
  const allow = [{ id: 'a1', actorId: 'agent', capability: 'read', resourceId: 'r', effect: 'allow' as const, issuedBy: 'owner', evidenceRef: 'p1', validFrom: '2026-01-01' }];
  test('uses explicit scoped authority', () => {
    expect(stewardshipFindings(allow)).toEqual([]);
    expect(decide(allow, 'agent', 'read', 'r', '2026-09-18')).toBe('allow');
  });
  test('fails closed and deny dominates', () => {
    expect(decide([], 'agent', 'read', 'r', '2026-09-18')).toBe('deny');
    expect(decide([...allow, { ...allow[0], id: 'd1', effect: 'deny' as const }], 'agent', 'read', 'r', '2026-09-18')).toBe('deny');
  });
});
