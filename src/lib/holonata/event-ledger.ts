export interface SemanticTime {
  eventTime?: string;
  observationTime?: string;
  captureTime?: string;
  ingestionTime: string;
}

export interface SemanticEvent<T = unknown> {
  id: string;
  type: string;
  actorId: string;
  subjectId: string;
  occurredAt: string;
  observationTime?: string;
  captureTime?: string;
  recordedAt: string;
  payload: T;
  predecessorId?: string;
  reversesId?: string;
  provenanceRef: string;
}

export function normalizeSemanticTime(time: SemanticTime): SemanticTime {
  const normalize = (value: string | undefined, field: string): string | undefined => {
    if (value === undefined) return undefined;
    const parsed = Date.parse(value);
    if (!Number.isFinite(parsed)) throw new Error(`${field} must be a valid timestamp`);
    return new Date(parsed).toISOString();
  };

  return {
    ...(time.eventTime !== undefined
      ? { eventTime: normalize(time.eventTime, 'eventTime')! }
      : {}),
    ...(time.observationTime !== undefined
      ? { observationTime: normalize(time.observationTime, 'observationTime')! }
      : {}),
    ...(time.captureTime !== undefined
      ? { captureTime: normalize(time.captureTime, 'captureTime')! }
      : {}),
    ingestionTime: normalize(time.ingestionTime, 'ingestionTime')!,
  };
}

export function eventLedgerFindings(events: readonly SemanticEvent[]): string[] {
  const findings: string[] = [];
  const seen = new Set<string>();
  let previousRecorded = '';
  for (const event of events) {
    let time: SemanticTime;
    try {
      time = normalizeSemanticTime({
        eventTime: event.occurredAt,
        ...(event.observationTime !== undefined
          ? { observationTime: event.observationTime }
          : {}),
        ...(event.captureTime !== undefined ? { captureTime: event.captureTime } : {}),
        ingestionTime: event.recordedAt,
      });
    } catch (error) {
      findings.push(
        `${event.id}: ${error instanceof Error ? error.message : 'invalid timestamp'}`,
      );
      time = { ingestionTime: '' };
    }

    if (seen.has(event.id)) findings.push(`duplicate event id: ${event.id}`);
    if (!event.actorId || !event.subjectId || !event.provenanceRef) findings.push(`${event.id}: attribution incomplete`);
    if (time.ingestionTime && previousRecorded && time.ingestionTime < previousRecorded) {
      findings.push(`${event.id}: ledger is not append-ordered`);
    }
    if (
      time.captureTime &&
      time.observationTime &&
      time.captureTime < time.observationTime
    ) {
      findings.push(`${event.id}: capture precedes observation`);
    }
    if (
      time.ingestionTime &&
      [time.eventTime, time.observationTime, time.captureTime]
        .some((sourceTime) => sourceTime !== undefined && time.ingestionTime < sourceTime)
    ) {
      findings.push(`${event.id}: ingestion precedes retained source time`);
    }
    if (event.predecessorId && !seen.has(event.predecessorId)) findings.push(`${event.id}: predecessor is not earlier in ledger`);
    if (event.reversesId && !seen.has(event.reversesId)) findings.push(`${event.id}: reversal target is not earlier in ledger`);
    seen.add(event.id);
    if (time.ingestionTime) previousRecorded = time.ingestionTime;
  }
  return findings;
}

export function latestEventBySubject(events: readonly SemanticEvent[], subjectId: string): SemanticEvent | undefined {
  return [...events].reverse().find((event) => event.subjectId === subjectId);
}
