import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { documentIntakeToHIR } from '../../src/lib/holonata/document-intake';
import {
  applySourceWitnessReconciliation,
  SourceWitnessReconciliationSchema,
} from '../../src/lib/holonata/source-witness-reconciliation';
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

describe('HOLNAANATA source witness reconciliation', () => {
  test('adds witness and locator topology without rewriting source claim standing', () => {
    const base = documentIntakeToHIR(intake);
    const beforeClaim = base.events.find((event) => event.id === 'event:oahspe:opening:01');
    const next = applySourceWitnessReconciliation(base, reconciliation);
    const afterClaim = next.events.find((event) => event.id === 'event:oahspe:opening:01');

    expect(beforeClaim?.standing).toBe('declared');
    expect(afterClaim).toEqual(beforeClaim);
    expect(next.identities.some((item) => item.id === 'witness:oahspe:wikimedia-1882-scan')).toBe(true);
    expect(next.identities.some((item) => item.id === 'locator:oahspe:scan:opening-01')).toBe(true);
    expect(next.relations).toContainEqual(expect.objectContaining({
      from: 'locator:oahspe:scan:opening-01',
      type: 'source-locator-addresses-span',
      to: 'span:oahspe:opening:01',
      standing: 'observed',
    }));
  });

  test('unresolved cross-witness alignment stays explicit instead of becoming equivalence', () => {
    const base = documentIntakeToHIR(intake);
    const next = applySourceWitnessReconciliation(base, reconciliation);

    expect(next.relations).toContainEqual(expect.objectContaining({
      id: 'relation:oahspe:locator-alignment:opening-01',
      type: 'source-locator-unresolved-to',
      standing: 'unknown',
    }));
    expect(next.uncertainty).toContainEqual(expect.objectContaining({
      target: 'relation:oahspe:locator-alignment:opening-01',
      kind: 'unknown',
    }));
  });

  test('equivalence remains a relation between distinct locator identities', () => {
    const base = documentIntakeToHIR(intake);
    const equivalent = structuredClone(reconciliation);
    equivalent.alignments[0].status = 'equivalent';
    equivalent.alignments[0].basis = 'Manual witness comparison found semantic equivalence for the bounded span.';

    const next = applySourceWitnessReconciliation(base, equivalent);
    expect(next.identities.filter((item) =>
      item.id === 'locator:oahspe:scan:opening-01'
      || item.id === 'locator:oahspe:text:opening-01',
    )).toHaveLength(2);
    expect(next.relations).toContainEqual(expect.objectContaining({
      id: 'relation:oahspe:locator-alignment:opening-01',
      type: 'source-locator-equivalent-to',
      standing: 'derived',
    }));
  });

  test('fails closed on unknown spans witnesses self-alignment and duplicate pairs', () => {
    const base = documentIntakeToHIR(intake);

    const unknownSpan = structuredClone(reconciliation);
    unknownSpan.locators[0].spanId = 'span:oahspe:missing';
    expect(() => applySourceWitnessReconciliation(base, unknownSpan)).toThrow('unknown source span');

    const unknownWitness = structuredClone(reconciliation);
    unknownWitness.locators[0].witnessId = 'witness:oahspe:missing';
    expect(() => applySourceWitnessReconciliation(base, unknownWitness)).toThrow('unknown witness');

    const self = structuredClone(reconciliation);
    self.alignments[0].toLocatorId = self.alignments[0].fromLocatorId;
    expect(() => applySourceWitnessReconciliation(base, self)).toThrow('cannot compare a locator with itself');

    const duplicate = structuredClone(reconciliation);
    duplicate.alignments.push({
      ...duplicate.alignments[0],
      id: 'relation:oahspe:locator-alignment:duplicate',
      fromLocatorId: duplicate.alignments[0].toLocatorId,
      toLocatorId: duplicate.alignments[0].fromLocatorId
    });
    expect(() => applySourceWitnessReconciliation(base, duplicate)).toThrow('Duplicate locator alignment pair');
  });

  test('reconciled HIR round-trips deterministically through HSN', () => {
    const base = documentIntakeToHIR(intake);
    const next = applySourceWitnessReconciliation(base, SourceWitnessReconciliationSchema.parse(reconciliation));
    const encoded = encodeHSN(next);
    expect(encodeHSN(decodeHSN(encoded).document)).toBe(encoded);
  });
});
