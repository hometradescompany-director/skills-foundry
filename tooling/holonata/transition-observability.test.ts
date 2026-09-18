import { describe, expect, test } from 'bun:test';
import {
  compareModeledToObservedTransition,
  recordTransitionObservation,
  transitionExpectationFindings,
  transitionObservationFindings,
  type TransitionExpectation,
  type TransitionObservation,
} from '../../src/lib/holonata/transition-observability';

const expectation = (): TransitionExpectation => ({
  id: 'expectation:door-open',
  subjectRef: 'identity:door',
  inputStateRef: 'state:door-closed',
  expectedEventType: 'door.opened',
  expectedDelta: [
    {
      key: 'open',
      before: false,
      after: true,
      kind: 'changed',
    },
  ],
  provenanceRef: 'prov:door-model',
});

const observation = (): TransitionObservation => ({
  id: 'observation:door-open',
  transitionEventRef: 'event:door-open',
  subjectRef: 'identity:door',
  inputStateRef: 'state:door-closed',
  outputStateRef: 'state:door-open',
  eventType: 'door.opened',
  startedAt: '2026-09-19T03:00:00Z',
  finishedAt: '2026-09-19T03:00:02Z',
  outcome: 'completed',
  standing: 'observed',
  evidenceRef: 'evidence:sensor-1',
  provenanceRef: 'prov:sensor-1',
  delta: [
    {
      key: 'open',
      before: false,
      after: true,
      kind: 'changed',
    },
  ],
});

describe('HOLNAANATA transition observability', () => {
  test('records measured duration without inferring authority, success or consciousness', () => {
    const receipt = recordTransitionObservation(observation());

    expect(receipt.durationMilliseconds).toBe(2000);
    expect(receipt.occurrenceEvidenced).toBe(true);
    expect(receipt.outcomePreserved).toBe(true);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.successInferred).toBe(false);
    expect(receipt.consciousnessClaimed).toBe(false);
    expect(receipt.hiddenStateInferred).toBe(false);
  });

  test('rejects negative duration', () => {
    const bad = {
      ...observation(),
      finishedAt: '2026-09-19T02:59:59Z',
    };

    expect(transitionObservationFindings(bad)).toContain(
      'finishedAt cannot precede startedAt',
    );
  });

  test('matches declared model effects while retaining unexpected observed effects', () => {
    const observed = observation();
    observed.delta = [
      ...observed.delta,
      {
        key: 'sound',
        before: 'quiet',
        after: 'click',
        kind: 'changed',
      },
    ];

    const comparison = compareModeledToObservedTransition(
      expectation(),
      observed,
    );

    expect(comparison.standing).toBe('matched');
    expect(comparison.matchedKeys).toEqual(['open']);
    expect(comparison.unexpectedObservedKeys).toEqual(['sound']);
    expect(comparison.completeModelClaimed).toBe(false);
    expect(comparison.causalProofClaimed).toBe(false);
  });

  test('reports partial match when expected effects are absent from the observed delta', () => {
    const model = expectation();
    model.expectedDelta = [
      ...model.expectedDelta,
      {
        key: 'latched',
        before: true,
        after: false,
        kind: 'changed',
      },
    ];

    const comparison = compareModeledToObservedTransition(
      model,
      observation(),
    );

    expect(comparison.standing).toBe('partial');
    expect(comparison.matchedKeys).toEqual(['open']);
    expect(comparison.missingExpectedKeys).toEqual(['latched']);
  });

  test('reports divergence when an observed value contradicts the modeled value', () => {
    const observed = observation();
    observed.delta = [
      {
        key: 'open',
        before: false,
        after: false,
        kind: 'changed',
      },
    ];

    expect(transitionObservationFindings(observed)).toContain(
      'observation:door-open: changed delta open must change semantic value',
    );

    observed.delta = [
      {
        key: 'open',
        before: false,
        after: 'jammed',
        kind: 'changed',
      },
    ];

    const comparison = compareModeledToObservedTransition(
      expectation(),
      observed,
    );

    expect(comparison.standing).toBe('diverged');
    expect(comparison.contradictedKeys).toEqual(['open']);
    expect(comparison.causalProofClaimed).toBe(false);
  });

  test('declared or unknown telemetry cannot masquerade as observed comparison evidence', () => {
    const declared = {
      ...observation(),
      standing: 'declared' as const,
    };

    const comparison = compareModeledToObservedTransition(
      expectation(),
      declared,
    );

    expect(comparison.standing).toBe('unresolved');
    expect(recordTransitionObservation(declared).occurrenceEvidenced).toBe(
      false,
    );
  });

  test('event type mismatch is divergence only when the expectation constrained event type', () => {
    const observed = {
      ...observation(),
      eventType: 'door.forced',
    };

    const constrained = compareModeledToObservedTransition(
      expectation(),
      observed,
    );
    expect(constrained.eventTypeMatch).toBe(false);
    expect(constrained.standing).toBe('diverged');

    const unconstrainedModel = {
      ...expectation(),
      expectedEventType: undefined,
    };
    const unconstrained = compareModeledToObservedTransition(
      unconstrainedModel,
      observed,
    );
    expect(unconstrained.eventTypeMatch).toBe('unconstrained');
    expect(unconstrained.standing).toBe('matched');
  });

  test('comparison fails closed across different subjects or input states', () => {
    expect(() =>
      compareModeledToObservedTransition(expectation(), {
        ...observation(),
        subjectRef: 'identity:other-door',
      }),
    ).toThrow('subject mismatch');

    expect(() =>
      compareModeledToObservedTransition(expectation(), {
        ...observation(),
        inputStateRef: 'state:other',
      }),
    ).toThrow('input state mismatch');
  });

  test('duplicate semantic delta keys are rejected', () => {
    const model = expectation();
    model.expectedDelta = [
      ...model.expectedDelta,
      {
        key: 'open',
        before: true,
        after: false,
        kind: 'changed',
      },
    ];

    expect(transitionExpectationFindings(model)).toContain(
      'expectation:door-open: duplicate delta key open',
    );
  });

  test('completion and failure require a finish observation', () => {
    expect(
      transitionObservationFindings({
        ...observation(),
        finishedAt: undefined,
        outcome: 'failed',
      }),
    ).toContain('failed outcome requires finishedAt');
  });
});
