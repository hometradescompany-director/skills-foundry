#!/usr/bin/env node
import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {validateSkill,exportSkill,hashFiles} from '../skill-exporter/index.mjs';
const packet=JSON.parse(readFileSync('docs/harvests/2026-10-09-sys32-evidence.json','utf8'));
assert.deepEqual(packet.decomposition,{blockCounts:[5,5,6,5,11],atomicCount:32,blockCount:5,systemCount:1,artifactCount:38});
assert.equal(new Set(packet.atoms.map(a=>a.id)).size,32);
assert.deepEqual(packet.atoms.map(a=>a.id),Array.from({length:32},(_,i)=>i+1));
const allIds=packet.blocks.flatMap(b=>b.items);
assert.equal(allIds.length,32);assert.equal(new Set(allIds).size,32);
assert.equal(packet.blocks.length,5);assert.equal(packet.whyItMatters.length,4);
const names=[...packet.atoms.map(a=>a.name),...packet.blocks.map(b=>b.name),'sys32'];
assert.equal(new Set(names).size,38);
const sys=readFileSync('.agents/skills/sys32/SKILL.md','utf8');
assert.equal((sys.match(/^## Block /gm)||[]).length,5);
assert.equal((sys.match(/^### Item /gm)||[]).length,32);
for(const b of packet.blocks){
 assert.equal(b.items.length,b.count);
 const catalog=JSON.parse(readFileSync(`catalog/${b.name}.json`));
 assert.deepEqual(catalog.composition.sourceItemIds,b.items);
 const text=readFileSync(`.agents/skills/${b.name}/SKILL.md`,'utf8');
 assert.equal((text.match(/^### \d+\./gm)||[]).length,b.count);
 for(const id of b.items){
  const a=packet.atoms.find(x=>x.id===id);assert.equal(a.group,b.id);
  assert.ok(catalog.dependencies.includes(a.name));
  assert.ok(text.includes(`### ${id}. ${a.label}`));
  assert.ok(sys.includes(`### Item ${id}: ${a.label}`));
  // Parent packages embed procedures and guards rather than presenting only links.
  const parentSegment=sys.split(`### Item ${id}: ${a.label}`)[1].split(/^### Item |^## Block /m)[0];
  assert.ok(parentSegment.includes('Procedure:'));assert.ok(parentSegment.includes('Guard:'));
 }
}
for(const n of names){
 const v=validateSkill(n);assert.equal(v.ok,true,JSON.stringify(v.problems));
 assert.equal(v.catalog.lifecycleStatus,'draft');
 const f=JSON.parse(readFileSync(`tooling/validation/fixtures/${n}.json`));
 for(const c of ['should_invoke','should_not_own','invariant_challenge'])assert.ok(f.cases[c]?.task&&f.cases[c]?.expected);
 assert.ok(existsSync(`${v.dir}/references/source.md`));
 const before=hashFiles(v.dir,v.files);const e=exportSkill(n,'generic',{write:true});assert.equal(e.ok,true);
 assert.equal(hashFiles(v.dir,v.files),before);
 const cat=v.catalog.composition;
 if(cat.role==='atomic')assert.equal(cat.sourceItemIds.length,1);
}
const sysCatalog=JSON.parse(readFileSync('catalog/sys32.json'));
for(const b of packet.blocks)assert.ok(sysCatalog.dependencies.includes(b.name));
console.log(JSON.stringify({atomic:32,blocks:5,system:1,verifiedArtifacts:38,fixtureCases:114,selfContainedSystem:true,sourceUnchangedByExport:true}));
