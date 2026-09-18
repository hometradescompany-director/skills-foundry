import type { EventPossibility } from './engineering-dynamics';
import type {
  WeightedContextConstraint,
  ConstraintFieldProjection,
} from './constraint-field';
import { projectConstraintField } from './constraint-field';

export const HOLNAANATA_COUPLED_FIELD_CONTRACT =
  'HolnaanataCoupledField/v0.7' as const;

export type CouplingStanding = 'declared' | 'observed' | 'tested' | 'hypothesis';
export type CouplingEffect = 'add-constraint' | 'remove-constraint';

export interface CouplingRule {
  id: string;
  sourceActorRef: string;
  sourceEventRef: string;
  targetActorRef: string;
  targetContextRef: string;
  effect: CouplingEffect;
  constraintId: string;
  standing: CouplingStanding;
  provenanceRef: string;
}

export interface CouplingReceipt {
  contract: typeof HOLNAANATA_COUPLED_FIELD_CONTRACT;
  ruleId: string;
  sourceActorRef: string;
  sourceEventRef: string;
  targetActorRef: string;
  targetContextRef: string;
  effect: CouplingEffect;
  constraintId: string;
  applied: boolean;
  standing: CouplingStanding;
  authorityGranted: false;
  occurrenceClaimedForTarget: false;
  causalProofClaimed: false;
}

export interface CoupledFieldResult {
  contract: typeof HOLNAANATA_COUPLED_FIELD_CONTRACT;
  before: ConstraintFieldProjection;
  after: ConstraintFieldProjection;
  targetActorRef: string;
  targetContextRef: string;
  receipts: readonly CouplingReceipt[];
  resultingConstraints: readonly WeightedContextConstraint[];
  authorityGranted: false;
  causalProofClaimed: false;
}

export function couplingFindings(
  rules: readonly CouplingRule[],
): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();

  for (const rule of rules) {
    if (ids.has(rule.id)) findings.push(`duplicate coupling rule id: ${rule.id}`);
    ids.add(rule.id);

    if (!rule.sourceActorRef) findings.push(`${rule.id}: sourceActorRef is required`);
    if (!rule.sourceEventRef) findings.push(`${rule.id}: sourceEventRef is required`);
    if (!rule.targetActorRef) findings.push(`${rule.id}: targetActorRef is required`);
    if (!rule.targetContextRef) findings.push(`${rule.id}: targetContextRef is required`);
    if (!rule.constraintId) findings.push(`${rule.id}: constraintId is required`);
    if (!rule.provenanceRef) findings.push(`${rule.id}: provenanceRef is required`);
  }

  return findings;
}

/**
 * Apply explicit inter-actor coupling rules only when the named source event is
 * present in the observed/accepted source-event set supplied by the caller.
 *
 * The coupling is a model rule, not empirical proof that the source event
 * caused the target change.
 */
export function applyCouplingRules(
  sourceEventRefs: readonly string[],
  baseConstraints: readonly WeightedContextConstraint[],
  availableConstraints: readonly WeightedContextConstraint[],
  rules: readonly CouplingRule[],
): {
  constraints: WeightedContextConstraint[];
  receipts: CouplingReceipt[];
} {
  const findings = couplingFindings(rules);
  if (findings.length > 0) {
    throw new Error(`Invalid coupling rules: ${findings.join(', ')}`);
  }

  const seenEvents = new Set(sourceEventRefs);
  const available = new Map(availableConstraints.map((x) => [x.id, x]));
  const next = new Map(baseConstraints.map((x) => [x.id, x]));
  const receipts: CouplingReceipt[] = [];

  for (const rule of rules) {
    const applied = seenEvents.has(rule.sourceEventRef);

    if (applied) {
      if (rule.effect === 'add-constraint') {
        const constraint = available.get(rule.constraintId);
        if (!constraint) {
          throw new Error(
            `${rule.id}: add-constraint references unavailable constraint ${rule.constraintId}`,
          );
        }
        if (constraint.contextRef !== rule.targetContextRef) {
          throw new Error(
            `${rule.id}: constraint context ${constraint.contextRef} does not match target context ${rule.targetContextRef}`,
          );
        }
        next.set(constraint.id, constraint);
      } else {
        next.delete(rule.constraintId);
      }
    }

    receipts.push({
      contract: HOLNAANATA_COUPLED_FIELD_CONTRACT,
      ruleId: rule.id,
      sourceActorRef: rule.sourceActorRef,
      sourceEventRef: rule.sourceEventRef,
      targetActorRef: rule.targetActorRef,
      targetContextRef: rule.targetContextRef,
      effect: rule.effect,
      constraintId: rule.constraintId,
      applied,
      standing: rule.standing,
      authorityGranted: false,
      occurrenceClaimedForTarget: false,
      causalProofClaimed: false,
    });
  }

  return {
    constraints: [...next.values()].sort((a, b) => a.id.localeCompare(b.id)),
    receipts,
  };
}

export function projectCoupledField(
  targetCandidates: readonly EventPossibility[],
  targetActorRef: string,
  targetContextRef: string,
  sourceEventRefs: readonly string[],
  baseConstraints: readonly WeightedContextConstraint[],
  availableConstraints: readonly WeightedContextConstraint[],
  rules: readonly CouplingRule[],
): CoupledFieldResult {
  const actorCandidates = targetCandidates.filter(
    (candidate) => candidate.actorRef === targetActorRef,
  );

  const before = projectConstraintField(actorCandidates, baseConstraints);
  const applied = applyCouplingRules(
    sourceEventRefs,
    baseConstraints,
    availableConstraints,
    rules.filter(
      (rule) =>
        rule.targetActorRef === targetActorRef &&
        rule.targetContextRef === targetContextRef,
    ),
  );
  const after = projectConstraintField(actorCandidates, applied.constraints);

  return {
    contract: HOLNAANATA_COUPLED_FIELD_CONTRACT,
    before,
    after,
    targetActorRef,
    targetContextRef,
    receipts: applied.receipts,
    resultingConstraints: applied.constraints,
    authorityGranted: false,
    causalProofClaimed: false,
  };
}
