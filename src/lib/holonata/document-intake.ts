import { z } from 'zod';
import { createHIR, validateHIR } from './hir';
import type {
  EventRecord,
  HIRDocument,
  IdentityRef,
  JsonValue,
  ProvenanceReceipt,
  RelationRecord,
  TemporalAnchor,
} from './types';

const importedStandingSchema = z.enum([
  'declared',
  'derived',
  'hypothesis',
  'unknown',
  'contradicted',
]);

const sourceDescriptorSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  creator: z.string().min(1).optional(),
  publicationYear: z.number().int().optional(),
  edition: z.string().min(1).optional(),
  sourceUri: z.string().url(),
  alternateUris: z.array(z.string().url()).default([]),
  licenseStanding: z.enum(['public-domain', 'licensed', 'unknown']),
  retrievedAt: z.string().min(1).optional(),
});

const nodeSchema = z.object({
  id: z.string().min(1),
  kind: z.string().min(1).optional(),
  label: z.string().min(1).optional(),
});

const sourceSectionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  kind: z.string().min(1).optional(),
  parentId: z.string().min(1).optional(),
  order: z.number().int().nonnegative().optional(),
  sourceLocator: z.string().min(1),
});

const sourceSpanSchema = z.object({
  id: z.string().min(1),
  sectionId: z.string().min(1),
  label: z.string().min(1).optional(),
  order: z.number().int().nonnegative().optional(),
  sourceLocator: z.string().min(1),
  startOffset: z.number().int().nonnegative().optional(),
  endOffset: z.number().int().nonnegative().optional(),
  digest: z.string().min(1).optional(),
});

const importedEventSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  actor: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  sectionId: z.string().min(1).optional(),
  spanId: z.string().min(1).optional(),
  sequence: z.number().int().nonnegative().optional(),
  standing: importedStandingSchema,
  sourceLocator: z.string().min(1),
});

const importedRelationSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  type: z.string().min(1),
  to: z.string().min(1),
  sectionId: z.string().min(1).optional(),
  spanId: z.string().min(1).optional(),
  standing: importedStandingSchema,
  sourceLocator: z.string().min(1),
});

const sourceChainSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  type: z.string().min(1),
  to: z.string().min(1),
  chainKind: z.string().min(1),
  spanId: z.string().min(1),
  standing: importedStandingSchema,
});

export const DocumentIntakeBundleSchema = z.object({
  format: z.literal('HolnaanataDocumentIntake/v0.1'),
  id: z.string().min(1),
  observerId: z.string().min(1),
  source: sourceDescriptorSchema,
  nodes: z.array(nodeSchema).default([]),
  sections: z.array(sourceSectionSchema).default([]),
  spans: z.array(sourceSpanSchema).default([]),
  events: z.array(importedEventSchema).default([]),
  relations: z.array(importedRelationSchema).default([]),
  chains: z.array(sourceChainSchema).default([]),
});

export type DocumentIntakeBundle = z.infer<typeof DocumentIntakeBundleSchema>;

const metadata = (bundle: DocumentIntakeBundle): Record<string, JsonValue> => ({
  intakeFormat: bundle.format,
  sourceTitle: bundle.source.title,
  sourceCreator: bundle.source.creator ?? null,
  sourcePublicationYear: bundle.source.publicationYear ?? null,
  sourceEdition: bundle.source.edition ?? null,
  sourceUri: bundle.source.sourceUri,
  sourceAlternateUris: bundle.source.alternateUris,
  licenseStanding: bundle.source.licenseStanding,
  retrievedAt: bundle.source.retrievedAt ?? null,
  sourceSectionCount: bundle.sections.length,
  sourceSpanCount: bundle.spans.length,
  sourceChainCount: bundle.chains.length,
  importedClaimsPromotedToExternalTruth: false,
  authorityImportedFromSource: false,
});

const effectiveSectionParent = (
  bundle: DocumentIntakeBundle,
  section: DocumentIntakeBundle['sections'][number],
): string => section.parentId ?? bundle.source.id;

const assertSectionTopology = (bundle: DocumentIntakeBundle): void => {
  const sectionIds = new Set(bundle.sections.map((section) => section.id));
  const sectionsById = new Map(bundle.sections.map((section) => [section.id, section]));

  for (const section of bundle.sections) {
    if (section.parentId === section.id) {
      throw new Error(`Section ${section.id} cannot be its own parent.`);
    }
    if (
      section.parentId !== undefined
      && section.parentId !== bundle.source.id
      && !sectionIds.has(section.parentId)
    ) {
      throw new Error(`Section ${section.id} references unknown parent ${section.parentId}.`);
    }
  }

  for (const section of bundle.sections) {
    const visited = new Set<string>([section.id]);
    let cursor = section.parentId;
    while (cursor !== undefined && cursor !== bundle.source.id) {
      if (visited.has(cursor)) {
        throw new Error(`Section parent cycle detected at ${cursor}.`);
      }
      visited.add(cursor);
      cursor = sectionsById.get(cursor)?.parentId;
    }
  }

  const seenOrder = new Map<string, Set<number>>();
  for (const section of bundle.sections) {
    if (section.order === undefined) continue;
    const parent = effectiveSectionParent(bundle, section);
    const siblingOrders = seenOrder.get(parent) ?? new Set<number>();
    if (siblingOrders.has(section.order)) {
      throw new Error(`Duplicate source section order ${section.order} under ${parent}.`);
    }
    siblingOrders.add(section.order);
    seenOrder.set(parent, siblingOrders);
  }
};

const assertSpanTopology = (bundle: DocumentIntakeBundle): void => {
  const sectionIds = new Set(bundle.sections.map((section) => section.id));
  const spanIds = new Set(bundle.spans.map((span) => span.id));
  const spanById = new Map(bundle.spans.map((span) => [span.id, span]));

  const seenOrder = new Map<string, Set<number>>();
  for (const span of bundle.spans) {
    if (!sectionIds.has(span.sectionId)) {
      throw new Error(`Span ${span.id} references unknown section ${span.sectionId}.`);
    }
    if (
      span.startOffset !== undefined
      && span.endOffset !== undefined
      && span.endOffset < span.startOffset
    ) {
      throw new Error(`Span ${span.id} has endOffset before startOffset.`);
    }
    if (span.order !== undefined) {
      const orders = seenOrder.get(span.sectionId) ?? new Set<number>();
      if (orders.has(span.order)) {
        throw new Error(`Duplicate source span order ${span.order} under ${span.sectionId}.`);
      }
      orders.add(span.order);
      seenOrder.set(span.sectionId, orders);
    }
  }

  for (const event of bundle.events) {
    if (event.sectionId !== undefined && !sectionIds.has(event.sectionId)) {
      throw new Error(`Event ${event.id} references unknown section ${event.sectionId}.`);
    }
    if (event.spanId !== undefined) {
      if (!spanIds.has(event.spanId)) {
        throw new Error(`Event ${event.id} references unknown span ${event.spanId}.`);
      }
      if (
        event.sectionId !== undefined
        && spanById.get(event.spanId)?.sectionId !== event.sectionId
      ) {
        throw new Error(`Event ${event.id} span/section anchor mismatch.`);
      }
    }
  }

  for (const relation of bundle.relations) {
    if (relation.sectionId !== undefined && !sectionIds.has(relation.sectionId)) {
      throw new Error(`Relation ${relation.id} references unknown section ${relation.sectionId}.`);
    }
    if (relation.spanId !== undefined) {
      if (!spanIds.has(relation.spanId)) {
        throw new Error(`Relation ${relation.id} references unknown span ${relation.spanId}.`);
      }
      if (
        relation.sectionId !== undefined
        && spanById.get(relation.spanId)?.sectionId !== relation.sectionId
      ) {
        throw new Error(`Relation ${relation.id} span/section anchor mismatch.`);
      }
    }
  }

  for (const chain of bundle.chains) {
    if (!spanIds.has(chain.spanId)) {
      throw new Error(`Chain ${chain.id} references unknown span ${chain.spanId}.`);
    }
  }
};

const sectionIdentities = (bundle: DocumentIntakeBundle): IdentityRef[] =>
  bundle.sections.map((section) => ({
    id: section.id,
    kind: section.kind ? `source-${section.kind}` : 'source-section',
    label: section.label,
  }));

const spanIdentities = (bundle: DocumentIntakeBundle): IdentityRef[] =>
  bundle.spans.map((span) => ({
    id: span.id,
    kind: 'source-span',
    ...(span.label !== undefined ? { label: span.label } : {}),
  }));

const sectionRelations = (bundle: DocumentIntakeBundle): RelationRecord[] => {
  const relations: RelationRecord[] = [];

  for (const section of bundle.sections) {
    relations.push({
      id: `relation:document-topology:child:${section.id}`,
      from: section.id,
      type: 'source-section-child-of',
      to: effectiveSectionParent(bundle, section),
      standing: 'observed',
    });
  }

  const siblingGroups = new Map<string, DocumentIntakeBundle['sections']>();
  for (const section of bundle.sections) {
    if (section.order === undefined) continue;
    const parent = effectiveSectionParent(bundle, section);
    const group = siblingGroups.get(parent) ?? [];
    group.push(section);
    siblingGroups.set(parent, group);
  }

  for (const siblings of siblingGroups.values()) {
    const ordered = [...siblings].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    for (let index = 0; index < ordered.length - 1; index += 1) {
      const current = ordered[index];
      const next = ordered[index + 1];
      if (!current || !next) continue;
      relations.push({
        id: `relation:document-topology:order:${current.id}:${next.id}`,
        from: current.id,
        type: 'source-section-precedes',
        to: next.id,
        standing: 'observed',
      });
    }
  }

  return relations;
};

const spanRelations = (bundle: DocumentIntakeBundle): RelationRecord[] => {
  const relations: RelationRecord[] = [];
  const siblingGroups = new Map<string, DocumentIntakeBundle['spans']>();

  for (const span of bundle.spans) {
    relations.push({
      id: `relation:document-topology:span:${span.id}`,
      from: span.id,
      type: 'source-span-in-section',
      to: span.sectionId,
      standing: 'observed',
    });

    if (span.order !== undefined) {
      const group = siblingGroups.get(span.sectionId) ?? [];
      group.push(span);
      siblingGroups.set(span.sectionId, group);
    }
  }

  for (const spans of siblingGroups.values()) {
    const ordered = [...spans].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    for (let index = 0; index < ordered.length - 1; index += 1) {
      const current = ordered[index];
      const next = ordered[index + 1];
      if (!current || !next) continue;
      relations.push({
        id: `relation:document-topology:span-order:${current.id}:${next.id}`,
        from: current.id,
        type: 'source-span-precedes',
        to: next.id,
        standing: 'observed',
      });
    }
  }

  for (const event of bundle.events) {
    if (event.sectionId !== undefined) {
      relations.push({
        id: `relation:document-topology:event-section:${event.id}`,
        from: event.sectionId,
        type: 'source-section-contains-event',
        to: event.id,
        standing: 'observed',
      });
    }
    if (event.spanId !== undefined) {
      relations.push({
        id: `relation:document-topology:event-span:${event.id}`,
        from: event.spanId,
        type: 'source-span-supports-event',
        to: event.id,
        standing: 'derived',
      });
    }
  }

  for (const relation of bundle.relations) {
    if (relation.sectionId !== undefined) {
      relations.push({
        id: `relation:document-topology:relation-section:${relation.id}`,
        from: relation.sectionId,
        type: 'source-section-contains-relation',
        to: relation.id,
        standing: 'observed',
      });
    }
    if (relation.spanId !== undefined) {
      relations.push({
        id: `relation:document-topology:relation-span:${relation.id}`,
        from: relation.spanId,
        type: 'source-span-supports-relation',
        to: relation.id,
        standing: 'derived',
      });
    }
  }

  for (const chain of bundle.chains) {
    relations.push({
      id: `relation:document-topology:chain-span:${chain.id}`,
      from: chain.spanId,
      type: 'source-span-supports-relation',
      to: chain.id,
      standing: 'derived',
    });
  }

  return relations;
};

const chainRelations = (bundle: DocumentIntakeBundle): RelationRecord[] =>
  bundle.chains.map((chain) => ({
    id: chain.id,
    from: chain.from,
    type: chain.type,
    to: chain.to,
    standing: chain.standing,
  }));

const sectionProvenance = (bundle: DocumentIntakeBundle): ProvenanceReceipt[] =>
  bundle.sections.map((section) => ({
    id: `provenance:${section.id}`,
    target: section.id,
    source: bundle.source.sourceUri,
    locator: section.sourceLocator,
    standing: 'observed',
  }));

const spanProvenance = (bundle: DocumentIntakeBundle): ProvenanceReceipt[] =>
  bundle.spans.map((span) => ({
    id: `provenance:${span.id}`,
    target: span.id,
    source: bundle.source.sourceUri,
    ...(span.digest !== undefined ? { digest: span.digest } : {}),
    locator: span.sourceLocator,
    standing: 'observed',
  }));

const chainProvenance = (bundle: DocumentIntakeBundle): ProvenanceReceipt[] => {
  const spanById = new Map(bundle.spans.map((span) => [span.id, span]));
  return bundle.chains.map((chain) => {
    const span = spanById.get(chain.spanId);
    if (!span) throw new Error(`Chain ${chain.id} lost source span ${chain.spanId}.`);
    return {
      id: `provenance:${chain.id}`,
      target: chain.id,
      source: bundle.source.sourceUri,
      ...(span.digest !== undefined ? { digest: span.digest } : {}),
      locator: span.sourceLocator,
      standing: chain.standing,
    };
  });
};

/**
 * Convert a bounded source-document intake bundle into HIR.
 *
 * This adapter observes the existence/content/structure of a source record, but
 * imported semantic claims stay source-declared/derived/hypothetical/unknown/
 * contradicted. They are never upgraded to externally observed truth merely
 * because a document states them, and document content grants no authority.
 */
export const documentIntakeToHIR = (input: unknown): HIRDocument => {
  const bundle = DocumentIntakeBundleSchema.parse(input);
  assertSectionTopology(bundle);
  assertSpanTopology(bundle);

  let doc = createHIR(bundle.id);
  doc = {
    ...doc,
    identities: [
      {
        id: bundle.source.id,
        kind: 'document',
        label: bundle.source.title,
      },
      {
        id: bundle.observerId,
        kind: 'intake-observer',
        label: bundle.observerId,
      },
      ...bundle.nodes.map((node): IdentityRef => ({
        id: node.id,
        ...(node.kind !== undefined ? { kind: node.kind } : {}),
        ...(node.label !== undefined ? { label: node.label } : {}),
      })),
      ...sectionIdentities(bundle),
      ...spanIdentities(bundle),
    ],
    metadata: metadata(bundle),
  };

  const intakeEventId = `event:intake:${bundle.id}`;
  const importedRelations: RelationRecord[] = bundle.relations.map((relation) => ({
    id: relation.id,
    from: relation.from,
    type: relation.type,
    to: relation.to,
    standing: relation.standing,
  }));

  doc = {
    ...doc,
    events: [
      ...doc.events,
      {
        id: intakeEventId,
        type: 'document.intake.received',
        actor: bundle.observerId,
        subject: bundle.source.id,
        standing: 'observed',
        payload: {
          sourceUri: bundle.source.sourceUri,
          licenseStanding: bundle.source.licenseStanding,
        },
      },
      ...bundle.events.map((event): EventRecord => ({
        id: event.id,
        type: event.type,
        ...(event.actor !== undefined ? { actor: event.actor } : {}),
        ...(event.subject !== undefined ? { subject: event.subject } : {}),
        standing: event.standing,
      })),
    ],
    relations: [
      ...importedRelations,
      ...chainRelations(bundle),
      ...sectionRelations(bundle),
      ...spanRelations(bundle),
    ],
    time: [
      ...(bundle.source.retrievedAt
        ? [{
            id: `time:${intakeEventId}`,
            event: intakeEventId,
            at: bundle.source.retrievedAt,
            clock: 'intake-observation-time',
          }]
        : []),
      ...bundle.events.flatMap((event): TemporalAnchor[] =>
        event.sequence === undefined
          ? []
          : [{
              id: `time:${event.id}`,
              event: event.id,
              sequence: event.sequence,
              clock: 'source-sequence',
            }],
      ),
    ],
    provenance: [
      {
        id: `provenance:${intakeEventId}`,
        target: intakeEventId,
        source: bundle.source.sourceUri,
        locator: bundle.source.sourceUri,
        standing: 'observed',
      },
      ...sectionProvenance(bundle),
      ...spanProvenance(bundle),
      ...bundle.events.map((event) => ({
        id: `provenance:${event.id}`,
        target: event.id,
        source: bundle.source.sourceUri,
        locator: event.sourceLocator,
        standing: 'declared' as const,
      })),
      ...bundle.relations.map((relation) => ({
        id: `provenance:${relation.id}`,
        target: relation.id,
        source: bundle.source.sourceUri,
        locator: relation.sourceLocator,
        standing: 'declared' as const,
      })),
      ...chainProvenance(bundle),
    ],
    authority: [],
  };

  const checked = validateHIR(doc);
  if (!checked.ok) {
    throw new Error(
      `Invalid document intake projection: ${checked.issues
        .map((issue) => `${issue.path}:${issue.code}`)
        .join(', ')}`,
    );
  }

  return doc;
};
