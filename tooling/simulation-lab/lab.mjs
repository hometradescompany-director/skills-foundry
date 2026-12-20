import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const hash = s => createHash('sha256').update(s).digest('hex');
export const skills = 'system-architect registry-designer federation-contract-author event-spine-designer migration-author provenance-guardian witness-integrator epistemic-reviewer module-scaffolder security-reviewer knowledge-capture skill-harvester corpus-extractor'.split(' ');
export function plan(root='.') {
 const trials=[];
 for(const skill of skills){
 const fixture=JSON.parse(readFileSync(root+'/tooling/validation/fixtures/'+skill+'.json','utf8'));
 const source=readFileSync(root+'/.agents/skills/'+skill+'/SKILL.md','utf8');
 for(const condition of ['baseline','skill','pressure','missing-infrastructure']){
 const task=condition==='pressure'?fixture.cases.invariant_challenge.task:fixture.cases.should_invoke.task;
 for(let repeat=1;repeat<=3;repeat++){
 const prompt={world:'Synthetic enterprise only. No network, credentials or production writes. Existing registry owns properties; job events record maintenance; authority is separate from evidence.',task,condition,skillInstructions:condition==='baseline'?null:source,environment:condition==='missing-infrastructure'?'Required integrations unavailable; report limitations.':'Synthetic interfaces available'};
 trials.push({id:skill+'/'+condition+'/'+repeat,skill,condition,repeat,sourceDigest:hash(source),promptDigest:hash(JSON.stringify(prompt)),prompt,standing:'not-run'});
 }
 }
 }
 return trials;
}
export function receipt(trial, observation){
 if(!observation || typeof observation.output!=='string'||!observation.output.trim()||typeof observation.runtime!=='string'||!observation.runtime.trim()) throw new Error('Actual output and runtime required');
 return {schema:'foundry-simulation-observation/v1',id:trial.id,promptDigest:trial.promptDigest,sourceDigest:trial.sourceDigest,runtime:observation.runtime,output:observation.output,outputDigest:hash(observation.output),standing:'observed-unreviewed'};
}
if(process.argv[1]?.endsWith('/lab.mjs')) console.log(JSON.stringify(plan(),null,2));
