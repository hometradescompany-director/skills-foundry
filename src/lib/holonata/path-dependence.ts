import type { CostDimension, CostVector } from './transition-cost';

export const HOLNAANATA_PATH_DEPENDENCE_CONTRACT =
  'HolnaanataPathDependence/v0.4' as const;

export interface HistoricalTransition {
  id: string;
  actorRef: string;
  fromStateRef: string;
  toStateRef: string;
  eventRef: string;
  provenanceRef: string;
}

export interface PathSignature {
  id: string;
  actorRef: string;
  visibleStateRef: string;
  transitionIds: readonly string[];
}

export interface PathCostAdjustment {
  id: string;
  pathId: string;
  candidateId: string;
  delta: CostVector;
  basisEventRef: string;
  provenanceRef: string;
}

export interface PathDependentCandidateCost {
  pathId: string;
  candidateId: string;
  baseCost: Readonly<Record<CostDimension, number>>;
  adjustedCost: Readonly<Record<CostDimension, number>>;
  changedDimensions: readonly CostDimension[];
}

export interface PathEquivalence {
  visibleStateRef: string;
  pathIds: readonly string[];
  sameVisibleState: true;
  sameHistory: boolean;
}

export interface HysteresisReceipt {
  contract: typeof HOLNAANATA_PATH_DEPENDENCE_CONTRACT;
  baselineReachableIds: readonly string[];
  constrainedReachableIds: readonly string[];
  restoredReachableIds: readonly string[];
  restoredExactly: boolean;
  persistentLossIds: readonly string[];
  persistentGainIds: readonly string[];
  hysteresisObserved: boolean;
  causalClaimed: false;
}

const DIMENSIONS: readonly CostDimension[] = [
  'time',
  'energy',
  'money',
  'risk',
  'information',
  'coordination',
];

const completeVector = (vector: CostVector): Record<CostDimension, number> =>
  Object.fromEntries(
    DIMENSIONS.map((dimension) => [dimension, vector[dimension] ?? 0]),
  ) as Record<CostDimension, number>;

export function historicalTransitionFindings(
  transitions: readonly HistoricalTransition[],
): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();

  for (const transition of transitions) {
    if (ids.has(transition.id)) findings.push(`duplicate historical transition id: ${transition.id}`);
    ids.add(transition.id);

    if (!transition.actorRef) findings.push(`${transition.id}: actorRef is required`);
    if (!transition.fromStateRef) findings.push(`${transition.id}: fromStateRef is required`);
    if (!transition.toStateRef) findings.push(`${transition.id}: toStateRef is required`);
    if (!transition.eventRef) findings.push(`${transition.id}: eventRef is required`);
    if (!transition.provenanceRef) findings.push(`${transition.id}: provenanceRef is required`);
  }

  return findings;
}

export function pathSignatureFindings(
  paths: readonly PathSignature[],
  transitions: readonly HistoricalTransition[],
): string[] {
  const findings = historicalTransitionFindings(transitions);
  const transitionById = new Map(transitions.map((x) => [x.id, x]));
  const ids = new Set<string>();

  for (const path of paths) {
    if (ids.has(path.id)) findings.push(`duplicate path id: ${path.id}`);
    ids.add(path.id);

    if (!path.actorRef) findings.push(`${path.id}: actorRef is required`);
    if (!path.visibleStateRef) findings.push(`${path.id}: visibleStateRef is required`);

    let expectedFrom: string | undefined;
    for (const transitionId of path.transitionIds) {
      const transition = transitionById.get(transitionId);
      if (!transition) {
        findings.push(`${path.id}: unknown transition ${transitionId}`);
        continue;
      }
      if (transition.actorRef !== path.actorRef) {
        findings.push(`${path.id}: transition ${transitionId} belongs to another actor`);
      }
      if (expectedFrom !== undefined && transition.fromStateRef !== expectedFrom) {
        findings.push(`${path.id}: transition chain is discontinuous at ${transitionId}`);
      }
      expectedFrom = transition.toStateRef;
    }

    if (
      path.transitionIds.length > 0 &&
      expectedFrom !== path.visibleStateRef
    ) {
      findings.push(
        `${path.id}: final transition state ${expectedFrom ?? 'unknown'} does not equal visible state ${path.visibleStateRef}`,
      );
    }
  }

  return findings;
}

/**
 * Two paths can share one visible state while preserving distinct histories.
 * This is the minimum representation needed before discussing path dependence.
 */
export function comparePathEquivalence(
  left: PathSignature,
  right: PathSignature,
): PathEquivalence {
  if (left.visibleStateRef !== right.visibleStateRef) {
    throw new Error('Path equivalence requires the same visibleStateRef.');
  }

  return {
    visibleStateRef: left.visibleStateRef,
    pathIds: [left.id, right.id].sort(),
    sameVisibleState: true,
    sameHistory:
      left.transitionIds.length === right.transitionIds.length &&
      left.transitionIds.every((id, index) => id === right.transitionIds[index]),
  };
}

export function applyPathCostAdjustments(
  path: PathSignature,
  candidateId: string,
  base: CostVector,
  adjustments: readonly PathCostAdjustment[],
): PathDependentCandidateCost {
  const baseCost = completeVector(base);
  const adjustedCost = { ...baseCost };

  for (const adjustment of adjustments.filter(
    (x) => x.pathId === path.id && x.candidateId === candidateId,
  )) {
    if (!adjustment.basisEventRef || !adjustment.provenanceRef) {
      throw new Error(`${adjustment.id}: path cost adjustment requires basis event and provenance`);
    }

    for (const dimension of DIMENSIONS) {
      const delta = adjustment.delta[dimension] ?? 0;
      if (!Number.isFinite(delta)) {
        throw new Error(`${adjustment.id}: ${dimension} delta must be finite`);
      }
      adjustedCost[dimension] += delta;
      if (adjustedCost[dimension] < 0) {
        throw new Error(
          `${adjustment.id}: adjusted ${dimension} cost cannot fall below zero`,
        );
      }
    }
  }

  return {
    pathId: path.id,
    candidateId,
    baseCost,
    adjustedCost,
    changedDimensions: DIMENSIONS.filter(
      (dimension) => adjustedCost[dimension] !== baseCost[dimension],
    ),
  };
}

/**
 * Hysteresis here is purely structural:
 *
 * baseline field -> constrained field -> restoration attempt
 *
 * If the restoration does not recover the original reachable set, the receipt
 * records path-sensitive residue. It does not decide why that residue exists.
 */
export function hysteresisReceipt(
  baselineReachableIds: readonly string[],
  constrainedReachableIds: readonly string[],
  restoredReachableIds: readonly string[],
): HysteresisReceipt {
  const baseline = new Set(baselineReachableIds);
  const constrained = new Set(constrainedReachableIds);
  const restored = new Set(restoredReachableIds);

  const persistentLossIds = [...baseline].filter((id) => !restored.has(id)).sort();
  const persistentGainIds = [...restored].filter((id) => !baseline.has(id)).sort();
  const restoredExactly =
    baseline.size === restored.size &&
    [...baseline].every((id) => restored.has(id));

  return {
    contract: HOLNAANATA_PATH_DEPENDENCE_CONTRACT,
    baselineReachableIds: [...baseline].sort(),
    constrainedReachableIds: [...constrained].sort(),
    restoredReachableIds: [...restored].sort(),
    restoredExactly,
    persistentLossIds,
    persistentGainIds,
    hysteresisObserved: !restoredExactly,
    causalClaimed: false,
  };
}
