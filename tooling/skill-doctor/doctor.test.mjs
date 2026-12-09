import { test } from "node:test";
import assert from "node:assert/strict";
import { doctor } from "./doctor.mjs";
const bytes = s => new TextEncoder().encode(s);
test("reports missing fields and dependency", () => {
  assert.deepEqual(doctor(bytes("body"), {required:["a"],target:"x"}).issues, ["missing-frontmatter","missing-name","missing-description","missing-dependency:a","target-not-declared:x"]);
});
test("accepts declared metadata and dependency", () => {
  assert.deepEqual(doctor(bytes("---\nname: a\ndescription: b\n---"), {required:["a"],available:["a"],target:"x",supported:["x"]}).issues, []);
});

test("comment-only field values pass the limited field-presence check", () => {
  const skill = bytes("---\nname: # comment only\ndescription: # comment only\n---");
  const report = doctor(skill);

  assert.deepEqual(report.issues, []);
  assert.equal(report.standing, "limited-structural-check");
  assert.equal(report.semanticValidation, "not-performed");
  assert.equal(report.executionSafety, "not-assessed");
});
