import {
  transformationShape,
  type HolonTransformationShape,
} from './transformation-laws';
import type { HIRDocument } from './types';

export const HOLNAANATA_TRANSFORMATION_CHAIN_CONTRACT =
  'HolnaanataTransformationChain/v0.1' as const;

export interface TransformationChainStep {
  eventRef: string;
  kind: HolonTransformationShape['kind'];
  inputs: readonly string[];
  outputs: readonly string[];
  applied: boolean;
  missingInputs: readonly string[];
  conflictingOutputs: readonly string[];
  boundaryBefore: readonly string[];
  boundaryAfter: readonly string[];
  declaredLoss: readonly string[];
}

export interface TransformationChainReceipt {
  contract: typeof HOLNAANATA_TRANSFORMATION_CHAIN_CONTRACT;
  initialBoundaryRefs: readonly string[];
  finalBoundaryRefs: readonly string[];
  eventRefs: readonly string[];
  steps: readonly TransformationChainStep[];
  applicable: boolean;
  firstFailureEventRef: string | null;
  cumulativeDeclaredLoss: readonly string[];
  identitiesIntroduced: readonly string[];
  identitiesRemovedFromActiveBoundary: readonly string[];
  netBoundaryDelta: number;
  branchCountPeak: number;
  compositeCountPeak: number;
  exactBoundaryRestoration: boolean;
  historyEquivalent: false;
  authorityGranted: false;
  occurrenceClaimed: false;
}

export interface TransformationCommutationReceipt {
  contract: typeof HOLNAANATA_TRANSFORMATION_CHAIN_CONTRACT;
  leftThenRightApplicable: boolean;
  rightThenLeftApplicable: boolean;
  sameFinalBoundary: boolean;
  commute: boolean;
  leftThenRightBoundary: readonly string[];
  rightThenLeftBoundary: readonly string[];
  authorityGranted: false;
  occurrenceClaimed: false;
}

const uniqueSorted = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

const applyShape = (
  active: Set<string>,
  shape: HolonTransformationShape,
): {
  applied: boolean;
  missingInputs: string[];
  conflictingOutputs: string[];
  next: Set<string>;
} => {
  const missingInputs = shape.inputs.filter((id) => !active.has(id)).sort();
  const conflictingOutputs = shape.outputs
    .filter((id) => active.has(id) && !shape.inputs.includes(id))
    .sort();

  if (missingInputs.length > 0 || conflictingOutputs.length > 0) {
    return {
      applied: false,
      missingInputs,
      conflictingOutputs,
      next: new Set(active),
    };
  }

  const next = new Set(active);
  for (const input of shape.inputs) next.delete(input);
  for (const output of shape.outputs) next.add(output);

  return {
    applied: true,
    missingInputs: [],
    conflictingOutputs: [],
    next,
  };
};

const countCompositeOutputs = (
  doc: HIRDocument,
  refs: readonly string[],
): number => {
  const identityById = new Map(doc.identities.map((item) => [item.id, item]));
  return refs.filter((ref) => identityById.get(ref)?.kind === 'composite').length;
};

/**
 * Project a sequence of recorded fusion/fission events over an explicit active
 * holon boundary.
 *
 * This does not mutate HIR. It asks whether the recorded transformations can be
 * composed in the supplied order and what active identity boundary they imply.
 * Canonical identities remain present in history even when removed from the
 * active boundary projection.
 */
export function transformationChainReceipt(
  doc: HIRDocument,
  initialBoundaryRefs: readonly string[],
  eventRefs: readonly string[],
): TransformationChainReceipt {
  const initial = uniqueSorted(initialBoundaryRefs);
  const active = new Set(initial);
  const steps: TransformationChainStep[] = [];
  const cumulativeLoss = new Set<string>();
  const introduced = new Set<string>();
  const removed = new Set<string>();
  let firstFailureEventRef: string | null = null;
  let branchCountPeak = active.size;
  let compositeCountPeak = countCompositeOutputs(doc, [...active]);

  for (const eventRef of eventRefs) {
    const shape = transformationShape(doc, eventRef);
    const boundaryBefore = uniqueSorted([...active]);
    const applied = applyShape(active, shape);

    for (const loss of shape.declaredLoss) cumulativeLoss.add(loss);

    if (!applied.applied) {
      if (firstFailureEventRef === null) firstFailureEventRef = eventRef;
      steps.push({
        eventRef,
        kind: shape.kind,
        inputs: [...shape.inputs],
        outputs: [...shape.outputs],
        applied: false,
        missingInputs: applied.missingInputs,
        conflictingOutputs: applied.conflictingOutputs,
        boundaryBefore,
        boundaryAfter: boundaryBefore,
        declaredLoss: [...shape.declaredLoss],
      });
      continue;
    }

    for (const input of shape.inputs) {
      if (!applied.next.has(input)) removed.add(input);
    }
    for (const output of shape.outputs) {
      if (!boundaryBefore.includes(output)) introduced.add(output);
    }

    active.clear();
    for (const id of applied.next) active.add(id);

    const boundaryAfter = uniqueSorted([...active]);
    branchCountPeak = Math.max(branchCountPeak, boundaryAfter.length);
    compositeCountPeak = Math.max(
      compositeCountPeak,
      countCompositeOutputs(doc, boundaryAfter),
    );

    steps.push({
      eventRef,
      kind: shape.kind,
      inputs: [...shape.inputs],
      outputs: [...shape.outputs],
      applied: true,
      missingInputs: [],
      conflictingOutputs: [],
      boundaryBefore,
      boundaryAfter,
      declaredLoss: [...shape.declaredLoss],
    });
  }

  const finalBoundaryRefs = uniqueSorted([...active]);
  const exactBoundaryRestoration =
    initial.length === finalBoundaryRefs.length &&
    initial.every((id, index) => id === finalBoundaryRefs[index]);

  return {
    contract: HOLNAANATA_TRANSFORMATION_CHAIN_CONTRACT,
    initialBoundaryRefs: initial,
    finalBoundaryRefs,
    eventRefs: [...eventRefs],
    steps,
    applicable: firstFailureEventRef === null,
    firstFailureEventRef,
    cumulativeDeclaredLoss: uniqueSorted([...cumulativeLoss]),
    identitiesIntroduced: uniqueSorted([...introduced]),
    identitiesRemovedFromActiveBoundary: uniqueSorted([...removed]),
    netBoundaryDelta: finalBoundaryRefs.length - initial.length,
    branchCountPeak,
    compositeCountPeak,
    exactBoundaryRestoration,
    historyEquivalent: false,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}

/**
 * Compare whether two recorded transformations commute over one explicit
 * boundary. This is a topology projection only. It never asserts causal
 * independence, interchangeability, or execution safety.
 */
export function transformationCommutationReceipt(
  doc: HIRDocument,
  initialBoundaryRefs: readonly string[],
  leftEventRef: string,
  rightEventRef: string,
): TransformationCommutationReceipt {
  const leftRight = transformationChainReceipt(
    doc,
    initialBoundaryRefs,
    [leftEventRef, rightEventRef],
  );
  const rightLeft = transformationChainReceipt(
    doc,
    initialBoundaryRefs,
    [rightEventRef, leftEventRef],
  );

  const sameFinalBoundary =
    leftRight.finalBoundaryRefs.length === rightLeft.finalBoundaryRefs.length &&
    leftRight.finalBoundaryRefs.every(
      (id, index) => id === rightLeft.finalBoundaryRefs[index],
    );

  return {
    contract: HOLNAANATA_TRANSFORMATION_CHAIN_CONTRACT,
    leftThenRightApplicable: leftRight.applicable,
    rightThenLeftApplicable: rightLeft.applicable,
    sameFinalBoundary,
    commute:
      leftRight.applicable &&
      rightLeft.applicable &&
      sameFinalBoundary,
    leftThenRightBoundary: leftRight.finalBoundaryRefs,
    rightThenLeftBoundary: rightLeft.finalBoundaryRefs,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}


export interface ChronologicalTransformationChainReceipt
  extends TransformationChainReceipt {
  chronological: true;
  orderedEventRefs: readonly string[];
  ambiguousTimestampGroups: readonly (readonly string[])[];
  chronologyComplete: boolean;
}

const eventTime = (doc: HIRDocument, eventRef: string): string | null => {
  const anchors = doc.time
    .filter((anchor) => anchor.event === eventRef && anchor.at)
    .map((anchor) => anchor.at!)
    .sort();

  if (anchors.length !== 1) return null;
  return new Date(Date.parse(anchors[0]!)).toISOString();
};

/**
 * Replay a transformation field in canonical event-time order.
 *
 * Missing or multiply-defined event timestamps make chronology incomplete.
 * Equal timestamps remain visible as ambiguity groups rather than being silently
 * ordered by insertion order.
 */
export function chronologicalTransformationChainReceipt(
  doc: HIRDocument,
  initialBoundaryRefs: readonly string[],
  eventRefs: readonly string[],
): ChronologicalTransformationChainReceipt {
  const timed = eventRefs.map((eventRef) => ({
    eventRef,
    at: eventTime(doc, eventRef),
  }));

  const chronologyComplete = timed.every((item) => item.at !== null);
  const ordered = [...timed].sort((left, right) => {
    if (left.at === null && right.at === null) {
      return left.eventRef.localeCompare(right.eventRef);
    }
    if (left.at === null) return 1;
    if (right.at === null) return -1;
    return left.at.localeCompare(right.at) || left.eventRef.localeCompare(right.eventRef);
  });

  const byTimestamp = new Map<string, string[]>();
  for (const item of timed) {
    if (item.at === null) continue;
    const refs = byTimestamp.get(item.at) ?? [];
    refs.push(item.eventRef);
    byTimestamp.set(item.at, refs);
  }
  const ambiguousTimestampGroups = [...byTimestamp.values()]
    .filter((refs) => refs.length > 1)
    .map((refs) => [...refs].sort())
    .sort((left, right) => left[0]!.localeCompare(right[0]!));

  const receipt = transformationChainReceipt(
    doc,
    initialBoundaryRefs,
    ordered.map((item) => item.eventRef),
  );

  return {
    ...receipt,
    chronological: true,
    orderedEventRefs: ordered.map((item) => item.eventRef),
    ambiguousTimestampGroups,
    chronologyComplete,
  };
}
