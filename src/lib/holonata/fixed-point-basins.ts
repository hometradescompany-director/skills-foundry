import {
  simulateCascade,
  type CascadeBudget,
  type CascadeReceipt,
  type CascadeRule,
  type CascadeSignal,
} from './cascade';

export const HOLNAANATA_FIXED_POINT_CONTRACT =
  'HolnaanataFixedPointBasins/v1' as const;

export interface CascadeScenario {
  id: string;
  seeds: readonly CascadeSignal[];
  rules: readonly CascadeRule[];
  budget: CascadeBudget;
}

export interface FixedPointScenarioResult {
  scenarioId: string;
  haltReason: CascadeReceipt['haltedReason'];
  fixedPoint: boolean;
  finalSignalIds: readonly string[];
  repeatedSignalIds: readonly string[];
}

export interface FixedPointBasin {
  signature: string;
  finalSignalIds: readonly string[];
  scenarioIds: readonly string[];
}

export interface FixedPointBasinProjection {
  contract: typeof HOLNAANATA_FIXED_POINT_CONTRACT;
  results: readonly FixedPointScenarioResult[];
  basins: readonly FixedPointBasin[];
  unresolvedScenarioIds: readonly string[];
  equilibriumClaimed: false;
  optimalityClaimed: false;
  causalProofClaimed: false;
}

export interface FixedPointSimilarity {
  leftIds: readonly string[];
  rightIds: readonly string[];
  intersectionIds: readonly string[];
  unionIds: readonly string[];
  jaccard: number;
  exactMatch: boolean;
}

const canonicalIds = (ids: readonly string[]): string[] =>
  [...new Set(ids)].sort();

const signature = (ids: readonly string[]): string =>
  canonicalIds(ids).join('\u001f');

export function fixedPointScenarioFindings(
  scenarios: readonly CascadeScenario[],
): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();

  for (const scenario of scenarios) {
    if (!scenario.id) findings.push('scenario id is required');
    if (ids.has(scenario.id)) findings.push(`duplicate scenario id: ${scenario.id}`);
    ids.add(scenario.id);
    if (scenario.seeds.length === 0) findings.push(`${scenario.id}: at least one seed is required`);
  }

  return findings;
}

/**
 * Group different declared initial conditions by the final modeled signal set
 * reached at a true fixed-point halt.
 *
 * Cycle/max-depth/max-signal halts are kept as unresolved rather than forced
 * into a basin.
 */
export function projectFixedPointBasins(
  scenarios: readonly CascadeScenario[],
): FixedPointBasinProjection {
  const findings = fixedPointScenarioFindings(scenarios);
  if (findings.length > 0) {
    throw new Error(`Invalid fixed-point scenarios: ${findings.join(', ')}`);
  }

  const results: FixedPointScenarioResult[] = [];
  const basinMap = new Map<string, { ids: string[]; scenarios: string[] }>();
  const unresolved: string[] = [];

  for (const scenario of scenarios) {
    const receipt = simulateCascade(
      scenario.seeds,
      scenario.rules,
      scenario.budget,
    );
    const finalSignalIds = canonicalIds(receipt.signalIds);
    const fixedPoint = receipt.haltedReason === 'fixed-point';

    results.push({
      scenarioId: scenario.id,
      haltReason: receipt.haltedReason,
      fixedPoint,
      finalSignalIds,
      repeatedSignalIds: canonicalIds(receipt.repeatedSignalIds),
    });

    if (!fixedPoint) {
      unresolved.push(scenario.id);
      continue;
    }

    const key = signature(finalSignalIds);
    const current = basinMap.get(key) ?? {
      ids: finalSignalIds,
      scenarios: [],
    };
    current.scenarios.push(scenario.id);
    basinMap.set(key, current);
  }

  const basins = [...basinMap.entries()]
    .map(([key, value]) => ({
      signature: key,
      finalSignalIds: value.ids,
      scenarioIds: value.scenarios.sort(),
    }))
    .sort((a, b) => a.signature.localeCompare(b.signature));

  return {
    contract: HOLNAANATA_FIXED_POINT_CONTRACT,
    results: results.sort((a, b) => a.scenarioId.localeCompare(b.scenarioId)),
    basins,
    unresolvedScenarioIds: unresolved.sort(),
    equilibriumClaimed: false,
    optimalityClaimed: false,
    causalProofClaimed: false,
  };
}

export function compareFixedPointSets(
  left: readonly string[],
  right: readonly string[],
): FixedPointSimilarity {
  const a = new Set(canonicalIds(left));
  const b = new Set(canonicalIds(right));
  const intersectionIds = [...a].filter((id) => b.has(id)).sort();
  const unionIds = [...new Set([...a, ...b])].sort();
  const jaccard =
    unionIds.length === 0 ? 1 : intersectionIds.length / unionIds.length;

  return {
    leftIds: [...a].sort(),
    rightIds: [...b].sort(),
    intersectionIds,
    unionIds,
    jaccard,
    exactMatch: a.size === b.size && intersectionIds.length === a.size,
  };
}
