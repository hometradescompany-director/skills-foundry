import { describe, expect, test } from 'bun:test';
import {
  capabilityStackCohesionReceipt,
  type CapabilityRecord,
  type CapabilityStackSpec,
  type CapabilityStackTierRule,
} from '../../src/lib/holonata/capability-dynamics';
import {
  capabilityStackInteractionReceipt,
  type CapabilityStackInteractionRequirement,
} from '../../src/lib/holonata/capability-stack-interactions';
import {
  capabilityStackCompositeCohesionFindings,
  capabilityStackCompositeCohesionReceipt,
  type CapabilityStackCompositeTierRule,
} from '../../src/lib/holonata/capability-stack-composite-cohesion';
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
  id: 'stack:complete-hand',
  contextRef: 'context:moment',
  memberRefs: ['agent:perceiver', 'agent:actor'],
  functions: [
    {
      id: 'function:perceive',
      acceptedCapabilities: ['perceive'],
      critical: true,
      provenanceRef: 'prov:perceive',
    },
    {
      id: 'function:act',
      acceptedCapabilities: ['act'],
      critical: true,
      provenanceRef: 'prov:act',
    },
  ],
  provenanceRef: 'prov:stack',
};

const records = [
  tested('cap:perceive', 'agent:perceiver', 'perceive'),
  tested('cap:act', 'agent:actor', 'act'),
];

const functionalTiers: CapabilityStackTierRule[] = [
  {
    id: 'functional:b',
    tier: 'B',
    priority: 1,
    minCoverageRatio: 0.5,
    requireAllCritical: false,
    provenanceRef: 'prov:functional-b',
  },
  {
    id: 'functional:sss',
    tier: 'SSS',
    priority: 2,
    minCoverageRatio: 1,
    requireAllCritical: true,
    provenanceRef: 'prov:functional-sss',
  },
];

const interactionRequirement: CapabilityStackInteractionRequirement = {
  id: 'interaction:perceive-act',
  fromFunctionRef: 'function:perceive',
  toFunctionRef: 'function:act',
  acceptedRelationshipTypes: ['hands-off-to'],
  blockingRelationshipTypes: ['incompatible-with'],
  critical: true,
  sameMemberSatisfies: false,
  provenanceRef: 'prov:interaction',
};

const compositeTiers: CapabilityStackCompositeTierRule[] = [
  {
    id: 'composite:b',
    tier: 'B',
    priority: 1,
    minFunctionalCoverageRatio: 0.5,
    minInteractionSatisfiedRatio: 0,
    requireAllCriticalFunctions: false,
    requireAllCriticalInteractions: false,
    requireNoBlockedInteractions: false,
    requireNoConflictedInteractions: false,
    requireNoUnresolvedInteractions: false,
    provenanceRef: 'prov:composite-b',
  },
  {
    id: 'composite:a',
    tier: 'A',
    priority: 2,
    minFunctionalCoverageRatio: 0.75,
    minInteractionSatisfiedRatio: 0.5,
    requireAllCriticalFunctions: false,
    requireAllCriticalInteractions: false,
    requireNoBlockedInteractions: true,
    requireNoConflictedInteractions: true,
    requireNoUnresolvedInteractions: false,
    provenanceRef: 'prov:composite-a',
  },
  {
    id: 'composite:sss',
    tier: 'SSS',
    priority: 3,
    minFunctionalCoverageRatio: 1,
    minInteractionSatisfiedRatio: 1,
    requireAllCriticalFunctions: true,
    requireAllCriticalInteractions: true,
    requireNoBlockedInteractions: true,
    requireNoConflictedInteractions: true,
    requireNoUnresolvedInteractions: true,
    provenanceRef: 'prov:composite-sss',
  },
];

const functional = () =>
  capabilityStackCohesionReceipt(records, stack, functionalTiers);

const relationship = (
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

const interactions = (relationships: readonly SemanticRelationship[]) =>
  capabilityStackInteractionReceipt(
    functional(),
    relationships,
    [interactionRequirement],
    '2026-09-19T01:00:00Z',
  );

describe('HOLNAANATA composite stack cohesion', () => {
  test('functional SSS does not survive as composite SSS when the handoff is missing', () => {
    const f = functional();
    expect(f.tier).toBe('SSS');

    const receipt = capabilityStackCompositeCohesionReceipt(
      f,
      interactions([]),
      compositeTiers,
    );

    expect(receipt.functionalCoverageRatio).toBe(1);
    expect(receipt.interactionSatisfiedRatio).toBe(0);
    expect(receipt.tier).toBe('B');
    expect(receipt.functionalReceiptTierIgnored).toBe(true);
    expect(receipt.tierBasis).toBe('composite-cohesion');
  });

  test('complete functions plus satisfied critical interaction can reach the highest explicit tier', () => {
    const receipt = capabilityStackCompositeCohesionReceipt(
      functional(),
      interactions([relationship('relation:handoff', 'hands-off-to')]),
      compositeTiers,
    );

    expect(receipt.functionalCoverageRatio).toBe(1);
    expect(receipt.interactionSatisfiedRatio).toBe(1);
    expect(receipt.tier).toBe('SSS');
    expect(receipt.matchedTierRuleRef).toBe('composite:sss');
    expect(receipt.criticalUnsatisfiedInteractionRefs).toEqual([]);
  });

  test('blocking evidence prevents tiers whose explicit protocol forbids blocked interactions', () => {
    const receipt = capabilityStackCompositeCohesionReceipt(
      functional(),
      interactions([relationship('relation:block', 'incompatible-with')]),
      compositeTiers,
    );

    expect(receipt.blockedInteractionRefs).toEqual([
      'interaction:perceive-act',
    ]);
    expect(receipt.tier).toBe('B');
  });

  test('the composite tier still never becomes a talent or member-count score', () => {
    const receipt = capabilityStackCompositeCohesionReceipt(
      functional(),
      interactions([relationship('relation:handoff', 'hands-off-to')]),
      compositeTiers,
    );

    expect(receipt.contextBound).toBe(true);
    expect(receipt.tierProtocolExplicit).toBe(true);
    expect(receipt.individualTalentRanked).toBe(false);
    expect(receipt.memberCountBoosted).toBe(false);
    expect(receipt.duplicateCoverageBoosted).toBe(false);
    expect(receipt.capabilityStrengthScored).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.occurrenceClaimed).toBe(false);
  });

  test('modeled composite cohesion remains bounded rather than claiming universal completeness', () => {
    const receipt = capabilityStackCompositeCohesionReceipt(
      functional(),
      interactions([relationship('relation:handoff', 'hands-off-to')]),
      compositeTiers,
    );

    expect(receipt.modeledCohesionDimensions).toEqual([
      'functional',
      'interaction',
    ]);
    expect(receipt.completeCohesionClaimed).toBe(false);
  });

  test('stack and context mismatches fail closed instead of combining unrelated receipts', () => {
    const interaction = interactions([
      relationship('relation:handoff', 'hands-off-to'),
    ]);

    expect(
      capabilityStackCompositeCohesionFindings(
        functional(),
        { ...interaction, stackRef: 'stack:other' },
        compositeTiers,
      ),
    ).toContain('stack mismatch: stack:complete-hand != stack:other');

    expect(
      capabilityStackCompositeCohesionFindings(
        functional(),
        { ...interaction, contextRef: 'context:other' },
        compositeTiers,
      ),
    ).toContain('context mismatch: context:moment != context:other');
  });

  test('tier thresholds and priorities are explicit and validated', () => {
    expect(
      capabilityStackCompositeCohesionFindings(
        functional(),
        interactions([]),
        [
          compositeTiers[0]!,
          {
            ...compositeTiers[1]!,
            priority: compositeTiers[0]!.priority,
          },
        ],
      ),
    ).toContain('composite:a: duplicate composite tier priority 1');

    expect(
      capabilityStackCompositeCohesionFindings(
        functional(),
        interactions([]),
        [
          {
            ...compositeTiers[0]!,
            minInteractionSatisfiedRatio: 1.2,
          },
        ],
      ),
    ).toContain(
      'composite:b: minInteractionSatisfiedRatio must be between 0 and 1',
    );
  });
});
