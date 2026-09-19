import { describe, expect, test } from 'bun:test';
import {
  benchmarkSemanticGrammar,
  compileSemanticGrammar,
  HOLONATA_SEMANTIC_GRAMMAR,
  reconstructSemanticGrammar,
  type SemanticGrammarDocument,
  type SemanticGrammarSnapshot,
} from '../../src/lib/holonata/semantic-grammar';
import type { FidelityContract } from '../../src/lib/holonata/fidelity-contract';

const contract: FidelityContract = {
  id: 'fidelity:grammar-v0.4',
  sourceRefs: ['fixture:grammar-v0.4'],
  projectionRef: 'projection:grammar-v0.4',
  requiredInvariants: ['identity', 'state', 'provenance', 'typed-absence'],
  permittedLoss: [],
  forbiddenLoss: ['authority'],
  provenanceRef: 'prov:grammar-v0.4',
};

const repeatedSnapshots = (): SemanticGrammarSnapshot[] =>
  Array.from({ length: 12 }, (_, revision) => ({
    id: 'world:' + revision,
    value: {
      world: 'jade-sea',
      sect: {
        id: 'white-crane',
        doctrine: {
          path: 'wind',
          vow: 'observe-before-authority',
          archive: ['identity', 'event', 'relationship', 'evidence', 'stewardship'],
        },
      },
      protagonist: {
        id: 'mei',
        sect: {
          id: 'white-crane',
          doctrine: {
            path: 'wind',
            vow: 'observe-before-authority',
            archive: ['identity', 'event', 'relationship', 'evidence', 'stewardship'],
          },
        },
        revision,
      },
      witness: {
        id: 'lin',
        sect: {
          id: 'white-crane',
          doctrine: {
            path: 'wind',
            vow: 'observe-before-authority',
            archive: ['identity', 'event', 'relationship', 'evidence', 'stewardship'],
          },
        },
      },
    },
  }));

describe('Holoñata recursive semantic grammar v0.4', () => {
  test('extracts deterministic reusable grammar and reconstructs exactly', () => {
    const snapshots = repeatedSnapshots();
    const first = compileSemanticGrammar(snapshots);
    const second = compileSemanticGrammar(snapshots);

    expect(first).toEqual(second);
    expect(first.grammar).toBe(HOLONATA_SEMANTIC_GRAMMAR);
    expect(first.rules.length).toBeGreaterThan(0);

    const reconstructed = reconstructSemanticGrammar(first, {
      maxDepth: 128,
      maxNodes: 100_000,
      maxRuleExpansions: 100_000,
      maxOutputBytes: 1_000_000,
    });

    expect(reconstructed.snapshots).toEqual(
      snapshots.map((snapshot) => ({
        id: snapshot.id,
        value: JSON.parse(JSON.stringify(snapshot.value)),
      })),
    );
  });

  test('lets measurement reject grammar when it does not compress', () => {
    const receipt = benchmarkSemanticGrammar(
      [{ id: 'tiny', value: { x: 1 } }],
      contract,
      { minSourceBytes: 1 },
    );

    expect(receipt.exactReconstruction).toBe(true);
    expect(receipt.fidelity.satisfied).toBe(true);
    expect(receipt.admissibleCompressionClaim).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.truthClaimed).toBe(false);
  });

  test('reports a bounded positive specimen without promoting general superiority', () => {
    const receipt = benchmarkSemanticGrammar(repeatedSnapshots(), contract);

    expect(receipt.exactReconstruction).toBe(true);
    expect(receipt.fidelity.satisfied).toBe(true);
    expect(receipt.ruleCount).toBeGreaterThan(0);
    expect(receipt.sourceBytes).toBeGreaterThan(0);
    expect(receipt.grammarBytes).toBeGreaterThan(0);

    if (receipt.grammarBytes < receipt.sourceBytes) {
      expect(receipt.admissibleCompressionClaim).toBe(true);
    } else {
      expect(receipt.admissibleCompressionClaim).toBe(false);
    }
  });

  test('fails closed on missing semantic rules', () => {
    const document: SemanticGrammarDocument = {
      grammar: HOLONATA_SEMANTIC_GRAMMAR,
      rules: [],
      roots: [{ id: 'root', value: { t: 'r', v: 'missing' } }],
    };

    expect(() =>
      reconstructSemanticGrammar(document, {
        maxDepth: 8,
        maxNodes: 32,
        maxRuleExpansions: 32,
        maxOutputBytes: 1024,
      }),
    ).toThrow('missing semantic grammar rule');
  });

  test('rejects recursive rule cycles', () => {
    const document: SemanticGrammarDocument = {
      grammar: HOLONATA_SEMANTIC_GRAMMAR,
      rules: [
        { id: 'g0', value: { t: 'r', v: 'g1' }, sourceBytes: 10, occurrenceCount: 2 },
        { id: 'g1', value: { t: 'r', v: 'g0' }, sourceBytes: 10, occurrenceCount: 2 },
      ],
      roots: [{ id: 'root', value: { t: 'r', v: 'g0' } }],
    };

    expect(() =>
      reconstructSemanticGrammar(document, {
        maxDepth: 16,
        maxNodes: 64,
        maxRuleExpansions: 64,
        maxOutputBytes: 1024,
      }),
    ).toThrow('semantic grammar reconstruction cycle');
  });

  test('enforces expansion and output budgets before unbounded reconstruction', () => {
    const snapshots: SemanticGrammarSnapshot[] = [
      {
        id: 'large',
        value: {
          repeated: Array.from({ length: 200 }, () => ({
            text: 'x'.repeat(100),
          })),
        },
      },
    ];

    const document = compileSemanticGrammar(snapshots, {
      minOccurrences: 2,
      minSourceBytes: 8,
    });

    expect(() =>
      reconstructSemanticGrammar(document, {
        maxDepth: 128,
        maxNodes: 8,
        maxRuleExpansions: 8,
        maxOutputBytes: 512,
      }),
    ).toThrow();
  });

  test('rejects duplicate snapshot identities at compile time', () => {
    expect(() =>
      compileSemanticGrammar([
        { id: 'same', value: { a: 1 } },
        { id: 'same', value: { a: 2 } },
      ]),
    ).toThrow('duplicate semantic grammar snapshot id');
  });
});
