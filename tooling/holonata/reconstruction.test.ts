import { describe, expect, test } from 'bun:test';
import { reconstruct } from '../../src/lib/holonata/reconstruction';

describe('Holoñata semantic reconstruction', () => {
  const deltas = [
    { id: 'base', values: { status: 'draft', owner: 'a', obsolete: true }, declaredLoss: [] },
    { id: 'next', baseId: 'base', values: { status: 'ready' }, unset: ['obsolete'], declaredLoss: ['rendering-tone'] },
  ];

  test('reconstructs deterministically, handles explicit deletion and accounts for declared loss', () => {
    const result = reconstruct('next', deltas, { maxDepth: 4, maxRecords: 4, maxBytes: 1000 });
    expect(result.value).toEqual({ status: 'ready', owner: 'a' });
    expect(result.receipt.declaredLoss).toEqual(['rendering-tone']);
  });

  test('rejects cycles and expansion limits', () => {
    expect(() => reconstruct('a', [{ id: 'a', baseId: 'a', values: {}, declaredLoss: [] }], { maxDepth: 4, maxRecords: 4, maxBytes: 100 })).toThrow('cycle');
    expect(() => reconstruct('next', deltas, { maxDepth: 1, maxRecords: 1, maxBytes: 1000 })).toThrow('limit');
  });

  test('rejects ambiguous assign-and-unset deltas', () => {
    expect(() => reconstruct(
      'bad',
      [{ id: 'bad', values: { status: 'ready' }, unset: ['status'], declaredLoss: [] }],
      { maxDepth: 2, maxRecords: 2, maxBytes: 1000 },
    )).toThrow('assign and unset');
  });
});
