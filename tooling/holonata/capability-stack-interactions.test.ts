import { describe, expect, test } from 'bun:test';
import {
  capabilityStackCohesionReceipt,
  type CapabilityRecord,
  type CapabilityStackSpec,
} from '../../src/lib/holonata/capability-dynamics';
import {
  capabilityStackInteractionFindings,
  capabilityStackInteractionReceipt,
  type CapabilityStackInteractionRequirement,
} from '../../src/lib/holonata/capability-stack-interactions';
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

const stack: CapabilityStackSpec = {
  id: 'stack:handoff',
  contextRef: 'context:handoff',
  memberRefs: ['agent:perceiver', 'agent:actor'],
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
  provenanceRef: 'prov:stack-handoff',
};

const records = [
  tested('cap:perceive', 'agent:perceiver', 'perceive'),
  tested('cap:act', 'agent:actor', 'act'),
];

const requirement = (
  overrides: Partial<CapabilityStackInteractionRequirement> = {},
): CapabilityStackInteractionRequirement => ({
  id: 'interaction:perceive-act',
  fromFunctionRef: 'function:perceive',
  toFunctionRef: 'function:act',
  acceptedRelationshipTypes: ['hands-off-to'],
  blockingRelationshipTypes: ['incompatible-with'],
  critical: true,
  sameMemberSatisfies: false,
  provenanceRef: 'prov:interaction-perceive-act',
  ...overrides,
});

const cohesion = () => capabilityStackCohesionReceipt(records, stack);

const edge = (
  id: string,
  type: string,
  overrides: Partial<SemanticRelationship> = {},
): SemanticRelationship => ({
  id,
  from: 'agent:perceiver',
  type,
  to: 'agent:actor',
  effectiveFrom: '2026-09-19T00:00:00Z',
  evidenceRef: `evidence:${id}`,
  ...overrides,
});

describe('HOLNAANATA capability stack interaction cohesion', () => {
  test('complete functional coverage can still have a missing critical handoff', () => {
    const functional = cohesion();
    expect(functional.coverageRatio).toBe(1);

    const receipt = capabilityStackInteractionReceipt(
      functional,
      [],
      [requirement()],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.satisfiedRatio).toBe(0);
    expect(receipt.missingRequirementRefs).toEqual([
      'interaction:perceive-act',
    ]);
    expect(receipt.criticalUnsatisfiedRequirementRefs).toEqual([
      'interaction:perceive-act',
    ]);
    expect(receipt.completeCohesionClaimed).toBe(false);
    expect(receipt.incompatibilityInferredFromMissingRelationship).toBe(false);
  });

  test('an active evidenced relationship can satisfy the required handoff', () => {
    const receipt = capabilityStackInteractionReceipt(
      cohesion(),
      [edge('relation:handoff', 'hands-off-to')],
      [requirement()],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.satisfiedRequirementRefs).toEqual([
      'interaction:perceive-act',
    ]);
    expect(receipt.requirements[0]?.satisfyingRelationshipRefs).toEqual([
      'relation:handoff',
    ]);
    expect(receipt.satisfiedRatio).toBe(1);
    expect(receipt.relationshipGraphReferenced).toBe(true);
    expect(receipt.relationshipStorageDuplicated).toBe(false);
  });

  test('expired relationship does not silently satisfy the present handoff', () => {
    const receipt = capabilityStackInteractionReceipt(
      cohesion(),
      [
        edge('relation:expired', 'hands-off-to', {
          effectiveTo: '2026-09-19T00:30:00Z',
        }),
      ],
      [requirement()],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.missingRequirementRefs).toEqual([
      'interaction:perceive-act',
    ]);
    expect(receipt.satisfiedRequirementRefs).toEqual([]);
  });

  test('explicit blocking evidence remains distinct from missing evidence', () => {
    const receipt = capabilityStackInteractionReceipt(
      cohesion(),
      [edge('relation:block', 'incompatible-with')],
      [requirement()],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.blockedRequirementRefs).toEqual([
      'interaction:perceive-act',
    ]);
    expect(receipt.missingRequirementRefs).toEqual([]);
    expect(receipt.requirements[0]?.blockingRelationshipRefs).toEqual([
      'relation:block',
    ]);
  });

  test('supporting and blocking relationships remain conflicted rather than forcing a winner', () => {
    const receipt = capabilityStackInteractionReceipt(
      cohesion(),
      [
        edge('relation:handoff', 'hands-off-to'),
        edge('relation:block', 'incompatible-with'),
      ],
      [requirement()],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.conflictedRequirementRefs).toEqual([
      'interaction:perceive-act',
    ]);
    expect(receipt.satisfiedRequirementRefs).toEqual([]);
  });

  test('one member can satisfy an explicitly internal interaction without pretending a handoff occurred', () => {
    const actor = 'agent:one-good-dog';
    const functional = capabilityStackCohesionReceipt(
      [
        tested('cap:dog-perceive', actor, 'perceive'),
        tested('cap:dog-act', actor, 'act'),
      ],
      {
        ...stack,
        id: 'stack:single',
        memberRefs: [actor],
      },
    );

    const receipt = capabilityStackInteractionReceipt(
      functional,
      [],
      [requirement({ sameMemberSatisfies: true })],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.satisfiedRequirementRefs).toEqual([
      'interaction:perceive-act',
    ]);
    expect(receipt.requirements[0]?.internallySatisfiedMemberRefs).toEqual([
      actor,
    ]);
    expect(receipt.requirements[0]?.satisfyingRelationshipRefs).toEqual([]);
    expect(receipt.occurrenceClaimed).toBe(false);
  });

  test('uncovered endpoint makes interaction unresolved rather than missing or incompatible', () => {
    const functional = capabilityStackCohesionReceipt(
      [tested('cap:only-perceive', 'agent:perceiver', 'perceive')],
      stack,
    );

    const receipt = capabilityStackInteractionReceipt(
      functional,
      [],
      [requirement()],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.unresolvedRequirementRefs).toEqual([
      'interaction:perceive-act',
    ]);
    expect(receipt.missingRequirementRefs).toEqual([]);
  });

  test('interaction projection never claims heartbeat liveness or authority', () => {
    const receipt = capabilityStackInteractionReceipt(
      cohesion(),
      [edge('relation:handoff', 'hands-off-to')],
      [requirement()],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.heartbeatLivenessClaimed).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.occurrenceClaimed).toBe(false);
    expect(receipt.functionalCoverageRecomputed).toBe(false);
  });

  test('unknown function references and ambiguous relationship protocols fail closed', () => {
    expect(
      capabilityStackInteractionFindings(
        cohesion(),
        [],
        [requirement({ fromFunctionRef: 'function:unknown' })],
        '2026-09-19T01:00:00Z',
      ),
    ).toContain(
      'interaction:perceive-act: unknown fromFunctionRef function:unknown',
    );

    expect(
      capabilityStackInteractionFindings(
        cohesion(),
        [],
        [
          requirement({
            acceptedRelationshipTypes: ['handoff'],
            blockingRelationshipTypes: ['handoff'],
          }),
        ],
        '2026-09-19T01:00:00Z',
      ),
    ).toContain(
      'interaction:perceive-act: relationship type cannot be both accepted and blocking: handoff',
    );
  });
});
