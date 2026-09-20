import {
  reconstructActiveBoundary,
  transformationFieldQuery,
  type ActiveBoundaryReconstructionReceipt,
  type TransformationFieldQuery,
  type TransformationFieldQueryReceipt,
} from './transformation-field-query';
import type { HIRDocument, SemanticStanding } from './types';
import type { TransformationKind } from './transformation-laws';

export const HOLNAANATA_FIELD_RECONSTRUCTION_CONTRACT =
  'HolnaanataFieldReconstruction/v0.1' as const;

export interface ComposedTransformationQueryReceipt {
  contract: typeof HOLNAANATA_FIELD_RECONSTRUCTION_CONTRACT;
  queries: readonly TransformationFieldQuery[];
  composed: TransformationFieldQuery;
  authorityGranted: false;
  occurrenceClaimed: false;
}

export interface TransformationFieldSnapshotReceipt {
  contract: typeof HOLNAANATA_FIELD_RECONSTRUCTION_CONTRACT;
  cut:
    | { mode: 'time'; at: string }
    | { mode: 'event-before'; eventRef: string; at: string }
    | { mode: 'event-after'; eventRef: string; at: string };
  initialBoundaryRefs: readonly string[];
  includedEventRefs: readonly string[];
  excludedFutureEventRefs: readonly string[];
  queryReceipt: TransformationFieldQueryReceipt;
  reconstruction: ActiveBoundaryReconstructionReceipt;
  boundaryRefs: readonly string[];
  applicable: boolean;
  chronologyComplete: boolean;
  ambiguousTimestampGroups: readonly (readonly string[])[];
  authorityGranted: false;
  occurrenceClaimed: false;
}

const uniqueSorted = <T extends string>(values: readonly T[]): T[] =>
  [...new Set(values)].sort() as T[];

const intersect = <T extends string>(
  values: readonly (readonly T[] | undefined)[],
): T[] | undefined => {
  const present = values.filter((value): value is readonly T[] => value !== undefined);
  if (present.length === 0) return undefined;
  let current = new Set(present[0]);
  for (const value of present.slice(1)) {
    const next = new Set(value);
    current = new Set([...current].filter((item) => next.has(item)));
  }
  return uniqueSorted([...current]);
};

const latestFrom = (queries: readonly TransformationFieldQuery[]): string | undefined => {
  const values = queries
    .map((query) => query.from)
    .filter((value): value is string => Boolean(value));
  return values.reduce<string | undefined>(
    (latest, value) =>
      latest === undefined || Date.parse(value) > Date.parse(latest)
        ? value
        : latest,
    undefined,
  );
};

const earliestTo = (queries: readonly TransformationFieldQuery[]): string | undefined => {
  const values = queries
    .map((query) => query.to)
    .filter((value): value is string => Boolean(value));
  return values.reduce<string | undefined>(
    (earliest, value) =>
      earliest === undefined || Date.parse(value) < Date.parse(earliest)
        ? value
        : earliest,
    undefined,
  );
};

const composeLossMode = (
  queries: readonly TransformationFieldQuery[],
): TransformationFieldQuery['lossMode'] => {
  const modes = uniqueSorted(
    queries
      .map((query) => query.lossMode)
      .filter((mode): mode is NonNullable<TransformationFieldQuery['lossMode']> =>
        Boolean(mode) && mode !== 'any',
      ),
  );

  if (modes.length === 0) return 'any';
  if (modes.length === 1) return modes[0];
  throw new Error('incompatible lossMode query intersection');
};

const composeIntegrity = (
  queries: readonly TransformationFieldQuery[],
): TransformationFieldQuery['integrity'] => {
  const modes = uniqueSorted(
    queries
      .map((query) => query.integrity)
      .filter((mode): mode is NonNullable<TransformationFieldQuery['integrity']> =>
        Boolean(mode) && mode !== 'any',
      ),
  );

  if (modes.length === 0) return 'any';
  if (modes.length === 1) return modes[0];
  throw new Error('incompatible integrity query intersection');
};

/**
 * Compose multiple transformation queries as an intersection.
 *
 * This is intentionally conservative: conflicting lineage roots or mutually
 * exclusive binary filters fail closed instead of being widened silently.
 */
export function composeTransformationQueries(
  queries: readonly TransformationFieldQuery[],
): ComposedTransformationQueryReceipt {
  if (queries.length === 0) {
    return {
      contract: HOLNAANATA_FIELD_RECONSTRUCTION_CONTRACT,
      queries: [],
      composed: {},
      authorityGranted: false,
      occurrenceClaimed: false,
    };
  }

  const sourceRefs = uniqueSorted(
    queries
      .map((query) => query.sourceRef)
      .filter((value): value is string => Boolean(value)),
  );
  if (sourceRefs.length > 1) {
    throw new Error('incompatible sourceRef query intersection');
  }

  const from = latestFrom(queries);
  const to = earliestTo(queries);
  if (from && to && Date.parse(from) > Date.parse(to)) {
    throw new Error('composed query time window is empty');
  }

  const kinds = intersect<TransformationKind>(queries.map((query) => query.kinds));
  const standing = intersect<SemanticStanding>(queries.map((query) => query.standing));
  const eventRefs = intersect<string>(queries.map((query) => query.eventRefs));

  const composed: TransformationFieldQuery = {
    ...(sourceRefs[0] ? { sourceRef: sourceRefs[0] } : {}),
    ...(kinds !== undefined ? { kinds } : {}),
    ...(standing !== undefined ? { standing } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    lossMode: composeLossMode(queries),
    integrity: composeIntegrity(queries),
    ...(eventRefs !== undefined ? { eventRefs } : {}),
  };

  return {
    contract: HOLNAANATA_FIELD_RECONSTRUCTION_CONTRACT,
    queries: [...queries],
    composed,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}

const eventTime = (doc: HIRDocument, eventRef: string): string => {
  const anchors = doc.time
    .filter((anchor) => anchor.event === eventRef && anchor.at)
    .map((anchor) => anchor.at!)
    .sort();

  if (anchors.length !== 1) {
    throw new Error(
      `event cut requires exactly one time anchor: ${eventRef}`,
    );
  }
  return new Date(Date.parse(anchors[0]!)).toISOString();
};

const snapshotAtTime = (
  doc: HIRDocument,
  initialBoundaryRefs: readonly string[],
  at: string,
  baseQuery: TransformationFieldQuery,
): TransformationFieldSnapshotReceipt => {
  if (!Number.isFinite(Date.parse(at))) {
    throw new Error('snapshot time must be a valid timestamp');
  }

  const composed = composeTransformationQueries([
    baseQuery,
    { to: at },
  ]).composed;
  const queryReceipt = transformationFieldQuery(doc, composed);
  const reconstruction = reconstructActiveBoundary(
    doc,
    initialBoundaryRefs,
    composed,
    { chronological: true },
  );

  const included = new Set(queryReceipt.matchedEventRefs);
  const selectedField = transformationFieldQuery(doc, baseQuery);
  const excludedFutureEventRefs = selectedField.matchedEventRefs.filter(
    (eventRef) => !included.has(eventRef),
  );

  return {
    contract: HOLNAANATA_FIELD_RECONSTRUCTION_CONTRACT,
    cut: { mode: 'time', at: new Date(Date.parse(at)).toISOString() },
    initialBoundaryRefs: uniqueSorted(initialBoundaryRefs),
    includedEventRefs: queryReceipt.matchedEventRefs,
    excludedFutureEventRefs,
    queryReceipt,
    reconstruction,
    boundaryRefs: reconstruction.chain.finalBoundaryRefs,
    applicable: reconstruction.chain.applicable,
    chronologyComplete:
      'chronologyComplete' in reconstruction.chain
        ? reconstruction.chain.chronologyComplete
        : queryReceipt.chronologyComplete,
    ambiguousTimestampGroups: queryReceipt.ambiguousTimestampGroups,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
};

export function transformationFieldSnapshotAtTime(
  doc: HIRDocument,
  initialBoundaryRefs: readonly string[],
  at: string,
  baseQuery: TransformationFieldQuery = {},
): TransformationFieldSnapshotReceipt {
  return snapshotAtTime(doc, initialBoundaryRefs, at, baseQuery);
}

/**
 * Reconstruct immediately before or after an explicitly anchored event.
 *
 * "Before" excludes all events sharing the cut event's timestamp because HIR
 * currently has no finer causal ordering within an equal-time ambiguity group.
 * "After" includes the whole equal-time group and exposes that ambiguity.
 */
export function transformationFieldSnapshotAtEvent(
  doc: HIRDocument,
  initialBoundaryRefs: readonly string[],
  eventRef: string,
  position: 'before' | 'after',
  baseQuery: TransformationFieldQuery = {},
): TransformationFieldSnapshotReceipt {
  const at = eventTime(doc, eventRef);
  const all = transformationFieldQuery(doc, baseQuery);

  if (!all.matchedEventRefs.includes(eventRef)) {
    throw new Error(`event cut is outside selected transformation field: ${eventRef}`);
  }

  if (position === 'after') {
    const receipt = snapshotAtTime(doc, initialBoundaryRefs, at, baseQuery);
    return {
      ...receipt,
      cut: { mode: 'event-after', eventRef, at },
    };
  }

  const beforeRefs = all.results
    .filter((result) => result.at !== null && result.at < at)
    .map((result) => result.eventRef);

  const composed = composeTransformationQueries([
    baseQuery,
    { eventRefs: beforeRefs },
  ]).composed;
  const queryReceipt = transformationFieldQuery(doc, composed);
  const reconstruction = reconstructActiveBoundary(
    doc,
    initialBoundaryRefs,
    composed,
    { chronological: true },
  );
  const included = new Set(queryReceipt.matchedEventRefs);

  return {
    contract: HOLNAANATA_FIELD_RECONSTRUCTION_CONTRACT,
    cut: { mode: 'event-before', eventRef, at },
    initialBoundaryRefs: uniqueSorted(initialBoundaryRefs),
    includedEventRefs: queryReceipt.matchedEventRefs,
    excludedFutureEventRefs: all.matchedEventRefs.filter(
      (candidate) => !included.has(candidate),
    ),
    queryReceipt,
    reconstruction,
    boundaryRefs: reconstruction.chain.finalBoundaryRefs,
    applicable: reconstruction.chain.applicable,
    chronologyComplete:
      'chronologyComplete' in reconstruction.chain
        ? reconstruction.chain.chronologyComplete
        : queryReceipt.chronologyComplete,
    ambiguousTimestampGroups: all.ambiguousTimestampGroups.filter((group) =>
      group.includes(eventRef),
    ),
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
