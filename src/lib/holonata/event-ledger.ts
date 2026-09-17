export interface SemanticEvent<T = unknown> { id: string; type: string; actorId: string; subjectId: string; occurredAt: string; recordedAt: string; payload: T; predecessorId?: string; reversesId?: string; provenanceRef: string; }

export function eventLedgerFindings(events: readonly SemanticEvent[]): string[] {
  const findings: string[] = [];
  const seen = new Set<string>();
  let previousRecorded = '';
  for (const event of events) {
    if (seen.has(event.id)) findings.push(`duplicate event id: ${event.id}`);
    if (!event.actorId || !event.subjectId || !event.provenanceRef) findings.push(`${event.id}: attribution incomplete`);
    if (previousRecorded && event.recordedAt < previousRecorded) findings.push(`${event.id}: ledger is not append-ordered`);
    if (event.predecessorId && !seen.has(event.predecessorId)) findings.push(`${event.id}: predecessor is not earlier in ledger`);
    if (event.reversesId && !seen.has(event.reversesId)) findings.push(`${event.id}: reversal target is not earlier in ledger`);
    seen.add(event.id);
    previousRecorded = event.recordedAt;
  }
  return findings;
}

export function latestEventBySubject(events: readonly SemanticEvent[], subjectId: string): SemanticEvent | undefined {
  return [...events].reverse().find((event) => event.subjectId === subjectId);
}
