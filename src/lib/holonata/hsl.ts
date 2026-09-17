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
import type { HIRDocument, JsonValue, SemanticStanding } from './types';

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

export const HSL = Object.freeze({ transition, typedAbsence, projection });
