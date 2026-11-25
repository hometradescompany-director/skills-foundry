import { describe, expect, test } from 'bun:test';
import {
  eventLedgerFindings,
  latestEventBySubject,
  normalizeSemanticTime,
} from '../../src/lib/holonata/event-ledger';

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
  test('normalizes temporal fields without mutating the source values', () => {
    const original = {
      eventTime: '2026-09-18T10:00:00+02:00',
      observationTime: '2026-09-18T08:30:00Z',
      captureTime: '2026-09-18T08:31:00Z',
      ingestionTime: '2026-09-18T08:32:00Z',
    };

    expect(normalizeSemanticTime(original)).toEqual({
      eventTime: '2026-09-18T08:00:00.000Z',
      observationTime: '2026-09-18T08:30:00.000Z',
      captureTime: '2026-09-18T08:31:00.000Z',
      ingestionTime: '2026-09-18T08:32:00.000Z',
    });
    expect(original.eventTime).toBe('2026-09-18T10:00:00+02:00');
  });
  test('compares event times as instants and checks capture and ingestion order', () => {
    expect(eventLedgerFindings([
      {
        ...events[0],
        occurredAt: '2026-09-18T10:00:00+02:00',
        observationTime: '2026-09-18T08:30:00Z',
        captureTime: '2026-09-18T08:15:00Z',
        recordedAt: '2026-09-18T07:59:00Z',
      },
    ])).toEqual([
      'e1: capture precedes observation',
      'e1: ingestion precedes retained source time',
    ]);
  });
  test('rejects invalid temporal values', () => {
    expect(eventLedgerFindings([
      { ...events[0], recordedAt: 'not-a-time' },
    ])).toContain('e1: ingestionTime must be a valid timestamp');
  });
});
