import { describe, expect, test } from 'bun:test';
import {
  compareConstraintFields,
  constraintContributions,
  projectConstraintField,
  weightedConstraintFindings,
  type WeightedContextConstraint,
} from '../../src/lib/holonata/constraint-field';
import type { EventPossibility } from '../../src/lib/holonata/engineering-dynamics';

const candidates: EventPossibility[] = [
  { id: 'waterhole', actorRef: 'horse', eventType: 'move.waterhole', tags: ['lowland'] },
  { id: 'bluff', actorRef: 'horse', eventType: 'move.bluff', tags: ['highland', 'shelter'] },
  { id: 'cave', actorRef: 'horse', eventType: 'move.cave', tags: ['shelter'] },
];

const constraint = (
  id: string,
  pressure: 'hard' | 'soft',
  effect: 'include' | 'exclude',
  tag: string,
  strength = 1,
): WeightedContextConstraint => ({
  id,
  contextRef: 'context:winter',
  effect,
  match: { tag },
  basisEventRef: `event:${id}`,
  provenanceRef: `provenance:${id}`,
  pressure,
  strength,
});

describe('HOLNAANATA constraint field', () => {
  test('hard pressure reduces reachability while soft pressure only ranks survivors', () => {
    const field = projectConstraintField(candidates, [
      constraint('snow', 'hard', 'include', 'shelter'),
      constraint('exposure', 'soft', 'exclude', 'highland', 0.7),
    ]);

    expect(field.reachability.reachable.map((x) => x.id)).toEqual(['bluff', 'cave']);
    expect(field.pressure).toEqual([
      { candidateId: 'bluff', totalPressure: 0.7, pressureRefs: ['exposure'] },
      { candidateId: 'cave', totalPressure: 0, pressureRefs: [] },
    ]);
    expect(field.leastPressuredCandidateIds).toEqual(['cave']);
    expect(field.authorityGranted).toBe(false);
    expect(field.occurrenceClaimed).toBe(false);
  });

  test('a context transition is represented as reachability delta, not rewritten history', () => {
    const before = projectConstraintField(candidates, []);
    const after = projectConstraintField(candidates, [
      constraint('snow', 'hard', 'include', 'shelter'),
    ]);

    expect(compareConstraintFields(before, after)).toEqual({
      beforeReachableIds: ['bluff', 'cave', 'waterhole'],
      afterReachableIds: ['bluff', 'cave'],
      newlyReachableIds: [],
      newlyEliminatedIds: ['waterhole'],
      unchangedReachableIds: ['bluff', 'cave'],
    });
  });

  test('constraint removal sensitivity measures model structure, not causal proof', () => {
    const xs = [
      constraint('snow', 'hard', 'include', 'shelter'),
      {
        ...constraint('blocked-cave', 'hard', 'exclude', 'shelter'),
        match: { eventType: 'move.cave' },
      },
    ];

    expect(constraintContributions(candidates, xs)).toEqual([
      {
        constraintId: 'blocked-cave',
        reachableWith: 1,
        reachableWithout: 2,
        marginalElimination: 1,
      },
      {
        constraintId: 'snow',
        reachableWith: 1,
        reachableWithout: 2,
        marginalElimination: 1,
      },
    ]);
  });

  test('invalid pressure strength fails before projection', () => {
    const xs = [constraint('bad', 'soft', 'exclude', 'highland', 2)];
    expect(weightedConstraintFindings(xs)).toContain(
      'bad: strength must be finite within 0..1',
    );
    expect(() => projectConstraintField(candidates, xs)).toThrow('Invalid constraint field');
  });

  test('soft constraints alone cannot make an event unreachable', () => {
    const field = projectConstraintField(candidates, [
      constraint('cold', 'soft', 'exclude', 'lowland', 1),
    ]);

    expect(field.reachability.reachable.map((x) => x.id)).toEqual([
      'waterhole',
      'bluff',
      'cave',
    ]);
  });
});
