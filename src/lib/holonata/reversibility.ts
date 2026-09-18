import type { CostDimension, CostVector } from './transition-cost';

export const HOLNAANATA_REVERSIBILITY_CONTRACT =
  'HolnaanataReversibility/v0.6' as const;

export type ReversibilityStanding =
  | 'declared-reversible'
  | 'declared-asymmetric'
  | 'declared-irreversible'
  | 'unknown';

export interface ReversibilityRule {
  id: string;
  forwardCandidateId: string;
  reverseCandidateId?: string;
  standing: ReversibilityStanding;
  basisEventRef: string;
  provenanceRef: string;
  note?: string;
}

export interface ReversalCostComparison {
  forwardCandidateId: string;
  reverseCandidateId: string;
  forwardCost: Readonly<Record<CostDimension, number>>;
  reverseCost: Readonly<Record<CostDimension, number>>;
  delta: Readonly<Record<CostDimension, number>>;
  asymmetric: boolean;
}

export interface ReversibilityEvaluation {
  contract: typeof HOLNAANATA_REVERSIBILITY_CONTRACT;
  forwardCandidateId: string;
  reverseCandidateId: string | null;
  standing: ReversibilityStanding;
  reverseDeclared: boolean;
  restorationClaimed: false;
  authorityGranted: false;
  occurrenceClaimed: false;
}

const DIMENSIONS: readonly CostDimension[] = [
  'time',
  'energy',
  'money',
  'risk',
  'information',
  'coordination',
];

const complete = (vector: CostVector): Record<CostDimension, number> =>
  Object.fromEntries(
    DIMENSIONS.map((dimension) => [dimension, vector[dimension] ?? 0]),
  ) as Record<CostDimension, number>;

export function reversibilityFindings(
  rules: readonly ReversibilityRule[],
): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();
  const forwardIds = new Set<string>();

  for (const rule of rules) {
    if (ids.has(rule.id)) findings.push(`duplicate reversibility rule id: ${rule.id}`);
    ids.add(rule.id);

    if (forwardIds.has(rule.forwardCandidateId)) {
      findings.push(
        `duplicate reversibility rule for forward candidate: ${rule.forwardCandidateId}`,
      );
    }
    forwardIds.add(rule.forwardCandidateId);

    if (!rule.forwardCandidateId) findings.push(`${rule.id}: forwardCandidateId is required`);
    if (!rule.basisEventRef) findings.push(`${rule.id}: basisEventRef is required`);
    if (!rule.provenanceRef) findings.push(`${rule.id}: provenanceRef is required`);

    if (
      (rule.standing === 'declared-reversible' ||
        rule.standing === 'declared-asymmetric') &&
      !rule.reverseCandidateId
    ) {
      findings.push(`${rule.id}: reversible standing requires reverseCandidateId`);
    }

    if (
      rule.standing === 'declared-irreversible' &&
      rule.reverseCandidateId
    ) {
      findings.push(
        `${rule.id}: declared-irreversible cannot also declare a reverse candidate`,
      );
    }
  }

  return findings;
}

/**
 * Missing rule means unknown, never inferred irreversible.
 */
export function evaluateReversibility(
  forwardCandidateId: string,
  rules: readonly ReversibilityRule[],
): ReversibilityEvaluation {
  const findings = reversibilityFindings(rules);
  if (findings.length > 0) {
    throw new Error(`Invalid reversibility rules: ${findings.join(', ')}`);
  }

  const rule = rules.find((x) => x.forwardCandidateId === forwardCandidateId);

  if (!rule) {
    return {
      contract: HOLNAANATA_REVERSIBILITY_CONTRACT,
      forwardCandidateId,
      reverseCandidateId: null,
      standing: 'unknown',
      reverseDeclared: false,
      restorationClaimed: false,
      authorityGranted: false,
      occurrenceClaimed: false,
    };
  }

  return {
    contract: HOLNAANATA_REVERSIBILITY_CONTRACT,
    forwardCandidateId,
    reverseCandidateId: rule.reverseCandidateId ?? null,
    standing: rule.standing,
    reverseDeclared: Boolean(rule.reverseCandidateId),
    restorationClaimed: false,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}

export function compareReversalCost(
  forwardCandidateId: string,
  reverseCandidateId: string,
  forward: CostVector,
  reverse: CostVector,
): ReversalCostComparison {
  const forwardCost = complete(forward);
  const reverseCost = complete(reverse);
  const delta = Object.fromEntries(
    DIMENSIONS.map((dimension) => [
      dimension,
      reverseCost[dimension] - forwardCost[dimension],
    ]),
  ) as Record<CostDimension, number>;

  return {
    forwardCandidateId,
    reverseCandidateId,
    forwardCost,
    reverseCost,
    delta,
    asymmetric: DIMENSIONS.some(
      (dimension) => forwardCost[dimension] !== reverseCost[dimension],
    ),
  };
}

export interface ReversalAttemptReceipt {
  contract: typeof HOLNAANATA_REVERSIBILITY_CONTRACT;
  forwardCandidateId: string;
  reverseCandidateId: string;
  ruleStanding: ReversibilityStanding;
  reverseAttemptPermittedByModel: boolean;
  restorationClaimed: false;
  authorityGranted: false;
  occurrenceClaimed: false;
}

/**
 * This answers only whether the declared semantic rule exposes a reverse
 * candidate. It does not claim authority to execute it, that execution
 * occurred, or that performing it restores the original state.
 */
export function reversalAttemptReceipt(
  forwardCandidateId: string,
  reverseCandidateId: string,
  rules: readonly ReversibilityRule[],
): ReversalAttemptReceipt {
  const evaluation = evaluateReversibility(forwardCandidateId, rules);

  return {
    contract: HOLNAANATA_REVERSIBILITY_CONTRACT,
    forwardCandidateId,
    reverseCandidateId,
    ruleStanding: evaluation.standing,
    reverseAttemptPermittedByModel:
      evaluation.reverseDeclared &&
      evaluation.reverseCandidateId === reverseCandidateId &&
      evaluation.standing !== 'declared-irreversible',
    restorationClaimed: false,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
