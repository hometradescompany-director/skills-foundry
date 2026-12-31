import { test } from "node:test";
import assert from "node:assert/strict";
import { composer } from "./composer.mjs";
const bytes = s => new TextEncoder().encode(s);
const entry = (id, requires=[]) => ({id,requires,bytes:bytes(id)});
test("deterministic dependency order", () => {
  const a=entry("a"), b=entry("b",["a"]);
  assert.deepEqual(composer([b,a]),composer([a,b]));
  assert.deepEqual(composer([b,a]).entries.map(e=>e.id),["a","b"]);
});
test("rejects missing, cyclic and duplicate dependencies", () => {
  assert.throws(()=>composer([entry("a",["b"])]));
  assert.throws(()=>composer([entry("a",["a"])]));
  assert.throws(()=>composer([entry("a"),entry("a")]));
});
