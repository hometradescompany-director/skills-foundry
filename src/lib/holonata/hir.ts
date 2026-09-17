import type {
  AuthorityEnvelope,
  EventRecord,
  HIRDocument,
  IdentityRef,
  ObservationRecord,
  ProjectionAffordance,
  ProvenanceReceipt,
  RelationRecord,
  StateRecord,
  TemporalAnchor,
  UncertaintyRecord,
  ValidationIssue,
  ValidationResult,
} from './types';

const duplicateIds = (items: Array<{ id: string }>, path: string): ValidationIssue[] => {
  const seen = new Set<string>();
  const issues: ValidationIssue[] = [];
  for (const item of items) {
    if (!item.id.trim()) issues.push({ code: 'empty-id', path, message: 'Identifiers must be non-empty.' });
    if (seen.has(item.id)) issues.push({ code: 'duplicate-id', path, message: `Duplicate id: ${item.id}` });
    seen.add(item.id);
  }
  return issues;
};

const collectKnownIds = (doc: HIRDocument): Set<string> =>
  new Set([
    ...doc.identities.map((x) => x.id),
    ...doc.states.map((x) => x.id),
    ...doc.events.map((x) => x.id),
    ...doc.relations.map((x) => x.id),
    ...doc.time.map((x) => x.id),
    ...doc.authority.map((x) => x.id),
    ...doc.observations.map((x) => x.id),
    ...doc.provenance.map((x) => x.id),
    ...doc.uncertainty.map((x) => x.id),
    ...doc.projections.map((x) => x.id),
  ]);

const referenceIssue = (known: Set<string>, value: string | undefined, path: string): ValidationIssue[] => {
  if (!value || known.has(value)) return [];
  return [{ code: 'unknown-reference', path, message: `Unknown semantic reference: ${value}` }];
};

export const createHIR = (id: string): HIRDocument => ({
  hir: '0.1',
  id,
  identities: [],
  states: [],
  events: [],
  relations: [],
  time: [],
  authority: [],
  observations: [],
  provenance: [],
  uncertainty: [],
  projections: [],
});

export const validateHIR = (doc: HIRDocument): ValidationResult => {
  const issues: ValidationIssue[] = [];
  if (doc.hir !== '0.1') issues.push({ code: 'unsupported-version', path: 'hir', message: `Unsupported HIR version: ${doc.hir}` });
  if (!doc.id.trim()) issues.push({ code: 'empty-document-id', path: 'id', message: 'HIR document id must be non-empty.' });

  const groups: Array<[string, Array<{ id: string }>]> = [
    ['identities', doc.identities],
    ['states', doc.states],
    ['events', doc.events],
    ['relations', doc.relations],
    ['time', doc.time],
    ['authority', doc.authority],
    ['observations', doc.observations],
    ['provenance', doc.provenance],
    ['uncertainty', doc.uncertainty],
    ['projections', doc.projections],
  ];
  for (const [path, items] of groups) issues.push(...duplicateIds(items, path));

  const globalIds = collectKnownIds(doc);
  if (globalIds.size !== groups.reduce((sum, [, items]) => sum + items.length, 0)) {
    issues.push({ code: 'cross-kind-id-collision', path: '$', message: 'Semantic ids must be globally unique within one HIR document.' });
  }

  for (const state of doc.states) issues.push(...referenceIssue(globalIds, state.subject, `states.${state.id}.subject`));
  for (const event of doc.events) {
    issues.push(...referenceIssue(globalIds, event.actor, `events.${event.id}.actor`));
    issues.push(...referenceIssue(globalIds, event.subject, `events.${event.id}.subject`));
    issues.push(...referenceIssue(globalIds, event.inputState, `events.${event.id}.inputState`));
    issues.push(...referenceIssue(globalIds, event.outputState, `events.${event.id}.outputState`));
  }
  for (const relation of doc.relations) {
    issues.push(...referenceIssue(globalIds, relation.from, `relations.${relation.id}.from`));
    issues.push(...referenceIssue(globalIds, relation.to, `relations.${relation.id}.to`));
  }
  for (const anchor of doc.time) issues.push(...referenceIssue(globalIds, anchor.event, `time.${anchor.id}.event`));
  for (const authority of doc.authority) {
    issues.push(...referenceIssue(globalIds, authority.actor, `authority.${authority.id}.actor`));
    issues.push(...referenceIssue(globalIds, authority.source, `authority.${authority.id}.source`));
  }
  for (const observation of doc.observations) {
    issues.push(...referenceIssue(globalIds, observation.observer, `observations.${observation.id}.observer`));
    issues.push(...referenceIssue(globalIds, observation.target, `observations.${observation.id}.target`));
  }
  for (const receipt of doc.provenance) issues.push(...referenceIssue(globalIds, receipt.target, `provenance.${receipt.id}.target`));
  for (const uncertainty of doc.uncertainty) issues.push(...referenceIssue(globalIds, uncertainty.target, `uncertainty.${uncertainty.id}.target`));
  for (const projection of doc.projections) issues.push(...referenceIssue(globalIds, projection.target, `projections.${projection.id}.target`));

  return { ok: issues.length === 0, issues };
};

export const addIdentity = (doc: HIRDocument, item: IdentityRef): HIRDocument => ({ ...doc, identities: [...doc.identities, item] });
export const addState = (doc: HIRDocument, item: StateRecord): HIRDocument => ({ ...doc, states: [...doc.states, item] });
export const addEvent = (doc: HIRDocument, item: EventRecord): HIRDocument => ({ ...doc, events: [...doc.events, item] });
export const addRelation = (doc: HIRDocument, item: RelationRecord): HIRDocument => ({ ...doc, relations: [...doc.relations, item] });
export const addTime = (doc: HIRDocument, item: TemporalAnchor): HIRDocument => ({ ...doc, time: [...doc.time, item] });
export const addAuthority = (doc: HIRDocument, item: AuthorityEnvelope): HIRDocument => ({ ...doc, authority: [...doc.authority, item] });
export const addObservation = (doc: HIRDocument, item: ObservationRecord): HIRDocument => ({ ...doc, observations: [...doc.observations, item] });
export const addProvenance = (doc: HIRDocument, item: ProvenanceReceipt): HIRDocument => ({ ...doc, provenance: [...doc.provenance, item] });
export const addUncertainty = (doc: HIRDocument, item: UncertaintyRecord): HIRDocument => ({ ...doc, uncertainty: [...doc.uncertainty, item] });
export const addProjection = (doc: HIRDocument, item: ProjectionAffordance): HIRDocument => ({ ...doc, projections: [...doc.projections, item] });
