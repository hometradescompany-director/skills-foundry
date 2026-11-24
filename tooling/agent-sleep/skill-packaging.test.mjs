import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportSkill, hashFiles, validateSkill } from '../skill-exporter/index.mjs';
import { validateAll } from '../validation/validate-structure.mjs';
import { FACETS } from '../../src/lib/agent-sleep/index.mjs';

for (const [facet, name] of Object.entries(FACETS)) {
  test(name + ' has a complete portable skill, provenance and boundary fixtures', () => {
    const result = validateSkill(name);
    assert.equal(result.ok, true, result.problems.join('\n'));
    const problems = validateAll().problems.filter((p) => p.startsWith(name + ':'));
    assert.deepEqual(problems, []);
    assert.equal(result.catalog.lifecycleStatus, 'draft');
    assert.equal(result.catalog.feature.id, 'agent-bound-sleep');
    assert.equal(result.catalog.feature.facet, facet);
    assert.ok(readFileSync(result.dir + '/references/source.md', 'utf8').includes('2026-11-17'));
    const cases = JSON.parse(readFileSync('tooling/validation/fixtures/' + name + '.json', 'utf8')).cases;
    assert.ok(cases.should_invoke.task && cases.should_not_own.owner && cases.invariant_challenge.expected);
  });
  test(name + ' exports deterministically without changing its canonical source', () => {
    const validation = validateSkill(name);
    assert.equal(validation.ok, true, validation.problems.join('\n'));
    const before = hashFiles(validation.dir, validation.files);
    for (const target of validation.catalog.compatibility.targets) {
      const first = exportSkill(name, target, { write: false });
      const second = exportSkill(name, target, { write: false });
      assert.equal(first.ok, true, JSON.stringify(first.problems));
      assert.equal(second.ok, true, JSON.stringify(second.problems));
      assert.equal(first.release.contentHash, second.release.contentHash);
      assert.equal(first.release.contentHash, before);
    }
    assert.equal(hashFiles(validation.dir, validation.files), before);
  });
}
