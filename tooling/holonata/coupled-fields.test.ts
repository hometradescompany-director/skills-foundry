import { describe, expect, test } from 'bun:test';
import {
  applyCouplingRules,
  couplingFindings,
  projectCoupledField,
  type CouplingRule,
} from '../../src/lib/holonata/coupled-fields';
import type { EventPossibility } from '../../src/lib/holonata/engineering-dynamics';
import type { WeightedContextConstraint } from '../../src/lib/holonata/constraint-field';

const targetCandidates: EventPossibility[] = [
  { id: 'target:stay', actorRef: 'agent:b', eventType: 'stay', tags: ['inside'] },
  { id: 'target:leave', actorRef: 'agent:b', eventType: 'leave', tags: ['outside'] },
];

const base: WeightedContextConstraint[] = [];
const available: WeightedContextConstraint[] = [
  {
    id: 'constraint:door-closed',
    contextRef: 'context:room-b',
    effect: 'exclude',
    match: { eventType: 'leave' },
    basisEventRef: 'event:door-closed',
    provenanceRef: 'prov:door-closed',
    pressure: 'hard',
    strength: 1,
  },
];

const rule: CouplingRule = {
  id: 'rule:a-closes-door-b',
  sourceActorRef: 'agent:a',
  sourceEventRef: 'event:a-closes-door',
  targetActorRef: 'agent:b',
  targetContextRef: 'context:room-b',
  effect: 'add-constraint',
  constraintId: 'constraint:door-closed',
  standing: 'declared',
  provenanceRef: 'prov:coupling-rule',
};

describe('HOLNAANATA coupled fields', () => {
  test('source event can explicitly alter another actor context model', () => {
    const result = projectCoupledField(
      targetCandidates,
      'agent:b',
      'context:room-b',
      ['event:a-closes-door'],
      base,
      available,
      [rule],
    );

    expect(result.before.reachability.reachable.map((x) => x.id)).toEqual([
      'target:stay',
      'target:leave',
    ]);
    expect(result.after.reachability.reachable.map((x) => x.id)).toEqual([
      'target:stay',
    ]);
    expect(result.receipts[0]?.applied).toBe(true);
    expect(result.receipts[0]?.authorityGranted).toBe(false);
    expect(result.receipts[0]?.occurrenceClaimedForTarget).toBe(false);
    expect(result.receipts[0]?.causalProofClaimed).toBe(false);
  });

  test('rule does nothing when named source event is absent', () => {
    const result = projectCoupledField(
      targetCandidates,
      'agent:b',
      'context:room-b',
      [],
      base,
      available,
      [rule],
    );

    expect(result.after.reachability.reachable.map((x) => x.id)).toEqual([
      'target:stay',
      'target:leave',
    ]);
    expect(result.receipts[0]?.applied).toBe(false);
  });

  test('coupling can explicitly remove a target constraint', () => {
    const remove: CouplingRule = {
      ...rule,
      id: 'rule:a-opens-door-b',
      sourceEventRef: 'event:a-opens-door',
      effect: 'remove-constraint',
    };

    const result = applyCouplingRules(
      ['event:a-opens-door'],
      available,
      available,
      [remove],
    );

    expect(result.constraints).toEqual([]);
    expect(result.receipts[0]?.applied).toBe(true);
  });

  test('add rule cannot smuggle a constraint from another context', () => {
    const wrongContext: WeightedContextConstraint = {
      ...available[0]!,
      id: 'constraint:elsewhere',
      contextRef: 'context:elsewhere',
    };
    const badRule: CouplingRule = {
      ...rule,
      id: 'rule:wrong-context',
      constraintId: 'constraint:elsewhere',
    };

    expect(() =>
      applyCouplingRules(
        ['event:a-closes-door'],
        [],
        [wrongContext],
        [badRule],
      ),
    ).toThrow('does not match target context');
  });

  test('coupling requires source target event and provenance identity', () => {
    expect(
      couplingFindings([
        {
          ...rule,
          id: 'bad',
          sourceEventRef: '',
          provenanceRef: '',
        },
      ]),
    ).toEqual([
      'bad: sourceEventRef is required',
      'bad: provenanceRef is required',
    ]);
  });

  test('hypothesis standing can be represented without becoming causal proof', () => {
    const hypothesis: CouplingRule = {
      ...rule,
      id: 'rule:hypothesis',
      standing: 'hypothesis',
    };
    const result = applyCouplingRules(
      ['event:a-closes-door'],
      [],
      available,
      [hypothesis],
    );

    expect(result.receipts[0]?.standing).toBe('hypothesis');
    expect(result.receipts[0]?.causalProofClaimed).toBe(false);
  });
});
