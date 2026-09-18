import { describe, expect, test } from 'bun:test';
import {
  constraintCandidateMatrix,
  measureContextPerturbation,
  measureTransitionability,
  projectStructuralAttractors,
} from '../../src/lib/holonata/transitionability';
import { projectConstraintField } from '../../src/lib/holonata/constraint-field';
import type { WeightedContextConstraint } from '../../src/lib/holonata/constraint-field';
import type { EventPossibility } from '../../src/lib/holonata/engineering-dynamics';

const candidates: EventPossibility[] = [
  { id: 'waterhole', actorRef: 'horse', eventType: 'move.waterhole', tags: ['lowland'] },
  { id: 'bluff', actorRef: 'horse', eventType: 'move.bluff', tags: ['highland', 'shelter'] },
  { id: 'cave', actorRef: 'horse', eventType: 'move.cave', tags: ['shelter'] },
  { id: 'ridge', actorRef: 'rider', eventType: 'move.ridge', tags: ['highland'] },
];

const hardInclude = (
  id: string,
  tag: string,
): WeightedContextConstraint => ({
  id,
  contextRef: 'context:winter',
  effect: 'include',
  match: { tag },
  basisEventRef: `event:${id}`,
  provenanceRef: `prov:${id}`,
  pressure: 'hard',
  strength: 1,
});

const hardExclude = (
  id: string,
  eventType: string,
): WeightedContextConstraint => ({
  id,
  contextRef: 'context:winter',
  effect: 'exclude',
  match: { eventType },
  basisEventRef: `event:${id}`,
  provenanceRef: `prov:${id}`,
  pressure: 'hard',
  strength: 1,
});

describe('HOLNAANATA transitionability', () => {
  test('transitionability measures reachable options without calling them authority or preference', () => {
    const field = projectConstraintField(candidates, [
      hardInclude('snow', 'shelter'),
    ]);

    const result = measureTransitionability(candidates, field.reachability);
    expect(result.totalCandidates).toBe(4);
    expect(result.reachableCandidates).toBe(2);
    expect(result.transitionability).toBe(0.5);
    expect(result.byActor).toEqual([
      {
        actorRef: 'horse',
        totalCandidates: 3,
        reachableCandidates: 2,
        transitionability: 2 / 3,
      },
      {
        actorRef: 'rider',
        totalCandidates: 1,
        reachableCandidates: 0,
        transitionability: 0,
      },
    ]);
    expect(result.authorityGranted).toBe(false);
    expect(result.preferenceClaimed).toBe(false);
    expect(result.occurrenceClaimed).toBe(false);
  });

  test('context perturbation measures changed reachability without rewriting either field', () => {
    const before = projectConstraintField(candidates, []);
    const after = projectConstraintField(candidates, [
      hardInclude('snow', 'shelter'),
      hardExclude('collapse', 'move.cave'),
    ]);

    expect(measureContextPerturbation(before, after)).toEqual({
      beforeReachable: 4,
      afterReachable: 1,
      gainedIds: [],
      lostIds: ['cave', 'ridge', 'waterhole'],
      retainedIds: ['bluff'],
      symmetricDifference: 3,
      normalizedDifference: 0.75,
    });
  });

  test('constraint matrix exposes which declared constraint touches which candidate', () => {
    const soft: WeightedContextConstraint = {
      id: 'wind',
      contextRef: 'context:winter',
      effect: 'exclude',
      match: { tag: 'highland' },
      basisEventRef: 'event:wind',
      provenanceRef: 'prov:wind',
      pressure: 'soft',
      strength: 0.4,
    };
    const matrix = constraintCandidateMatrix(candidates, [
      hardExclude('collapse', 'move.cave'),
      soft,
    ]);

    expect(
      matrix.find((x) => x.constraintId === 'collapse' && x.candidateId === 'cave'),
    ).toEqual({
      constraintId: 'collapse',
      candidateId: 'cave',
      hardEliminates: true,
      softPressure: 0,
    });

    expect(
      matrix.find((x) => x.constraintId === 'wind' && x.candidateId === 'bluff'),
    ).toEqual({
      constraintId: 'wind',
      candidateId: 'bluff',
      hardEliminates: false,
      softPressure: 0.4,
    });
  });

  test('structural attractor means cross-scenario reachability only', () => {
    const result = projectStructuralAttractors(candidates, [
      { id: 'ordinary', constraints: [] },
      { id: 'snow', constraints: [hardInclude('snow', 'shelter')] },
      {
        id: 'snow-collapse',
        constraints: [
          hardInclude('snow-2', 'shelter'),
          hardExclude('collapse', 'move.cave'),
        ],
      },
    ]);

    expect(result.mostPersistentCandidateIds).toEqual(['bluff']);
    expect(
      result.candidates.find((x) => x.candidateId === 'bluff')?.persistence,
    ).toBe(1);
    expect(
      result.candidates.find((x) => x.candidateId === 'cave')?.persistence,
    ).toBe(2 / 3);
    expect(result.probabilityClaimed).toBe(false);
    expect(result.inevitabilityClaimed).toBe(false);
    expect(result.causalClaimed).toBe(false);
  });

  test('duplicate scenario identities fail closed', () => {
    expect(() =>
      projectStructuralAttractors(candidates, [
        { id: 'same', constraints: [] },
        { id: 'same', constraints: [] },
      ]),
    ).toThrow('unique');
  });
});
