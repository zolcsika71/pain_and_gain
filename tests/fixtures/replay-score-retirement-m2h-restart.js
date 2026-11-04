import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';import {mock} from 'node:test';
import * as core from '../../tools/replay-store.js';import * as catalog from '../../tools/replay-catalog.js';
const [mode,atText,raw]=process.argv.slice(2),at=Number(atText),q=JSON.parse(raw);let commits=0;
const die=()=>process.kill(process.pid,'SIGKILL');
const wrap=opener=>options=>opener({...options,fault:boundary=>{if(mode===boundary)die();}});
mock.module(new URL('../../tools/replay-store.js',import.meta.url).href,{namedExports:{...core,openStore:wrap(core.openStore)}});mock.module(new URL('../../tools/replay-catalog.js',import.meta.url).href,{namedExports:{...catalog,openCatalog:wrap(catalog.openCatalog)}});
if(['before','after'].includes(mode)){const native=DatabaseSync.prototype.exec;DatabaseSync.prototype.exec=function(sql){if(sql==='BEGIN IMMEDIATE')commits++;if(mode==='before'&&sql==='COMMIT'&&commits===at)die();const r=native.call(this,sql);if(mode==='after'&&sql==='COMMIT'&&commits===at)die();return r;};}
if(mode==='hot'){
 const h=await(q.schemaVersion===1?core.openStore:catalog.openCatalog)({root:q.root,mode:'write'});await(h.evidence??h).withWriter(()=>{const d=JSON.parse(fs.readFileSync(q.root+'/manifest.json')),db=new DatabaseSync(q.root+'/'+d.database);db.exec('PRAGMA synchronous=FULL;PRAGMA cache_size=8;BEGIN IMMEDIATE');const s=db.prepare('INSERT INTO properties VALUES (?,?,?,?,?,NULL)');for(let i=0;i<1000;i++)s.run('root','root','/interrupted'+i,i,JSON.stringify('x'.repeat(60000)));die();});
}else{const {retireFixtureScore}=await import('../../tools/replay-score-retirement-fixture.js');await retireFixtureScore(q);throw Error('Crash boundary not reached');}
