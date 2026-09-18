import {
  capabilityStackCohesionReceipt,
  type CapabilityRecord,
  type CapabilityStackSpec,
} from './capability-dynamics';
import {
  capabilityStackInteractionReceipt,
  type CapabilityStackInteractionRequirement,
} from './capability-stack-interactions';
import {
  capabilityStackCompositeCohesionReceipt,
  capabilityStackCompositeCohesionFindings,
  type CapabilityStackCompositeCohesionReceipt,
  type CapabilityStackCompositeTierRule,
} from './capability-stack-composite-cohesion';
import { relationshipFindings, type SemanticRelationship } from './relationship-graph';

export const HOLNAANATA_CAPABILITY_STACK_RESILIENCE_CONTRACT =
  'HolnaanataCapabilityStackResilience/v0.9' as const;

export type CapabilityStackPerturbation =
  | {
      id: string;
      kind: 'remove-member';
      memberRef: string;
      provenanceRef: string;
    }
  | {
      id: string;
      kind: 'remove-relationship';
      relationshipRef: string;
      provenanceRef: string;
    }
  | {
      id: string;
      kind: 'suppress-capability';
      actorRef: string;
      capability: string;
      provenanceRef: string;
    };

export type CapabilityStackResilienceStanding =
  | 'preserved'
  | 'degraded'
  | 'tier-collapsed'
  | 'improved'
  | 'unresolved';

export interface CapabilityStackResilienceScenarioReceipt {
  perturbationRef: string;
  kind: CapabilityStackPerturbation['kind'];
  standing: CapabilityStackResilienceStanding;
  remainingMemberRefs: readonly string[];
  functionalCoverageRatio: number;
  interactionSatisfiedRatio: number;
  uncoveredCriticalFunctionRefs: readonly string[];
  criticalUnsatisfiedInteractionRefs: readonly string[];
  tier: string | null;
  matchedTierRuleRef: string | null;
  tierPriority: number | null;
  zeroMemberProjection: boolean;
  scenarioOnly: true;
  externalOccurrenceClaimed: false;
}

export interface CapabilityStackResilienceReceipt {
  contract: typeof HOLNAANATA_CAPABILITY_STACK_RESILIENCE_CONTRACT;
  stackRef: string;
  contextRef: string;
  baselineTier: string | null;
  baselineTierRuleRef: string | null;
  baselineTierPriority: number | null;
  scenarios: readonly CapabilityStackResilienceScenarioReceipt[];
  preservedScenarioRefs: readonly string[];
  degradedScenarioRefs: readonly string[];
  tierCollapsedScenarioRefs: readonly string[];
  improvedScenarioRefs: readonly string[];
  unresolvedScenarioRefs: readonly string[];
  singlePointTierCollapseScenarioRefs: readonly string[];
  preservedScenarioRatio: number;
  perturbationModelOnly: true;
  resilienceScoreClaimed: false;
  redundancyRewardedWithoutEvidence: false;
  removalAssumedHarmful: false;
  causalProofClaimed: false;
  authorityGranted: false;
  occurrenceClaimed: false;
}

const tierPriority = (
  receipt: Pick<
    CapabilityStackCompositeCohesionReceipt,
    'matchedTierRuleRef'
  >,
  tierRules: readonly CapabilityStackCompositeTierRule[],
): number | null => {
  if (!receipt.matchedTierRuleRef) return null;
  return (
    tierRules.find((rule) => rule.id === receipt.matchedTierRuleRef)?.priority ??
    null
  );
};

const standingFromPriorities = (
  baseline: number | null,
  scenario: number | null,
  zeroMemberProjection: boolean,
): CapabilityStackResilienceStanding => {
  if (zeroMemberProjection) return 'tier-collapsed';
  if (baseline === null && scenario === null) return 'unresolved';
  if (baseline === null && scenario !== null) return 'improved';
  if (baseline !== null && scenario === null) return 'tier-collapsed';
  if (scenario! > baseline!) return 'improved';
  if (scenario! < baseline!) return 'degraded';
  return 'preserved';
};

export function capabilityStackResilienceFindings(
  records: readonly CapabilityRecord[],
  stack: CapabilityStackSpec,
  relationships: readonly SemanticRelationship[],
  interactionRequirements: readonly CapabilityStackInteractionRequirement[],
  tierRules: readonly CapabilityStackCompositeTierRule[],
  perturbations: readonly CapabilityStackPerturbation[],
  evaluatedAt: string,
): string[] {
  const findings = relationshipFindings(relationships);

  if (!evaluatedAt || !Number.isFinite(Date.parse(evaluatedAt))) {
    findings.push('resilience evaluation time must be a valid timestamp');
  }
  if (perturbations.length === 0) {
    findings.push('resilience evaluation requires at least one perturbation');
  }

  const memberRefs = new Set(stack.memberRefs);
  const relationshipRefs = new Set(relationships.map((item) => item.id));
  const ids = new Set<string>();

  for (const perturbation of perturbations) {
    if (!perturbation.id) findings.push('perturbation id is required');
    if (ids.has(perturbation.id)) {
      findings.push(`duplicate perturbation id: ${perturbation.id}`);
    }
    ids.add(perturbation.id);

    if (!perturbation.provenanceRef) {
      findings.push(`${perturbation.id}: provenanceRef is required`);
    }

    if (perturbation.kind === 'remove-member') {
      if (!memberRefs.has(perturbation.memberRef)) {
        findings.push(
          `${perturbation.id}: unknown memberRef ${perturbation.memberRef}`,
        );
      }
    }

    if (perturbation.kind === 'remove-relationship') {
      if (!relationshipRefs.has(perturbation.relationshipRef)) {
        findings.push(
          `${perturbation.id}: unknown relationshipRef ${perturbation.relationshipRef}`,
        );
      }
    }

    if (perturbation.kind === 'suppress-capability') {
      if (!memberRefs.has(perturbation.actorRef)) {
        findings.push(
          `${perturbation.id}: actorRef is not a stack member ${perturbation.actorRef}`,
        );
      }
      if (
        !records.some(
          (record) =>
            record.actorRef === perturbation.actorRef &&
            record.capability === perturbation.capability,
        )
      ) {
        findings.push(
          `${perturbation.id}: capability not found for actor ${perturbation.capability}`,
        );
      }
    }
  }

  if (findings.length > 0) return findings;

  try {
    const functional = capabilityStackCohesionReceipt(records, stack);
    const interaction = capabilityStackInteractionReceipt(
      functional,
      relationships,
      interactionRequirements,
      evaluatedAt,
    );
    findings.push(
      ...capabilityStackCompositeCohesionFindings(
        functional,
        interaction,
        tierRules,
      ),
    );
  } catch (error) {
    findings.push(
      error instanceof Error
        ? `baseline projection invalid: ${error.message}`
        : 'baseline projection invalid',
    );
  }

  return findings;
}

export function capabilityStackResilienceReceipt(
  records: readonly CapabilityRecord[],
  stack: CapabilityStackSpec,
  relationships: readonly SemanticRelationship[],
  interactionRequirements: readonly CapabilityStackInteractionRequirement[],
  tierRules: readonly CapabilityStackCompositeTierRule[],
  perturbations: readonly CapabilityStackPerturbation[],
  evaluatedAt: string,
): CapabilityStackResilienceReceipt {
  const findings = capabilityStackResilienceFindings(
    records,
    stack,
    relationships,
    interactionRequirements,
    tierRules,
    perturbations,
    evaluatedAt,
  );
  if (findings.length > 0) {
    throw new Error(
      `Invalid capability stack resilience evaluation: ${findings.join(', ')}`,
    );
  }

  const baselineFunctional = capabilityStackCohesionReceipt(records, stack);
  const baselineInteraction = capabilityStackInteractionReceipt(
    baselineFunctional,
    relationships,
    interactionRequirements,
    evaluatedAt,
  );
  const baselineComposite = capabilityStackCompositeCohesionReceipt(
    baselineFunctional,
    baselineInteraction,
    tierRules,
  );
  const baselinePriority = tierPriority(baselineComposite, tierRules);

  const scenarios = perturbations
    .map(
      (perturbation): CapabilityStackResilienceScenarioReceipt => {
        const projectedMembers =
          perturbation.kind === 'remove-member'
            ? stack.memberRefs.filter(
                (memberRef) => memberRef !== perturbation.memberRef,
              )
            : [...stack.memberRefs];

        const zeroMemberProjection = projectedMembers.length === 0;

        if (zeroMemberProjection) {
          return {
            perturbationRef: perturbation.id,
            kind: perturbation.kind,
            standing: 'tier-collapsed',
            remainingMemberRefs: [],
            functionalCoverageRatio: 0,
            interactionSatisfiedRatio: 0,
            uncoveredCriticalFunctionRefs: stack.functions
              .filter((item) => item.critical)
              .map((item) => item.id)
              .sort(),
            criticalUnsatisfiedInteractionRefs: interactionRequirements
              .filter((item) => item.critical)
              .map((item) => item.id)
              .sort(),
            tier: null,
            matchedTierRuleRef: null,
            tierPriority: null,
            zeroMemberProjection: true,
            scenarioOnly: true,
            externalOccurrenceClaimed: false,
          };
        }

        const projectedStack: CapabilityStackSpec = {
          ...stack,
          id: `${stack.id}:scenario:${perturbation.id}`,
          memberRefs: projectedMembers,
        };

        const projectedRecords =
          perturbation.kind === 'suppress-capability'
            ? records.filter(
                (record) =>
                  !(
                    record.actorRef === perturbation.actorRef &&
                    record.capability === perturbation.capability
                  ),
              )
            : [...records];

        const projectedRelationships =
          perturbation.kind === 'remove-relationship'
            ? relationships.filter(
                (relationship) =>
                  relationship.id !== perturbation.relationshipRef,
              )
            : [...relationships];

        const functional = capabilityStackCohesionReceipt(
          projectedRecords,
          projectedStack,
        );
        const interaction = capabilityStackInteractionReceipt(
          functional,
          projectedRelationships,
          interactionRequirements,
          evaluatedAt,
        );

        const functionalForComposite = {
          ...functional,
          stackRef: stack.id,
        };
        const interactionForComposite = {
          ...interaction,
          stackRef: stack.id,
        };
        const composite = capabilityStackCompositeCohesionReceipt(
          functionalForComposite,
          interactionForComposite,
          tierRules,
        );
        const priority = tierPriority(composite, tierRules);

        return {
          perturbationRef: perturbation.id,
          kind: perturbation.kind,
          standing: standingFromPriorities(
            baselinePriority,
            priority,
            false,
          ),
          remainingMemberRefs: [...projectedMembers].sort(),
          functionalCoverageRatio: functional.coverageRatio,
          interactionSatisfiedRatio: interaction.satisfiedRatio,
          uncoveredCriticalFunctionRefs: [
            ...functional.uncoveredCriticalFunctionIds,
          ],
          criticalUnsatisfiedInteractionRefs: [
            ...interaction.criticalUnsatisfiedRequirementRefs,
          ],
          tier: composite.tier,
          matchedTierRuleRef: composite.matchedTierRuleRef,
          tierPriority: priority,
          zeroMemberProjection: false,
          scenarioOnly: true,
          externalOccurrenceClaimed: false,
        };
      },
    )
    .sort((left, right) =>
      left.perturbationRef.localeCompare(right.perturbationRef),
    );

  const refs = (standing: CapabilityStackResilienceStanding): string[] =>
    scenarios
      .filter((scenario) => scenario.standing === standing)
      .map((scenario) => scenario.perturbationRef);

  const preservedScenarioRefs = refs('preserved');
  const degradedScenarioRefs = refs('degraded');
  const tierCollapsedScenarioRefs = refs('tier-collapsed');
  const improvedScenarioRefs = refs('improved');
  const unresolvedScenarioRefs = refs('unresolved');

  return {
    contract: HOLNAANATA_CAPABILITY_STACK_RESILIENCE_CONTRACT,
    stackRef: stack.id,
    contextRef: stack.contextRef,
    baselineTier: baselineComposite.tier,
    baselineTierRuleRef: baselineComposite.matchedTierRuleRef,
    baselineTierPriority: baselinePriority,
    scenarios,
    preservedScenarioRefs,
    degradedScenarioRefs,
    tierCollapsedScenarioRefs,
    improvedScenarioRefs,
    unresolvedScenarioRefs,
    singlePointTierCollapseScenarioRefs: [...tierCollapsedScenarioRefs],
    preservedScenarioRatio:
      scenarios.length === 0
        ? 0
        : preservedScenarioRefs.length / scenarios.length,
    perturbationModelOnly: true,
    resilienceScoreClaimed: false,
    redundancyRewardedWithoutEvidence: false,
    removalAssumedHarmful: false,
    causalProofClaimed: false,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
