import {
  chronologicalTransformationChainReceipt,
  transformationChainReceipt,
  type ChronologicalTransformationChainReceipt,
  type TransformationChainReceipt,
} from './transformation-chain';
import {
  transformationIntegrityReceipt,
  type TransformationIntegrityReceipt,
} from './transformation-integrity';
import {
  lineageClosureReceipt,
  type LineageClosureReceipt,
} from './lineage-closure';
import {
  transformationShape,
  type TransformationKind,
} from './transformation-laws';
import type { HIRDocument, SemanticStanding } from './types';

export const HOLNAANATA_TRANSFORMATION_FIELD_QUERY_CONTRACT =
  'HolnaanataTransformationFieldQuery/v0.1' as const;

export interface TransformationFieldQuery {
  sourceRef?: string;
  kinds?: readonly TransformationKind[];
  standing?: readonly SemanticStanding[];
  from?: string;
  to?: string;
  lossMode?: 'any' | 'lossless-only' | 'lossy-only';
  integrity?: 'any' | 'valid-only' | 'invalid-only';
  eventRefs?: readonly string[];
}

export const MAX_SCOPED_TRANSFORMATION_QUERY_LIMIT = 1000;

export interface ScopedTransformationFieldQueryPlan {
  scope: readonly string[];
  standing?: readonly SemanticStanding[];
  limit: number;
}

export interface ScopedTransformationFieldQueryReceipt {
  plan: ScopedTransformationFieldQueryPlan;
  query: TransformationFieldQueryReceipt;
  truncated: boolean;
}

export interface TransformationFieldEventResult {
  eventRef: string;
  kind: TransformationKind;
  at: string | null;
  standing: SemanticStanding | null;
  inputs: readonly string[];
  outputs: readonly string[];
  declaredLoss: readonly string[];
  integrity: TransformationIntegrityReceipt;
}

export interface TransformationFieldQueryReceipt {
  contract: typeof HOLNAANATA_TRANSFORMATION_FIELD_QUERY_CONTRACT;
  query: TransformationFieldQuery;
  matchedEventRefs: readonly string[];
  results: readonly TransformationFieldEventResult[];
  lineage: LineageClosureReceipt | null;
  chronologyComplete: boolean;
  ambiguousTimestampGroups: readonly (readonly string[])[];
  authorityGranted: false;
  occurrenceClaimed: false;
}

export interface ActiveBoundaryReconstructionReceipt {
  contract: typeof HOLNAANATA_TRANSFORMATION_FIELD_QUERY_CONTRACT;
  queryReceipt: TransformationFieldQueryReceipt;
  chain:
    | TransformationChainReceipt
    | ChronologicalTransformationChainReceipt;
  chronological: boolean;
  authorityGranted: false;
  occurrenceClaimed: false;
}

const eventAt = (doc: HIRDocument, eventRef: string): string | null => {
  const anchors = doc.time
    .filter((anchor) => anchor.event === eventRef && anchor.at)
    .map((anchor) => anchor.at!)
    .sort();
  if (anchors.length !== 1) return null;
  return new Date(Date.parse(anchors[0]!)).toISOString();
};

const inWindow = (
  at: string | null,
  from: string | undefined,
  to: string | undefined,
): boolean => {
  if (!from && !to) return true;
  if (!at) return false;

  const timestamp = Date.parse(at);
  if (from && timestamp < Date.parse(from)) return false;
  if (to && timestamp > Date.parse(to)) return false;
  return true;
};

const lossMatches = (
  declaredLoss: readonly string[],
  mode: TransformationFieldQuery['lossMode'],
): boolean => {
  if (!mode || mode === 'any') return true;
  if (mode === 'lossless-only') return declaredLoss.length === 0;
  return declaredLoss.length > 0;
};

const integrityMatches = (
  receipt: TransformationIntegrityReceipt,
  mode: TransformationFieldQuery['integrity'],
): boolean => {
  if (!mode || mode === 'any') return true;
  return mode === 'valid-only' ? receipt.valid : !receipt.valid;
};

export function transformationFieldQuery(
  doc: HIRDocument,
  query: TransformationFieldQuery,
): TransformationFieldQueryReceipt {
  if (query.from && !Number.isFinite(Date.parse(query.from))) {
    throw new Error('query.from must be a valid timestamp');
  }
  if (query.to && !Number.isFinite(Date.parse(query.to))) {
    throw new Error('query.to must be a valid timestamp');
  }
  if (
    query.from &&
    query.to &&
    Date.parse(query.from) > Date.parse(query.to)
  ) {
    throw new Error('query.from must not be later than query.to');
  }

  const eventFilter = query.eventRefs ? new Set(query.eventRefs) : null;
  const kindFilter = query.kinds ? new Set(query.kinds) : null;
  const standingFilter = query.standing ? new Set(query.standing) : null;
  const lineage = query.sourceRef
    ? lineageClosureReceipt(doc, query.sourceRef, query.eventRefs)
    : null;

  const results: TransformationFieldEventResult[] = [];

  for (const event of doc.events) {
    if (eventFilter && !eventFilter.has(event.id)) continue;

    let shape;
    try {
      shape = transformationShape(doc, event.id);
    } catch {
      continue;
    }

    if (kindFilter && !kindFilter.has(shape.kind)) continue;
    if (standingFilter && (!event.standing || !standingFilter.has(event.standing))) {
      continue;
    }

    const at = eventAt(doc, event.id);
    if (!inWindow(at, query.from, query.to)) continue;
    if (!lossMatches(shape.declaredLoss, query.lossMode)) continue;
    if (
      lineage &&
      !lineage.transformationEventRefs.includes(event.id)
    ) {
      continue;
    }

    const integrity = transformationIntegrityReceipt(doc, event.id);
    if (!integrityMatches(integrity, query.integrity)) continue;

    results.push({
      eventRef: event.id,
      kind: shape.kind,
      at,
      standing: event.standing ?? null,
      inputs: [...shape.inputs],
      outputs: [...shape.outputs],
      declaredLoss: [...shape.declaredLoss],
      integrity,
    });
  }

  results.sort((left, right) => {
    if (left.at === null && right.at === null) {
      return left.eventRef.localeCompare(right.eventRef);
    }
    if (left.at === null) return 1;
    if (right.at === null) return -1;
    return left.at.localeCompare(right.at) || left.eventRef.localeCompare(right.eventRef);
  });

  const byTimestamp = new Map<string, string[]>();
  for (const result of results) {
    if (!result.at) continue;
    const refs = byTimestamp.get(result.at) ?? [];
    refs.push(result.eventRef);
    byTimestamp.set(result.at, refs);
  }

  const ambiguousTimestampGroups = [...byTimestamp.values()]
    .filter((refs) => refs.length > 1)
    .map((refs) => [...refs].sort());

  return {
    contract: HOLNAANATA_TRANSFORMATION_FIELD_QUERY_CONTRACT,
    query,
    matchedEventRefs: results.map((result) => result.eventRef),
    results,
    lineage,
    chronologyComplete: results.every((result) => result.at !== null),
    ambiguousTimestampGroups,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}

export function scopedTransformationFieldQuery(
  doc: HIRDocument,
  plan: ScopedTransformationFieldQueryPlan,
): ScopedTransformationFieldQueryReceipt {
  if (
    plan.scope.length === 0 ||
    plan.scope.some((eventRef) => !eventRef.trim())
  ) {
    throw new Error('query scope must contain at least one event reference');
  }
  if (
    !Number.isInteger(plan.limit) ||
    plan.limit < 1 ||
    plan.limit > MAX_SCOPED_TRANSFORMATION_QUERY_LIMIT
  ) {
    throw new Error(
      `query limit must be an integer in 1..${MAX_SCOPED_TRANSFORMATION_QUERY_LIMIT}`,
    );
  }

  const scopedEvents = transformationFieldQuery(doc, {
    eventRefs: [...new Set(plan.scope)],
    ...(plan.standing ? { standing: plan.standing } : {}),
  });
  const results = scopedEvents.results.slice(0, plan.limit);
  const query = {
    ...scopedEvents,
    matchedEventRefs: results.map((result) => result.eventRef),
    results,
  };

  return {
    plan: {
      scope: [...plan.scope],
      ...(plan.standing ? { standing: [...plan.standing] } : {}),
      limit: plan.limit,
    },
    query,
    truncated: scopedEvents.results.length > plan.limit,
  };
}

export function reconstructActiveBoundary(
  doc: HIRDocument,
  initialBoundaryRefs: readonly string[],
  query: TransformationFieldQuery,
  options: { chronological?: boolean } = {},
): ActiveBoundaryReconstructionReceipt {
  const queryReceipt = transformationFieldQuery(doc, query);
  const chronological = options.chronological ?? true;
  const chain = chronological
    ? chronologicalTransformationChainReceipt(
        doc,
        initialBoundaryRefs,
        queryReceipt.matchedEventRefs,
      )
    : transformationChainReceipt(
        doc,
        initialBoundaryRefs,
        queryReceipt.matchedEventRefs,
      );

  return {
    contract: HOLNAANATA_TRANSFORMATION_FIELD_QUERY_CONTRACT,
    queryReceipt,
    chain,
    chronological,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
