import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { collectMatches, collectionLimits } from '../../tools/collect-matches.js';
import { discoverMatches } from '../../tools/discover-matches.js';
import { retrieveIntent } from '../../tools/retrieve-intent.js';
import { acquireWriter, readResident, RetrievalError, errorDetails } from '../../tools/retrieval-files.js';

const expected = { account: 'synthetic-account', accountId: 'a'.repeat(24), arenaId: 'c'.repeat(24) };
const scope = { ...expected, startPolicy: 'exclude-first-observed-ids', acceptUnseenHistory: true };
const game = n => n.toString(16).padStart(24, '0');
const json = v => JSON.stringify(v, null, 2) + '\n';
const sha = b => createHash('sha256').update(b).digest('hex');
const identity = n => ({ ...expected, matchId: game(n), codeId: 'd'.repeat(24), codeVersion: 1 });
const error = reason => new RetrievalError(reason);
// Entirely synthetic spools, IDs and discovery projections. No real missing records are fabricated.
function setup(initial = [1]) {
    const spool = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'pain-gain-collection-offline-')));
    let time = Date.parse('2026-10-10T00:00:00Z'), calls = 0;
    const rows = new Map(initial.map(n => [n, { eligible: true }])), dispatched = [], jobs = new Map();
    const h = { spool, rows, dispatched, jobs, gaps: [], enumeration: 'available-history-enumerated',
        advance: ms => { time += ms; }, calls: () => calls };
    const discover = async options => {
        assert.equal(options.output, spool); assert.equal(options.maxRequests, 100); assert.equal(options.maxSweeps, 3);
        assert.equal(options.accountId, expected.accountId); calls++;
        await h.onDiscovery?.(options);
        const run = { id: randomUUID(), completedAt: new Date(time).toISOString(), enumeration: h.enumeration,
            gaps: h.gaps, unresolved: [], completenessGaps: ['retention-unqualified','mode-coverage-unqualified'], inFlight: null };
        const ledger = { version: 1, expected, observed: {}, intents: {}, identityFailures: {}, runs: [run], pendingResponse: null, pendingIntent: null };
        for (const [n, row] of rows) {
            const key = game(n), who = { ...identity(n), ...row.identity };
            ledger.observed[key] = { identity: who, status: row.status ?? 'finished', hasReplay: row.replay ?? true,
                sources: ['history','fame','last-games'], createdAt: '2026-10-10T00:00:00Z', conflict: !!row.conflict };
            ledger.intents[key] = { identity: who, eligible: row.eligible, sha256: sha(json(who)), blocked: row.blocked };
        }
        fs.writeFileSync(path.join(spool, 'discovery.json'), json(ledger)); return run;
    };
    const handoff = async options => {
        assert.equal(options.spool, spool); assert.equal(options.accountId, expected.accountId);
        const key = options.accountId + '/' + options.matchId, output = path.join(spool, 'retrieval', options.accountId, options.matchId);
        const state = h.state(); assert.equal(state.queue[key].state, 'dispatching');
        // An interrupted pre-dispatch checkpoint conservatively consumes a dispatch reservation.
        assert(state.queue[key].dispatches >= dispatched.filter(k => k === key).length + 1);
        dispatched.push(key); jobs.set(key, output);
        await h.onHandoff?.(options);
        return { key, output, outcome: h.partial ? 'partial' : 'retrieved-all-planned-responses', requests: 4, decodedBytes: 100 };
    };
    h.options = { spool, discover, handoff, clock: () => time, pause: async (ms, signal) => {
        assert.equal(ms, 60000); time += ms; if (signal.aborted) throw error('interrupted'); await h.onPause?.(signal);
    } };
    h.state = () => JSON.parse(readResident(path.join(spool, 'collection/state.json')));
    h.init = extra => collectMatches({ ...h.options, initialize: scope, ...extra });
    h.run = extra => collectMatches({ ...h.options, cycles: 1, ...extra });
    return h;
}

test('explicit scope required; initial 57 observed IDs excluded, not retrieved', async () => {
    const h = setup(Array.from({length:57},(_,i)=>i+1));
    await assert.rejects(h.run(), /collection-not-initialized/);
    await assert.rejects(h.init({ initialize: {...scope, acceptUnseenHistory:false} }), /explicit-scope-required/);
    const r = await h.init(); assert.equal(r.outcome,'scope-initialized-with-coverage-gaps');
    await h.run(); assert.equal(h.dispatched.length,0); assert.deepEqual(h.state().queue,{});
    assert.equal(JSON.parse(readResident(path.join(h.spool,'collection/baseline.json'))).excludedIds.length,57);
});
test('new equal-timestamp IDs and cross-source duplicates dispatch once each; repeated cycles preserve stable jobs', async () => {
    const h=setup();await h.init();h.rows.set(2,{eligible:true});h.rows.set(3,{eligible:true});
    await h.run({cycles:3});await h.run();assert.equal(h.dispatched.length,2);assert.equal(h.jobs.size,2);
    assert.deepEqual(h.dispatched,[expected.accountId+'/'+game(2),expected.accountId+'/'+game(3)]);
    assert(h.state().runs.every(r=>r.runtimeEmissionCompleteness==='unknown'));
});
test('unresolved and blocked matches remain ineligible; later ready unresolved match is queued', async () => {
    const h=setup();await h.init();h.rows.set(2,{eligible:false,status:'running'});h.rows.set(3,{eligible:true,blocked:'identity-conflict'});
    await h.run();assert.equal(h.dispatched.length,0);h.rows.set(2,{eligible:true});await h.run();
    assert.deepEqual(h.dispatched,[expected.accountId+'/'+game(2)]);assert.equal(h.state().queue[expected.accountId+'/'+game(3)].state,'blocked');
});
test('partial initialization does not establish baseline; explicit init can retry', async () => {
    const h=setup();h.enumeration='partial';h.gaps=[{reason:'positions-40-46-unavailable'}];
    await assert.rejects(h.init(),/baseline-enumeration-incomplete/);
    assert(!fs.existsSync(path.join(h.spool,'collection/baseline.json')));assert.equal(h.dispatched.length,0);
    h.enumeration='available-history-enumerated';await h.init();assert.equal(h.state().runs.length,2);
});
test('partial coverage remains explicit even when a valid job is retrieved', async () => {
    const h=setup();await h.init();h.rows.set(2,{eligible:true});h.enumeration='partial';h.gaps=[{reason:'history-overlap-broken'}];
    const r=await h.run();assert.equal(r.outcome,'partial-with-gaps');assert.equal(r.losslessCatchUp,'unqualified');
    assert.deepEqual(r.cycles[0].discovery.gaps,h.gaps);assert.equal(h.dispatched.length,1);
});
for(const phase of ['baseline-published','queue-published','discovery-checkpointed','dispatch-checkpointed','worker-returned']) {
    test('interruption at '+phase+' recovers one stable job',async()=>{
        const h=setup();const hook=p=>{if(p===phase)throw error('interrupted');};
        if(phase==='baseline-published'){await assert.rejects(h.init({checkpointHook:hook}),/interrupted/);await h.init();}
        else await h.init();
        h.rows.set(2,{eligible:true});
        if(phase!=='baseline-published')await assert.rejects(h.run({checkpointHook:hook}),/interrupted/);
        await h.run();await h.run();assert.equal(h.jobs.size,1);
        assert.equal(h.dispatched.length,phase==='worker-returned'?2:1);
        assert.equal(h.state().queue[expected.accountId+'/'+game(2)].state,'retrieved');
    });
}
test('eligibility changed after queue publication is rejected by current handoff, never treated as success',async()=>{
    const h=setup();await h.init();h.rows.set(2,{eligible:true});h.onHandoff=()=>{throw error('intent-ineligible');};
    await assert.rejects(h.run(),/intent-ineligible/);assert.equal(h.state().queue[expected.accountId+'/'+game(2)].state,'attention');
    h.onHandoff=null;h.rows.set(2,{eligible:false});await h.run();h.rows.set(2,{eligible:true});await h.run();
    assert.equal(h.dispatched.length,1);
});
test('concurrent coordinator invocation rejected for entire child-operation lifetime',async()=>{
    const h=setup();await h.init();h.rows.set(2,{eligible:true});h.onHandoff=async()=>{await assert.rejects(h.run(),/job-locked/);};
    await h.run();assert.equal(h.dispatched.length,1);
});
test('lock contention retries with persisted exponential backoff; dispatch count never resets',async()=>{
    const h=setup();await h.init();h.rows.set(2,{eligible:true});h.onHandoff=()=>{throw error('job-locked');};
    await h.run({cycles:3});assert.equal(h.dispatched.length,2);
    h.advance(60000);await h.run();assert.equal(h.dispatched.length,3);await h.run();assert.equal(h.dispatched.length,3);
    assert.equal(h.state().queue[expected.accountId+'/'+game(2)].state,'attention');
});
for(const reason of ['authentication-failed','session-timeout','transport-failed','handoff-checkpoint-failed'])test(reason+' stops explicitly without renewal/retry',async()=>{
    const h=setup();await h.init();h.rows.set(2,{eligible:true});h.onHandoff=()=>{throw error(reason);};
    await assert.rejects(h.run({cycles:3}),new RegExp(reason));await h.run();assert.equal(h.dispatched.length,1);
});
test('discovery authentication failure and request exhaustion cannot become successful catch-up',async()=>{
    for(const reason of ['authentication-failed','request-budget-exhausted']){
        const h=setup();await h.init();h.onDiscovery=()=>{throw error(reason);};
        await assert.rejects(h.run({cycles:3}),new RegExp(reason));assert.equal(h.state().runs.at(-1).outcome,'partial-with-gaps');
        assert.equal(h.state().runs.at(-1).reservedGetRequests,100);assert.equal(h.dispatched.length,0);
    }
});
test('partial retrieval is attention-worthy, not repeatedly dispatched or emission complete',async()=>{
    const h=setup();await h.init();h.rows.set(2,{eligible:true});h.partial=true;
    const r=await h.run({cycles:3});assert.equal(r.outcome,'partial-with-gaps');assert.equal(h.dispatched.length,1);
    assert.equal(h.state().queue[expected.accountId+'/'+game(2)].state,'partial');
    h.rows.set(2,{eligible:false});await h.run();h.rows.set(2,{eligible:true});await h.run();assert.equal(h.dispatched.length,1);
});
test('finite defaults bound cycles, jobs, reserved requests and bytes',async()=>{
    const h=setup();await h.init();for(let n=2;n<10;n++)h.rows.set(n,{eligible:true});
    const r=await h.run({cycles:3});assert.equal(h.dispatched.length,3);assert.equal(r.reservedGetRequests,600);
    assert.equal(r.reservedGetBytes,3936000000);assert.equal(r.outcome,'partial-with-gaps');
    await assert.rejects(h.run({cycles:4}),/invalid-options/);await assert.rejects(h.run({pollMs:1}),/invalid-options/);
});
test('runtime budget and cancellation abort poll without additional discovery',async()=>{
    const h=setup();await h.init();h.onPause=()=>h.advance(collectionLimits.runtimeMs);
    await assert.rejects(h.run({cycles:3}),/collection-runtime-budget/);assert.equal(h.calls(),2);
    const c=new AbortController(),o=setup();await o.init();o.onPause=()=>c.abort();
    await assert.rejects(o.run({cycles:3,signal:c.signal}),/interrupted/);assert.equal(o.calls(),2);
});
test('active handoff receives shutdown signal, settles cleanup, then coordinator releases lock',async()=>{
    const h=setup(),c=new AbortController();await h.init();h.rows.set(2,{eligible:true});let settled=false;
    h.onHandoff=async({signal})=>{c.abort();assert(signal.aborted);settled=true;throw error('interrupted');};
    await assert.rejects(h.run({signal:c.signal}),/interrupted/);assert(settled);
    h.onHandoff=null;await h.run();assert.equal(h.jobs.size,1);
});
test('operation and cleanup errors remain separate; no retry when contention also has cleanup failure',async()=>{
    const h=setup();await h.init();h.rows.set(2,{eligible:true});h.onHandoff=()=>{throw Object.assign(error('handoff-checkpoint-failed'),{systemCode:'EIO'});};
    const lock=async dir=>{const release=await acquireWriter(dir);if(path.basename(dir)!=='collection')return release;
        const wrapped=async()=>{await release();throw error('synthetic-release-failed');};wrapped.assertHeld=release.assertHeld;return wrapped;};
    await assert.rejects(h.run({lock}),e=>{assert.equal(e.systemCode,'EIO');assert.equal(errorDetails(e).cleanupFailures[0].reason,'synthetic-release-failed');return true;});
    const o=setup();await o.init();o.rows.set(2,{eligible:true});o.onHandoff=()=>{throw Object.assign(error('job-locked'),{cleanupFailures:[{reason:'unconfirmed-exit'}]});};
    await assert.rejects(o.run(),/job-locked/);await o.run();assert.equal(o.dispatched.length,1);
});
test('scope replacement and baseline corruption rejected without dispatch',async()=>{
    const h=setup();await h.init();await assert.rejects(h.init({initialize:{...scope,account:'different'}}),/collection-scope-conflict/);
    fs.appendFileSync(path.join(h.spool,'collection/baseline.json'),' ');await assert.rejects(h.run(),/collection-baseline-conflict/);
    assert.equal(h.dispatched.length,0);
});
test('regression: interrupted baseline rejects altered exclusions before dispatch',async()=>{
    const h=setup([1]);
    await assert.rejects(h.init({checkpointHook:p=>{if(p==='baseline-published')throw error('interrupted');}}),/interrupted/);
    const file=path.join(h.spool,'collection/baseline.json'),baseline=JSON.parse(readResident(file));
    baseline.excludedIds=[];fs.writeFileSync(file,json(baseline));
    await assert.rejects(h.run(),/collection-baseline-conflict/);
    await assert.rejects(h.init(),/collection-baseline-conflict/);
    assert.equal(h.calls(),1);assert.equal(h.dispatched.length,0);
});
for(const phase of ['baseline-committed','baseline-published','baseline-checkpointed'])test('baseline commitment recovers unchanged at '+phase,async()=>{
    const h=setup([1]);await assert.rejects(h.init({checkpointHook:p=>{if(p===phase)throw error('interrupted');}}),/interrupted/);
    const commitment=h.state().baselineCommitment;assert.equal(sha(commitment.bytes),commitment.sha256);
    h.rows.set(2,{eligible:true}); // Recovery must not silently replace the committed exclusions.
    await h.init();await h.init();assert.equal(h.calls(),1);assert.equal(h.dispatched.length,0);
    assert.equal(readResident(path.join(h.spool,'collection/baseline.json')).toString(),commitment.bytes);
    assert.deepEqual(JSON.parse(commitment.bytes).excludedIds,[game(1)]);
    await h.run();await h.run();assert.deepEqual(h.dispatched,[expected.accountId+'/'+game(2)]);
});
test('interruption before commitment has no published baseline and cannot dispatch',async()=>{
    const h=setup();await assert.rejects(h.init({checkpointHook:p=>{if(p==='baseline-precommit')throw error('interrupted');}}),/interrupted/);
    assert.equal(h.state().baselineCommitment,null);assert(!fs.existsSync(path.join(h.spool,'collection/baseline.json')));
    await assert.rejects(h.run(),/collection-baseline-missing/);assert.equal(h.dispatched.length,0);
    await h.init();assert.equal(h.calls(),2);await h.run();assert.equal(h.dispatched.length,0);
});
for(const mutation of ['missing','null','hash','bytes','provenance','invalid-json','null-baseline'])test('unverifiable baseline commitment fails closed: '+mutation,async()=>{
    const h=setup();await assert.rejects(h.init({checkpointHook:p=>{if(p==='baseline-published')throw error('interrupted');}}),/interrupted/);
    const state=h.state();
    if(mutation==='missing')delete state.baselineCommitment;
    else if(mutation==='null')state.baselineCommitment=null;
    else if(mutation==='hash')state.baselineCommitment.sha256='0'.repeat(64);
    else if(mutation==='bytes')state.baselineCommitment.bytes+=' ';
    else if(mutation==='invalid-json'||mutation==='null-baseline'){
        const bytes=mutation==='invalid-json'?'{':'null';state.baselineCommitment={bytes,sha256:sha(bytes)};
    }
    else {const b=JSON.parse(state.baselineCommitment.bytes);b.discovery.runId='unverifiable';state.baselineCommitment={bytes:json(b),sha256:sha(json(b))};}
    fs.writeFileSync(path.join(h.spool,'collection/state.json'),json(state));
    await assert.rejects(h.run(),/collection-baseline-commitment-(missing|conflict)/);
    await assert.rejects(h.init(),/collection-baseline-commitment-(missing|conflict)/);
    assert.equal(h.calls(),1);assert.equal(h.dispatched.length,0);
});
test('completed baseline missing file or legacy commitment never rebuilds automatically',async()=>{
    for(const legacy of [false,true]){
        const h=setup();await h.init();const file=path.join(h.spool,'collection/baseline.json');
        if(legacy){const s=h.state();delete s.baselineCommitment;fs.writeFileSync(path.join(h.spool,'collection/state.json'),json(s));}
        else fs.renameSync(file,file+'.preserved'); // Synthetic missing-file simulation; retain bytes.
        await assert.rejects(h.init(),/collection-baseline-(missing|commitment-missing)/);
        assert.equal(h.calls(),1);assert.equal(h.dispatched.length,0);
    }
});
test('saved job identity or dispatch-accounting corruption fails closed',async()=>{
    for(const field of ['output','dispatches']){
        const h=setup();await h.init();h.rows.set(2,{eligible:false});await h.run();
        const s=h.state(),job=s.queue[expected.accountId+'/'+game(2)];
        job[field]=field==='output'?'/unrelated-job':-1;
        fs.writeFileSync(path.join(h.spool,'collection/state.json'),json(s));
        await assert.rejects(h.run(),/collection-job-conflict/);assert.equal(h.dispatched.length,0);
    }
});
test('changed discovery run cannot advance queue or discovery checkpoint',async()=>{
    const h=setup();await h.init();h.rows.set(2,{eligible:true});
    const discover=async options=>({...await h.options.discover(options),id:'different-run'});
    await assert.rejects(h.run({discover}),/discovery-snapshot-conflict/);
    assert.deepEqual(h.state().queue,{});assert.equal(h.state().progress,null);assert.equal(h.dispatched.length,0);
});
test('real discovery and handoff integration uses mocked transport only, preserves intent bytes and verifies resume',async()=>{
    const h=setup([]),rows=[];
    function row(n){const who=identity(n);return{_id:game(1000+n),user:expected.accountId,arena:expected.arenaId,
        codes:[{_id:who.codeId,user:expected.accountId,version:1},{_id:'e'.repeat(24),user:'f'.repeat(24),version:1}],
        users:[{_id:expected.accountId,username:expected.account},{_id:'f'.repeat(24),username:'synthetic-opponent'}],
        meta:{ticks:1},game:{_id:who.matchId,status:'finished',hasReplay:true,createdAt:'2026-10-10T00:00:00Z',
            firstPlayerIndex:0,usersCode:[who.codeId,'e'.repeat(24)],meta:{ticks:1}}};}
    const response=value=>({status:200,body:Buffer.from(json(value)),startedAt:'2026-10-10T00:00:00Z',completedAt:'2026-10-10T00:00:00Z'});
    const metadata=n=>({ok:1,game:{...row(n),_id:game(n)}});
    const discover=options=>discoverMatches({...options,sessionFactory:()=>({login:async()=>({id:expected.accountId,username:expected.account}),close:async()=>{},
        get:async d=>d.kind==='metadata'?response(metadata(parseInt(d.matchId,16))):response({ok:1,[d.kind==='history'?'history':d.kind==='fame'?'items':'games']:d.kind==='history'?rows.slice(d.offset,d.offset+10):rows,meta:{length:rows.length}})})});
    let workerGets=0;
    const handoff=options=>retrieveIntent({...options,sessionFactory:()=>({login:async()=>({id:expected.accountId,username:expected.account}),close:async()=>{},
        get:async suffix=>{workerGets++;return response(suffix===''?metadata(2):suffix.startsWith('/log/')?{}:[{gameTime:suffix==='/replay/0'?0:1,objects:[],ui:{version:1,items:[]}}]);}})});
    await h.init({discover});rows.push(row(2));await h.run({discover,handoff});assert.equal(workerGets,4);
    const intent=path.join(h.spool,'intents',expected.accountId+'-'+game(2)+'.json'),bytes=readResident(intent);
    await h.run({discover,handoff});assert.equal(workerGets,4);assert(readResident(intent).equals(bytes));
    await handoff({spool:h.spool,accountId:expected.accountId,matchId:game(2)});assert.equal(workerGets,4);
    rows.push(row(3));
    await assert.rejects(h.run({discover,handoff,checkpointHook:phase=>{
        if(phase==='queue-published'){
            const l=JSON.parse(readResident(path.join(h.spool,'discovery.json')));
            const receipt=l.responses.find(r=>r.descriptor.kind==='metadata'&&r.descriptor.matchId===game(3));
            fs.appendFileSync(path.join(h.spool,receipt.bodyFile),' ');
        }
    }}),/body-integrity/);assert.equal(workerGets,4); // Existing handoff verifies before authentication/GET.
});
