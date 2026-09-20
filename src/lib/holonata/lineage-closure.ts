import {
  transformationShape,
  type HolonTransformationShape,
} from './transformation-laws';
import type { HIRDocument } from './types';

export const HOLNAANATA_LINEAGE_CLOSURE_CONTRACT =
  'HolnaanataLineageClosure/v0.1' as const;

export interface LineageClosureReceipt {
  contract: typeof HOLNAANATA_LINEAGE_CLOSURE_CONTRACT;
  sourceRef: string;
  descendantRefs: readonly string[];
  terminalDescendantRefs: readonly string[];
  ancestorRefs: readonly string[];
  transformationEventRefs: readonly string[];
  cycleDetected: boolean;
  depthByIdentity: Readonly<Record<string, number>>;
  maxDepth: number;
  authorityGranted: false;
  occurrenceClaimed: false;
}

export interface RecombinationReceipt {
  contract: typeof HOLNAANATA_LINEAGE_CLOSURE_CONTRACT;
  targetRef: string;
  contributingSourceRefs: readonly string[];
  directInputRefs: readonly string[];
  recombined: boolean;
  sourceCoverageComplete: boolean;
  missingSourceRefs: readonly string[];
  transformationEventRef: string | null;
  authorityGranted: false;
  occurrenceClaimed: false;
}

interface Edge {
  eventRef: string;
  from: string;
  to: string;
}

const uniqueSorted = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

const transformationEdges = (
  doc: HIRDocument,
  eventRefs?: readonly string[],
): Edge[] => {
  const selected = eventRefs
    ? new Set(eventRefs)
    : null;
  const edges: Edge[] = [];

  for (const event of doc.events) {
    if (selected && !selected.has(event.id)) continue;

    let shape: HolonTransformationShape;
    try {
      shape = transformationShape(doc, event.id);
    } catch {
      continue;
    }

    if (shape.kind === 'fusion') {
      const target = shape.outputs[0]!;
      for (const source of shape.inputs) {
        edges.push({ eventRef: event.id, from: source, to: target });
      }
    } else {
      const source = shape.inputs[0]!;
      for (const target of shape.outputs) {
        edges.push({ eventRef: event.id, from: source, to: target });
      }
    }
  }

  return edges;
};

/**
 * Compute transitive holonic lineage over recorded fusion/fission events.
 *
 * This is a derived projection over transformation events. It does not imply
 * ownership, authority, capability inheritance, biological descent, causal
 * sufficiency, or current activity.
 */
export function lineageClosureReceipt(
  doc: HIRDocument,
  sourceRef: string,
  eventRefs?: readonly string[],
): LineageClosureReceipt {
  if (!doc.identities.some((identity) => identity.id === sourceRef)) {
    throw new Error(`unknown lineage source identity: ${sourceRef}`);
  }

  const edges = transformationEdges(doc, eventRefs);
  const outgoing = new Map<string, Edge[]>();
  const incoming = new Map<string, Edge[]>();

  for (const edge of edges) {
    outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge]);
    incoming.set(edge.to, [...(incoming.get(edge.to) ?? []), edge]);
  }

  const descendants = new Set<string>();
  const ancestors = new Set<string>();
  const events = new Set<string>();
  const depthByIdentity: Record<string, number> = { [sourceRef]: 0 };
  let cycleDetected = false;

  const queue: Array<{ ref: string; path: readonly string[] }> = [
    { ref: sourceRef, path: [sourceRef] },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const edge of outgoing.get(current.ref) ?? []) {
      events.add(edge.eventRef);
      if (current.path.includes(edge.to)) {
        cycleDetected = true;
        continue;
      }

      const nextDepth = (depthByIdentity[current.ref] ?? 0) + 1;
      const existingDepth = depthByIdentity[edge.to];
      if (existingDepth === undefined || nextDepth < existingDepth) {
        depthByIdentity[edge.to] = nextDepth;
      }

      const firstVisit = !descendants.has(edge.to);
      descendants.add(edge.to);
      if (firstVisit) {
        queue.push({
          ref: edge.to,
          path: [...current.path, edge.to],
        });
      }
    }
  }

  const reverseQueue: Array<{ ref: string; path: readonly string[] }> = [
    { ref: sourceRef, path: [sourceRef] },
  ];
  const reverseVisited = new Set<string>();

  while (reverseQueue.length > 0) {
    const current = reverseQueue.shift()!;
    if (reverseVisited.has(current.ref)) continue;
    reverseVisited.add(current.ref);

    for (const edge of incoming.get(current.ref) ?? []) {
      events.add(edge.eventRef);
      if (current.path.includes(edge.from)) {
        cycleDetected = true;
        continue;
      }
      ancestors.add(edge.from);
      reverseQueue.push({
        ref: edge.from,
        path: [...current.path, edge.from],
      });
    }
  }

  const descendantRefs = uniqueSorted([...descendants]);
  const terminalDescendantRefs = descendantRefs.filter(
    (ref) => (outgoing.get(ref) ?? []).length === 0,
  );
  const maxDepth = Math.max(0, ...Object.values(depthByIdentity));

  return {
    contract: HOLNAANATA_LINEAGE_CLOSURE_CONTRACT,
    sourceRef,
    descendantRefs,
    terminalDescendantRefs,
    ancestorRefs: uniqueSorted([...ancestors]),
    transformationEventRefs: uniqueSorted([...events]),
    cycleDetected,
    depthByIdentity,
    maxDepth,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}

/**
 * Evaluate whether one target identity is a fusion recombination of a declared
 * set of sources, either directly or through their transitive descendants.
 */
export function recombinationReceipt(
  doc: HIRDocument,
  targetRef: string,
  contributingSourceRefs: readonly string[],
  eventRefs?: readonly string[],
): RecombinationReceipt {
  const contributing = uniqueSorted(contributingSourceRefs);
  const selected = eventRefs ? new Set(eventRefs) : null;

  const fusion = doc.events
    .filter((event) => !selected || selected.has(event.id))
    .map((event) => {
      try {
        return transformationShape(doc, event.id);
      } catch {
        return null;
      }
    })
    .filter(
      (shape): shape is HolonTransformationShape =>
        Boolean(shape) &&
        shape!.kind === 'fusion' &&
        shape!.outputs.includes(targetRef),
    )
    .at(-1);

  if (!fusion) {
    return {
      contract: HOLNAANATA_LINEAGE_CLOSURE_CONTRACT,
      targetRef,
      contributingSourceRefs: contributing,
      directInputRefs: [],
      recombined: false,
      sourceCoverageComplete: false,
      missingSourceRefs: contributing,
      transformationEventRef: null,
      authorityGranted: false,
      occurrenceClaimed: false,
    };
  }

  const directInputRefs = uniqueSorted(fusion.inputs);
  const covered = new Set<string>();

  for (const sourceRef of contributing) {
    if (directInputRefs.includes(sourceRef)) {
      covered.add(sourceRef);
      continue;
    }

    const closure = lineageClosureReceipt(doc, sourceRef, eventRefs);
    if (
      directInputRefs.some(
        (inputRef) =>
          closure.descendantRefs.includes(inputRef) ||
          inputRef === sourceRef,
      )
    ) {
      covered.add(sourceRef);
    }
  }

  const missingSourceRefs = contributing.filter(
    (sourceRef) => !covered.has(sourceRef),
  );

  return {
    contract: HOLNAANATA_LINEAGE_CLOSURE_CONTRACT,
    targetRef,
    contributingSourceRefs: contributing,
    directInputRefs,
    recombined: directInputRefs.length >= 2,
    sourceCoverageComplete: missingSourceRefs.length === 0,
    missingSourceRefs,
    transformationEventRef: fusion.eventRef,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
