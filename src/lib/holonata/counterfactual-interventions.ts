import {
  simulateCascade,
  type CascadeReceipt,
  type CascadeRule,
  type CascadeSignal,
} from './cascade';
import {
  compareFixedPointSets,
  type CascadeScenario,
  type FixedPointSimilarity,
} from './fixed-point-basins';

export const HOLNAANATA_COUNTERFACTUAL_INTERVENTION_CONTRACT =
  'HolnaanataCounterfactualIntervention/v1.8' as const;

export type CounterfactualStanding =
  | 'declared'
  | 'observed'
  | 'tested'
  | 'hypothesis';

export interface CounterfactualAnchor {
  id: string;
  eventRef: string;
  evidenceRefs: readonly string[];
  observerRef?: string;
  standing: CounterfactualStanding;
  provenanceRef: string;
}

export interface CounterfactualIntervention {
  id: string;
  anchorRef: string;
  baselineScenarioId: string;
  counterfactualScenarioId: string;
  changedRefs: readonly string[];
  standing: CounterfactualStanding;
  provenanceRef: string;
}

export interface DivergenceAtDepth {
  depth: number;
  baselineSignalIds: readonly string[];
  counterfactualSignalIds: readonly string[];
  symmetricDifferenceIds: readonly string[];
  differenceCount: number;
  jaccard: number;
}

export interface InterventionSurfaceArea {
  changedSignalIds: readonly string[];
  affectedActorRefs: readonly string[];
  changedSignalCount: number;
  affectedActorCount: number;
  baselineDepth: number;
  counterfactualDepth: number;
  maxDepthDelta: number;
}

export interface StructuralAmplification {
  declaredPerturbationCount: number;
  structuralInputDifferenceCount: number;
  finalDifferenceCount: number;
  ratioFromDeclaredPerturbation: number | null;
  ratioFromStructuralInputDifference: number | null;
  lyapunovExponentClaimed: false;
  causalEffectClaimed: false;
}

export interface CounterfactualBranchReceipt {
  contract: typeof HOLNAANATA_COUNTERFACTUAL_INTERVENTION_CONTRACT;
  anchor: CounterfactualAnchor;
  intervention: CounterfactualIntervention;
  baselineScenarioId: string;
  counterfactualScenarioId: string;
  baselineHaltReason: CascadeReceipt['haltedReason'];
  counterfactualHaltReason: CascadeReceipt['haltedReason'];
  firstDivergenceDepth: number | null;
  divergenceByDepth: readonly DivergenceAtDepth[];
  fullClosureSimilarity: FixedPointSimilarity;
  terminalClosureSimilarity: FixedPointSimilarity;
  basinRelation:
    | 'same-terminal-basin'
    | 'different-terminal-basin'
    | 'unresolved';
  surfaceArea: InterventionSurfaceArea;
  amplification: StructuralAmplification;
  authorityGranted: false;
  occurrenceClaimed: false;
  causalProofClaimed: false;
  inevitabilityClaimed: false;
}

export interface ObserverBranchMemory {
  id: string;
  observerRef: string;
  rememberedScenarioId: string;
  memoryRefs: readonly string[];
  acquiredAt: string;
  provenanceRef: string;
}

export interface ObserverBranchMemoryReceipt {
  contract: typeof HOLNAANATA_COUNTERFACTUAL_INTERVENTION_CONTRACT;
  memoryId: string;
  observerRef: string;
  rememberedScenarioId: string;
  currentScenarioId: string;
  compatibleMemoryRefs: readonly string[];
  branchForeignMemoryRefs: readonly string[];
  crossBranchMemory: boolean;
  memoryTruthClaimed: false;
  causalProofClaimed: false;
  authorityGranted: false;
}

export interface InterventionVariant {
  id: string;
  interventionRefs: readonly string[];
  scenario: CascadeScenario;
  provenanceRef: string;
}

export interface MinimalInterventionTarget {
  requireTerminalSignalIds?: readonly string[];
  excludeTerminalSignalIds?: readonly string[];
}

export interface MinimalInterventionCutReceipt {
  contract: typeof HOLNAANATA_COUNTERFACTUAL_INTERVENTION_CONTRACT;
  baselineScenarioId: string;
  testedVariantIds: readonly string[];
  satisfyingVariantIds: readonly string[];
  minimalCardinality: number | null;
  minimalVariantIds: readonly string[];
  target: MinimalInterventionTarget;
  suppliedVariantSpaceOnly: true;
  globalMinimalityClaimed: false;
  causalProofClaimed: false;
  authorityGranted: false;
}

const canonical = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

const setDifference = (
  left: readonly string[],
  right: readonly string[],
): string[] => {
  const b = new Set(right);
  return canonical(left.filter((value) => !b.has(value)));
};

const symmetricDifference = (
  left: readonly string[],
  right: readonly string[],
): string[] =>
  canonical([
    ...setDifference(left, right),
    ...setDifference(right, left),
  ]);

const ratio = (numerator: number, denominator: number): number | null =>
  denominator === 0 ? null : numerator / denominator;

const terminalSignalIds = (
  scenario: CascadeScenario,
  receipt: CascadeReceipt,
): string[] => {
  const inputs = new Set(scenario.rules.map((rule) => rule.inputSignalId));
  return canonical(receipt.signalIds.filter((id) => !inputs.has(id)));
};

const signalFingerprint = (signal: CascadeSignal): string =>
  [
    signal.id,
    signal.kind,
    signal.actorRef ?? '',
    signal.contextRef ?? '',
    signal.standing,
    signal.sourceRef,
    signal.provenanceRef,
  ].join('\u001f');

const scenarioSignals = (
  scenario: CascadeScenario,
): Map<string, CascadeSignal> => {
  const map = new Map<string, CascadeSignal>();

  for (const signal of scenario.seeds) map.set(signal.id, signal);
  for (const rule of scenario.rules) {
    const existing = map.get(rule.outputSignal.id);
    if (
      existing &&
      signalFingerprint(existing) !== signalFingerprint(rule.outputSignal)
    ) {
      throw new Error(
        `${scenario.id}: signal identity ${rule.outputSignal.id} has conflicting definitions`,
      );
    }
    map.set(rule.outputSignal.id, rule.outputSignal);
  }

  return map;
};

const scenarioInputTokens = (scenario: CascadeScenario): string[] =>
  canonical([
    ...scenario.seeds.map((signal) => `seed:${signalFingerprint(signal)}`),
    ...scenario.rules.map(
      (rule) =>
        `rule:${rule.inputSignalId}->${signalFingerprint(rule.outputSignal)}`,
    ),
  ]);

const cumulativeByDepth = (
  receipt: CascadeReceipt,
): Map<number, string[]> => {
  const maxDepth = Math.max(
    receipt.maxDepthObserved,
    ...receipt.steps.map((step) => step.depth),
    0,
  );
  const result = new Map<number, string[]>();

  for (let depth = 0; depth <= maxDepth; depth += 1) {
    result.set(
      depth,
      canonical([
        ...receipt.seedSignalIds,
        ...receipt.steps
          .filter((step) => step.depth <= depth)
          .map((step) => step.outputSignalId),
      ]),
    );
  }

  return result;
};

const divergenceAtDepth = (
  depth: number,
  baselineIds: readonly string[],
  counterfactualIds: readonly string[],
): DivergenceAtDepth => {
  const difference = symmetricDifference(baselineIds, counterfactualIds);
  const similarity = compareFixedPointSets(baselineIds, counterfactualIds);

  return {
    depth,
    baselineSignalIds: canonical(baselineIds),
    counterfactualSignalIds: canonical(counterfactualIds),
    symmetricDifferenceIds: difference,
    differenceCount: difference.length,
    jaccard: similarity.jaccard,
  };
};

export function counterfactualInterventionFindings(
  anchor: CounterfactualAnchor,
  intervention: CounterfactualIntervention,
  baseline: CascadeScenario,
  counterfactual: CascadeScenario,
): string[] {
  const findings: string[] = [];

  if (!anchor.id) findings.push('anchor id is required');
  if (!anchor.eventRef) findings.push(`${anchor.id}: eventRef is required`);
  if (!anchor.provenanceRef) {
    findings.push(`${anchor.id}: provenanceRef is required`);
  }

  if (!intervention.id) findings.push('intervention id is required');
  if (intervention.anchorRef !== anchor.id) {
    findings.push(
      `${intervention.id}: anchorRef ${intervention.anchorRef} does not match ${anchor.id}`,
    );
  }
  if (intervention.baselineScenarioId !== baseline.id) {
    findings.push(
      `${intervention.id}: baselineScenarioId does not match baseline scenario`,
    );
  }
  if (intervention.counterfactualScenarioId !== counterfactual.id) {
    findings.push(
      `${intervention.id}: counterfactualScenarioId does not match counterfactual scenario`,
    );
  }
  if (intervention.changedRefs.length === 0) {
    findings.push(`${intervention.id}: at least one changedRef is required`);
  }
  if (!intervention.provenanceRef) {
    findings.push(`${intervention.id}: provenanceRef is required`);
  }

  return findings;
}

/**
 * Compare one baseline cascade with one explicitly supplied counterfactual.
 *
 * This measures divergence inside the declared semantic model only. It does
 * not infer that the intervention would occur in reality, establish a causal
 * effect, or turn a structural amplification ratio into a Lyapunov exponent.
 */
export function compareCounterfactualBranches(
  anchor: CounterfactualAnchor,
  intervention: CounterfactualIntervention,
  baseline: CascadeScenario,
  counterfactual: CascadeScenario,
): CounterfactualBranchReceipt {
  const findings = counterfactualInterventionFindings(
    anchor,
    intervention,
    baseline,
    counterfactual,
  );
  if (findings.length > 0) {
    throw new Error(
      `Invalid counterfactual intervention: ${findings.join(', ')}`,
    );
  }

  const baselineReceipt = simulateCascade(
    baseline.seeds,
    baseline.rules,
    baseline.budget,
  );
  const counterfactualReceipt = simulateCascade(
    counterfactual.seeds,
    counterfactual.rules,
    counterfactual.budget,
  );

  const baselineDepth = cumulativeByDepth(baselineReceipt);
  const counterfactualDepth = cumulativeByDepth(counterfactualReceipt);
  const maxDepth = Math.max(
    ...baselineDepth.keys(),
    ...counterfactualDepth.keys(),
    0,
  );
  const divergenceByDepth: DivergenceAtDepth[] = [];

  let lastBaseline = canonical(baselineReceipt.seedSignalIds);
  let lastCounterfactual = canonical(counterfactualReceipt.seedSignalIds);

  for (let depth = 0; depth <= maxDepth; depth += 1) {
    lastBaseline = baselineDepth.get(depth) ?? lastBaseline;
    lastCounterfactual = counterfactualDepth.get(depth) ?? lastCounterfactual;
    divergenceByDepth.push(
      divergenceAtDepth(depth, lastBaseline, lastCounterfactual),
    );
  }

  const firstDivergenceDepth =
    divergenceByDepth.find((entry) => entry.differenceCount > 0)?.depth ?? null;

  const fullClosureSimilarity = compareFixedPointSets(
    baselineReceipt.signalIds,
    counterfactualReceipt.signalIds,
  );
  const baselineTerminal = terminalSignalIds(baseline, baselineReceipt);
  const counterfactualTerminal = terminalSignalIds(
    counterfactual,
    counterfactualReceipt,
  );
  const terminalClosureSimilarity = compareFixedPointSets(
    baselineTerminal,
    counterfactualTerminal,
  );

  const fixed =
    baselineReceipt.haltedReason === 'fixed-point' &&
    counterfactualReceipt.haltedReason === 'fixed-point';
  const basinRelation: CounterfactualBranchReceipt['basinRelation'] = !fixed
    ? 'unresolved'
    : terminalClosureSimilarity.exactMatch
      ? 'same-terminal-basin'
      : 'different-terminal-basin';

  const baselineSignalMap = scenarioSignals(baseline);
  const counterfactualSignalMap = scenarioSignals(counterfactual);
  const allSignalIds = canonical([
    ...baselineSignalMap.keys(),
    ...counterfactualSignalMap.keys(),
  ]);
  const changedSignalIds = allSignalIds.filter((id) => {
    const left = baselineSignalMap.get(id);
    const right = counterfactualSignalMap.get(id);
    if (!left || !right) return true;
    return signalFingerprint(left) !== signalFingerprint(right);
  });

  const affectedActorRefs = canonical(
    changedSignalIds.flatMap((id) => {
      const refs = [
        baselineSignalMap.get(id)?.actorRef,
        counterfactualSignalMap.get(id)?.actorRef,
      ];
      return refs.filter((ref): ref is string => Boolean(ref));
    }),
  );

  const structuralInputDifferenceCount = symmetricDifference(
    scenarioInputTokens(baseline),
    scenarioInputTokens(counterfactual),
  ).length;
  const finalDifferenceCount =
    fullClosureSimilarity.unionIds.length -
    fullClosureSimilarity.intersectionIds.length;

  return {
    contract: HOLNAANATA_COUNTERFACTUAL_INTERVENTION_CONTRACT,
    anchor: {
      ...anchor,
      evidenceRefs: canonical(anchor.evidenceRefs),
    },
    intervention: {
      ...intervention,
      changedRefs: canonical(intervention.changedRefs),
    },
    baselineScenarioId: baseline.id,
    counterfactualScenarioId: counterfactual.id,
    baselineHaltReason: baselineReceipt.haltedReason,
    counterfactualHaltReason: counterfactualReceipt.haltedReason,
    firstDivergenceDepth,
    divergenceByDepth,
    fullClosureSimilarity,
    terminalClosureSimilarity,
    basinRelation,
    surfaceArea: {
      changedSignalIds,
      affectedActorRefs,
      changedSignalCount: changedSignalIds.length,
      affectedActorCount: affectedActorRefs.length,
      baselineDepth: baselineReceipt.maxDepthObserved,
      counterfactualDepth: counterfactualReceipt.maxDepthObserved,
      maxDepthDelta: Math.abs(
        baselineReceipt.maxDepthObserved -
          counterfactualReceipt.maxDepthObserved,
      ),
    },
    amplification: {
      declaredPerturbationCount: intervention.changedRefs.length,
      structuralInputDifferenceCount,
      finalDifferenceCount,
      ratioFromDeclaredPerturbation: ratio(
        finalDifferenceCount,
        intervention.changedRefs.length,
      ),
      ratioFromStructuralInputDifference: ratio(
        finalDifferenceCount,
        structuralInputDifferenceCount,
      ),
      lyapunovExponentClaimed: false,
      causalEffectClaimed: false,
    },
    authorityGranted: false,
    occurrenceClaimed: false,
    causalProofClaimed: false,
    inevitabilityClaimed: false,
  };
}

export function reconcileObserverBranchMemory(
  memory: ObserverBranchMemory,
  currentScenarioId: string,
  currentSignalIds: readonly string[],
): ObserverBranchMemoryReceipt {
  if (!memory.id) throw new Error('observer memory id is required');
  if (!memory.observerRef) throw new Error(`${memory.id}: observerRef is required`);
  if (!memory.rememberedScenarioId) {
    throw new Error(`${memory.id}: rememberedScenarioId is required`);
  }
  if (!memory.provenanceRef) {
    throw new Error(`${memory.id}: provenanceRef is required`);
  }
  if (!Number.isFinite(Date.parse(memory.acquiredAt))) {
    throw new Error(`${memory.id}: acquiredAt must be a valid timestamp`);
  }

  const current = new Set(currentSignalIds);
  const compatibleMemoryRefs = canonical(
    memory.memoryRefs.filter((ref) => current.has(ref)),
  );
  const branchForeignMemoryRefs = canonical(
    memory.memoryRefs.filter((ref) => !current.has(ref)),
  );

  return {
    contract: HOLNAANATA_COUNTERFACTUAL_INTERVENTION_CONTRACT,
    memoryId: memory.id,
    observerRef: memory.observerRef,
    rememberedScenarioId: memory.rememberedScenarioId,
    currentScenarioId,
    compatibleMemoryRefs,
    branchForeignMemoryRefs,
    crossBranchMemory:
      memory.rememberedScenarioId !== currentScenarioId &&
      branchForeignMemoryRefs.length > 0,
    memoryTruthClaimed: false,
    causalProofClaimed: false,
    authorityGranted: false,
  };
}

const variantSatisfiesTarget = (
  variant: InterventionVariant,
  target: MinimalInterventionTarget,
): boolean => {
  const receipt = simulateCascade(
    variant.scenario.seeds,
    variant.scenario.rules,
    variant.scenario.budget,
  );
  if (receipt.haltedReason !== 'fixed-point') return false;

  const terminal = new Set(terminalSignalIds(variant.scenario, receipt));
  const required = target.requireTerminalSignalIds ?? [];
  const excluded = target.excludeTerminalSignalIds ?? [];

  return (
    required.every((id) => terminal.has(id)) &&
    excluded.every((id) => !terminal.has(id))
  );
};

/**
 * Find the smallest intervention set among variants explicitly supplied by the
 * caller. This never claims a globally minimal cut unless the caller has
 * independently established that the supplied variant space is exhaustive.
 */
export function findMinimalInterventionCuts(
  baseline: CascadeScenario,
  variants: readonly InterventionVariant[],
  target: MinimalInterventionTarget,
): MinimalInterventionCutReceipt {
  const variantIds = new Set<string>();
  for (const variant of variants) {
    if (!variant.id) throw new Error('intervention variant id is required');
    if (variantIds.has(variant.id)) {
      throw new Error(`duplicate intervention variant id: ${variant.id}`);
    }
    variantIds.add(variant.id);
    if (variant.interventionRefs.length === 0) {
      throw new Error(`${variant.id}: interventionRefs must not be empty`);
    }
    if (!variant.provenanceRef) {
      throw new Error(`${variant.id}: provenanceRef is required`);
    }
  }

  const satisfying = variants
    .filter((variant) => variantSatisfiesTarget(variant, target))
    .sort(
      (left, right) =>
        left.interventionRefs.length - right.interventionRefs.length ||
        left.id.localeCompare(right.id),
    );

  const minimalCardinality =
    satisfying.length === 0 ? null : satisfying[0]!.interventionRefs.length;
  const minimalVariantIds =
    minimalCardinality === null
      ? []
      : satisfying
          .filter(
            (variant) =>
              variant.interventionRefs.length === minimalCardinality,
          )
          .map((variant) => variant.id)
          .sort();

  return {
    contract: HOLNAANATA_COUNTERFACTUAL_INTERVENTION_CONTRACT,
    baselineScenarioId: baseline.id,
    testedVariantIds: variants.map((variant) => variant.id).sort(),
    satisfyingVariantIds: satisfying.map((variant) => variant.id),
    minimalCardinality,
    minimalVariantIds,
    target: {
      ...(target.requireTerminalSignalIds
        ? {
            requireTerminalSignalIds: canonical(
              target.requireTerminalSignalIds,
            ),
          }
        : {}),
      ...(target.excludeTerminalSignalIds
        ? {
            excludeTerminalSignalIds: canonical(
              target.excludeTerminalSignalIds,
            ),
          }
        : {}),
    },
    suppliedVariantSpaceOnly: true,
    globalMinimalityClaimed: false,
    causalProofClaimed: false,
    authorityGranted: false,
  };
}
