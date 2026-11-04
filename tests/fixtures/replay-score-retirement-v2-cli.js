// Isolated copied-CANDIDATE CLI; immutable BASE inputs and frozen expectations.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {validateRun,evidenceTemp,manifest,copyManifest,observe,captureSpawnSync,writeJSON} from './qualification-evidence.js';

export async function checkCopiedCandidateCLI(run){
 validateRun(run);const source=path.join(run,'candidate/source'),base=path.join(run,'candidate/base');
 const {recipe}=await import(pathToFileURL(path.join(base,'tests/fixtures/replay-combined-analysis-m2e-recipe.js'))),helpers=await import(pathToFileURL(path.join(base,'tools/replay-logs.js')));
 const frozen=JSON.parse(fs.readFileSync(path.join(source,'tests/fixtures/replay-score-retirement-m2h-oracle.json'))),results=[];
 for(const kind of [0,1]){
  const scenario=frozen.scenarios.find(s=>s.kind===kind&&!s.special&&s.steps[0].result?.kind==='retired');assert.ok(scenario);
  const root=evidenceTemp(path.join(run,'tmp','pain-gain-m2h-v2-cli-')),tools=path.join(root,'tools');fs.mkdirSync(tools,{mode:0o700});copyManifest(path.join(source,'tools'),tools,manifest(path.join(source,'tools')));
  fs.copyFileSync(path.join(source,'package.json'),path.join(root,'package.json'),fs.constants.COPYFILE_EXCL);
  const data=recipe(helpers),record=data.manifest.scoreRecords[kind];record.status=scenario.status;record.reviews=structuredClone(scenario.reviews);
  const logs=path.join(root,'replay_logs');fs.mkdirSync(logs,{mode:0o700});for(const [name,bytes]of Object.entries(data.files))fs.writeFileSync(path.join(logs,name),bytes,{flag:'wx'});
  writeJSON(path.join(logs,'manifest.json'),data.manifest);
  const beforeFiles=manifest(root);observe('cli-before',()=>({root,kind,manifest:data.manifest,files:beforeFiles}));
  for(const [index,step]of scenario.steps.entries()){
   const result=captureSpawnSync(process.execPath,['--no-experimental-sqlite',path.join(tools,'replay-logs.js'),'score-cleanup',record.replayId,record.fingerprint],{cwd:root,encoding:'utf8',timeout:15000,maxBuffer:1048576});
   observe('cli-result',{root,kind,index,status:result.status,signal:result.signal,error:result.error??null});assert.equal(result.status,0,result.stderr);assert.equal(result.error,undefined);assert.deepEqual(JSON.parse(result.stdout),step.result);
   const after=JSON.parse(fs.readFileSync(path.join(logs,'manifest.json'))),afterFiles=manifest(root);observe('cli-after',()=>({root,kind,index,manifest:after,files:afterFiles}));assert.equal(after.scoreRecords.some(r=>r.fingerprint===record.fingerprint),false);assert.deepEqual(after.retiredScoreSources.find(r=>r.fingerprint===record.fingerprint),step.tombstone);assert.equal(fs.existsSync(path.join(logs,record.outputPath)),false);
   const expected=structuredClone(data.manifest);expected.scoreRecords.splice(kind,1);expected.retiredScoreSources.push(step.tombstone);assert.deepEqual(after,expected);
   const unchanged=m=>m.entries.filter(e=>e.path!=='replay_logs/manifest.json'&&e.path!=='replay_logs/'+record.outputPath).map(e=>({path:e.path,type:e.type,hash:e.sha256,target:e.target}));assert.deepEqual(unchanged(afterFiles),unchanged(beforeFiles));results.push({kind,index,result:step.result});
  }
 }
 return{passed:true,subject:'copied-candidate',expected:'unchanged-frozen',results};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await checkCopiedCandidateCLI(process.argv[2])));
