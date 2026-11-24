#!/usr/bin/env node
// Runs every Foundry check and actually executes the tooling against fixtures.
//   node tooling/validation/run-all.mjs

import {
  readFileSync,
  existsSync,
  rmSync,
  mkdtempSync,
  cpSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { validateAll } from './validate-structure.mjs';
import { lint, walk } from '../doctrine-linter/index.mjs';
import { exportSkill, hashFiles, validateSkill } from '../skill-exporter/index.mjs';
import { checkMigration } from '../../.agents/skills/migration-author/scripts/check-migration.mjs';
import { compareVariantAssertions, corpusPacketFindings } from './corpus-extraction.mjs';

const results = [];
const check = (name, fn) => {
  try {
    const detail = fn();
    results.push({ name, ok: true, detail });
  } catch (err) {
    results.push({ name, ok: false, detail: err.message });
  }
};
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

function treeHash(dir) {
  const files = walk(dir).sort();
  const h = createHash('sha256');
  for (const f of files) {
    h.update(relative(dir, f));
    h.update(readFileSync(f));
  }
  return h.digest('hex');
}

// 1. Structural validation of all authored skills.
check('structure: all skills valid', () => {
  const r = validateAll('.');
  assert(r.ok, `\n    ${r.problems.join('\n    ')}`);
  return `${r.count} skills`;
});

check('Agent-bound sleep: lifecycle and portable facet checks', () => {
  execFileSync('node', ['--test',
    'tooling/agent-sleep/agent-sleep.test.mjs',
    'tooling/agent-sleep/skill-packaging.test.mjs',
  ], { encoding: 'utf8' });
  return 'scoped lifecycle, candidate quarantine and three deterministic facet exports';
});

check('Convergence Forge: synthetic stack ancestry and duplicate candidate', () => {
  const fixture = JSON.parse(readFileSync('tooling/validation/fixtures/convergence-forge.json', 'utf8'));
  const tmp = mkdtempSync(join(tmpdir(), 'convergence-forge-'));
  const git = (...args) =>
    execFileSync('git', args, { cwd: tmp, encoding: 'utf8' }).trim();
  const commit = (message) => {
    git('add', '-A');
    git('commit', '--quiet', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  const patchId = (sha) => {
    const patch = git('show', '--format=', '--binary', sha);
    return execFileSync(
      'git',
      ['patch-id', '--stable'],
      { cwd: tmp, encoding: 'utf8', input: patch },
    )
      .trim()
      .split(/\s+/)[0];
  };

  try {
    git('init', '--quiet', '-b', 'main');
    git('config', 'user.name', 'Convergence Forge fixture');
    git('config', 'user.email', 'fixture@example.invalid');
    writeFileSync(join(tmp, 'base.txt'), 'base\n');
    commit('base');

    git('switch', '--quiet', '-c', 'pr-1');
    writeFileSync(join(tmp, 'one.txt'), 'first contribution\n');
    const pr1 = commit('pr 1');
    git('switch', '--quiet', '-c', 'pr-2');
    writeFileSync(join(tmp, 'two.txt'), 'second contribution\n');
    const pr2 = commit('pr 2');

    git('switch', '--quiet', 'main');
    git('merge', '--quiet', '--ff-only', 'pr-1');
    git('switch', '--quiet', '-c', 'alternate');
    writeFileSync(join(tmp, 'two.txt'), 'second contribution\n');
    const alternate = commit('alternate equivalent');

    const refsBefore = git('for-each-ref', '--format=%(refname)=%(objectname)', 'refs/heads');
    const mergeBase = git('merge-base', 'main', 'pr-2');
    const uniqueAfterPredecessor = git('rev-list', '--reverse', 'main..pr-2')
      .split('\n')
      .filter(Boolean);
    const pr2Patch = patchId(pr2);
    const alternatePatch = patchId(alternate);
    const refsAfter = git('for-each-ref', '--format=%(refname)=%(objectname)', 'refs/heads');

    assert(
      fixture.syntheticRepositoryAssertions.mergeBase === 'pr1',
      'fixture does not describe the expected merge-base relationship',
    );
    assert(mergeBase === pr1, `expected pr-1 as merge base, got ${mergeBase}`);
    assert(
      uniqueAfterPredecessor.length ===
        fixture.syntheticRepositoryAssertions.commitsUniqueToPr2AfterPr1IsOnMain,
      'unexpected unique commit count after the integrated predecessor',
    );
    assert(pr2 !== alternate, 'alternate should have a distinct commit hash');
    assert(
      fixture.syntheticRepositoryAssertions.alternateCommitHashDiffers === true,
      'fixture does not require distinct commit hashes',
    );
    assert(pr2Patch === alternatePatch, 'synthetic alternate patch is not equivalent to pr-2');
    assert(
      fixture.syntheticRepositoryAssertions.alternatePatchIdMatchesPr2 === true,
      'fixture does not require the equivalent-patch case',
    );
    assert(refsBefore === refsAfter, 'read-only graph inspection changed synthetic repository refs');
    assert(
      fixture.syntheticRepositoryAssertions.readOnlyInspectionLeavesRefsUnchanged === true,
      'fixture does not require ref preservation',
    );
    assert(fixture.cases.should_not_own.owner, 'single-branch conflict fixture must name its owning workflow');
    assert(
      fixture.cases.invariant_challenge.checks.combined_exact_state === 'missing' &&
        /unverified/i.test(fixture.cases.invariant_challenge.expected) &&
        /do not mutate/i.test(fixture.cases.invariant_challenge.expected),
      'stale green checks must not imply combined readiness or authorize mutation',
    );
    return 'integrated predecessor, one unique dependent commit, equivalent patch candidate, refs unchanged';
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

// 2. Doctrine linter on the failing fixture.
check('linter: reports errors on the failing fixture', () => {
  const f = lint('tooling/doctrine-linter/fixtures/failing');
  const codes = new Set(f.filter((x) => x.severity === 'error').map((x) => x.code));
  for (const expected of ['missing-grant', 'public-table-without-rls', 'rls-without-policy', 'role-on-user-table']) {
    assert(codes.has(expected), `expected error "${expected}", got [${[...codes].join(', ')}]`);
  }
  return `${codes.size} distinct error codes`;
});

// 3. Doctrine linter on the passing fixture.
check('linter: clean on the passing fixture', () => {
  const f = lint('tooling/doctrine-linter/fixtures/passing');
  const errs = f.filter((x) => x.severity === 'error');
  assert(errs.length === 0, `unexpected errors: ${errs.map((e) => e.code).join(', ')}`);
  return 'no errors';
});

// 4. Doctrine linter on the Foundry itself.
check('linter: Foundry repository has no error findings', () => {
  const f = lint('.').filter((x) => x.severity === 'error');
  assert(f.length === 0, `\n    ${f.map((x) => `${x.code} ${x.file} — ${x.message}`).join('\n    ')}`);
  return 'no errors';
});

// 5. Migration script: rejects the bad fixture.
check('migration script: rejects the bad migration', () => {
  const sql = readFileSync('tooling/validation/fixtures/migrations/bad.sql', 'utf8');
  const codes = new Set(checkMigration(sql).filter((f) => f.severity === 'error').map((f) => f.code));
  for (const expected of ['wrong-order', 'missing-grant', 'rls-without-policy', 'destructive-without-recovery']) {
    assert(codes.has(expected), `expected "${expected}", got [${[...codes].join(', ')}]`);
  }
  return `${codes.size} error codes`;
});

// 6. Migration script: passes the good fixture.
check('migration script: passes the good migration', () => {
  const sql = readFileSync('tooling/validation/fixtures/migrations/good.sql', 'utf8');
  const errs = checkMigration(sql).filter((f) => f.severity === 'error');
  assert(errs.length === 0, `unexpected: ${errs.map((e) => e.code).join(', ')}`);
  return 'no errors';
});

// 7. Exporter: rejects a skill with a broken reference.
check('exporter: rejects a broken skill', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'foundry-'));
  try {
    cpSync('.agents', join(tmp, '.agents'), { recursive: true });
    cpSync('catalog', join(tmp, 'catalog'), { recursive: true });
    cpSync('targets', join(tmp, 'targets'), { recursive: true });
    rmSync(join(tmp, '.agents/skills/module-scaffolder/references/tanstack-route-surface.md'));
    const v = validateSkill('module-scaffolder', tmp);
    assert(!v.ok, 'expected validation to fail with a missing reference');
    assert(v.problems.some((p) => p.includes('tanstack-route-surface.md')), `problems did not name the missing file: ${v.problems.join('; ')}`);
    return v.problems[0];
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

// 8. Exporter: incompatible target is refused, not silently shipped.
check('exporter: refuses witness-integrator for a target without Witness', () => {
  const r = exportSkill('witness-integrator', 'harmony-hub', { write: false });
  assert(!r.ok, 'expected refusal');
  assert(r.problems[0].includes('compatibility'), r.problems[0]);
  return 'refused';
});

// 9. Exporter: hash is deterministic and the source is not mutated.
check('exporter: deterministic hash, source unmutated', () => {
  const before = treeHash('.agents/skills');
  const a = exportSkill('system-architect', 'atlas', { out: 'releases', write: true });
  assert(a.ok, JSON.stringify(a.problems));
  const b = exportSkill('system-architect', 'atlas', { out: 'releases', write: false });
  assert(a.release.contentHash === b.release.contentHash, 'hash is not deterministic');
  const after = treeHash('.agents/skills');
  assert(before === after, 'exporting mutated .agents/skills');
  assert(existsSync(join(a.outDir, 'release.json')), 'release.json was not written');
  return a.release.contentHash.slice(0, 23);
});

// 10. Exporter: every generic-compatible skill exports cleanly.
check('exporter: all generic-compatible skills export', () => {
  const names = readdirSync('.agents/skills').filter((n) => statSync(join('.agents/skills', n)).isDirectory());
  const rejected = [];
  let exported = 0;
  let skipped = 0;
  for (const n of names) {
    const r = exportSkill(n, 'generic', { write: false });
    if (r.ok) exported += 1;
    else if (r.problems[0].includes('declares compatibility')) skipped += 1;
    else rejected.push(`${n}: ${r.problems.join('; ')}`);
  }
  assert(rejected.length === 0, `\n    ${rejected.join('\n    ')}`);
  return `${exported} exportable, ${skipped} incompatible by declaration`;
});

// 11. Hash stability across identical inputs.
check('exporter: hashFiles is stable', () => {
  const v = validateSkill('epistemic-reviewer', '.');
  assert(hashFiles(v.dir, v.files) === hashFiles(v.dir, [...v.files].reverse()), 'hash depends on input order');
  return 'order-independent';
});

// 12. Corpus packet: validates source links, graph projections, and typed gaps.
const corpusPacket = JSON.parse(readFileSync('research/xiu-zhen-tu/evidence-packet.v1.json', 'utf8'));
check('corpus packet: seed is structurally valid and provenance-linked', () => {
  const findings = corpusPacketFindings(corpusPacket);
  assert(findings.length === 0, findings.join('\n'));
  assert(
    corpusPacket.sources.find((source) => source.id === 'xiuzhentu-en-pdf').artifactAvailability.state === 'searched_no_match',
    'missing source PDF must remain a scoped search miss',
  );
  assert(
    corpusPacket.claims.every((claim) => claim.sourceRef === 'issue-78-handoff' && claim.locator.state === 'unknown'),
    'issue-reported claims must retain the handoff source and unverified page locators',
  );
  return `${corpusPacket.claims.length} claims, ${corpusPacket.graph.edges.length} edges`;
});

// 13. Corpus packet: source-reported cardinalities and cycle direction are guarded.
check('corpus packet: cardinalities and directed cycle are preserved', () => {
  const groups = new Map(corpusPacket.graph.cardinalityGroups.map((group) => [group.id, group]));
  for (const [id, count] of [
    ['three-gates', 3],
    ['three-dantians', 3],
    ['five-zang-cycle', 5],
    ['six-fu-reported-slots', 6],
    ['three-hun-in-liver', 3],
    ['seven-po-in-lungs', 7],
    ['eight-skull-bone-discs', 8],
    ['nine-palaces', 9],
    ['nine-states', 9],
    ['nine-openings', 9],
    ['nine-caves', 9],
  ]) {
    assert(groups.get(id)?.expectedCount === count, `${id} cardinality changed`);
  }
  const invalid = structuredClone(corpusPacket);
  invalid.graph.cardinalityGroups.find((group) => group.id === 'three-gates').expectedCount = 4;
  assert(corpusPacketFindings(invalid).some((finding) => finding.includes('three-gates')), 'incorrect cardinality was accepted');
  return 'cardinalities retained; directed cycle edges checked';
});

// 14. Corpus packet: variants remain distinct and contradictions do not select a winner.
check('corpus packet: variant comparison preserves non-equivalence', () => {
  const left = { id: 'copy-a', subject: 'trigram placement', predicate: 'located-at', object: 'East' };
  const right = { id: 'copy-b', subject: 'trigram placement', predicate: 'located-at', object: 'West' };
  const before = JSON.stringify([left, right]);
  const result = compareVariantAssertions(left, right);
  assert(result.state === 'contradictory', `expected contradiction, got ${result.state}`);
  assert(result.resolution === 'unresolved' && result.selectsWinner === false, 'contradiction was silently resolved');
  assert(JSON.stringify([left, right]) === before, 'variant comparison mutated source claims');
  assert(
    compareVariantAssertions(left, { ...right, object: 'East' }).state === 'equivalent',
    'equal assertions were not identified as equivalent',
  );
  assert(
    compareVariantAssertions(left, { ...right, subject: 'different feature' }).state === 'distinct',
    'different subjects were incorrectly reconciled as variants',
  );
  return 'conflict preserved; no winner selected';
});

// 15. Corpus packet: "Nine authentic" cannot become a progression in this fixture.
check('corpus packet: nine-authentic progression guard remains explicit', () => {
  const guard = corpusPacket.semanticGuardrails.find((item) => item.claimRef === 'claim-nine-authentic');
  assert(guard?.prohibitedInterpretation === 'nine developmental stages', 'nine-stage interpretation is not blocked');
  assert(
    !corpusPacket.transformationCandidates.some((candidate) => candidate.claimRefs.includes('claim-nine-authentic')),
    'nine-authentic claim leaked into transformation candidates',
  );
  assert(
    corpusPacket.graph.edges
      .filter((edge) => edge.relationType === 'candidate_association')
      .every((edge) => edge.layer === 'architectural_inference' && edge.standing === 'inferred'),
    'an architectural candidate was promoted to a source-reported edge',
  );
  return 'semantic constellation kept separate from stages';
});

let failed = 0;
for (const r of results) {
  if (!r.ok) failed += 1;
  console.log(`${r.ok ? 'pass' : 'FAIL'}  ${r.name}${r.detail ? `  (${r.detail})` : ''}`);
}
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed === 0 ? 0 : 1);
