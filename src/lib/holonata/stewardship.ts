export type StewardshipEffect = 'allow' | 'deny' | 'require';
export interface StewardshipDecision { id: string; actorId: string; capability: string; resourceId: string; effect: StewardshipEffect; issuedBy: string; evidenceRef: string; validFrom: string; validUntil?: string; }

export function stewardshipFindings(decisions: readonly StewardshipDecision[]): string[] {
  const findings: string[] = [];
  for (const decision of decisions) {
    if (!decision.actorId || !decision.capability || !decision.resourceId) findings.push(`${decision.id}: scope incomplete`);
    if (!decision.issuedBy || !decision.evidenceRef) findings.push(`${decision.id}: authority is unattributed`);
    if (decision.validUntil && decision.validUntil < decision.validFrom) findings.push(`${decision.id}: invalid validity window`);
  }
  return findings;
}

export function decide(decisions: readonly StewardshipDecision[], actorId: string, capability: string, resourceId: string, at: string): StewardshipEffect {
  const matches = decisions.filter((d) => d.actorId === actorId && d.capability === capability && d.resourceId === resourceId && d.validFrom <= at && (!d.validUntil || at < d.validUntil));
  if (matches.some((d) => d.effect === 'deny')) return 'deny';
  if (matches.some((d) => d.effect === 'require')) return 'require';
  if (matches.some((d) => d.effect === 'allow')) return 'allow';
  return 'deny';
}
