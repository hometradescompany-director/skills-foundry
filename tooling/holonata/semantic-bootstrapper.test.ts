import { describe, expect, test } from 'bun:test';
import {
  evaluateSemanticPrimeCandidate,
  HOLONATA_SEMANTIC_BOOTSTRAPPER,
  type SemanticBootstrapCandidate,
  type SemanticFactorizationAttempt,
  type SemanticPrimeContext,
} from '../../src/lib/holonata/semantic-bootstrapper';

const candidate: SemanticBootstrapCandidate = {
  id: 'semantic:event-transition',
  value: {
    event: 'transition',
    relation: 'before-after',
    provenance: 'required',
  },
  supportCount: 12,
  sourceRefs: ['fixture:one', 'fixture:two'],
  proposedAddress: 'hsl://candidate/event-transition@0.1',
};

const exactContext: SemanticPrimeContext = {
  id: 'context:exact-v1',
  compositionRule: 'ordered-semantic-composition/v0.1',
  lossPolicy: 'exact',
  protocolVersion: '0.1',
  requiredInvariants: ['event', 'relation', 'provenance'],
};

const attempt = (
  id: string,
  factorRefs: readonly string[],
  reconstructed: SemanticBootstrapCandidate['value'],
  proposerRef = 'proposer:a',
  preservedInvariants: readonly string[] = [
    'event',
    'relation',
    'provenance',
  ],
  declaredLoss: readonly string[] = [],
): SemanticFactorizationAttempt => ({
  id,
  candidateId: candidate.id,
  proposerRef,
  factorRefs,
  reconstructed,
  preservedInvariants,
  declaredLoss,
});

describe('Holoñata semantic bootstrapper v0.1', () => {
  test('marks an exact invariant-preserving factorisation composite', () => {
    const receipt = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [
        attempt(
          'attempt:valid',
          ['factor:event', 'factor:relation'],
          candidate.value,
        ),
      ],
    );

    expect(receipt.contract).toBe(HOLONATA_SEMANTIC_BOOTSTRAPPER);
    expect(receipt.standing).toBe('composite');
    expect(receipt.acceptedFactorizationIds).toEqual(['attempt:valid']);
    expect(receipt.addressRatified).toBe(false);
    expect(receipt.mathematicalProof).toBe(false);
    expect(receipt.uniqueFactorizationClaimed).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.truthClaimed).toBe(false);
  });

  test('preserves multiple valid decompositions instead of claiming uniqueness', () => {
    const receipt = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [
        attempt(
          'attempt:path-a',
          ['factor:event', 'factor:relation'],
          candidate.value,
          'proposer:a',
        ),
        attempt(
          'attempt:path-b',
          ['factor:transition', 'factor:provenance'],
          candidate.value,
          'proposer:b',
        ),
      ],
    );

    expect(receipt.standing).toBe('composite');
    expect(receipt.acceptedFactorizationIds).toEqual([
      'attempt:path-a',
      'attempt:path-b',
    ]);
    expect(receipt.uniqueFactorizationClaimed).toBe(false);
  });

  test('keeps proposer identity as provenance rather than semantic authority', () => {
    const a = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [
        attempt(
          'attempt:a',
          ['factor:event', 'factor:relation'],
          candidate.value,
          'human:jarrod',
        ),
      ],
    );

    const b = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [
        attempt(
          'attempt:b',
          ['factor:event', 'factor:relation'],
          candidate.value,
          'model:independent',
        ),
      ],
    );

    expect(a.standing).toBe('composite');
    expect(b.standing).toBe('composite');
    expect(a.evaluations[0]!.accepted).toBe(b.evaluations[0]!.accepted);
  });

  test('does not count repeated copies of one failed decomposition as stronger evidence', () => {
    const failedValue = {
      event: 'transition',
      relation: 'lost',
      provenance: 'required',
    };

    const receipt = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [
        attempt(
          'attempt:copy-a',
          ['factor:x', 'factor:y'],
          failedValue,
          'proposer:a',
        ),
        attempt(
          'attempt:copy-b',
          ['factor:x', 'factor:y'],
          failedValue,
          'proposer:b',
        ),
        attempt(
          'attempt:copy-c',
          ['factor:x', 'factor:y'],
          failedValue,
          'proposer:c',
        ),
      ],
    );

    expect(receipt.distinctFailedDecompositionCount).toBe(1);
    expect(receipt.standing).toBe('unresolved');
  });

  test('permits provisional candidate-prime standing after distinct failed challenges', () => {
    const receipt = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [
        attempt(
          'attempt:fail-a',
          ['factor:a1', 'factor:a2'],
          { event: 'transition' },
        ),
        attempt(
          'attempt:fail-b',
          ['factor:b1', 'factor:b2'],
          { relation: 'before-after' },
        ),
        attempt(
          'attempt:fail-c',
          ['factor:c1', 'factor:c2'],
          { provenance: 'required' },
        ),
      ],
    );

    expect(receipt.standing).toBe('candidate-prime');
    expect(receipt.distinctFailedDecompositionCount).toBe(3);
    expect(receipt.mathematicalProof).toBe(false);
  });

  test('allows a later generation to turn a candidate-prime into a composite', () => {
    const earlier = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [
        attempt('attempt:old-a', ['factor:a', 'factor:b'], { event: 'x' }),
        attempt('attempt:old-b', ['factor:c', 'factor:d'], { relation: 'x' }),
        attempt('attempt:old-c', ['factor:e', 'factor:f'], { provenance: 'x' }),
      ],
    );

    const laterContext: SemanticPrimeContext = {
      ...exactContext,
      id: 'context:exact-v7',
      protocolVersion: '0.7',
    };

    const later = evaluateSemanticPrimeCandidate(
      candidate,
      laterContext,
      [
        attempt(
          'attempt:new-valid',
          ['factor:event-relation', 'factor:provenance'],
          candidate.value,
        ),
      ],
    );

    expect(earlier.standing).toBe('candidate-prime');
    expect(later.standing).toBe('composite');
    expect(earlier.protocolVersion).toBe('0.1');
    expect(later.protocolVersion).toBe('0.7');
  });

  test('rejects semantic loss under an exact loss policy', () => {
    const receipt = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [
        attempt(
          'attempt:lossy',
          ['factor:event', 'factor:relation'],
          candidate.value,
          'proposer:a',
          ['event', 'relation', 'provenance'],
          ['source-order'],
        ),
      ],
      { minDistinctFailedDecompositions: 1 },
    );

    expect(receipt.evaluations[0]!.exactReconstruction).toBe(true);
    expect(receipt.evaluations[0]!.lossPolicySatisfied).toBe(false);
    expect(receipt.evaluations[0]!.accepted).toBe(false);
    expect(receipt.standing).toBe('candidate-prime');
  });

  test('rejects a reconstruction that drops a required invariant', () => {
    const receipt = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [
        attempt(
          'attempt:missing-provenance-invariant',
          ['factor:event', 'factor:relation'],
          candidate.value,
          'proposer:a',
          ['event', 'relation'],
        ),
      ],
      { minDistinctFailedDecompositions: 1 },
    );

    expect(
      receipt.evaluations[0]!.requiredInvariantsPreserved,
    ).toBe(false);
    expect(receipt.evaluations[0]!.accepted).toBe(false);
  });

  test('never ratifies a proposed semantic address by discovery alone', () => {
    const receipt = evaluateSemanticPrimeCandidate(
      candidate,
      exactContext,
      [],
    );

    expect(receipt.proposedAddress).toBe(
      'hsl://candidate/event-transition@0.1',
    );
    expect(receipt.addressRatified).toBe(false);
    expect(receipt.standing).toBe('unresolved');
  });

  test('fails closed on malformed factorisation attempts', () => {
    expect(() =>
      evaluateSemanticPrimeCandidate(
        candidate,
        exactContext,
        [
          attempt(
            'attempt:bad',
            ['only-one-factor'],
            candidate.value,
          ),
        ],
      ),
    ).toThrow('at least two factorRefs');
  });
});
