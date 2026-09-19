import { z } from 'zod';
import { validateHIR } from './hir';
import type {
  EventRecord,
  HIRDocument,
  JsonValue,
  ProvenanceReceipt,
  RelationRecord,
  TemporalAnchor,
  UncertaintyRecord,
} from './types';

export const HOLNAANATA_SOURCE_WITNESS_COMPARISON_CONTRACT =
  'HolnaanataSourceWitnessComparison/v0.5' as const;

const RESULT_VALUES = ['equivalent', 'variant', 'contradicted', 'unresolved'] as const;
const comparisonResultSchema = z.enum(RESULT_VALUES);
const comparisonMethodSchema = z.enum([
  'metadata-review',
  'digest-exact',
  'bounded-text',
  'manual-text',
  'semantic-review',
]);

export const SourceWitnessComparisonSchema = z.object({
  format: z.literal(HOLNAANATA_SOURCE_WITNESS_COMPARISON_CONTRACT),
  id: z.string().min(1),
  actorRef: z.string().min(1),
  alignmentRef: z.string().min(1),
  leftLocatorRef: z.string().min(1),
  rightLocatorRef: z.string().min(1),
  method: comparisonMethodSchema,
  result: comparisonResultSchema,
  comparedAt: z.string().min(1),
  evidenceRefs: z.array(z.string().min(1)).min(1),
  provenanceSource: z.string().min(1),
  predecessorComparisonRef: z.string().min(1).optional(),
  note: z.string().min(1).optional(),
});

export type SourceWitnessComparison = z.infer<typeof SourceWitnessComparisonSchema>;
export type SourceWitnessComparisonResult = z.infer<typeof comparisonResultSchema>;

export interface SourceWitnessComparisonProjection {
  contract: typeof HOLNAANATA_SOURCE_WITNESS_COMPARISON_CONTRACT;
  alignmentRef: string;
  originalAlignmentType: string;
  originalAlignmentStanding: RelationRecord['standing'];
  latestComparisonRef: string | null;
  currentResult: SourceWitnessComparisonResult | null;
  historyComparisonRefs: readonly string[];
  originalAlignmentRewritten: false;
  comparisonsDeleted: false;
  authorityGranted: false;
  conflictResolutionOwnedHere: false;
}

const COMPARISON_EVENT_TYPE = 'source-witness.comparison.recorded';

const payloadString = (event: EventRecord, key: string): string | undefined => {
  const value = event.payload?.[key];
  return typeof value === 'string' ? value : undefined;
};

const payloadStrings = (event: EventRecord, key: string): string[] => {
  const value = event.payload?.[key];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
};

const isComparisonResult = (value: string | undefined): value is SourceWitnessComparisonResult =>
  value !== undefined && RESULT_VALUES.includes(value as SourceWitnessComparisonResult);

const alignmentStatusFromType = (type: string): SourceWitnessComparisonResult | null => {
  const match = /^source-locator-(equivalent|variant|contradicted|unresolved)-to$/.exec(type);
  const value = match?.[1];
  return isComparisonResult(value) ? value : null;
};

const allKnownIds = (doc: HIRDocument): Set<string> =>
  new Set([
    ...doc.identities.map((item) => item.id),
    ...doc.states.map((item) => item.id),
    ...doc.events.map((item) => item.id),
    ...doc.relations.map((item) => item.id),
    ...doc.time.map((item) => item.id),
    ...doc.authority.map((item) => item.id),
    ...doc.observations.map((item) => item.id),
    ...doc.provenance.map((item) => item.id),
    ...doc.uncertainty.map((item) => item.id),
    ...doc.projections.map((item) => item.id),
  ]);

const alignmentPairKey = (left: string, right: string): string =>
  [left, right].sort().join('::');

const comparisonEventsForAlignment = (
  doc: HIRDocument,
  alignmentRef: string,
): EventRecord[] =>
  doc.events
    .filter(
      (event) =>
        event.type === COMPARISON_EVENT_TYPE
        && payloadString(event, 'alignmentRef') === alignmentRef,
    )
    .sort((a, b) => {
      const left = payloadString(a, 'comparedAt') ?? '';
      const right = payloadString(b, 'comparedAt') ?? '';
      return left.localeCompare(right) || a.id.localeCompare(b.id);
    });

const assertFreshIds = (doc: HIRDocument, comparison: SourceWitnessComparison): void => {
  const known = allKnownIds(doc);
  const incoming = [
    comparison.id,
    `relation:comparison:${comparison.id}:alignment`,
    `time:${comparison.id}`,
    `provenance:${comparison.id}`,
    ...(comparison.predecessorComparisonRef
      ? [`relation:comparison:${comparison.id}:supersedes`]
      : []),
    ...(comparison.result === 'unresolved' || comparison.result === 'contradicted'
      ? [`uncertainty:${comparison.id}`]
      : []),
  ];

  const seen = new Set<string>();
  for (const id of incoming) {
    if (known.has(id)) throw new Error(`Comparison id collides with existing HIR id: ${id}`);
    if (seen.has(id)) throw new Error(`Duplicate generated comparison id: ${id}`);
    seen.add(id);
  }
};

const assertReferences = (doc: HIRDocument, comparison: SourceWitnessComparison): void => {
  if (!Number.isFinite(Date.parse(comparison.comparedAt))) {
    throw new Error('comparedAt must be a valid timestamp');
  }

  if (!doc.identities.some((item) => item.id === comparison.actorRef)) {
    throw new Error(`Unknown comparison actor: ${comparison.actorRef}`);
  }

  const left = doc.identities.find(
    (item) => item.id === comparison.leftLocatorRef && item.kind === 'source-locator',
  );
  const right = doc.identities.find(
    (item) => item.id === comparison.rightLocatorRef && item.kind === 'source-locator',
  );
  if (!left) throw new Error(`Unknown left source locator: ${comparison.leftLocatorRef}`);
  if (!right) throw new Error(`Unknown right source locator: ${comparison.rightLocatorRef}`);
  if (comparison.leftLocatorRef === comparison.rightLocatorRef) {
    throw new Error('Witness comparison requires two distinct locator identities.');
  }

  const alignment = doc.relations.find((item) => item.id === comparison.alignmentRef);
  if (!alignment || alignmentStatusFromType(alignment.type) === null) {
    throw new Error(`Unknown source locator alignment: ${comparison.alignmentRef}`);
  }

  if (
    alignmentPairKey(alignment.from, alignment.to)
    !== alignmentPairKey(comparison.leftLocatorRef, comparison.rightLocatorRef)
  ) {
    throw new Error(`Comparison locator pair does not match alignment ${comparison.alignmentRef}`);
  }

  const provenanceIds = new Set(doc.provenance.map((item) => item.id));
  for (const evidenceRef of comparison.evidenceRefs) {
    if (!provenanceIds.has(evidenceRef)) {
      throw new Error(`Unknown comparison evidence receipt: ${evidenceRef}`);
    }
  }

  const history = comparisonEventsForAlignment(doc, comparison.alignmentRef);
  const latest = history.at(-1);

  if (!latest && comparison.predecessorComparisonRef !== undefined) {
    throw new Error('First comparison cannot name a predecessor comparison.');
  }

  if (latest) {
    if (comparison.predecessorComparisonRef !== latest.id) {
      throw new Error(
        `Comparison must supersede latest comparison ${latest.id}; parallel result requires conflict handling.`,
      );
    }

    const latestAt = payloadString(latest, 'comparedAt');
    if (latestAt && Date.parse(comparison.comparedAt) < Date.parse(latestAt)) {
      throw new Error(`Comparison time precedes latest comparison ${latest.id}`);
    }
  }
};

const comparisonPayload = (comparison: SourceWitnessComparison): Record<string, JsonValue> => ({
  contract: comparison.format,
  alignmentRef: comparison.alignmentRef,
  leftLocatorRef: comparison.leftLocatorRef,
  rightLocatorRef: comparison.rightLocatorRef,
  method: comparison.method,
  result: comparison.result,
  comparedAt: new Date(comparison.comparedAt).toISOString(),
  evidenceRefs: comparison.evidenceRefs,
  predecessorComparisonRef: comparison.predecessorComparisonRef ?? null,
  note: comparison.note ?? null,
  originalAlignmentRewritten: false,
  authorityGranted: false,
  conflictResolutionOwnedHere: false,
});

const comparisonRelations = (comparison: SourceWitnessComparison): RelationRecord[] => [
  {
    id: `relation:comparison:${comparison.id}:alignment`,
    from: comparison.id,
    type: 'source-comparison-assesses-alignment',
    to: comparison.alignmentRef,
    standing: 'derived',
  },
  ...(comparison.predecessorComparisonRef
    ? [{
        id: `relation:comparison:${comparison.id}:supersedes`,
        from: comparison.id,
        type: 'source-comparison-supersedes',
        to: comparison.predecessorComparisonRef,
        standing: 'derived' as const,
      }]
    : []),
];

const comparisonUncertainty = (
  comparison: SourceWitnessComparison,
): UncertaintyRecord[] => {
  if (comparison.result === 'unresolved') {
    return [{
      id: `uncertainty:${comparison.id}`,
      target: comparison.id,
      kind: 'unknown',
      note: comparison.note ?? 'Comparison remains unresolved.',
    }];
  }
  if (comparison.result === 'contradicted') {
    return [{
      id: `uncertainty:${comparison.id}`,
      target: comparison.id,
      kind: 'contradicted',
      note: comparison.note ?? 'Comparison found a bounded contradiction.',
    }];
  }
  return [];
};

export const applySourceWitnessComparison = (
  doc: HIRDocument,
  input: unknown,
): HIRDocument => {
  const comparison = SourceWitnessComparisonSchema.parse(input);
  assertFreshIds(doc, comparison);
  assertReferences(doc, comparison);

  const event: EventRecord = {
    id: comparison.id,
    type: COMPARISON_EVENT_TYPE,
    actor: comparison.actorRef,
    subject: comparison.alignmentRef,
    standing: 'observed',
    payload: comparisonPayload(comparison),
  };

  const temporal: TemporalAnchor = {
    id: `time:${comparison.id}`,
    event: comparison.id,
    at: new Date(comparison.comparedAt).toISOString(),
    clock: 'comparison-time',
  };

  const provenance: ProvenanceReceipt = {
    id: `provenance:${comparison.id}`,
    target: comparison.id,
    source: comparison.provenanceSource,
    locator: comparison.evidenceRefs.join(','),
    standing: 'observed',
  };

  const next: HIRDocument = {
    ...doc,
    events: [...doc.events, event],
    relations: [...doc.relations, ...comparisonRelations(comparison)],
    time: [...doc.time, temporal],
    provenance: [...doc.provenance, provenance],
    uncertainty: [...doc.uncertainty, ...comparisonUncertainty(comparison)],
  };

  const checked = validateHIR(next);
  if (!checked.ok) {
    throw new Error(
      `Invalid source witness comparison: ${checked.issues
        .map((issue) => `${issue.path}:${issue.code}`)
        .join(', ')}`,
    );
  }

  return next;
};

export const projectSourceWitnessComparison = (
  doc: HIRDocument,
  alignmentRef: string,
): SourceWitnessComparisonProjection => {
  const alignment = doc.relations.find((item) => item.id === alignmentRef);
  if (!alignment || alignmentStatusFromType(alignment.type) === null) {
    throw new Error(`Unknown source locator alignment: ${alignmentRef}`);
  }

  const history = comparisonEventsForAlignment(doc, alignmentRef);
  const latest = history.at(-1);
  const result = payloadString(latest ?? ({ payload: {} } as EventRecord), 'result');

  return {
    contract: HOLNAANATA_SOURCE_WITNESS_COMPARISON_CONTRACT,
    alignmentRef,
    originalAlignmentType: alignment.type,
    originalAlignmentStanding: alignment.standing,
    latestComparisonRef: latest?.id ?? null,
    currentResult: isComparisonResult(result) ? result : null,
    historyComparisonRefs: history.map((event) => event.id),
    originalAlignmentRewritten: false,
    comparisonsDeleted: false,
    authorityGranted: false,
    conflictResolutionOwnedHere: false,
  };
};

export const comparisonEvidenceRefs = (
  event: EventRecord,
): readonly string[] =>
  event.type === COMPARISON_EVENT_TYPE ? payloadStrings(event, 'evidenceRefs') : [];
