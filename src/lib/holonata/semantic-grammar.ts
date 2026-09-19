import { evaluateFidelity, type FidelityContract, type FidelityEvaluation } from './fidelity-contract';
import type { JsonPrimitive, JsonValue } from './types';

export const HOLONATA_SEMANTIC_GRAMMAR = 'HolonataSemanticGrammar/v0.4' as const;

export interface SemanticGrammarSnapshot {
  id: string;
  value: JsonValue;
}

export type SemanticGrammarNode =
  | { t: 'p'; v: JsonPrimitive }
  | { t: 'r'; v: string }
  | { t: 'a'; v: SemanticGrammarNode[] }
  | { t: 'o'; v: Array<[string, SemanticGrammarNode]> };

export interface SemanticGrammarRule {
  id: string;
  value: SemanticGrammarNode;
  sourceBytes: number;
  occurrenceCount: number;
}

export interface SemanticGrammarRoot {
  id: string;
  value: SemanticGrammarNode;
}

export interface SemanticGrammarDocument {
  grammar: typeof HOLONATA_SEMANTIC_GRAMMAR;
  rules: readonly SemanticGrammarRule[];
  roots: readonly SemanticGrammarRoot[];
}

export interface SemanticGrammarCompileOptions {
  minOccurrences?: number;
  minSourceBytes?: number;
  maxRules?: number;
}

export interface SemanticGrammarReconstructionLimits {
  maxDepth: number;
  maxNodes: number;
  maxRuleExpansions: number;
  maxOutputBytes: number;
}

export interface SemanticGrammarRootReceipt {
  id: string;
  nodesExpanded: number;
  ruleExpansions: number;
  outputBytes: number;
}

export interface SemanticGrammarReconstructionReceipt {
  roots: readonly SemanticGrammarRootReceipt[];
  totalOutputBytes: number;
}

export interface SemanticGrammarBenchmarkReceipt {
  document: SemanticGrammarDocument;
  sourceBytes: number;
  grammarBytes: number;
  ruleBytes: number;
  rootBytes: number;
  ruleCount: number;
  exactReconstruction: boolean;
  compressionRatio: number;
  fidelity: FidelityEvaluation;
  admissibleCompressionClaim: boolean;
  authorityGranted: false;
  truthClaimed: false;
}

interface Candidate {
  canonical: string;
  value: JsonValue;
  count: number;
  bytes: number;
  potential: number;
}

interface DecodeState {
  nodes: number;
  ruleExpansions: number;
  estimatedOutputBytes: number;
}

const encodedBytes = (value: unknown): number =>
  new TextEncoder().encode(JSON.stringify(value)).length;

const canonicalize = (value: JsonValue): JsonValue => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, canonicalize(child)]),
    ) as Record<string, JsonValue>;
  }
  return value;
};

const stableJson = (value: JsonValue): string => JSON.stringify(canonicalize(value));

const validateSnapshots = (snapshots: readonly SemanticGrammarSnapshot[]): void => {
  if (snapshots.length === 0) throw new Error('semantic grammar requires at least one snapshot');
  const ids = new Set<string>();
  for (const snapshot of snapshots) {
    if (!snapshot.id) throw new Error('semantic grammar snapshot id is required');
    if (ids.has(snapshot.id)) throw new Error('duplicate semantic grammar snapshot id: ' + snapshot.id);
    ids.add(snapshot.id);
  }
};

const candidateEligible = (value: JsonValue, minSourceBytes: number): boolean => {
  if (typeof value === 'string') return encodedBytes(value) >= minSourceBytes;
  if (Array.isArray(value)) return encodedBytes(canonicalize(value)) >= minSourceBytes;
  return value !== null && typeof value === 'object' && encodedBytes(canonicalize(value)) >= minSourceBytes;
};

const collectCandidates = (
  value: JsonValue,
  minSourceBytes: number,
  candidates: Map<string, Candidate>,
): void => {
  if (candidateEligible(value, minSourceBytes)) {
    const canonical = stableJson(value);
    const existing = candidates.get(canonical);
    if (existing) {
      existing.count += 1;
      existing.potential = existing.bytes * Math.max(0, existing.count - 1);
    } else {
      const bytes = encodedBytes(canonicalize(value));
      candidates.set(canonical, {
        canonical,
        value: canonicalize(value),
        count: 1,
        bytes,
        potential: 0,
      });
    }
  }

  if (Array.isArray(value)) {
    for (const child of value) collectCandidates(child, minSourceBytes, candidates);
    return;
  }

  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) collectCandidates(child, minSourceBytes, candidates);
  }
};

const encodeNode = (
  value: JsonValue,
  availableRefs: ReadonlyMap<string, string>,
): SemanticGrammarNode => {
  const ref = availableRefs.get(stableJson(value));
  if (ref) return { t: 'r', v: ref };

  if (value === null || typeof value !== 'object') {
    return { t: 'p', v: value as JsonPrimitive };
  }

  if (Array.isArray(value)) {
    return { t: 'a', v: value.map((child) => encodeNode(child, availableRefs)) };
  }

  return {
    t: 'o',
    v: Object.keys(value)
      .sort()
      .map((key) => [key, encodeNode(value[key]!, availableRefs)]),
  };
};

export function compileSemanticGrammar(
  snapshots: readonly SemanticGrammarSnapshot[],
  options: SemanticGrammarCompileOptions = {},
): SemanticGrammarDocument {
  validateSnapshots(snapshots);

  const minOccurrences = options.minOccurrences ?? 2;
  const minSourceBytes = options.minSourceBytes ?? 24;
  const maxRules = options.maxRules ?? 128;

  if (!Number.isInteger(minOccurrences) || minOccurrences < 2) {
    throw new Error('semantic grammar minOccurrences must be an integer >= 2');
  }
  if (!Number.isInteger(minSourceBytes) || minSourceBytes < 1) {
    throw new Error('semantic grammar minSourceBytes must be a positive integer');
  }
  if (!Number.isInteger(maxRules) || maxRules < 0) {
    throw new Error('semantic grammar maxRules must be a non-negative integer');
  }

  const candidates = new Map<string, Candidate>();
  for (const snapshot of snapshots) {
    collectCandidates(snapshot.value, minSourceBytes, candidates);
  }

  const selected = [...candidates.values()]
    .filter((candidate) => candidate.count >= minOccurrences)
    .sort(
      (a, b) =>
        b.potential - a.potential ||
        b.bytes - a.bytes ||
        a.canonical.localeCompare(b.canonical),
    )
    .slice(0, maxRules)
    .sort((a, b) => a.bytes - b.bytes || a.canonical.localeCompare(b.canonical));

  const refs = new Map<string, string>();
  const rules: SemanticGrammarRule[] = [];

  for (const candidate of selected) {
    const id = 'g' + rules.length.toString(36);
    const value = encodeNode(candidate.value, refs);
    rules.push({
      id,
      value,
      sourceBytes: candidate.bytes,
      occurrenceCount: candidate.count,
    });
    refs.set(candidate.canonical, id);
  }

  return {
    grammar: HOLONATA_SEMANTIC_GRAMMAR,
    rules,
    roots: snapshots.map((snapshot) => ({
      id: snapshot.id,
      value: encodeNode(snapshot.value, refs),
    })),
  };
}

const addEstimatedBytes = (
  state: DecodeState,
  amount: number,
  limits: SemanticGrammarReconstructionLimits,
): void => {
  state.estimatedOutputBytes += amount;
  if (state.estimatedOutputBytes > limits.maxOutputBytes) {
    throw new Error('semantic grammar output byte budget exceeded');
  }
};

const decodeNode = (
  node: SemanticGrammarNode,
  rules: ReadonlyMap<string, SemanticGrammarRule>,
  limits: SemanticGrammarReconstructionLimits,
  state: DecodeState,
  stack: ReadonlySet<string>,
  depth: number,
): JsonValue => {
  if (depth > limits.maxDepth) throw new Error('semantic grammar depth limit exceeded');

  state.nodes += 1;
  if (state.nodes > limits.maxNodes) throw new Error('semantic grammar node limit exceeded');

  if (node.t === 'p') {
    addEstimatedBytes(state, encodedBytes(node.v), limits);
    return node.v;
  }

  if (node.t === 'r') {
    state.ruleExpansions += 1;
    if (state.ruleExpansions > limits.maxRuleExpansions) {
      throw new Error('semantic grammar rule expansion limit exceeded');
    }
    if (stack.has(node.v)) throw new Error('semantic grammar reconstruction cycle: ' + node.v);
    const rule = rules.get(node.v);
    if (!rule) throw new Error('missing semantic grammar rule: ' + node.v);
    const nextStack = new Set(stack);
    nextStack.add(node.v);
    return decodeNode(rule.value, rules, limits, state, nextStack, depth + 1);
  }

  if (node.t === 'a') {
    const result = node.v.map((child) =>
      decodeNode(child, rules, limits, state, stack, depth + 1),
    );
    addEstimatedBytes(state, 2 + Math.max(0, result.length - 1), limits);
    return result;
  }

  const result: Record<string, JsonValue> = {};
  const keys = new Set<string>();
  for (const [key, child] of node.v) {
    if (keys.has(key)) throw new Error('duplicate semantic grammar object key: ' + key);
    keys.add(key);
    addEstimatedBytes(state, encodedBytes(key) + 1, limits);
    result[key] = decodeNode(child, rules, limits, state, stack, depth + 1);
  }
  addEstimatedBytes(state, 2 + Math.max(0, node.v.length - 1), limits);
  return result;
};

const ruleMap = (
  document: SemanticGrammarDocument,
): Map<string, SemanticGrammarRule> => {
  if (document.grammar !== HOLONATA_SEMANTIC_GRAMMAR) {
    throw new Error('unsupported semantic grammar version');
  }

  const rules = new Map<string, SemanticGrammarRule>();
  for (const rule of document.rules) {
    if (!rule.id) throw new Error('semantic grammar rule id is required');
    if (rules.has(rule.id)) throw new Error('duplicate semantic grammar rule id: ' + rule.id);
    rules.set(rule.id, rule);
  }
  return rules;
};

export function reconstructSemanticGrammar(
  document: SemanticGrammarDocument,
  limits: SemanticGrammarReconstructionLimits,
): {
  snapshots: SemanticGrammarSnapshot[];
  receipt: SemanticGrammarReconstructionReceipt;
} {
  if (
    !Number.isInteger(limits.maxDepth) ||
    !Number.isInteger(limits.maxNodes) ||
    !Number.isInteger(limits.maxRuleExpansions) ||
    !Number.isInteger(limits.maxOutputBytes) ||
    limits.maxDepth < 1 ||
    limits.maxNodes < 1 ||
    limits.maxRuleExpansions < 0 ||
    limits.maxOutputBytes < 1
  ) {
    throw new Error('semantic grammar reconstruction limits must be positive bounded integers');
  }

  const rules = ruleMap(document);
  const rootIds = new Set<string>();
  const snapshots: SemanticGrammarSnapshot[] = [];
  const receipts: SemanticGrammarRootReceipt[] = [];

  for (const root of document.roots) {
    if (!root.id) throw new Error('semantic grammar root id is required');
    if (rootIds.has(root.id)) throw new Error('duplicate semantic grammar root id: ' + root.id);
    rootIds.add(root.id);

    const state: DecodeState = {
      nodes: 0,
      ruleExpansions: 0,
      estimatedOutputBytes: 0,
    };

    const value = decodeNode(root.value, rules, limits, state, new Set(), 1);
    const outputBytes = encodedBytes(value);
    if (outputBytes > limits.maxOutputBytes) {
      throw new Error('semantic grammar output byte limit exceeded');
    }

    snapshots.push({ id: root.id, value });
    receipts.push({
      id: root.id,
      nodesExpanded: state.nodes,
      ruleExpansions: state.ruleExpansions,
      outputBytes,
    });
  }

  return {
    snapshots,
    receipt: {
      roots: receipts,
      totalOutputBytes: receipts.reduce((sum, receipt) => sum + receipt.outputBytes, 0),
    },
  };
}

export function benchmarkSemanticGrammar(
  snapshots: readonly SemanticGrammarSnapshot[],
  fidelityContract: FidelityContract,
  options: SemanticGrammarCompileOptions & {
    reconstructionLimits?: SemanticGrammarReconstructionLimits;
  } = {},
): SemanticGrammarBenchmarkReceipt {
  validateSnapshots(snapshots);

  const document = compileSemanticGrammar(snapshots, options);
  const source = snapshots.map((snapshot) => ({
    id: snapshot.id,
    value: canonicalize(snapshot.value),
  }));

  const limits = options.reconstructionLimits ?? {
    maxDepth: 128,
    maxNodes: 100_000,
    maxRuleExpansions: 50_000,
    maxOutputBytes: Math.max(1_024, encodedBytes(source) * 4),
  };

  const reconstructed = reconstructSemanticGrammar(document, limits);
  const reconstructedById = new Map(
    reconstructed.snapshots.map((snapshot) => [snapshot.id, snapshot.value]),
  );

  const exactReconstruction = snapshots.every((snapshot) => {
    const value = reconstructedById.get(snapshot.id);
    return value !== undefined && stableJson(value) === stableJson(snapshot.value);
  });

  const sourceBytes = encodedBytes(source);
  const grammarBytes = encodedBytes(document);
  const ruleBytes = encodedBytes(document.rules);
  const rootBytes = encodedBytes(document.roots);
  const compressionRatio =
    grammarBytes === 0 ? Number.POSITIVE_INFINITY : sourceBytes / grammarBytes;

  const fidelity = evaluateFidelity(
    fidelityContract,
    exactReconstruction ? [...fidelityContract.requiredInvariants] : [],
    exactReconstruction ? [] : [...fidelityContract.requiredInvariants],
  );

  return {
    document,
    sourceBytes,
    grammarBytes,
    ruleBytes,
    rootBytes,
    ruleCount: document.rules.length,
    exactReconstruction,
    compressionRatio,
    fidelity,
    admissibleCompressionClaim:
      exactReconstruction && fidelity.satisfied && grammarBytes < sourceBytes,
    authorityGranted: false,
    truthClaimed: false,
  };
}
