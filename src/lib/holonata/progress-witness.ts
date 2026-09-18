export const HOLNAANATA_PROGRESS_WITNESS_CONTRACT =
  'HolnaanataProgressWitness/v0.9' as const;

export type LivenessStanding = 'live' | 'idle' | 'unknown';
export type SemanticRadius = 'expanding' | 'stable' | 'contracting' | 'unknown';
export type ProgressClass = 'progressing' | 'orbiting' | 'gravity_well' | 'idle' | 'unknown';

export interface ProgressObservation {
  id: string;
  liveness: LivenessStanding;
  externalEvidenceDelta: number;
  meaningfulStateTransitionDelta: number;
  relationshipNoveltyDelta: number;
  equivalentActionRecurrence: number;
  equivalentOutcomeRecurrence: number;
  semanticRadius: SemanticRadius;
  governingEvidenceAgeSeconds?: number;
  /**
   * Negative means closer to the authorised objective.
   * Positive means farther away.
   */
  intentDistanceDelta?: number;
  provenanceRef: string;
}

export interface ProgressThresholds {
  orbitRecurrence: number;
  gravityRecurrence: number;
  staleEvidenceSeconds: number;
}

export interface ProgressWitnessReceipt {
  contract: typeof HOLNAANATA_PROGRESS_WITNESS_CONTRACT;
  observationId: string;
  classification: ProgressClass;
  informationGainObserved: boolean;
  recurrenceObserved: boolean;
  staleEvidenceObserved: boolean | 'unknown';
  recommendedTransitions: readonly (
    | 'continue'
    | 'reacquire-authoritative-state'
    | 'await-new-input'
    | 'request-stewardship'
    | 'explicit-continuation'
  )[];
  autonomousTerminationGranted: false;
  authorityGranted: false;
  hiddenTelemetryInferred: false;
}

const nonNegativeFinite = (value: number): boolean =>
  Number.isFinite(value) && value >= 0;

export function progressWitnessFindings(
  observation: ProgressObservation,
  thresholds: ProgressThresholds,
): string[] {
  const findings: string[] = [];

  if (!observation.id) findings.push('observation id is required');
  if (!observation.provenanceRef) findings.push('provenanceRef is required');

  const deltas: Array<[string, number]> = [
    ['externalEvidenceDelta', observation.externalEvidenceDelta],
    ['meaningfulStateTransitionDelta', observation.meaningfulStateTransitionDelta],
    ['relationshipNoveltyDelta', observation.relationshipNoveltyDelta],
    ['equivalentActionRecurrence', observation.equivalentActionRecurrence],
    ['equivalentOutcomeRecurrence', observation.equivalentOutcomeRecurrence],
  ];
  for (const [name, value] of deltas) {
    if (!nonNegativeFinite(value)) {
      findings.push(`${name} must be finite and non-negative`);
    }
  }

  if (
    observation.governingEvidenceAgeSeconds !== undefined &&
    !nonNegativeFinite(observation.governingEvidenceAgeSeconds)
  ) {
    findings.push('governingEvidenceAgeSeconds must be finite and non-negative');
  }

  if (
    observation.intentDistanceDelta !== undefined &&
    !Number.isFinite(observation.intentDistanceDelta)
  ) {
    findings.push('intentDistanceDelta must be finite when supplied');
  }

  if (!Number.isInteger(thresholds.orbitRecurrence) || thresholds.orbitRecurrence < 1) {
    findings.push('orbitRecurrence must be a positive integer');
  }
  if (!Number.isInteger(thresholds.gravityRecurrence) || thresholds.gravityRecurrence < thresholds.orbitRecurrence) {
    findings.push('gravityRecurrence must be an integer >= orbitRecurrence');
  }
  if (!nonNegativeFinite(thresholds.staleEvidenceSeconds)) {
    findings.push('staleEvidenceSeconds must be finite and non-negative');
  }

  return findings;
}

export function classifyProgress(
  observation: ProgressObservation,
  thresholds: ProgressThresholds,
): ProgressWitnessReceipt {
  const findings = progressWitnessFindings(observation, thresholds);
  if (findings.length > 0) {
    throw new Error(`Invalid progress witness input: ${findings.join(', ')}`);
  }

  if (observation.liveness === 'idle') {
    return {
      contract: HOLNAANATA_PROGRESS_WITNESS_CONTRACT,
      observationId: observation.id,
      classification: 'idle',
      informationGainObserved: false,
      recurrenceObserved: false,
      staleEvidenceObserved: observation.governingEvidenceAgeSeconds === undefined
        ? 'unknown'
        : observation.governingEvidenceAgeSeconds >= thresholds.staleEvidenceSeconds,
      recommendedTransitions: ['await-new-input'],
      autonomousTerminationGranted: false,
      authorityGranted: false,
      hiddenTelemetryInferred: false,
    };
  }

  if (observation.liveness === 'unknown') {
    return {
      contract: HOLNAANATA_PROGRESS_WITNESS_CONTRACT,
      observationId: observation.id,
      classification: 'unknown',
      informationGainObserved: false,
      recurrenceObserved: false,
      staleEvidenceObserved: observation.governingEvidenceAgeSeconds === undefined
        ? 'unknown'
        : observation.governingEvidenceAgeSeconds >= thresholds.staleEvidenceSeconds,
      recommendedTransitions: ['reacquire-authoritative-state'],
      autonomousTerminationGranted: false,
      authorityGranted: false,
      hiddenTelemetryInferred: false,
    };
  }

  const informationGainObserved =
    observation.externalEvidenceDelta > 0 ||
    observation.meaningfulStateTransitionDelta > 0 ||
    observation.relationshipNoveltyDelta > 0 ||
    (observation.intentDistanceDelta !== undefined &&
      observation.intentDistanceDelta < 0);

  const recurrence =
    observation.equivalentActionRecurrence +
    observation.equivalentOutcomeRecurrence;

  const recurrenceObserved = recurrence >= thresholds.orbitRecurrence;
  const staleEvidenceObserved =
    observation.governingEvidenceAgeSeconds === undefined
      ? 'unknown'
      : observation.governingEvidenceAgeSeconds >= thresholds.staleEvidenceSeconds;

  if (informationGainObserved) {
    return {
      contract: HOLNAANATA_PROGRESS_WITNESS_CONTRACT,
      observationId: observation.id,
      classification: 'progressing',
      informationGainObserved,
      recurrenceObserved,
      staleEvidenceObserved,
      recommendedTransitions: ['continue'],
      autonomousTerminationGranted: false,
      authorityGranted: false,
      hiddenTelemetryInferred: false,
    };
  }

  const gravityWell =
    recurrence >= thresholds.gravityRecurrence &&
    observation.semanticRadius === 'contracting' &&
    staleEvidenceObserved === true;

  if (gravityWell) {
    return {
      contract: HOLNAANATA_PROGRESS_WITNESS_CONTRACT,
      observationId: observation.id,
      classification: 'gravity_well',
      informationGainObserved,
      recurrenceObserved: true,
      staleEvidenceObserved,
      recommendedTransitions: [
        'reacquire-authoritative-state',
        'await-new-input',
        'request-stewardship',
        'explicit-continuation',
      ],
      autonomousTerminationGranted: false,
      authorityGranted: false,
      hiddenTelemetryInferred: false,
    };
  }

  if (recurrenceObserved) {
    return {
      contract: HOLNAANATA_PROGRESS_WITNESS_CONTRACT,
      observationId: observation.id,
      classification: 'orbiting',
      informationGainObserved,
      recurrenceObserved,
      staleEvidenceObserved,
      recommendedTransitions: [
        'reacquire-authoritative-state',
        'await-new-input',
      ],
      autonomousTerminationGranted: false,
      authorityGranted: false,
      hiddenTelemetryInferred: false,
    };
  }

  return {
    contract: HOLNAANATA_PROGRESS_WITNESS_CONTRACT,
    observationId: observation.id,
    classification: 'unknown',
    informationGainObserved,
    recurrenceObserved,
    staleEvidenceObserved,
    recommendedTransitions: ['reacquire-authoritative-state'],
    autonomousTerminationGranted: false,
    authorityGranted: false,
    hiddenTelemetryInferred: false,
  };
}
