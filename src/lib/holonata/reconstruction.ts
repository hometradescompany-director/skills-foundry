export interface ReconstructionLimits { maxDepth: number; maxRecords: number; maxBytes: number; }
export interface SemanticDelta { id: string; baseId?: string; values: Readonly<Record<string, unknown>>; declaredLoss: readonly string[]; }
export interface ReconstructionReceipt { deltaId: string; depth: number; recordsRead: number; outputBytes: number; declaredLoss: readonly string[]; }

export function reconstruct(id: string, deltas: readonly SemanticDelta[], limits: ReconstructionLimits): { value: Record<string, unknown>; receipt: ReconstructionReceipt } {
  const byId = new Map(deltas.map((delta) => [delta.id, delta]));
  const chain: SemanticDelta[] = [];
  const visited = new Set<string>();
  let current = byId.get(id);
  while (current) {
    if (visited.has(current.id)) throw new Error('reconstruction cycle');
    visited.add(current.id);
    chain.push(current);
    if (chain.length > limits.maxDepth || chain.length > limits.maxRecords) throw new Error('reconstruction limit exceeded');
    current = current.baseId ? byId.get(current.baseId) : undefined;
    if (chain.at(-1)?.baseId && !current) throw new Error('missing reconstruction base');
  }
  const value = Object.assign({}, ...chain.reverse().map((delta) => delta.values));
  const outputBytes = new TextEncoder().encode(JSON.stringify(value)).length;
  if (outputBytes > limits.maxBytes) throw new Error('reconstruction byte limit exceeded');
  const declaredLoss = [...new Set(chain.flatMap((delta) => [...delta.declaredLoss]))].sort();
  return { value, receipt: { deltaId: id, depth: chain.length, recordsRead: chain.length, outputBytes, declaredLoss } };
}
