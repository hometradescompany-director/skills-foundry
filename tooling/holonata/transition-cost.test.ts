import { describe, expect, test } from 'bun:test';
import {
  budgetAdmissibility,
  measureAgencyOptionality,
  scoreTransitionCosts,
  transitionBudgetFindings,
  transitionCostFindings,
  type TransitionCost,
} from '../../src/lib/holonata/transition-cost';
import { projectReachableEvents } from '../../src/lib/holonata/engineering-dynamics';
import type { EventPossibility } from '../../src/lib/holonata/engineering-dynamics';

const candidates: EventPossibility[] = [
  { id: 'walk', actorRef: 'agent:a', eventType: 'move.walk' },
  { id: 'drive', actorRef: 'agent:a', eventType: 'move.drive' },
  { id: 'fly', actorRef: 'agent:a', eventType: 'move.fly' },
  { id: 'wait', actorRef: 'agent:b', eventType: 'state.wait' },
];

const costs: TransitionCost[] = [
  {
    id: 'cost:walk',
    candidateId: 'walk',
    actorRef: 'agent:a',
    costs: { time: 5, energy: 7, money: 0, risk: 1 },
    basisEventRef: 'event:cost-walk',
    provenanceRef: 'prov:cost-walk',
  },
  {
    id: 'cost:drive',
    candidateId: 'drive',
    actorRef: 'agent:a',
    costs: { time: 2, energy: 2, money: 4, risk: 2 },
    basisEventRef: 'event:cost-drive',
    provenanceRef: 'prov:cost-drive',
  },
  {
    id: 'cost:fly',
    candidateId: 'fly',
    actorRef: 'agent:a',
    costs: { time: 1, energy: 1, money: 9, risk: 3 },
    basisEventRef: 'event:cost-fly',
    provenanceRef: 'prov:cost-fly',
  },
];

describe('HOLNAANATA transition cost and optionality', () => {
  test('scores declared costs without converting them into preference', () => {
    const scored = scoreTransitionCosts(costs, { money: 2, time: 0.5 });
    expect(scored.find((x) => x.candidateId === 'drive')?.weightedCost).toBe(13);
    expect(scored.find((x) => x.candidateId === 'fly')?.weightedCost).toBe(22.5);
  });

  test('budget admissibility reports which dimensions exceed explicit limits', () => {
    expect(
      budgetAdmissibility(costs, {
        actorRef: 'agent:a',
        limits: { money: 5, risk: 2 },
      }),
    ).toEqual([
      { candidateId: 'drive', actorRef: 'agent:a', admissible: true, exceeded: [] },
      { candidateId: 'fly', actorRef: 'agent:a', admissible: false, exceeded: ['money', 'risk'] },
      { candidateId: 'walk', actorRef: 'agent:a', admissible: true, exceeded: [] },
    ]);
  });

  test('optionality measures budget-retained reachable moves only', () => {
    const projection = projectReachableEvents(candidates, []);
    const result = measureAgencyOptionality(
      candidates,
      projection,
      costs,
      { actorRef: 'agent:a', limits: { money: 5, risk: 2 } },
    );

    expect(result.reachableCandidateIds).toEqual(['drive', 'fly', 'walk']);
    expect(result.admissibleCandidateIds).toEqual(['drive', 'walk']);
    expect(result.optionality).toBe(2 / 3);
    expect(result.authorityGranted).toBe(false);
    expect(result.preferenceClaimed).toBe(false);
    expect(result.occurrenceClaimed).toBe(false);
  });

  test('unreachable events are not restored by budget capacity', () => {
    const projection = projectReachableEvents(candidates, [
      {
        id: 'context:no-fly',
        contextRef: 'context:weather',
        effect: 'exclude',
        match: { eventType: 'move.fly' },
        basisEventRef: 'event:weather',
        provenanceRef: 'prov:weather',
      },
    ]);

    const result = measureAgencyOptionality(
      candidates,
      projection,
      costs,
      { actorRef: 'agent:a', limits: { money: 100, risk: 100 } },
    );

    expect(result.reachableCandidateIds).toEqual(['drive', 'walk']);
    expect(result.admissibleCandidateIds).toEqual(['drive', 'walk']);
    expect(result.optionality).toBe(1);
  });

  test('invalid negative costs and budgets fail closed', () => {
    expect(
      transitionCostFindings([
        {
          ...costs[0]!,
          id: 'cost:bad',
          costs: { money: -1 },
        },
      ]),
    ).toContain('cost:bad: money cost must be finite and non-negative');

    expect(
      transitionBudgetFindings({ actorRef: 'agent:a', limits: { time: -1 } }),
    ).toContain('budget time limit must be finite and non-negative');
  });
});
