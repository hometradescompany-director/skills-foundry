import { describe, expect, test } from 'bun:test';
import {
  detectObservationConflictCandidates,
  observabilityFindings,
  observeTransition,
  summarizeTransitionObservations,
  type TransitionObservation,
} from '../../src/lib/holonata/observability';

const observation = (
  id: string,
  status: TransitionObservation['status'],
  observerRef = 'observer:a',
): TransitionObservation => ({
  id,
  eventRef: 'event:x',
  observerRef,
  channel: 'channel:test',
  status,
  observedFrom: '2026-09-19T00:00:00Z',
  observedUntil: '2026-09-19T00:00:05Z',
  evidenceRef: `evidence:${id}`,
  provenanceRef: `prov:${id}`,
  metrics: {
    samples: 5,
  },
});

describe('HOLNAANATA observability receipts', () => {
  test('records observation duration without claiming canonical event occurrence', () => {
    const receipt = observeTransition(
      observation('obs:completed', 'completed'),
    );

    expect(receipt.durationMs).toBe(5000);
    expect(receipt.metricKeys).toEqual(['samples']);
    expect(receipt.eventOccurrenceClaimed).toBe(false);
    expect(receipt.hiddenTelemetryInferred).toBe(false);
    expect(receipt.consciousnessClaimed).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
  });

  test('open observation window preserves unknown duration', () => {
    const open: TransitionObservation = {
      ...observation('obs:started', 'started'),
    };
    delete open.observedUntil;

    const receipt = observeTransition(open);
    expect(receipt.durationMs).toBeNull();
    expect(receipt.observation.observedUntil).toBeUndefined();
  });

  test('negative observation duration fails closed', () => {
    expect(
      observabilityFindings([
        {
          ...observation('obs:bad', 'failed'),
          observedFrom: '2026-09-19T00:00:05Z',
          observedUntil: '2026-09-19T00:00:00Z',
        },
      ]),
    ).toContain('obs:bad: negative observation duration');
  });

  test('non-finite metrics are rejected', () => {
    expect(
      observabilityFindings([
        {
          ...observation('obs:bad-metric', 'completed'),
          metrics: { latency: Number.NaN },
        },
      ]),
    ).toContain(
      'obs:bad-metric: metric latency must be finite',
    );
  });

  test('summary preserves multiple observation statuses without choosing a canonical state', () => {
    const observations = [
      observation('obs:started', 'started'),
      {
        ...observation('obs:stalled', 'stalled'),
        observedFrom: '2026-09-19T00:01:00Z',
        observedUntil: '2026-09-19T00:01:10Z',
      },
      {
        ...observation('obs:completed', 'completed'),
        observedFrom: '2026-09-19T00:02:00Z',
        observedUntil: '2026-09-19T00:02:05Z',
      },
    ];

    const summary = summarizeTransitionObservations(
      'event:x',
      observations,
    );

    expect(summary.observationIds).toEqual([
      'obs:started',
      'obs:stalled',
      'obs:completed',
    ]);
    expect(summary.statuses).toEqual([
      'completed',
      'stalled',
      'started',
    ]);
    expect(summary.completedCount).toBe(1);
    expect(summary.stalledCount).toBe(1);
    expect(summary.latestObservationId).toBe('obs:completed');
    expect(summary.canonicalEventStateClaimed).toBe(false);
  });

  test('completed-vs-failed becomes a conflict candidate rather than an automatic winner', () => {
    const candidates = detectObservationConflictCandidates([
      observation('obs:a', 'completed', 'observer:a'),
      observation('obs:b', 'failed', 'observer:b'),
    ]);

    expect(candidates).toEqual([
      {
        id: 'observation-conflict:obs:a:obs:b',
        eventRef: 'event:x',
        leftObservationRef: 'obs:a',
        rightObservationRef: 'obs:b',
        leftStatus: 'completed',
        rightStatus: 'failed',
        standing: 'candidate',
        requiresReview: true,
      },
    ]);
  });

  test('non-terminal disagreement does not become false contradiction', () => {
    expect(
      detectObservationConflictCandidates([
        observation('obs:a', 'started'),
        observation('obs:b', 'stalled'),
      ]),
    ).toEqual([]);
  });

  test('observability requires evidence and provenance', () => {
    expect(
      observabilityFindings([
        {
          ...observation('obs:missing', 'unknown'),
          evidenceRef: '',
          provenanceRef: '',
        },
      ]),
    ).toEqual([
      'obs:missing: evidenceRef is required',
      'obs:missing: provenanceRef is required',
    ]);
  });
});
