import type { CapabilityStackCohesionReceipt } from './capability-dynamics';
import type { CapabilityStackInteractionReceipt } from './capability-stack-interactions';

export const HOLNAANATA_CAPABILITY_STACK_COMPOSITE_COHESION_CONTRACT =
  'HolnaanataCapabilityStackCompositeCohesion/v0.8' as const;

export interface CapabilityStackCompositeTierRule {
  id: string;
  tier: string;
  priority: number;
  minFunctionalCoverageRatio: number;
  minInteractionSatisfiedRatio: number;
  requireAllCriticalFunctions: boolean;
  requireAllCriticalInteractions: boolean;
  requireNoBlockedInteractions: boolean;
  requireNoConflictedInteractions: boolean;
  requireNoUnresolvedInteractions: boolean;
  provenanceRef: string;
}

export interface CapabilityStackCompositeCohesionReceipt {
  contract: typeof HOLNAANATA_CAPABILITY_STACK_COMPOSITE_COHESION_CONTRACT;
  stackRef: string;
  contextRef: string;
  functionalCoverageRatio: number;
  interactionSatisfiedRatio: number;
  uncoveredCriticalFunctionRefs: readonly string[];
  criticalUnsatisfiedInteractionRefs: readonly string[];
  blockedInteractionRefs: readonly string[];
  conflictedInteractionRefs: readonly string[];
  unresolvedInteractionRefs: readonly string[];
  tier: string | null;
  matchedTierRuleRef: string | null;
  tierBasis: 'composite-cohesion';
  modeledCohesionDimensions: readonly ['functional', 'interaction'];
  functionalReceiptTierIgnored: true;
  tierProtocolExplicit: true;
  contextBound: true;
  individualTalentRanked: false;
  memberCountBoosted: false;
  duplicateCoverageBoosted: false;
  capabilityStrengthScored: false;
  completeCohesionClaimed: false;
  authorityGranted: false;
  occurrenceClaimed: false;
}

const ratioFinding = (
  owner: string,
  field: string,
  value: number,
): string | null =>
  !Number.isFinite(value) || value < 0 || value > 1
    ? `${owner}: ${field} must be between 0 and 1`
    : null;

export function capabilityStackCompositeCohesionFindings(
  functional: CapabilityStackCohesionReceipt,
  interaction: CapabilityStackInteractionReceipt,
  tierRules: readonly CapabilityStackCompositeTierRule[],
): string[] {
  const findings: string[] = [];

  if (!functional.stackRef) findings.push('functional stackRef is required');
  if (!functional.contextRef) findings.push('functional contextRef is required');
  if (!interaction.stackRef) findings.push('interaction stackRef is required');
  if (!interaction.contextRef) findings.push('interaction contextRef is required');

  if (functional.stackRef !== interaction.stackRef) {
    findings.push(
      `stack mismatch: ${functional.stackRef} != ${interaction.stackRef}`,
    );
  }
  if (functional.contextRef !== interaction.contextRef) {
    findings.push(
      `context mismatch: ${functional.contextRef} != ${interaction.contextRef}`,
    );
  }

  const functionalRatioFinding = ratioFinding(
    'functional receipt',
    'coverageRatio',
    functional.coverageRatio,
  );
  if (functionalRatioFinding) findings.push(functionalRatioFinding);

  const interactionRatioFinding = ratioFinding(
    'interaction receipt',
    'satisfiedRatio',
    interaction.satisfiedRatio,
  );
  if (interactionRatioFinding) findings.push(interactionRatioFinding);

  if (tierRules.length === 0) {
    findings.push('composite cohesion requires at least one tier rule');
  }

  const ids = new Set<string>();
  const labels = new Set<string>();
  const priorities = new Set<number>();

  for (const rule of tierRules) {
    if (!rule.id) findings.push('composite tier rule id is required');
    if (ids.has(rule.id)) {
      findings.push(`duplicate composite tier rule id: ${rule.id}`);
    }
    ids.add(rule.id);

    if (!rule.tier) findings.push(`${rule.id}: tier is required`);
    if (labels.has(rule.tier)) {
      findings.push(`${rule.id}: duplicate composite tier label ${rule.tier}`);
    }
    labels.add(rule.tier);

    if (!Number.isInteger(rule.priority)) {
      findings.push(`${rule.id}: priority must be an integer`);
    }
    if (priorities.has(rule.priority)) {
      findings.push(`${rule.id}: duplicate composite tier priority ${rule.priority}`);
    }
    priorities.add(rule.priority);

    const functionalThresholdFinding = ratioFinding(
      rule.id,
      'minFunctionalCoverageRatio',
      rule.minFunctionalCoverageRatio,
    );
    if (functionalThresholdFinding) findings.push(functionalThresholdFinding);

    const interactionThresholdFinding = ratioFinding(
      rule.id,
      'minInteractionSatisfiedRatio',
      rule.minInteractionSatisfiedRatio,
    );
    if (interactionThresholdFinding) findings.push(interactionThresholdFinding);

    if (!rule.provenanceRef) {
      findings.push(`${rule.id}: provenanceRef is required`);
    }
  }

  return findings;
}

const ruleMatches = (
  rule: CapabilityStackCompositeTierRule,
  functional: CapabilityStackCohesionReceipt,
  interaction: CapabilityStackInteractionReceipt,
): boolean =>
  functional.coverageRatio >= rule.minFunctionalCoverageRatio &&
  interaction.satisfiedRatio >= rule.minInteractionSatisfiedRatio &&
  (!rule.requireAllCriticalFunctions ||
    functional.uncoveredCriticalFunctionIds.length === 0) &&
  (!rule.requireAllCriticalInteractions ||
    interaction.criticalUnsatisfiedRequirementRefs.length === 0) &&
  (!rule.requireNoBlockedInteractions ||
    interaction.blockedRequirementRefs.length === 0) &&
  (!rule.requireNoConflictedInteractions ||
    interaction.conflictedRequirementRefs.length === 0) &&
  (!rule.requireNoUnresolvedInteractions ||
    interaction.unresolvedRequirementRefs.length === 0);

export function capabilityStackCompositeCohesionReceipt(
  functional: CapabilityStackCohesionReceipt,
  interaction: CapabilityStackInteractionReceipt,
  tierRules: readonly CapabilityStackCompositeTierRule[],
): CapabilityStackCompositeCohesionReceipt {
  const findings = capabilityStackCompositeCohesionFindings(
    functional,
    interaction,
    tierRules,
  );
  if (findings.length > 0) {
    throw new Error(
      `Invalid capability stack composite cohesion: ${findings.join(', ')}`,
    );
  }

  const matchedTierRule =
    [...tierRules]
      .sort(
        (left, right) =>
          right.priority - left.priority || left.id.localeCompare(right.id),
      )
      .find((rule) => ruleMatches(rule, functional, interaction)) ?? null;

  return {
    contract: HOLNAANATA_CAPABILITY_STACK_COMPOSITE_COHESION_CONTRACT,
    stackRef: functional.stackRef,
    contextRef: functional.contextRef,
    functionalCoverageRatio: functional.coverageRatio,
    interactionSatisfiedRatio: interaction.satisfiedRatio,
    uncoveredCriticalFunctionRefs: [...functional.uncoveredCriticalFunctionIds],
    criticalUnsatisfiedInteractionRefs: [
      ...interaction.criticalUnsatisfiedRequirementRefs,
    ],
    blockedInteractionRefs: [...interaction.blockedRequirementRefs],
    conflictedInteractionRefs: [...interaction.conflictedRequirementRefs],
    unresolvedInteractionRefs: [...interaction.unresolvedRequirementRefs],
    tier: matchedTierRule?.tier ?? null,
    matchedTierRuleRef: matchedTierRule?.id ?? null,
    tierBasis: 'composite-cohesion',
    modeledCohesionDimensions: ['functional', 'interaction'],
    functionalReceiptTierIgnored: true,
    tierProtocolExplicit: true,
    contextBound: true,
    individualTalentRanked: false,
    memberCountBoosted: false,
    duplicateCoverageBoosted: false,
    capabilityStrengthScored: false,
    completeCohesionClaimed: false,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
