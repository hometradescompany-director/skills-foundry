import { describe, expect, test } from 'bun:test';
import { benchmarkSnapshotChain, encodeSnapshotChain } from '../../src/lib/holonata/compression-benchmark';
import type { FidelityContract } from '../../src/lib/holonata/fidelity-contract';

const contract: FidelityContract = {
  id: 'fidelity:compression-test',
  sourceRefs: ['fixture:snapshots'],
  projectionRef: 'projection:delta-chain',
  requiredInvariants: ['identity', 'state', 'typed-absence'],
  permittedLoss: [],
  forbiddenLoss: ['authority', 'provenance'],
  provenanceRef: 'prov:test',
};

describe('Holoñata compression economics', () => {
  test('encodes changed fields and explicit deletions', () => {
    const deltas = encodeSnapshotChain([
      { id: 's1', value: { status: 'draft', owner: 'a', note: 'keep' } },
      { id: 's2', value: { status: 'ready', owner: 'a' } },
    ]);

    expect(deltas[1]).toEqual({
      id: 's2',
      baseId: 's1',
      values: { status: 'ready' },
      unset: ['note'],
      declaredLoss: [],
    });
  });

  test('accounts for shared overhead and requires exact reconstruction', () => {
    const snapshots = Array.from({ length: 12 }, (_, index) => ({
      id: `s${index}`,
      value: {
        owner: 'atlas',
        namespace: 'holonata',
        longStableDescription: 'shared-semantic-structure'.repeat(20),
        revision: index,
      },
    }));

    const receipt = benchmarkSnapshotChain(snapshots, contract, {
      sharedOverhead: { dictionary: ['owner', 'namespace', 'longStableDescription', 'revision'] },
    });

    expect(receipt.exactReconstruction).toBe(true);
    expect(receipt.fidelity.satisfied).toBe(true);
    expect(receipt.accounting.sharedOverheadBytes).toBeGreaterThan(0);
    expect(receipt.accounting.candidateBytes).toBeLessThan(receipt.accounting.baselineBytes);
    expect(receipt.winner).toBe('candidate');
  });

  test('does not claim a win when representation costs more', () => {
    const receipt = benchmarkSnapshotChain(
      [{ id: 's1', value: { x: 1 } }],
      contract,
      { sharedOverhead: { large: 'x'.repeat(1000) } },
    );

    expect(receipt.winner).toBe('baseline');
    expect(receipt.accounting.netSavedBytes).toBeLessThan(0);
  });
});
