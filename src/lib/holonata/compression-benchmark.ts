import { evaluateFidelity, type FidelityContract, type FidelityEvaluation } from './fidelity-contract';
import { reconstruct, type ReconstructionLimits, type SemanticDelta } from './reconstruction';
import { applyStatePatch, stateValueDelta, type StatePatch } from './state-transition';
import type { JsonValue } from './types';

const encodedBytes = (value: unknown): number =>
  new TextEncoder().encode(JSON.stringify(value)).length;

const canonicalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, canonicalize(child)]),
    );
  }
  return value;
};

const stableJson = (value: unknown): string => JSON.stringify(canonicalize(value));
const semanticallyEqual = (a: unknown, b: unknown): boolean => stableJson(a) === stableJson(b);

const stableKeys = (value: Readonly<Record<string, JsonValue>>): string[] =>
  Object.keys(value).sort();

const validateSnapshots = (snapshots: readonly CompressionSnapshot[]): void => {
  if (snapshots.length === 0) throw new Error('compression benchmark requires at least one snapshot');
  const ids = new Set<string>();
  for (const snapshot of snapshots) {
    if (!snapshot.id) throw new Error('compression snapshot id is required');
    if (ids.has(snapshot.id)) throw new Error(`duplicate compression snapshot id: ${snapshot.id}`);
    ids.add(snapshot.id);
  }
};

export interface CompressionSnapshot {
  id: string;
  value: Readonly<Record<string, JsonValue>>;
}

export interface CompressionAccounting {
  baselineBytes: number;
  representationBytes: number;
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

export interface StructuralDeltaRecord {
  id: string;
  patch: StatePatch;
}

export interface StructuralDeltaChain {
  base: CompressionSnapshot;
  deltas: readonly StructuralDeltaRecord[];
}

export interface StrategyCost {
  representationBytes: number;
  sharedOverheadBytes: number;
  coldBytes: number;
  amortizedBytes: number;
  ratioVsFullSnapshotsCold: number;
  ratioVsFullSnapshotsAmortized: number;
}

export type CompressionByteWinner =
  | 'full-snapshots'
  | 'structural-diff'
  | 'holonata'
  | 'tie';

export interface CompressionCorpusCase {
  id: string;
  snapshots: readonly CompressionSnapshot[];
  fidelityContract: FidelityContract;
  sharedOverhead?: unknown;
  reuseCount?: number;
  reconstructionLimits?: ReconstructionLimits;
}

export interface CompressionCorpusCaseReceipt {
  id: string;
  snapshotCount: number;
  reuseCount: number;
  fullSnapshots: StrategyCost;
  structuralDiff: {
    cost: StrategyCost;
    exactReconstruction: boolean;
  };
  holonata: {
    cost: StrategyCost;
    exactReconstruction: boolean;
    fidelity: FidelityEvaluation;
    admissibleCompressionClaim: boolean;
  };
  coldByteWinner: CompressionByteWinner;
  amortizedByteWinner: CompressionByteWinner;
}

export interface CompressionCorpusReceipt {
  caseCount: number;
  cases: readonly CompressionCorpusCaseReceipt[];
  totals: {
    fullSnapshotsBytes: number;
    structuralDiffColdBytes: number;
    structuralDiffAmortizedBytes: number;
    holonataColdBytes: number;
    holonataAmortizedBytes: number;
  };
  coldByteWinner: CompressionByteWinner;
  amortizedByteWinner: CompressionByteWinner;
  allHolonataFidelitySatisfied: boolean;
  authorityGranted: false;
  truthClaimed: false;
}

const ratio = (baselineBytes: number, candidateBytes: number): number =>
  candidateBytes === 0 ? Number.POSITIVE_INFINITY : baselineBytes / candidateBytes;

const strategyCost = (
  representationBytes: number,
  sharedOverheadBytes: number,
  fullSnapshotBytes: number,
  reuseCount: number,
): StrategyCost => {
  if (!Number.isInteger(reuseCount) || reuseCount < 1) {
    throw new Error('compression reuseCount must be a positive integer');
  }
  const coldBytes = representationBytes + sharedOverheadBytes;
  const amortizedBytes = representationBytes + sharedOverheadBytes / reuseCount;
  return {
    representationBytes,
    sharedOverheadBytes,
    coldBytes,
    amortizedBytes,
    ratioVsFullSnapshotsCold: ratio(fullSnapshotBytes, coldBytes),
    ratioVsFullSnapshotsAmortized: ratio(fullSnapshotBytes, amortizedBytes),
  };
};

const chooseByteWinner = (
  fullSnapshotsBytes: number,
  structuralBytes: number,
  holonataBytes: number,
): CompressionByteWinner => {
  const minimum = Math.min(fullSnapshotsBytes, structuralBytes, holonataBytes);
  const winners = [
    fullSnapshotsBytes === minimum ? 'full-snapshots' : undefined,
    structuralBytes === minimum ? 'structural-diff' : undefined,
    holonataBytes === minimum ? 'holonata' : undefined,
  ].filter((value): value is Exclude<CompressionByteWinner, 'tie'> => value !== undefined);
  return winners.length === 1 ? winners[0]! : 'tie';
};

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

  const values: Record<string, JsonValue> = {};
  const unset: string[] = [];

  for (const key of stableKeys(current.value)) {
    if (!(key in previous.value) || !semanticallyEqual(previous.value[key], current.value[key])) {
      const currentValue = current.value[key];
      if (currentValue === undefined) throw new Error(`missing current semantic value for key: ${key}`);
      values[key] = currentValue;
    }
  }

  for (const key of stableKeys(previous.value)) {
    if (!(key in current.value)) unset.push(key);
  }

  return {
    id: current.id,
    baseId: previous.id,
    values,
    ...(unset.length > 0 ? { unset } : {}),
    declaredLoss: [],
  };
}

export function encodeSnapshotChain(
  snapshots: readonly CompressionSnapshot[],
): SemanticDelta[] {
  validateSnapshots(snapshots);
  const deltas: SemanticDelta[] = [];

  for (let index = 0; index < snapshots.length; index += 1) {
    const current = snapshots[index];
    if (!current) throw new Error(`snapshot index out of bounds: ${index}`);
    deltas.push(deltaFromSnapshots(snapshots[index - 1], current));
  }

  return deltas;
}

export function structuralPatchFromSnapshots(
  previous: CompressionSnapshot,
  current: CompressionSnapshot,
): StatePatch {
  const changes = stateValueDelta(previous.value, current.value);
  const set: Record<string, JsonValue> = {};
  const unset: string[] = [];

  for (const change of changes) {
    if (change.kind === 'removed') {
      unset.push(change.key);
      continue;
    }
    if (change.after === undefined) {
      throw new Error(`structural delta missing after value: ${current.id}:${change.key}`);
    }
    set[change.key] = change.after;
  }

  return {
    ...(Object.keys(set).length > 0 ? { set } : {}),
    ...(unset.length > 0 ? { unset } : {}),
  };
}

export function encodeStructuralDeltaChain(
  snapshots: readonly CompressionSnapshot[],
): StructuralDeltaChain {
  validateSnapshots(snapshots);
  const base = snapshots[0];
  if (!base) throw new Error('compression benchmark requires a base snapshot');
  const deltas: StructuralDeltaRecord[] = [];

  for (let index = 1; index < snapshots.length; index += 1) {
    const previous = snapshots[index - 1];
    const current = snapshots[index];
    if (!previous || !current) throw new Error(`snapshot index out of bounds: ${index}`);
    deltas.push({
      id: current.id,
      patch: structuralPatchFromSnapshots(previous, current),
    });
  }

  return {
    base: { id: base.id, value: { ...base.value } },
    deltas,
  };
}

export function reconstructStructuralSnapshot(
  id: string,
  chain: StructuralDeltaChain,
): CompressionSnapshot {
  let current: Record<string, JsonValue> = { ...chain.base.value };
  if (chain.base.id === id) return { id, value: current };

  for (const delta of chain.deltas) {
    current = applyStatePatch(current, delta.patch);
    if (delta.id === id) return { id, value: current };
  }

  throw new Error(`structural reconstruction target not found: ${id}`);
}

export function benchmarkSnapshotChain(
  snapshots: readonly CompressionSnapshot[],
  contract: FidelityContract,
  options: CompressionBenchmarkOptions = {},
): CompressionBenchmarkReceipt {
  validateSnapshots(snapshots);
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
    if (!semanticallyEqual(reconstructed.value, snapshot.value)) {
      exactReconstruction = false;
    }
  }

  const baselineBytes = encodedBytes(snapshots);
  const representationBytes = encodedBytes(deltas);
  const sharedOverheadBytes = options.sharedOverhead === undefined
    ? 0
    : encodedBytes(options.sharedOverhead);
  const candidateBytes = representationBytes + sharedOverheadBytes;
  const netSavedBytes = baselineBytes - candidateBytes;
  const compressionRatio = ratio(baselineBytes, candidateBytes);

  const preserved = exactReconstruction ? [...contract.requiredInvariants] : [];
  const lost = exactReconstruction ? [] : [...contract.requiredInvariants];
  const fidelity = evaluateFidelity(contract, preserved, lost);

  return {
    sourceCount: snapshots.length,
    deltaCount: deltas.length,
    accounting: {
      baselineBytes,
      representationBytes,
      candidateBytes,
      sharedOverheadBytes,
      reconstructedBytes,
      netSavedBytes,
      ratio: compressionRatio,
    },
    exactReconstruction,
    fidelity,
    winner: candidateBytes < baselineBytes ? 'candidate' : candidateBytes > baselineBytes ? 'baseline' : 'tie',
    authorityGranted: false,
    truthClaimed: false,
  };
}

export function benchmarkCompressionCorpusCase(
  specimen: CompressionCorpusCase,
): CompressionCorpusCaseReceipt {
  validateSnapshots(specimen.snapshots);
  if (!specimen.id) throw new Error('compression corpus case id is required');
  const reuseCount = specimen.reuseCount ?? 1;
  if (!Number.isInteger(reuseCount) || reuseCount < 1) {
    throw new Error('compression reuseCount must be a positive integer');
  }

  const fullSnapshotBytes = encodedBytes(specimen.snapshots);
  const fullSnapshots = strategyCost(fullSnapshotBytes, 0, fullSnapshotBytes, reuseCount);

  const structuralChain = encodeStructuralDeltaChain(specimen.snapshots);
  let structuralExact = true;
  for (const snapshot of specimen.snapshots) {
    const reconstructed = reconstructStructuralSnapshot(snapshot.id, structuralChain);
    if (!semanticallyEqual(reconstructed.value, snapshot.value)) structuralExact = false;
  }
  const structuralDiff = {
    cost: strategyCost(encodedBytes(structuralChain), 0, fullSnapshotBytes, reuseCount),
    exactReconstruction: structuralExact,
  };

  const benchmarkOptions: CompressionBenchmarkOptions = {
    ...(specimen.sharedOverhead !== undefined
      ? { sharedOverhead: specimen.sharedOverhead }
      : {}),
    ...(specimen.reconstructionLimits !== undefined
      ? { reconstructionLimits: specimen.reconstructionLimits }
      : {}),
  };

  const holonataBenchmark = benchmarkSnapshotChain(
    specimen.snapshots,
    specimen.fidelityContract,
    benchmarkOptions,
  );
  const holonataCost = strategyCost(
    holonataBenchmark.accounting.representationBytes,
    holonataBenchmark.accounting.sharedOverheadBytes,
    fullSnapshotBytes,
    reuseCount,
  );
  const holonataAdmissible =
    holonataBenchmark.exactReconstruction &&
    holonataBenchmark.fidelity.satisfied &&
    holonataCost.amortizedBytes < fullSnapshotBytes;

  return {
    id: specimen.id,
    snapshotCount: specimen.snapshots.length,
    reuseCount,
    fullSnapshots,
    structuralDiff,
    holonata: {
      cost: holonataCost,
      exactReconstruction: holonataBenchmark.exactReconstruction,
      fidelity: holonataBenchmark.fidelity,
      admissibleCompressionClaim: holonataAdmissible,
    },
    coldByteWinner: chooseByteWinner(
      fullSnapshots.coldBytes,
      structuralDiff.cost.coldBytes,
      holonataCost.coldBytes,
    ),
    amortizedByteWinner: chooseByteWinner(
      fullSnapshots.amortizedBytes,
      structuralDiff.cost.amortizedBytes,
      holonataCost.amortizedBytes,
    ),
  };
}

export function benchmarkCompressionCorpus(
  cases: readonly CompressionCorpusCase[],
): CompressionCorpusReceipt {
  if (cases.length === 0) throw new Error('compression corpus requires at least one case');
  const ids = new Set<string>();
  const receipts = cases.map((specimen) => {
    if (ids.has(specimen.id)) throw new Error(`duplicate compression corpus case id: ${specimen.id}`);
    ids.add(specimen.id);
    return benchmarkCompressionCorpusCase(specimen);
  });

  const totals = receipts.reduce(
    (sum, receipt) => ({
      fullSnapshotsBytes: sum.fullSnapshotsBytes + receipt.fullSnapshots.coldBytes,
      structuralDiffColdBytes: sum.structuralDiffColdBytes + receipt.structuralDiff.cost.coldBytes,
      structuralDiffAmortizedBytes:
        sum.structuralDiffAmortizedBytes + receipt.structuralDiff.cost.amortizedBytes,
      holonataColdBytes: sum.holonataColdBytes + receipt.holonata.cost.coldBytes,
      holonataAmortizedBytes: sum.holonataAmortizedBytes + receipt.holonata.cost.amortizedBytes,
    }),
    {
      fullSnapshotsBytes: 0,
      structuralDiffColdBytes: 0,
      structuralDiffAmortizedBytes: 0,
      holonataColdBytes: 0,
      holonataAmortizedBytes: 0,
    },
  );

  return {
    caseCount: receipts.length,
    cases: receipts,
    totals,
    coldByteWinner: chooseByteWinner(
      totals.fullSnapshotsBytes,
      totals.structuralDiffColdBytes,
      totals.holonataColdBytes,
    ),
    amortizedByteWinner: chooseByteWinner(
      totals.fullSnapshotsBytes,
      totals.structuralDiffAmortizedBytes,
      totals.holonataAmortizedBytes,
    ),
    allHolonataFidelitySatisfied: receipts.every(
      (receipt) => receipt.holonata.exactReconstruction && receipt.holonata.fidelity.satisfied,
    ),
    authorityGranted: false,
    truthClaimed: false,
  };
}
