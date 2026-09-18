import type { StateValueDelta } from './state-transition';
import type { JsonValue } from './types';

export const HOLNAANATA_TRANSITION_OBSERVABILITY_CONTRACT =
  'HolnaanataTransitionObservability/v1.7' as const;

export type TransitionObservationStanding =
  | 'declared'
  | 'observed'
  | 'tested'
  | 'unknown';

export type TransitionOutcome =
  | 'completed'
  | 'failed'
  | 'stalled'
  | 'unknown';

export type TransitionComparisonStanding =
  | 'matched'
  | 'partial'
  | 'diverged'
  | 'unresolved';

export interface TransitionExpectation {
  id: string;
  subjectRef: string;
  inputStateRef: string;
  expectedEventType?: string;
  expectedDelta: readonly StateValueDelta[];
  provenanceRef: string;
}

export interface TransitionObservation {
  id: string;
  transitionEventRef: string;
  subjectRef: string;
  inputStateRef: string;
  outputStateRef: string;
  eventType?: string;
  startedAt: string;
  finishedAt?: string;
  outcome: TransitionOutcome;
  standing: TransitionObservationStanding;
  evidenceRef: string;
  provenanceRef: string;
  delta: readonly StateValueDelta[];
}

export interface TransitionObservationReceipt {
  contract: typeof HOLNAANATA_TRANSITION_OBSERVABILITY_CONTRACT;
  observation: TransitionObservation;
  durationMilliseconds: number | null;
  occurrenceEvidenced: boolean;
  outcomePreserved: true;
  authorityGranted: false;
  successInferred: false;
  consciousnessClaimed: false;
  hiddenStateInferred: false;
}

export interface TransitionComparisonReceipt {
  contract: typeof HOLNAANATA_TRANSITION_OBSERVABILITY_CONTRACT;
  expectationRef: string;
  observationRef: string;
  standing: TransitionComparisonStanding;
  eventTypeMatch: true | false | 'unconstrained';
  matchedKeys: readonly string[];
  missingExpectedKeys: readonly string[];
  contradictedKeys: readonly string[];
  unexpectedObservedKeys: readonly string[];
  expectationPreserved: true;
  observationPreserved: true;
  completeModelClaimed: false;
  causalProofClaimed: false;
  authorityGranted: false;
  successInferred: false;
}

const parseTimestamp = (value: string, field: string): number => {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`${field} must be a valid timestamp`);
  }
  return parsed;
};

const canonicalJson = (value: JsonValue | undefined): string => {
  if (value === undefined) return '__undefined__';
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }

  return `{${Object.entries(value)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(
      ([key, item]) =>
        `${JSON.stringify(key)}:${canonicalJson(item as JsonValue)}`,
    )
    .join(',')}}`;
};

const deltaValueEqual = (
  left: JsonValue | undefined,
  right: JsonValue | undefined,
): boolean => canonicalJson(left) === canonicalJson(right);

const deltaEntryEqual = (
  left: StateValueDelta,
  right: StateValueDelta,
): boolean =>
  left.key === right.key &&
  left.kind === right.kind &&
  deltaValueEqual(left.before, right.before) &&
  deltaValueEqual(left.after, right.after);

const deltaFindings = (
  owner: string,
  delta: readonly StateValueDelta[],
): string[] => {
  const findings: string[] = [];
  const keys = new Set<string>();

  for (const item of delta) {
    if (!item.key) findings.push(`${owner}: delta key is required`);
    if (keys.has(item.key)) {
      findings.push(`${owner}: duplicate delta key ${item.key}`);
    }
    keys.add(item.key);

    if (item.kind === 'added' && item.before !== undefined) {
      findings.push(`${owner}: added delta ${item.key} must not have before`);
    }
    if (item.kind === 'added' && item.after === undefined) {
      findings.push(`${owner}: added delta ${item.key} requires after`);
    }
    if (item.kind === 'removed' && item.before === undefined) {
      findings.push(`${owner}: removed delta ${item.key} requires before`);
    }
    if (item.kind === 'removed' && item.after !== undefined) {
      findings.push(`${owner}: removed delta ${item.key} must not have after`);
    }
    if (item.kind === 'changed') {
      if (item.before === undefined || item.after === undefined) {
        findings.push(
          `${owner}: changed delta ${item.key} requires before and after`,
        );
      } else if (deltaValueEqual(item.before, item.after)) {
        findings.push(
          `${owner}: changed delta ${item.key} must change semantic value`,
        );
      }
    }
  }

  return findings;
};

export function transitionExpectationFindings(
  expectation: TransitionExpectation,
): string[] {
  const findings: string[] = [];

  if (!expectation.id) findings.push('expectation id is required');
  if (!expectation.subjectRef) findings.push('expectation subjectRef is required');
  if (!expectation.inputStateRef) {
    findings.push('expectation inputStateRef is required');
  }
  if (!expectation.provenanceRef) {
    findings.push('expectation provenanceRef is required');
  }

  findings.push(...deltaFindings(expectation.id || 'expectation', expectation.expectedDelta));
  return findings;
}

export function transitionObservationFindings(
  observation: TransitionObservation,
): string[] {
  const findings: string[] = [];

  if (!observation.id) findings.push('observation id is required');
  if (!observation.transitionEventRef) {
    findings.push('transitionEventRef is required');
  }
  if (!observation.subjectRef) findings.push('observation subjectRef is required');
  if (!observation.inputStateRef) findings.push('inputStateRef is required');
  if (!observation.outputStateRef) findings.push('outputStateRef is required');
  if (!observation.evidenceRef) findings.push('evidenceRef is required');
  if (!observation.provenanceRef) findings.push('provenanceRef is required');

  const started = Date.parse(observation.startedAt);
  if (!observation.startedAt || !Number.isFinite(started)) {
    findings.push('startedAt must be a valid timestamp');
  }

  if (observation.finishedAt !== undefined) {
    const finished = Date.parse(observation.finishedAt);
    if (!Number.isFinite(finished)) {
      findings.push('finishedAt must be a valid timestamp when supplied');
    } else if (Number.isFinite(started) && finished < started) {
      findings.push('finishedAt cannot precede startedAt');
    }
  }

  if (
    observation.outcome !== 'stalled' &&
    observation.finishedAt === undefined &&
    observation.outcome !== 'unknown'
  ) {
    findings.push(
      `${observation.outcome} outcome requires finishedAt`,
    );
  }

  findings.push(...deltaFindings(observation.id || 'observation', observation.delta));
  return findings;
}

export function recordTransitionObservation(
  observation: TransitionObservation,
): TransitionObservationReceipt {
  const findings = transitionObservationFindings(observation);
  if (findings.length > 0) {
    throw new Error(`Invalid transition observation: ${findings.join(', ')}`);
  }

  const started = parseTimestamp(observation.startedAt, 'startedAt');
  const finished =
    observation.finishedAt === undefined
      ? null
      : parseTimestamp(observation.finishedAt, 'finishedAt');

  return {
    contract: HOLNAANATA_TRANSITION_OBSERVABILITY_CONTRACT,
    observation: {
      ...observation,
      startedAt: new Date(started).toISOString(),
      ...(finished === null
        ? {}
        : { finishedAt: new Date(finished).toISOString() }),
      delta: [...observation.delta].sort((a, b) => a.key.localeCompare(b.key)),
    },
    durationMilliseconds: finished === null ? null : finished - started,
    occurrenceEvidenced:
      observation.standing === 'observed' || observation.standing === 'tested',
    outcomePreserved: true,
    authorityGranted: false,
    successInferred: false,
    consciousnessClaimed: false,
    hiddenStateInferred: false,
  };
}

export function compareModeledToObservedTransition(
  expectation: TransitionExpectation,
  observation: TransitionObservation,
): TransitionComparisonReceipt {
  const findings = [
    ...transitionExpectationFindings(expectation),
    ...transitionObservationFindings(observation),
  ];
  if (expectation.subjectRef !== observation.subjectRef) {
    findings.push(
      `subject mismatch: ${expectation.subjectRef} != ${observation.subjectRef}`,
    );
  }
  if (expectation.inputStateRef !== observation.inputStateRef) {
    findings.push(
      `input state mismatch: ${expectation.inputStateRef} != ${observation.inputStateRef}`,
    );
  }

  if (findings.length > 0) {
    throw new Error(`Invalid transition comparison: ${findings.join(', ')}`);
  }

  const observedByKey = new Map(
    observation.delta.map((item) => [item.key, item] as const),
  );
  const expectedKeys = new Set(expectation.expectedDelta.map((item) => item.key));

  const matchedKeys: string[] = [];
  const missingExpectedKeys: string[] = [];
  const contradictedKeys: string[] = [];

  for (const expected of expectation.expectedDelta) {
    const observed = observedByKey.get(expected.key);
    if (!observed) {
      missingExpectedKeys.push(expected.key);
      continue;
    }
    if (deltaEntryEqual(expected, observed)) {
      matchedKeys.push(expected.key);
    } else {
      contradictedKeys.push(expected.key);
    }
  }

  const unexpectedObservedKeys = observation.delta
    .filter((item) => !expectedKeys.has(item.key))
    .map((item) => item.key)
    .sort();

  const eventTypeMatch =
    expectation.expectedEventType === undefined
      ? 'unconstrained'
      : expectation.expectedEventType === observation.eventType;

  let standing: TransitionComparisonStanding;
  const evidentiary =
    observation.standing === 'observed' || observation.standing === 'tested';

  if (!evidentiary) {
    standing = 'unresolved';
  } else if (eventTypeMatch === false || contradictedKeys.length > 0) {
    standing = 'diverged';
  } else if (missingExpectedKeys.length > 0) {
    standing = 'partial';
  } else {
    standing = 'matched';
  }

  return {
    contract: HOLNAANATA_TRANSITION_OBSERVABILITY_CONTRACT,
    expectationRef: expectation.id,
    observationRef: observation.id,
    standing,
    eventTypeMatch,
    matchedKeys: matchedKeys.sort(),
    missingExpectedKeys: missingExpectedKeys.sort(),
    contradictedKeys: contradictedKeys.sort(),
    unexpectedObservedKeys,
    expectationPreserved: true,
    observationPreserved: true,
    completeModelClaimed: false,
    causalProofClaimed: false,
    authorityGranted: false,
    successInferred: false,
  };
}
