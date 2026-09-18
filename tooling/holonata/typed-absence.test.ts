import { describe, expect, test } from 'bun:test';
import {
  absenceClaimBoundary,
  appendAbsenceResolution,
  projectAbsenceStanding,
  searchMissReceipt,
  typedAbsenceFindings,
  type AbsenceResolution,
  type TypedAbsenceRecord,
} from '../../src/lib/holonata/typed-absence';

const record = (): TypedAbsenceRecord => ({
  id: 'absence:1',
  targetRef: 'artifact:missing',
  kind: 'searched-no-adequate-match',
  scopeRef: 'scope:library',
  observedAt: '2026-09-19T00:00:00Z',
  sourceRef: 'search:query-1',
  provenanceRef: 'prov:search-1',
});

describe('HOLNAANATA typed absence', () => {
  test('search miss never proves that the target never existed', () => {
    const boundary = absenceClaimBoundary('searched-no-adequate-match');

    expect(boundary).toEqual({
      kind: 'searched-no-adequate-match',
      claim: 'search-miss-only',
      mayClaimNeverExisted: false,
    });

    const miss = searchMissReceipt(
      'query:1',
      'scope:library',
      'artifact:missing',
      'absence:1',
    );

    expect(miss.result).toBe('searched-no-adequate-match');
    expect(miss.claimBoundary.mayClaimNeverExisted).toBe(false);
  });

  test('open absence remains distinct from resolved absence', () => {
    const projected = projectAbsenceStanding(record(), []);
    expect(projected.standing).toBe('open');
    expect(projected.latestResolution).toBeNull();
    expect(projected.sourceAbsencePreserved).toBe(true);
    expect(projected.provesNeverHappened).toBe(false);
  });

  test('resolution appends rather than rewriting the original absence', () => {
    const source = record();
    const resolution: AbsenceResolution = {
      id: 'resolution:1',
      absenceId: source.id,
      standing: 'resolved',
      resolutionRef: 'artifact:recovered',
      resolvedAt: '2026-09-19T01:00:00Z',
      provenanceRef: 'prov:resolution-1',
    };

    const resolutions = appendAbsenceResolution(
      [source],
      [],
      resolution,
    );

    const projected = projectAbsenceStanding(source, resolutions);
    expect(projected.standing).toBe('resolved');
    expect(projected.latestResolution?.resolutionRef).toBe(
      'artifact:recovered',
    );
    expect(projected.absence.kind).toBe('searched-no-adequate-match');
  });

  test('later supersession can govern current standing without deleting prior resolution', () => {
    const source = record();
    const first: AbsenceResolution = {
      id: 'resolution:1',
      absenceId: source.id,
      standing: 'resolved',
      resolutionRef: 'artifact:v1',
      resolvedAt: '2026-09-19T01:00:00Z',
      provenanceRef: 'prov:r1',
    };
    const second: AbsenceResolution = {
      id: 'resolution:2',
      absenceId: source.id,
      standing: 'superseded',
      resolutionRef: 'artifact:v2',
      resolvedAt: '2026-09-19T02:00:00Z',
      provenanceRef: 'prov:r2',
    };

    const one = appendAbsenceResolution([source], [], first);
    const two = appendAbsenceResolution([source], one, second);
    const projected = projectAbsenceStanding(source, two);

    expect(projected.standing).toBe('superseded');
    expect(projected.latestResolution?.id).toBe('resolution:2');
    expect(two).toHaveLength(2);
  });

  test('resolution cannot point to an unknown absence', () => {
    const bad: AbsenceResolution = {
      id: 'resolution:bad',
      absenceId: 'absence:missing',
      standing: 'resolved',
      resolutionRef: 'artifact:x',
      resolvedAt: '2026-09-19T01:00:00Z',
      provenanceRef: 'prov:x',
    };

    expect(
      typedAbsenceFindings([record()], [bad]),
    ).toContain(
      'resolution:bad: unknown absenceId absence:missing',
    );
  });

  test('resolution chronology fails closed', () => {
    const source = record();
    const latest: AbsenceResolution = {
      id: 'resolution:latest',
      absenceId: source.id,
      standing: 'resolved',
      resolutionRef: 'artifact:latest',
      resolvedAt: '2026-09-19T02:00:00Z',
      provenanceRef: 'prov:latest',
    };
    const older: AbsenceResolution = {
      id: 'resolution:older',
      absenceId: source.id,
      standing: 'superseded',
      resolutionRef: 'artifact:older',
      resolvedAt: '2026-09-19T01:00:00Z',
      provenanceRef: 'prov:older',
    };

    expect(() =>
      appendAbsenceResolution([source], [latest], older),
    ).toThrow('precedes latest resolution');
  });

  test('evidenced deletion still does not prove an object never existed', () => {
    const boundary = absenceClaimBoundary('evidenced-deleted');
    expect(boundary.claim).toBe('evidenced-deletion');
    expect(boundary.mayClaimNeverExisted).toBe(false);
  });

  test('all typed absence records require scope source and provenance', () => {
    expect(
      typedAbsenceFindings([
        {
          ...record(),
          id: 'absence:bad',
          scopeRef: '',
          sourceRef: '',
          provenanceRef: '',
        },
      ]),
    ).toEqual([
      'absence:bad: scopeRef is required',
      'absence:bad: sourceRef is required',
      'absence:bad: provenanceRef is required',
    ]);
  });
});
