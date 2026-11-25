import { describe, expect, test } from 'bun:test';
import { identityRegistryFindings, resolveIdentity } from '../../src/lib/holonata/identity-registry';

describe('Holoñata identity registry', () => {
  const identities = [
    { id: 'identity:atlas', kind: 'system', aliases: [{ value: 'Atlas', namespace: 'name', version: '1.0', evidenceRef: 'event:1' }] },
    { id: 'identity:alice', kind: 'system', aliases: [{ value: 'Alice', namespace: 'name', version: '1.0', evidenceRef: 'event:2' }] },
  ] as const;
  test('resolves one evidenced alias without creating identity', () => {
    expect(identityRegistryFindings(identities)).toEqual([]);
    expect(resolveIdentity('Atlas', identities)?.id).toBe('identity:atlas');
  });
  test('rejects alias collisions and unevidenced merges', () => {
    const collision = [...identities, { id: 'identity:other', kind: 'system', aliases: [{ value: 'Atlas', namespace: 'name', version: '1.0', evidenceRef: 'event:3' }] }];
    expect(identityRegistryFindings(collision).some((x) => x.includes('alias collision'))).toBe(true);
    expect(identityRegistryFindings(identities, [{ fromId: 'identity:atlas', intoId: 'identity:alice', evidenceRef: '', at: '2026-09-18' }])).toContain('identity merge requires evidence');
  });
  test('resolves repeated alias values only within an explicit namespace version', () => {
    const federated = [
      ...identities,
      {
        id: 'identity:atlas-v2',
        kind: 'system',
        aliases: [
          {
            value: 'Atlas',
            namespace: 'partner',
            version: '2.0',
            evidenceRef: 'event:3',
          },
        ],
      },
    ];

    expect(resolveIdentity('Atlas', federated)).toBeUndefined();
    expect(
      resolveIdentity('Atlas', federated, {
        namespace: 'name',
        version: '1.0',
      })?.id,
    ).toBe('identity:atlas');
    expect(
      resolveIdentity('Atlas', federated, {
        namespace: 'partner',
        version: '2.0',
      })?.id,
    ).toBe('identity:atlas-v2');
  });
});
