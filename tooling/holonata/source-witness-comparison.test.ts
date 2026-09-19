import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { documentIntakeToHIR } from '../../src/lib/holonata/document-intake';
import { applySourceWitnessReconciliation } from '../../src/lib/holonata/source-witness-reconciliation';
import {
  applySourceWitnessComparison,
  comparisonEvidenceRefs,
  projectSourceWitnessComparison,
} from '../../src/lib/holonata/source-witness-comparison';
import { decodeHSN, encodeHSN } from '../../src/lib/holonata/hsn';

const intake = JSON.parse(
  readFileSync(
    new URL('../../research/corpora/oahspe-1882-intake-v0.1.json', import.meta.url),
    'utf8',
  ),
);
const reconciliation = JSON.parse(
  readFileSync(
    new URL('../../research/corpora/oahspe-1882-witness-reconciliation-v0.4.json', import.meta.url),
    'utf8',
  ),
);
const comparison = JSON.parse(
  readFileSync(
    new URL('../../research/corpora/oahspe-1882-witness-comparison-v0.5.json', import.meta.url),
    'utf8',
  ),
);

const reconciled = () =>
  applySourceWitnessReconciliation(documentIntakeToHIR(intake), reconciliation);

describe('HOLNAANATA source witness comparison', () => {
  test('records a bounded comparison event without rewriting the original alignment', () => {
    const base = reconciled();
    const original = base.relations.find(
      (item) => item.id === 'relation:oahspe:locator-alignment:opening-01',
    );
    const next = applySourceWitnessComparison(base, comparison);
    const stillOriginal = next.relations.find(
      (item) => item.id === 'relation:oahspe:locator-alignment:opening-01',
    );
    const projected = projectSourceWitnessComparison(
      next,
      'relation:oahspe:locator-alignment:opening-01',
    );

    expect(stillOriginal).toEqual(original);
    expect(projected.currentResult).toBe('unresolved');
    expect(projected.latestComparisonRef).toBe(
      'event:oahspe:comparison:opening-01:metadata-review',
    );
    expect(projected.originalAlignmentRewritten).toBe(false);
    expect(projected.conflictResolutionOwnedHere).toBe(false);
  });

  test('comparison evidence remains attributable to existing provenance receipts', () => {
    const next = applySourceWitnessComparison(reconciled(), comparison);
    const event = next.events.find(
      (item) => item.id === 'event:oahspe:comparison:opening-01:metadata-review',
    );
    expect(event).toBeDefined();
    expect(comparisonEvidenceRefs(event!)).toEqual([
      'provenance:locator:oahspe:scan:opening-01',
      'provenance:locator:oahspe:text:opening-01',
    ]);
  });

  test('later comparison can supersede the latest comparison without deleting history', () => {
    const first = applySourceWitnessComparison(reconciled(), comparison);
    const secondInput = {
      ...comparison,
      id: 'event:oahspe:comparison:opening-01:bounded-text',
      method: 'bounded-text',
      result: 'equivalent',
      comparedAt: '2026-09-19T05:41:00Z',
      predecessorComparisonRef: comparison.id,
      provenanceSource: 'review://skills-foundry/oahspe-opening-01-bounded-text',
      note: 'Synthetic test-only adjudication of the bounded span.'
    };
    const second = applySourceWitnessComparison(first, secondInput);
    const projected = projectSourceWitnessComparison(
      second,
      'relation:oahspe:locator-alignment:opening-01',
    );

    expect(projected.currentResult).toBe('equivalent');
    expect(projected.historyComparisonRefs).toEqual([
      'event:oahspe:comparison:opening-01:metadata-review',
      'event:oahspe:comparison:opening-01:bounded-text',
    ]);
    expect(second.events.some((event) => event.id === comparison.id)).toBe(true);
    expect(second.relations).toContainEqual(expect.objectContaining({
      from: 'event:oahspe:comparison:opening-01:bounded-text',
      type: 'source-comparison-supersedes',
      to: comparison.id,
    }));
  });

  test('parallel or backward comparison lineage fails closed instead of inventing a winner', () => {
    const first = applySourceWitnessComparison(reconciled(), comparison);

    const missingPredecessor = {
      ...comparison,
      id: 'event:oahspe:comparison:opening-01:parallel',
      comparedAt: '2026-09-19T05:42:00Z',
    };
    expect(() => applySourceWitnessComparison(first, missingPredecessor)).toThrow(
      'parallel result requires conflict handling',
    );

    const older = {
      ...comparison,
      id: 'event:oahspe:comparison:opening-01:older',
      predecessorComparisonRef: comparison.id,
      comparedAt: '2026-09-19T05:39:00Z',
    };
    expect(() => applySourceWitnessComparison(first, older)).toThrow(
      'precedes latest comparison',
    );
  });

  test('unknown evidence and mismatched locator pairs fail closed', () => {
    const unknownEvidence = {
      ...comparison,
      id: 'event:oahspe:comparison:opening-01:unknown-evidence',
      evidenceRefs: ['provenance:missing'],
    };
    expect(() => applySourceWitnessComparison(reconciled(), unknownEvidence)).toThrow(
      'Unknown comparison evidence receipt',
    );

    const mismatch = {
      ...comparison,
      id: 'event:oahspe:comparison:opening-01:mismatch',
      rightLocatorRef: 'locator:oahspe:text:opening-02',
    };
    expect(() => applySourceWitnessComparison(reconciled(), mismatch)).toThrow(
      'does not match alignment',
    );
  });

  test('comparison history round-trips deterministically through HSN', () => {
    const next = applySourceWitnessComparison(reconciled(), comparison);
    const encoded = encodeHSN(next);
    expect(encodeHSN(decodeHSN(encoded).document)).toBe(encoded);
  });
});
