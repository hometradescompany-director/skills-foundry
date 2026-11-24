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
  test('preserves document section hierarchy order and claim containment', () => {
    const doc = documentIntakeToHIR(oahspeFixture);

    expect(doc.identities.some((identity) => identity.id === 'section:oahspe:oahspe')).toBe(true);
    expect(doc.identities.some((identity) => identity.id === 'section:oahspe:voice-of-man')).toBe(true);

    expect(doc.relations).toContainEqual(expect.objectContaining({
      from: 'section:oahspe:oahspe',
      type: 'source-section-child-of',
      to: 'document:oahspe-1882',
      standing: 'observed',
    }));
    expect(doc.relations).toContainEqual(expect.objectContaining({
      from: 'section:oahspe:oahspe',
      type: 'source-section-precedes',
      to: 'section:oahspe:voice-of-man',
      standing: 'observed',
    }));

    const containedEvents = doc.relations.filter(
      (relation) => relation.from === 'section:oahspe:oahspe' && relation.type === 'source-section-contains-event',
    );
    expect(containedEvents).toHaveLength(5);

    const sectionReceipt = doc.provenance.find(
      (receipt) => receipt.target === 'section:oahspe:oahspe',
    );
    expect(sectionReceipt?.standing).toBe('observed');
    expect(sectionReceipt?.locator).toContain('entry 08');
  });

  test('section topology fails closed on cycles duplicate sibling order and unknown anchors', () => {
    const cycle = structuredClone(oahspeFixture);
    cycle.sections[0].parentId = 'section:oahspe:voice-of-man';
    cycle.sections[1].parentId = 'section:oahspe:oahspe';
    expect(() => documentIntakeToHIR(cycle)).toThrow('cycle');

    const duplicateOrder = structuredClone(oahspeFixture);
    duplicateOrder.sections[1].order = duplicateOrder.sections[0].order;
    expect(() => documentIntakeToHIR(duplicateOrder)).toThrow('Duplicate source section order');

    const unknownAnchor = structuredClone(oahspeFixture);
    unknownAnchor.events[0].sectionId = 'section:oahspe:missing';
    expect(() => documentIntakeToHIR(unknownAnchor)).toThrow('unknown section');
  });

  test('anchors claims to source spans and preserves typed directed chains', () => {
    const doc = documentIntakeToHIR(oahspeFixture);

    expect(doc.identities.filter((identity) => identity.kind === 'source-span')).toHaveLength(5);
    expect(doc.relations).toContainEqual(expect.objectContaining({
      id: 'relation:oahspe:opening:jehovih-directs-angels',
      from: 'identity:oahspe:jehovih',
      type: 'source-directs',
      to: 'identity:oahspe:angels',
      standing: 'declared',
    }));
    expect(doc.relations).toContainEqual(expect.objectContaining({
      id: 'relation:oahspe:opening:angels-teach-man',
      from: 'identity:oahspe:angels',
      type: 'source-teaches',
      to: 'identity:oahspe:man',
      standing: 'declared',
    }));

    expect(doc.relations).toContainEqual(expect.objectContaining({
      from: 'span:oahspe:opening:02',
      type: 'source-span-supports-relation',
      to: 'relation:oahspe:opening:jehovih-directs-angels',
      standing: 'derived',
    }));

    const chainReceipt = doc.provenance.find(
      (receipt) => receipt.target === 'relation:oahspe:opening:jehovih-directs-angels',
    );
    expect(chainReceipt?.locator).toBe('Oahspe opening, verse 2');
    expect(chainReceipt?.standing).toBe('declared');
  });

  test('source spans fail closed on inverted offsets duplicate order and anchor mismatches', () => {
    const inverted = structuredClone(oahspeFixture);
    inverted.spans[0].startOffset = 20;
    inverted.spans[0].endOffset = 10;
    expect(() => documentIntakeToHIR(inverted)).toThrow('endOffset before startOffset');

    const duplicateSpanOrder = structuredClone(oahspeFixture);
    duplicateSpanOrder.spans[1].order = duplicateSpanOrder.spans[0].order;
    expect(() => documentIntakeToHIR(duplicateSpanOrder)).toThrow('Duplicate source span order');

    const mismatch = structuredClone(oahspeFixture);
    mismatch.events[0].sectionId = 'section:oahspe:voice-of-man';
    expect(() => documentIntakeToHIR(mismatch)).toThrow('span/section anchor mismatch');

    const missingChainSpan = structuredClone(oahspeFixture);
    missingChainSpan.chains[0].spanId = 'span:oahspe:missing';
    expect(() => documentIntakeToHIR(missingChainSpan)).toThrow('unknown span');
  });

});
