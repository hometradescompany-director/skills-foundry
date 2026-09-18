import type { EventPossibility, ReachableEventProjection } from './engineering-dynamics';

export const HOLNAANATA_TRANSITION_COST_CONTRACT =
  'HolnaanataTransitionCost/v0.3' as const;

export type CostDimension =
  | 'time'
  | 'energy'
  | 'money'
  | 'risk'
  | 'information'
  | 'coordination';

export type CostVector = Partial<Record<CostDimension, number>>;
export type CostWeights = Partial<Record<CostDimension, number>>;

export interface TransitionCost {
  id: string;
  candidateId: string;
  actorRef: string;
  costs: CostVector;
  basisEventRef: string;
  provenanceRef: string;
}

export interface TransitionBudget {
  actorRef: string;
  limits: CostVector;
}

export interface WeightedTransitionCost {
  candidateId: string;
  actorRef: string;
  weightedCost: number;
  dimensions: Readonly<Record<CostDimension, number>>;
  basisEventRef: string;
  provenanceRef: string;
}

export interface BudgetAdmissibility {
  candidateId: string;
  actorRef: string;
  admissible: boolean;
  exceeded: readonly CostDimension[];
}

export interface AgencyOptionality {
  contract: typeof HOLNAANATA_TRANSITION_COST_CONTRACT;
  actorRef: string;
  reachableCandidateIds: readonly string[];
  admissibleCandidateIds: readonly string[];
  optionality: number;
  budgetApplied: boolean;
  authorityGranted: false;
  occurrenceClaimed: false;
  preferenceClaimed: false;
}

const DIMENSIONS: readonly CostDimension[] = [
  'time',
  'energy',
  'money',
  'risk',
  'information',
  'coordination',
];

const finiteNonNegative = (value: number | undefined): boolean =>
  value === undefined || (Number.isFinite(value) && value >= 0);

export function transitionCostFindings(
  costs: readonly TransitionCost[],
): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();

  for (const cost of costs) {
    if (ids.has(cost.id)) findings.push(`duplicate transition cost id: ${cost.id}`);
    ids.add(cost.id);

    if (!cost.candidateId) findings.push(`${cost.id}: candidateId is required`);
    if (!cost.actorRef) findings.push(`${cost.id}: actorRef is required`);
    if (!cost.basisEventRef) findings.push(`${cost.id}: basisEventRef is required`);
    if (!cost.provenanceRef) findings.push(`${cost.id}: provenanceRef is required`);

    for (const dimension of DIMENSIONS) {
      if (!finiteNonNegative(cost.costs[dimension])) {
        findings.push(`${cost.id}: ${dimension} cost must be finite and non-negative`);
      }
    }
  }

  return findings;
}

export function transitionBudgetFindings(
  budget: TransitionBudget,
): string[] {
  const findings: string[] = [];
  if (!budget.actorRef) findings.push('budget actorRef is required');
  for (const dimension of DIMENSIONS) {
    if (!finiteNonNegative(budget.limits[dimension])) {
      findings.push(`budget ${dimension} limit must be finite and non-negative`);
    }
  }
  return findings;
}

export function scoreTransitionCosts(
  costs: readonly TransitionCost[],
  weights: CostWeights = {},
): WeightedTransitionCost[] {
  const findings = transitionCostFindings(costs);
  if (findings.length > 0) {
    throw new Error(`Invalid transition costs: ${findings.join(', ')}`);
  }

  return [...costs]
    .sort((a, b) => a.candidateId.localeCompare(b.candidateId))
    .map((cost) => {
      const dimensions = Object.fromEntries(
        DIMENSIONS.map((dimension) => [dimension, cost.costs[dimension] ?? 0]),
      ) as Record<CostDimension, number>;

      const weightedCost = DIMENSIONS.reduce(
        (sum, dimension) =>
          sum + dimensions[dimension] * (weights[dimension] ?? 1),
        0,
      );

      return {
        candidateId: cost.candidateId,
        actorRef: cost.actorRef,
        weightedCost,
        dimensions,
        basisEventRef: cost.basisEventRef,
        provenanceRef: cost.provenanceRef,
      };
    });
}

export function budgetAdmissibility(
  costs: readonly TransitionCost[],
  budget: TransitionBudget,
): BudgetAdmissibility[] {
  const costFindings = transitionCostFindings(costs);
  const budgetFindings = transitionBudgetFindings(budget);
  const findings = [...costFindings, ...budgetFindings];
  if (findings.length > 0) {
    throw new Error(`Invalid transition budget model: ${findings.join(', ')}`);
  }

  return costs
    .filter((cost) => cost.actorRef === budget.actorRef)
    .sort((a, b) => a.candidateId.localeCompare(b.candidateId))
    .map((cost) => {
      const exceeded = DIMENSIONS.filter((dimension) => {
        const limit = budget.limits[dimension];
        const value = cost.costs[dimension] ?? 0;
        return limit !== undefined && value > limit;
      });

      return {
        candidateId: cost.candidateId,
        actorRef: cost.actorRef,
        admissible: exceeded.length === 0,
        exceeded,
      };
    });
}

/**
 * Optionality = the fraction of an actor's currently reachable candidates that
 * remain admissible under an explicit budget.
 *
 * This measures modeled option retention only. It is not authority, desire,
 * recommendation, success probability or occurrence.
 */
export function measureAgencyOptionality(
  candidates: readonly EventPossibility[],
  projection: ReachableEventProjection,
  costs: readonly TransitionCost[],
  budget?: TransitionBudget,
): AgencyOptionality {
  const actorRef = budget?.actorRef ?? costs[0]?.actorRef ?? '';
  if (!actorRef) throw new Error('Agency optionality requires an actorRef');

  const reachableCandidateIds = projection.reachable
    .filter((candidate) => candidate.actorRef === actorRef)
    .map((candidate) => candidate.id)
    .sort();

  let admissibleCandidateIds = reachableCandidateIds;

  if (budget) {
    const admissibility = new Map(
      budgetAdmissibility(costs, budget).map((x) => [x.candidateId, x.admissible]),
    );
    admissibleCandidateIds = reachableCandidateIds.filter(
      (id) => admissibility.get(id) !== false,
    );
  }

  return {
    contract: HOLNAANATA_TRANSITION_COST_CONTRACT,
    actorRef,
    reachableCandidateIds,
    admissibleCandidateIds,
    optionality:
      reachableCandidateIds.length === 0
        ? 0
        : admissibleCandidateIds.length / reachableCandidateIds.length,
    budgetApplied: Boolean(budget),
    authorityGranted: false,
    occurrenceClaimed: false,
    preferenceClaimed: false,
  };
}
