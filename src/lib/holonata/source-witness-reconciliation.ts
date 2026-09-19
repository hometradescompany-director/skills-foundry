import { z } from 'zod';
import { validateHIR } from './hir';
import type {
  HIRDocument,
  IdentityRef,
  ProvenanceReceipt,
  RelationRecord,
  SemanticStanding,
  UncertaintyRecord,
} from './types';

const locatorStandingSchema = z.enum([
  'observed',
  'declared',
  'derived',
  'hypothesis',
  'unknown',
  'contradicted',
]);

const witnessSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  uri: z.string().url(),
  edition: z.string().min(1).optional(),
  kind: z.enum(['scan', 'transcription', 'translation', 'revision', 'mirror', 'other']),
  digest: z.string().min(1).optional(),
  observedAt: z.string().min(1).optional(),
});

const locatorSchema = z.object({
  id: z.string().min(1),
  spanId: z.string().min(1),
  witnessId: z.string().min(1),
  locator: z.string().min(1),
  digest: z.string().min(1).optional(),
  standing: locatorStandingSchema,
});

const alignmentSchema = z.object({
  id: z.string().min(1),
  fromLocatorId: z.string().min(1),
  toLocatorId: z.string().min(1),
  status: z.enum(['equivalent', 'variant', 'contradicted', 'unresolved']),
  basis: z.string().min(1),
});

export const SourceWitnessReconciliationSchema = z.object({
  format: z.literal('HolnaanataSourceWitnessReconciliation/v0.4'),
  id: z.string().min(1),
  sourceDocumentId: z.string().min(1),
  witnesses: z.array(witnessSchema).min(1),
  locators: z.array(locatorSchema).min(1),
  alignments: z.array(alignmentSchema).default([]),
});

export type SourceWitnessReconciliation = z.infer<typeof SourceWitnessReconciliationSchema>;

const alignmentType = (
  status: SourceWitnessReconciliation['alignments'][number]['status'],
): string => `source-locator-${status}-to`;

const alignmentStanding = (
  status: SourceWitnessReconciliation['alignments'][number]['status'],
): SemanticStanding => {
  switch (status) {
    case 'equivalent':
    case 'variant':
      return 'derived';
    case 'contradicted':
      return 'contradicted';
    case 'unresolved':
      return 'unknown';
  }
};

const assertFreshIds = (
  doc: HIRDocument,
  reconciliation: SourceWitnessReconciliation,
): void => {
  const existing = new Set([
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

  const incoming = [
    ...reconciliation.witnesses.map((item) => item.id),
    ...reconciliation.locators.map((item) => item.id),
    ...reconciliation.alignments.map((item) => item.id),
    ...reconciliation.witnesses.map((item) => `relation:witness:${item.id}`),
    ...reconciliation.locators.flatMap((item) => [
      `relation:locator-witness:${item.id}`,
      `relation:locator-span:${item.id}`,
    ]),
    ...reconciliation.witnesses.map((item) => `provenance:${item.id}`),
    ...reconciliation.locators.map((item) => `provenance:${item.id}`),
    ...reconciliation.alignments.map((item) => `provenance:${item.id}`),
    ...reconciliation.alignments
      .filter((item) => item.status === 'unresolved' || item.status === 'contradicted')
      .map((item) => `uncertainty:${item.id}`),
  ];

  const seen = new Set<string>();
  for (const id of incoming) {
    if (existing.has(id)) throw new Error(`Reconciliation id collides with existing HIR id: ${id}`);
    if (seen.has(id)) throw new Error(`Duplicate reconciliation id: ${id}`);
    seen.add(id);
  }
};

const assertReconciliationReferences = (
  doc: HIRDocument,
  reconciliation: SourceWitnessReconciliation,
): void => {
  const sourceDocument = doc.identities.find((item) => item.id === reconciliation.sourceDocumentId);
  if (!sourceDocument) {
    throw new Error(`Unknown source document: ${reconciliation.sourceDocumentId}`);
  }

  const knownSpanIds = new Set(
    doc.identities.filter((item) => item.kind === 'source-span').map((item) => item.id),
  );
  const witnessIds = new Set(reconciliation.witnesses.map((item) => item.id));
  const locatorIds = new Set(reconciliation.locators.map((item) => item.id));

  for (const locator of reconciliation.locators) {
    if (!knownSpanIds.has(locator.spanId)) {
      throw new Error(`Locator ${locator.id} references unknown source span ${locator.spanId}`);
    }
    if (!witnessIds.has(locator.witnessId)) {
      throw new Error(`Locator ${locator.id} references unknown witness ${locator.witnessId}`);
    }
  }

  const pairKeys = new Set<string>();
  for (const alignment of reconciliation.alignments) {
    if (!locatorIds.has(alignment.fromLocatorId) || !locatorIds.has(alignment.toLocatorId)) {
      throw new Error(`Alignment ${alignment.id} references unknown locator`);
    }
    if (alignment.fromLocatorId === alignment.toLocatorId) {
      throw new Error(`Alignment ${alignment.id} cannot compare a locator with itself`);
    }
    const pairKey = [alignment.fromLocatorId, alignment.toLocatorId].sort().join('::');
    if (pairKeys.has(pairKey)) {
      throw new Error(`Duplicate locator alignment pair: ${pairKey}`);
    }
    pairKeys.add(pairKey);
  }
};

const witnessIdentities = (
  reconciliation: SourceWitnessReconciliation,
): IdentityRef[] =>
  reconciliation.witnesses.map((witness) => ({
    id: witness.id,
    kind: `source-witness-${witness.kind}`,
    label: witness.label,
  }));

const locatorIdentities = (
  reconciliation: SourceWitnessReconciliation,
): IdentityRef[] =>
  reconciliation.locators.map((locator) => ({
    id: locator.id,
    kind: 'source-locator',
    label: locator.locator,
  }));

const reconciliationRelations = (
  reconciliation: SourceWitnessReconciliation,
): RelationRecord[] => [
  ...reconciliation.witnesses.map((witness): RelationRecord => ({
    id: `relation:witness:${witness.id}`,
    from: witness.id,
    type: 'source-witness-of',
    to: reconciliation.sourceDocumentId,
    standing: 'observed',
  })),
  ...reconciliation.locators.flatMap((locator): RelationRecord[] => [
    {
      id: `relation:locator-witness:${locator.id}`,
      from: locator.id,
      type: 'source-locator-in-witness',
      to: locator.witnessId,
      standing: 'observed',
    },
    {
      id: `relation:locator-span:${locator.id}`,
      from: locator.id,
      type: 'source-locator-addresses-span',
      to: locator.spanId,
      standing: locator.standing,
    },
  ]),
  ...reconciliation.alignments.map((alignment): RelationRecord => ({
    id: alignment.id,
    from: alignment.fromLocatorId,
    type: alignmentType(alignment.status),
    to: alignment.toLocatorId,
    standing: alignmentStanding(alignment.status),
  })),
];

const reconciliationProvenance = (
  reconciliation: SourceWitnessReconciliation,
): ProvenanceReceipt[] => {
  const witnessById = new Map(reconciliation.witnesses.map((witness) => [witness.id, witness]));

  return [
    ...reconciliation.witnesses.map((witness): ProvenanceReceipt => ({
      id: `provenance:${witness.id}`,
      target: witness.id,
      source: witness.uri,
      ...(witness.digest !== undefined ? { digest: witness.digest } : {}),
      locator: witness.uri,
      standing: 'observed',
    })),
    ...reconciliation.locators.map((locator): ProvenanceReceipt => {
      const witness = witnessById.get(locator.witnessId);
      if (!witness) throw new Error(`Locator ${locator.id} lost witness ${locator.witnessId}`);
      return {
        id: `provenance:${locator.id}`,
        target: locator.id,
        source: witness.uri,
        ...(locator.digest !== undefined ? { digest: locator.digest } : {}),
        locator: locator.locator,
        standing: locator.standing,
      };
    }),
    ...reconciliation.alignments.map((alignment): ProvenanceReceipt => ({
      id: `provenance:${alignment.id}`,
      target: alignment.id,
      source: `reconciliation://${reconciliation.id}`,
      locator: alignment.basis,
      standing: alignmentStanding(alignment.status),
    })),
  ];
};

const reconciliationUncertainty = (
  reconciliation: SourceWitnessReconciliation,
): UncertaintyRecord[] =>
  reconciliation.alignments.flatMap((alignment): UncertaintyRecord[] => {
    if (alignment.status === 'unresolved') {
      return [{
        id: `uncertainty:${alignment.id}`,
        target: alignment.id,
        kind: 'unknown',
        note: alignment.basis,
      }];
    }
    if (alignment.status === 'contradicted') {
      return [{
        id: `uncertainty:${alignment.id}`,
        target: alignment.id,
        kind: 'contradicted',
        note: alignment.basis,
      }];
    }
    return [];
  });

/**
 * Append source-witness reconciliation onto an existing HIR document.
 *
 * Reconciliation never rewrites the original intake, source claim standing,
 * span identity or authority. Equivalent locators remain distinct identities
 * connected by an explicit derived relationship.
 */
export const applySourceWitnessReconciliation = (
  doc: HIRDocument,
  input: unknown,
): HIRDocument => {
  const reconciliation = SourceWitnessReconciliationSchema.parse(input);
  assertFreshIds(doc, reconciliation);
  assertReconciliationReferences(doc, reconciliation);

  const next: HIRDocument = {
    ...doc,
    identities: [
      ...doc.identities,
      ...witnessIdentities(reconciliation),
      ...locatorIdentities(reconciliation),
    ],
    relations: [
      ...doc.relations,
      ...reconciliationRelations(reconciliation),
    ],
    provenance: [
      ...doc.provenance,
      ...reconciliationProvenance(reconciliation),
    ],
    uncertainty: [
      ...doc.uncertainty,
      ...reconciliationUncertainty(reconciliation),
    ],
  };

  const checked = validateHIR(next);
  if (!checked.ok) {
    throw new Error(
      `Invalid source-witness reconciliation: ${checked.issues
        .map((issue) => `${issue.path}:${issue.code}`)
        .join(', ')}`,
    );
  }

  return next;
};
