export interface ReconstructionLimits { maxDepth: number; maxRecords: number; maxBytes: number; }

export interface SemanticDelta {
  id: string;
  baseId?: string;
  values: Readonly<Record<string, unknown>>;
  unset?: readonly string[];
  declaredLoss: readonly string[];
}

export interface ReconstructionReceipt {
  deltaId: string;
  depth: number;
  recordsRead: number;
  outputBytes: number;
  declaredLoss: readonly string[];
}

const validateDelta = (delta: SemanticDelta): void => {
  const assigned = new Set(Object.keys(delta.values));
  const unset = new Set(delta.unset ?? []);

  if (unset.size !== (delta.unset ?? []).length) {
    throw new Error(`duplicate unset key in semantic delta: ${delta.id}`);
  }

  for (const key of unset) {
    if (assigned.has(key)) {
      throw new Error(`semantic delta cannot assign and unset the same key: ${delta.id}:${key}`);
    }
  }
};

export function reconstruct(
  id: string,
  deltas: readonly SemanticDelta[],
  limits: ReconstructionLimits,
): { value: Record<string, unknown>; receipt: ReconstructionReceipt } {
  const byId = new Map(deltas.map((delta) => [delta.id, delta]));
  const chain: SemanticDelta[] = [];
  const visited = new Set<string>();
  let current = byId.get(id);

  while (current) {
    validateDelta(current);

    if (visited.has(current.id)) throw new Error('reconstruction cycle');
    visited.add(current.id);
    chain.push(current);

    if (chain.length > limits.maxDepth || chain.length > limits.maxRecords) {
      throw new Error('reconstruction limit exceeded');
    }

    current = current.baseId ? byId.get(current.baseId) : undefined;
    if (chain.at(-1)?.baseId && !current) throw new Error('missing reconstruction base');
  }

  const ordered = [...chain].reverse();
  const value: Record<string, unknown> = {};

  for (const delta of ordered) {
    Object.assign(value, delta.values);
    for (const key of delta.unset ?? []) delete value[key];
  }

  const outputBytes = new TextEncoder().encode(JSON.stringify(value)).length;
  if (outputBytes > limits.maxBytes) throw new Error('reconstruction byte limit exceeded');

  const declaredLoss = [...new Set(ordered.flatMap((delta) => [...delta.declaredLoss]))].sort();

  return {
    value,
    receipt: {
      deltaId: id,
      depth: ordered.length,
      recordsRead: ordered.length,
      outputBytes,
      declaredLoss,
    },
  };
}
