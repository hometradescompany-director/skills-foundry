import {
  addAuthority,
  addEvent,
  addIdentity,
  addObservation,
  addProjection,
  addProvenance,
  addRelation,
  addState,
  addTime,
  addUncertainty,
  createHIR,
} from './hir';
import {
  recordHolonFission,
  recordHolonFusion,
} from './holon-transformation';
import type {
  HIRDocument,
  IdentityRef,
  JsonValue,
  SemanticStanding,
} from './types';

export interface TransitionSeed {
  id: string;
  actorId: string;
  actorKind?: string;
  subjectId: string;
  subjectKind?: string;
  eventType: string;
  before: Record<string, JsonValue>;
  after: Record<string, JsonValue>;
  relationship?: string;
  at?: string;
  capability?: string;
  authorityEffect?: 'allow' | 'deny' | 'require';
  observerId?: string;
  observationChannel?: string;
  provenanceSource?: string;
  provenanceDigest?: string;
  uncertainty?: 'unknown' | 'missing' | 'contradicted' | 'absent' | 'forbidden' | 'estimated';
  uncertaintyNote?: string;
  tone?: string;
  genre?: string;
  standing?: SemanticStanding;
}

export interface HolonIdentitySeed {
  id: string;
  kind?: string;
  label?: string;
}

export interface FusionSeed {
  id: string;
  sources: readonly HolonIdentitySeed[];
  output: HolonIdentitySeed;
  actor?: HolonIdentitySeed;
  at: string;
  provenanceSource: string;
  declaredLoss?: readonly string[];
  standing?: SemanticStanding;
}

export interface FissionSeed {
  id: string;
  source: HolonIdentitySeed;
  outputs: readonly HolonIdentitySeed[];
  actor?: HolonIdentitySeed;
  at: string;
  provenanceSource: string;
  declaredLoss?: readonly string[];
  standing?: SemanticStanding;
}

const identityId = (id: string): string => `identity:${id}`;

const identityRef = (seed: HolonIdentitySeed): IdentityRef => ({
  id: identityId(seed.id),
  ...(seed.kind ? { kind: seed.kind } : {}),
  ...(seed.label !== undefined ? { label: seed.label } : {}),
});

const addIdentityOnce = (
  doc: HIRDocument,
  identity: IdentityRef,
): HIRDocument =>
  doc.identities.some((item) => item.id === identity.id)
    ? doc
    : addIdentity(doc, identity);

/** Standard-library adapter from a causal trajectory into a complete HIR transition envelope. */
export const transition = (seed: TransitionSeed): HIRDocument => {
  const standing = seed.standing ?? 'declared';
  const actor = `identity:${seed.actorId}`;
  const subject = seed.subjectId === seed.actorId ? actor : `identity:${seed.subjectId}`;
  const before = `state:${seed.id}:before`;
  const after = `state:${seed.id}:after`;
  const event = `event:${seed.id}`;

  let doc = createHIR(`transition:${seed.id}`);
  doc = addIdentity(doc, { id: actor, ...(seed.actorKind ? { kind: seed.actorKind } : {}) });
  if (subject !== actor) doc = addIdentity(doc, { id: subject, ...(seed.subjectKind ? { kind: seed.subjectKind } : {}) });
  doc = addState(doc, { id: before, subject, phase: 'before', values: seed.before, standing });
  doc = addState(doc, { id: after, subject, phase: 'after', values: seed.after, standing });
  doc = addEvent(doc, {
    id: event,
    type: seed.eventType,
    actor,
    subject,
    inputState: before,
    outputState: after,
    standing,
  });

  if (seed.relationship) {
    doc = addRelation(doc, {
      id: `relation:${seed.id}`,
      from: actor,
      type: seed.relationship,
      to: subject,
      standing,
    });
  }
  if (seed.at) doc = addTime(doc, { id: `time:${seed.id}`, event, at: seed.at });
  if (seed.capability) {
    doc = addAuthority(doc, {
      id: `authority:${seed.id}`,
      actor,
      capability: seed.capability,
      effect: seed.authorityEffect ?? 'require',
    });
  }
  if (seed.observerId && seed.observationChannel) {
    const observer = `identity:${seed.observerId}`;
    if (!doc.identities.some((x) => x.id === observer)) doc = addIdentity(doc, { id: observer, kind: 'observer' });
    doc = addObservation(doc, {
      id: `observation:${seed.id}`,
      observer,
      target: event,
      channel: seed.observationChannel,
      standing: 'observed',
    });
  }
  if (seed.provenanceSource) {
    doc = addProvenance(doc, {
      id: `provenance:${seed.id}`,
      target: event,
      source: seed.provenanceSource,
      ...(seed.provenanceDigest ? { digest: seed.provenanceDigest } : {}),
      standing,
    });
  }
  if (seed.uncertainty) {
    doc = addUncertainty(doc, {
      id: `uncertainty:${seed.id}`,
      target: event,
      kind: seed.uncertainty,
      ...(seed.uncertaintyNote ? { note: seed.uncertaintyNote } : {}),
    });
  }
  if (seed.tone || seed.genre) {
    doc = addProjection(doc, {
      id: `projection:${seed.id}`,
      target: event,
      ...(seed.tone ? { tone: seed.tone } : {}),
      ...(seed.genre ? { genre: seed.genre } : {}),
    });
  }
  return doc;
};

/**
 * HSL constructor for an explicit many -> one holonic transformation.
 *
 * Sources remain distinct canonical identities. The output is a higher-order
 * identity with attributable fusion lineage, not an identity merge.
 */
export const fusion = (seed: FusionSeed): HIRDocument => {
  const standing = seed.standing ?? 'declared';
  const eventId = `event:${seed.id}`;
  let doc = createHIR(`fusion:${seed.id}`);

  for (const source of seed.sources) {
    doc = addIdentityOnce(doc, identityRef(source));
  }
  if (seed.actor) {
    doc = addIdentityOnce(doc, identityRef(seed.actor));
  }

  return recordHolonFusion(doc, {
    id: eventId,
    ...(seed.actor ? { actorRef: identityId(seed.actor.id) } : {}),
    at: seed.at,
    standing,
    provenanceId: `provenance:${seed.id}`,
    provenanceSource: seed.provenanceSource,
    declaredLoss: seed.declaredLoss ?? [],
    sourceRefs: seed.sources.map((source) => identityId(source.id)),
    output: {
      mode: 'create',
      identity: identityRef(seed.output),
    },
  }).document;
};

/**
 * HSL constructor for an explicit one -> many holonic transformation.
 *
 * The source remains addressable in history. Outputs become distinct
 * identities with attributable fission lineage; no state or authority is
 * silently partitioned across them.
 */
export const fission = (seed: FissionSeed): HIRDocument => {
  const standing = seed.standing ?? 'declared';
  const eventId = `event:${seed.id}`;
  let doc = createHIR(`fission:${seed.id}`);

  doc = addIdentityOnce(doc, identityRef(seed.source));
  if (seed.actor) {
    doc = addIdentityOnce(doc, identityRef(seed.actor));
  }

  return recordHolonFission(doc, {
    id: eventId,
    ...(seed.actor ? { actorRef: identityId(seed.actor.id) } : {}),
    at: seed.at,
    standing,
    provenanceId: `provenance:${seed.id}`,
    provenanceSource: seed.provenanceSource,
    declaredLoss: seed.declaredLoss ?? [],
    sourceRef: identityId(seed.source.id),
    outputs: seed.outputs.map((output) => ({
      mode: 'create' as const,
      identity: identityRef(output),
    })),
  }).document;
};

/** Typed absence is data, not a silent missing field. */
export const typedAbsence = (
  doc: HIRDocument,
  id: string,
  target: string,
  kind: 'unknown' | 'missing' | 'contradicted' | 'absent' | 'forbidden',
  note?: string,
): HIRDocument => addUncertainty(doc, { id, target, kind, ...(note ? { note } : {}) });

/** Presentation belongs outside canonical state. */
export const projection = (
  doc: HIRDocument,
  id: string,
  target: string,
  options: { renderer?: string; tone?: string; genre?: string; audience?: string; medium?: string },
): HIRDocument => addProjection(doc, { id, target, ...options });

export const HSL = Object.freeze({
  transition,
  fusion,
  fission,
  typedAbsence,
  projection,
});
