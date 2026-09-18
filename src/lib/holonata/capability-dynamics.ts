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
