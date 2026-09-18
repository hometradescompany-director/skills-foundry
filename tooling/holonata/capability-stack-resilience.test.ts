import { describe, expect, test } from 'bun:test';
import type {
  CapabilityRecord,
  CapabilityStackSpec,
} from '../../src/lib/holonata/capability-dynamics';
import type { CapabilityStackInteractionRequirement } from '../../src/lib/holonata/capability-stack-interactions';
import type { CapabilityStackCompositeTierRule } from '../../src/lib/holonata/capability-stack-composite-cohesion';
import {
  capabilityStackResilienceFindings,
  capabilityStackResilienceReceipt,
  type CapabilityStackPerturbation,
} from '../../src/lib/holonata/capability-stack-resilience';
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

const twoFunctionStack = (
  id: string,
  memberRefs: readonly string[],
): CapabilityStackSpec => ({
  id,
  contextRef: 'context:terrain',
  memberRefs,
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
  provenanceRef: `prov:${id}`,
});

const requirement = (
  sameMemberSatisfies = false,
): CapabilityStackInteractionRequirement => ({
  id: 'interaction:perceive-act',
  fromFunctionRef: 'function:perceive',
  toFunctionRef: 'function:act',
  acceptedRelationshipTypes: ['hands-off-to'],
  blockingRelationshipTypes: ['incompatible-with'],
  critical: true,
  sameMemberSatisfies,
  provenanceRef: 'prov:interaction',
});

const edge = (
  id: string,
  type: string,
): SemanticRelationship => ({
  id,
  from: 'agent:perceiver',
  type,
  to: 'agent:actor',
  effectiveFrom: '2026-09-19T00:00:00Z',
  evidenceRef: `evidence:${id}`,
});

const perturbation = (
  value: CapabilityStackPerturbation,
): CapabilityStackPerturbation => value;

describe('HOLNAANATA capability stack resilience', () => {
  test('one complete member may be highly cohesive yet collapse under single-member loss', () => {
    const actor = 'agent:one-good-dog';
    const stack = twoFunctionStack('stack:one', [actor]);
    const records = [
      tested('cap:dog-perceive', actor, 'perceive'),
      tested('cap:dog-act', actor, 'act'),
    ];

    const receipt = capabilityStackResilienceReceipt(
      records,
      stack,
      [],
      [requirement(true)],
      tiers,
      [
        perturbation({
          id: 'loss:dog',
          kind: 'remove-member',
          memberRef: actor,
          provenanceRef: 'prov:loss-dog',
        }),
      ],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.baselineTier).toBe('SSS');
    expect(receipt.tierCollapsedScenarioRefs).toEqual(['loss:dog']);
    expect(receipt.singlePointTierCollapseScenarioRefs).toEqual([
      'loss:dog',
    ]);
    expect(receipt.scenarios[0]?.zeroMemberProjection).toBe(true);
    expect(receipt.scenarios[0]?.functionalCoverageRatio).toBe(0);
  });

  test('redundancy earns resilience only when perturbation evidence shows the hand survives', () => {
    const members = ['agent:a', 'agent:b'];
    const stack = twoFunctionStack('stack:redundant', members);
    const records = members.flatMap((actor, index) => [
      tested(`cap:perceive-${index}`, actor, 'perceive'),
      tested(`cap:act-${index}`, actor, 'act'),
    ]);

    const receipt = capabilityStackResilienceReceipt(
      records,
      stack,
      [],
      [requirement(true)],
      tiers,
      [
        perturbation({
          id: 'loss:a',
          kind: 'remove-member',
          memberRef: 'agent:a',
          provenanceRef: 'prov:loss-a',
        }),
        perturbation({
          id: 'loss:b',
          kind: 'remove-member',
          memberRef: 'agent:b',
          provenanceRef: 'prov:loss-b',
        }),
      ],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.baselineTier).toBe('SSS');
    expect(receipt.preservedScenarioRefs).toEqual(['loss:a', 'loss:b']);
    expect(receipt.preservedScenarioRatio).toBe(1);
    expect(receipt.redundancyRewardedWithoutEvidence).toBe(false);
  });

  test('removing a required handoff relation can degrade a functionally complete stack', () => {
    const stack = twoFunctionStack('stack:handoff', [
      'agent:perceiver',
      'agent:actor',
    ]);
    const records = [
      tested('cap:perceive', 'agent:perceiver', 'perceive'),
      tested('cap:act', 'agent:actor', 'act'),
    ];

    const receipt = capabilityStackResilienceReceipt(
      records,
      stack,
      [edge('relation:handoff', 'hands-off-to')],
      [requirement(false)],
      tiers,
      [
        perturbation({
          id: 'loss:handoff',
          kind: 'remove-relationship',
          relationshipRef: 'relation:handoff',
          provenanceRef: 'prov:loss-handoff',
        }),
      ],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.baselineTier).toBe('SSS');
    expect(receipt.degradedScenarioRefs).toEqual(['loss:handoff']);
    expect(receipt.scenarios[0]?.tier).toBe('B');
    expect(receipt.scenarios[0]?.interactionSatisfiedRatio).toBe(0);
  });

  test('removal is not assumed harmful: removing an explicit blocker can improve the hand', () => {
    const stack = twoFunctionStack('stack:conflicted', [
      'agent:perceiver',
      'agent:actor',
    ]);
    const records = [
      tested('cap:perceive', 'agent:perceiver', 'perceive'),
      tested('cap:act', 'agent:actor', 'act'),
    ];

    const receipt = capabilityStackResilienceReceipt(
      records,
      stack,
      [
        edge('relation:handoff', 'hands-off-to'),
        edge('relation:blocker', 'incompatible-with'),
      ],
      [requirement(false)],
      tiers,
      [
        perturbation({
          id: 'remove:blocker',
          kind: 'remove-relationship',
          relationshipRef: 'relation:blocker',
          provenanceRef: 'prov:remove-blocker',
        }),
      ],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.baselineTier).toBe('B');
    expect(receipt.improvedScenarioRefs).toEqual(['remove:blocker']);
    expect(receipt.scenarios[0]?.tier).toBe('SSS');
    expect(receipt.removalAssumedHarmful).toBe(false);
  });

  test('suppressing one critical capability exposes capability fragility without rewriting capability history', () => {
    const stack = twoFunctionStack('stack:capability', [
      'agent:perceiver',
      'agent:actor',
    ]);
    const records = [
      tested('cap:perceive', 'agent:perceiver', 'perceive'),
      tested('cap:act', 'agent:actor', 'act'),
    ];

    const receipt = capabilityStackResilienceReceipt(
      records,
      stack,
      [edge('relation:handoff', 'hands-off-to')],
      [requirement(false)],
      tiers,
      [
        perturbation({
          id: 'loss:act',
          kind: 'suppress-capability',
          actorRef: 'agent:actor',
          capability: 'act',
          provenanceRef: 'prov:loss-act',
        }),
      ],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.baselineTier).toBe('SSS');
    expect(receipt.degradedScenarioRefs).toEqual(['loss:act']);
    expect(receipt.scenarios[0]?.uncoveredCriticalFunctionRefs).toEqual([
      'function:act',
    ]);
    expect(receipt.scenarios[0]?.scenarioOnly).toBe(true);
    expect(receipt.scenarios[0]?.externalOccurrenceClaimed).toBe(false);
  });

  test('perturbation receipts remain modeled counterfactuals rather than causal proof or authority', () => {
    const actor = 'agent:one';
    const receipt = capabilityStackResilienceReceipt(
      [
        tested('cap:perceive', actor, 'perceive'),
        tested('cap:act', actor, 'act'),
      ],
      twoFunctionStack('stack:bounded', [actor]),
      [],
      [requirement(true)],
      tiers,
      [
        perturbation({
          id: 'loss:member',
          kind: 'remove-member',
          memberRef: actor,
          provenanceRef: 'prov:loss-member',
        }),
      ],
      '2026-09-19T01:00:00Z',
    );

    expect(receipt.perturbationModelOnly).toBe(true);
    expect(receipt.resilienceScoreClaimed).toBe(false);
    expect(receipt.causalProofClaimed).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.occurrenceClaimed).toBe(false);
  });

  test('unknown perturbation targets fail closed', () => {
    const actor = 'agent:one';
    const stack = twoFunctionStack('stack:validation', [actor]);
    const records = [
      tested('cap:perceive', actor, 'perceive'),
      tested('cap:act', actor, 'act'),
    ];

    expect(
      capabilityStackResilienceFindings(
        records,
        stack,
        [],
        [requirement(true)],
        tiers,
        [
          perturbation({
            id: 'loss:unknown',
            kind: 'remove-member',
            memberRef: 'agent:missing',
            provenanceRef: 'prov:loss-unknown',
          }),
        ],
        '2026-09-19T01:00:00Z',
      ),
    ).toContain('loss:unknown: unknown memberRef agent:missing');

    expect(
      capabilityStackResilienceFindings(
        records,
        stack,
        [],
        [requirement(true)],
        tiers,
        [
          perturbation({
            id: 'loss:capability',
            kind: 'suppress-capability',
            actorRef: actor,
            capability: 'missing',
            provenanceRef: 'prov:loss-capability',
          }),
        ],
        '2026-09-19T01:00:00Z',
      ),
    ).toContain(
      'loss:capability: capability not found for actor missing',
    );
  });
});
