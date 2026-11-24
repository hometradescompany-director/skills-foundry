import { describe, expect, test } from 'bun:test';
import {
  benchmarkCompressionCorpus,
  benchmarkCompressionCorpusCase,
  encodeStructuralDeltaChain,
  reconstructStructuralSnapshot,
  type CompressionCorpusCase,
} from '../../src/lib/holonata/compression-benchmark';
import type { FidelityContract } from '../../src/lib/holonata/fidelity-contract';

const contract = (id: string): FidelityContract => ({
  id: `fidelity:${id}`,
  sourceRefs: [`fixture:${id}`],
  projectionRef: `projection:${id}`,
  requiredInvariants: ['identity', 'state', 'typed-absence'],
  permittedLoss: [],
  forbiddenLoss: ['authority', 'provenance'],
  provenanceRef: `prov:${id}`,
});

const repetitiveCase = (): CompressionCorpusCase => ({
  id: 'repetitive',
  fidelityContract: contract('repetitive'),
  reuseCount: 10,
  sharedOverhead: {
    dictionary: ['owner', 'namespace', 'description', 'revision'],
  },
  snapshots: Array.from({ length: 20 }, (_, revision) => ({
    id: `rep:${revision}`,
    value: {
      owner: 'atlas',
      namespace: 'holonata',
      description: 'stable-semantic-structure'.repeat(30),
      revision,
    },
  })),
});

const mixedCase = (): CompressionCorpusCase => ({
  id: 'mixed',
  fidelityContract: contract('mixed'),
  reuseCount: 4,
  sharedOverhead: {
    dictionary: ['status', 'owner', 'queue', 'note', 'version'],
  },
  snapshots: [
    {
      id: 'mix:0',
      value: {
        status: 'draft',
        owner: 'a',
        queue: ['x', 'y'],
        note: 'initial',
        version: 1,
      },
    },
    {
      id: 'mix:1',
      value: {
        status: 'review',
        owner: 'a',
        queue: ['x', 'y', 'z'],
        note: 'initial',
        version: 2,
      },
    },
    {
      id: 'mix:2',
      value: {
        status: 'approved',
        owner: 'b',
        queue: ['z'],
        version: 3,
      },
    },
  ],
});

const tinyCase = (): CompressionCorpusCase => ({
  id: 'tiny',
  fidelityContract: contract('tiny'),
  reuseCount: 1,
  sharedOverhead: { dictionary: ['x'] },
  snapshots: [{ id: 'tiny:0', value: { x: 1 } }],
});

describe('Holoñata corpus compression shootout', () => {
  test('reconstructs the ordinary structural-diff baseline exactly', () => {
    const snapshots = mixedCase().snapshots;
    const chain = encodeStructuralDeltaChain(snapshots);

    for (const snapshot of snapshots) {
      expect(reconstructStructuralSnapshot(snapshot.id, chain).value).toEqual(snapshot.value);
    }
  });

  test('reports cold and amortized economics separately', () => {
    const receipt = benchmarkCompressionCorpusCase(repetitiveCase());

    expect(receipt.holonata.exactReconstruction).toBe(true);
    expect(receipt.holonata.fidelity.satisfied).toBe(true);
    expect(receipt.structuralDiff.exactReconstruction).toBe(true);
    expect(receipt.holonata.cost.coldBytes).toBeGreaterThan(
      receipt.holonata.cost.amortizedBytes,
    );
    expect(receipt.holonata.cost.ratioVsFullSnapshotsAmortized).toBeGreaterThan(
      receipt.holonata.cost.ratioVsFullSnapshotsCold,
    );
  });

  test('reports the true smallest amortized representation without privileging Holoñata', () => {
    const receipt = benchmarkCompressionCorpusCase(mixedCase());

    const costs = {
      'full-snapshots': receipt.fullSnapshots.amortizedBytes,
      'structural-diff': receipt.structuralDiff.cost.amortizedBytes,
      holonata: receipt.holonata.cost.amortizedBytes,
    } as const;
    const minimum = Math.min(...Object.values(costs));
    const winners = Object.entries(costs)
      .filter(([, bytes]) => bytes === minimum)
      .map(([name]) => name);

    expect(receipt.amortizedByteWinner).toBe(
      winners.length === 1 ? winners[0] : 'tie',
    );
  });

  test('does not manufacture a compression claim for tiny state', () => {
    const receipt = benchmarkCompressionCorpusCase(tinyCase());

    expect(receipt.holonata.exactReconstruction).toBe(true);
    expect(receipt.holonata.fidelity.satisfied).toBe(true);
    expect(receipt.holonata.admissibleCompressionClaim).toBe(false);
    expect(receipt.coldByteWinner).not.toBe('holonata');
  });

  test('aggregates heterogeneous cases without hiding losing specimens', () => {
    const corpus = benchmarkCompressionCorpus([
      repetitiveCase(),
      mixedCase(),
      tinyCase(),
    ]);

    expect(corpus.caseCount).toBe(3);
    expect(corpus.allHolonataFidelitySatisfied).toBe(true);
    expect(corpus.cases.map((item) => item.id)).toEqual([
      'repetitive',
      'mixed',
      'tiny',
    ]);
    expect(corpus.authorityGranted).toBe(false);
    expect(corpus.truthClaimed).toBe(false);
  });

  test('rejects duplicate case identities', () => {
    const specimen = tinyCase();
    expect(() => benchmarkCompressionCorpus([specimen, specimen])).toThrow(
      'duplicate compression corpus case id',
    );
  });
});
