#!/usr/bin/env node
// Skill exporter — validates, packages and hashes a skill for a target profile.
// Node built-ins only.
//
//   node tooling/skill-exporter/index.mjs <skill-name> --target <target> [--out releases]
//   node tooling/skill-exporter/index.mjs --all --target generic
//
// Never mutates canonical source. Reads .agents/skills/<name>, writes only under
// the output directory.

import { readdirSync, readFileSync, statSync, existsSync, mkdirSync, writeFileSync, cpSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const SKILLS_ROOT = join('.agents', 'skills');
const CATALOG_ROOT = 'catalog';
const TARGETS_ROOT = 'targets';
const ALLOWED_FRONTMATTER = ['name', 'description'];

export function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return { ok: false, error: 'no YAML frontmatter block' };
  const keys = {};
  const order = [];
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!kv) return { ok: false, error: `frontmatter line is not a simple key: value pair -> "${line}"` };
    keys[kv[1]] = kv[2].trim();
    order.push(kv[1]);
  }
  return { ok: true, keys, order, raw: m[1] };
}

function listFiles(dir, out = [], root = dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) listFiles(full, out, root);
    else out.push(relative(root, full));
  }
  return out;
}

export function validateSkill(name, root = '.') {
  const dir = join(root, SKILLS_ROOT, name);
  const problems = [];
  if (!existsSync(dir)) return { ok: false, problems: [`skill directory ${dir} does not exist`] };

  const skillMd = join(dir, 'SKILL.md');
  if (!existsSync(skillMd)) problems.push('SKILL.md is missing');

  const openai = join(dir, 'agents', 'openai.yaml');
  if (!existsSync(openai)) problems.push('agents/openai.yaml is missing');

  let text = '';
  if (existsSync(skillMd)) {
    text = readFileSync(skillMd, 'utf8');
    const fm = parseFrontmatter(text);
    if (!fm.ok) problems.push(`frontmatter: ${fm.error}`);
    else {
      for (const key of Object.keys(fm.keys)) {
        if (!ALLOWED_FRONTMATTER.includes(key)) problems.push(`frontmatter carries disallowed key "${key}" (Foundry metadata belongs in catalog/)`);
      }
      for (const key of ALLOWED_FRONTMATTER) {
        if (!fm.keys[key]) problems.push(`frontmatter is missing "${key}"`);
      }
      if (fm.keys.name && fm.keys.name !== name) problems.push(`frontmatter name "${fm.keys.name}" does not match directory "${name}"`);
      if (fm.keys.name && !/^[a-z][a-z0-9-]*[a-z0-9]$/.test(fm.keys.name)) problems.push(`name "${fm.keys.name}" is not lowercase-hyphen form`);
    }
    for (const m of text.matchAll(/(?:references|scripts|assets)\/[A-Za-z0-9._/-]+/g)) {
      if (!existsSync(join(dir, m[0]))) problems.push(`SKILL.md references "${m[0]}", which does not exist`);
    }
  }

  const catalogPath = join(root, CATALOG_ROOT, `${name}.json`);
  let catalog = null;
  if (!existsSync(catalogPath)) problems.push(`catalog sidecar catalog/${name}.json is missing`);
  else {
    try {
      catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
    } catch (err) {
      problems.push(`catalog sidecar is not valid JSON: ${err.message}`);
    }
  }

  for (const optional of ['references', 'scripts', 'assets']) {
    const p = join(dir, optional);
    if (existsSync(p) && readdirSync(p).length === 0) problems.push(`empty optional directory "${optional}/" — remove it or fill it`);
  }
  for (const f of existsSync(dir) ? listFiles(dir) : []) {
    if (/\b(example|placeholder|todo|untitled)\b/i.test(f)) problems.push(`placeholder file left behind: ${f}`);
  }

  return { ok: problems.length === 0, problems, dir, catalog, files: existsSync(dir) ? listFiles(dir) : [] };
}

export function hashFiles(dir, files) {
  const h = createHash('sha256');
  for (const f of [...files].sort()) {
    h.update(f);
    h.update('\0');
    h.update(readFileSync(join(dir, f)));
    h.update('\0');
  }
  return `sha256:${h.digest('hex')}`;
}

export function exportSkill(name, target, { root = '.', out = 'releases', write = true } = {}) {
  const v = validateSkill(name, root);
  if (!v.ok) return { ok: false, name, target, problems: v.problems };

  const profilePath = join(root, TARGETS_ROOT, target, 'profile.json');
  if (!existsSync(profilePath)) return { ok: false, name, target, problems: [`unknown target profile "${target}"`] };
  const profile = JSON.parse(readFileSync(profilePath, 'utf8'));

  const targets = v.catalog?.compatibility?.targets ?? [];
  if (!targets.includes(target)) {
    return {
      ok: false,
      name,
      target,
      problems: [`"${name}" declares compatibility with [${targets.join(', ') || 'none'}] and not with "${target}". Not every skill is portable; add a target profile or leave it unexported.`],
    };
  }

  const requirements = v.catalog?.compatibility?.runtimeRequirements ?? [];
  const unmet = requirements.filter((r) => {
    if (/witness/i.test(r)) return profile?.infrastructure?.witnessProtocol !== 'present';
    if (/row-level security/i.test(r)) return profile?.infrastructure?.rowLevelSecurity === 'absent';
    return false;
  });
  if (unmet.length) return { ok: false, name, target, problems: [`target "${target}" does not meet: ${unmet.join('; ')}`] };

  const contentHash = hashFiles(v.dir, v.files);
  const version = v.catalog?.version ?? '0.0.0';
  const outDir = join(root, out, name, version, target);
  const release = {
    name,
    version,
    target,
    artifactClass: v.catalog?.artifactClass ?? 'skill',
    contentHash,
    generatedAt: new Date().toISOString(),
    files: [...v.files].sort(),
    sourceProvenance: v.catalog?.source ?? { state: 'unknown' },
    lineage: v.catalog?.lineage ?? { state: 'unknown' },
    dependencies: v.catalog?.dependencies ?? [],
    targetProfile: { id: profile.id, activationRules: profile.activationRules ?? [] },
    notice: 'Generated release. Derived procedure, not governing truth for the source system. Do not edit; author in .agents/skills and export again.',
  };

  if (write) {
    mkdirSync(outDir, { recursive: true });
    cpSync(v.dir, join(outDir, 'skill'), { recursive: true });
    writeFileSync(join(outDir, 'release.json'), JSON.stringify(release, null, 2) + '\n');
  }
  return { ok: true, name, target, outDir, release };
}

function main(argv) {
  const args = argv.slice(2);
  const targetIdx = args.indexOf('--target');
  const target = targetIdx >= 0 ? args[targetIdx + 1] : 'generic';
  const outIdx = args.indexOf('--out');
  const out = outIdx >= 0 ? args[outIdx + 1] : 'releases';
  const dry = args.includes('--dry-run');
  const all = args.includes('--all');
  const names = all ? readdirSync(SKILLS_ROOT).filter((n) => statSync(join(SKILLS_ROOT, n)).isDirectory()) : args.filter((a) => !a.startsWith('--') && a !== target && a !== out);

  if (names.length === 0) {
    console.error('usage: node index.mjs <skill-name>|--all --target <target> [--out releases] [--dry-run]');
    return 2;
  }

  let failed = 0;
  let skipped = 0;
  for (const name of names) {
    const r = exportSkill(name, target, { out, write: !dry });
    if (r.ok) {
      console.log(`exported  ${name} -> ${r.outDir}\n          ${r.release.contentHash}`);
    } else if (r.problems.some((p) => p.includes('declares compatibility'))) {
      skipped += 1;
      console.log(`skipped   ${name}: ${r.problems[0]}`);
    } else {
      failed += 1;
      console.log(`REJECTED  ${name}:`);
      for (const p of r.problems) console.log(`          - ${p}`);
    }
  }
  console.log(`\n${names.length - failed - skipped} exported, ${skipped} skipped as incompatible, ${failed} rejected${dry ? ' (dry run — nothing written)' : ''}`);
  return failed === 0 ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv));
