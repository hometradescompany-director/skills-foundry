export const HOLNAANATA_TYPED_ABSENCE_CONTRACT =
  'HolnaanataTypedAbsence/v1.4' as const;

export type AbsenceKind =
  | 'not-searched'
  | 'searched-no-adequate-match'
  | 'inaccessible'
  | 'unavailable'
  | 'cannot-locate'
  | 'outside-scope'
  | 'evidenced-deleted'
  | 'superseded'
  | 'corrupted'
  | 'contradictory'
  | 'provenance-lost'
  | 'status-unknown';

export type AbsenceStanding = 'open' | 'resolved' | 'superseded';

export interface TypedAbsenceRecord {
  id: string;
  targetRef: string;
  kind: AbsenceKind;
  scopeRef: string;
  observedAt: string;
  sourceRef: string;
  provenanceRef: string;
  note?: string;
}

export interface AbsenceResolution {
  id: string;
  absenceId: string;
  standing: Exclude<AbsenceStanding, 'open'>;
  resolutionRef: string;
  resolvedAt: string;
  provenanceRef: string;
  note?: string;
}

export interface AbsenceProjection {
  contract: typeof HOLNAANATA_TYPED_ABSENCE_CONTRACT;
  absence: TypedAbsenceRecord;
  standing: AbsenceStanding;
  latestResolution: AbsenceResolution | null;
  sourceAbsencePreserved: true;
  provesNeverHappened: false;
  authorityGranted: false;
}

export interface AbsenceClaimBoundary {
  kind: AbsenceKind;
  claim:
    | 'not-investigated'
    | 'search-miss-only'
    | 'access-gap'
    | 'availability-gap'
    | 'locator-gap'
    | 'scope-gap'
    | 'evidenced-deletion'
    | 'historically-superseded'
    | 'source-corruption'
    | 'contradiction-open'
    | 'provenance-gap'
    | 'unknown-status';
  mayClaimNeverExisted: false;
}

const iso = (value: string, field: string): string => {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`${field} must be a valid timestamp`);
  }
  return new Date(parsed).toISOString();
};

export function typedAbsenceFindings(
  records: readonly TypedAbsenceRecord[],
  resolutions: readonly AbsenceResolution[] = [],
): string[] {
  const findings: string[] = [];
  const absenceIds = new Set<string>();
  const resolutionIds = new Set<string>();

  for (const record of records) {
    if (!record.id) findings.push('absence id is required');
    if (absenceIds.has(record.id)) findings.push(`duplicate absence id: ${record.id}`);
    absenceIds.add(record.id);

    if (!record.targetRef) findings.push(`${record.id}: targetRef is required`);
    if (!record.scopeRef) findings.push(`${record.id}: scopeRef is required`);
    if (!record.sourceRef) findings.push(`${record.id}: sourceRef is required`);
    if (!record.provenanceRef) findings.push(`${record.id}: provenanceRef is required`);
    if (!record.observedAt || !Number.isFinite(Date.parse(record.observedAt))) {
      findings.push(`${record.id}: observedAt must be a valid timestamp`);
    }
  }

  for (const resolution of resolutions) {
    if (!resolution.id) findings.push('resolution id is required');
    if (resolutionIds.has(resolution.id)) {
      findings.push(`duplicate resolution id: ${resolution.id}`);
    }
    resolutionIds.add(resolution.id);

    if (!absenceIds.has(resolution.absenceId)) {
      findings.push(
        `${resolution.id}: unknown absenceId ${resolution.absenceId}`,
      );
    }
    if (!resolution.resolutionRef) {
      findings.push(`${resolution.id}: resolutionRef is required`);
    }
    if (!resolution.provenanceRef) {
      findings.push(`${resolution.id}: provenanceRef is required`);
    }
    if (!resolution.resolvedAt || !Number.isFinite(Date.parse(resolution.resolvedAt))) {
      findings.push(`${resolution.id}: resolvedAt must be a valid timestamp`);
    }
  }

  return findings;
}

export function absenceClaimBoundary(kind: AbsenceKind): AbsenceClaimBoundary {
  const claim: AbsenceClaimBoundary['claim'] =
    kind === 'not-searched'
      ? 'not-investigated'
      : kind === 'searched-no-adequate-match'
        ? 'search-miss-only'
        : kind === 'inaccessible'
          ? 'access-gap'
          : kind === 'unavailable'
            ? 'availability-gap'
            : kind === 'cannot-locate'
              ? 'locator-gap'
              : kind === 'outside-scope'
                ? 'scope-gap'
                : kind === 'evidenced-deleted'
                  ? 'evidenced-deletion'
                  : kind === 'superseded'
                    ? 'historically-superseded'
                    : kind === 'corrupted'
                      ? 'source-corruption'
                      : kind === 'contradictory'
                        ? 'contradiction-open'
                        : kind === 'provenance-lost'
                          ? 'provenance-gap'
                          : 'unknown-status';

  return {
    kind,
    claim,
    mayClaimNeverExisted: false,
  };
}

export function appendAbsenceResolution(
  records: readonly TypedAbsenceRecord[],
  resolutions: readonly AbsenceResolution[],
  resolution: AbsenceResolution,
): AbsenceResolution[] {
  const findings = typedAbsenceFindings(records, [...resolutions, resolution]);
  if (findings.length > 0) {
    throw new Error(`Invalid typed absence resolution: ${findings.join(', ')}`);
  }

  const prior = resolutions
    .filter((item) => item.absenceId === resolution.absenceId)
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

  return [...resolutions, {
    ...resolution,
    resolvedAt: iso(resolution.resolvedAt, 'resolvedAt'),
  }];
}

export function projectAbsenceStanding(
  record: TypedAbsenceRecord,
  resolutions: readonly AbsenceResolution[],
): AbsenceProjection {
  const relevant = resolutions
    .filter((resolution) => resolution.absenceId === record.id)
    .sort((a, b) => Date.parse(a.resolvedAt) - Date.parse(b.resolvedAt));

  const latest = relevant.at(-1) ?? null;

  return {
    contract: HOLNAANATA_TYPED_ABSENCE_CONTRACT,
    absence: {
      ...record,
      observedAt: iso(record.observedAt, 'observedAt'),
    },
    standing: latest?.standing ?? 'open',
    latestResolution: latest,
    sourceAbsencePreserved: true,
    provesNeverHappened: false,
    authorityGranted: false,
  };
}

export interface SearchMissReceipt {
  contract: typeof HOLNAANATA_TYPED_ABSENCE_CONTRACT;
  queryRef: string;
  scopeRef: string;
  targetRef: string;
  result: 'searched-no-adequate-match';
  absenceId: string;
  claimBoundary: AbsenceClaimBoundary;
}

/**
 * Convenience constructor for the continuity-critical distinction:
 * a retrieval miss is an event about the search, not proof that the target
 * event or artifact never existed.
 */
export function searchMissReceipt(
  queryRef: string,
  scopeRef: string,
  targetRef: string,
  absenceId: string,
): SearchMissReceipt {
  if (!queryRef || !scopeRef || !targetRef || !absenceId) {
    throw new Error('search miss receipt requires query, scope, target and absence ids');
  }

  return {
    contract: HOLNAANATA_TYPED_ABSENCE_CONTRACT,
    queryRef,
    scopeRef,
    targetRef,
    result: 'searched-no-adequate-match',
    absenceId,
    claimBoundary: absenceClaimBoundary('searched-no-adequate-match'),
  };
}
