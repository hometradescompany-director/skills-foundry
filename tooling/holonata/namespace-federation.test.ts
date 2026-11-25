import { describe, expect, test } from 'bun:test';
import {
  namespaceFindings,
  type NamespaceMount,
} from '../../src/lib/holonata/namespace-federation';

const mount = (ownerRef: string): NamespaceMount => ({
  namespace: 'partner',
  version: '1.0',
  ownerRef,
  sourceRef: `source:${ownerRef}`,
});

describe('Holoñata namespace federation', () => {
  test('accepts a source-linked namespace owner', () => {
    expect(namespaceFindings([mount('owner:partner')])).toEqual([]);
  });

  test('rejects conflicting owners for a versioned namespace', () => {
    expect(namespaceFindings([mount('owner:first'), mount('owner:second')])).toEqual([
      'partner@1.0: namespace ownership collision between owner:first and owner:second',
    ]);
  });

  test('rejects duplicate mounts even when they name the same owner', () => {
    expect(namespaceFindings([mount('owner:partner'), mount('owner:partner')])).toEqual([
      'duplicate namespace mount: partner@1.0',
    ]);
  });
});
