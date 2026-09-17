export type EvidenceClass = 'direct-observation' | 'source-record' | 'user-report' | 'assistant-interpretation' | 'inference' | 'hypothesis' | 'unknown';
export type EvidenceStanding = 'historical' | 'governing' | 'corrected' | 'superseded' | 'contradictory' | 'candidate';
export type TypedAbsence = 'not-searched' | 'no-adequate-match' | 'inaccessible' | 'not-retained' | 'superseded' | 'corrupted' | 'provenance-lost' | 'status-unknown';

export interface EvidenceClaim { id: string; proposition: string; sourceRef: string; evidenceClass: EvidenceClass; standing: EvidenceStanding; confidence: number; contradicts?: readonly string[]; absence?: TypedAbsence; }

export function evidenceFindings(claims: readonly EvidenceClaim[]): string[] {
  const findings: string[] = [];
  const ids = new Set(claims.map((claim) => claim.id));
  for (const claim of claims) {
    if (!claim.proposition || !claim.sourceRef) findings.push(`${claim.id}: claim requires proposition and source`);
    if (claim.confidence < 0 || claim.confidence > 1) findings.push(`${claim.id}: confidence outside 0..1`);
    for (const target of claim.contradicts ?? []) if (!ids.has(target)) findings.push(`${claim.id}: unknown contradiction target ${target}`);
    if (claim.absence && claim.evidenceClass !== 'unknown') findings.push(`${claim.id}: typed absence must use unknown evidence class`);
  }
  return findings;
}

export function governingClaims(claims: readonly EvidenceClaim[]): EvidenceClaim[] {
  return claims.filter((claim) => claim.standing === 'governing');
}
