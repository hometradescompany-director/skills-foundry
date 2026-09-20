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

export interface LineagePathWitness {
  contract: typeof HOLNAANATA_LINEAGE_CLOSURE_CONTRACT;
  sourceRef: string;
  targetRef: string;
  found: boolean;
  identityPath: readonly string[];
  transformationEventRefs: readonly string[];
  eventTimes: readonly (string | null)[];
  chronologyComplete: boolean;
  temporallyMonotonic: boolean;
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
  at: string | null;
}

const eventAt = (doc: HIRDocument, eventRef: string): string | null => {
  const anchors = doc.time
    .filter((anchor) => anchor.event === eventRef && anchor.at)
    .map((anchor) => anchor.at!)
    .sort();
  if (anchors.length !== 1) return null;
  return new Date(Date.parse(anchors[0]!)).toISOString();
};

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
        edges.push({
          eventRef: event.id,
          from: source,
          to: target,
          at: eventAt(doc, event.id),
        });
      }
    } else {
      const source = shape.inputs[0]!;
      for (const target of shape.outputs) {
        edges.push({
          eventRef: event.id,
          from: source,
          to: target,
          at: eventAt(doc, event.id),
        });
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

  const queue: Array<{
    ref: string;
    path: readonly string[];
    at: string | null;
  }> = [
    { ref: sourceRef, path: [sourceRef], at: null },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const edge of outgoing.get(current.ref) ?? []) {
      if (
        current.at !== null &&
        edge.at !== null &&
        edge.at < current.at
      ) {
        continue;
      }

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
          at: edge.at ?? current.at,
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


/**
 * Return the shortest temporally-valid transformation lineage path from one
 * identity to another. Equal timestamps are allowed; backwards event-time hops
 * are not.
 */
export function lineagePathWitness(
  doc: HIRDocument,
  sourceRef: string,
  targetRef: string,
  eventRefs?: readonly string[],
): LineagePathWitness {
  if (!doc.identities.some((identity) => identity.id === sourceRef)) {
    throw new Error(`unknown lineage source identity: ${sourceRef}`);
  }
  if (!doc.identities.some((identity) => identity.id === targetRef)) {
    throw new Error(`unknown lineage target identity: ${targetRef}`);
  }

  if (sourceRef === targetRef) {
    return {
      contract: HOLNAANATA_LINEAGE_CLOSURE_CONTRACT,
      sourceRef,
      targetRef,
      found: true,
      identityPath: [sourceRef],
      transformationEventRefs: [],
      eventTimes: [],
      chronologyComplete: true,
      temporallyMonotonic: true,
      authorityGranted: false,
      occurrenceClaimed: false,
    };
  }

  const edges = transformationEdges(doc, eventRefs);
  const outgoing = new Map<string, Edge[]>();
  for (const edge of edges) {
    outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge]);
  }
  for (const list of outgoing.values()) {
    list.sort((left, right) => {
      if (left.at === null && right.at === null) {
        return left.eventRef.localeCompare(right.eventRef);
      }
      if (left.at === null) return 1;
      if (right.at === null) return -1;
      return left.at.localeCompare(right.at) ||
        left.eventRef.localeCompare(right.eventRef);
    });
  }

  const queue: Array<{
    ref: string;
    identityPath: readonly string[];
    eventRefs: readonly string[];
    eventTimes: readonly (string | null)[];
    at: string | null;
  }> = [{
    ref: sourceRef,
    identityPath: [sourceRef],
    eventRefs: [],
    eventTimes: [],
    at: null,
  }];

  const bestDepth = new Map<string, number>([[sourceRef, 0]]);

  while (queue.length > 0) {
    const current = queue.shift()!;

    for (const edge of outgoing.get(current.ref) ?? []) {
      if (
        current.at !== null &&
        edge.at !== null &&
        edge.at < current.at
      ) {
        continue;
      }
      if (current.identityPath.includes(edge.to)) continue;

      const identityPath = [...current.identityPath, edge.to];
      const nextEventRefs = [...current.eventRefs, edge.eventRef];
      const nextEventTimes = [...current.eventTimes, edge.at];

      if (edge.to === targetRef) {
        const knownTimes = nextEventTimes.filter(
          (at): at is string => at !== null,
        );
        const temporallyMonotonic = knownTimes.every(
          (at, index) => index === 0 || at >= knownTimes[index - 1]!,
        );

        return {
          contract: HOLNAANATA_LINEAGE_CLOSURE_CONTRACT,
          sourceRef,
          targetRef,
          found: true,
          identityPath,
          transformationEventRefs: nextEventRefs,
          eventTimes: nextEventTimes,
          chronologyComplete: nextEventTimes.every((at) => at !== null),
          temporallyMonotonic,
          authorityGranted: false,
          occurrenceClaimed: false,
        };
      }

      const depth = identityPath.length - 1;
      const knownDepth = bestDepth.get(edge.to);
      if (knownDepth !== undefined && knownDepth <= depth) continue;
      bestDepth.set(edge.to, depth);

      queue.push({
        ref: edge.to,
        identityPath,
        eventRefs: nextEventRefs,
        eventTimes: nextEventTimes,
        at: edge.at ?? current.at,
      });
    }
  }

  return {
    contract: HOLNAANATA_LINEAGE_CLOSURE_CONTRACT,
    sourceRef,
    targetRef,
    found: false,
    identityPath: [],
    transformationEventRefs: [],
    eventTimes: [],
    chronologyComplete: false,
    temporallyMonotonic: false,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
