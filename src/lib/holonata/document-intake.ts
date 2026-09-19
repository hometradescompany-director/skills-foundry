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

const importedEventSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  actor: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  sectionId: z.string().min(1).optional(),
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
  standing: importedStandingSchema,
  sourceLocator: z.string().min(1),
});

export const DocumentIntakeBundleSchema = z.object({
  format: z.literal('HolnaanataDocumentIntake/v0.1'),
  id: z.string().min(1),
  observerId: z.string().min(1),
  source: sourceDescriptorSchema,
  nodes: z.array(nodeSchema).default([]),
  sections: z.array(sourceSectionSchema).default([]),
  events: z.array(importedEventSchema).default([]),
  relations: z.array(importedRelationSchema).default([]),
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

  for (const event of bundle.events) {
    if (event.sectionId !== undefined && !sectionIds.has(event.sectionId)) {
      throw new Error(`Event ${event.id} references unknown section ${event.sectionId}.`);
    }
  }

  for (const relation of bundle.relations) {
    if (relation.sectionId !== undefined && !sectionIds.has(relation.sectionId)) {
      throw new Error(`Relation ${relation.id} references unknown section ${relation.sectionId}.`);
    }
  }
};

const sectionIdentities = (bundle: DocumentIntakeBundle): IdentityRef[] =>
  bundle.sections.map((section) => ({
    id: section.id,
    kind: section.kind ? `source-${section.kind}` : 'source-section',
    label: section.label,
  }));

const sectionRelations = (bundle: DocumentIntakeBundle): RelationRecord[] => {
  const relations: RelationRecord[] = [];

  for (const section of bundle.sections) {
    const parent = effectiveSectionParent(bundle, section);
    relations.push({
      id: `relation:document-topology:child:${section.id}`,
      from: section.id,
      type: 'source-section-child-of',
      to: parent,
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

  for (const [parent, siblings] of siblingGroups) {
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

    if (ordered.length === 0) siblingGroups.delete(parent);
  }

  for (const event of bundle.events) {
    if (event.sectionId === undefined) continue;
    relations.push({
      id: `relation:document-topology:event:${event.id}`,
      from: event.sectionId,
      type: 'source-section-contains-event',
      to: event.id,
      standing: 'observed',
    });
  }

  for (const relation of bundle.relations) {
    if (relation.sectionId === undefined) continue;
    relations.push({
      id: `relation:document-topology:relation:${relation.id}`,
      from: relation.sectionId,
      type: 'source-section-contains-relation',
      to: relation.id,
      standing: 'observed',
    });
  }

  return relations;
};

const sectionProvenance = (bundle: DocumentIntakeBundle): ProvenanceReceipt[] =>
  bundle.sections.map((section) => ({
    id: `provenance:${section.id}`,
    target: section.id,
    source: bundle.source.sourceUri,
    locator: section.sourceLocator,
    standing: 'observed',
  }));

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
      ...sectionRelations(bundle),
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
