import { describe, expect, test } from 'bun:test';
import type { CapabilityRecord } from '../../src/lib/holonata/capability-dynamics';
import type { CapabilityStackCompositeTierRule } from '../../src/lib/holonata/capability-stack-composite-cohesion';
import {
  capabilityStackAssemblyFindings,
  capabilityStackAssemblyReceipt,
  type CapabilityStackAssemblySpec,
} from '../../src/lib/holonata/capability-stack-assembly';
import type { SemanticRelationship } from '../../src/lib/holonata/relationship-graph';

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

const records: CapabilityRecord[] = [
  tested('cap:a-perceive', 'agent:a', 'perceive'),
  tested('cap:a-act', 'agent:a', 'act'),
  tested('cap:b-perceive', 'agent:b', 'perceive'),
  tested('cap:c-act', 'agent:c', 'act'),
];

const relationships: SemanticRelationship[] = [
  {
    id: 'relation:b-c',
    from: 'agent:b',
    type: 'hands-off-to',
    to: 'agent:c',
    effectiveFrom: '2026-09-19T00:00:00Z',
    evidenceRef: 'evidence:b-c',
  },
];

const tiers: CapabilityStackCompositeTierRule[] = [
  {
    id: 'tier:b',
    tier: 'B',
    priority: 1,
    minFunctionalCoverageRatio: 0.5,
    minInteractionSatisfiedRatio: 0,
    requireAllCriticalFunctions: false,
    requireAllCriticalInteractions: false,
    requireNoBlockedInteractions: false,
    requireNoConflictedInteractions: false,
    requireNoUnresolvedInteractions: false,
    provenanceRef: 'prov:tier-b',
  },
  {
    id: 'tier:sss',
    tier: 'SSS',
    priority: 2,
    minFunctionalCoverageRatio: 1,
    minInteractionSatisfiedRatio: 1,
    requireAllCriticalFunctions: true,
    requireAllCriticalInteractions: true,
    requireNoBlockedInteractions: true,
    requireNoConflictedInteractions: true,
    requireNoUnresolvedInteractions: true,
    provenanceRef: 'prov:tier-sss',
  },
];

const spec = (
  overrides: Partial<CapabilityStackAssemblySpec> = {},
): CapabilityStackAssemblySpec => ({
  id: 'assembly:moment',
  contextRef: 'context:moment',
  candidateMemberRefs: ['agent:a', 'agent:b', 'agent:c'],
  functions: [
    {
      id: 'function:perceive',
      acceptedCapabilities: ['perceive'],
      critical: true,
      provenanceRef: 'prov:function-perceive',
    },
    {
      id: 'function:act',
      acceptedCapabilities: ['act'],
      critical: true,
      provenanceRef: 'prov:function-act',
    },
  ],
  interactionRequirements: [
    {
      id: 'interaction:perceive-act',
      fromFunctionRef: 'function:perceive',
      toFunctionRef: 'function:act',
      acceptedRelationshipTypes: ['hands-off-to'],
      critical: true,
      sameMemberSatisfies: true,
      provenanceRef: 'prov:interaction',
    },
  ],
  minimumTierRuleRef: 'tier:sss',
  surfacePolicy: 'minimal-members',
  maxMembers: 2,
  maxCombinations: 100,
  evaluatedAt: '2026-09-19T01:00:00Z',
  provenanceRef: 'prov:assembly',
  ...overrides,
});

describe('HOLNAANATA capability stack assembly', () => {
  test('minimal-members policy can surface one coherent member without ranking that member as talented', () => {
    const receipt = capabilityStackAssemblyReceipt(
      records,
      relationships,
      tiers,
      spec(),
    );

    expect(receipt.searchComplete).toBe(true);
    expect(receipt.minimalQualifyingMemberCount).toBe(1);
    expect(receipt.minimumMemberCountEstablishedWithinCandidateField).toBe(
      true,
    );
    expect(receipt.surfacedCandidateRefs).toHaveLength(1);

    const surfaced = receipt.candidates.find(
      (candidate) => candidate.id === receipt.surfacedCandidateRefs[0],
    )!;
    expect(surfaced.memberRefs).toEqual(['agent:a']);
    expect(surfaced.tier).toBe('SSS');
    expect(surfaced.individualTalentRanked).toBe(false);
    expect(receipt.individualTalentRanked).toBe(false);
    expect(receipt.hiddenUtilityScoreUsed).toBe(false);
  });

  test('complementary multi-member hand remains a qualifying alternative when explicit handoff evidence exists', () => {
    const receipt = capabilityStackAssemblyReceipt(
      records,
      relationships,
      tiers,
      spec({ surfacePolicy: 'all-qualifying' }),
    );

    const complementary = receipt.candidates.find(
      (candidate) =>
        candidate.memberRefs.length === 2 &&
        candidate.memberRefs[0] === 'agent:b' &&
        candidate.memberRefs[1] === 'agent:c',
    );

    expect(complementary?.qualifies).toBe(true);
    expect(complementary?.functionalCoverageRatio).toBe(1);
    expect(complementary?.interactionSatisfiedRatio).toBe(1);
    expect(complementary?.tier).toBe('SSS');
    expect(receipt.surfacedCandidateRefs).toContain(complementary!.id);
  });

  test('more cards do not manufacture a complete hand when every candidate covers the same irrelevant function', () => {
    const defenders = ['a', 'b', 'c', 'd', 'e'].map(
      (name) => `agent:defender-${name}`,
    );
    const defenderRecords = defenders.map((actor, index) =>
      tested(`cap:defend-${index}`, actor, 'defend'),
    );

    const receipt = capabilityStackAssemblyReceipt(
      defenderRecords,
      [],
      tiers,
      spec({
        id: 'assembly:defenders',
        candidateMemberRefs: defenders,
        interactionRequirements: [
          {
            id: 'interaction:perceive-act',
            fromFunctionRef: 'function:perceive',
            toFunctionRef: 'function:act',
            acceptedRelationshipTypes: ['hands-off-to'],
            critical: true,
            sameMemberSatisfies: true,
            provenanceRef: 'prov:interaction-defenders',
          },
        ],
        maxMembers: 5,
        maxCombinations: 100,
      }),
    );

    expect(receipt.qualifyingCandidateRefs).toEqual([]);
    expect(receipt.minimalQualifyingMemberCount).toBe(null);
    expect(receipt.memberCountBoosted).toBeUndefined();
    expect(receipt.individualTalentRanked).toBe(false);
  });

  test('bounded search exposes truncation and refuses to claim global optimality', () => {
    const receipt = capabilityStackAssemblyReceipt(
      records,
      relationships,
      tiers,
      spec({
        maxCombinations: 1,
        maxMembers: 2,
      }),
    );

    expect(receipt.evaluatedCandidateCount).toBe(1);
    expect(receipt.searchTruncated).toBe(true);
    expect(receipt.searchComplete).toBe(false);
    expect(receipt.minimumMemberCountEstablishedWithinCandidateField).toBe(
      false,
    );
    expect(receipt.globalOptimalityClaimed).toBe(false);
  });

  test('assembly surfaces candidates but never authorises or executes one', () => {
    const receipt = capabilityStackAssemblyReceipt(
      records,
      relationships,
      tiers,
      spec(),
    );

    expect(receipt.explicitContextUsed).toBe(true);
    expect(receipt.explicitTierProtocolUsed).toBe(true);
    expect(receipt.autonomousSelectionGranted).toBe(false);
    expect(receipt.executionGranted).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.occurrenceClaimed).toBe(false);

    for (const candidate of receipt.candidates) {
      expect(candidate.authorityGranted).toBe(false);
      expect(candidate.occurrenceClaimed).toBe(false);
    }
  });

  test('candidate order is canonicalised before combination search', () => {
    const forward = capabilityStackAssemblyReceipt(
      records,
      relationships,
      tiers,
      spec({ candidateMemberRefs: ['agent:a', 'agent:b', 'agent:c'] }),
    );
    const reverse = capabilityStackAssemblyReceipt(
      records,
      relationships,
      tiers,
      spec({ candidateMemberRefs: ['agent:c', 'agent:b', 'agent:a'] }),
    );

    expect(reverse.candidateMemberRefs).toEqual(forward.candidateMemberRefs);
    expect(reverse.candidates.map((item) => item.memberRefs)).toEqual(
      forward.candidates.map((item) => item.memberRefs),
    );
  });

  test('assembly bounds and minimum tier protocol fail closed', () => {
    expect(
      capabilityStackAssemblyFindings(
        records,
        relationships,
        tiers,
        spec({ minimumTierRuleRef: 'tier:missing' }),
      ),
    ).toContain('unknown minimumTierRuleRef: tier:missing');

    expect(
      capabilityStackAssemblyFindings(
        records,
        relationships,
        tiers,
        spec({ maxCombinations: 10001 }),
      ),
    ).toContain(
      'maxCombinations must be an integer between 1 and 10000',
    );

    expect(
      capabilityStackAssemblyFindings(
        records,
        relationships,
        tiers,
        spec({
          candidateMemberRefs: ['agent:a', 'agent:a'],
          maxMembers: 1,
        }),
      ),
    ).toContain('duplicate candidate memberRef: agent:a');
  });
});
