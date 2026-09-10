#!/usr/bin/env node
// Doctrine linter — deterministic, heuristic architecture checks.
// Node built-ins only. Usage: node tooling/doctrine-linter/index.mjs [rootDir]
//
// This tool cannot prove architectural truth. It detects specific known-bad
// shapes. Every finding carries an evidence standing:
//   observed  - read directly from a file; the finding states a fact about the text
//   heuristic - a pattern that is usually but not always a defect
//   inferred  - concluded from absence; weakest, most likely to be wrong
// Treat "no findings" as "these checks found nothing", never as "the architecture
// is sound".

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname, basename } from 'node:path';

const SEVERITY_ORDER = { error: 0, warning: 1, info: 2 };

export function walk(dir, { skip = [], out = [] } = {}) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (skip.includes(entry)) continue;
    const full = join(dir, entry);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) walk(full, { skip, out });
    else out.push(full);
  }
  return out;
}

const SKIP = ['node_modules', '.git', 'dist', '.output', '.nitro', '.vinxi', 'build', '.lovable', 'fixtures', 'releases'];

function read(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

export function lint(root = '.') {
  const findings = [];
  const add = (severity, standing, code, file, message) =>
    findings.push({ severity, standing, code, file: relative(root, file) || file, message });

  const files = walk(root, { skip: SKIP });
  const sql = files.filter((f) => extname(f) === '.sql');
  const code = files.filter((f) => ['.ts', '.tsx', '.js', '.mjs'].includes(extname(f)));
  const md = files.filter((f) => extname(f) === '.md');

  // ---------- SQL: grants, RLS, policies ----------
  for (const file of sql) {
    const text = (read(file) || '').replace(/--[^\n]*/g, ' ');
    const lower = text.toLowerCase();
    const created = [...lower.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/g)].map((m) => m[1]);
    const granted = new Set([...lower.matchAll(/grant\s+[^;]*?\son\s+(?:table\s+)?public\.([a-z0-9_]+)/g)].map((m) => m[1]));
    const rls = new Set([...lower.matchAll(/alter\s+table\s+(?:only\s+)?public\.([a-z0-9_]+)\s+enable\s+row\s+level\s+security/g)].map((m) => m[1]));
    const policy = new Set([...lower.matchAll(/create\s+policy\s+[^;]*?\son\s+public\.([a-z0-9_]+)/g)].map((m) => m[1]));
    for (const t of created) {
      if (!granted.has(t)) add('error', 'observed', 'missing-grant', file, `public.${t} is created with no GRANT. The Data API cannot reach it.`);
      if (!rls.has(t)) add('error', 'observed', 'public-table-without-rls', file, `public.${t} is created without row-level security.`);
    }
    for (const t of rls) {
      if (!policy.has(t)) add('error', 'observed', 'rls-without-policy', file, `public.${t} enables RLS but declares no policy here.`);
    }
    if (/(create|alter)\s+table\s+public\.(profiles?|users?)\b[^;]*\brole\b/.test(lower)) {
      add('error', 'observed', 'role-on-user-table', file, 'A role column on a user-editable table is a privilege escalation vector. Use a separate user_roles table.');
    }
  }

  // ---------- Duplicate authoritative storage ----------
  // Heuristic: the same non-generic column name declared on many tables.
  const columnOwners = new Map();
  for (const file of sql) {
    const text = (read(file) || '').toLowerCase();
    for (const m of text.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)\s*\(([\s\S]*?)\n\s*\)\s*;/g)) {
      const [, table, body] = m;
      for (const line of body.split('\n')) {
        const col = /^\s*([a-z][a-z0-9_]*)\s+[a-z]/.exec(line);
        if (!col) continue;
        const name = col[1];
        if (['id', 'created_at', 'updated_at', 'recorded_at', 'occurred_at', 'deleted_at', 'metadata', 'notes'].includes(name)) continue;
        if (name.endsWith('_id')) continue;
        if (!columnOwners.has(name)) columnOwners.set(name, new Set());
        columnOwners.get(name).add(table);
      }
    }
  }
  for (const [col, tables] of columnOwners) {
    if (tables.size >= 3) {
      add('warning', 'heuristic', 'duplicate-authoritative-storage', 'schema', `Column "${col}" is declared on ${tables.size} tables (${[...tables].join(', ')}). If these hold the same fact, only one may own it; the rest should hold a reference.`);
    }
  }

  // ---------- Suspicious duplicate domain concepts ----------
  const SYNONYMS = [
    ['priority', 'urgency', 'severity'],
    ['owner', 'assignee', 'responsible'],
    ['customer', 'client'],
    ['status', 'state', 'stage'],
    ['note', 'comment', 'remark'],
  ];
  const allCols = new Set(columnOwners.keys());
  for (const group of SYNONYMS) {
    const present = group.filter((g) => [...allCols].some((c) => c === g || c.endsWith(`_${g}`) || c.startsWith(`${g}_`)));
    if (present.length > 1) {
      add('warning', 'heuristic', 'duplicate-domain-concept', 'schema', `Synonymous concepts coexist in the schema: ${present.join(', ')}. Confirm they mean different things, or consolidate.`);
    }
  }

  // ---------- Module ownership ----------
  const moduleRoot = join(root, 'src', 'modules');
  if (existsSync(moduleRoot)) {
    for (const entry of readdirSync(moduleRoot)) {
      const dir = join(moduleRoot, entry);
      if (!statSync(dir).isDirectory()) continue;
      if (!existsSync(join(dir, 'OWNERSHIP.md'))) {
        add('warning', 'inferred', 'missing-ownership', dir, `Module "${entry}" has no OWNERSHIP.md declaring what it owns, knows, emits and relates to.`);
      }
      const contents = walk(dir, { skip: SKIP });
      const importedAnywhere = code.some((f) => !f.startsWith(dir) && (read(f) || '').includes(`modules/${entry}`));
      if (!importedAnywhere && contents.length > 0) {
        add('warning', 'inferred', 'orphaned-module', dir, `Nothing outside "${entry}" imports it. Either it is orphaned, or it is reached by a path this check cannot see.`);
      }
    }
  }

  // ---------- Events without producer or consumer ----------
  const eventNames = new Set();
  for (const f of code) {
    for (const m of (read(f) || '').matchAll(/['"`]([a-z][a-z0-9_]*\.[a-z][a-z0-9_]*)['"`]/g)) {
      if (/\.(ts|tsx|js|mjs|json|md|css)$/.test(m[1])) continue;
      eventNames.add(m[1]);
    }
  }
  for (const name of eventNames) {
    const uses = code.filter((f) => (read(f) || '').includes(name));
    if (uses.length === 1) {
      add('info', 'heuristic', 'event-single-reference', uses[0], `"${name}" appears in exactly one file. If it is an event, it has a producer or a consumer but not both.`);
    }
  }

  // ---------- Authored files inside the generated projection ----------
  const generated = join(root, '.workspace', 'skills');
  const authored = join(root, '.agents', 'skills');
  if (existsSync(generated) && existsSync(authored)) {
    for (const f of walk(generated, { skip: SKIP })) {
      const rel = relative(generated, f);
      if (!existsSync(join(authored, rel))) {
        add('error', 'observed', 'authored-in-generated-tree', f, `"${rel}" exists in the generated projection with no counterpart in .agents/skills. Authoring in .workspace/skills is discarded on reset.`);
      }
    }
  }

  // ---------- Broken skill references ----------
  if (existsSync(authored)) {
    for (const skill of readdirSync(authored)) {
      const dir = join(authored, skill);
      if (!statSync(dir).isDirectory()) continue;
      const skillMd = join(dir, 'SKILL.md');
      const text = read(skillMd);
      if (text === null) continue;
      for (const m of text.matchAll(/(?:references|scripts|assets)\/[A-Za-z0-9._/-]+/g)) {
        const target = join(dir, m[0]);
        if (!existsSync(target)) {
          add('error', 'observed', 'broken-skill-reference', skillMd, `SKILL.md references "${m[0]}", which does not exist.`);
        }
      }
    }
  }

  // ---------- Catalog links ----------
  const catalogDir = join(root, 'catalog');
  if (existsSync(catalogDir) && existsSync(authored)) {
    const catalogNames = new Set(
      readdirSync(catalogDir).filter((f) => f.endsWith('.json')).map((f) => basename(f, '.json')),
    );
    for (const skill of readdirSync(authored)) {
      if (!statSync(join(authored, skill)).isDirectory()) continue;
      if (!catalogNames.has(skill)) add('error', 'observed', 'missing-catalog-entry', join(catalogDir, `${skill}.json`), `Skill "${skill}" has no catalog sidecar.`);
    }
    const toolingDir = join(root, 'tooling');
    for (const name of catalogNames) {
      const hasSkill = existsSync(join(authored, name));
      const hasTooling = existsSync(join(toolingDir, name));
      const hasPlugin = existsSync(join(root, 'plugins', name));
      if (!hasSkill && !hasTooling && !hasPlugin) {
        add('error', 'observed', 'orphaned-catalog-entry', join(catalogDir, `${name}.json`), `Catalog entry "${name}" points at no artifact directory.`);
      }
      const entryText = read(join(catalogDir, `${name}.json`));
      if (entryText) {
        let parsed;
        try {
          parsed = JSON.parse(entryText);
        } catch (err) {
          add('error', 'observed', 'invalid-catalog-json', join(catalogDir, `${name}.json`), `Not valid JSON: ${err.message}`);
          continue;
        }
        for (const t of parsed?.compatibility?.targets ?? []) {
          if (!existsSync(join(root, 'targets', t, 'profile.json'))) {
            add('error', 'observed', 'unknown-target-profile', join(catalogDir, `${name}.json`), `Declares compatibility with target "${t}", which has no profile.`);
          }
        }
      }
    }
  }

  // ---------- Foundry / source duplication hazard ----------
  for (const f of md) {
    const text = read(f) || '';
    if (/this skill (?:defines|governs|is) (?:the )?(?:current )?(?:governing )?truth/i.test(text)) {
      add('error', 'observed', 'truth-elevation', f, 'A Foundry artifact claims to define governing truth. Foundry owns derived procedure; the source system owns truth.');
    }
  }

  findings.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.code.localeCompare(b.code));
  return findings;
}

function main(argv) {
  const root = argv[2] || '.';
  const findings = lint(root);
  const counts = { error: 0, warning: 0, info: 0 };
  for (const f of findings) {
    counts[f.severity] += 1;
    console.log(`${f.severity.padEnd(7)} ${f.standing.padEnd(9)} ${f.code.padEnd(32)} ${f.file}\n        ${f.message}`);
  }
  console.log(`\n${counts.error} error, ${counts.warning} warning, ${counts.info} info`);
  console.log('These checks are heuristic. No findings means these checks found nothing, not that the architecture is sound.');
  return counts.error === 0 ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv));
