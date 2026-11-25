export interface SchemaMigration {
  id: string;
  fromVersion: string;
  toVersion: string;
  applyRef: string;
  reverseRef: string;
  evidenceRef: string;
}

export interface SchemaMigrationReceipt {
  id: string;
  migrationRef: string;
  subjectRef: string;
  direction: 'forward' | 'reverse';
  fromVersion: string;
  toVersion: string;
  evidenceRef: string;
  at: string;
}

export function migrationFindings(
  migrations: readonly SchemaMigration[],
  receipts: readonly SchemaMigrationReceipt[] = [],
): string[] {
  const findings: string[] = [];
  const migrationsById = new Map<string, SchemaMigration>();
  const migrationIds = new Set<string>();

  for (const migration of migrations) {
    if (!migration.id) findings.push('migration id is required');
    if (migrationIds.has(migration.id)) {
      findings.push(`duplicate migration id: ${migration.id}`);
    }
    migrationIds.add(migration.id);
    migrationsById.set(migration.id, migration);
    if (!migration.fromVersion.trim() || !migration.toVersion.trim()) {
      findings.push(`${migration.id}: migration versions are required`);
    }
    if (migration.fromVersion === migration.toVersion) {
      findings.push(`${migration.id}: migration does not change version`);
    }
    if (
      !migration.applyRef.trim() ||
      !migration.reverseRef.trim() ||
      !migration.evidenceRef.trim()
    ) {
      findings.push(`${migration.id}: reversible migration requires apply, reverse, and evidence refs`);
    }
  }

  const receiptIds = new Set<string>();
  const latestBySubject = new Map<string, SchemaMigrationReceipt>();
  for (const receipt of receipts) {
    if (!receipt.id) findings.push('migration receipt id is required');
    if (receiptIds.has(receipt.id)) {
      findings.push(`duplicate migration receipt id: ${receipt.id}`);
    }
    receiptIds.add(receipt.id);

    const migration = migrationsById.get(receipt.migrationRef);
    if (!migration) {
      findings.push(
        `${receipt.id}: unknown migration ${receipt.migrationRef}`,
      );
    } else {
      const expectedFrom =
        receipt.direction === 'forward'
          ? migration.fromVersion
          : migration.toVersion;
      const expectedTo =
        receipt.direction === 'forward'
          ? migration.toVersion
          : migration.fromVersion;
      if (receipt.direction !== 'forward' && receipt.direction !== 'reverse') {
        findings.push(`${receipt.id}: migration direction is invalid`);
      } else if (
        receipt.fromVersion !== expectedFrom ||
        receipt.toVersion !== expectedTo
      ) {
        findings.push(`${receipt.id}: versions do not match migration direction`);
      }
    }

    if (!receipt.subjectRef.trim()) {
      findings.push(`${receipt.id}: subjectRef is required`);
    }
    if (!receipt.evidenceRef.trim()) {
      findings.push(`${receipt.id}: evidenceRef is required`);
    }
    const at = Date.parse(receipt.at);
    if (!receipt.at || !Number.isFinite(at)) {
      findings.push(`${receipt.id}: at must be a valid timestamp`);
    }

    const previous = latestBySubject.get(receipt.subjectRef);
    if (previous) {
      if (previous.toVersion !== receipt.fromVersion) {
        findings.push(
          `${receipt.id}: migration receipt does not continue ${previous.id}`,
        );
      }
      const previousAt = Date.parse(previous.at);
      if (
        Number.isFinite(at) &&
        Number.isFinite(previousAt) &&
        at < previousAt
      ) {
        findings.push(
          `${receipt.id}: migration receipt precedes ${previous.id}`,
        );
      }
    }
    latestBySubject.set(receipt.subjectRef, receipt);
  }

  return findings;
}

export function appendMigrationReceipt(
  migrations: readonly SchemaMigration[],
  receipts: readonly SchemaMigrationReceipt[],
  receipt: SchemaMigrationReceipt,
): SchemaMigrationReceipt[] {
  const findings = migrationFindings(migrations, [...receipts, receipt]);
  if (findings.length > 0) {
    throw new Error(`Invalid schema migration receipt: ${findings.join(', ')}`);
  }

  return [
    ...receipts,
    { ...receipt, at: new Date(receipt.at).toISOString() },
  ];
}
