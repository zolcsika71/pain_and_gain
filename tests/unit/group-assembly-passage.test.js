// Summary-derived local neighbours; finite wall/plain surroundings are declared,
// not a reconstruction of the live map. Arrivals are supplied, never simulated.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';
import {planGroupTravelDetour, groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {ids, range, cell, safety} from '../fixtures/group-arrival-world.js';

const transform = i => p => {
    let {x,y}=p;
    if (i&1) [x,y]=[y,x];
    if (i&2) x=99-x;
    if (i&4) y=99-y;
    return {x,y};
};
function setup(o, symmetry=0) {
    const project=transform(symmetry);
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:90+Math.floor(i/4)}));
    const group=ids.map(id=>o.myCreeps.find(c=>c.id===id));
    [[42,28],[45,24],[45,28],[44,31]].forEach(([x,y],i)=>Object.assign(group[i],{x,y}));
    o.flags.forEach(f=>{f.my=true;});
    const goal=o.flags.find(f=>f.id==='north');Object.assign(goal,{x:65,y:11,my:undefined});
    for (const p of [...o.myCreeps,...o.enemies,...o.flags]) Object.assign(p,project(p));
    const walls=new Set([44,45,46].map(x=>cell(project({x,y:25}))));
    const swamps=new Set([23,24].map(y=>cell(project({x:44,y}))));
    return {group,goal,project,read:p=>walls.has(cell(p))?1:swamps.has(cell(p))?2:0};
}
function world(symmetry=0,enabled=true) {
    const o=presetFixture();o.creeps=[...o.myCreeps,...o.enemies];o.tick=40;
    const layout=setup(o,symmetry);
    const w={o,...layout,state:{phase:'active',mode:'travel',flagId:layout.goal.id,ids:ids.slice(),started:36,
        defenseStarted:null,arrivalWait:null,stalls:0,enemyHits:0,owner:'neutral'},
    frame:layout.group.map(c=>({id:c.id,x:c.x,y:c.y+1}))};
    w.step=()=>{
        const p=planFlagContest(o,w.state,w.frame,{read:w.read,occupied:new Set(o.creeps.map(cell)),groupTravelDetour:enabled});
        safety(o,w.group,p.moves,w.read,p.diagnostic);
        if (p.diagnostic.phase==='assemble') {
            assert.equal(p.moves.get(ids[0]),null,'held healer');
            for(const c of w.group.slice(1)) if(range(c,w.group[0])<=3) assert.equal(p.moves.get(c.id),null,'supported members hold');
            assert.equal(p.diagnostic.deadline,84);
            assert.equal(p.state.started,36);
        }
        w.plan=p;return p;
    };
    w.arrive=(selected=ids)=>{
        w.frame=o.creeps.map(c=>({id:c.id,x:c.x,y:c.y}));w.state=w.plan.state;
        for(const c of w.group) if(selected.includes(c.id)&&w.plan.moves.get(c.id)) Object.assign(c,w.plan.moves.get(c.id));
        o.tick++;
    };
    return w;
}
for(let symmetry=0;symmetry<8;symmetry++) {
    test(`assembly passes finite wall without moving healer or supported guns, symmetry=${symmetry}`,()=>{
        const w=world(symmetry);let assembled=null;
        for(let n=0;n<9;n++) {
            const p=w.step();
            if(p.diagnostic.phase==='travel'){assembled=w.o.tick;break;}
            assert.equal(p.diagnostic.phase,'assemble');
            assert.equal(p.diagnostic.detour.reason,'bounded-assembly-field');
            assert(p.moves.get(ids[1]),'outside gun makes observed progress');
            assert.equal(p.diagnostic.work.supportPairs,0);
            w.arrive();
        }
        assert(assembled!==null && assembled<49);
    });
}
test('disabled assembly retains the original wall hold and exact stall release',()=>{
    const w=world(0,false);
    for(let tick=40;tick<43;tick++) {const p=w.step();assert.equal(p.diagnostic.phase,'assemble');
        assert([...p.moves.values()].every(p=>p===null));assert.equal(p.diagnostic.detour,undefined);w.arrive();}
    assert.equal(w.step().diagnostic.reason,'stalled');assert.equal(w.plan.state.until,48);
});
for(const displacement of ['none','partial']) test(`assembly ${displacement} arrivals preserve release`,()=>{
    const w=world();
    for(let tick=40;tick<43;tick++) {w.step();w.arrive(displacement==='none'?[]:[ids[0],ids[2],ids[3]]);}
    assert.equal(w.step().diagnostic.reason,'stalled');assert.equal(w.plan.moves.size,0);assert.equal(w.plan.state.until,48);
});
for(const change of ['terrain','occupied','reserved','fatigue']) test(`fresh ${change} invalidates assembly proposal`,()=>{
    const w=world();const p=w.step();const next=p.moves.get(ids[1]);assert(next);
    const admission={...p,moves:new Map(ids.map(id=>[id,null]))};const reserved=new Set();
    if(change==='terrain'){const read=w.read;w.read=p=>cell(p)===cell(next)?1:read(p);}
    if(change==='occupied') Object.assign(w.o.myCreeps.find(c=>c.id==='blade'),next);
    if(change==='reserved') reserved.add(cell(next));
    if(change==='fatigue') w.group[1].fatigue=1;
    const result=planGroupTravelDetour(w.o,admission,{read:w.read,reserved});
    assert(![...result.moves.values()].some(p=>p&&cell(p)===cell(next)));
});
for(const change of ['pressure','health','deadline']) test(`assembly ${change} releases before field work`,()=>{
    const w=world();w.step();w.arrive();
    if(change==='pressure') Object.assign(w.o.enemies.find(c=>c.body.some(p=>p.type==='ranged_attack')),{x:49,y:28});
    if(change==='health') w.group[0].hits=1;
    if(change==='deadline') w.o.tick=84;
    const p=w.step();assert.equal(p.diagnostic.phase,'withdraw');assert.equal(p.moves.size,0);assert.equal(p.diagnostic.detour,undefined);
    if(change==='deadline') assert.equal(p.diagnostic.reason,'deadline');
});
test('assembly field excludes held group cells and keeps exact single-flood bounds',()=>{
    const w=world();w.read=()=>0;const p=w.step();const work=p.diagnostic.detour.work;
    // x38..49 by y20..35; held healer and two supported guns are obstacles.
    assert.equal(work.cells,192);assert.equal(work.terrainReads,192);
    assert.equal(work.nodes,189);assert.equal(work.edges,189*8);
    assert.equal(work.neighbours,8);assert.equal(work.routeNeighbours,0);assert.equal(work.supportPairs,0);
    for(const [k,n] of Object.entries(work)) assert(n<=groupDetourLimits[k]);
});
test('no reachable support cell falls back without a second adjacent selection',()=>{
    const w=world();const original=w.read;
    w.read=p=>range(p,w.group[0])<=3?1:original(p);
    const p=w.step();assert.equal(p.diagnostic.detour.reason,'goal-unavailable');
    assert.equal(p.diagnostic.detour.work.neighbours,0);assert.equal(p.diagnostic.work.neighbours,8);
    assert([...p.moves.values()].every(p=>p===null));
});
test('maximum assembly field stays within original bounds with three outsiders',()=>{
    const w=world();[[40,40],[71,71],[69,70],[70,69]].forEach(([x,y],i)=>Object.assign(w.group[i],{x,y}));
    w.o.enemies.forEach((e,i)=>Object.assign(e,{x:i,y:0,body:[{type:'move',hits:100},{type:'ranged_attack',hits:100}]}));
    let reads=0;w.read=()=>{reads++;return 0;};const p=w.step(),work=p.diagnostic.detour.work;
    assert.equal(p.diagnostic.detour.reason,'bounded-assembly-field');
    assert.equal(work.cells,1600);assert.equal(work.terrainReads,1600);assert(reads>=1600);
    assert.equal(work.threatChecks,1599*14);assert.equal(work.nodes,1599);assert.equal(work.edges,1599*8);
    assert.equal(work.neighbours,24);assert.equal(work.supportPairs,0);assert.equal(work.routeNeighbours,0);
});
test('oversize assembly window rejects before terrain work',()=>{
    const w=world();Object.assign(w.group[1],{x:74,y:64});
    const p=w.step();assert.equal(p.diagnostic.detour.reason,'window-limit');
    assert(Object.values(p.diagnostic.detour.work).every(n=>n===0));
});
test('disconnected outsider uses original fallback without a route through held cells',()=>{
    const w=world();const original=w.read,gun=w.group[1];
    w.read=p=>range(p,gun)===1?1:original(p);
    const p=w.step();assert.equal(p.diagnostic.detour.reason,'disconnected');
    assert.equal(p.diagnostic.detour.work.neighbours,0);assert.equal(p.diagnostic.work.neighbours,8);
    assert([...p.moves.values()].every(p=>p===null));
});
for(let mask=0;mask<16;mask++) test(`independent assembly arrivals retain held support, subset=${mask}`,()=>{
    const w=world();Object.assign(w.group[2],{x:47,y:28});w.step();
    w.arrive(ids.filter((_,i)=>mask&(1<<i)));const p=w.step();
    assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.deadline,84);
    assert.equal(p.moves.get(ids[0]),null);assert.equal(p.moves.get(ids[3]),null);
});
for(const enabled of [false,true]) test(`actual configured loop ${enabled?'assembles':'retains ordinary wall hold'}`,async t=>{
    let layout;
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:enabled},
        configure:w=>{layout=setup(w);w.spacing.terrainAt=layout.read;w.distinct();}});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});let assembled=null;
    for(let tick=1;tick<=8;tick++) {
        w.step(tick);const d=w.game.flagRaid.contest,moves=w.calls.filter(c=>c.method==='move');
        assert(!w.calls.some(c=>c.method==='moveTo'));assert.equal(new Set(moves.map(c=>c.id)).size,moves.length);
        assert.equal(new Set(moves.map(cell)).size,moves.length);assert(w.game.flagRaid.work.queries<=2);
        const groupMoves=moves.filter(c=>ids.includes(c.id));
        safety({creeps:w.spacing.creeps},layout.group,new Map(groupMoves.map(c=>[c.id,c])),layout.read,d);
        if(d.phase==='travel'){assembled=tick;break;}
        if(d.phase==='withdraw') {assert(!enabled);assert.equal(d.reason,'stalled');break;}
        assert.equal(d.phase,'assemble');assert.equal(d.deadline,49);
        assert(!groupMoves.some(c=>c.id===ids[0]));
        if(enabled) assert.equal(d.detour.reason,'bounded-assembly-field');
        else assert.equal(d.detour,undefined);
        w.observe(groupMoves);
    }
    if(enabled) assert(assembled!==null&&assembled<=8);else assert.equal(assembled,null);
});
