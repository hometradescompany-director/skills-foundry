import {
  capabilityFindings,
  capabilityStackCohesionReceipt,
  type CapabilityRecord,
  type CapabilityStackFunctionRequirement,
  type CapabilityStackSpec,
} from './capability-dynamics';
import {
  capabilityStackInteractionFindings,
  capabilityStackInteractionReceipt,
  type CapabilityStackInteractionRequirement,
} from './capability-stack-interactions';
import {
  capabilityStackCompositeCohesionFindings,
  capabilityStackCompositeCohesionReceipt,
  type CapabilityStackCompositeTierRule,
} from './capability-stack-composite-cohesion';
import { relationshipFindings, type SemanticRelationship } from './relationship-graph';

export const HOLNAANATA_CAPABILITY_STACK_ASSEMBLY_CONTRACT =
  'HolnaanataCapabilityStackAssembly/v1.0' as const;

export const HOLNAANATA_STACK_ASSEMBLY_MAX_COMBINATIONS = 10_000 as const;

export type CapabilityStackAssemblySurfacePolicy =
  | 'all-qualifying'
  | 'minimal-members';

export interface CapabilityStackAssemblySpec {
  id: string;
  contextRef: string;
  candidateMemberRefs: readonly string[];
  functions: readonly CapabilityStackFunctionRequirement[];
  interactionRequirements: readonly CapabilityStackInteractionRequirement[];
  minimumTierRuleRef: string;
  surfacePolicy: CapabilityStackAssemblySurfacePolicy;
  maxMembers: number;
  maxCombinations: number;
  evaluatedAt: string;
  provenanceRef: string;
}

export interface CapabilityStackAssemblyCandidateReceipt {
  id: string;
  memberRefs: readonly string[];
  memberCount: number;
  functionalCoverageRatio: number;
  interactionSatisfiedRatio: number;
  tier: string | null;
  matchedTierRuleRef: string | null;
  tierPriority: number | null;
  qualifies: boolean;
  uncoveredCriticalFunctionRefs: readonly string[];
  criticalUnsatisfiedInteractionRefs: readonly string[];
  individualTalentRanked: false;
  authorityGranted: false;
  occurrenceClaimed: false;
}

export interface CapabilityStackAssemblyReceipt {
  contract: typeof HOLNAANATA_CAPABILITY_STACK_ASSEMBLY_CONTRACT;
  assemblyRef: string;
  contextRef: string;
  candidateMemberRefs: readonly string[];
  minimumTierRuleRef: string;
  minimumTierPriority: number;
  surfacePolicy: CapabilityStackAssemblySurfacePolicy;
  evaluatedCandidateCount: number;
  searchComplete: boolean;
  searchTruncated: boolean;
  maxCombinations: number;
  candidates: readonly CapabilityStackAssemblyCandidateReceipt[];
  qualifyingCandidateRefs: readonly string[];
  surfacedCandidateRefs: readonly string[];
  minimalQualifyingMemberCount: number | null;
  minimumMemberCountEstablishedWithinCandidateField: boolean;
  explicitContextUsed: true;
  explicitTierProtocolUsed: true;
  individualTalentRanked: false;
  hiddenUtilityScoreUsed: false;
  globalOptimalityClaimed: false;
  autonomousSelectionGranted: false;
  executionGranted: false;
  authorityGranted: false;
  occurrenceClaimed: false;
}

const uniqueSorted = (values: readonly string[]): string[] =>
  [...new Set(values)].sort();

const boundedCombinations = (
  values: readonly string[],
  maxSize: number,
  limit: number,
): { combinations: string[][]; truncated: boolean } => {
  const combinations: string[][] = [];
  let truncated = false;

  const collect = (
    size: number,
    start: number,
    current: string[],
  ): void => {
    if (truncated) return;
    if (current.length === size) {
      if (combinations.length >= limit) {
        truncated = true;
        return;
      }
      combinations.push([...current]);
      return;
    }

    const remainingNeeded = size - current.length;
    for (
      let index = start;
      index <= values.length - remainingNeeded;
      index += 1
    ) {
      if (combinations.length >= limit) {
        truncated = true;
        return;
      }
      current.push(values[index]!);
      collect(size, index + 1, current);
      current.pop();
      if (truncated) return;
    }
  };

  for (let size = 1; size <= maxSize; size += 1) {
    collect(size, 0, []);
    if (truncated) break;
  }

  return { combinations, truncated };
};

const tierPriority = (
  tierRuleRef: string | null,
  tierRules: readonly CapabilityStackCompositeTierRule[],
): number | null =>
  tierRuleRef === null
    ? null
    : tierRules.find((rule) => rule.id === tierRuleRef)?.priority ?? null;

export function capabilityStackAssemblyFindings(
  records: readonly CapabilityRecord[],
  relationships: readonly SemanticRelationship[],
  tierRules: readonly CapabilityStackCompositeTierRule[],
  spec: CapabilityStackAssemblySpec,
): string[] {
  const findings = [
    ...capabilityFindings(records),
    ...relationshipFindings(relationships),
  ];

  if (!spec.id) findings.push('assembly id is required');
  if (!spec.contextRef) findings.push('assembly contextRef is required');
  if (!spec.provenanceRef) findings.push('assembly provenanceRef is required');
  if (
    spec.surfacePolicy !== 'all-qualifying' &&
    spec.surfacePolicy !== 'minimal-members'
  ) {
    findings.push(`unknown assembly surfacePolicy: ${String(spec.surfacePolicy)}`);
  }
  if (!spec.evaluatedAt || !Number.isFinite(Date.parse(spec.evaluatedAt))) {
    findings.push('assembly evaluatedAt must be a valid timestamp');
  }

  if (spec.candidateMemberRefs.length === 0) {
    findings.push('assembly requires at least one candidate member');
  }
  const memberRefs = new Set<string>();
  for (const memberRef of spec.candidateMemberRefs) {
    if (!memberRef) findings.push('candidate memberRef cannot be empty');
    if (memberRefs.has(memberRef)) {
      findings.push(`duplicate candidate memberRef: ${memberRef}`);
    }
    memberRefs.add(memberRef);
  }

  if (
    !Number.isInteger(spec.maxMembers) ||
    spec.maxMembers < 1 ||
    spec.maxMembers > spec.candidateMemberRefs.length
  ) {
    findings.push(
      'maxMembers must be a positive integer no greater than candidate member count',
    );
  }

  if (
    !Number.isInteger(spec.maxCombinations) ||
    spec.maxCombinations < 1 ||
    spec.maxCombinations > HOLNAANATA_STACK_ASSEMBLY_MAX_COMBINATIONS
  ) {
    findings.push(
      `maxCombinations must be an integer between 1 and ${HOLNAANATA_STACK_ASSEMBLY_MAX_COMBINATIONS}`,
    );
  }

  const minimumTier = tierRules.find(
    (rule) => rule.id === spec.minimumTierRuleRef,
  );
  if (!minimumTier) {
    findings.push(
      `unknown minimumTierRuleRef: ${spec.minimumTierRuleRef}`,
    );
  }

  if (findings.length > 0 || spec.candidateMemberRefs.length === 0) {
    return findings;
  }

  try {
    const validationStack: CapabilityStackSpec = {
      id: spec.id,
      contextRef: spec.contextRef,
      memberRefs: uniqueSorted(spec.candidateMemberRefs),
      functions: spec.functions,
      provenanceRef: spec.provenanceRef,
    };
    const functional = capabilityStackCohesionReceipt(
      records,
      validationStack,
    );
    findings.push(
      ...capabilityStackInteractionFindings(
        functional,
        relationships,
        spec.interactionRequirements,
        spec.evaluatedAt,
      ),
    );

    if (findings.length === 0) {
      const interaction = capabilityStackInteractionReceipt(
        functional,
        relationships,
        spec.interactionRequirements,
        spec.evaluatedAt,
      );
      findings.push(
        ...capabilityStackCompositeCohesionFindings(
          functional,
          interaction,
          tierRules,
        ),
      );
    }
  } catch (error) {
    findings.push(
      error instanceof Error
        ? `assembly projection invalid: ${error.message}`
        : 'assembly projection invalid',
    );
  }

  return findings;
}

export function capabilityStackAssemblyReceipt(
  records: readonly CapabilityRecord[],
  relationships: readonly SemanticRelationship[],
  tierRules: readonly CapabilityStackCompositeTierRule[],
  spec: CapabilityStackAssemblySpec,
): CapabilityStackAssemblyReceipt {
  const findings = capabilityStackAssemblyFindings(
    records,
    relationships,
    tierRules,
    spec,
  );
  if (findings.length > 0) {
    throw new Error(
      `Invalid capability stack assembly: ${findings.join(', ')}`,
    );
  }

  const members = uniqueSorted(spec.candidateMemberRefs);
  const minimumTier = tierRules.find(
    (rule) => rule.id === spec.minimumTierRuleRef,
  )!;
  const search = boundedCombinations(
    members,
    spec.maxMembers,
    spec.maxCombinations,
  );

  const candidates = search.combinations.map(
    (memberRefs, index): CapabilityStackAssemblyCandidateReceipt => {
      const stack: CapabilityStackSpec = {
        id: `${spec.id}:candidate:${index + 1}`,
        contextRef: spec.contextRef,
        memberRefs,
        functions: spec.functions,
        provenanceRef: spec.provenanceRef,
      };
      const functional = capabilityStackCohesionReceipt(records, stack);
      const interaction = capabilityStackInteractionReceipt(
        functional,
        relationships,
        spec.interactionRequirements,
        spec.evaluatedAt,
      );
      const composite = capabilityStackCompositeCohesionReceipt(
        functional,
        interaction,
        tierRules,
      );
      const priority = tierPriority(
        composite.matchedTierRuleRef,
        tierRules,
      );

      return {
        id: stack.id,
        memberRefs: [...memberRefs],
        memberCount: memberRefs.length,
        functionalCoverageRatio: functional.coverageRatio,
        interactionSatisfiedRatio: interaction.satisfiedRatio,
        tier: composite.tier,
        matchedTierRuleRef: composite.matchedTierRuleRef,
        tierPriority: priority,
        qualifies:
          priority !== null && priority >= minimumTier.priority,
        uncoveredCriticalFunctionRefs: [
          ...functional.uncoveredCriticalFunctionIds,
        ],
        criticalUnsatisfiedInteractionRefs: [
          ...interaction.criticalUnsatisfiedRequirementRefs,
        ],
        individualTalentRanked: false,
        authorityGranted: false,
        occurrenceClaimed: false,
      };
    },
  );

  const qualifying = candidates.filter((candidate) => candidate.qualifies);
  const minimalQualifyingMemberCount =
    qualifying.length === 0
      ? null
      : Math.min(...qualifying.map((candidate) => candidate.memberCount));

  const surfaced =
    spec.surfacePolicy === 'minimal-members' &&
    minimalQualifyingMemberCount !== null
      ? qualifying.filter(
          (candidate) =>
            candidate.memberCount === minimalQualifyingMemberCount,
        )
      : qualifying;

  return {
    contract: HOLNAANATA_CAPABILITY_STACK_ASSEMBLY_CONTRACT,
    assemblyRef: spec.id,
    contextRef: spec.contextRef,
    candidateMemberRefs: members,
    minimumTierRuleRef: spec.minimumTierRuleRef,
    minimumTierPriority: minimumTier.priority,
    surfacePolicy: spec.surfacePolicy,
    evaluatedCandidateCount: candidates.length,
    searchComplete: !search.truncated,
    searchTruncated: search.truncated,
    maxCombinations: spec.maxCombinations,
    candidates,
    qualifyingCandidateRefs: qualifying.map((candidate) => candidate.id),
    surfacedCandidateRefs: surfaced.map((candidate) => candidate.id),
    minimalQualifyingMemberCount,
    minimumMemberCountEstablishedWithinCandidateField:
      !search.truncated &&
      spec.surfacePolicy === 'minimal-members' &&
      minimalQualifyingMemberCount !== null,
    explicitContextUsed: true,
    explicitTierProtocolUsed: true,
    individualTalentRanked: false,
    hiddenUtilityScoreUsed: false,
    globalOptimalityClaimed: false,
    autonomousSelectionGranted: false,
    executionGranted: false,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
