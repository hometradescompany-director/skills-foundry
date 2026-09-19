import { evaluateFidelity, type FidelityContract, type FidelityEvaluation } from './fidelity-contract';
import { reconstruct, type ReconstructionLimits, type SemanticDelta } from './reconstruction';

const encodedBytes = (value: unknown): number =>
  new TextEncoder().encode(JSON.stringify(value)).length;

const stableKeys = (value: Readonly<Record<string, unknown>>): string[] =>
  Object.keys(value).sort();

export interface CompressionSnapshot {
  id: string;
  value: Readonly<Record<string, unknown>>;
}

export interface CompressionAccounting {
  baselineBytes: number;
  candidateBytes: number;
  sharedOverheadBytes: number;
  reconstructedBytes: number;
  netSavedBytes: number;
  ratio: number;
}

export interface CompressionBenchmarkReceipt {
  sourceCount: number;
  deltaCount: number;
  accounting: CompressionAccounting;
  exactReconstruction: boolean;
  fidelity: FidelityEvaluation;
  winner: 'baseline' | 'candidate' | 'tie';
  authorityGranted: false;
  truthClaimed: false;
}

export interface CompressionBenchmarkOptions {
  sharedOverhead?: unknown;
  reconstructionLimits?: ReconstructionLimits;
}

export function deltaFromSnapshots(
  previous: CompressionSnapshot | undefined,
  current: CompressionSnapshot,
): SemanticDelta {
  if (!previous) {
    return {
      id: current.id,
      values: { ...current.value },
      declaredLoss: [],
    };
  }

  const values: Record<string, unknown> = {};
  const unset: string[] = [];

  for (const key of stableKeys(current.value)) {
    if (!(key in previous.value) || !Object.is(previous.value[key], current.value[key])) {
      values[key] = current.value[key];
    }
  }

  for (const key of stableKeys(previous.value)) {
    if (!(key in current.value)) unset.push(key);
  }

  return {
    id: current.id,
    baseId: previous.id,
    values,
    unset,
    declaredLoss: [],
  };
}

export function encodeSnapshotChain(
  snapshots: readonly CompressionSnapshot[],
): SemanticDelta[] {
  const deltas: SemanticDelta[] = [];

  for (let index = 0; index < snapshots.length; index += 1) {
    const current = snapshots[index];
    if (!current) throw new Error(`snapshot index out of bounds: ${index}`);
    deltas.push(deltaFromSnapshots(snapshots[index - 1], current));
  }

  return deltas;
}

export function benchmarkSnapshotChain(
  snapshots: readonly CompressionSnapshot[],
  contract: FidelityContract,
  options: CompressionBenchmarkOptions = {},
): CompressionBenchmarkReceipt {
  if (snapshots.length === 0) throw new Error('compression benchmark requires at least one snapshot');

  const deltas = encodeSnapshotChain(snapshots);
  const limits = options.reconstructionLimits ?? {
    maxDepth: Math.max(1, snapshots.length + 1),
    maxRecords: Math.max(1, snapshots.length + 1),
    maxBytes: 10_000_000,
  };

  let exactReconstruction = true;
  let reconstructedBytes = 0;

  for (const snapshot of snapshots) {
    const reconstructed = reconstruct(snapshot.id, deltas, limits);
    reconstructedBytes += reconstructed.receipt.outputBytes;
    if (JSON.stringify(reconstructed.value) !== JSON.stringify(snapshot.value)) {
      exactReconstruction = false;
    }
  }

  const baselineBytes = snapshots.reduce((sum, snapshot) => sum + encodedBytes(snapshot), 0);
  const sharedOverheadBytes = options.sharedOverhead === undefined
    ? 0
    : encodedBytes(options.sharedOverhead);
  const candidateBytes = encodedBytes(deltas) + sharedOverheadBytes;
  const netSavedBytes = baselineBytes - candidateBytes;
  const ratio = candidateBytes === 0 ? Number.POSITIVE_INFINITY : baselineBytes / candidateBytes;

  const preserved = exactReconstruction ? [...contract.requiredInvariants] : [];
  const lost = exactReconstruction ? [] : [...contract.requiredInvariants];
  const fidelity = evaluateFidelity(contract, preserved, lost);

  return {
    sourceCount: snapshots.length,
    deltaCount: deltas.length,
    accounting: {
      baselineBytes,
      candidateBytes,
      sharedOverheadBytes,
      reconstructedBytes,
      netSavedBytes,
      ratio,
    },
    exactReconstruction,
    fidelity,
    winner: candidateBytes < baselineBytes ? 'candidate' : candidateBytes > baselineBytes ? 'baseline' : 'tie',
    authorityGranted: false,
    truthClaimed: false,
  };
}
