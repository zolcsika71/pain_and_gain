// Injected fixed-command executor: no client, authentication or network.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {collectEvaluationJob,metadataOutcome,prepareEvaluationJob} from '../../tools/arena-evaluation-adapter.js';
import {diagnosticLogSpecs,diagnosticReviewWindows} from '../../tools/arena-evaluation-adapter.js';

function fixture(t){
    const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'pag-adapter-test-')));t.after(()=>fs.rmSync(root,{recursive:true}));
    const put=(f,x)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof x==='string'?x:JSON.stringify(x));};
    const h=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
    const names=['make-requests.py','opponent.mjs','check-selected-map.mjs','review-slot.py','fetch-selected.mjs','check-tail-map.mjs'];
    const helpers=path.join(root,'helpers');for(const n of [...names,'audit-detour.py','audit-paired-retreat.py'])put(path.join(helpers,n),'# synthetic helper');
    const template=path.join(root,'template.json');put(template,{retrievalToolPins:{}});
    put(path.join(root,'tools/arena-evaluation-audit.py'),'# synthetic auditor');
    const build='a'.repeat(64),matchId='1'.repeat(24),stamp='2026-10-30T03:00:00.000Z';
    const p={id:'synthetic',repository:root,node:'injected-node',python:'injected-python',sandbox:'injected-sandbox',authority:'synthetic',qualification:'synthetic',
        limits:{operationMs:1000},gates:{cpuStopMs:80},account:{id:'me'},originalSource:root,originalPins:{},originalModes:{},
        workflowPins:{'tools/arena-evaluation-audit.py':h(path.join(root,'tools/arena-evaluation-audit.py'))},
        variants:{baseline:{workspace:root,build,inactiveBuild:build,inactivePins:{},pins:{}}},
        adapter:{template,templateHash:h(template),executionRoot:helpers,executionHelpers:Object.fromEntries(names.map(n=>[n,h(path.join(helpers,n))])),
            auditRoot:helpers,auditPins:Object.fromEntries(['audit-detour.py','audit-paired-retreat.py'].map(n=>[n,h(path.join(helpers,n))])),reviewHelpers:{}}};
    const j={id:'game01',variant:'baseline',matchId,intentAt:stamp,terminalAt:stamp,opponent:{username:'test',version:1},terminalUI:{result:'Victory',ticks:100}};
    const out=path.join(root,'jobs/game01/execution/slot01'),calls=[];
    function execute(exe,args){
        const script=args.find(x=>/\.(?:py|mjs|js)$/.test(x));const name=path.basename(script);calls.push(name);
        if(name==='fetch-selected.mjs'){
            put(path.join(out,'source/log.json'),'synthetic exact response');
            put(path.join(out,'source/metadata.json'),{game:{game:{usersCode:['own-code','enemy-code'],firstPlayerIndex:0,result:{winner:1}}}});
            put(path.join(out,'transport.json'),{matchId,result:'metadata-and-selected-opening-logs-retained',shutdown:'ticket-release-acknowledged-and-child-exit-confirmed',retries:0,
                requests:[{status:200,suffix:'',file:'metadata.json',sha256:h(path.join(out,'source/metadata.json')),bytes:100},{status:200,file:'log.json',sha256:h(path.join(out,'source/log.json')),bytes:24}],opponentBinding:{userId:'opponent',codeId:'code',version:1},
                terminalMetadata:{createdAt:stamp,identity:{players:[{userId:'me',codeId:'own-code'},{userId:'opponent',codeId:'enemy-code'}],ownSlot:'player1'},result:{winner:1}}});
        }else if(name==='make-requests.py')for(const kind of ['review','review-tail']){
            put(path.join(out,kind+'-request.json'),{});fs.mkdirSync(path.join(out,kind),{recursive:true});
        }else if(name==='replay-analysis.js'){
            const dir=args.at(-1);put(path.join(dir,'report.json'),{status:'extracted'});
            put(path.join(dir,'observations.json'),{ticks:[{snapshots:[{raw:JSON.stringify({buildId:build,flagRaid:{meleeTravel:{passage:{status:'planned'}}}})}]}]});
        }else if(name.startsWith('check-'))put(path.join(out,name==='check-tail-map.mjs'?'map-check-tail.json':'map-check.json'),{});
        else if(name==='review-slot.py'){
            const kind=args.at(-1),file={opening:'metrics',tail:'tail-metrics',healing:'healing-metrics'}[kind];
            put(path.join(out,file+'.json'),{matchId,build:'matching',issues:[],observableAcceptance:true,ordinaryCpuMaxMs:10,diagnosticTicks:50,
                rows:[{friendsAlive:14,ourIncomeRate:12,enemyIncomeRate:13}],mapChecksum:'map'});
        }else throw Error('unexpected injected command');
        return '{}';
    }
    return {root,p,j,out,execute,calls,put};
}
// Injected collector stages test orchestration only, not HTTP, native parsing or
// live qualification. Genuine configured-frame auditor tests are separate.
function diagnosticFixture(t,duration=500){
    const f=fixture(t);f.p.mode='diagnostic';f.p.adapter.diagnosticMiddle=true;f.j.terminalUI.ticks=duration;
    const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    f.middle={matchId:f.j.matchId,build:f.p.variants.baseline.build,auditCompleted:true,
        selectedTicks:[151,Math.min(400,duration-1)],contextTick:150,diagnosticTicks:Math.min(400,duration-1)-150,
        issues:[],observableAcceptance:true,ordinaryCpuMaxMs:12};
    f.diagnosticExecute=(exe,args,opts)=>{
        if(args.some(x=>x.endsWith('review-slot.py'))&&args.at(-1)==='middle'){
            f.calls.push('review-slot.py');f.put(path.join(f.out,'middle-metrics.json'),f.middle);return '{}';
        }
        const result=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('fetch-selected.mjs'))){
            const file=path.join(f.out,'transport.json'),tr=JSON.parse(fs.readFileSync(file));
            tr.terminalMetadata.identity.duration=duration;tr.reviewWindows=diagnosticReviewWindows(duration);
            const metadata=tr.requests[0];metadata.end=null;metadata.bytes=fs.statSync(path.join(f.out,'source',metadata.file)).size;
            tr.requests=[metadata,...diagnosticLogSpecs(duration).map(spec=>{
                const name=`native-${spec.end}.json`,source=path.join(f.out,'source',name);f.put(source,'{}');
                return {...spec,file:name,sha256:hash(source),bytes:2,status:200};
            })];f.put(file,tr);
        }
        if(duration>151&&args.some(x=>x.endsWith('make-requests.py'))){
            f.put(path.join(f.out,'review-middle-request.json'),{});fs.mkdirSync(path.join(f.out,'review-middle'),{recursive:true});
        }
        if(args.some(x=>x.endsWith('check-tail-map.mjs'))&&args.at(-1)==='middle')f.put(path.join(f.out,'map-check-middle.json'),{});
        return result;
    };
    return f;
}
test('diagnostic collector binds middle stages and resumes without duplicate fetch or comparison credit',async t=>{
    const f=diagnosticFixture(t),r=await collectEvaluationJob(f.root,f.p,f.j,{execute:f.diagnosticExecute});
    assert(r.valid);assert.equal(r.mode,'diagnostic');assert.equal(r.middle.status,'audited');
    assert.deepEqual(r.middle.selectedTicks,[151,400]);assert.equal(r.middle.diagnosticTicks,250);
    assert.equal(r.cpuMaxMs,10);assert.equal(r.middle.ordinaryCpuMaxMs,12);
    assert.equal(r.diagnosticTicks,100);assert(Object.hasOwn(r.bindings,'middle-metrics.json'));
    const count=f.calls.length;assert.deepEqual(await collectEvaluationJob(f.root,f.p,f.j,{execute:f.diagnosticExecute}),r);
    assert.equal(f.calls.length,count);assert.equal(f.calls.filter(x=>x==='fetch-selected.mjs').length,1);
    const manifest=JSON.parse(fs.readFileSync(path.join(f.root,'jobs/game01/manifest.json')));
    assert.equal(manifest.evaluationMode,'diagnostic');assert.equal(manifest.diagnosticMiddle,true);
});

for(const kind of ['opening','middle'])for(const partial of [false,true])
test(`interrupted diagnostic ${kind} audit preserves failure and never retries, partial=${partial}`,async t=>{
    const f=diagnosticFixture(t),stage='audit-'+kind,dir=path.join(f.root,'jobs',f.j.id);
    const execute=(exe,args,opts)=>{
        if(args.some(x=>x.endsWith('review-slot.py'))&&args.at(-1)===kind){
            // A subprocess may publish plausible metrics before it fails.
            // Those bytes alone must never complete the recorded stage.
            if(partial)f.diagnosticExecute(exe,args,opts);
            else f.calls.push('review-slot.py');
            const error=Error('generated interrupted audit');
            error.stdout='Error: Script execution timed out.\n';throw error;
        }
        return f.diagnosticExecute(exe,args,opts);
    };
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute}),new RegExp('evaluation-stage-failed: '+stage));
    const stages=JSON.parse(fs.readFileSync(path.join(dir,'stages.json')));
    assert(stages[stage].intent);assert.equal(stages[stage].completed,undefined);
    assert.equal(stages[stage].outputs,undefined);
    if(kind==='opening')for(const next of ['audit-tail','audit-healing','audit-middle'])assert.equal(stages[next],undefined);
    const metrics=path.join(f.out,kind==='opening'?'metrics.json':'middle-metrics.json');
    assert.equal(fs.existsSync(metrics),partial);
    assert.equal(fs.existsSync(path.join(dir,'result.json')),false);
    assert.match(fs.readFileSync(path.join(dir,stage+'.log'),'utf8'),/Script execution timed out\.[\s\S]*operation failed/);
    const snapshot=()=>{
        const files={};
        function visit(base){for(const e of fs.readdirSync(base,{withFileTypes:true})){
            const file=path.join(base,e.name);
            if(e.isDirectory())visit(file);
            else files[path.relative(dir,file)]=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
        }}
        visit(dir);return files;
    };
    const before=snapshot();let retries=0;
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute:()=>{retries++;throw Error('forbidden retry');}}),
        new RegExp('interrupted-stage-needs-inspection: '+stage));
    assert.equal(retries,0);assert.deepEqual(snapshot(),before);
});
test('short diagnostic match records middle not applicable without launching a fabricated stage',async t=>{
    const f=diagnosticFixture(t,151),r=await collectEvaluationJob(f.root,f.p,f.j,{execute:f.diagnosticExecute});
    assert(r.valid);assert.equal(r.middle.status,'not-applicable');assert(!Object.hasOwn(r.bindings,'middle-metrics.json'));
    assert(!fs.existsSync(path.join(f.out,'middle-metrics.json')));
});
test('declared healer hold gate rejects missing audit counts even when old travel is exercised',async t=>{
    const f=fixture(t);f.p.gates.exerciseField='quietHealerEscapeHoldTicks';
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute:f.execute}),/quiet-healer-hold-exercise-audit-missing/);
});
test('healer hold adapter binds independently audited opening and tail exercise',async t=>{
    const f=fixture(t);f.p.gates.exerciseField='quietHealerEscapeHoldTicks';
    const execute=(exe,args,opts)=>{
        const result=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('review-slot.py'))&&['opening','tail'].includes(args.at(-1))){
            const first=args.at(-1)==='opening',file=path.join(f.out,first?'metrics.json':'tail-metrics.json');
            const m=JSON.parse(fs.readFileSync(file));m.rows[0].tick=first?1:51;
            m.quietHealerEscapeHoldTickIds=[m.rows[0].tick];m.quietHealerEscapeHoldTicks=1;f.put(file,m);
        }
        return result;
    };
    const r=await collectEvaluationJob(f.root,f.p,f.j,{execute});assert(r.valid);
    assert.equal(r.quietHealerEscapeHoldTicks,2);assert.equal(r.quietHealerEscapeHoldOpeningTicks,1);
    assert.equal(r.quietHealerEscapeHoldTailTicks,1);assert.deepEqual(r.quietHealerEscapeHoldTickIds,[1,51]);
});
test('declared unsupported rejoin gate rejects missing audit counts even when old travel is exercised',async t=>{
    const f=fixture(t);f.p.gates.exerciseField='unsupportedEscapeRejoinTicks';
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute:f.execute}),/unsupported-rejoin-exercise-audit-missing/);
});
test('unsupported rejoin adapter binds independently audited opening and tail exercise',async t=>{
    const f=fixture(t);f.p.gates.exerciseField='unsupportedEscapeRejoinTicks';
    const execute=(exe,args,opts)=>{
        const result=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('review-slot.py'))&&['opening','tail'].includes(args.at(-1))){
            const first=args.at(-1)==='opening',file=path.join(f.out,first?'metrics.json':'tail-metrics.json');
            const m=JSON.parse(fs.readFileSync(file));m.rows[0].tick=first?1:51;
            m.unsupportedEscapeRejoinTickIds=[m.rows[0].tick];m.unsupportedEscapeRejoinTicks=1;f.put(file,m);
        }
        return result;
    };
    const r=await collectEvaluationJob(f.root,f.p,f.j,{execute});assert(r.valid);
    assert.equal(r.unsupportedEscapeRejoinTicks,2);assert.equal(r.unsupportedEscapeRejoinOpeningTicks,1);
    assert.equal(r.unsupportedEscapeRejoinTailTicks,1);assert.deepEqual(r.unsupportedEscapeRejoinTickIds,[1,51]);
});
test('declared unarmed contest approach gate rejects missing audit counts even when old travel is exercised',async t=>{
    const f=fixture(t);f.p.gates.exerciseField='unarmedContestApproachTicks';
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute:f.execute}),/unarmed-contest-approach-exercise-audit-missing/);
});
test('unarmed contest approach adapter binds independently audited opening and tail exercise',async t=>{
    const f=fixture(t);f.p.gates.exerciseField='unarmedContestApproachTicks';
    const execute=(exe,args,opts)=>{
        const result=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('review-slot.py'))&&['opening','tail'].includes(args.at(-1))){
            const first=args.at(-1)==='opening',file=path.join(f.out,first?'metrics.json':'tail-metrics.json');
            const m=JSON.parse(fs.readFileSync(file));m.rows[0].tick=first?1:51;
            m.unarmedContestApproachTickIds=[m.rows[0].tick];m.unarmedContestApproachTicks=1;f.put(file,m);
        }
        return result;
    };
    const r=await collectEvaluationJob(f.root,f.p,f.j,{execute});assert(r.valid);
    assert.equal(r.unarmedContestApproachTicks,2);assert.equal(r.unarmedContestApproachOpeningTicks,1);
    assert.equal(r.unarmedContestApproachTailTicks,1);assert.deepEqual(r.unarmedContestApproachTickIds,[1,51]);
});
for(const field of ['issues','observableAcceptance','cpu'])test('diagnostic middle negative '+field+' invalidates whole capture',async t=>{
    const f=diagnosticFixture(t);
    if(field==='issues')f.middle.issues=[[200,'full-audit-failure']];
    if(field==='observableAcceptance')f.middle.observableAcceptance=false;
    if(field==='cpu')f.middle.ordinaryCpuMaxMs=80;
    const r=await collectEvaluationJob(f.root,f.p,f.j,{execute:f.diagnosticExecute});assert.equal(r.valid,false);
});
for(const field of ['build','selectedTicks','contextTick','diagnosticTicks'])test('unbound middle '+field+' stops collection',async t=>{
    const f=diagnosticFixture(t);f.middle[field]=field==='build'?'b'.repeat(64):field==='selectedTicks'?[150,400]:0;
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute:f.diagnosticExecute}),/middle-audit-binding/);
});
test('versioned runner binds its exact legacy source in the generated manifest',t=>{
    const f=fixture(t),legacy=path.join(f.root,'legacy-review-slot.py');f.put(legacy,'# retained legacy source');
    const pin=createHash('sha256').update(fs.readFileSync(legacy)).digest('hex');
    f.p.adapter.legacyReviewSlot=legacy;f.p.adapter.reviewHelpers[legacy]=pin;
    const dir=prepareEvaluationJob(f.root,f.p,f.j),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
    assert.equal(manifest.legacyReviewSlot,legacy);assert.equal(manifest.reviewHelpers[legacy],pin);
});
test('versioned runner rejects missing, relative or changed legacy source binding',t=>{
    for(const mode of ['missing','relative','changed']){
        const f=fixture(t),legacy=path.join(f.root,'legacy-review-slot.py');f.put(legacy,'# retained source');
        f.p.adapter.legacyReviewSlot=mode==='relative'?'legacy-review-slot.py':legacy;
        if(mode!=='missing')f.p.adapter.reviewHelpers[legacy]='0'.repeat(64);
        assert.throws(()=>prepareEvaluationJob(f.root,f.p,f.j));
    }
});
test('fixed adapter collects, binds build/outcome and reuses completed stages without another fetch',async t=>{
    const f=fixture(t),a=await collectEvaluationJob(f.root,f.p,f.j,{execute:f.execute});assert(a.valid);assert.equal(a.metadataResult,'Victory');
    const count=f.calls.length,b=await collectEvaluationJob(f.root,f.p,f.j,{execute:f.execute});assert.deepEqual(b,a);assert.equal(f.calls.length,count);
    assert.equal(f.calls.filter(x=>x==='fetch-selected.mjs').length,1);
});
test('interruption after complete retained transport reconciles without duplicate HTTP',async t=>{
    const f=fixture(t);let interrupted=false;
    const execute=(exe,args,opts)=>{const r=f.execute(exe,args,opts);if(args.some(x=>x.endsWith('fetch-selected.mjs'))&&!interrupted){interrupted=true;throw Error('injected after durable transport');}return r;};
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute}),/evaluation-stage-failed/);
    assert((await collectEvaluationJob(f.root,f.p,f.j,{execute})).valid);
    assert.equal(f.calls.filter(x=>x==='fetch-selected.mjs').length,1);
});
test('incomplete interrupted fetch stops without retry',async t=>{
    const f=fixture(t);let calls=0;
    const execute=()=>{calls++;f.put(path.join(f.out,'transport.json'),{result:'incomplete',shutdown:'unknown'});throw Error('injected');};
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute}));
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute}),/interrupted-fetch-needs-decision/);assert.equal(calls,1);
});
test('changed retained artifacts stop resume and never refetch',async t=>{
    const f=fixture(t);await collectEvaluationJob(f.root,f.p,f.j,{execute:f.execute});const count=f.calls.length;
    f.put(path.join(f.out,'source/log.json'),'changed');await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute:f.execute}),/adapter-pin-changed/);
    assert.equal(f.calls.length,count);
});
test('old match creation time is rejected before extraction',async t=>{
    const f=fixture(t),execute=(exe,args,opts)=>{const r=f.execute(exe,args,opts);if(args.some(x=>x.endsWith('fetch-selected.mjs'))){const file=path.join(f.out,'transport.json'),v=JSON.parse(fs.readFileSync(file));v.terminalMetadata.createdAt='2020-01-01T00:00:00Z';f.put(file,v);}return r;};
    await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute}),/not-a-new-session-match/);assert.equal(f.calls.length,1);
});
for(const firstPlayerIndex of [0,1])for(const winner of [0,0.5,1])test(`winner mapping uses code ownership, side=${firstPlayerIndex} winner=${winner}`,()=>{
    const game={usersCode:['own','enemy'],firstPlayerIndex,result:{winner}};
    assert.equal(metadataOutcome(game,'own'),winner===0?'Defeat':winner===1?'Victory':'Draw');
    assert.equal(metadataOutcome(game,'enemy'),winner===1?'Defeat':winner===0?'Victory':'Draw');
});
test('unsupported winner, missing owner and duplicate code references remain unknown',()=>{
    for(const winner of [null,undefined,true,0.7])assert.throws(()=>metadataOutcome({usersCode:['own','enemy'],result:{winner}},'own'));
    assert.throws(()=>metadataOutcome({usersCode:['own','own'],result:{winner:1}},'own'));
    assert.throws(()=>metadataOutcome({usersCode:['own','enemy'],result:{winner:1}},'missing'));
});

test('group exercise count comes from supported certificates in selected opening observations',async t=>{
    const f=fixture(t),execute=(exe,args,opts)=>{
        const r=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('replay-analysis.js'))&&args.at(-1)===path.join(f.out,'review')){
            f.put(path.join(f.out,'review/observations.json'),{ticks:[undefined,'supported','no-group','supported'].map(reason=>({snapshots:[{
                raw:JSON.stringify({buildId:f.p.variants.baseline.build,flagRaid:reason?{bufferedGroup:{reason}}:{}})
            }]}))});
        }
        return r;
    };
    const result=await collectEvaluationJob(f.root,f.p,f.j,{execute});
    assert(result.valid);assert.equal(result.bufferedGroupTicks,2);assert.equal(result.passagePlannedTicks,0);
});

test('owned-target marker requires its publicly observable travel preconditions',async()=>{
    const {ownedTargetTravelExercise}=await import('../../tools/arena-evaluation-adapter.js');
    const frame=()=>({tick:3,flagRaid:{contest:{phase:'travel',budget:'travel',flag:0,members:[0],ownedTargetTravel:true}},
        flags:[{x:60,y:50,owner:'me'}],creeps:[{x:30,y:50,my:true,hits:1200,activeBodyParts:{heal:6}},
            {x:60,y:51,my:false,hits:1200,activeBodyParts:{ranged_attack:6}}]});
    assert.deepEqual(ownedTargetTravelExercise([frame()]),{ticks:1,issues:[]});
    const absent=frame();delete absent.flagRaid.contest.ownedTargetTravel;
    assert.deepEqual(ownedTargetTravelExercise([absent]),{ticks:0,issues:[]},'unmarked stage/travel does not qualify');
    for(const mutate of [z=>z.flagRaid.contest.ownedTargetTravel=false,z=>z.flagRaid.contest.phase='engage',
        z=>z.flagRaid.contest.budget='defense',z=>z.flags[0].owner='enemy',z=>z.creeps[0].x=36,
        z=>z.creeps[0].my=false,z=>z.creeps[0].activeBodyParts={},z=>z.creeps[1].x=90,
        z=>z.creeps[1].activeBodyParts={},z=>z.creeps[1].hits=0,z=>z.flagRaid.contest.members=[]]){
        const z=frame();mutate(z);const out=ownedTargetTravelExercise([z]);assert.equal(out.ticks,0);assert.equal(out.issues.length,1);
    }
});
for(const markedPhase of ['travel','engage'])test(`owned-target collection binds exercise and rejects contradictory marker ${markedPhase}`,async t=>{
    const f=fixture(t),execute=(exe,args,opts)=>{
        const r=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('replay-analysis.js'))&&args.at(-1)===path.join(f.out,'review'))
            f.put(path.join(f.out,'review/observations.json'),{ticks:[{snapshots:[{raw:JSON.stringify({
                buildId:f.p.variants.baseline.build,tick:3,
                flagRaid:{contest:{phase:markedPhase,budget:'travel',ownedTargetTravel:true,flag:0,members:[0]}},
                flags:[{x:60,y:50,owner:'me'}],creeps:[{x:30,y:50,my:true,hits:1200,activeBodyParts:{heal:6}},
                    {x:60,y:51,my:false,hits:1200,activeBodyParts:{ranged_attack:6}}]
            })}]}]});
        return r;
    };
    const result=await collectEvaluationJob(f.root,f.p,f.j,{execute});
    assert.equal(result.valid,markedPhase==='travel');assert.equal(result.ownedTargetTravelTicks,markedPhase==='travel'?1:0);
    if(markedPhase==='engage')assert.deepEqual(result.issues,[[3,'owned-target-travel-marker']]);
});


for(const value of [undefined,-1,0.5,'1',51,0,1])test(`urgent handoff gate requires bounded audited metric: ${value}`,async t=>{
    const f=fixture(t);f.p.gates.exerciseField='urgentPairHandoffTicks';
    const execute=(exe,args,opts)=>{
        const result=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('review-slot.py'))&&args.at(-1)==='opening'){
            const file=path.join(f.out,'metrics.json'),m=JSON.parse(fs.readFileSync(file));m.urgentPairHandoffTicks=value;f.put(file,m);
        }
        return result;
    };
    if(value===0||value===1){const r=await collectEvaluationJob(f.root,f.p,f.j,{execute});assert(r.valid);assert.equal(r.urgentPairHandoffTicks,value);}
    else await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute}),/urgent-pair-exercise-audit-missing/);
});


test('urgent handoff exercise remains predeclared opening-only despite valid tail exercise',async t=>{
    const f=fixture(t);f.p.gates.exerciseField='urgentPairHandoffTicks';
    const execute=(exe,args,opts)=>{
        const r=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('review-slot.py'))&&args.at(-1)!=='healing'){
            const file=path.join(f.out,args.at(-1)==='opening'?'metrics.json':'tail-metrics.json'),m=JSON.parse(fs.readFileSync(file));
            m.urgentPairHandoffTicks=args.at(-1)==='opening'?0:3;f.put(file,m);
        }
        return r;
    };
    const r=await collectEvaluationJob(f.root,f.p,f.j,{execute});assert(r.valid);assert.equal(r.urgentPairHandoffTicks,0);
});

for(const value of [0,1,51,-1,0.5,true,null,undefined])test(`quiet ranged exercise requires bounded audited opening count: ${value}`,async t=>{
    const f=fixture(t);f.p.gates.exerciseField='quietRangedConstraintTicks';
    const execute=(exe,args,opts)=>{
        const result=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('review-slot.py'))&&args.at(-1)==='opening'){
            const file=path.join(f.out,'metrics.json'),m=JSON.parse(fs.readFileSync(file));m.quietRangedConstraintTicks=value;f.put(file,m);
        }
        return result;
    };
    if(value===0||value===1){const r=await collectEvaluationJob(f.root,f.p,f.j,{execute});assert(r.valid);assert.equal(r.quietRangedConstraintTicks,value);}
    else await assert.rejects(collectEvaluationJob(f.root,f.p,f.j,{execute}),/quiet-ranged-exercise-audit-missing/);
});
test('quiet ranged tail exercise cannot satisfy predeclared opening-only gate',async t=>{
    const f=fixture(t);f.p.gates.exerciseField='quietRangedConstraintTicks';
    const execute=(exe,args,opts)=>{
        const result=f.execute(exe,args,opts);
        if(args.some(x=>x.endsWith('review-slot.py'))&&args.at(-1)!=='healing'){
            const file=path.join(f.out,args.at(-1)==='opening'?'metrics.json':'tail-metrics.json'),m=JSON.parse(fs.readFileSync(file));
            m.quietRangedConstraintTicks=args.at(-1)==='opening'?0:3;f.put(file,m);
        }
        return result;
    };
    const r=await collectEvaluationJob(f.root,f.p,f.j,{execute});assert(r.valid);assert.equal(r.quietRangedConstraintTicks,0);
});
