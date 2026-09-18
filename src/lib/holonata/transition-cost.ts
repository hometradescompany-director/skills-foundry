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


export const HOLNAANATA_CAPABILITY_STACK_TRANSITION_COST_CONTRACT =
  'HolnaanataCapabilityStackTransitionCost/v1.1' as const;

export type StackRecompositionActionKind =
  | 'add-member'
  | 'remove-member'
  | 'add-relationship'
  | 'remove-relationship';

export interface StackConfigurationProjection {
  id: string;
  contextRef: string;
  memberRefs: readonly string[];
  relationshipRefs: readonly string[];
  provenanceRef: string;
}

export interface StackRecompositionAction {
  id: string;
  kind: StackRecompositionActionKind;
  targetRef: string;
}

export interface StackTransitionCostBasis {
  id: string;
  actionRef: string;
  costs: CostVector;
  basisEventRef: string;
  provenanceRef: string;
}

export interface StackTransitionBudget {
  id: string;
  contextRef: string;
  limits: CostVector;
  provenanceRef: string;
}

export type StackTransitionBudgetStanding =
  | 'not-applied'
  | 'admissible'
  | 'inadmissible'
  | 'unknown';

export interface CapabilityStackTransitionCostReceipt {
  contract: typeof HOLNAANATA_CAPABILITY_STACK_TRANSITION_COST_CONTRACT;
  fromStackRef: string;
  toStackRef: string;
  contextRef: string;
  retainedMemberRefs: readonly string[];
  addedMemberRefs: readonly string[];
  removedMemberRefs: readonly string[];
  retainedRelationshipRefs: readonly string[];
  addedRelationshipRefs: readonly string[];
  removedRelationshipRefs: readonly string[];
  actions: readonly StackRecompositionAction[];
  pricedActionRefs: readonly string[];
  unpricedActionRefs: readonly string[];
  actionPricingComplete: boolean;
  knownCostTotals: Readonly<Record<CostDimension, number>>;
  unknownCostDimensions: readonly CostDimension[];
  zeroChange: boolean;
  budgetStanding: StackTransitionBudgetStanding;
  exceededBudgetDimensions: readonly CostDimension[];
  unknownBudgetDimensions: readonly CostDimension[];
  transitionOccurredClaimed: false;
  authorityGranted: false;
  preferenceClaimed: false;
  recommendationClaimed: false;
  optimalityClaimed: false;
}

const canonicalRefs = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

const duplicateRefs = (values: readonly string[]): string[] =>
  [...new Set(values.filter((value, index) => values.indexOf(value) !== index))].sort();

const configurationFindings = (
  label: string,
  configuration: StackConfigurationProjection,
): string[] => {
  const findings: string[] = [];
  if (!configuration.id) findings.push(`${label} stack id is required`);
  if (!configuration.contextRef) findings.push(`${label} contextRef is required`);
  if (!configuration.provenanceRef) {
    findings.push(`${label} provenanceRef is required`);
  }

  for (const ref of configuration.memberRefs) {
    if (!ref) findings.push(`${label} memberRef cannot be empty`);
  }
  for (const ref of duplicateRefs(configuration.memberRefs)) {
    findings.push(`${label} duplicate memberRef: ${ref}`);
  }

  for (const ref of configuration.relationshipRefs) {
    if (!ref) findings.push(`${label} relationshipRef cannot be empty`);
  }
  for (const ref of duplicateRefs(configuration.relationshipRefs)) {
    findings.push(`${label} duplicate relationshipRef: ${ref}`);
  }

  return findings;
};

export function deriveStackRecompositionActions(
  from: StackConfigurationProjection,
  to: StackConfigurationProjection,
): StackRecompositionAction[] {
  const fromMembers = new Set(from.memberRefs);
  const toMembers = new Set(to.memberRefs);
  const fromRelationships = new Set(from.relationshipRefs);
  const toRelationships = new Set(to.relationshipRefs);

  return [
    ...canonicalRefs(to.memberRefs)
      .filter((ref) => !fromMembers.has(ref))
      .map((targetRef) => ({
        id: `add-member:${targetRef}`,
        kind: 'add-member' as const,
        targetRef,
      })),
    ...canonicalRefs(from.memberRefs)
      .filter((ref) => !toMembers.has(ref))
      .map((targetRef) => ({
        id: `remove-member:${targetRef}`,
        kind: 'remove-member' as const,
        targetRef,
      })),
    ...canonicalRefs(to.relationshipRefs)
      .filter((ref) => !fromRelationships.has(ref))
      .map((targetRef) => ({
        id: `add-relationship:${targetRef}`,
        kind: 'add-relationship' as const,
        targetRef,
      })),
    ...canonicalRefs(from.relationshipRefs)
      .filter((ref) => !toRelationships.has(ref))
      .map((targetRef) => ({
        id: `remove-relationship:${targetRef}`,
        kind: 'remove-relationship' as const,
        targetRef,
      })),
  ].sort((left, right) => left.id.localeCompare(right.id));
}

export function stackTransitionCostFindings(
  from: StackConfigurationProjection,
  to: StackConfigurationProjection,
  costBasis: readonly StackTransitionCostBasis[],
  budget?: StackTransitionBudget,
): string[] {
  const findings = [
    ...configurationFindings('from', from),
    ...configurationFindings('to', to),
  ];

  if (from.contextRef && to.contextRef && from.contextRef !== to.contextRef) {
    findings.push(
      `stack transition context mismatch: ${from.contextRef} != ${to.contextRef}`,
    );
  }

  const actions = deriveStackRecompositionActions(from, to);
  const actionIds = new Set(actions.map((action) => action.id));
  const basisIds = new Set<string>();
  const basisActionRefs = new Set<string>();

  for (const basis of costBasis) {
    if (!basis.id) findings.push('stack transition cost basis id is required');
    if (basisIds.has(basis.id)) {
      findings.push(`duplicate stack transition cost basis id: ${basis.id}`);
    }
    basisIds.add(basis.id);

    if (!basis.actionRef) {
      findings.push(`${basis.id}: actionRef is required`);
    } else if (!actionIds.has(basis.actionRef)) {
      findings.push(`${basis.id}: unknown actionRef ${basis.actionRef}`);
    }

    if (basisActionRefs.has(basis.actionRef)) {
      findings.push(`duplicate stack transition action pricing: ${basis.actionRef}`);
    }
    basisActionRefs.add(basis.actionRef);

    if (!basis.basisEventRef) {
      findings.push(`${basis.id}: basisEventRef is required`);
    }
    if (!basis.provenanceRef) {
      findings.push(`${basis.id}: provenanceRef is required`);
    }

    for (const dimension of DIMENSIONS) {
      if (!finiteNonNegative(basis.costs[dimension])) {
        findings.push(
          `${basis.id}: ${dimension} cost must be finite and non-negative`,
        );
      }
    }
  }

  if (budget) {
    if (!budget.id) findings.push('stack transition budget id is required');
    if (!budget.contextRef) {
      findings.push('stack transition budget contextRef is required');
    }
    if (!budget.provenanceRef) {
      findings.push('stack transition budget provenanceRef is required');
    }
    if (
      budget.contextRef &&
      from.contextRef &&
      budget.contextRef !== from.contextRef
    ) {
      findings.push(
        `stack transition budget context mismatch: ${budget.contextRef} != ${from.contextRef}`,
      );
    }
    for (const dimension of DIMENSIONS) {
      if (!finiteNonNegative(budget.limits[dimension])) {
        findings.push(
          `stack transition budget ${dimension} limit must be finite and non-negative`,
        );
      }
    }
  }

  return findings;
}

const sumKnownStackTransitionCosts = (
  costBasis: readonly StackTransitionCostBasis[],
): Record<CostDimension, number> =>
  Object.fromEntries(
    DIMENSIONS.map((dimension) => [
      dimension,
      costBasis.reduce(
        (sum, basis) => sum + (basis.costs[dimension] ?? 0),
        0,
      ),
    ]),
  ) as Record<CostDimension, number>;

export function capabilityStackTransitionCostReceipt(
  from: StackConfigurationProjection,
  to: StackConfigurationProjection,
  costBasis: readonly StackTransitionCostBasis[],
  budget?: StackTransitionBudget,
): CapabilityStackTransitionCostReceipt {
  const findings = stackTransitionCostFindings(from, to, costBasis, budget);
  if (findings.length > 0) {
    throw new Error(
      `Invalid capability stack transition cost: ${findings.join(', ')}`,
    );
  }

  const fromMembers = new Set(from.memberRefs);
  const toMembers = new Set(to.memberRefs);
  const fromRelationships = new Set(from.relationshipRefs);
  const toRelationships = new Set(to.relationshipRefs);
  const actions = deriveStackRecompositionActions(from, to);
  const basisByAction = new Map(
    costBasis.map((basis) => [basis.actionRef, basis] as const),
  );

  const pricedActionRefs = actions
    .filter((action) => basisByAction.has(action.id))
    .map((action) => action.id);
  const unpricedActionRefs = actions
    .filter((action) => !basisByAction.has(action.id))
    .map((action) => action.id);

  const knownCostTotals = sumKnownStackTransitionCosts(costBasis);
  const unknownCostDimensions =
    actions.length === 0
      ? []
      : DIMENSIONS.filter((dimension) =>
          actions.some((action) => {
            const basis = basisByAction.get(action.id);
            return basis === undefined || basis.costs[dimension] === undefined;
          }),
        );

  let budgetStanding: StackTransitionBudgetStanding = 'not-applied';
  let exceededBudgetDimensions: CostDimension[] = [];
  let unknownBudgetDimensions: CostDimension[] = [];

  if (budget) {
    const boundedDimensions = DIMENSIONS.filter(
      (dimension) => budget.limits[dimension] !== undefined,
    );

    unknownBudgetDimensions = boundedDimensions.filter((dimension) =>
      actions.some((action) => {
        const basis = basisByAction.get(action.id);
        return basis === undefined || basis.costs[dimension] === undefined;
      }),
    );

    if (unpricedActionRefs.length > 0 || unknownBudgetDimensions.length > 0) {
      budgetStanding = 'unknown';
    } else {
      exceededBudgetDimensions = boundedDimensions.filter(
        (dimension) =>
          knownCostTotals[dimension] > (budget.limits[dimension] ?? Infinity),
      );
      budgetStanding =
        exceededBudgetDimensions.length > 0 ? 'inadmissible' : 'admissible';
    }
  }

  return {
    contract: HOLNAANATA_CAPABILITY_STACK_TRANSITION_COST_CONTRACT,
    fromStackRef: from.id,
    toStackRef: to.id,
    contextRef: from.contextRef,
    retainedMemberRefs: canonicalRefs(from.memberRefs).filter((ref) =>
      toMembers.has(ref),
    ),
    addedMemberRefs: canonicalRefs(to.memberRefs).filter(
      (ref) => !fromMembers.has(ref),
    ),
    removedMemberRefs: canonicalRefs(from.memberRefs).filter(
      (ref) => !toMembers.has(ref),
    ),
    retainedRelationshipRefs: canonicalRefs(from.relationshipRefs).filter((ref) =>
      toRelationships.has(ref),
    ),
    addedRelationshipRefs: canonicalRefs(to.relationshipRefs).filter(
      (ref) => !fromRelationships.has(ref),
    ),
    removedRelationshipRefs: canonicalRefs(from.relationshipRefs).filter(
      (ref) => !toRelationships.has(ref),
    ),
    actions,
    pricedActionRefs,
    unpricedActionRefs,
    actionPricingComplete: unpricedActionRefs.length === 0,
    knownCostTotals,
    unknownCostDimensions,
    zeroChange: actions.length === 0,
    budgetStanding,
    exceededBudgetDimensions,
    unknownBudgetDimensions,
    transitionOccurredClaimed: false,
    authorityGranted: false,
    preferenceClaimed: false,
    recommendationClaimed: false,
    optimalityClaimed: false,
  };
}
