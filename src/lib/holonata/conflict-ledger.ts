export const HOLNAANATA_CONFLICT_LEDGER_CONTRACT =
  'HolnaanataConflictLedger/v1.5' as const;

export type ClaimStanding =
  | 'observed'
  | 'declared'
  | 'derived'
  | 'hypothesis'
  | 'contradicted'
  | 'unknown';

export interface SemanticClaim {
  id: string;
  targetRef: string;
  predicate: string;
  valueRef: string;
  standing: ClaimStanding;
  sourceRef: string;
  observedAt: string;
  provenanceRef: string;
}

export type ConflictKind =
  | 'contradictory-value'
  | 'authority-conflict'
  | 'identity-conflict'
  | 'temporal-conflict'
  | 'relationship-conflict'
  | 'other';

export interface SemanticConflict {
  id: string;
  leftClaimRef: string;
  rightClaimRef: string;
  kind: ConflictKind;
  openedAt: string;
  provenanceRef: string;
  note?: string;
}

export type ConflictResolutionMode =
  | 'left-governs'
  | 'right-governs'
  | 'both-contextual'
  | 'superseded-by'
  | 'unresolved-after-review';

export interface ConflictResolution {
  id: string;
  conflictRef: string;
  mode: ConflictResolutionMode;
  resolvedAt: string;
  resolutionRef: string;
  provenanceRef: string;
  supersedingClaimRef?: string;
  note?: string;
}

export type ClaimCorrectionEffect =
  | 'corrects'
  | 'narrows'
  | 'renames'
  | 'reattributes'
  | 'supersedes';

export interface ClaimCorrection {
  id: string;
  correctedClaimRef: string;
  replacementClaimRef: string;
  sourceRef: string;
  provenanceRef: string;
  at: string;
  effect: ClaimCorrectionEffect;
}

export interface ConflictProjection {
  contract: typeof HOLNAANATA_CONFLICT_LEDGER_CONTRACT;
  conflict: SemanticConflict;
  leftClaim: SemanticClaim;
  rightClaim: SemanticClaim;
  status: 'open' | 'resolved' | 'reviewed-unresolved';
  latestResolution: ConflictResolution | null;
  governingClaimRefs: readonly string[];
  historicalClaimRefs: readonly string[];
  claimsDeleted: false;
  truthInvented: false;
  authorityGranted: false;
}

export interface ConflictCandidate {
  id: string;
  leftClaimRef: string;
  rightClaimRef: string;
  targetRef: string;
  predicate: string;
  kind: 'contradictory-value';
  standing: 'candidate';
  requiresReview: true;
}

const iso = (value: string, field: string): string => {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error(`${field} must be a valid timestamp`);
  return new Date(parsed).toISOString();
};

export function conflictLedgerFindings(
  claims: readonly SemanticClaim[],
  conflicts: readonly SemanticConflict[],
  resolutions: readonly ConflictResolution[] = [],
): string[] {
  const findings: string[] = [];
  const claimIds = new Set<string>();
  const conflictIds = new Set<string>();
  const resolutionIds = new Set<string>();

  for (const claim of claims) {
    if (!claim.id) findings.push('claim id is required');
    if (claimIds.has(claim.id)) findings.push(`duplicate claim id: ${claim.id}`);
    claimIds.add(claim.id);
    if (!claim.targetRef) findings.push(`${claim.id}: targetRef is required`);
    if (!claim.predicate) findings.push(`${claim.id}: predicate is required`);
    if (!claim.valueRef) findings.push(`${claim.id}: valueRef is required`);
    if (!claim.sourceRef) findings.push(`${claim.id}: sourceRef is required`);
    if (!claim.provenanceRef) findings.push(`${claim.id}: provenanceRef is required`);
    if (!claim.observedAt || !Number.isFinite(Date.parse(claim.observedAt))) {
      findings.push(`${claim.id}: observedAt must be a valid timestamp`);
    }
  }

  for (const conflict of conflicts) {
    if (!conflict.id) findings.push('conflict id is required');
    if (conflictIds.has(conflict.id)) findings.push(`duplicate conflict id: ${conflict.id}`);
    conflictIds.add(conflict.id);

    if (conflict.leftClaimRef === conflict.rightClaimRef) {
      findings.push(`${conflict.id}: conflict sides are identical`);
    }
    if (!claimIds.has(conflict.leftClaimRef)) {
      findings.push(`${conflict.id}: unknown left claim ${conflict.leftClaimRef}`);
    }
    if (!claimIds.has(conflict.rightClaimRef)) {
      findings.push(`${conflict.id}: unknown right claim ${conflict.rightClaimRef}`);
    }
    if (!conflict.provenanceRef) {
      findings.push(`${conflict.id}: provenanceRef is required`);
    }
    if (!conflict.openedAt || !Number.isFinite(Date.parse(conflict.openedAt))) {
      findings.push(`${conflict.id}: openedAt must be a valid timestamp`);
    }
  }

  for (const resolution of resolutions) {
    if (!resolution.id) findings.push('resolution id is required');
    if (resolutionIds.has(resolution.id)) {
      findings.push(`duplicate resolution id: ${resolution.id}`);
    }
    resolutionIds.add(resolution.id);

    if (!conflictIds.has(resolution.conflictRef)) {
      findings.push(
        `${resolution.id}: unknown conflictRef ${resolution.conflictRef}`,
      );
    }
    if (!resolution.resolutionRef) {
      findings.push(`${resolution.id}: resolutionRef is required`);
    }
    if (!resolution.provenanceRef) {
      findings.push(`${resolution.id}: provenanceRef is required`);
    }
    if (
      !resolution.resolvedAt ||
      !Number.isFinite(Date.parse(resolution.resolvedAt))
    ) {
      findings.push(`${resolution.id}: resolvedAt must be a valid timestamp`);
    }
    if (
      resolution.mode === 'superseded-by' &&
      !resolution.supersedingClaimRef
    ) {
      findings.push(
        `${resolution.id}: superseded-by requires supersedingClaimRef`,
      );
    }
    if (
      resolution.supersedingClaimRef &&
      !claimIds.has(resolution.supersedingClaimRef)
    ) {
      findings.push(
        `${resolution.id}: unknown superseding claim ${resolution.supersedingClaimRef}`,
      );
    }
  }

  return findings;
}

export function correctionLedgerFindings(
  claims: readonly SemanticClaim[],
  corrections: readonly ClaimCorrection[],
): string[] {
  const findings: string[] = [];
  const claimIds = new Set(claims.map((claim) => claim.id));
  const correctionIds = new Set<string>();
  let previousAt = Number.NEGATIVE_INFINITY;

  for (const correction of corrections) {
    if (!correction.id) findings.push('correction id is required');
    if (correctionIds.has(correction.id)) {
      findings.push(`duplicate correction id: ${correction.id}`);
    }
    correctionIds.add(correction.id);

    if (!claimIds.has(correction.correctedClaimRef)) {
      findings.push(
        `${correction.id}: unknown corrected claim ${correction.correctedClaimRef}`,
      );
    }
    if (!claimIds.has(correction.replacementClaimRef)) {
      findings.push(
        `${correction.id}: unknown replacement claim ${correction.replacementClaimRef}`,
      );
    }
    if (correction.correctedClaimRef === correction.replacementClaimRef) {
      findings.push(`${correction.id}: correction cannot target itself`);
    }
    if (!correction.sourceRef) findings.push(`${correction.id}: sourceRef is required`);
    if (!correction.provenanceRef) {
      findings.push(`${correction.id}: provenanceRef is required`);
    }
    if (!correction.at || !Number.isFinite(Date.parse(correction.at))) {
      findings.push(`${correction.id}: at must be a valid timestamp`);
    } else {
      const currentAt = Date.parse(correction.at);
      if (currentAt < previousAt) {
        findings.push(`${correction.id}: correction ledger is not append-ordered`);
      }
      previousAt = currentAt;
    }
  }

  return findings;
}

export function appendClaimCorrection(
  claims: readonly SemanticClaim[],
  corrections: readonly ClaimCorrection[],
  correction: ClaimCorrection,
): ClaimCorrection[] {
  const next = [...corrections, correction];
  const findings = correctionLedgerFindings(claims, next);
  if (findings.length > 0) {
    throw new Error(`Invalid claim correction: ${findings.join(', ')}`);
  }

  return [
    ...corrections,
    { ...correction, at: iso(correction.at, 'at') },
  ];
}

export function detectDirectConflictCandidates(
  claims: readonly SemanticClaim[],
): ConflictCandidate[] {
  const candidates: ConflictCandidate[] = [];
  const sorted = [...claims].sort((a, b) => a.id.localeCompare(b.id));

  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      const left = sorted[i]!;
      const right = sorted[j]!;
      if (
        left.targetRef === right.targetRef &&
        left.predicate === right.predicate &&
        left.valueRef !== right.valueRef
      ) {
        candidates.push({
          id: `candidate:${left.id}:${right.id}`,
          leftClaimRef: left.id,
          rightClaimRef: right.id,
          targetRef: left.targetRef,
          predicate: left.predicate,
          kind: 'contradictory-value',
          standing: 'candidate',
          requiresReview: true,
        });
      }
    }
  }

  return candidates;
}

export function appendConflictResolution(
  claims: readonly SemanticClaim[],
  conflicts: readonly SemanticConflict[],
  resolutions: readonly ConflictResolution[],
  resolution: ConflictResolution,
): ConflictResolution[] {
  const all = [...resolutions, resolution];
  const findings = conflictLedgerFindings(claims, conflicts, all);
  if (findings.length > 0) {
    throw new Error(`Invalid conflict resolution: ${findings.join(', ')}`);
  }

  const prior = resolutions
    .filter((item) => item.conflictRef === resolution.conflictRef)
    .sort((a, b) => Date.parse(a.resolvedAt) - Date.parse(b.resolvedAt));
  const latest = prior.at(-1);

  if (
    latest &&
    Date.parse(resolution.resolvedAt) < Date.parse(latest.resolvedAt)
  ) {
    throw new Error(
      `${resolution.id}: resolution time precedes latest resolution ${latest.id}`,
    );
  }

  return [
    ...resolutions,
    {
      ...resolution,
      resolvedAt: iso(resolution.resolvedAt, 'resolvedAt'),
    },
  ];
}

function governingClaims(
  conflict: SemanticConflict,
  resolution: ConflictResolution | null,
): string[] {
  if (!resolution) return [];
  if (resolution.mode === 'left-governs') return [conflict.leftClaimRef];
  if (resolution.mode === 'right-governs') return [conflict.rightClaimRef];
  if (resolution.mode === 'both-contextual') {
    return [conflict.leftClaimRef, conflict.rightClaimRef].sort();
  }
  if (resolution.mode === 'superseded-by') {
    return resolution.supersedingClaimRef
      ? [resolution.supersedingClaimRef]
      : [];
  }
  return [];
}

export function projectConflict(
  claims: readonly SemanticClaim[],
  conflict: SemanticConflict,
  resolutions: readonly ConflictResolution[],
): ConflictProjection {
  const findings = conflictLedgerFindings(claims, [conflict], resolutions);
  if (findings.length > 0) {
    throw new Error(`Invalid conflict projection: ${findings.join(', ')}`);
  }

  const leftClaim = claims.find((claim) => claim.id === conflict.leftClaimRef)!;
  const rightClaim = claims.find((claim) => claim.id === conflict.rightClaimRef)!;
  const relevant = resolutions
    .filter((resolution) => resolution.conflictRef === conflict.id)
    .sort((a, b) => Date.parse(a.resolvedAt) - Date.parse(b.resolvedAt));
  const latest = relevant.at(-1) ?? null;

  return {
    contract: HOLNAANATA_CONFLICT_LEDGER_CONTRACT,
    conflict: {
      ...conflict,
      openedAt: iso(conflict.openedAt, 'openedAt'),
    },
    leftClaim,
    rightClaim,
    status:
      latest?.mode === 'unresolved-after-review'
        ? 'reviewed-unresolved'
        : latest
          ? 'resolved'
          : 'open',
    latestResolution: latest,
    governingClaimRefs: governingClaims(conflict, latest),
    historicalClaimRefs: [
      conflict.leftClaimRef,
      conflict.rightClaimRef,
    ].sort(),
    claimsDeleted: false,
    truthInvented: false,
    authorityGranted: false,
  };
}
