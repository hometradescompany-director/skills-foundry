import { describe, expect, test } from 'bun:test';
import {
  compareFixedPointSets,
  fixedPointScenarioFindings,
  projectFixedPointBasins,
  type CascadeScenario,
} from '../../src/lib/holonata/fixed-point-basins';
import type { CascadeRule, CascadeSignal } from '../../src/lib/holonata/cascade';

const signal = (
  id: string,
  standing: 'observed' | 'derived' = 'derived',
): CascadeSignal => ({
  id,
  kind: standing === 'observed' ? 'source-event' : 'model-signal',
  standing,
  sourceRef: `source:${id}`,
  provenanceRef: `prov:${id}`,
});

const rule = (
  id: string,
  inputSignalId: string,
  outputSignal: CascadeSignal,
): CascadeRule => ({
  id,
  inputSignalId,
  outputSignal,
  provenanceRef: `prov:${id}`,
});

describe('HOLNAANATA fixed-point basins', () => {
  test('different seed scenarios can converge to one modeled fixed point', () => {
    const common = signal('signal:common');
    const scenarios: CascadeScenario[] = [
      {
        id: 'scenario:a',
        seeds: [signal('seed:a', 'observed')],
        rules: [rule('rule:a-common', 'seed:a', common)],
        budget: { maxDepth: 5, maxSignals: 10 },
      },
      {
        id: 'scenario:b',
        seeds: [signal('seed:b', 'observed')],
        rules: [rule('rule:b-common', 'seed:b', common)],
        budget: { maxDepth: 5, maxSignals: 10 },
      },
    ];

    const result = projectFixedPointBasins(scenarios);

    expect(result.results.every((x) => x.fixedPoint)).toBe(true);
    expect(result.basins).toHaveLength(2);

    // Seed identities are retained, so these are not the same full fixed-point
    // signal set even though both reach the common derived signal.
    expect(
      result.basins.map((x) => x.finalSignalIds),
    ).toEqual([
      ['seed:a', 'signal:common'],
      ['seed:b', 'signal:common'],
    ]);
    expect(result.equilibriumClaimed).toBe(false);
    expect(result.optimalityClaimed).toBe(false);
    expect(result.causalProofClaimed).toBe(false);
  });

  test('identical final signal sets group into the same basin', () => {
    const seed = signal('seed:shared', 'observed');
    const end = signal('signal:end');
    const scenarios: CascadeScenario[] = [
      {
        id: 'scenario:one',
        seeds: [seed],
        rules: [rule('rule:one', 'seed:shared', end)],
        budget: { maxDepth: 5, maxSignals: 10 },
      },
      {
        id: 'scenario:two',
        seeds: [seed],
        rules: [rule('rule:two', 'seed:shared', end)],
        budget: { maxDepth: 5, maxSignals: 10 },
      },
    ];

    const result = projectFixedPointBasins(scenarios);
    expect(result.basins).toEqual([
      {
        signature: 'seed:shared\u001fsignal:end',
        finalSignalIds: ['seed:shared', 'signal:end'],
        scenarioIds: ['scenario:one', 'scenario:two'],
      },
    ]);
  });

  test('cycle and bounded halts stay unresolved instead of becoming basins', () => {
    const a = signal('signal:a', 'observed');
    const b = signal('signal:b');
    const scenarios: CascadeScenario[] = [
      {
        id: 'cycle',
        seeds: [a],
        rules: [
          rule('a-b', 'signal:a', b),
          rule('b-a', 'signal:b', a),
        ],
        budget: { maxDepth: 10, maxSignals: 10 },
      },
      {
        id: 'depth',
        seeds: [a],
        rules: [
          rule('a-b-depth', 'signal:a', b),
          rule('b-c-depth', 'signal:b', signal('signal:c')),
        ],
        budget: { maxDepth: 1, maxSignals: 10 },
      },
    ];

    const result = projectFixedPointBasins(scenarios);
    expect(result.basins).toEqual([]);
    expect(result.unresolvedScenarioIds).toEqual(['cycle', 'depth']);
    expect(result.results.find((x) => x.scenarioId === 'cycle')?.haltReason).toBe('cycle');
    expect(result.results.find((x) => x.scenarioId === 'depth')?.haltReason).toBe('max-depth');
  });

  test('fixed-point similarity is inspectable and base-neutral', () => {
    expect(compareFixedPointSets(['a', 'b', 'c'], ['b', 'c', 'd'])).toEqual({
      leftIds: ['a', 'b', 'c'],
      rightIds: ['b', 'c', 'd'],
      intersectionIds: ['b', 'c'],
      unionIds: ['a', 'b', 'c', 'd'],
      jaccard: 0.5,
      exactMatch: false,
    });

    expect(compareFixedPointSets([], [])).toEqual({
      leftIds: [],
      rightIds: [],
      intersectionIds: [],
      unionIds: [],
      jaccard: 1,
      exactMatch: true,
    });
  });

  test('scenario identity and seed presence are validated', () => {
    const bad: CascadeScenario[] = [
      {
        id: 'same',
        seeds: [],
        rules: [],
        budget: { maxDepth: 1, maxSignals: 1 },
      },
      {
        id: 'same',
        seeds: [signal('x', 'observed')],
        rules: [],
        budget: { maxDepth: 1, maxSignals: 1 },
      },
    ];

    expect(fixedPointScenarioFindings(bad)).toEqual([
      'same: at least one seed is required',
      'duplicate scenario id: same',
    ]);
  });
});
