import { expect, test } from 'bun:test';
import {
  admit,
  importFindings,
  projectionFindings,
  type ImportEnvelope,
  type ProjectionReceipt,
} from '../../src/lib/holonata';

const source: ImportEnvelope<null> = {
  id: 'import-1',
  sourceSystem: 'source',
  sourceRef: 'source:record',
  observedAt: '2026-11-25T00:00:00Z',
  payload: null,
  authorityImported: false,
};

test('imports require source provenance and carry no authority', () => {
  expect(importFindings(source)).toEqual([]);
  expect(importFindings({ ...source, sourceRef: ' ' })).toHaveLength(1);
  expect(importFindings({ ...source, observedAt: 'invalid' })).toHaveLength(1);
  const unauthorized = { ...source, authorityImported: true } as unknown as typeof source;
  expect(importFindings(unauthorized)).toEqual(['imports cannot carry authority']);
});

test('reconstruction admits only finite, nonnegative demand inside all limits', () => {
  const budget = { maxDepth: 2, maxRecords: 3, maxBytes: 4, maxMillis: 5 };
  const demand = { depth: 2, records: 3, bytes: 4, millis: 4.5 };
  expect(admit(budget, demand)).toBe(true);
  expect(admit(budget, { ...demand, bytes: 5 })).toBe(false);
  expect(admit(budget, { ...demand, bytes: -1 })).toBe(false);
  expect(admit(budget, { ...demand, records: 1.5 })).toBe(false);
  expect(admit(budget, { ...demand, millis: NaN })).toBe(false);
  expect(admit({ ...budget, maxMillis: Infinity }, demand)).toBe(false);
});

test('projections require source refs and preserve authority and mutation boundaries', () => {
  const receipt: ProjectionReceipt = {
    id: 'projection-1',
    sourceRefs: ['source:record'],
    renderedRefs: [],
    authorityGranted: false,
    canonicalMutation: false,
  };
  expect(projectionFindings(receipt)).toEqual([]);
  expect(projectionFindings({ ...receipt, sourceRefs: [] })).toHaveLength(1);
  expect(projectionFindings({ ...receipt, sourceRefs: [' '] })).toHaveLength(1);
  const mutated = { ...receipt, canonicalMutation: true } as unknown as ProjectionReceipt;
  expect(projectionFindings(mutated)).toEqual(['projection crossed canonical boundary']);
});
