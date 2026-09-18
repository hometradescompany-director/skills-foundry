import { describe, expect, test } from 'bun:test';
import {
  cascadeFindings,
  simulateCascade,
  type CascadeRule,
  type CascadeSignal,
} from '../../src/lib/holonata/cascade';

const seed: CascadeSignal = {
  id: 'signal:a-event',
  kind: 'source-event',
  actorRef: 'agent:a',
  standing: 'observed',
  sourceRef: 'event:a',
  provenanceRef: 'prov:a',
};

const contextB: CascadeSignal = {
  id: 'signal:b-context',
  kind: 'context-change',
  actorRef: 'agent:b',
  contextRef: 'context:b',
  standing: 'derived',
  sourceRef: 'rule:a-to-b',
  provenanceRef: 'prov:a-to-b',
};

const contextA: CascadeSignal = {
  id: 'signal:a-context',
  kind: 'context-change',
  actorRef: 'agent:a',
  contextRef: 'context:a',
  standing: 'derived',
  sourceRef: 'rule:b-to-a',
  provenanceRef: 'prov:b-to-a',
};

describe('HOLNAANATA bounded cascade', () => {
  test('propagates declared signals to a fixed point without claiming occurrence', () => {
    const rules: CascadeRule[] = [
      {
        id: 'rule:a-to-b',
        inputSignalId: 'signal:a-event',
        outputSignal: contextB,
        provenanceRef: 'prov:a-to-b',
      },
    ];

    const receipt = simulateCascade([seed], rules, {
      maxDepth: 5,
      maxSignals: 10,
    });

    expect(receipt.signalIds).toEqual(['signal:a-event', 'signal:b-context']);
    expect(receipt.haltedReason).toBe('fixed-point');
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.occurrenceClaimed).toBe(false);
    expect(receipt.causalProofClaimed).toBe(false);
  });

  test('detects a feedback cycle without creating infinite duplicate signals', () => {
    const rules: CascadeRule[] = [
      {
        id: 'rule:a-to-b',
        inputSignalId: 'signal:a-event',
        outputSignal: contextB,
        provenanceRef: 'prov:a-to-b',
      },
      {
        id: 'rule:b-to-a',
        inputSignalId: 'signal:b-context',
        outputSignal: contextA,
        provenanceRef: 'prov:b-to-a',
      },
      {
        id: 'rule:a-context-back-to-b',
        inputSignalId: 'signal:a-context',
        outputSignal: contextB,
        provenanceRef: 'prov:a-context-back-to-b',
      },
    ];

    const receipt = simulateCascade([seed], rules, {
      maxDepth: 10,
      maxSignals: 10,
    });

    expect(receipt.haltedReason).toBe('cycle');
    expect(receipt.repeatedSignalIds).toEqual(['signal:b-context']);
    expect(receipt.signalIds).toEqual([
      'signal:a-context',
      'signal:a-event',
      'signal:b-context',
    ]);
  });

  test('halts before exceeding max depth', () => {
    const s2: CascadeSignal = {
      ...contextB,
      id: 'signal:2',
      sourceRef: 'rule:1',
      provenanceRef: 'prov:2',
    };
    const s3: CascadeSignal = {
      ...contextA,
      id: 'signal:3',
      sourceRef: 'rule:2',
      provenanceRef: 'prov:3',
    };
    const rules: CascadeRule[] = [
      {
        id: 'rule:1',
        inputSignalId: 'signal:a-event',
        outputSignal: s2,
        provenanceRef: 'prov:1',
      },
      {
        id: 'rule:2',
        inputSignalId: 'signal:2',
        outputSignal: s3,
        provenanceRef: 'prov:2',
      },
    ];

    const receipt = simulateCascade([seed], rules, {
      maxDepth: 1,
      maxSignals: 10,
    });

    expect(receipt.haltedReason).toBe('max-depth');
    expect(receipt.signalIds).toEqual(['signal:2', 'signal:a-event']);
  });

  test('halts before exceeding max signal budget', () => {
    const rules: CascadeRule[] = [
      {
        id: 'rule:a-to-b',
        inputSignalId: 'signal:a-event',
        outputSignal: contextB,
        provenanceRef: 'prov:a-to-b',
      },
      {
        id: 'rule:a-to-c',
        inputSignalId: 'signal:a-event',
        outputSignal: {
          ...contextB,
          id: 'signal:c-context',
          actorRef: 'agent:c',
          contextRef: 'context:c',
          sourceRef: 'rule:a-to-c',
          provenanceRef: 'prov:a-to-c',
        },
        provenanceRef: 'prov:a-to-c',
      },
    ];

    const receipt = simulateCascade([seed], rules, {
      maxDepth: 5,
      maxSignals: 2,
    });

    expect(receipt.haltedReason).toBe('max-signals');
    expect(receipt.signalIds).toHaveLength(2);
  });

  test('invalid budgets and missing provenance fail closed', () => {
    expect(
      cascadeFindings(
        [{ ...seed, provenanceRef: '' }],
        [],
        { maxDepth: -1, maxSignals: 0 },
      ),
    ).toEqual([
      'maxDepth must be a non-negative integer',
      'maxSignals must be a positive integer',
      'signal:a-event: provenanceRef is required',
    ]);
  });

  test('hypothesis signals remain hypotheses through the model surface', () => {
    const hypothesis: CascadeSignal = {
      ...contextB,
      id: 'signal:hypothesis',
      standing: 'hypothesis',
    };

    const receipt = simulateCascade(
      [hypothesis],
      [],
      { maxDepth: 1, maxSignals: 3 },
    );

    expect(receipt.signalIds).toEqual(['signal:hypothesis']);
    expect(receipt.causalProofClaimed).toBe(false);
  });
});
