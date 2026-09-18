import type {
  StewardshipDecision,
  StewardshipEffect,
} from './stewardship';

export const HOLNAANATA_AUTHORITY_RECEIPT_CONTRACT =
  'HolnaanataAuthorityReceipt/v1.3' as const;

export type AuthorityStanding =
  | 'allowed'
  | 'denied'
  | 'conditional'
  | 'absent'
  | 'conflicted';

export interface AuthorityRequest {
  id: string;
  actorId: string;
  capability: string;
  resourceId: string;
  at: string;
  candidateId?: string;
}

export interface AuthorityReceipt {
  contract: typeof HOLNAANATA_AUTHORITY_RECEIPT_CONTRACT;
  requestId: string;
  actorId: string;
  capability: string;
  resourceId: string;
  at: string;
  candidateId?: string;
  standing: AuthorityStanding;
  effective: StewardshipEffect | 'none';
  matchedDecisionIds: readonly string[];
  matchedEffects: readonly StewardshipEffect[];
  evidenceRefs: readonly string[];
  issuers: readonly string[];
  authorityGranted: boolean;
  explicitDenyObserved: boolean;
  explicitAllowObserved: boolean;
  explicitRequireObserved: boolean;
  noMatchingAuthority: boolean;
  occurrenceClaimed: false;
  executionClaimed: false;
}

const activeDecision = (
  decision: StewardshipDecision,
  request: AuthorityRequest,
): boolean =>
  decision.actorId === request.actorId &&
  decision.capability === request.capability &&
  decision.resourceId === request.resourceId &&
  decision.validFrom <= request.at &&
  (!decision.validUntil || request.at < decision.validUntil);

const uniqueSorted = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

export function authorityRequestFindings(
  request: AuthorityRequest,
): string[] {
  const findings: string[] = [];
  if (!request.id) findings.push('request id is required');
  if (!request.actorId) findings.push('actorId is required');
  if (!request.capability) findings.push('capability is required');
  if (!request.resourceId) findings.push('resourceId is required');
  if (!request.at || !Number.isFinite(Date.parse(request.at))) {
    findings.push('at must be a valid timestamp');
  }
  return findings;
}

/**
 * Evaluate explicit scoped authority while preserving typed absence.
 *
 * Unlike the legacy decide() convenience function, no matching authority is
 * represented as "absent" rather than silently rewritten into an explicit deny.
 * Callers may still fail closed on authorityGranted === false.
 */
export function evaluateAuthority(
  decisions: readonly StewardshipDecision[],
  request: AuthorityRequest,
): AuthorityReceipt {
  const findings = authorityRequestFindings(request);
  if (findings.length > 0) {
    throw new Error(`Invalid authority request: ${findings.join(', ')}`);
  }

  const matches = decisions.filter((decision) =>
    activeDecision(decision, request),
  );

  const matchedEffects = uniqueSorted(
    matches.map((decision) => decision.effect),
  ) as StewardshipEffect[];
  const explicitDenyObserved = matchedEffects.includes('deny');
  const explicitAllowObserved = matchedEffects.includes('allow');
  const explicitRequireObserved = matchedEffects.includes('require');

  let standing: AuthorityStanding;
  let effective: StewardshipEffect | 'none';

  if (matches.length === 0) {
    standing = 'absent';
    effective = 'none';
  } else if (
    explicitDenyObserved &&
    (explicitAllowObserved || explicitRequireObserved)
  ) {
    standing = 'conflicted';
    effective = 'deny';
  } else if (explicitDenyObserved) {
    standing = 'denied';
    effective = 'deny';
  } else if (explicitRequireObserved) {
    standing = 'conditional';
    effective = 'require';
  } else {
    standing = 'allowed';
    effective = 'allow';
  }

  return {
    contract: HOLNAANATA_AUTHORITY_RECEIPT_CONTRACT,
    requestId: request.id,
    actorId: request.actorId,
    capability: request.capability,
    resourceId: request.resourceId,
    at: new Date(request.at).toISOString(),
    ...(request.candidateId ? { candidateId: request.candidateId } : {}),
    standing,
    effective,
    matchedDecisionIds: matches.map((decision) => decision.id).sort(),
    matchedEffects,
    evidenceRefs: uniqueSorted(matches.map((decision) => decision.evidenceRef)),
    issuers: uniqueSorted(matches.map((decision) => decision.issuedBy)),
    authorityGranted: standing === 'allowed',
    explicitDenyObserved,
    explicitAllowObserved,
    explicitRequireObserved,
    noMatchingAuthority: matches.length === 0,
    occurrenceClaimed: false,
    executionClaimed: false,
  };
}

export interface AuthorityOccurrenceComparison {
  authorityStanding: AuthorityStanding;
  eventObserved: boolean;
  relation:
    | 'authorised-and-observed'
    | 'authorised-not-observed'
    | 'observed-without-authority'
    | 'denied-but-observed'
    | 'conditional-but-observed'
    | 'no-occurrence';
  permissionRewritePrevented: true;
}

/**
 * Compare authority standing with later event observation without rewriting one
 * fact into the other.
 */
export function compareAuthorityToOccurrence(
  receipt: AuthorityReceipt,
  eventObserved: boolean,
): AuthorityOccurrenceComparison {
  let relation: AuthorityOccurrenceComparison['relation'];

  if (!eventObserved) {
    relation =
      receipt.standing === 'allowed'
        ? 'authorised-not-observed'
        : 'no-occurrence';
  } else if (receipt.standing === 'allowed') {
    relation = 'authorised-and-observed';
  } else if (receipt.standing === 'denied' || receipt.standing === 'conflicted') {
    relation = 'denied-but-observed';
  } else if (receipt.standing === 'conditional') {
    relation = 'conditional-but-observed';
  } else {
    relation = 'observed-without-authority';
  }

  return {
    authorityStanding: receipt.standing,
    eventObserved,
    relation,
    permissionRewritePrevented: true,
  };
}
