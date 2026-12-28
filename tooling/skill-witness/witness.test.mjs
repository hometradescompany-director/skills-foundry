import { test } from "node:test";
import assert from "node:assert/strict";
import { witness } from "./witness.mjs";
const bytes = s => new TextEncoder().encode(s);
test("identical bytes",()=>assert.equal(witness(bytes("a"),bytes("a")).changed,false));
test("changed bytes and bounded standing",()=>{
  const r=witness(bytes("a"),bytes("bb"));
  assert.equal(r.changed,true); assert.equal(r.byteDelta,1); assert.equal(r.authority,"none"); assert.equal(r.releaseLineage,"not-verified");
});
