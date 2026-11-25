import { describe, expect, test } from 'bun:test';
import {
  appendMigrationReceipt,
  migrationFindings,
  type SchemaMigration,
  type SchemaMigrationReceipt,
} from '../../src/lib/holonata/schema-migrations';

const migration: SchemaMigration = {
  id: 'migration:hir-0.1-to-0.2',
  fromVersion: '0.1',
  toVersion: '0.2',
  applyRef: 'implementation:forward',
  reverseRef: 'implementation:reverse',
  evidenceRef: 'evidence:migration-contract',
};

const receipt = (
  id: string,
  direction: SchemaMigrationReceipt['direction'],
  fromVersion: string,
  toVersion: string,
  at: string,
): SchemaMigrationReceipt => ({
  id,
  migrationRef: migration.id,
  subjectRef: 'document:hir',
  direction,
  fromVersion,
  toVersion,
  evidenceRef: `evidence:${id}`,
  at,
});

describe('Holoñata schema migration contracts', () => {
  test('requires a reversible, evidence-linked version transition', () => {
    expect(migrationFindings([migration])).toEqual([]);
    expect(
      migrationFindings([{ ...migration, reverseRef: '' }]),
    ).toContain(
      `${migration.id}: reversible migration requires apply, reverse, and evidence refs`,
    );
    expect(
      migrationFindings([{ ...migration, toVersion: migration.fromVersion }]),
    ).toContain(`${migration.id}: migration does not change version`);
  });

  test('records linked forward and reverse receipts without replacing history', () => {
    const initial: SchemaMigrationReceipt[] = [];
    const forward = appendMigrationReceipt(
      [migration],
      initial,
      receipt(
        'receipt:forward',
        'forward',
        '0.1',
        '0.2',
        '2026-09-20T08:00:00+10:00',
      ),
    );
    const both = appendMigrationReceipt(
      [migration],
      forward,
      receipt(
        'receipt:reverse',
        'reverse',
        '0.2',
        '0.1',
        '2026-09-20T00:01:00Z',
      ),
    );

    expect(forward).toHaveLength(1);
    expect(forward[0]?.at).toBe('2026-09-19T22:00:00.000Z');
    expect(both.map((item) => item.id)).toEqual([
      'receipt:forward',
      'receipt:reverse',
    ]);
    expect(migrationFindings([migration], both)).toEqual([]);
  });

  test('rejects receipts with mismatched versions or broken subject continuity', () => {
    const first = receipt(
      'receipt:first',
      'forward',
      '0.1',
      '0.2',
      '2026-09-20T00:00:00Z',
    );
    const invalid = receipt(
      'receipt:next',
      'reverse',
      '0.3',
      '0.1',
      '2026-09-20T00:01:00Z',
    );

    expect(migrationFindings([migration], [first, invalid])).toContain(
      'receipt:next: versions do not match migration direction',
    );
    expect(migrationFindings([migration], [first, invalid])).toContain(
      'receipt:next: migration receipt does not continue receipt:first',
    );
  });
});
