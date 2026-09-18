import { describe, expect, test } from 'bun:test';
import {
  evaluateFidelity,
  fidelityContractFindings,
  projectWithFidelity,
  type FidelityContract,
} from '../../src/lib/holonata/fidelity-contract';

const contract: FidelityContract = {
  id: 'fidelity:terminal-view',
  sourceRefs: ['source:event-field'],
  projectionRef: 'projection:terminal-view',
  requiredInvariants: ['identity', 'event-order', 'provenance'],
  permittedLoss: ['intermediate-rendering'],
  forbiddenLoss: ['authority', 'typed-absence'],
  provenanceRef: 'prov:fidelity',
};

describe('HOLNAANATA fidelity contracts', () => {
  test('passes only when required invariants survive and loss is declared', () => {
    const result = evaluateFidelity(
      contract,
      ['identity', 'event-order', 'provenance'],
      ['intermediate-rendering'],
    );

    expect(result.satisfied).toBe(true);
    expect(result.missingRequired).toEqual([]);
    expect(result.undeclaredLoss).toEqual([]);
    expect(result.forbiddenLossObserved).toEqual([]);
    expect(result.authorityGranted).toBe(false);
    expect(result.truthClaimed).toBe(false);
  });

  test('missing required invariant fails fidelity', () => {
    const result = evaluateFidelity(
      contract,
      ['identity', 'provenance'],
      ['event-order', 'intermediate-rendering'],
    );

    expect(result.satisfied).toBe(false);
    expect(result.missingRequired).toEqual(['event-order']);
    expect(result.undeclaredLoss).toEqual(['event-order']);
  });

  test('forbidden loss is reported separately from undeclared loss', () => {
    const result = evaluateFidelity(
      contract,
      ['identity', 'event-order', 'provenance'],
      ['authority', 'unexpected-detail'],
    );

    expect(result.satisfied).toBe(false);
    expect(result.forbiddenLossObserved).toEqual(['authority']);
    expect(result.undeclaredLoss).toEqual(['unexpected-detail']);
  });

  test('required invariant cannot also be declared lossy', () => {
    expect(
      fidelityContractFindings({
        ...contract,
        permittedLoss: ['identity'],
      }),
    ).toContain(
      'identity: invariant cannot be both required and permitted loss',
    );
  });

  test('forbidden loss cannot also be permitted', () => {
    expect(
      fidelityContractFindings({
        ...contract,
        permittedLoss: ['authority'],
      }),
    ).toContain(
      'authority: invariant cannot be both forbidden and permitted loss',
    );
  });

  test('projection receipt leaves projected value separate from fidelity standing', () => {
    const receipt = projectWithFidelity(
      contract,
      { terminal: 'signal:end' },
      ['identity', 'event-order', 'provenance'],
      ['intermediate-rendering'],
    );

    expect(receipt.value).toEqual({ terminal: 'signal:end' });
    expect(receipt.fidelity.satisfied).toBe(true);
  });

  test('representation size never appears as proof of fidelity', () => {
    const result = evaluateFidelity(
      contract,
      ['identity'],
      ['event-order', 'provenance'],
    );

    expect(result.satisfied).toBe(false);
  });
});
