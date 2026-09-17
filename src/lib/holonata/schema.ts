import { z } from 'zod';
import { validateHIR } from './hir';
import type { HIRDocument, JsonValue, ValidationResult } from './types';

export const JsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
    z.array(JsonValueSchema),
    z.record(JsonValueSchema),
  ]),
);

export const SemanticStandingSchema = z.enum([
  'observed',
  'declared',
  'derived',
  'hypothesis',
  'unknown',
  'contradicted',
  'absent',
  'forbidden',
]);

export const IdentityRefSchema = z.object({
  id: z.string().trim().min(1),
  kind: z.string().trim().min(1).optional(),
  label: z.string().optional(),
}).strict();

export const StateRecordSchema = z.object({
  id: z.string().trim().min(1),
  subject: z.string().trim().min(1),
  phase: z.enum(['before', 'after', 'snapshot']),
  values: z.record(JsonValueSchema),
  standing: SemanticStandingSchema.optional(),
}).strict();

export const EventRecordSchema = z.object({
  id: z.string().trim().min(1),
  type: z.string().trim().min(1),
  actor: z.string().trim().min(1).optional(),
  subject: z.string().trim().min(1).optional(),
  inputState: z.string().trim().min(1).optional(),
  outputState: z.string().trim().min(1).optional(),
  payload: z.record(JsonValueSchema).optional(),
  standing: SemanticStandingSchema.optional(),
}).strict();

export const RelationRecordSchema = z.object({
  id: z.string().trim().min(1),
  from: z.string().trim().min(1),
  type: z.string().trim().min(1),
  to: z.string().trim().min(1),
  standing: SemanticStandingSchema.optional(),
}).strict();

export const TemporalAnchorSchema = z.object({
  id: z.string().trim().min(1),
  event: z.string().trim().min(1).optional(),
  sequence: z.number().int().finite().optional(),
  at: z.string().trim().min(1).optional(),
  validFrom: z.string().trim().min(1).optional(),
  validTo: z.string().trim().min(1).optional(),
  clock: z.string().trim().min(1).optional(),
}).strict();

export const AuthorityEnvelopeSchema = z.object({
  id: z.string().trim().min(1),
  actor: z.string().trim().min(1),
  capability: z.string().trim().min(1),
  scope: z.string().optional(),
  effect: z.enum(['allow', 'deny', 'require']),
  source: z.string().optional(),
  expiresAt: z.string().trim().min(1).optional(),
}).strict();

export const ObservationRecordSchema = z.object({
  id: z.string().trim().min(1),
  observer: z.string().trim().min(1),
  target: z.string().trim().min(1),
  channel: z.string().trim().min(1),
  value: JsonValueSchema.optional(),
  standing: SemanticStandingSchema.optional(),
}).strict();

export const ProvenanceReceiptSchema = z.object({
  id: z.string().trim().min(1),
  target: z.string().trim().min(1),
  source: z.string().trim().min(1),
  digest: z.string().trim().min(1).optional(),
  locator: z.string().trim().min(1).optional(),
  standing: SemanticStandingSchema.optional(),
}).strict();

export const UncertaintyRecordSchema = z.object({
  id: z.string().trim().min(1),
  target: z.string().trim().min(1),
  kind: z.enum(['unknown', 'missing', 'contradicted', 'absent', 'forbidden', 'estimated']),
  note: z.string().optional(),
  confidence: z.number().finite().min(0).max(1).optional(),
}).strict();

export const ProjectionAffordanceSchema = z.object({
  id: z.string().trim().min(1),
  target: z.string().trim().min(1),
  renderer: z.string().optional(),
  tone: z.string().optional(),
  genre: z.string().optional(),
  audience: z.string().optional(),
  medium: z.string().optional(),
}).strict();

export const HIRDocumentSchema = z.object({
  hir: z.literal('0.1'),
  id: z.string().trim().min(1),
  identities: z.array(IdentityRefSchema),
  states: z.array(StateRecordSchema),
  events: z.array(EventRecordSchema),
  relations: z.array(RelationRecordSchema),
  time: z.array(TemporalAnchorSchema),
  authority: z.array(AuthorityEnvelopeSchema),
  observations: z.array(ObservationRecordSchema),
  provenance: z.array(ProvenanceReceiptSchema),
  uncertainty: z.array(UncertaintyRecordSchema),
  projections: z.array(ProjectionAffordanceSchema),
  metadata: z.record(JsonValueSchema).optional(),
}).strict();

const semanticError = (result: ValidationResult): Error =>
  new Error(`HIR semantic validation failed: ${result.issues.map((x) => `${x.path}:${x.code}`).join(', ')}`);

/** Runtime parse plus semantic-reference validation. Types alone are not a trust boundary. */
export const parseHIRDocument = (value: unknown): HIRDocument => {
  const parsed = HIRDocumentSchema.parse(value) as HIRDocument;
  const semantic = validateHIR(parsed);
  if (!semantic.ok) throw semanticError(semantic);
  return parsed;
};

export const safeParseHIRDocument = (
  value: unknown,
): { success: true; data: HIRDocument } | { success: false; error: Error } => {
  try {
    return { success: true, data: parseHIRDocument(value) };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error : new Error(String(error)) };
  }
};
