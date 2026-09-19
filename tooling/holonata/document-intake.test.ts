import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { decodeHSN, encodeHSN } from '../../src/lib/holonata/hsn';
import { documentIntakeToHIR } from '../../src/lib/holonata/document-intake';
import { validateHIR } from '../../src/lib/holonata/hir';

const oahspeFixture = JSON.parse(
  readFileSync(
    new URL('../../research/corpora/oahspe-1882-intake-v0.1.json', import.meta.url),
    'utf8',
  ),
);

describe('Holoñata document intake', () => {
  test('projects the Oahspe seed into valid HIR without importing source authority', () => {
    const doc = documentIntakeToHIR(oahspeFixture);

    expect(validateHIR(doc)).toEqual({ ok: true, issues: [] });
    expect(doc.authority).toEqual([]);
    expect(doc.metadata?.authorityImportedFromSource).toBe(false);
    expect(doc.metadata?.importedClaimsPromotedToExternalTruth).toBe(false);

    const sourceClaims = doc.events.filter((event) => event.type.startsWith('source.claim.'));
    expect(sourceClaims).toHaveLength(5);
    expect(sourceClaims.every((event) => event.standing !== 'observed')).toBe(true);

    const chain = doc.relations.filter((relation) => relation.type === 'source-sequence-precedes');
    expect(chain).toHaveLength(4);
    expect(chain.map((relation) => [relation.from, relation.to])).toEqual([
      ['event:oahspe:opening:01', 'event:oahspe:opening:02'],
      ['event:oahspe:opening:02', 'event:oahspe:opening:03'],
      ['event:oahspe:opening:03', 'event:oahspe:opening:04'],
      ['event:oahspe:opening:04', 'event:oahspe:opening:05'],
    ]);
  });

  test('round-trips the first real document intake through HSN', () => {
    const doc = documentIntakeToHIR(oahspeFixture);
    const encoded = encodeHSN(doc);
    const decoded = decodeHSN(encoded).document;

    expect(encodeHSN(decoded)).toBe(encoded);
    expect(decoded.id).toBe('intake:oahspe-1882:opening-v0-1');
    expect(decoded.identities.some((identity) => identity.id === 'document:oahspe-1882')).toBe(true);
  });

  test('rejects an imported claim that tries to masquerade as direct observation', () => {
    const poisoned = structuredClone(oahspeFixture);
    poisoned.events[0].standing = 'observed';

    expect(() => documentIntakeToHIR(poisoned)).toThrow();
  });

  test('rejects dangling source topology instead of inventing the missing node', () => {
    const broken = structuredClone(oahspeFixture);
    broken.relations[0].to = 'event:oahspe:opening:missing';

    expect(() => documentIntakeToHIR(broken)).toThrow('unknown-reference');
  });
});
