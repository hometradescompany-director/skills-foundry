#!/usr/bin/env node
// Structural validation for every authored skill plus its Foundry metadata.
// Node built-ins only.  node tooling/validation/validate-structure.mjs

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { validateSkill } from '../skill-exporter/index.mjs';

const SKILLS_ROOT = join('.agents', 'skills');
const GENERATED_ROOT = join('.workspace', 'skills');
const FIXTURES = join('tooling', 'validation', 'fixtures');
const REQUIRED_FIXTURE_CASES = ['should_invoke', 'should_not_own', 'invariant_challenge'];

export function validateAll(root = '.') {
  const problems = [];
  const fail = (name, msg) => problems.push(`${name}: ${msg}`);
  const skillsDir = join(root, SKILLS_ROOT);
  const names = readdirSync(skillsDir).filter((n) => statSync(join(skillsDir, n)).isDirectory());

  for (const name of names) {
    const v = validateSkill(name, root);
    for (const p of v.problems) fail(name, p);

    const skillMd = join(skillsDir, name, 'SKILL.md');
    if (existsSync(skillMd)) {
      const text = readFileSync(skillMd, 'utf8');
      const lines = text.split('\n').length;
      if (lines > 500) fail(name, `SKILL.md is ${lines} lines; move detail into references/`);
      const body = text.replace(/^---[\s\S]*?---/, '');
      for (const heading of ['Stop conditions', 'Pressure test']) {
        if (!new RegExp(heading, 'i').test(body)) fail(name, `SKILL.md has no "${heading}" section`);
      }
      if (!/Worked example/i.test(body)) fail(name, 'SKILL.md has no worked example');
    }

    const openai = join(skillsDir, name, 'agents', 'openai.yaml');
    if (existsSync(openai)) {
      const y = readFileSync(openai, 'utf8');
      for (const key of ['display_name', 'summary', 'artifact_class']) {
        if (!new RegExp(`^${key}:`, 'm').test(y)) fail(name, `agents/openai.yaml is missing "${key}"`);
      }
    }

    const fixture = join(root, FIXTURES, `${name}.json`);
    if (!existsSync(fixture)) fail(name, `no behaviour fixture at ${FIXTURES}/${name}.json`);
    else {
      let f;
      try {
        f = JSON.parse(readFileSync(fixture, 'utf8'));
      } catch (err) {
        fail(name, `fixture is not valid JSON: ${err.message}`);
        f = null;
      }
      if (f) {
        if (f.skill !== name) fail(name, `fixture declares skill "${f.skill}"`);
        for (const c of REQUIRED_FIXTURE_CASES) {
          const entry = f.cases?.[c];
          if (!entry) fail(name, `fixture is missing case "${c}"`);
          else {
            if (!entry.task || entry.task.length < 15) fail(name, `fixture case "${c}" has no substantive task`);
            if (!entry.expected || entry.expected.length < 15) fail(name, `fixture case "${c}" has no substantive expectation`);
            if (c === 'should_not_own' && !entry.owner) fail(name, 'fixture case "should_not_own" must name the owning artifact');
          }
        }
      }
    }
  }

  // Authored and generated trees must not be confused.
  const gen = join(root, GENERATED_ROOT);
  if (existsSync(gen)) {
    for (const entry of readdirSync(gen)) {
      if (!names.includes(entry)) {
        problems.push(`.workspace/skills/${entry} has no authored counterpart in .agents/skills — the generated tree is a projection, never a source`);
      }
    }
  }

  return { ok: problems.length === 0, problems, count: names.length };
}

function main() {
  const { ok, problems, count } = validateAll('.');
  for (const p of problems) console.log(`  fail  ${p}`);
  console.log(ok ? `\n${count} skills validated, no structural problems` : `\n${problems.length} structural problem(s) across ${count} skills`);
  return ok ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main());
