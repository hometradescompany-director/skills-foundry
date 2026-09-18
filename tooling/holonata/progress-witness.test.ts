import { describe, expect, test } from 'bun:test';
import {
  classifyProgress,
  progressWitnessFindings,
  type ProgressObservation,
  type ProgressThresholds,
} from '../../src/lib/holonata/progress-witness';

const thresholds: ProgressThresholds = {
  orbitRecurrence: 3,
  gravityRecurrence: 6,
  staleEvidenceSeconds: 600,
};

const base = (): ProgressObservation => ({
  id: 'obs:1',
  liveness: 'live',
  externalEvidenceDelta: 0,
  meaningfulStateTransitionDelta: 0,
  relationshipNoveltyDelta: 0,
  equivalentActionRecurrence: 0,
  equivalentOutcomeRecurrence: 0,
  semanticRadius: 'stable',
  governingEvidenceAgeSeconds: 0,
  intentDistanceDelta: 0,
  provenanceRef: 'prov:1',
});

describe('HOLNAANATA progress witness', () => {
  test('fresh evidence means progressing even if recurrence also exists', () => {
    const receipt = classifyProgress(
      {
        ...base(),
        externalEvidenceDelta: 1,
        equivalentActionRecurrence: 10,
        semanticRadius: 'contracting',
        governingEvidenceAgeSeconds: 1000,
      },
      thresholds,
    );

    expect(receipt.classification).toBe('progressing');
    expect(receipt.informationGainObserved).toBe(true);
    expect(receipt.recommendedTransitions).toEqual(['continue']);
    expect(receipt.autonomousTerminationGranted).toBe(false);
    expect(receipt.hiddenTelemetryInferred).toBe(false);
  });

  test('low-information recurrence classifies as orbiting', () => {
    const receipt = classifyProgress(
      {
        ...base(),
        equivalentActionRecurrence: 2,
        equivalentOutcomeRecurrence: 2,
      },
      thresholds,
    );

    expect(receipt.classification).toBe('orbiting');
    expect(receipt.recurrenceObserved).toBe(true);
    expect(receipt.recommendedTransitions).toEqual([
      'reacquire-authoritative-state',
      'await-new-input',
    ]);
  });

  test('gravity well requires recurrence, contraction and stale evidence together', () => {
    const receipt = classifyProgress(
      {
        ...base(),
        equivalentActionRecurrence: 3,
        equivalentOutcomeRecurrence: 3,
        semanticRadius: 'contracting',
        governingEvidenceAgeSeconds: 1200,
      },
      thresholds,
    );

    expect(receipt.classification).toBe('gravity_well');
    expect(receipt.staleEvidenceObserved).toBe(true);
    expect(receipt.recommendedTransitions).toEqual([
      'reacquire-authoritative-state',
      'await-new-input',
      'request-stewardship',
      'explicit-continuation',
    ]);
    expect(receipt.autonomousTerminationGranted).toBe(false);
  });

  test('contracting recurrence without known evidence age does not become gravity well', () => {
    const observation = {
      ...base(),
      equivalentActionRecurrence: 10,
      semanticRadius: 'contracting' as const,
    };
    delete observation.governingEvidenceAgeSeconds;

    const receipt = classifyProgress(observation, thresholds);
    expect(receipt.classification).toBe('orbiting');
    expect(receipt.staleEvidenceObserved).toBe('unknown');
  });

  test('idle remains different from failed or unwarranted', () => {
    const receipt = classifyProgress(
      {
        ...base(),
        liveness: 'idle',
      },
      thresholds,
    );

    expect(receipt.classification).toBe('idle');
    expect(receipt.recommendedTransitions).toEqual(['await-new-input']);
    expect(receipt.authorityGranted).toBe(false);
  });

  test('unknown liveness requests reacquisition rather than inventing state', () => {
    const receipt = classifyProgress(
      {
        ...base(),
        liveness: 'unknown',
      },
      thresholds,
    );

    expect(receipt.classification).toBe('unknown');
    expect(receipt.recommendedTransitions).toEqual([
      'reacquire-authoritative-state',
    ]);
  });

  test('moving closer to objective counts as information/progress signal', () => {
    const receipt = classifyProgress(
      {
        ...base(),
        intentDistanceDelta: -1,
      },
      thresholds,
    );

    expect(receipt.classification).toBe('progressing');
  });

  test('thresholds fail closed when internally inconsistent', () => {
    expect(
      progressWitnessFindings(base(), {
        orbitRecurrence: 4,
        gravityRecurrence: 3,
        staleEvidenceSeconds: -1,
      }),
    ).toEqual([
      'gravityRecurrence must be an integer >= orbitRecurrence',
      'staleEvidenceSeconds must be finite and non-negative',
    ]);
  });
});
