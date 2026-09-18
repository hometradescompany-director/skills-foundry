import { describe, expect, test } from 'bun:test';
import {
  projectTerminalBasins,
  type TerminalProjectionPolicy,
} from '../../src/lib/holonata/terminal-basins';
import type { CascadeRule, CascadeSignal } from '../../src/lib/holonata/cascade';
import type { CascadeScenario } from '../../src/lib/holonata/fixed-point-basins';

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

const policy = (): TerminalProjectionPolicy => ({
  fidelity: {
    id: 'fidelity:terminal-basin',
    sourceRefs: ['fixed-point-basins'],
    projectionRef: 'terminal-basins',
    requiredInvariants: [
      'scenario-identity',
      'halt-standing',
      'authority-standing',
      'causal-standing',
      'fixed-point-standing',
      'terminal-signal-identity',
    ],
    permittedLoss: [
      'seed-signal-identity',
      'intermediate-signal-identity',
    ],
    forbiddenLoss: [
      'authority-standing',
      'causal-standing',
    ],
    provenanceRef: 'prov:terminal-policy',
  },
});

describe('HOLNAANATA terminal basin projection', () => {
  test('different retained histories can collapse into one terminal-only basin under declared loss', () => {
    const end = signal('signal:end');
    const scenarios: CascadeScenario[] = [
      {
        id: 'scenario:a',
        seeds: [signal('seed:a', 'observed')],
        rules: [rule('a-end', 'seed:a', end)],
        budget: { maxDepth: 5, maxSignals: 10 },
      },
      {
        id: 'scenario:b',
        seeds: [signal('seed:b', 'observed')],
        rules: [rule('b-end', 'seed:b', end)],
        budget: { maxDepth: 5, maxSignals: 10 },
      },
    ];

    const result = projectTerminalBasins(scenarios, policy());

    expect(result.basins).toEqual([
      {
        signature: 'signal:end',
        terminalSignalIds: ['signal:end'],
        scenarioIds: ['scenario:a', 'scenario:b'],
      },
    ]);

    expect(result.lossyProjection).toBe(true);
    expect(result.scenarios.every((x) => x.fidelity.satisfied)).toBe(true);
    expect(result.equilibriumClaimed).toBe(false);
    expect(result.optimalityClaimed).toBe(false);
    expect(result.causalProofClaimed).toBe(false);
  });

  test('full signal identities remain visible beside the terminal projection', () => {
    const scenario: CascadeScenario = {
      id: 'scenario:a',
      seeds: [signal('seed:a', 'observed')],
      rules: [
        rule('a-mid', 'seed:a', signal('signal:mid')),
        rule('mid-end', 'signal:mid', signal('signal:end')),
      ],
      budget: { maxDepth: 5, maxSignals: 10 },
    };

    const result = projectTerminalBasins([scenario], policy());
    const projected = result.scenarios[0]!;

    expect(projected.fullSignalIds).toEqual([
      'seed:a',
      'signal:end',
      'signal:mid',
    ]);
    expect(projected.terminalSignalIds).toEqual(['signal:end']);
    expect(projected.lostSignalIds).toEqual(['seed:a', 'signal:mid']);
    expect(projected.fidelity.lost).toEqual([
      'intermediate-signal-identity',
      'seed-signal-identity',
    ]);
  });

  test('forbidden or undeclared loss fails fidelity without preventing the projection from remaining inspectable', () => {
    const strict = policy();
    strict.fidelity = {
      ...strict.fidelity,
      permittedLoss: [],
    };

    const scenario: CascadeScenario = {
      id: 'scenario:a',
      seeds: [signal('seed:a', 'observed')],
      rules: [rule('a-end', 'seed:a', signal('signal:end'))],
      budget: { maxDepth: 5, maxSignals: 10 },
    };

    const result = projectTerminalBasins([scenario], strict);
    expect(result.scenarios[0]?.fidelity.satisfied).toBe(false);
    expect(result.scenarios[0]?.fidelity.undeclaredLoss).toEqual([
      'seed-signal-identity',
    ]);
    expect(result.scenarios[0]?.terminalSignalIds).toEqual(['signal:end']);
  });

  test('unresolved cascade scenarios remain unresolved and do not silently become fixed-point basins', () => {
    const a = signal('signal:a', 'observed');
    const b = signal('signal:b');
    const scenario: CascadeScenario = {
      id: 'cycle',
      seeds: [a],
      rules: [
        rule('a-b', 'signal:a', b),
        rule('b-a', 'signal:b', a),
      ],
      budget: { maxDepth: 10, maxSignals: 10 },
    };

    const result = projectTerminalBasins([scenario], policy());
    expect(result.unresolvedScenarioIds).toEqual(['cycle']);
    expect(result.basins).toEqual([]);
    expect(result.scenarios[0]?.fixedPoint).toBe(false);
  });

  test('terminal identity itself may be required by fidelity', () => {
    const scenario: CascadeScenario = {
      id: 'self-contained',
      seeds: [signal('seed:only', 'observed')],
      rules: [],
      budget: { maxDepth: 5, maxSignals: 10 },
    };

    const result = projectTerminalBasins([scenario], policy());
    expect(result.scenarios[0]?.terminalSignalIds).toEqual(['seed:only']);
    expect(result.scenarios[0]?.fidelity.satisfied).toBe(true);
  });

  test('source fixed-point data is not mutated by terminal projection', () => {
    const seed = signal('seed:a', 'observed');
    const end = signal('signal:end');
    const scenario: CascadeScenario = {
      id: 'scenario:a',
      seeds: [seed],
      rules: [rule('a-end', 'seed:a', end)],
      budget: { maxDepth: 5, maxSignals: 10 },
    };

    const before = JSON.stringify(scenario);
    projectTerminalBasins([scenario], policy());
    expect(JSON.stringify(scenario)).toBe(before);
  });
});
