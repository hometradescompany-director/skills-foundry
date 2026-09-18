import {
  projectFixedPointBasins,
  type CascadeScenario,
} from './fixed-point-basins';
import {
  evaluateFidelity,
  type FidelityContract,
  type FidelityEvaluation,
} from './fidelity-contract';

export const HOLNAANATA_TERMINAL_BASIN_CONTRACT =
  'HolnaanataTerminalBasins/v1.1' as const;

export interface TerminalScenarioProjection {
  scenarioId: string;
  haltReason: 'fixed-point' | 'cycle' | 'max-depth' | 'max-signals';
  fixedPoint: boolean;
  terminalSignalIds: readonly string[];
  fullSignalIds: readonly string[];
  lostSignalIds: readonly string[];
  fidelity: FidelityEvaluation;
}

export interface TerminalBasin {
  signature: string;
  terminalSignalIds: readonly string[];
  scenarioIds: readonly string[];
}

export interface TerminalBasinProjection {
  contract: typeof HOLNAANATA_TERMINAL_BASIN_CONTRACT;
  scenarios: readonly TerminalScenarioProjection[];
  basins: readonly TerminalBasin[];
  unresolvedScenarioIds: readonly string[];
  lossyProjection: true;
  equilibriumClaimed: false;
  optimalityClaimed: false;
  causalProofClaimed: false;
}

export interface TerminalProjectionPolicy {
  fidelity: FidelityContract;
  /**
   * Whether source seed identities are intentionally omitted from the terminal
   * projection. v1.1 defaults to true because the projection is terminal-only.
   */
  omitSeedSignals?: boolean;
}

const canonical = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

const sig = (values: readonly string[]): string =>
  canonical(values).join('\u001f');

function terminalSignalIdsForScenario(
  scenario: CascadeScenario,
  finalSignalIds: readonly string[],
): string[] {
  const inputs = new Set(scenario.rules.map((rule) => rule.inputSignalId));
  return canonical(finalSignalIds.filter((id) => !inputs.has(id)));
}

function classifyLoss(
  scenario: CascadeScenario,
  fullSignalIds: readonly string[],
  terminalSignalIds: readonly string[],
  omitSeedSignals: boolean,
): string[] {
  const terminals = new Set(terminalSignalIds);
  const seeds = new Set(scenario.seeds.map((seed) => seed.id));
  const losses: string[] = [];

  for (const id of fullSignalIds) {
    if (terminals.has(id)) continue;
    if (seeds.has(id) && omitSeedSignals) {
      losses.push('seed-signal-identity');
    } else {
      losses.push('intermediate-signal-identity');
    }
  }

  return canonical(losses);
}

function preservedInvariants(
  fixedPoint: boolean,
  terminalSignalIds: readonly string[],
): string[] {
  const preserved = [
    'scenario-identity',
    'halt-standing',
    'authority-standing',
    'causal-standing',
  ];

  if (fixedPoint) preserved.push('fixed-point-standing');
  if (terminalSignalIds.length > 0) preserved.push('terminal-signal-identity');

  return canonical(preserved);
}

/**
 * Produce a deliberately lossy terminal-only projection over fixed-point
 * scenarios and evaluate the loss against an explicit fidelity contract.
 *
 * The source basin remains recoverable elsewhere. This function never mutates
 * or replaces the full fixed-point projection.
 */
export function projectTerminalBasins(
  scenarios: readonly CascadeScenario[],
  policy: TerminalProjectionPolicy,
): TerminalBasinProjection {
  const full = projectFixedPointBasins(scenarios);
  const scenarioById = new Map(scenarios.map((scenario) => [scenario.id, scenario]));
  const basinMap = new Map<string, { ids: string[]; scenarios: string[] }>();
  const projected: TerminalScenarioProjection[] = [];
  const unresolved: string[] = [];

  for (const result of full.results) {
    const scenario = scenarioById.get(result.scenarioId);
    if (!scenario) {
      throw new Error(`Missing source scenario for result: ${result.scenarioId}`);
    }

    const terminalSignalIds = terminalSignalIdsForScenario(
      scenario,
      result.finalSignalIds,
    );
    const lostSignalIds = canonical(
      result.finalSignalIds.filter((id) => !terminalSignalIds.includes(id)),
    );
    const lostInvariants = classifyLoss(
      scenario,
      result.finalSignalIds,
      terminalSignalIds,
      policy.omitSeedSignals ?? true,
    );
    const preserved = preservedInvariants(result.fixedPoint, terminalSignalIds);
    const fidelity = evaluateFidelity(
      policy.fidelity,
      preserved,
      lostInvariants,
    );

    projected.push({
      scenarioId: result.scenarioId,
      haltReason: result.haltReason,
      fixedPoint: result.fixedPoint,
      terminalSignalIds,
      fullSignalIds: canonical(result.finalSignalIds),
      lostSignalIds,
      fidelity,
    });

    if (!result.fixedPoint) {
      unresolved.push(result.scenarioId);
      continue;
    }

    const signature = sig(terminalSignalIds);
    const current = basinMap.get(signature) ?? {
      ids: terminalSignalIds,
      scenarios: [],
    };
    current.scenarios.push(result.scenarioId);
    basinMap.set(signature, current);
  }

  const basins = [...basinMap.entries()]
    .map(([signature, value]) => ({
      signature,
      terminalSignalIds: value.ids,
      scenarioIds: value.scenarios.sort(),
    }))
    .sort((a, b) => a.signature.localeCompare(b.signature));

  return {
    contract: HOLNAANATA_TERMINAL_BASIN_CONTRACT,
    scenarios: projected.sort((a, b) => a.scenarioId.localeCompare(b.scenarioId)),
    basins,
    unresolvedScenarioIds: unresolved.sort(),
    lossyProjection: true,
    equilibriumClaimed: false,
    optimalityClaimed: false,
    causalProofClaimed: false,
  };
}
