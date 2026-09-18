import {
  addEvent,
  addProvenance,
  addState,
  validateHIR,
} from './hir';
import type {
  EventRecord,
  HIRDocument,
  JsonValue,
  SemanticStanding,
  StateRecord,
} from './types';

export const HOLNAANATA_STATE_TRANSITION_CONTRACT =
  'HolnaanataStateTransition/v1.2' as const;

export interface StatePatch {
  set?: Readonly<Record<string, JsonValue>>;
  unset?: readonly string[];
}

export interface StateTransitionSpec {
  id: string;
  type: string;
  actorRef?: string;
  subjectRef: string;
  inputStateRef: string;
  outputStateId: string;
  patch: StatePatch;
  eventStanding: SemanticStanding;
  stateStanding?: SemanticStanding;
  provenanceId: string;
  provenanceSource: string;
}

export interface StateValueDelta {
  key: string;
  before: JsonValue | undefined;
  after: JsonValue | undefined;
  kind: 'added' | 'changed' | 'removed';
}

export interface RecordedStateTransition {
  contract: typeof HOLNAANATA_STATE_TRANSITION_CONTRACT;
  document: HIRDocument;
  event: EventRecord;
  inputState: StateRecord;
  outputState: StateRecord;
  delta: readonly StateValueDelta[];
  authorityGranted: false;
  permissionInferred: false;
  externalExecutionClaimed: false;
}

const hasOwn = (record: Record<string, JsonValue>, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(record, key);

const valueKey = (value: JsonValue | undefined): string =>
  value === undefined ? '__undefined__' : JSON.stringify(value);

export function stateTransitionFindings(
  doc: HIRDocument,
  spec: StateTransitionSpec,
): string[] {
  const findings: string[] = [];
  const knownIds = new Set([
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

  if (!spec.id) findings.push('event id is required');
  if (!spec.type) findings.push('event type is required');
  if (!spec.subjectRef) findings.push('subjectRef is required');
  if (!spec.inputStateRef) findings.push('inputStateRef is required');
  if (!spec.outputStateId) findings.push('outputStateId is required');
  if (!spec.provenanceId) findings.push('provenanceId is required');
  if (!spec.provenanceSource) findings.push('provenanceSource is required');

  if (knownIds.has(spec.id)) findings.push(`event id already exists: ${spec.id}`);
  if (knownIds.has(spec.outputStateId)) {
    findings.push(`output state id already exists: ${spec.outputStateId}`);
  }
  if (knownIds.has(spec.provenanceId)) {
    findings.push(`provenance id already exists: ${spec.provenanceId}`);
  }

  const input = doc.states.find((state) => state.id === spec.inputStateRef);
  if (!input) {
    findings.push(`input state not found: ${spec.inputStateRef}`);
  } else if (input.subject !== spec.subjectRef) {
    findings.push(
      `input state subject ${input.subject} does not match transition subject ${spec.subjectRef}`,
    );
  }

  if (!knownIds.has(spec.subjectRef)) {
    findings.push(`unknown subjectRef: ${spec.subjectRef}`);
  }
  if (spec.actorRef && !knownIds.has(spec.actorRef)) {
    findings.push(`unknown actorRef: ${spec.actorRef}`);
  }

  const unset = spec.patch.unset ?? [];
  const duplicateUnset = unset.filter(
    (key, index) => unset.indexOf(key) !== index,
  );
  for (const key of [...new Set(duplicateUnset)]) {
    findings.push(`duplicate unset key: ${key}`);
  }

  const setKeys = new Set(Object.keys(spec.patch.set ?? {}));
  for (const key of unset) {
    if (setKeys.has(key)) {
      findings.push(`patch key cannot be both set and unset: ${key}`);
    }
  }

  return findings;
}

export function applyStatePatch(
  values: Readonly<Record<string, JsonValue>>,
  patch: StatePatch,
): Record<string, JsonValue> {
  const next: Record<string, JsonValue> = { ...values };

  for (const key of patch.unset ?? []) {
    delete next[key];
  }

  for (const [key, value] of Object.entries(patch.set ?? {})) {
    next[key] = value;
  }

  return next;
}

export function stateValueDelta(
  before: Readonly<Record<string, JsonValue>>,
  after: Readonly<Record<string, JsonValue>>,
): StateValueDelta[] {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  const delta: StateValueDelta[] = [];

  for (const key of keys) {
    const beforeHas = hasOwn(before as Record<string, JsonValue>, key);
    const afterHas = hasOwn(after as Record<string, JsonValue>, key);
    const beforeValue = beforeHas ? before[key] : undefined;
    const afterValue = afterHas ? after[key] : undefined;

    if (!beforeHas && afterHas) {
      delta.push({ key, before: undefined, after: afterValue, kind: 'added' });
      continue;
    }
    if (beforeHas && !afterHas) {
      delta.push({ key, before: beforeValue, after: undefined, kind: 'removed' });
      continue;
    }
    if (valueKey(beforeValue) !== valueKey(afterValue)) {
      delta.push({ key, before: beforeValue, after: afterValue, kind: 'changed' });
    }
  }

  return delta;
}

/**
 * Record a semantic state transition in HIR.
 *
 * This function updates the model document only. It does not execute the event
 * in an external system, infer that the actor had permission, or grant
 * authority. Occurrence standing is supplied by the caller and remains visible.
 */
export function recordStateTransition(
  doc: HIRDocument,
  spec: StateTransitionSpec,
): RecordedStateTransition {
  const findings = stateTransitionFindings(doc, spec);
  if (findings.length > 0) {
    throw new Error(`Invalid state transition: ${findings.join(', ')}`);
  }

  const inputState = doc.states.find(
    (state) => state.id === spec.inputStateRef,
  )!;
  const outputState: StateRecord = {
    id: spec.outputStateId,
    subject: spec.subjectRef,
    phase: 'after',
    values: applyStatePatch(inputState.values, spec.patch),
    standing: spec.stateStanding ?? spec.eventStanding,
  };

  const event: EventRecord = {
    id: spec.id,
    type: spec.type,
    ...(spec.actorRef ? { actor: spec.actorRef } : {}),
    subject: spec.subjectRef,
    inputState: inputState.id,
    outputState: outputState.id,
    standing: spec.eventStanding,
  };

  let next = addState(doc, outputState);
  next = addEvent(next, event);
  next = addProvenance(next, {
    id: spec.provenanceId,
    target: event.id,
    source: spec.provenanceSource,
    standing: spec.eventStanding,
  });

  const validation = validateHIR(next);
  if (!validation.ok) {
    throw new Error(
      `State transition produced invalid HIR: ${validation.issues
        .map((issue) => `${issue.path}:${issue.code}`)
        .join(', ')}`,
    );
  }

  return {
    contract: HOLNAANATA_STATE_TRANSITION_CONTRACT,
    document: next,
    event,
    inputState,
    outputState,
    delta: stateValueDelta(inputState.values, outputState.values),
    authorityGranted: false,
    permissionInferred: false,
    externalExecutionClaimed: false,
  };
}
