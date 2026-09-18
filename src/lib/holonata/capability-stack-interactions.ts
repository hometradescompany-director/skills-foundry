import type { CapabilityStackCohesionReceipt } from './capability-dynamics';
import {
  activeRelationships,
  relationshipFindings,
  type SemanticRelationship,
} from './relationship-graph';

export const HOLNAANATA_CAPABILITY_STACK_INTERACTION_CONTRACT =
  'HolnaanataCapabilityStackInteraction/v0.7' as const;

export type CapabilityStackInteractionStanding =
  | 'satisfied'
  | 'missing'
  | 'blocked'
  | 'conflicted'
  | 'unresolved';

export interface CapabilityStackInteractionRequirement {
  id: string;
  fromFunctionRef: string;
  toFunctionRef: string;
  acceptedRelationshipTypes: readonly string[];
  blockingRelationshipTypes?: readonly string[];
  critical: boolean;
  sameMemberSatisfies: boolean;
  provenanceRef: string;
}

export interface CapabilityStackInteractionRequirementReceipt {
  requirementRef: string;
  fromFunctionRef: string;
  toFunctionRef: string;
  critical: boolean;
  standing: CapabilityStackInteractionStanding;
  eligibleFromMemberRefs: readonly string[];
  eligibleToMemberRefs: readonly string[];
  internallySatisfiedMemberRefs: readonly string[];
  satisfyingRelationshipRefs: readonly string[];
  blockingRelationshipRefs: readonly string[];
}

export interface CapabilityStackInteractionReceipt {
  contract: typeof HOLNAANATA_CAPABILITY_STACK_INTERACTION_CONTRACT;
  stackRef: string;
  contextRef: string;
  evaluatedAt: string;
  requirements: readonly CapabilityStackInteractionRequirementReceipt[];
  satisfiedRequirementRefs: readonly string[];
  missingRequirementRefs: readonly string[];
  blockedRequirementRefs: readonly string[];
  conflictedRequirementRefs: readonly string[];
  unresolvedRequirementRefs: readonly string[];
  criticalUnsatisfiedRequirementRefs: readonly string[];
  satisfiedRatio: number;
  relationshipGraphReferenced: true;
  relationshipStorageDuplicated: false;
  functionalCoverageRecomputed: false;
  completeCohesionClaimed: false;
  incompatibilityInferredFromMissingRelationship: false;
  heartbeatLivenessClaimed: false;
  authorityGranted: false;
  occurrenceClaimed: false;
}

const unique = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

export function capabilityStackInteractionFindings(
  cohesion: CapabilityStackCohesionReceipt,
  relationships: readonly SemanticRelationship[],
  requirements: readonly CapabilityStackInteractionRequirement[],
  at: string,
): string[] {
  const findings = relationshipFindings(relationships);

  if (!cohesion.stackRef) findings.push('cohesion stackRef is required');
  if (!cohesion.contextRef) findings.push('cohesion contextRef is required');
  if (!at || !Number.isFinite(Date.parse(at))) {
    findings.push('interaction evaluation time must be a valid timestamp');
  }
  if (requirements.length === 0) {
    findings.push('interaction evaluation requires at least one requirement');
  }

  const functionIds = new Set(
    cohesion.functionReceipts.map((item) => item.functionId),
  );
  const requirementIds = new Set<string>();

  for (const requirement of requirements) {
    if (!requirement.id) findings.push('interaction requirement id is required');
    if (requirementIds.has(requirement.id)) {
      findings.push(`duplicate interaction requirement id: ${requirement.id}`);
    }
    requirementIds.add(requirement.id);

    if (!functionIds.has(requirement.fromFunctionRef)) {
      findings.push(
        `${requirement.id}: unknown fromFunctionRef ${requirement.fromFunctionRef}`,
      );
    }
    if (!functionIds.has(requirement.toFunctionRef)) {
      findings.push(
        `${requirement.id}: unknown toFunctionRef ${requirement.toFunctionRef}`,
      );
    }
    if (!requirement.provenanceRef) {
      findings.push(`${requirement.id}: provenanceRef is required`);
    }

    if (requirement.acceptedRelationshipTypes.length === 0) {
      findings.push(
        `${requirement.id}: acceptedRelationshipTypes requires at least one type`,
      );
    }

    const accepted = new Set<string>();
    for (const type of requirement.acceptedRelationshipTypes) {
      if (!type) {
        findings.push(`${requirement.id}: accepted relationship type cannot be empty`);
      }
      if (accepted.has(type)) {
        findings.push(
          `${requirement.id}: duplicate accepted relationship type ${type}`,
        );
      }
      accepted.add(type);
    }

    const blocking = new Set<string>();
    for (const type of requirement.blockingRelationshipTypes ?? []) {
      if (!type) {
        findings.push(`${requirement.id}: blocking relationship type cannot be empty`);
      }
      if (blocking.has(type)) {
        findings.push(
          `${requirement.id}: duplicate blocking relationship type ${type}`,
        );
      }
      if (accepted.has(type)) {
        findings.push(
          `${requirement.id}: relationship type cannot be both accepted and blocking: ${type}`,
        );
      }
      blocking.add(type);
    }
  }

  return findings;
}

export function capabilityStackInteractionReceipt(
  cohesion: CapabilityStackCohesionReceipt,
  relationships: readonly SemanticRelationship[],
  requirements: readonly CapabilityStackInteractionRequirement[],
  at: string,
): CapabilityStackInteractionReceipt {
  const findings = capabilityStackInteractionFindings(
    cohesion,
    relationships,
    requirements,
    at,
  );
  if (findings.length > 0) {
    throw new Error(`Invalid capability stack interaction: ${findings.join(', ')}`);
  }

  const functionById = new Map(
    cohesion.functionReceipts.map((item) => [item.functionId, item] as const),
  );
  const active = activeRelationships(relationships, at);

  const receipts = requirements
    .map((requirement): CapabilityStackInteractionRequirementReceipt => {
      const fromFunction = functionById.get(requirement.fromFunctionRef)!;
      const toFunction = functionById.get(requirement.toFunctionRef)!;
      const fromMembers = unique(fromFunction.contributingActorRefs);
      const toMembers = unique(toFunction.contributingActorRefs);
      const fromSet = new Set(fromMembers);
      const toSet = new Set(toMembers);
      const accepted = new Set(requirement.acceptedRelationshipTypes);
      const blocking = new Set(requirement.blockingRelationshipTypes ?? []);

      const internallySatisfiedMemberRefs = requirement.sameMemberSatisfies
        ? fromMembers.filter((memberRef) => toSet.has(memberRef))
        : [];

      const relevant = active.filter(
        (edge) => fromSet.has(edge.from) && toSet.has(edge.to),
      );
      const satisfyingRelationshipRefs = relevant
        .filter((edge) => accepted.has(edge.type))
        .map((edge) => edge.id)
        .sort();
      const blockingRelationshipRefs = relevant
        .filter((edge) => blocking.has(edge.type))
        .map((edge) => edge.id)
        .sort();

      let standing: CapabilityStackInteractionStanding;
      if (fromMembers.length === 0 || toMembers.length === 0) {
        standing = 'unresolved';
      } else if (
        blockingRelationshipRefs.length > 0 &&
        (satisfyingRelationshipRefs.length > 0 ||
          internallySatisfiedMemberRefs.length > 0)
      ) {
        standing = 'conflicted';
      } else if (blockingRelationshipRefs.length > 0) {
        standing = 'blocked';
      } else if (
        satisfyingRelationshipRefs.length > 0 ||
        internallySatisfiedMemberRefs.length > 0
      ) {
        standing = 'satisfied';
      } else {
        standing = 'missing';
      }

      return {
        requirementRef: requirement.id,
        fromFunctionRef: requirement.fromFunctionRef,
        toFunctionRef: requirement.toFunctionRef,
        critical: requirement.critical,
        standing,
        eligibleFromMemberRefs: fromMembers,
        eligibleToMemberRefs: toMembers,
        internallySatisfiedMemberRefs,
        satisfyingRelationshipRefs,
        blockingRelationshipRefs,
      };
    })
    .sort((left, right) =>
      left.requirementRef.localeCompare(right.requirementRef),
    );

  const refs = (standing: CapabilityStackInteractionStanding): string[] =>
    receipts
      .filter((item) => item.standing === standing)
      .map((item) => item.requirementRef);

  const satisfiedRequirementRefs = refs('satisfied');
  const missingRequirementRefs = refs('missing');
  const blockedRequirementRefs = refs('blocked');
  const conflictedRequirementRefs = refs('conflicted');
  const unresolvedRequirementRefs = refs('unresolved');
  const criticalUnsatisfiedRequirementRefs = receipts
    .filter((item) => item.critical && item.standing !== 'satisfied')
    .map((item) => item.requirementRef);

  return {
    contract: HOLNAANATA_CAPABILITY_STACK_INTERACTION_CONTRACT,
    stackRef: cohesion.stackRef,
    contextRef: cohesion.contextRef,
    evaluatedAt: new Date(Date.parse(at)).toISOString(),
    requirements: receipts,
    satisfiedRequirementRefs,
    missingRequirementRefs,
    blockedRequirementRefs,
    conflictedRequirementRefs,
    unresolvedRequirementRefs,
    criticalUnsatisfiedRequirementRefs,
    satisfiedRatio:
      requirements.length === 0
        ? 0
        : satisfiedRequirementRefs.length / requirements.length,
    relationshipGraphReferenced: true,
    relationshipStorageDuplicated: false,
    functionalCoverageRecomputed: false,
    completeCohesionClaimed: false,
    incompatibilityInferredFromMissingRelationship: false,
    heartbeatLivenessClaimed: false,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
