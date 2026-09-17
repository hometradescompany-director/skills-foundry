import { describe, expect, test } from 'bun:test';
import { canonicalHSN, decodeHSN, encodeHSN } from '../../src/lib/holonata/hsn';
import { addIdentity, addRelation, createHIR, validateHIR } from '../../src/lib/holonata/hir';
import { HSL } from '../../src/lib/holonata/hsl';

describe('Holoñata semantic core', () => {
  test('HSL transition produces valid HIR and deterministic HSN round-trip', () => {
    const doc = HSL.transition({
      id: 'quote-accepted',
      actorId: 'customer-1',
      actorKind: 'customer',
      subjectId: 'quote-7',
      subjectKind: 'quote',
      eventType: 'quote.accepted',
      before: { status: 'sent' },
      after: { status: 'accepted' },
      relationship: 'accepts',
      at: '2026-09-17T10:00:00+10:00',
      capability: 'accept_quote',
      authorityEffect: 'require',
      observerId: 'atlas',
      observationChannel: 'event-stream',
      provenanceSource: 'fixture://quote-7',
      uncertainty: 'unknown',
      uncertaintyNote: 'payment timing not observed',
      tone: 'celebratory',
    });

    expect(validateHIR(doc)).toEqual({ ok: true, issues: [] });
    const encoded = encodeHSN(doc);
    const decoded = decodeHSN(encoded).document;
    expect(validateHIR(decoded)).toEqual({ ok: true, issues: [] });
    expect(encodeHSN(decoded)).toBe(encoded);
    expect(canonicalHSN(encoded)).toBe(encoded);
    expect(encoded.startsWith('🪅HSN/0.1|')).toBe(true);
  });

  test('HIR rejects dangling semantic references', () => {
    let doc = createHIR('bad-ref');
    doc = addIdentity(doc, { id: 'identity:a' });
    doc = addRelation(doc, { id: 'relation:1', from: 'identity:a', type: 'knows', to: 'identity:missing' });
    const result = validateHIR(doc);
    expect(result.ok).toBe(false);
    expect(result.issues.some((x) => x.code === 'unknown-reference')).toBe(true);
  });

  test('projection stays separate from canonical state', () => {
    const doc = HSL.transition({
      id: 'projection-boundary',
      actorId: 'a',
      subjectId: 'b',
      eventType: 'state.changed',
      before: { value: 1 },
      after: { value: 2 },
      tone: 'ominous',
      genre: 'xianxia',
    });

    expect(doc.states.some((state) => Object.prototype.hasOwnProperty.call(state.values, 'tone'))).toBe(false);
    expect(doc.projections[0]?.tone).toBe('ominous');
    expect(doc.projections[0]?.genre).toBe('xianxia');
  });
});
