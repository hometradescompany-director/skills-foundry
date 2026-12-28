import {test} from 'node:test';
import assert from 'node:assert/strict';
import {plan,receipt} from './lab.mjs';
test('156 unique trials, baseline excludes skill',()=>{const p=plan();assert.equal(p.length,156);assert.equal(new Set(p.map(t=>t.id)).size,156);assert.ok(p.filter(t=>t.condition==='baseline').every(t=>t.prompt.skillInstructions===null));assert.ok(p.every(t=>t.standing==='not-run'));assert.deepEqual(p,plan());});
test('receipt requires observation and never declares success',()=>{const t=plan()[0];assert.throws(()=>receipt(t,{}));assert.equal(receipt(t,{runtime:'synthetic-test',output:'example'}).standing,'observed-unreviewed');});
