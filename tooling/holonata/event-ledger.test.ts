import { describe, expect, test } from 'bun:test';
import { eventLedgerFindings, latestEventBySubject } from '../../src/lib/holonata/event-ledger';

describe('Holoñata event ledger', () => {
  const events = [
    { id: 'e1', type: 'quote.sent', actorId: 'a', subjectId: 'q', occurredAt: '2026-09-18T00:00:00Z', recordedAt: '2026-09-18T00:00:01Z', payload: {}, provenanceRef: 'p1' },
    { id: 'e2', type: 'quote.accepted', actorId: 'b', subjectId: 'q', occurredAt: '2026-09-18T00:01:00Z', recordedAt: '2026-09-18T00:01:01Z', payload: {}, predecessorId: 'e1', provenanceRef: 'p2' },
  ];
  test('accepts attributed append order and derives latest state transition', () => {
    expect(eventLedgerFindings(events)).toEqual([]);
    expect(latestEventBySubject(events, 'q')?.id).toBe('e2');
  });
  test('rejects forward predecessor references', () => {
    expect(eventLedgerFindings([{ ...events[0], predecessorId: 'future' }])[0]).toContain('predecessor');
  });
});
