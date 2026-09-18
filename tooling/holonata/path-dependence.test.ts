import { describe, expect, test } from 'bun:test';
import {
  applyPathCostAdjustments,
  comparePathEquivalence,
  hysteresisReceipt,
  pathSignatureFindings,
  type HistoricalTransition,
  type PathCostAdjustment,
  type PathSignature,
} from '../../src/lib/holonata/path-dependence';

const transitions: HistoricalTransition[] = [
  {
    id: 't:a1',
    actorRef: 'agent:a',
    fromStateRef: 'state:start',
    toStateRef: 'state:mid-a',
    eventRef: 'event:a1',
    provenanceRef: 'prov:a1',
  },
  {
    id: 't:a2',
    actorRef: 'agent:a',
    fromStateRef: 'state:mid-a',
    toStateRef: 'state:shared',
    eventRef: 'event:a2',
    provenanceRef: 'prov:a2',
  },
  {
    id: 't:b1',
    actorRef: 'agent:a',
    fromStateRef: 'state:start',
    toStateRef: 'state:mid-b',
    eventRef: 'event:b1',
    provenanceRef: 'prov:b1',
  },
  {
    id: 't:b2',
    actorRef: 'agent:a',
    fromStateRef: 'state:mid-b',
    toStateRef: 'state:shared',
    eventRef: 'event:b2',
    provenanceRef: 'prov:b2',
  },
];

const pathA: PathSignature = {
  id: 'path:a',
  actorRef: 'agent:a',
  visibleStateRef: 'state:shared',
  transitionIds: ['t:a1', 't:a2'],
};

const pathB: PathSignature = {
  id: 'path:b',
  actorRef: 'agent:a',
  visibleStateRef: 'state:shared',
  transitionIds: ['t:b1', 't:b2'],
};

describe('HOLNAANATA path dependence and hysteresis', () => {
  test('same visible state can preserve different histories', () => {
    expect(pathSignatureFindings([pathA, pathB], transitions)).toEqual([]);

    expect(comparePathEquivalence(pathA, pathB)).toEqual({
      visibleStateRef: 'state:shared',
      pathIds: ['path:a', 'path:b'],
      sameVisibleState: true,
      sameHistory: false,
    });
  });

  test('path history can modify later transition cost without rewriting base cost', () => {
    const adjustments: PathCostAdjustment[] = [
      {
        id: 'adjust:a',
        pathId: 'path:a',
        candidateId: 'candidate:next',
        delta: { information: -2, time: -1 },
        basisEventRef: 'event:learned',
        provenanceRef: 'prov:learned',
      },
      {
        id: 'adjust:b',
        pathId: 'path:b',
        candidateId: 'candidate:next',
        delta: { information: 3, coordination: 2 },
        basisEventRef: 'event:fragmented',
        provenanceRef: 'prov:fragmented',
      },
    ];

    const base = { time: 5, information: 5, coordination: 1 };

    const a = applyPathCostAdjustments(pathA, 'candidate:next', base, adjustments);
    const b = applyPathCostAdjustments(pathB, 'candidate:next', base, adjustments);

    expect(a.baseCost.time).toBe(5);
    expect(a.adjustedCost.time).toBe(4);
    expect(a.adjustedCost.information).toBe(3);

    expect(b.baseCost.time).toBe(5);
    expect(b.adjustedCost.information).toBe(8);
    expect(b.adjustedCost.coordination).toBe(3);
  });

  test('hysteresis is observed when removing a constraint does not restore the baseline set', () => {
    expect(
      hysteresisReceipt(
        ['a', 'b', 'c'],
        ['b'],
        ['b', 'c'],
      ),
    ).toEqual({
      contract: 'HolnaanataPathDependence/v0.4',
      baselineReachableIds: ['a', 'b', 'c'],
      constrainedReachableIds: ['b'],
      restoredReachableIds: ['b', 'c'],
      restoredExactly: false,
      persistentLossIds: ['a'],
      persistentGainIds: [],
      hysteresisObserved: true,
      causalClaimed: false,
    });
  });

  test('exact restoration produces no hysteresis residue', () => {
    const receipt = hysteresisReceipt(
      ['a', 'b'],
      ['b'],
      ['a', 'b'],
    );

    expect(receipt.restoredExactly).toBe(true);
    expect(receipt.hysteresisObserved).toBe(false);
    expect(receipt.persistentLossIds).toEqual([]);
    expect(receipt.persistentGainIds).toEqual([]);
  });

  test('discontinuous historical paths fail validation', () => {
    const broken: PathSignature = {
      id: 'path:broken',
      actorRef: 'agent:a',
      visibleStateRef: 'state:shared',
      transitionIds: ['t:a1', 't:b2'],
    };

    expect(
      pathSignatureFindings([broken], transitions).some((x) =>
        x.includes('discontinuous'),
      ),
    ).toBe(true);
  });

  test('cost adjustments cannot produce negative modeled cost', () => {
    const adjustments: PathCostAdjustment[] = [
      {
        id: 'adjust:too-low',
        pathId: 'path:a',
        candidateId: 'candidate:next',
        delta: { money: -10 },
        basisEventRef: 'event:discount',
        provenanceRef: 'prov:discount',
      },
    ];

    expect(() =>
      applyPathCostAdjustments(
        pathA,
        'candidate:next',
        { money: 3 },
        adjustments,
      ),
    ).toThrow('cannot fall below zero');
  });
});
