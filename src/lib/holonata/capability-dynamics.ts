import type { EventPossibility } from './engineering-dynamics';

export const HOLNAANATA_CAPABILITY_DYNAMICS_CONTRACT =
  'HolnaanataCapabilityDynamics/v0.5' as const;

export type CapabilityStanding =
  | 'declared'
  | 'observed'
  | 'tested'
  | 'revoked';

export interface CapabilityRecord {
  id: string;
  actorRef: string;
  capability: string;
  standing: CapabilityStanding;
  basisEventRef: string;
  provenanceRef: string;
}

export interface CapabilityRequirement {
  id: string;
  candidateId: string;
  required: readonly string[];
  provenanceRef: string;
}

export interface CapabilityEvaluation {
  candidateId: string;
  actorRef: string;
  required: readonly string[];
  satisfied: readonly string[];
  missing: readonly string[];
  capabilitySatisfied: boolean;
  authorityGranted: false;
  occurrenceClaimed: false;
}

export interface CapabilityTransition {
  id: string;
  actorRef: string;
  capability: string;
  eventRef: string;
  provenanceRef: string;
  from: CapabilityStanding | 'absent';
  to: CapabilityStanding;
}

export interface CapabilityExpansionReceipt {
  contract: typeof HOLNAANATA_CAPABILITY_DYNAMICS_CONTRACT;
  actorRef: string;
  beforeCapabilities: readonly string[];
  afterCapabilities: readonly string[];
  gainedCapabilities: readonly string[];
  lostCapabilities: readonly string[];
  newlyAttemptableCandidateIds: readonly string[];
  newlyBlockedCandidateIds: readonly string[];
  authorityGranted: false;
  occurrenceClaimed: false;
}

const usableStanding = (standing: CapabilityStanding): boolean =>
  standing === 'observed' || standing === 'tested';

export function capabilityFindings(
  records: readonly CapabilityRecord[],
): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();

  for (const record of records) {
    if (ids.has(record.id)) findings.push(`duplicate capability id: ${record.id}`);
    ids.add(record.id);

    if (!record.actorRef) findings.push(`${record.id}: actorRef is required`);
    if (!record.capability) findings.push(`${record.id}: capability is required`);
    if (!record.basisEventRef) findings.push(`${record.id}: basisEventRef is required`);
    if (!record.provenanceRef) findings.push(`${record.id}: provenanceRef is required`);
  }

  return findings;
}

export function activeCapabilities(
  records: readonly CapabilityRecord[],
  actorRef: string,
): string[] {
  const latest = new Map<string, CapabilityRecord>();

  for (const record of records.filter((x) => x.actorRef === actorRef)) {
    latest.set(record.capability, record);
  }

  return [...latest.values()]
    .filter((record) => usableStanding(record.standing))
    .map((record) => record.capability)
    .sort();
}

export function evaluateCapabilityRequirements(
  candidates: readonly EventPossibility[],
  records: readonly CapabilityRecord[],
  requirements: readonly CapabilityRequirement[],
): CapabilityEvaluation[] {
  const findings = capabilityFindings(records);
  if (findings.length > 0) {
    throw new Error(`Invalid capability records: ${findings.join(', ')}`);
  }

  const requirementByCandidate = new Map(
    requirements.map((requirement) => [requirement.candidateId, requirement]),
  );

  return [...candidates]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((candidate) => {
      const active = new Set(activeCapabilities(records, candidate.actorRef));
      const requirement = requirementByCandidate.get(candidate.id);
      const required = [...(requirement?.required ?? [])].sort();
      const satisfied = required.filter((capability) => active.has(capability));
      const missing = required.filter((capability) => !active.has(capability));

      return {
        candidateId: candidate.id,
        actorRef: candidate.actorRef,
        required,
        satisfied,
        missing,
        capabilitySatisfied: missing.length === 0,
        authorityGranted: false,
        occurrenceClaimed: false,
      };
    });
}

export function applyCapabilityTransitions(
  records: readonly CapabilityRecord[],
  transitions: readonly CapabilityTransition[],
): CapabilityRecord[] {
  const next = [...records];

  for (const transition of transitions) {
    if (!transition.actorRef || !transition.capability) {
      throw new Error(`${transition.id}: actor and capability are required`);
    }
    if (!transition.eventRef || !transition.provenanceRef) {
      throw new Error(`${transition.id}: event and provenance are required`);
    }

    const existing = [...next]
      .reverse()
      .find(
        (record) =>
          record.actorRef === transition.actorRef &&
          record.capability === transition.capability,
      );

    const actualFrom = existing?.standing ?? 'absent';
    if (actualFrom !== transition.from) {
      throw new Error(
        `${transition.id}: expected capability standing ${transition.from}, found ${actualFrom}`,
      );
    }

    next.push({
      id: `capability:${transition.id}`,
      actorRef: transition.actorRef,
      capability: transition.capability,
      standing: transition.to,
      basisEventRef: transition.eventRef,
      provenanceRef: transition.provenanceRef,
    });
  }

  return next;
}

const attemptable = (
  candidates: readonly EventPossibility[],
  records: readonly CapabilityRecord[],
  requirements: readonly CapabilityRequirement[],
  actorRef: string,
): Set<string> =>
  new Set(
    evaluateCapabilityRequirements(candidates, records, requirements)
      .filter((result) => result.actorRef === actorRef && result.capabilitySatisfied)
      .map((result) => result.candidateId),
  );

/**
 * Compare one actor's modeled capability surface before and after attributable
 * capability transitions.
 *
 * "Attemptable" is intentionally weaker than reachable/authorised/occurred.
 * Capability satisfaction only says the declared capability prerequisites are
 * present.
 */
export function capabilityExpansionReceipt(
  candidates: readonly EventPossibility[],
  requirements: readonly CapabilityRequirement[],
  before: readonly CapabilityRecord[],
  after: readonly CapabilityRecord[],
  actorRef: string,
): CapabilityExpansionReceipt {
  const beforeCaps = activeCapabilities(before, actorRef);
  const afterCaps = activeCapabilities(after, actorRef);
  const beforeSet = new Set(beforeCaps);
  const afterSet = new Set(afterCaps);
  const beforeAttemptable = attemptable(candidates, before, requirements, actorRef);
  const afterAttemptable = attemptable(candidates, after, requirements, actorRef);

  return {
    contract: HOLNAANATA_CAPABILITY_DYNAMICS_CONTRACT,
    actorRef,
    beforeCapabilities: beforeCaps,
    afterCapabilities: afterCaps,
    gainedCapabilities: afterCaps.filter((capability) => !beforeSet.has(capability)),
    lostCapabilities: beforeCaps.filter((capability) => !afterSet.has(capability)),
    newlyAttemptableCandidateIds: [...afterAttemptable]
      .filter((id) => !beforeAttemptable.has(id))
      .sort(),
    newlyBlockedCandidateIds: [...beforeAttemptable]
      .filter((id) => !afterAttemptable.has(id))
      .sort(),
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}


export const HOLNAANATA_CAPABILITY_STACK_COHESION_CONTRACT =
  'HolnaanataCapabilityStackCohesion/v0.6' as const;

export interface CapabilityStackFunctionRequirement {
  id: string;
  acceptedCapabilities: readonly string[];
  critical: boolean;
  provenanceRef: string;
}

export interface CapabilityStackSpec {
  id: string;
  contextRef: string;
  memberRefs: readonly string[];
  functions: readonly CapabilityStackFunctionRequirement[];
  provenanceRef: string;
}

export interface CapabilityStackTierRule {
  id: string;
  tier: string;
  priority: number;
  minCoverageRatio: number;
  requireAllCritical: boolean;
  provenanceRef: string;
}

export interface CapabilityStackFunctionReceipt {
  functionId: string;
  acceptedCapabilities: readonly string[];
  critical: boolean;
  contributingActorRefs: readonly string[];
  covered: boolean;
}

export interface CapabilityStackCohesionReceipt {
  contract: typeof HOLNAANATA_CAPABILITY_STACK_COHESION_CONTRACT;
  stackRef: string;
  contextRef: string;
  memberRefs: readonly string[];
  functionReceipts: readonly CapabilityStackFunctionReceipt[];
  coveredFunctionIds: readonly string[];
  uncoveredFunctionIds: readonly string[];
  uncoveredCriticalFunctionIds: readonly string[];
  redundantlyCoveredFunctionIds: readonly string[];
  contributingMemberRefs: readonly string[];
  coverageRatio: number;
  tier: string | null;
  matchedTierRuleRef: string | null;
  tierBasis: 'cohesion';
  functionalCohesionOnly: true;
  completeCohesionClaimed: false;
  individualTalentRanked: false;
  memberCountBoosted: false;
  duplicateCoverageBoosted: false;
  capabilityStrengthScored: false;
  authorityGranted: false;
  occurrenceClaimed: false;
}

export function capabilityStackFindings(
  records: readonly CapabilityRecord[],
  stack: CapabilityStackSpec,
  tierRules: readonly CapabilityStackTierRule[] = [],
): string[] {
  const findings = capabilityFindings(records);

  if (!stack.id) findings.push('stack id is required');
  if (!stack.contextRef) findings.push('stack contextRef is required');
  if (!stack.provenanceRef) findings.push('stack provenanceRef is required');
  if (stack.memberRefs.length === 0) findings.push('stack requires at least one member');

  const memberRefs = new Set<string>();
  for (const memberRef of stack.memberRefs) {
    if (!memberRef) findings.push('stack memberRef is required');
    if (memberRefs.has(memberRef)) {
      findings.push(`duplicate stack memberRef: ${memberRef}`);
    }
    memberRefs.add(memberRef);
  }

  if (stack.functions.length === 0) {
    findings.push('stack requires at least one functional requirement');
  }

  const functionIds = new Set<string>();
  for (const fn of stack.functions) {
    if (!fn.id) findings.push('stack function id is required');
    if (functionIds.has(fn.id)) {
      findings.push(`duplicate stack function id: ${fn.id}`);
    }
    functionIds.add(fn.id);

    if (fn.acceptedCapabilities.length === 0) {
      findings.push(`${fn.id}: acceptedCapabilities requires at least one capability`);
    }
    const capabilitySet = new Set<string>();
    for (const capability of fn.acceptedCapabilities) {
      if (!capability) {
        findings.push(`${fn.id}: accepted capability cannot be empty`);
      }
      if (capabilitySet.has(capability)) {
        findings.push(`${fn.id}: duplicate accepted capability ${capability}`);
      }
      capabilitySet.add(capability);
    }

    if (!fn.provenanceRef) {
      findings.push(`${fn.id}: provenanceRef is required`);
    }
  }

  const tierIds = new Set<string>();
  const tierLabels = new Set<string>();
  const priorities = new Set<number>();

  for (const rule of tierRules) {
    if (!rule.id) findings.push('tier rule id is required');
    if (tierIds.has(rule.id)) findings.push(`duplicate tier rule id: ${rule.id}`);
    tierIds.add(rule.id);

    if (!rule.tier) findings.push(`${rule.id}: tier is required`);
    if (tierLabels.has(rule.tier)) {
      findings.push(`${rule.id}: duplicate tier label ${rule.tier}`);
    }
    tierLabels.add(rule.tier);

    if (!Number.isInteger(rule.priority)) {
      findings.push(`${rule.id}: priority must be an integer`);
    }
    if (priorities.has(rule.priority)) {
      findings.push(`${rule.id}: duplicate tier priority ${rule.priority}`);
    }
    priorities.add(rule.priority);

    if (
      !Number.isFinite(rule.minCoverageRatio) ||
      rule.minCoverageRatio < 0 ||
      rule.minCoverageRatio > 1
    ) {
      findings.push(`${rule.id}: minCoverageRatio must be between 0 and 1`);
    }

    if (!rule.provenanceRef) {
      findings.push(`${rule.id}: provenanceRef is required`);
    }
  }

  return findings;
}

/**
 * Evaluate a context-bound stack by complementary functional coverage.
 *
 * Tier is a property of the composition under an explicit protocol, not an
 * intrinsic ranking of any member. Adding more members or duplicating the same
 * capability does not increase coverage unless a previously uncovered function
 * becomes covered.
 *
 * This v0.6 receipt measures functional cohesion only. Interface quality,
 * handoff quality, conflict, trust, cost and authority remain separate concerns.
 */
export function capabilityStackCohesionReceipt(
  records: readonly CapabilityRecord[],
  stack: CapabilityStackSpec,
  tierRules: readonly CapabilityStackTierRule[] = [],
): CapabilityStackCohesionReceipt {
  const findings = capabilityStackFindings(records, stack, tierRules);
  if (findings.length > 0) {
    throw new Error(`Invalid capability stack: ${findings.join(', ')}`);
  }

  const activeByMember = new Map(
    stack.memberRefs.map(
      (memberRef) =>
        [memberRef, new Set(activeCapabilities(records, memberRef))] as const,
    ),
  );

  const functionReceipts = stack.functions
    .map((fn): CapabilityStackFunctionReceipt => {
      const accepted = new Set(fn.acceptedCapabilities);
      const contributingActorRefs = stack.memberRefs
        .filter((memberRef) =>
          [...(activeByMember.get(memberRef) ?? new Set<string>())].some(
            (capability) => accepted.has(capability),
          ),
        )
        .sort();

      return {
        functionId: fn.id,
        acceptedCapabilities: [...new Set(fn.acceptedCapabilities)].sort(),
        critical: fn.critical,
        contributingActorRefs,
        covered: contributingActorRefs.length > 0,
      };
    })
    .sort((a, b) => a.functionId.localeCompare(b.functionId));

  const coveredFunctionIds = functionReceipts
    .filter((fn) => fn.covered)
    .map((fn) => fn.functionId);
  const uncoveredFunctionIds = functionReceipts
    .filter((fn) => !fn.covered)
    .map((fn) => fn.functionId);
  const uncoveredCriticalFunctionIds = functionReceipts
    .filter((fn) => fn.critical && !fn.covered)
    .map((fn) => fn.functionId);
  const redundantlyCoveredFunctionIds = functionReceipts
    .filter((fn) => fn.contributingActorRefs.length > 1)
    .map((fn) => fn.functionId);
  const contributingMemberRefs = [
    ...new Set(functionReceipts.flatMap((fn) => fn.contributingActorRefs)),
  ].sort();

  const coverageRatio =
    functionReceipts.length === 0
      ? 0
      : coveredFunctionIds.length / functionReceipts.length;

  const matchedTierRule =
    [...tierRules]
      .sort(
        (left, right) =>
          right.priority - left.priority || left.id.localeCompare(right.id),
      )
      .find(
        (rule) =>
          coverageRatio >= rule.minCoverageRatio &&
          (!rule.requireAllCritical ||
            uncoveredCriticalFunctionIds.length === 0),
      ) ?? null;

  return {
    contract: HOLNAANATA_CAPABILITY_STACK_COHESION_CONTRACT,
    stackRef: stack.id,
    contextRef: stack.contextRef,
    memberRefs: [...stack.memberRefs].sort(),
    functionReceipts,
    coveredFunctionIds,
    uncoveredFunctionIds,
    uncoveredCriticalFunctionIds,
    redundantlyCoveredFunctionIds,
    contributingMemberRefs,
    coverageRatio,
    tier: matchedTierRule?.tier ?? null,
    matchedTierRuleRef: matchedTierRule?.id ?? null,
    tierBasis: 'cohesion',
    functionalCohesionOnly: true,
    completeCohesionClaimed: false,
    individualTalentRanked: false,
    memberCountBoosted: false,
    duplicateCoverageBoosted: false,
    capabilityStrengthScored: false,
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}
