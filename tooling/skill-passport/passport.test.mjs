import { test } from "node:test";
import assert from "node:assert/strict";
import { passport } from "./passport.mjs";
const bytes = s => new TextEncoder().encode(s);
test("known digest and no trust claim", () => {
  const r = passport(bytes("abc"));
  assert.equal(r.sha256, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(r.executionSafety, "not-assessed");
});
test("observes header fields without parsing YAML", () => {
  const r = passport(bytes("---\nname: example\ndescription: Demo\n---\nbody"));
  assert.equal(r.observations.frontmatterDelimiters, true);
  assert.ok(r.observations.fields.every(f => f.present));
});
test("rejects invalid UTF8 and oversized input", () => {
  assert.throws(() => passport(Uint8Array.of(255)));
  assert.throws(() => passport(new Uint8Array(1048577)));
});
test("changed bytes change fingerprint", () => {
  assert.notEqual(passport(bytes("a")).sha256, passport(bytes("b")).sha256);
});
