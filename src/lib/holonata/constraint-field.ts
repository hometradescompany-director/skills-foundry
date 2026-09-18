import type {
  ContextConstraint,
  EventPossibility,
  ReachableEventProjection,
} from './engineering-dynamics';
import { projectReachableEvents } from './engineering-dynamics';

export const HOLNAANATA_CONSTRAINT_FIELD_CONTRACT =
  'HolnaanataConstraintField/v0.1' as const;

export type ConstraintPressure = 'hard' | 'soft';

export interface WeightedContextConstraint extends ContextConstraint {
  pressure: ConstraintPressure;
  /**
   * 0..1. Hard constraints still use ordinary include/exclude reachability.
   * Soft constraints only contribute comparative pressure and never erase a
   * candidate by themselves.
   */
  strength: number;
}

export interface CandidatePressure {
  candidateId: string;
  totalPressure: number;
  pressureRefs: readonly string[];
}

export interface ConstraintFieldProjection {
  contract: typeof HOLNAANATA_CONSTRAINT_FIELD_CONTRACT;
  reachability: ReachableEventProjection;
  pressure: readonly CandidatePressure[];
  leastPressuredCandidateIds: readonly string[];
  authorityGranted: false;
  occurrenceClaimed: false;
}

export interface ConstraintDelta {
  beforeReachableIds: readonly string[];
  afterReachableIds: readonly string[];
  newlyReachableIds: readonly string[];
  newlyEliminatedIds: readonly string[];
  unchangedReachableIds: readonly string[];
}

export interface ConstraintContribution {
  constraintId: string;
  reachableWith: number;
  reachableWithout: number;
  marginalElimination: number;
}

const matches = (
  candidate: EventPossibility,
  constraint: WeightedContextConstraint,
): boolean => {
  const match = constraint.match;
  if (match.actorRef !== undefined && candidate.actorRef !== match.actorRef) return false;
  if (match.eventType !== undefined && candidate.eventType !== match.eventType) return false;
  if (match.subjectRef !== undefined && candidate.subjectRef !== match.subjectRef) return false;
  if (match.tag !== undefined && !(candidate.tags ?? []).includes(match.tag)) return false;
  return true;
};

export function weightedConstraintFindings(
  constraints: readonly WeightedContextConstraint[],
): string[] {
  const findings: string[] = [];
  const ids = new Set<string>();

  for (const constraint of constraints) {
    if (ids.has(constraint.id)) findings.push(`duplicate constraint id: ${constraint.id}`);
    ids.add(constraint.id);
    if (!Number.isFinite(constraint.strength) || constraint.strength < 0 || constraint.strength > 1) {
      findings.push(`${constraint.id}: strength must be finite within 0..1`);
    }
    if (!constraint.contextRef) findings.push(`${constraint.id}: contextRef is required`);
    if (!constraint.basisEventRef) findings.push(`${constraint.id}: basisEventRef is required`);
    if (!constraint.provenanceRef) findings.push(`${constraint.id}: provenanceRef is required`);
  }

  return findings;
}

/**
 * Hard constraints determine reachability. Soft constraints rank the remaining
 * possibility-space by modeled pressure only.
 *
 * Pressure is not probability, preference, authority, causation or destiny.
 */
export function projectConstraintField(
  candidates: readonly EventPossibility[],
  constraints: readonly WeightedContextConstraint[],
): ConstraintFieldProjection {
  const findings = weightedConstraintFindings(constraints);
  if (findings.length > 0) throw new Error(`Invalid constraint field: ${findings.join(', ')}`);

  const hard = constraints
    .filter((x) => x.pressure === 'hard')
    .map(({ pressure: _pressure, strength: _strength, ...constraint }) => constraint);

  const reachability = projectReachableEvents(candidates, hard);

  const pressure = reachability.reachable.map((candidate) => {
    const applied = constraints.filter(
      (constraint) =>
        constraint.pressure === 'soft' &&
        constraint.effect === 'exclude' &&
        matches(candidate, constraint),
    );
    return {
      candidateId: candidate.id,
      totalPressure: applied.reduce((sum, x) => sum + x.strength, 0),
      pressureRefs: applied.map((x) => x.id).sort(),
    };
  });

  const minimum =
    pressure.length === 0 ? undefined : Math.min(...pressure.map((x) => x.totalPressure));

  return {
    contract: HOLNAANATA_CONSTRAINT_FIELD_CONTRACT,
    reachability,
    pressure,
    leastPressuredCandidateIds:
      minimum === undefined
        ? []
        : pressure
            .filter((x) => x.totalPressure === minimum)
            .map((x) => x.candidateId)
            .sort(),
    authorityGranted: false,
    occurrenceClaimed: false,
  };
}

export function compareConstraintFields(
  before: ConstraintFieldProjection,
  after: ConstraintFieldProjection,
): ConstraintDelta {
  const a = new Set(before.reachability.reachable.map((x) => x.id));
  const b = new Set(after.reachability.reachable.map((x) => x.id));

  return {
    beforeReachableIds: [...a].sort(),
    afterReachableIds: [...b].sort(),
    newlyReachableIds: [...b].filter((id) => !a.has(id)).sort(),
    newlyEliminatedIds: [...a].filter((id) => !b.has(id)).sort(),
    unchangedReachableIds: [...a].filter((id) => b.has(id)).sort(),
  };
}

/**
 * Counterfactual sensitivity: remove one hard constraint at a time and measure
 * only how many candidates return to the modeled reachable set.
 *
 * This is not a causal effect estimate. It is a structural contribution within
 * the declared model.
 */
export function constraintContributions(
  candidates: readonly EventPossibility[],
  constraints: readonly WeightedContextConstraint[],
): ConstraintContribution[] {
  const base = projectConstraintField(candidates, constraints);
  const baseCount = base.reachability.reachable.length;

  return constraints
    .filter((x) => x.pressure === 'hard')
    .map((constraint) => {
      const without = projectConstraintField(
        candidates,
        constraints.filter((x) => x.id !== constraint.id),
      );
      const withoutCount = without.reachability.reachable.length;
      return {
        constraintId: constraint.id,
        reachableWith: baseCount,
        reachableWithout: withoutCount,
        marginalElimination: Math.max(0, withoutCount - baseCount),
      };
    })
    .sort((a, b) => a.constraintId.localeCompare(b.constraintId));
}
