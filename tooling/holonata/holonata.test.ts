import { describe, expect, test } from 'bun:test';
import {
  GENERATIVE_ARITY_LADDER,
  PINATA_LINEAGE,
  PINATA_MECHANIC,
  PINATA_OPERATIONS,
  pinataOperationForHolonTransformation,
  pinataTransitionFindings,
} from '../../src/lib/holonata/generative-cycle';
import { canonicalHSN, decodeHSN, encodeHSN, HSN_LIMITS } from '../../src/lib/holonata/hsn';
import { addIdentity, addRelation, createHIR, validateHIR } from '../../src/lib/holonata/hir';
import { HSL } from '../../src/lib/holonata/hsl';
import { holonataCoreFindings, holonataInvariantFindings } from '../../src/lib/holonata/invariants';
import { HIRDocumentSchema, parseHIRDocument, safeParseHIRDocument } from '../../src/lib/holonata/schema';
import {
  collapseProjectedCell,
  createSpotlightProjectionFrame,
  projectSpotlightMatrix,
  projectionMultiplicities,
  spotlightProjectionFindings,
} from '../../src/lib/holonata/spotlight';
import { HSL_CORE_SYMBOLS, resolveSemanticSymbol, semanticAddress, semanticSymbolRegistryViolations } from '../../src/lib/holonata/symbols';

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

  test('HSL fusion and fission constructors produce canonical HIR/HSN without collapsing lineage', () => {
    const fused = HSL.fusion({
      id: 'crew-formed',
      sources: [
        { id: 'alice', kind: 'agent' },
        { id: 'atlas', kind: 'system' },
      ],
      output: { id: 'alice-atlas-dyad', kind: 'composite' },
      actor: { id: 'steward', kind: 'human' },
      at: '2026-09-20T06:10:00+10:00',
      provenanceSource: 'fixture://fusion-hsl',
    });

    expect(validateHIR(fused)).toEqual({ ok: true, issues: [] });
    expect(fused.events.map((event) => event.type)).toContain('holon.fused');
    expect(fused.identities.map((identity) => identity.id).sort()).toEqual([
      'identity:alice',
      'identity:alice-atlas-dyad',
      'identity:atlas',
      'identity:steward',
    ]);
    expect(fused.relations).toHaveLength(2);

    const fusedEncoded = encodeHSN(fused);
    expect(encodeHSN(decodeHSN(fusedEncoded).document)).toBe(fusedEncoded);

    const split = HSL.fission({
      id: 'cell-divided',
      source: { id: 'cell', kind: 'composite' },
      outputs: [
        { id: 'cell-a', kind: 'cell' },
        { id: 'cell-b', kind: 'cell' },
      ],
      at: '2026-09-20T06:11:00+10:00',
      provenanceSource: 'fixture://fission-hsl',
      declaredLoss: ['shared-transient-state'],
    });

    expect(validateHIR(split)).toEqual({ ok: true, issues: [] });
    expect(split.events.map((event) => event.type)).toContain('holon.fissioned');
    expect(split.identities.map((identity) => identity.id).sort()).toEqual([
      'identity:cell',
      'identity:cell-a',
      'identity:cell-b',
    ]);
    expect(split.relations).toHaveLength(2);

    const splitEncoded = encodeHSN(split);
    expect(encodeHSN(decodeHSN(splitEncoded).document)).toBe(splitEncoded);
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

  test('runtime schema rejects structurally invalid HIR before semantic use', () => {
    const invalid = { ...createHIR('schema-reject'), events: [{ id: '', type: '' }] };
    expect(HIRDocumentSchema.safeParse(invalid).success).toBe(false);
    expect(safeParseHIRDocument(invalid).success).toBe(false);
  });

  test('runtime parser also enforces HIR semantic references', () => {
    let doc = createHIR('semantic-reject');
    doc = addIdentity(doc, { id: 'identity:a' });
    doc = addRelation(doc, { id: 'relation:1', from: 'identity:a', type: 'knows', to: 'identity:missing' });
    expect(() => parseHIRDocument(doc)).toThrow('unknown-reference');
  });

  test('HSL core semantic addresses are stable and collision-free', () => {
    expect(semanticSymbolRegistryViolations()).toEqual([]);
    expect(holonataCoreFindings()).toEqual([]);
    expect(new Set(HSL_CORE_SYMBOLS.map((symbol) => symbol.address)).size).toBe(HSL_CORE_SYMBOLS.length);
    expect(semanticAddress('core', 'event', '0.1')).toBe('hsl://core/event@0.1');
    expect(resolveSemanticSymbol('E')?.address).toBe('hsl://core/event@0.1');
  });

  test('Broken Arrow invariant suite accepts a valid witnessed transition', () => {
    const doc = HSL.transition({
      id: 'reviewed',
      actorId: 'steward',
      actorKind: 'human',
      subjectId: 'artifact',
      subjectKind: 'document',
      eventType: 'artifact.reviewed',
      before: { status: 'draft' },
      after: { status: 'reviewed' },
      capability: 'review_artifact',
      authorityEffect: 'require',
      observerId: 'atlas',
      observationChannel: 'test',
      provenanceSource: 'fixture://reviewed',
    });
    expect(holonataInvariantFindings(doc)).toEqual([]);
  });

  test('Broken Arrow invariant suite rejects allow authority without a source', () => {
    const doc = HSL.transition({
      id: 'unsafe-allow',
      actorId: 'agent',
      subjectId: 'artifact',
      eventType: 'artifact.changed',
      before: { status: 'draft' },
      after: { status: 'changed' },
      capability: 'change_artifact',
      authorityEffect: 'allow',
      provenanceSource: 'fixture://unsafe-allow',
    });
    expect(holonataInvariantFindings(doc).some((x) => x.code === 'allow-without-source')).toBe(true);
  });

  test('HSN parser rejects duplicate metadata, empty payloads and structurally invalid records', () => {
    expect(() => decodeHSN('🪅HSN/0.1|"x"\nM|{}\nM|{}')).toThrow('at most one metadata');
    expect(() => decodeHSN('🪅HSN/0.1|"x"\nI|')).toThrow('Empty HSN payload');
    expect(() => decodeHSN('🪅HSN/0.1|"x"\nE|{"id":"","type":""}')).toThrow();
  });

  test('HSN parser applies bounded source and record limits', () => {
    expect(HSN_LIMITS.maxSourceChars).toBeGreaterThan(HSN_LIMITS.maxRecordChars);
    const oversized = '🪅HSN/0.1|"x"\n' + 'I|' + 'x'.repeat(HSN_LIMITS.maxRecordChars + 1);
    expect(() => decodeHSN(oversized)).toThrow('line-size limit');
  });

  test('single-focus projection turns seven canonical holons into eight visible positions without creating an eighth identity', () => {
    const canonical = ['a', 'b', 'c', 'd', 'e', 'f', 'g'] as const;
    const frame = createSpotlightProjectionFrame('frame-1', canonical, 'd');

    expect(frame.canonicalIds).toEqual(canonical);
    expect(frame.axis).toHaveLength(8);
    expect(new Set(frame.axis.map((face) => face.canonicalId)).size).toBe(7);
    expect(frame.axis.filter((face) => face.canonicalId === 'd')).toHaveLength(2);
    expect(frame.authorityGranted).toBe(false);
    expect(frame.sovereigntyGranted).toBe(false);
    expect(spotlightProjectionFindings(frame)).toEqual([]);
  });

  test('seven-by-seven canonical relation space projects to eight-by-eight and collapses losslessly by canonical identity', () => {
    const frame = createSpotlightProjectionFrame('frame-2', ['a', 'b', 'c', 'd', 'e', 'f', 'g'], 'd');
    const matrix = projectSpotlightMatrix(frame);
    const multiplicities = projectionMultiplicities(frame);

    expect(matrix).toHaveLength(64);
    expect(multiplicities).toHaveLength(49);
    expect(multiplicities.filter((entry) => entry.projectedCount === 1)).toHaveLength(36);
    expect(multiplicities.filter((entry) => entry.projectedCount === 2)).toHaveLength(12);
    expect(multiplicities.filter((entry) => entry.projectedCount === 4)).toHaveLength(1);

    const spotlightSelf = matrix.filter(
      (cell) => cell.canonicalRowId === 'd' && cell.canonicalColumnId === 'd',
    );
    expect(spotlightSelf).toHaveLength(4);
    expect(spotlightSelf.map(collapseProjectedCell)).toEqual([
      ['d', 'd'],
      ['d', 'd'],
      ['d', 'd'],
      ['d', 'd'],
    ]);
  });

  test('spotlight ownership can rotate without changing the canonical set', () => {
    const canonical = ['a', 'b', 'c', 'd', 'e', 'f', 'g'] as const;
    const first = createSpotlightProjectionFrame('frame-a', canonical, 'a');
    const later = createSpotlightProjectionFrame('frame-g', canonical, 'g');

    expect(first.canonicalIds).toEqual(later.canonicalIds);
    expect(first.spotlightId).toBe('a');
    expect(later.spotlightId).toBe('g');
    expect(first.axis.filter((face) => face.kind === 'spotlight').map((face) => face.canonicalId)).toEqual(['a']);
    expect(later.axis.filter((face) => face.kind === 'spotlight').map((face) => face.canonicalId)).toEqual(['g']);
  });

  test('spotlight projection rejects multiple canonical copies or a spotlight outside the canonical set', () => {
    expect(() => createSpotlightProjectionFrame('dup', ['a', 'a', 'b'], 'a')).toThrow('unique');
    expect(() => createSpotlightProjectionFrame('outside', ['a', 'b', 'c'], 'z')).toThrow('not present');
  });

  test('piñata mechanic records the one-two-three-many ladder and the lineage mnemonic without granting sovereignty', () => {
    expect(GENERATIVE_ARITY_LADDER).toEqual([1, 2, 3, 'many']);
    expect(PINATA_LINEAGE.map((stage) => stage.glyph)).toEqual(['•', '○', '◉', '☯']);
    expect(PINATA_MECHANIC.originStanding).toBe('outside-contract');
    expect(PINATA_MECHANIC.authorityGranted).toBe(false);
    expect(PINATA_MECHANIC.sovereigntyGranted).toBe(false);
    expect(PINATA_OPERATIONS).toContain('receive');
    expect(PINATA_OPERATIONS).toContain('incubate');
    expect(PINATA_OPERATIONS).toContain('compose');
    expect(PINATA_OPERATIONS).toContain('project');
    expect(PINATA_OPERATIONS).toContain('recur');
  });

  test('fusion and fission map into composition and differentiation without replacing their richer transformation semantics', () => {
    expect(pinataOperationForHolonTransformation('fusion')).toBe('compose');
    expect(pinataOperationForHolonTransformation('fission')).toBe('differentiate');
  });

  test('piñata transitions require attributable input output and provenance, and self-transition is explicit recursion', () => {
    expect(pinataTransitionFindings({
      operation: 'transform',
      inputId: 'event:a',
      outputId: 'event:b',
      provenanceRef: 'fixture://a-to-b',
    })).toEqual([]);

    expect(pinataTransitionFindings({
      operation: 'transform',
      inputId: 'event:a',
      outputId: 'event:a',
      provenanceRef: 'fixture://same',
    }).some((finding) => finding.code === 'self-transition-without-recur')).toBe(true);

    expect(pinataTransitionFindings({
      operation: 'recur',
      inputId: 'event:a',
      outputId: 'event:a',
      provenanceRef: 'fixture://recur',
    })).toEqual([]);
  });
});
