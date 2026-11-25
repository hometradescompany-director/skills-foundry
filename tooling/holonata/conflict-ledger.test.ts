import { describe, expect, test } from 'bun:test';
import {
  appendClaimCorrection,
  appendConflictResolution,
  conflictLedgerFindings,
  correctionLedgerFindings,
  detectDirectConflictCandidates,
  projectConflict,
  type ConflictResolution,
  type SemanticClaim,
  type SemanticConflict,
} from '../../src/lib/holonata/conflict-ledger';

const claims = (): SemanticClaim[] => [
  {
    id: 'claim:left',
    targetRef: 'entity:x',
    predicate: 'status',
    valueRef: 'status:open',
    standing: 'observed',
    sourceRef: 'source:left',
    observedAt: '2026-09-19T00:00:00Z',
    provenanceRef: 'prov:left',
  },
  {
    id: 'claim:right',
    targetRef: 'entity:x',
    predicate: 'status',
    valueRef: 'status:closed',
    standing: 'observed',
    sourceRef: 'source:right',
    observedAt: '2026-09-19T00:01:00Z',
    provenanceRef: 'prov:right',
  },
];

const conflict = (): SemanticConflict => ({
  id: 'conflict:status',
  leftClaimRef: 'claim:left',
  rightClaimRef: 'claim:right',
  kind: 'contradictory-value',
  openedAt: '2026-09-19T00:02:00Z',
  provenanceRef: 'prov:conflict',
});

describe('HOLNAANATA conflict ledger', () => {
  test('direct contradiction detection creates review candidates rather than silently deciding truth', () => {
    expect(detectDirectConflictCandidates(claims())).toEqual([
      {
        id: 'candidate:claim:left:claim:right',
        leftClaimRef: 'claim:left',
        rightClaimRef: 'claim:right',
        targetRef: 'entity:x',
        predicate: 'status',
        kind: 'contradictory-value',
        standing: 'candidate',
        requiresReview: true,
      },
    ]);
  });

  test('open conflict preserves both claims without governing winner', () => {
    const projected = projectConflict(claims(), conflict(), []);

    expect(projected.status).toBe('open');
    expect(projected.governingClaimRefs).toEqual([]);
    expect(projected.historicalClaimRefs).toEqual([
      'claim:left',
      'claim:right',
    ]);
    expect(projected.claimsDeleted).toBe(false);
    expect(projected.truthInvented).toBe(false);
  });

  test('resolution can make one claim govern current projection without deleting the other', () => {
    const resolution: ConflictResolution = {
      id: 'resolution:left',
      conflictRef: 'conflict:status',
      mode: 'left-governs',
      resolvedAt: '2026-09-19T00:03:00Z',
      resolutionRef: 'review:1',
      provenanceRef: 'prov:resolution-left',
    };

    const resolutions = appendConflictResolution(
      claims(),
      [conflict()],
      [],
      resolution,
    );
    const projected = projectConflict(
      claims(),
      conflict(),
      resolutions,
    );

    expect(projected.status).toBe('resolved');
    expect(projected.governingClaimRefs).toEqual(['claim:left']);
    expect(projected.historicalClaimRefs).toEqual([
      'claim:left',
      'claim:right',
    ]);
  });

  test('contextual resolution may preserve both claims as governing in different contexts', () => {
    const resolution: ConflictResolution = {
      id: 'resolution:contextual',
      conflictRef: 'conflict:status',
      mode: 'both-contextual',
      resolvedAt: '2026-09-19T00:03:00Z',
      resolutionRef: 'review:contextual',
      provenanceRef: 'prov:contextual',
    };

    const projected = projectConflict(
      claims(),
      conflict(),
      [resolution],
    );

    expect(projected.governingClaimRefs).toEqual([
      'claim:left',
      'claim:right',
    ]);
    expect(projected.status).toBe('resolved');
  });

  test('review may explicitly leave conflict unresolved', () => {
    const resolution: ConflictResolution = {
      id: 'resolution:unresolved',
      conflictRef: 'conflict:status',
      mode: 'unresolved-after-review',
      resolvedAt: '2026-09-19T00:03:00Z',
      resolutionRef: 'review:unresolved',
      provenanceRef: 'prov:unresolved',
    };

    const projected = projectConflict(
      claims(),
      conflict(),
      [resolution],
    );

    expect(projected.status).toBe('reviewed-unresolved');
    expect(projected.governingClaimRefs).toEqual([]);
  });

  test('superseding resolution requires an attributable superseding claim', () => {
    const resolution: ConflictResolution = {
      id: 'resolution:supersede',
      conflictRef: 'conflict:status',
      mode: 'superseded-by',
      resolvedAt: '2026-09-19T00:03:00Z',
      resolutionRef: 'review:supersede',
      provenanceRef: 'prov:supersede',
    };

    expect(
      conflictLedgerFindings(claims(), [conflict()], [resolution]),
    ).toContain(
      'resolution:supersede: superseded-by requires supersedingClaimRef',
    );
  });

  test('conflict sides cannot be the same claim', () => {
    const bad: SemanticConflict = {
      ...conflict(),
      id: 'conflict:bad',
      rightClaimRef: 'claim:left',
    };

    expect(
      conflictLedgerFindings(claims(), [bad]),
    ).toContain(
      'conflict:bad: conflict sides are identical',
    );
  });

  test('resolution chronology fails closed', () => {
    const latest: ConflictResolution = {
      id: 'resolution:latest',
      conflictRef: 'conflict:status',
      mode: 'left-governs',
      resolvedAt: '2026-09-19T02:00:00Z',
      resolutionRef: 'review:latest',
      provenanceRef: 'prov:latest',
    };
    const older: ConflictResolution = {
      id: 'resolution:older',
      conflictRef: 'conflict:status',
      mode: 'right-governs',
      resolvedAt: '2026-09-19T01:00:00Z',
      resolutionRef: 'review:older',
      provenanceRef: 'prov:older',
    };

    expect(() =>
      appendConflictResolution(
        claims(),
        [conflict()],
        [latest],
        older,
      ),
    ).toThrow('precedes latest resolution');
  });

  test('corrections append a provenance-linked successor without replacing either claim', () => {
    const originalClaims = claims();
    const replacement: SemanticClaim = {
      ...originalClaims[0]!,
      id: 'claim:left-corrected',
      valueRef: 'status:pending',
      observedAt: '2026-09-19T00:04:00Z',
      provenanceRef: 'prov:left-corrected',
    };
    const allClaims = [...originalClaims, replacement];
    const originalCorrections: Parameters<typeof appendClaimCorrection>[1] = [];
    const corrections = appendClaimCorrection(allClaims, originalCorrections, {
      id: 'correction:left',
      correctedClaimRef: 'claim:left',
      replacementClaimRef: replacement.id,
      sourceRef: 'source:correction',
      provenanceRef: 'prov:correction',
      at: '2026-09-19T02:00:00+02:00',
      effect: 'corrects',
    });

    expect(corrections[0]?.at).toBe('2026-09-19T00:00:00.000Z');
    expect(corrections[0]?.correctedClaimRef).toBe('claim:left');
    expect(corrections[0]?.replacementClaimRef).toBe(replacement.id);
    expect(originalCorrections).toEqual([]);
    expect(allClaims.map((claim) => claim.id)).toContain('claim:left');
    expect(allClaims.map((claim) => claim.id)).toContain(replacement.id);
    expect(correctionLedgerFindings(allClaims, corrections)).toEqual([]);
  });

  test('corrections reject missing source links and self-replacement', () => {
    const correction = {
      id: 'correction:invalid',
      correctedClaimRef: 'claim:left',
      replacementClaimRef: 'claim:left',
      sourceRef: '',
      provenanceRef: '',
      at: '2026-09-19T00:04:00Z',
      effect: 'supersedes' as const,
    };

    expect(correctionLedgerFindings(claims(), [correction])).toEqual([
      'correction:invalid: correction cannot target itself',
      'correction:invalid: sourceRef is required',
      'correction:invalid: provenanceRef is required',
    ]);
  });
});
