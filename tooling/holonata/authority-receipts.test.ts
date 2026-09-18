import { describe, expect, test } from 'bun:test';
import {
  compareAuthorityToOccurrence,
  evaluateAuthority,
  type AuthorityRequest,
} from '../../src/lib/holonata/authority-receipts';
import type { StewardshipDecision } from '../../src/lib/holonata/stewardship';

const request = (): AuthorityRequest => ({
  id: 'request:edit',
  actorId: 'agent:a',
  capability: 'write',
  resourceId: 'artifact:x',
  at: '2026-09-19T00:00:00Z',
  candidateId: 'candidate:edit',
});

const decision = (
  id: string,
  effect: 'allow' | 'deny' | 'require',
): StewardshipDecision => ({
  id,
  actorId: 'agent:a',
  capability: 'write',
  resourceId: 'artifact:x',
  effect,
  issuedBy: `issuer:${id}`,
  evidenceRef: `evidence:${id}`,
  validFrom: '2026-09-18T00:00:00Z',
});

describe('HOLNAANATA authority receipts', () => {
  test('no matching authority stays typed absence instead of explicit deny', () => {
    const receipt = evaluateAuthority([], request());

    expect(receipt.standing).toBe('absent');
    expect(receipt.effective).toBe('none');
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.noMatchingAuthority).toBe(true);
    expect(receipt.explicitDenyObserved).toBe(false);
  });

  test('explicit allow grants only the requested scoped authority', () => {
    const receipt = evaluateAuthority(
      [decision('allow-1', 'allow')],
      request(),
    );

    expect(receipt.standing).toBe('allowed');
    expect(receipt.effective).toBe('allow');
    expect(receipt.authorityGranted).toBe(true);
    expect(receipt.matchedDecisionIds).toEqual(['allow-1']);
    expect(receipt.occurrenceClaimed).toBe(false);
    expect(receipt.executionClaimed).toBe(false);
  });

  test('require remains conditional and does not become allow', () => {
    const receipt = evaluateAuthority(
      [
        decision('allow-1', 'allow'),
        decision('require-1', 'require'),
      ],
      request(),
    );

    expect(receipt.standing).toBe('conditional');
    expect(receipt.effective).toBe('require');
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.explicitAllowObserved).toBe(true);
    expect(receipt.explicitRequireObserved).toBe(true);
  });

  test('deny plus allow is preserved as conflict with deny effective', () => {
    const receipt = evaluateAuthority(
      [
        decision('allow-1', 'allow'),
        decision('deny-1', 'deny'),
      ],
      request(),
    );

    expect(receipt.standing).toBe('conflicted');
    expect(receipt.effective).toBe('deny');
    expect(receipt.authorityGranted).toBe(false);
    expect(receipt.explicitDenyObserved).toBe(true);
    expect(receipt.explicitAllowObserved).toBe(true);
  });

  test('expired decisions do not silently remain active', () => {
    const expired: StewardshipDecision = {
      ...decision('allow-old', 'allow'),
      validUntil: '2026-09-18T12:00:00Z',
    };

    const receipt = evaluateAuthority([expired], request());
    expect(receipt.standing).toBe('absent');
    expect(receipt.matchedDecisionIds).toEqual([]);
  });

  test('later observed occurrence does not rewrite authority history', () => {
    const absent = evaluateAuthority([], request());
    const denied = evaluateAuthority(
      [decision('deny-1', 'deny')],
      request(),
    );
    const allowed = evaluateAuthority(
      [decision('allow-1', 'allow')],
      request(),
    );

    expect(compareAuthorityToOccurrence(absent, true)).toEqual({
      authorityStanding: 'absent',
      eventObserved: true,
      relation: 'observed-without-authority',
      permissionRewritePrevented: true,
    });

    expect(compareAuthorityToOccurrence(denied, true).relation).toBe(
      'denied-but-observed',
    );
    expect(compareAuthorityToOccurrence(allowed, true).relation).toBe(
      'authorised-and-observed',
    );
  });

  test('authorised but never observed remains distinct from occurrence', () => {
    const allowed = evaluateAuthority(
      [decision('allow-1', 'allow')],
      request(),
    );

    expect(compareAuthorityToOccurrence(allowed, false).relation).toBe(
      'authorised-not-observed',
    );
  });

  test('invalid request timestamps fail closed', () => {
    expect(() =>
      evaluateAuthority([], {
        ...request(),
        at: 'not-a-time',
      }),
    ).toThrow('at must be a valid timestamp');
  });
});
