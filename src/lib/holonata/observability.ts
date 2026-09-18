export const HOLNAANATA_OBSERVABILITY_CONTRACT =
  'HolnaanataObservability/v1.7' as const;

export type TransitionObservationStatus =
  | 'started'
  | 'completed'
  | 'failed'
  | 'stalled'
  | 'unknown';

export interface TransitionObservation {
  id: string;
  eventRef: string;
  observerRef: string;
  channel: string;
  status: TransitionObservationStatus;
  observedFrom: string;
  observedUntil?: string;
  evidenceRef: string;
  provenanceRef: string;
  metrics?: Readonly<Record<string, number>>;
}

export interface TransitionObservationReceipt {
  contract: typeof HOLNAANATA_OBSERVABILITY_CONTRACT;
  observation: TransitionObservation;
  durationMs: number | null;
  metricKeys: readonly string[];
  eventOccurrenceClaimed: false;
  hiddenTelemetryInferred: false;
  consciousnessClaimed: false;
  authorityGranted: false;
}

export interface TransitionObservationSummary {
  eventRef: string;
  observationIds: readonly string[];
  statuses: readonly TransitionObservationStatus[];
  completedCount: number;
  failedCount: number;
  stalledCount: number;
  unknownCount: number;
  latestObservationId: string | null;
  canonicalEventStateClaimed: false;
}

export interface ObservationConflictCandidate {
  id: string;
  eventRef: string;
  leftObservationRef: string;
  rightObservationRef: string;
  leftStatus: TransitionObservationStatus;
  rightStatus: TransitionObservationStatus;
  standing: 'candidate';
  requiresReview: true;
}

const iso = (value: string, field: string): string => {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error(`${field} must be a valid timestamp`);
  return new Date(parsed).toISOString();
};

const terminalStatuses = new Set<TransitionObservationStatus>([
  'completed',
  'failed',
]);

export function observabilityFindings(
  observations: readonly TransitionObservation[],
): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();

  for (const observation of observations) {
    if (!observation.id) findings.push('observation id is required');
    if (ids.has(observation.id)) {
      findings.push(`duplicate observation id: ${observation.id}`);
    }
    ids.add(observation.id);

    if (!observation.eventRef) {
      findings.push(`${observation.id}: eventRef is required`);
    }
    if (!observation.observerRef) {
      findings.push(`${observation.id}: observerRef is required`);
    }
    if (!observation.channel) {
      findings.push(`${observation.id}: channel is required`);
    }
    if (!observation.evidenceRef) {
      findings.push(`${observation.id}: evidenceRef is required`);
    }
    if (!observation.provenanceRef) {
      findings.push(`${observation.id}: provenanceRef is required`);
    }

    const start = Date.parse(observation.observedFrom);
    if (!observation.observedFrom || !Number.isFinite(start)) {
      findings.push(`${observation.id}: observedFrom must be a valid timestamp`);
    }

    if (observation.observedUntil !== undefined) {
      const finish = Date.parse(observation.observedUntil);
      if (!Number.isFinite(finish)) {
        findings.push(
          `${observation.id}: observedUntil must be a valid timestamp`,
        );
      } else if (Number.isFinite(start) && finish < start) {
        findings.push(`${observation.id}: negative observation duration`);
      }
    }

    for (const [key, value] of Object.entries(observation.metrics ?? {})) {
      if (!key) {
        findings.push(`${observation.id}: metric key must be non-empty`);
      }
      if (!Number.isFinite(value)) {
        findings.push(
          `${observation.id}: metric ${key} must be finite`,
        );
      }
    }
  }

  return findings;
}

export function observeTransition(
  observation: TransitionObservation,
): TransitionObservationReceipt {
  const findings = observabilityFindings([observation]);
  if (findings.length > 0) {
    throw new Error(`Invalid transition observation: ${findings.join(', ')}`);
  }

  const observedFrom = iso(observation.observedFrom, 'observedFrom');
  const observedUntil =
    observation.observedUntil === undefined
      ? undefined
      : iso(observation.observedUntil, 'observedUntil');

  return {
    contract: HOLNAANATA_OBSERVABILITY_CONTRACT,
    observation: {
      ...observation,
      observedFrom,
      ...(observedUntil ? { observedUntil } : {}),
    },
    durationMs:
      observedUntil === undefined
        ? null
        : Date.parse(observedUntil) - Date.parse(observedFrom),
    metricKeys: Object.keys(observation.metrics ?? {}).sort(),
    eventOccurrenceClaimed: false,
    hiddenTelemetryInferred: false,
    consciousnessClaimed: false,
    authorityGranted: false,
  };
}

export function summarizeTransitionObservations(
  eventRef: string,
  observations: readonly TransitionObservation[],
): TransitionObservationSummary {
  const findings = observabilityFindings(observations);
  if (findings.length > 0) {
    throw new Error(`Invalid observation set: ${findings.join(', ')}`);
  }

  const relevant = observations
    .filter((observation) => observation.eventRef === eventRef)
    .sort(
      (a, b) =>
        Date.parse(a.observedUntil ?? a.observedFrom) -
        Date.parse(b.observedUntil ?? b.observedFrom),
    );

  return {
    eventRef,
    observationIds: relevant.map((x) => x.id),
    statuses: [...new Set(relevant.map((x) => x.status))].sort(),
    completedCount: relevant.filter((x) => x.status === 'completed').length,
    failedCount: relevant.filter((x) => x.status === 'failed').length,
    stalledCount: relevant.filter((x) => x.status === 'stalled').length,
    unknownCount: relevant.filter((x) => x.status === 'unknown').length,
    latestObservationId: relevant.at(-1)?.id ?? null,
    canonicalEventStateClaimed: false,
  };
}

/**
 * Detect obviously incompatible terminal observations as review candidates.
 *
 * This does not decide which observer is correct. Different channels may have
 * observed different windows or stale renders.
 */
export function detectObservationConflictCandidates(
  observations: readonly TransitionObservation[],
): ObservationConflictCandidate[] {
  const findings = observabilityFindings(observations);
  if (findings.length > 0) {
    throw new Error(`Invalid observation set: ${findings.join(', ')}`);
  }

  const candidates: ObservationConflictCandidate[] = [];
  const sorted = [...observations].sort((a, b) => a.id.localeCompare(b.id));

  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      const left = sorted[i]!;
      const right = sorted[j]!;
      if (
        left.eventRef === right.eventRef &&
        terminalStatuses.has(left.status) &&
        terminalStatuses.has(right.status) &&
        left.status !== right.status
      ) {
        candidates.push({
          id: `observation-conflict:${left.id}:${right.id}`,
          eventRef: left.eventRef,
          leftObservationRef: left.id,
          rightObservationRef: right.id,
          leftStatus: left.status,
          rightStatus: right.status,
          standing: 'candidate',
          requiresReview: true,
        });
      }
    }
  }

  return candidates;
}
