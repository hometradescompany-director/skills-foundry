import { describe, expect, test } from 'bun:test';
import {
  activeCapabilities,
  applyCapabilityTransitions,
  capabilityExpansionReceipt,
  capabilityFindings,
  evaluateCapabilityRequirements,
  type CapabilityRecord,
  type CapabilityRequirement,
} from '../../src/lib/holonata/capability-dynamics';
import type { EventPossibility } from '../../src/lib/holonata/engineering-dynamics';

const candidates: EventPossibility[] = [
  { id: 'inspect', actorRef: 'agent:a', eventType: 'artifact.inspect' },
  { id: 'edit', actorRef: 'agent:a', eventType: 'artifact.edit' },
  { id: 'publish', actorRef: 'agent:a', eventType: 'artifact.publish' },
];

const requirements: CapabilityRequirement[] = [
  {
    id: 'require:inspect',
    candidateId: 'inspect',
    required: ['read'],
    provenanceRef: 'prov:inspect',
  },
  {
    id: 'require:edit',
    candidateId: 'edit',
    required: ['read', 'write'],
    provenanceRef: 'prov:edit',
  },
  {
    id: 'require:publish',
    candidateId: 'publish',
    required: ['read', 'write', 'publish'],
    provenanceRef: 'prov:publish',
  },
];

const before: CapabilityRecord[] = [
  {
    id: 'cap:read',
    actorRef: 'agent:a',
    capability: 'read',
    standing: 'tested',
    basisEventRef: 'event:read-tested',
    provenanceRef: 'prov:read-tested',
  },
];

describe('HOLNAANATA capability dynamics', () => {
  test('identity never implies capability', () => {
    expect(activeCapabilities([], 'agent:a')).toEqual([]);
  });

  test('declared capability is not treated as usable until observed or tested', () => {
    const records: CapabilityRecord[] = [
      {
        id: 'cap:declared',
        actorRef: 'agent:a',
        capability: 'write',
        standing: 'declared',
        basisEventRef: 'event:declared',
        provenanceRef: 'prov:declared',
      },
    ];

    expect(activeCapabilities(records, 'agent:a')).toEqual([]);
  });

  test('capability requirements remain weaker than authority or occurrence', () => {
    const results = evaluateCapabilityRequirements(candidates, before, requirements);

    expect(results.find((x) => x.candidateId === 'inspect')).toEqual({
      candidateId: 'inspect',
      actorRef: 'agent:a',
      required: ['read'],
      satisfied: ['read'],
      missing: [],
      capabilitySatisfied: true,
      authorityGranted: false,
      occurrenceClaimed: false,
    });

    expect(results.find((x) => x.candidateId === 'publish')?.missing).toEqual([
      'publish',
      'write',
    ]);
  });

  test('an attributable event may change capability standing', () => {
    const after = applyCapabilityTransitions(before, [
      {
        id: 'learn-write',
        actorRef: 'agent:a',
        capability: 'write',
        eventRef: 'event:training-completed',
        provenanceRef: 'prov:training-completed',
        from: 'absent',
        to: 'tested',
      },
    ]);

    expect(activeCapabilities(after, 'agent:a')).toEqual(['read', 'write']);
  });

  test('capability expansion exposes newly attemptable transitions without granting authority', () => {
    const after = applyCapabilityTransitions(before, [
      {
        id: 'learn-write',
        actorRef: 'agent:a',
        capability: 'write',
        eventRef: 'event:training-completed',
        provenanceRef: 'prov:training-completed',
        from: 'absent',
        to: 'tested',
      },
    ]);

    const receipt = capabilityExpansionReceipt(
      candidates,
      requirements,
      before,
      after,
      'agent:a',
    );

    expect(receipt.beforeCapabilities).toEqual(['read']);
    expect(receipt.afterCapabilities).toEqual(['read', 'write']);
    expect(receipt.gainedCapabilities).toEqual(['write']);
    expect(receipt.newlyAttemptableCandidateIds).toEqual(['edit']);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.occurrenceClaimed).toBe(false);
  });

  test('revocation can shrink attemptable space', () => {
    const withWrite = applyCapabilityTransitions(before, [
      {
        id: 'learn-write',
        actorRef: 'agent:a',
        capability: 'write',
        eventRef: 'event:learn-write',
        provenanceRef: 'prov:learn-write',
        from: 'absent',
        to: 'tested',
      },
    ]);
    const revoked = applyCapabilityTransitions(withWrite, [
      {
        id: 'revoke-write',
        actorRef: 'agent:a',
        capability: 'write',
        eventRef: 'event:write-revoked',
        provenanceRef: 'prov:write-revoked',
        from: 'tested',
        to: 'revoked',
      },
    ]);

    const receipt = capabilityExpansionReceipt(
      candidates,
      requirements,
      withWrite,
      revoked,
      'agent:a',
    );

    expect(receipt.lostCapabilities).toEqual(['write']);
    expect(receipt.newlyBlockedCandidateIds).toEqual(['edit']);
  });

  test('transition from unexpected standing fails closed', () => {
    expect(() =>
      applyCapabilityTransitions(before, [
        {
          id: 'bad-transition',
          actorRef: 'agent:a',
          capability: 'read',
          eventRef: 'event:bad',
          provenanceRef: 'prov:bad',
          from: 'declared',
          to: 'tested',
        },
      ]),
    ).toThrow('expected capability standing');
  });

  test('capability records require attributable event and provenance', () => {
    expect(
      capabilityFindings([
        {
          id: 'bad',
          actorRef: 'agent:a',
          capability: 'read',
          standing: 'tested',
          basisEventRef: '',
          provenanceRef: '',
        },
      ]),
    ).toEqual([
      'bad: basisEventRef is required',
      'bad: provenanceRef is required',
    ]);
  });
});
