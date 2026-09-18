export const HOLNAANATA_CASCADE_CONTRACT =
  'HolnaanataCascade/v0.8' as const;

export type CascadeSignalStanding =
  | 'observed'
  | 'declared'
  | 'derived'
  | 'hypothesis';

export interface CascadeSignal {
  id: string;
  kind: 'source-event' | 'context-change' | 'capability-change' | 'model-signal';
  actorRef?: string;
  contextRef?: string;
  standing: CascadeSignalStanding;
  sourceRef: string;
  provenanceRef: string;
}

export interface CascadeRule {
  id: string;
  inputSignalId: string;
  outputSignal: CascadeSignal;
  provenanceRef: string;
}

export interface CascadeBudget {
  maxDepth: number;
  maxSignals: number;
}

export interface CascadeStep {
  depth: number;
  ruleId: string;
  inputSignalId: string;
  outputSignalId: string;
  repeated: boolean;
}

export interface CascadeReceipt {
  contract: typeof HOLNAANATA_CASCADE_CONTRACT;
  seedSignalIds: readonly string[];
  signalIds: readonly string[];
  steps: readonly CascadeStep[];
  repeatedSignalIds: readonly string[];
  maxDepthObserved: number;
  haltedReason: 'fixed-point' | 'cycle' | 'max-depth' | 'max-signals';
  authorityGranted: false;
  occurrenceClaimed: false;
  causalProofClaimed: false;
}

export function cascadeFindings(
  signals: readonly CascadeSignal[],
  rules: readonly CascadeRule[],
  budget: CascadeBudget,
): string[] {
  const findings: string[] = [];
  const signalIds = new Set<string>();
  const ruleIds = new Set<string>();

  if (!Number.isInteger(budget.maxDepth) || budget.maxDepth < 0) {
    findings.push('maxDepth must be a non-negative integer');
  }
  if (!Number.isInteger(budget.maxSignals) || budget.maxSignals < 1) {
    findings.push('maxSignals must be a positive integer');
  }

  for (const signal of signals) {
    if (signalIds.has(signal.id)) findings.push(`duplicate signal id: ${signal.id}`);
    signalIds.add(signal.id);
    if (!signal.id) findings.push('signal id is required');
    if (!signal.sourceRef) findings.push(`${signal.id}: sourceRef is required`);
    if (!signal.provenanceRef) findings.push(`${signal.id}: provenanceRef is required`);
  }

  for (const rule of rules) {
    if (ruleIds.has(rule.id)) findings.push(`duplicate cascade rule id: ${rule.id}`);
    ruleIds.add(rule.id);
    if (!rule.inputSignalId) findings.push(`${rule.id}: inputSignalId is required`);
    if (!rule.outputSignal.id) findings.push(`${rule.id}: output signal id is required`);
    if (!rule.provenanceRef) findings.push(`${rule.id}: provenanceRef is required`);
    if (!rule.outputSignal.sourceRef) findings.push(`${rule.id}: output sourceRef is required`);
    if (!rule.outputSignal.provenanceRef) {
      findings.push(`${rule.id}: output provenanceRef is required`);
    }
  }

  return findings;
}

/**
 * Bounded semantic propagation over declared signals.
 *
 * A derived signal is not promoted into an observed event. This engine explores
 * the consequences of declared propagation rules only.
 */
export function simulateCascade(
  seeds: readonly CascadeSignal[],
  rules: readonly CascadeRule[],
  budget: CascadeBudget,
): CascadeReceipt {
  const findings = cascadeFindings(seeds, rules, budget);
  if (findings.length > 0) {
    throw new Error(`Invalid cascade model: ${findings.join(', ')}`);
  }

  const rulesByInput = new Map<string, CascadeRule[]>();
  for (const rule of rules) {
    const list = rulesByInput.get(rule.inputSignalId) ?? [];
    list.push(rule);
    rulesByInput.set(rule.inputSignalId, list);
  }

  const seen = new Map<string, CascadeSignal>();
  const repeated = new Set<string>();
  const steps: CascadeStep[] = [];
  let frontier = seeds.map((signal) => ({ signal, depth: 0 }));

  for (const seed of seeds) {
    seen.set(seed.id, seed);
  }

  let haltedReason: CascadeReceipt['haltedReason'] = 'fixed-point';
  let maxDepthObserved = 0;

  while (frontier.length > 0) {
    const nextFrontier: Array<{ signal: CascadeSignal; depth: number }> = [];
    let producedNew = false;
    let producedRepeat = false;

    for (const entry of frontier) {
      maxDepthObserved = Math.max(maxDepthObserved, entry.depth);
      const outgoing = rulesByInput.get(entry.signal.id) ?? [];

      for (const rule of outgoing) {
        const nextDepth = entry.depth + 1;
        if (nextDepth > budget.maxDepth) {
          haltedReason = 'max-depth';
          return {
            contract: HOLNAANATA_CASCADE_CONTRACT,
            seedSignalIds: seeds.map((x) => x.id).sort(),
            signalIds: [...seen.keys()].sort(),
            steps,
            repeatedSignalIds: [...repeated].sort(),
            maxDepthObserved,
            haltedReason,
            authorityGranted: false,
            occurrenceClaimed: false,
            causalProofClaimed: false,
          };
        }

        const output = rule.outputSignal;
        const isRepeat = seen.has(output.id);
        steps.push({
          depth: nextDepth,
          ruleId: rule.id,
          inputSignalId: entry.signal.id,
          outputSignalId: output.id,
          repeated: isRepeat,
        });

        if (isRepeat) {
          producedRepeat = true;
          repeated.add(output.id);
          continue;
        }

        if (seen.size >= budget.maxSignals) {
          haltedReason = 'max-signals';
          return {
            contract: HOLNAANATA_CASCADE_CONTRACT,
            seedSignalIds: seeds.map((x) => x.id).sort(),
            signalIds: [...seen.keys()].sort(),
            steps,
            repeatedSignalIds: [...repeated].sort(),
            maxDepthObserved,
            haltedReason,
            authorityGranted: false,
            occurrenceClaimed: false,
            causalProofClaimed: false,
          };
        }

        seen.set(output.id, output);
        nextFrontier.push({ signal: output, depth: nextDepth });
        producedNew = true;
      }
    }

    if (!producedNew) {
      haltedReason = producedRepeat ? 'cycle' : 'fixed-point';
      break;
    }

    frontier = nextFrontier;
  }

  return {
    contract: HOLNAANATA_CASCADE_CONTRACT,
    seedSignalIds: seeds.map((x) => x.id).sort(),
    signalIds: [...seen.keys()].sort(),
    steps,
    repeatedSignalIds: [...repeated].sort(),
    maxDepthObserved,
    haltedReason,
    authorityGranted: false,
    occurrenceClaimed: false,
    causalProofClaimed: false,
  };
}
