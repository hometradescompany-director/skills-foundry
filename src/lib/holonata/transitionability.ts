import type {
  EventPossibility,
  ReachableEventProjection,
} from './engineering-dynamics';
import type {
  ConstraintFieldProjection,
  WeightedContextConstraint,
} from './constraint-field';
import { projectConstraintField } from './constraint-field';

export const HOLNAANATA_TRANSITIONABILITY_CONTRACT =
  'HolnaanataTransitionability/v0.2' as const;

export interface ActorTransitionability {
  actorRef: string;
  totalCandidates: number;
  reachableCandidates: number;
  transitionability: number;
}

export interface TransitionabilityMeasure {
  contract: typeof HOLNAANATA_TRANSITIONABILITY_CONTRACT;
  totalCandidates: number;
  reachableCandidates: number;
  transitionability: number;
  byActor: readonly ActorTransitionability[];
  authorityGranted: false;
  preferenceClaimed: false;
  occurrenceClaimed: false;
}

export interface ContextPerturbationMeasure {
  beforeReachable: number;
  afterReachable: number;
  gainedIds: readonly string[];
  lostIds: readonly string[];
  retainedIds: readonly string[];
  symmetricDifference: number;
  normalizedDifference: number;
}

export interface ConstraintCandidateCell {
  constraintId: string;
  candidateId: string;
  hardEliminates: boolean;
  softPressure: number;
}

const ratio = (part: number, whole: number): number =>
  whole === 0 ? 0 : part / whole;

export function measureTransitionability(
  candidates: readonly EventPossibility[],
  projection: ReachableEventProjection,
): TransitionabilityMeasure {
  const actorRefs = [...new Set(candidates.map((x) => x.actorRef))].sort();
  const reachable = new Set(projection.reachable.map((x) => x.id));

  return {
    contract: HOLNAANATA_TRANSITIONABILITY_CONTRACT,
    totalCandidates: candidates.length,
    reachableCandidates: reachable.size,
    transitionability: ratio(reachable.size, candidates.length),
    byActor: actorRefs.map((actorRef) => {
      const actorCandidates = candidates.filter((x) => x.actorRef === actorRef);
      const reachableCandidates = actorCandidates.filter((x) => reachable.has(x.id)).length;
      return {
        actorRef,
        totalCandidates: actorCandidates.length,
        reachableCandidates,
        transitionability: ratio(reachableCandidates, actorCandidates.length),
      };
    }),
    authorityGranted: false,
    preferenceClaimed: false,
    occurrenceClaimed: false,
  };
}

export function measureContextPerturbation(
  before: ConstraintFieldProjection,
  after: ConstraintFieldProjection,
): ContextPerturbationMeasure {
  const a = new Set(before.reachability.reachable.map((x) => x.id));
  const b = new Set(after.reachability.reachable.map((x) => x.id));
  const union = new Set([...a, ...b]);
  const gainedIds = [...b].filter((id) => !a.has(id)).sort();
  const lostIds = [...a].filter((id) => !b.has(id)).sort();
  const retainedIds = [...a].filter((id) => b.has(id)).sort();
  const symmetricDifference = gainedIds.length + lostIds.length;

  return {
    beforeReachable: a.size,
    afterReachable: b.size,
    gainedIds,
    lostIds,
    retainedIds,
    symmetricDifference,
    normalizedDifference: ratio(symmetricDifference, union.size),
  };
}

const matches = (
  candidate: EventPossibility,
  constraint: WeightedContextConstraint,
): boolean => {
  const m = constraint.match;
  if (m.actorRef !== undefined && candidate.actorRef !== m.actorRef) return false;
  if (m.eventType !== undefined && candidate.eventType !== m.eventType) return false;
  if (m.subjectRef !== undefined && candidate.subjectRef !== m.subjectRef) return false;
  if (m.tag !== undefined && !(candidate.tags ?? []).includes(m.tag)) return false;
  return true;
};

/**
 * Candidate-by-constraint matrix for debugging semantic pressure.
 *
 * This matrix describes the declared model only. It is not a probability table,
 * preference map, utility function, or causal estimate.
 */
export function constraintCandidateMatrix(
  candidates: readonly EventPossibility[],
  constraints: readonly WeightedContextConstraint[],
): ConstraintCandidateCell[] {
  const cells: ConstraintCandidateCell[] = [];

  for (const constraint of [...constraints].sort((a, b) => a.id.localeCompare(b.id))) {
    for (const candidate of [...candidates].sort((a, b) => a.id.localeCompare(b.id))) {
      const matched = matches(candidate, constraint);
      cells.push({
        constraintId: constraint.id,
        candidateId: candidate.id,
        hardEliminates:
          matched &&
          constraint.pressure === 'hard' &&
          constraint.effect === 'exclude',
        softPressure:
          matched &&
          constraint.pressure === 'soft' &&
          constraint.effect === 'exclude'
            ? constraint.strength
            : 0,
      });
    }
  }

  return cells;
}

export interface ContextScenario {
  id: string;
  constraints: readonly WeightedContextConstraint[];
}

export interface StructuralAttractorCandidate {
  candidateId: string;
  reachableInScenarios: number;
  scenarioCount: number;
  persistence: number;
}

export interface StructuralAttractorProjection {
  contract: typeof HOLNAANATA_TRANSITIONABILITY_CONTRACT;
  scenarioIds: readonly string[];
  candidates: readonly StructuralAttractorCandidate[];
  mostPersistentCandidateIds: readonly string[];
  probabilityClaimed: false;
  inevitabilityClaimed: false;
  causalClaimed: false;
}

/**
 * A structural attractor here means only "remains reachable across more of the
 * declared context scenarios". It deliberately does not mean likely, desired,
 * inevitable, psychologically preferred, or physically attractive.
 */
export function projectStructuralAttractors(
  candidates: readonly EventPossibility[],
  scenarios: readonly ContextScenario[],
): StructuralAttractorProjection {
  const scenarioIds = [...new Set(scenarios.map((x) => x.id))].sort();
  if (scenarioIds.length !== scenarios.length) {
    throw new Error('Context scenario ids must be unique.');
  }

  const counts = new Map(candidates.map((x) => [x.id, 0]));

  for (const scenario of scenarios) {
    const field = projectConstraintField(candidates, scenario.constraints);
    for (const candidate of field.reachability.reachable) {
      counts.set(candidate.id, (counts.get(candidate.id) ?? 0) + 1);
    }
  }

  const projected = [...candidates]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((candidate) => {
      const reachableInScenarios = counts.get(candidate.id) ?? 0;
      return {
        candidateId: candidate.id,
        reachableInScenarios,
        scenarioCount: scenarios.length,
        persistence: ratio(reachableInScenarios, scenarios.length),
      };
    });

  const max =
    projected.length === 0
      ? undefined
      : Math.max(...projected.map((x) => x.persistence));

  return {
    contract: HOLNAANATA_TRANSITIONABILITY_CONTRACT,
    scenarioIds,
    candidates: projected,
    mostPersistentCandidateIds:
      max === undefined
        ? []
        : projected
            .filter((x) => x.persistence === max)
            .map((x) => x.candidateId)
            .sort(),
    probabilityClaimed: false,
    inevitabilityClaimed: false,
    causalClaimed: false,
  };
}
