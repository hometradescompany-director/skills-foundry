import { describe, expect, test } from 'bun:test';
import {
  capabilityStackCohesionReceipt,
  capabilityStackFindings,
  type CapabilityRecord,
  type CapabilityStackSpec,
  type CapabilityStackTierRule,
} from '../../src/lib/holonata/capability-dynamics';

const functions = [
  {
    id: 'function:perceive',
    acceptedCapabilities: ['perceive'],
    critical: true,
    provenanceRef: 'prov:function-perceive',
  },
  {
    id: 'function:defend',
    acceptedCapabilities: ['defend'],
    critical: true,
    provenanceRef: 'prov:function-defend',
  },
  {
    id: 'function:act',
    acceptedCapabilities: ['act'],
    critical: true,
    provenanceRef: 'prov:function-act',
  },
  {
    id: 'function:adapt',
    acceptedCapabilities: ['adapt'],
    critical: true,
    provenanceRef: 'prov:function-adapt',
  },
  {
    id: 'function:recover',
    acceptedCapabilities: ['recover'],
    critical: true,
    provenanceRef: 'prov:function-recover',
  },
] as const;

const tiers: CapabilityStackTierRule[] = [
  {
    id: 'tier:b',
    tier: 'B',
    priority: 1,
    minCoverageRatio: 0.2,
    requireAllCritical: false,
    provenanceRef: 'prov:tier-b',
  },
  {
    id: 'tier:a',
    tier: 'A',
    priority: 2,
    minCoverageRatio: 0.6,
    requireAllCritical: false,
    provenanceRef: 'prov:tier-a',
  },
  {
    id: 'tier:s',
    tier: 'S',
    priority: 3,
    minCoverageRatio: 0.8,
    requireAllCritical: false,
    provenanceRef: 'prov:tier-s',
  },
  {
    id: 'tier:sss',
    tier: 'SSS',
    priority: 4,
    minCoverageRatio: 1,
    requireAllCritical: true,
    provenanceRef: 'prov:tier-sss',
  },
];

const stack = (memberRefs: readonly string[]): CapabilityStackSpec => ({
  id: 'stack:moment',
  contextRef: 'context:moment',
  memberRefs,
  functions,
  provenanceRef: 'prov:stack-moment',
});

const tested = (
  id: string,
  actorRef: string,
  capability: string,
): CapabilityRecord => ({
  id,
  actorRef,
  capability,
  standing: 'tested',
  basisEventRef: `event:${id}`,
  provenanceRef: `prov:${id}`,
});

describe('HOLNAANATA capability stack cohesion', () => {
  test('five copies of one function do not become a complete hand', () => {
    const members = ['a', 'b', 'c', 'd', 'e'].map((x) => `agent:${x}`);
    const records = members.map((member, index) =>
      tested(`cap:defend-${index}`, member, 'defend'),
    );

    const receipt = capabilityStackCohesionReceipt(
      records,
      stack(members),
      tiers,
    );

    expect(receipt.coveredFunctionIds).toEqual(['function:defend']);
    expect(receipt.uncoveredFunctionIds).toEqual([
      'function:act',
      'function:adapt',
      'function:perceive',
      'function:recover',
    ]);
    expect(receipt.redundantlyCoveredFunctionIds).toEqual([
      'function:defend',
    ]);
    expect(receipt.coverageRatio).toBe(0.2);
    expect(receipt.tier).toBe('B');
    expect(receipt.memberCountBoosted).toBe(false);
    expect(receipt.duplicateCoverageBoosted).toBe(false);
    expect(receipt.individualTalentRanked).toBe(false);
  });

  test('one member can form the highest-cohesion stack when it covers the whole contextual hand', () => {
    const actor = 'agent:one-good-dog';
    const records = ['perceive', 'defend', 'act', 'adapt', 'recover'].map(
      (capability, index) =>
        tested(`cap:dog-${index}`, actor, capability),
    );

    const receipt = capabilityStackCohesionReceipt(
      records,
      stack([actor]),
      tiers,
    );

    expect(receipt.coverageRatio).toBe(1);
    expect(receipt.uncoveredCriticalFunctionIds).toEqual([]);
    expect(receipt.tier).toBe('SSS');
    expect(receipt.contributingMemberRefs).toEqual([actor]);
    expect(receipt.tierBasis).toBe('cohesion');
    expect(receipt.capabilityStrengthScored).toBe(false);
  });

  test('complementary members can form the same high-cohesion hand without any member receiving a tier', () => {
    const capabilities = ['perceive', 'defend', 'act', 'adapt', 'recover'];
    const members = capabilities.map((capability) => `agent:${capability}`);
    const records = capabilities.map((capability, index) =>
      tested(`cap:complement-${index}`, members[index]!, capability),
    );

    const receipt = capabilityStackCohesionReceipt(
      records,
      stack(members),
      tiers,
    );

    expect(receipt.coverageRatio).toBe(1);
    expect(receipt.tier).toBe('SSS');
    expect(receipt.memberRefs).toEqual([...members].sort());
    expect(receipt.individualTalentRanked).toBe(false);
  });

  test('declared capability does not silently count as usable stack coverage', () => {
    const actor = 'agent:declared-only';
    const records: CapabilityRecord[] = [
      {
        id: 'cap:declared-perceive',
        actorRef: actor,
        capability: 'perceive',
        standing: 'declared',
        basisEventRef: 'event:declared-perceive',
        provenanceRef: 'prov:declared-perceive',
      },
    ];

    const receipt = capabilityStackCohesionReceipt(
      records,
      stack([actor]),
      tiers,
    );

    expect(receipt.coverageRatio).toBe(0);
    expect(receipt.tier).toBe(null);
    expect(receipt.coveredFunctionIds).toEqual([]);
  });

  test('critical coverage is explicit in the tier protocol rather than inferred from member prestige', () => {
    const actor = 'agent:almost';
    const records = ['perceive', 'defend', 'act', 'adapt'].map(
      (capability, index) =>
        tested(`cap:almost-${index}`, actor, capability),
    );

    const receipt = capabilityStackCohesionReceipt(
      records,
      stack([actor]),
      tiers,
    );

    expect(receipt.coverageRatio).toBe(0.8);
    expect(receipt.uncoveredCriticalFunctionIds).toEqual([
      'function:recover',
    ]);
    expect(receipt.tier).toBe('S');
    expect(receipt.matchedTierRuleRef).toBe('tier:s');
  });

  test('the receipt refuses to claim complete cohesion beyond functional coverage', () => {
    const actor = 'agent:complete-functions';
    const records = ['perceive', 'defend', 'act', 'adapt', 'recover'].map(
      (capability, index) =>
        tested(`cap:complete-${index}`, actor, capability),
    );

    const receipt = capabilityStackCohesionReceipt(
      records,
      stack([actor]),
      tiers,
    );

    expect(receipt.functionalCohesionOnly).toBe(true);
    expect(receipt.completeCohesionClaimed).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.occurrenceClaimed).toBe(false);
  });

  test('duplicate members, functions and tier priorities fail closed', () => {
    const duplicateMember = stack(['agent:a', 'agent:a']);
    expect(
      capabilityStackFindings([], duplicateMember, tiers),
    ).toContain('duplicate stack memberRef: agent:a');

    const duplicateFunction: CapabilityStackSpec = {
      ...stack(['agent:a']),
      functions: [functions[0], functions[0]],
    };
    expect(
      capabilityStackFindings([], duplicateFunction, tiers),
    ).toContain('duplicate stack function id: function:perceive');

    const duplicatePriority: CapabilityStackTierRule[] = [
      tiers[0]!,
      {
        id: 'tier:other',
        tier: 'OTHER',
        priority: tiers[0]!.priority,
        minCoverageRatio: 0.4,
        requireAllCritical: false,
        provenanceRef: 'prov:other',
      },
    ];
    expect(
      capabilityStackFindings([], stack(['agent:a']), duplicatePriority),
    ).toContain('tier:other: duplicate tier priority 1');
  });
});
