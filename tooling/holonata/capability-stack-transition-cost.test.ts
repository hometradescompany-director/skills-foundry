import { describe, expect, test } from 'bun:test';
import {
  capabilityStackTransitionCostReceipt,
  deriveStackRecompositionActions,
  stackTransitionCostFindings,
  type StackConfigurationProjection,
  type StackTransitionCostBasis,
} from '../../src/lib/holonata/transition-cost';

const from = (): StackConfigurationProjection => ({
  id: 'stack:current',
  contextRef: 'context:moment',
  memberRefs: ['agent:a', 'agent:b'],
  relationshipRefs: ['relation:a-b'],
  provenanceRef: 'prov:current',
});

const to = (): StackConfigurationProjection => ({
  id: 'stack:candidate',
  contextRef: 'context:moment',
  memberRefs: ['agent:b', 'agent:c'],
  relationshipRefs: ['relation:b-c'],
  provenanceRef: 'prov:candidate',
});

const completeBasis = (): StackTransitionCostBasis[] => [
  {
    id: 'cost:add-c',
    actionRef: 'add-member:agent:c',
    costs: {
      time: 2,
      energy: 1,
      money: 3,
      risk: 1,
      information: 1,
      coordination: 2,
    },
    basisEventRef: 'event:cost-add-c',
    provenanceRef: 'prov:cost-add-c',
  },
  {
    id: 'cost:remove-a',
    actionRef: 'remove-member:agent:a',
    costs: {
      time: 1,
      energy: 1,
      money: 0,
      risk: 2,
      information: 0,
      coordination: 1,
    },
    basisEventRef: 'event:cost-remove-a',
    provenanceRef: 'prov:cost-remove-a',
  },
  {
    id: 'cost:add-bc',
    actionRef: 'add-relationship:relation:b-c',
    costs: {
      time: 1,
      energy: 0,
      money: 0,
      risk: 1,
      information: 2,
      coordination: 3,
    },
    basisEventRef: 'event:cost-add-bc',
    provenanceRef: 'prov:cost-add-bc',
  },
  {
    id: 'cost:remove-ab',
    actionRef: 'remove-relationship:relation:a-b',
    costs: {
      time: 1,
      energy: 0,
      money: 0,
      risk: 1,
      information: 0,
      coordination: 1,
    },
    basisEventRef: 'event:cost-remove-ab',
    provenanceRef: 'prov:cost-remove-ab',
  },
];

describe('HOLNAANATA capability stack transition cost', () => {
  test('derives only the membership and relationship changes between hands', () => {
    expect(deriveStackRecompositionActions(from(), to())).toEqual([
      {
        id: 'add-member:agent:c',
        kind: 'add-member',
        targetRef: 'agent:c',
      },
      {
        id: 'add-relationship:relation:b-c',
        kind: 'add-relationship',
        targetRef: 'relation:b-c',
      },
      {
        id: 'remove-member:agent:a',
        kind: 'remove-member',
        targetRef: 'agent:a',
      },
      {
        id: 'remove-relationship:relation:a-b',
        kind: 'remove-relationship',
        targetRef: 'relation:a-b',
      },
    ]);
  });

  test('aggregates explicit recomposition costs without converting cost into preference', () => {
    const receipt = capabilityStackTransitionCostReceipt(
      from(),
      to(),
      completeBasis(),
    );

    expect(receipt.retainedMemberRefs).toEqual(['agent:b']);
    expect(receipt.addedMemberRefs).toEqual(['agent:c']);
    expect(receipt.removedMemberRefs).toEqual(['agent:a']);
    expect(receipt.retainedRelationshipRefs).toEqual([]);
    expect(receipt.addedRelationshipRefs).toEqual(['relation:b-c']);
    expect(receipt.removedRelationshipRefs).toEqual(['relation:a-b']);
    expect(receipt.knownCostTotals).toEqual({
      time: 5,
      energy: 2,
      money: 3,
      risk: 5,
      information: 3,
      coordination: 7,
    });
    expect(receipt.actionPricingComplete).toBe(true);
    expect(receipt.unknownCostDimensions).toEqual([]);
    expect(receipt.preferenceClaimed).toBe(false);
    expect(receipt.recommendationClaimed).toBe(false);
    expect(receipt.optimalityClaimed).toBe(false);
  });

  test('missing action evidence stays unknown rather than silently becoming zero cost', () => {
    const partial = completeBasis().slice(0, 1);
    const receipt = capabilityStackTransitionCostReceipt(
      from(),
      to(),
      partial,
      {
        id: 'budget:moment',
        contextRef: 'context:moment',
        limits: { money: 10, coordination: 10 },
        provenanceRef: 'prov:budget',
      },
    );

    expect(receipt.actionPricingComplete).toBe(false);
    expect(receipt.unpricedActionRefs).toEqual([
      'add-relationship:relation:b-c',
      'remove-member:agent:a',
      'remove-relationship:relation:a-b',
    ]);
    expect(receipt.budgetStanding).toBe('unknown');
    expect(receipt.unknownBudgetDimensions).toEqual([
      'money',
      'coordination',
    ]);
  });

  test('partial dimensions remain unknown for bounded-budget evaluation', () => {
    const basis = completeBasis().map((item) => ({
      ...item,
      costs:
        item.actionRef === 'add-member:agent:c'
          ? { money: 3 }
          : item.costs,
    }));

    const receipt = capabilityStackTransitionCostReceipt(
      from(),
      to(),
      basis,
      {
        id: 'budget:coordination',
        contextRef: 'context:moment',
        limits: { coordination: 20 },
        provenanceRef: 'prov:budget-coordination',
      },
    );

    expect(receipt.actionPricingComplete).toBe(true);
    expect(receipt.unknownCostDimensions).toContain('coordination');
    expect(receipt.budgetStanding).toBe('unknown');
    expect(receipt.unknownBudgetDimensions).toEqual(['coordination']);
  });

  test('complete evidence can establish budget admissibility or inadmissibility only against explicit limits', () => {
    const admissible = capabilityStackTransitionCostReceipt(
      from(),
      to(),
      completeBasis(),
      {
        id: 'budget:wide',
        contextRef: 'context:moment',
        limits: { money: 5, coordination: 8, risk: 5 },
        provenanceRef: 'prov:budget-wide',
      },
    );
    expect(admissible.budgetStanding).toBe('admissible');
    expect(admissible.exceededBudgetDimensions).toEqual([]);

    const tight = capabilityStackTransitionCostReceipt(
      from(),
      to(),
      completeBasis(),
      {
        id: 'budget:tight',
        contextRef: 'context:moment',
        limits: { money: 2, coordination: 6, risk: 4 },
        provenanceRef: 'prov:budget-tight',
      },
    );
    expect(tight.budgetStanding).toBe('inadmissible');
    expect(tight.exceededBudgetDimensions).toEqual([
      'money',
      'risk',
      'coordination',
    ]);
  });

  test('identical hands have no recomposition actions and known zero transition cost', () => {
    const current = from();
    const same = {
      ...current,
      id: 'stack:same',
      provenanceRef: 'prov:same',
    };

    const receipt = capabilityStackTransitionCostReceipt(
      current,
      same,
      [],
      {
        id: 'budget:same',
        contextRef: 'context:moment',
        limits: { time: 0, money: 0 },
        provenanceRef: 'prov:budget-same',
      },
    );

    expect(receipt.zeroChange).toBe(true);
    expect(receipt.actions).toEqual([]);
    expect(receipt.actionPricingComplete).toBe(true);
    expect(receipt.unknownCostDimensions).toEqual([]);
    expect(receipt.knownCostTotals).toEqual({
      time: 0,
      energy: 0,
      money: 0,
      risk: 0,
      information: 0,
      coordination: 0,
    });
    expect(receipt.budgetStanding).toBe('admissible');
  });

  test('unknown or duplicate action pricing fails closed', () => {
    expect(
      stackTransitionCostFindings(
        from(),
        to(),
        [
          {
            id: 'cost:unknown',
            actionRef: 'add-member:agent:z',
            costs: { time: 1 },
            basisEventRef: 'event:unknown',
            provenanceRef: 'prov:unknown',
          },
        ],
      ),
    ).toContain('cost:unknown: unknown actionRef add-member:agent:z');

    const duplicate = completeBasis()[0]!;
    expect(
      stackTransitionCostFindings(
        from(),
        to(),
        [
          duplicate,
          {
            ...duplicate,
            id: 'cost:duplicate',
          },
        ],
      ),
    ).toContain(
      'duplicate stack transition action pricing: add-member:agent:c',
    );
  });

  test('cross-context hand changes fail closed instead of pretending costs are comparable', () => {
    expect(
      stackTransitionCostFindings(
        from(),
        {
          ...to(),
          contextRef: 'context:other',
        },
        [],
      ),
    ).toContain(
      'stack transition context mismatch: context:moment != context:other',
    );
  });

  test('cost receipt never claims the modeled change happened or was authorised', () => {
    const receipt = capabilityStackTransitionCostReceipt(
      from(),
      to(),
      completeBasis(),
    );

    expect(receipt.transitionOccurredClaimed).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
  });
});
