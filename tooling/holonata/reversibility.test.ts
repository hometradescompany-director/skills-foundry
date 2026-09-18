import { describe, expect, test } from 'bun:test';
import {
  compareReversalCost,
  evaluateReversibility,
  reversalAttemptReceipt,
  reversibilityFindings,
  type ReversibilityRule,
} from '../../src/lib/holonata/reversibility';

const rules: ReversibilityRule[] = [
  {
    id: 'rule:door',
    forwardCandidateId: 'open-door',
    reverseCandidateId: 'close-door',
    standing: 'declared-reversible',
    basisEventRef: 'event:door-rule',
    provenanceRef: 'prov:door-rule',
  },
  {
    id: 'rule:compress',
    forwardCandidateId: 'compress',
    reverseCandidateId: 'reconstruct',
    standing: 'declared-asymmetric',
    basisEventRef: 'event:compression-rule',
    provenanceRef: 'prov:compression-rule',
  },
  {
    id: 'rule:burn',
    forwardCandidateId: 'burn',
    standing: 'declared-irreversible',
    basisEventRef: 'event:burn-rule',
    provenanceRef: 'prov:burn-rule',
  },
];

describe('HOLNAANATA reversibility', () => {
  test('missing reverse rule stays unknown instead of becoming irreversible', () => {
    expect(evaluateReversibility('unseen-transition', rules)).toEqual({
      contract: 'HolnaanataReversibility/v0.6',
      forwardCandidateId: 'unseen-transition',
      reverseCandidateId: null,
      standing: 'unknown',
      reverseDeclared: false,
      restorationClaimed: false,
      authorityGranted: false,
      occurrenceClaimed: false,
    });
  });

  test('declared reversible transition exposes a reverse candidate without claiming restoration', () => {
    const result = evaluateReversibility('open-door', rules);
    expect(result.reverseCandidateId).toBe('close-door');
    expect(result.standing).toBe('declared-reversible');
    expect(result.restorationClaimed).toBe(false);
    expect(result.authorityGranted).toBe(false);
    expect(result.occurrenceClaimed).toBe(false);
  });

  test('declared irreversible cannot also name a reverse candidate', () => {
    expect(
      reversibilityFindings([
        {
          id: 'bad',
          forwardCandidateId: 'x',
          reverseCandidateId: 'undo-x',
          standing: 'declared-irreversible',
          basisEventRef: 'event:x',
          provenanceRef: 'prov:x',
        },
      ]),
    ).toContain(
      'bad: declared-irreversible cannot also declare a reverse candidate',
    );
  });

  test('reverse costs may be asymmetric even when a reverse candidate exists', () => {
    const comparison = compareReversalCost(
      'compress',
      'reconstruct',
      { time: 1, energy: 2, information: 1 },
      { time: 4, energy: 5, information: 8 },
    );

    expect(comparison.asymmetric).toBe(true);
    expect(comparison.delta.time).toBe(3);
    expect(comparison.delta.energy).toBe(3);
    expect(comparison.delta.information).toBe(7);
  });

  test('reverse attempt receipt never grants authority or claims occurrence', () => {
    const receipt = reversalAttemptReceipt(
      'compress',
      'reconstruct',
      rules,
    );

    expect(receipt.reverseAttemptPermittedByModel).toBe(true);
    expect(receipt.ruleStanding).toBe('declared-asymmetric');
    expect(receipt.restorationClaimed).toBe(false);
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.occurrenceClaimed).toBe(false);
  });

  test('wrong reverse candidate is not accepted merely because transition is reversible', () => {
    const receipt = reversalAttemptReceipt(
      'open-door',
      'delete-door',
      rules,
    );

    expect(receipt.reverseAttemptPermittedByModel).toBe(false);
  });
});
