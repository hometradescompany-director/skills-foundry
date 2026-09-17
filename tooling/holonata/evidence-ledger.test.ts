import { describe, expect, test } from 'bun:test';
import { evidenceFindings, governingClaims } from '../../src/lib/holonata/evidence-ledger';

describe('Holoñata evidence ledger', () => {
  const claims = [{ id: 'c1', proposition: 'workflow passed', sourceRef: 'run:27', evidenceClass: 'direct-observation' as const, standing: 'governing' as const, confidence: 1 }];
  test('keeps governing evidence explicit', () => {
    expect(evidenceFindings(claims)).toEqual([]);
    expect(governingClaims(claims)).toHaveLength(1);
  });
  test('does not disguise typed absence as positive evidence', () => {
    const bad = [{ ...claims[0], absence: 'no-adequate-match' as const }];
    expect(evidenceFindings(bad)[0]).toContain('typed absence');
  });
});
