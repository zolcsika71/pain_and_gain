import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {isCorpusScan} from './replay-review-m2f-helpers.js';

export function measure(root,selectedPaths){
 const selected=new Set(selectedPaths.map(p=>root+'/'+p)),native={prepare:DatabaseSync.prototype.prepare,exec:DatabaseSync.prototype.exec,close:DatabaseSync.prototype.close},saved={},fds=new Map(),dbs=new Set(),plans=[];
 const directories=new Set();for(const file of selected)for(let p=path.dirname(file);p.startsWith(root);p=path.dirname(p))directories.add(p);
 const writing=new WeakSet();
 const m={sql:0,pragmas:0,statements:0,rows:0,pages:0,reviewerRows:0,metadataOpens:0,connections:0,transactions:0,commits:0,readTransactions:0,readCommits:0,rollbacks:0,artifactOpens:0,verificationReads:0,verificationBytes:0,eofReads:0,unlinks:0,fsyncs:0,unrelatedAccess:0,artifactWrites:0,corpusScans:0,affectedRows:0,directRows:0,cascadeRows:0,diagnosticQueries:0};
 const evidence=p=>typeof p==='string'&&(/\/(extensions|summaries|diagnostics)\//.test(p)||/\.(response|jsonl)$/.test(p)||p.includes('/pain_and_gain_map_'));
 const check=p=>{if(evidence(p)&&!selected.has(p)&&!directories.has(p)){m.unrelatedAccess++;assert.fail('Unrelated evidence access '+p);}return selected.has(p);};
 for(const name of ['openSync','readFileSync','writeFileSync','appendFileSync','statSync','lstatSync','unlinkSync','renameSync','linkSync','createReadStream','createWriteStream']){
  saved[name]=fs[name];fs[name]=function(...args){const artifact=check(args[0]);if(['renameSync','linkSync'].includes(name))check(args[1]);if(artifact&&['writeFileSync','appendFileSync','renameSync','linkSync','createWriteStream'].includes(name)){m.artifactWrites++;assert.fail('Artifact content write');}if(artifact&&['readFileSync','createReadStream'].includes(name))assert.fail('Unbounded artifact read');const r=saved[name].apply(this,args);if(name==='openSync'){fds.set(r,artifact);if(artifact)m.artifactOpens++;else m.metadataOpens++;}if(artifact&&name==='unlinkSync')m.unlinks++;return r;};
 }
 saved.mkdirSync=fs.mkdirSync;fs.mkdirSync=()=>assert.fail('Retirement must not create directories');
 saved.readSync=fs.readSync;fs.readSync=(fd,b,o,n,p)=>{if(fds.get(fd)){assert.ok(n<=65536);m.verificationReads++;}const r=saved.readSync(fd,b,o,n,p);if(fds.get(fd)){m.verificationBytes+=r;if(!r)m.eofReads++;}return r;};
 saved.writeSync=fs.writeSync;fs.writeSync=(fd,...a)=>{assert.ok(!fds.get(fd),'Artifact writeSync');return saved.writeSync(fd,...a);};
 saved.fsyncSync=fs.fsyncSync;fs.fsyncSync=fd=>{m.fsyncs++;return saved.fsyncSync(fd);};
 saved.closeSync=fs.closeSync;fs.closeSync=fd=>{const r=saved.closeSync(fd);fds.delete(fd);return r;};
 const count=sql=>{if(/^PRAGMA /i.test(sql))m.pragmas++;else m.sql++;m.statements+=sql.split(';').filter(s=>s.trim()).length;assert.ok(m.sql+m.pragmas<=5000,'absolute SQL ceiling');};
 DatabaseSync.prototype.exec=function(sql){dbs.add(this);count(sql);if(sql==='BEGIN IMMEDIATE'){m.transactions++;writing.add(this);}if(sql==='BEGIN')m.readTransactions++;if(sql==='COMMIT'){if(writing.has(this))m.commits++;else m.readCommits++;writing.delete(this);}if(sql==='ROLLBACK'){m.rollbacks++;writing.delete(this);}return native.exec.call(this,sql);};
 DatabaseSync.prototype.prepare=function(sql){dbs.add(this);count(sql);const isPage=sql.includes('FROM reviews AS r');if(isPage)m.pages++;
  if(/^(SELECT|DELETE|UPDATE|INSERT) /i.test(sql)&&!sql.includes('store_meta')){
   m.diagnosticQueries++;const plan=native.prepare.call(this,'EXPLAIN QUERY PLAN '+sql).all(...Array((sql.match(/\?/g)??[]).length).fill(null));
   for(const p of plan){const corpus=isCorpusScan(sql,p.detail)&&p.detail!=='SCAN CONSTANT ROW';if(corpus)m.corpusScans++;assert.ok(!corpus,p.detail);}plans.push({sql,plan});
  }
  assert.ok(!/SELECT .*\bvalue\b.* FROM reviews/i.test(sql),'Review projection hydration');
  const s=native.prepare.call(this,sql),get=s.get,all=s.all,iterate=s.iterate,run=s.run,db=this,rows=n=>{m.rows+=n;if(isPage)m.reviewerRows+=n;assert.ok(m.rows<=45000,'absolute returned-row ceiling');};
  s.get=function(...a){const r=get.apply(this,a);rows(r?1:0);return r;};s.all=function(...a){const r=all.apply(this,a);rows(r.length);return r;};s.iterate=function*(...a){for(const r of iterate.apply(this,a)){rows(1);yield r;}};
  s.run=function(...a){m.diagnosticQueries+=2;const before=native.prepare.call(db,'SELECT total_changes() AS n').get().n,r=run.apply(this,a),delta=native.prepare.call(db,'SELECT total_changes() AS n').get().n-before;m.affectedRows+=Number(delta);m.directRows+=Number(r.changes);m.cascadeRows+=Number(delta)-Number(r.changes);return r;};return s;
 };
 DatabaseSync.prototype.close=function(){const r=native.close.call(this);dbs.delete(this);m.connections++;return r;};
 return{m,plans,restore(){Object.assign(fs,saved);Object.assign(DatabaseSync.prototype,native);assert.equal(fds.size,0,'Leaked owned file handle');assert.equal(dbs.size,0,'Leaked database');}};
}
