import { describe, expect, test } from 'bun:test';
import {
  applyStatePatch,
  recordStateTransition,
  stateTransitionFindings,
  stateValueDelta,
} from '../../src/lib/holonata/state-transition';
import {
  addIdentity,
  addState,
  createHIR,
} from '../../src/lib/holonata/hir';

const specimen = () => {
  let doc = createHIR('transition-specimen');
  doc = addIdentity(doc, { id: 'identity:actor', kind: 'agent' });
  doc = addIdentity(doc, { id: 'identity:subject', kind: 'entity' });
  doc = addState(doc, {
    id: 'state:before',
    subject: 'identity:subject',
    phase: 'before',
    values: {
      open: false,
      count: 1,
      stale: 'remove-me',
    },
    standing: 'observed',
  });
  return doc;
};

describe('HOLNAANATA state transition operator', () => {
  test('records before -> event -> after without rewriting the input state', () => {
    const doc = specimen();
    const before = JSON.stringify(doc);

    const result = recordStateTransition(doc, {
      id: 'event:open',
      type: 'door.opened',
      actorRef: 'identity:actor',
      subjectRef: 'identity:subject',
      inputStateRef: 'state:before',
      outputStateId: 'state:after',
      patch: {
        set: {
          open: true,
          count: 2,
          note: 'changed',
        },
        unset: ['stale'],
      },
      eventStanding: 'observed',
      provenanceId: 'prov:event-open',
      provenanceSource: 'fixture://event-open',
    });

    expect(JSON.stringify(doc)).toBe(before);
    expect(result.inputState.values).toEqual({
      open: false,
      count: 1,
      stale: 'remove-me',
    });
    expect(result.outputState.values).toEqual({
      open: true,
      count: 2,
      note: 'changed',
    });
    expect(result.event.inputState).toBe('state:before');
    expect(result.event.outputState).toBe('state:after');
    expect(result.delta).toEqual([
      { key: 'count', before: 1, after: 2, kind: 'changed' },
      { key: 'note', before: undefined, after: 'changed', kind: 'added' },
      { key: 'open', before: false, after: true, kind: 'changed' },
      { key: 'stale', before: 'remove-me', after: undefined, kind: 'removed' },
    ]);
    expect(result.authorityGranted).toBe(false);
    expect(result.permissionInferred).toBe(false);
    expect(result.externalExecutionClaimed).toBe(false);
  });

  test('patch application is immutable', () => {
    const source = { a: 1, b: 2 };
    const next = applyStatePatch(source, {
      set: { a: 3, c: 4 },
      unset: ['b'],
    });

    expect(source).toEqual({ a: 1, b: 2 });
    expect(next).toEqual({ a: 3, c: 4 });
  });

  test('delta reports only semantic value changes', () => {
    expect(
      stateValueDelta(
        { a: 1, b: { x: true }, c: 'gone' },
        { a: 1, b: { x: false }, d: null },
      ),
    ).toEqual([
      {
        key: 'b',
        before: { x: true },
        after: { x: false },
        kind: 'changed',
      },
      {
        key: 'c',
        before: 'gone',
        after: undefined,
        kind: 'removed',
      },
      {
        key: 'd',
        before: undefined,
        after: null,
        kind: 'added',
      },
    ]);
  });

  test('subject mismatch fails before recording', () => {
    let doc = specimen();
    doc = addIdentity(doc, { id: 'identity:other', kind: 'entity' });

    const findings = stateTransitionFindings(doc, {
      id: 'event:x',
      type: 'x',
      actorRef: 'identity:actor',
      subjectRef: 'identity:other',
      inputStateRef: 'state:before',
      outputStateId: 'state:after',
      patch: {},
      eventStanding: 'declared',
      provenanceId: 'prov:x',
      provenanceSource: 'fixture://x',
    });

    expect(findings).toContain(
      'input state subject identity:subject does not match transition subject identity:other',
    );
  });

  test('set and unset cannot target the same semantic key', () => {
    const findings = stateTransitionFindings(specimen(), {
      id: 'event:x',
      type: 'x',
      actorRef: 'identity:actor',
      subjectRef: 'identity:subject',
      inputStateRef: 'state:before',
      outputStateId: 'state:after',
      patch: {
        set: { open: true },
        unset: ['open'],
      },
      eventStanding: 'declared',
      provenanceId: 'prov:x',
      provenanceSource: 'fixture://x',
    });

    expect(findings).toContain(
      'patch key cannot be both set and unset: open',
    );
  });

  test('duplicate semantic identities fail closed', () => {
    const doc = specimen();
    expect(() =>
      recordStateTransition(doc, {
        id: 'state:before',
        type: 'x',
        actorRef: 'identity:actor',
        subjectRef: 'identity:subject',
        inputStateRef: 'state:before',
        outputStateId: 'state:after',
        patch: {},
        eventStanding: 'observed',
        provenanceId: 'prov:x',
        provenanceSource: 'fixture://x',
      }),
    ).toThrow('event id already exists');
  });

  test('recording an observed event does not infer it was authorised', () => {
    const result = recordStateTransition(specimen(), {
      id: 'event:unauthorised-observed',
      type: 'state.changed',
      actorRef: 'identity:actor',
      subjectRef: 'identity:subject',
      inputStateRef: 'state:before',
      outputStateId: 'state:after',
      patch: { set: { open: true } },
      eventStanding: 'observed',
      provenanceId: 'prov:observed',
      provenanceSource: 'fixture://observed',
    });

    expect(result.event.standing).toBe('observed');
    expect(result.permissionInferred).toBe(false);
    expect(result.authorityGranted).toBe(false);
  });
});
