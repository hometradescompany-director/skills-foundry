import { z } from 'zod';
import { createHIR, validateHIR } from './hir';
import type { EventRecord, HIRDocument, IdentityRef, JsonValue, TemporalAnchor } from './types';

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

const importedEventSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  actor: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  sequence: z.number().int().nonnegative().optional(),
  standing: importedStandingSchema,
  sourceLocator: z.string().min(1),
});

const importedRelationSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  type: z.string().min(1),
  to: z.string().min(1),
  standing: importedStandingSchema,
  sourceLocator: z.string().min(1),
});

export const DocumentIntakeBundleSchema = z.object({
  format: z.literal('HolnaanataDocumentIntake/v0.1'),
  id: z.string().min(1),
  observerId: z.string().min(1),
  source: sourceDescriptorSchema,
  nodes: z.array(nodeSchema).default([]),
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
  importedClaimsPromotedToExternalTruth: false,
  authorityImportedFromSource: false,
});

/**
 * Convert a bounded source-document intake bundle into HIR.
 *
 * This adapter observes the existence/content of a source record, but imported
 * semantic claims stay source-declared/derived/hypothetical/unknown/contradicted.
 * They are never upgraded to externally observed truth merely because a document
 * states them, and document content grants no authority.
 */
export const documentIntakeToHIR = (input: unknown): HIRDocument => {
  const bundle = DocumentIntakeBundleSchema.parse(input);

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
    ],
    metadata: metadata(bundle),
  };

  const intakeEventId = `event:intake:${bundle.id}`;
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
    relations: bundle.relations.map((relation) => ({
      id: relation.id,
      from: relation.from,
      type: relation.type,
      to: relation.to,
      standing: relation.standing,
    })),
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
