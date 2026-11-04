// Real loop/configuration transport. Never substitute raid, contest or detour.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {wallWorld} from '../fixtures/group-wall-witness.js';
import {blockedWorld, ids, cell, range} from '../fixtures/group-step-oracle.js';
import {safety} from '../fixtures/group-arrival-world.js';
import {buildId} from '../../src/debug/build-id.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';
import {validActionDecision, summarizeDiagnosticCoverage} from '../../tools/replay-logs.js';

async function flow(t, {symmetry=0, enabled=true, kind='baffle', configure}={}) {
    const declared = kind === 'wall' ? wallWorld(symmetry) : blockedWorld(symmetry);
    const w = await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:enabled},
        configure:w=>{
            for (const c of [...w.myCreeps,...w.enemies]) {
                const p = declared.o.creeps.find(p=>p.id===c.id); Object.assign(c,{x:p.x,y:p.y});
            }
            for (const f of w.flags) Object.assign(f,declared.o.flags.find(p=>p.id===f.id));
            w.spacing.terrainAt=declared.read; configure?.(w); w.distinct();
        }});
    w.goal=w.flags.find(f=>f.id==='north'); w.group=ids.map(id=>w.actor(id)); w.queries=[];
    w.searchPath=()=>{w.queries.push(w.tick);return {path:[],incomplete:true,ops:0};};
    return w;
}
const steps = w => w.calls.filter(c=>c.method==='move');
const grouped = w => steps(w).filter(c=>ids.includes(c.id));
function check(w) {
    const raid=w.game.flagRaid, d=raid.contest;
    assert.equal(w.game.buildId,buildId); assert.equal(raid.ownedMask,16383);
    assert.equal(raid.work.queries,w.queries.filter(t=>t===w.tick).length); assert(raid.work.queries<=2);
    assert(!w.calls.some(c=>c.method==='moveTo'));
    assert.equal(new Set(steps(w).map(c=>c.id)).size,steps(w).length);
    assert.equal(new Set(steps(w).map(cell)).size,steps(w).length);
    if(d?.members) safety({creeps:w.spacing.creeps},w.group,new Map(grouped(w).map(c=>[c.id,c])),w.spacing.terrainAt,d);
    assert(raid.work.fieldCells+(d?.detour?.work.nodes??0)<=13200);
    assert(raid.work.fieldEdges+(d?.detour?.work.edges??0)<=105600);
    const decisions=w.logs.filter(r=>r.type==='action-decision'); assert.equal(decisions.length,42); assert(decisions.every(validActionDecision));
    const coverage=summarizeDiagnosticCoverage(w.logs.filter(r=>r.type==='game-state').map(JSON.stringify),
        w.logs.filter(r=>r.recordId).map(entry=>({entry,key:entry.recordId})));
    assert.deepEqual(coverage.completeTicks,[w.tick]); assert.deepEqual(coverage.gaps,[]); assert.deepEqual(coverage.correlationIssues,[]);
}
for (const kind of ['baffle','wall']) for (let symmetry=0;symmetry<8;symmetry++) test(`configured clearance ${kind} runtime captures and releases, symmetry=${symmetry}`,async t=>{
    const w=await flow(t,{symmetry,kind});let defense=null;const frames=[];
    const expectedDefense=kind==='wall'?43:42, release=expectedDefense+48;
    for(let tick=1;tick<=release;tick++) {
        w.step(tick);check(w);const d=w.game.flagRaid.contest;
        if(tick===1) {
            assert.equal(d.detour.status,'planned'); assert.equal(d.detour.work.cells,1536);
            assert(d.detour.work.routeNeighbours<=24); assert(d.detour.work.nodes<=3072);assert(grouped(w).length>0);
        }
        if(d.budget==='defense')defense??=tick;
        if(d.phase==='withdraw'){
            assert.equal(defense,expectedDefense);assert.equal(tick,release);assert.equal(d.reason,'defense-deadline');assert.equal(d.detour,undefined);break;
        }
        assert.equal(d.deadline,defense===null?49:release);
        if(symmetry===0&&[1,2,expectedDefense].includes(tick))frames.push(w.game);
        w.observe(grouped(w));if(w.group.some(c=>range(c,w.goal)===0))w.goal.my=true;
    }
    assert.equal(defense,expectedDefense);
    if(symmetry===0&&process.env.CLEARANCE_FRAME_OUTPUT)fs.writeFileSync(process.env.CLEARANCE_FRAME_OUTPUT+'.'+kind+'.json',JSON.stringify(frames)+'\n');
});
test('disabled detour holds the blocked group and releases at the original stall bound',async t=>{
    const w=await flow(t,{enabled:false});
    for(let tick=1;tick<=4;tick++){
        w.step(tick);check(w);const d=w.game.flagRaid.contest;assert.equal(d.detour,undefined);
        if(tick<4){assert.equal(grouped(w).length,0);assert.equal(d.deadline,49);}else assert.equal(d.reason,'stalled');
    }
});
for(const mask of Array.from({length:16},(_,i)=>i))test(`configured preparatory partial arrival mask=${mask} retains admission`,async t=>{
    const w=await flow(t);w.step(1);check(w);w.observe(grouped(w).filter(c=>mask&(1<<ids.indexOf(c.id))));
    w.step(2);check(w);assert.equal(w.game.flagRaid.contest.phase,'travel');assert.equal(w.game.flagRaid.contest.deadline,49);
});
test('fresh terrain invalidates a previously prepared destination',async t=>{
    const w=await flow(t);w.step(1);check(w);const next=grouped(w)[0];assert(next);
    const read=w.spacing.terrainAt;w.spacing.terrainAt=p=>cell(p)===cell(next)?1:read(p);
    w.step(2);check(w);assert(!grouped(w).some(p=>cell(p)===cell(next)));
});
test('priority escape cancels an oversized preparatory step into an owned hold',async t=>{
    const exit={x:44,y:37};
    const w=await flow(t,{configure:w=>{
        [[42,40],[43,38],[43,40],[43,39]].forEach(([x,y],i)=>Object.assign(w.actor(ids[i]),{x,y}));
        Object.assign(w.flags.find(f=>f.id==='north'),{x:90,y:20});
        Object.assign(w.actor('blade'),{x:45,y:38});
        Object.assign(w.enemies.find(c=>c.body.some(p=>p.type==='ranged_attack')),{x:56,y:38});
        w.spacing.terrainAt=p=>p.x===44&&(p.y===38||p.y===39)?1:0;
    }});
    // Inspect an unmerged production proposal, never install it in the loop.
    const o={tick:1,myCreeps:w.myCreeps,enemies:w.enemies,creeps:w.spacing.creeps,flags:w.flags};
    const p=planFlagContest(o,null,null,{read:w.spacing.terrainAt,occupied:new Set(w.spacing.creeps.map(cell)),groupTravelDetour:true});
    assert.equal(p.diagnostic.detour.status,'planned');assert.equal(p.diagnostic.detour.work.cells,1485);
    assert.equal(p.diagnostic.detour.work.routeNeighbours,8);
    const contender=[...p.moves].find(([,p])=>p&&cell(p)===cell(exit))?.[0];assert(contender);
    w.step(1);check(w);
    assert(steps(w).some(p=>p.id==='blade'&&cell(p)===cell(exit)));
    assert(!grouped(w).some(p=>cell(p)===cell(exit)));
    const hold=w.logs.find(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===contender);
    assert.equal(hold.reason,'flag-raid-route-hold');assert.deepEqual(hold.actions,[]);
});
