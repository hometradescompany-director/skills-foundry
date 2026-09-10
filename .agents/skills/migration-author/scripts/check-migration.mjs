#!/usr/bin/env node
// Deterministic pre-flight checks for a Postgres migration file.
// Node built-ins only. Usage: node check-migration.mjs <file.sql> [...]
// Exit 1 if any error-severity finding is present.
//
// These are mechanical checks. They cannot prove a migration is correct;
// they prove specific known failures are absent.

import { readFileSync } from 'node:fs';

const ORDER = ['create', 'grant', 'rls', 'policy'];

function stripNoise(sql) {
  return sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ');
}

export function checkMigration(sqlRaw, file = '<input>') {
  const findings = [];
  const add = (severity, code, message, evidence = 'observed_in_source') =>
    findings.push({ file, severity, code, message, evidence });

  const sql = stripNoise(sqlRaw);
  const lower = sql.toLowerCase();

  const created = [...lower.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/g)].map(
    (m) => ({ name: m[1], at: m.index }),
  );
  const granted = new Set(
    [...lower.matchAll(/grant\s+[^;]*?\son\s+(?:table\s+)?public\.([a-z0-9_]+)/g)].map((m) => m[1]),
  );
  const rlsEnabled = new Set(
    [...lower.matchAll(/alter\s+table\s+(?:only\s+)?public\.([a-z0-9_]+)\s+enable\s+row\s+level\s+security/g)].map(
      (m) => m[1],
    ),
  );
  const policied = new Set(
    [...lower.matchAll(/create\s+policy\s+[^;]*?\son\s+public\.([a-z0-9_]+)/g)].map((m) => m[1]),
  );

  for (const { name } of created) {
    if (!granted.has(name)) {
      add('error', 'missing-grant', `public.${name} is created but never granted. PostgREST will reject every request against it.`);
    }
    if (!rlsEnabled.has(name)) {
      add('error', 'missing-rls', `public.${name} is created without "enable row level security".`);
    }
  }
  for (const name of rlsEnabled) {
    if (!policied.has(name)) {
      add('error', 'rls-without-policy', `public.${name} has RLS enabled but no policy in this migration. The table is unreachable by every role except service_role.`);
    }
  }
  for (const name of granted) {
    if (!rlsEnabled.has(name) && created.some((c) => c.name === name)) {
      add('error', 'grant-without-rls', `public.${name} is granted but RLS is not enabled.`);
    }
  }

  // Ordering: first occurrence of each stage must follow CREATE -> GRANT -> RLS -> POLICY.
  const firstIndex = {
    create: lower.search(/create\s+table\s/),
    grant: lower.search(/\bgrant\s/),
    rls: lower.search(/enable\s+row\s+level\s+security/),
    policy: lower.search(/create\s+policy\s/),
  };
  const present = ORDER.filter((k) => firstIndex[k] >= 0);
  for (let i = 1; i < present.length; i += 1) {
    if (firstIndex[present[i]] < firstIndex[present[i - 1]]) {
      add('error', 'wrong-order', `Statement order violates CREATE -> GRANT -> RLS -> POLICY: "${present[i]}" appears before "${present[i - 1]}".`);
    }
  }

  // Destructive statements need a stated recovery path in a comment.
  const destructive = /\b(drop\s+table|drop\s+column|truncate|delete\s+from)\b/.exec(lower);
  if (destructive) {
    const hasRecovery = /recovery|irrecoverable|unrecoverable|rollback|restore/i.test(sqlRaw);
    if (!hasRecovery) {
      add('error', 'destructive-without-recovery', `Destructive statement "${destructive[1]}" with no stated recovery path in a comment.`);
    }
  }

  // Same-migration add + drop of a concept.
  if (/add\s+column/.test(lower) && /drop\s+column/.test(lower)) {
    add('warning', 'expand-and-contract-together', 'This migration both adds and drops columns. Use separate expand / migrate / contract migrations so a rollback cannot lose data.', 'heuristic');
  }

  // Roles stored on a user-ish table.
  if (/(create|alter)\s+table\s+public\.(profiles?|users?)\b[^;]*\brole\b/.test(lower)) {
    add('error', 'role-on-user-table', 'A role column on a profiles/users table enables privilege escalation. Use a separate user_roles table with a security-definer has_role().', 'doctrine');
  }

  // Policy that reads the table it protects.
  for (const m of lower.matchAll(/create\s+policy\s+[^;]*?\son\s+public\.([a-z0-9_]+)([^;]*);/g)) {
    const [, table, body] = m;
    if (new RegExp(`from\\s+public\\.${table}\\b`).test(body)) {
      add('error', 'recursive-policy', `Policy on public.${table} selects from public.${table}. This recurses. Use a security-definer helper function.`);
    }
  }

  if (created.length === 0 && findings.length === 0) {
    add('info', 'no-tables-created', 'No public table creation found; table-level checks did not apply.', 'not_applicable');
  }

  return findings;
}

function main(argv) {
  const files = argv.slice(2);
  if (files.length === 0) {
    console.error('usage: node check-migration.mjs <file.sql> [...]');
    return 2;
  }
  let errors = 0;
  for (const file of files) {
    let sql;
    try {
      sql = readFileSync(file, 'utf8');
    } catch {
      console.error(`  inaccessible  ${file} (could not be read; this is not evidence the migration is absent)`);
      errors += 1;
      continue;
    }
    const findings = checkMigration(sql, file);
    for (const f of findings) {
      if (f.severity === 'error') errors += 1;
      console.log(`  ${f.severity.padEnd(7)} ${f.code.padEnd(30)} ${f.message}`);
    }
    if (findings.length === 0) console.log(`  ok      ${file}`);
  }
  console.log(errors === 0 ? '\nno errors' : `\n${errors} error(s)`);
  return errors === 0 ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv));
