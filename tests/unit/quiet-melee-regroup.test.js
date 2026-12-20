// Invented observations and supplied moves, not a replay or combat engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {meleeRecoveryWorld,meleeIds,cell,range} from '../fixtures/local-melee-recovery-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {groupDetourLimits,planQuietAssembly} from '../../src/strategy/group-travel-detour.js';
const {planFlagRaid,flagRaidLimits}=await import(process.env.PAG_REGROUP_BASELINE
    ?pathToFileURL(process.env.PAG_REGROUP_BASELINE):new URL('../../src/strategy/flag-raid.js',import.meta.url));
function world(symmetry=0){
    const w=meleeRecoveryWorld(symmetry);w.o.tick=1;
    w.o.myCreeps.filter(c=>!w.group.includes(c)).forEach((c,i)=>Object.assign(c,w.project({x:10+i%4,y:10+Math.floor(i/4)})));
    Object.assign(w.group[2],w.project({x:29,y:29}));
    Object.assign(w.group[3],w.project({x:31,y:32}));
    w.o.creeps=[...w.o.myCreeps,...w.o.enemies];
    return w;
}
function plan(w,previous=null,overrides={}){
    const before=JSON.stringify(w.o);
    const p=planFlagRaid(w.o,previous,{compatible:true,localGroup:true,groupTravelDetour:true,
        CostMatrix:TestCostMatrix,terrainAt:w.read,search:()=>({path:[],incomplete:true,ops:0}),...overrides});
    assert.equal(JSON.stringify(w.o),before);assert.equal(p.state.phase,'active');
    const steps=[...p.moves.values()].filter(Boolean);assert.equal(new Set(steps.map(cell)).size,steps.length);
    for(const[id,q]of p.moves)if(q){assert.equal(range(w.o.myCreeps.find(c=>c.id===id),q),1);assert.equal(w.read(q),0);assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(q)));}
    for(const[k,cap]of Object.entries(flagRaidLimits))if(k in p.diagnostic.work)assert(p.diagnostic.work[k]<=cap,k);
    const r=p.diagnostic.regroup;
    if(r){
        for(const[k,cap]of Object.entries(groupDetourLimits))assert(r.work[k]<=cap,k);
        assert(r.work.selectionChecks<=3136);assert.equal(p.diagnostic.work.queries,0);
        const h=w.o.creeps[r.members[0]];assert.equal(p.moves.get(h.id),null);
        for(const c of w.o.myCreeps.filter(c=>c.body.some(p=>p.hits>0&&['attack','ranged_attack'].includes(p.type)))){
            if(range(c,h)<=3)assert.equal(p.moves.get(c.id),null);
            const q=p.moves.get(c.id);if(q)for(const e of w.o.enemies){
                const has=k=>e.body.some(p=>p.type===k&&p.hits>0);
                if(has('attack')||has('ranged_attack'))assert(range(q,e)-(has('ranged_attack')?3:1)-(has('move')?1:0)>=8);
            }
        }
    }
    return p;
}
function next(w,p,mask=15){
    for(const[id,q]of p.moves)if(q&&(mask&(1<<meleeIds.indexOf(id))))Object.assign(w.o.myCreeps.find(c=>c.id===id),q);
    w.o.tick++;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`idle army forms a melee quartet then admits existing contest, symmetry=${symmetry}`,()=>{
    const w=world(symmetry);let p=plan(w),joined=null,admitted=null,regroupSteps=0;
    assert.equal([...p.moves.values()].filter(Boolean).length,0);
    for(let tick=2;tick<=20;tick++){
        next(w,p);p=plan(w,p.state);
        if(p.diagnostic.regroup)regroupSteps+=[...p.moves.values()].filter(Boolean).length;
        if(w.group.slice(1).every(c=>range(c,w.group[0])<=3))joined??=tick;
        if(p.state.contest?.localMelee){admitted=tick;assert.equal(p.state.contest.started,tick);assert.equal(p.diagnostic.contest.deadline,tick+48);break;}
    }
    assert(regroupSteps>0);assert(joined!==null&&joined<=15);assert.equal(admitted,joined);
});
for(let mask=0;mask<4;mask++)test(`partial outside movement preserves all existing support, mask=${mask}`,()=>{
    const w=world();let p=plan(w);w.o.tick=2;p=plan(w,p.state);assert.equal(p.diagnostic.reason,'regrouping');
    const holds=w.group.slice(0,2).map(c=>cell(c));
    const ids=w.group.slice(2).map(c=>c.id);
    for(const[i,id]of ids.entries())if(mask&(1<<i))Object.assign(w.o.myCreeps.find(c=>c.id===id),p.moves.get(id));
    w.o.tick++;p=plan(w,p.state);assert.deepEqual(w.group.slice(0,2).map(c=>cell(c)),holds);
    assert(range(w.group[1],w.group[0])<=3);assert.equal(p.diagnostic.regroup.status,'planned');
});
for(const [name,mutate]of [
    ['injured healer',w=>w.group[0].hits--],['injured melee',w=>w.group[2].hits--],
    ['fatigued healer',w=>w.group[0].fatigue=1],['fatigued melee',w=>w.group[2].fatigue=1],
    ['missing move',w=>w.group[2].body.filter(p=>p.type==='move').forEach(p=>p.hits=0)],
    ['nominal hybrid',w=>w.group[2].body.push({type:'ranged_attack',hits:0})],
    ['other healer support',w=>Object.assign(w.o.myCreeps.find(c=>c.id==='guardH1'),w.project({x:28,y:29}))],
    ['injured other healer support',w=>{const h=w.o.myCreeps.find(c=>c.id==='guardH1');Object.assign(h,w.project({x:28,y:29}));h.hits--;}],
    ['local extra weapon',w=>Object.assign(w.o.myCreeps.find(c=>c.id==='bow1'),w.project({x:32,y:40}))],
    ['beyond recruitment',w=>Object.assign(w.group[2],w.project({x:29,y:14}))],
    ['pressure on member',w=>Object.assign(w.o.enemies.find(c=>c.id==='foe6'),w.project({x:29,y:23}))],
])test(`regroup retains ${name} protection`,()=>{
    const w=world();let p=plan(w);mutate(w);w.o.tick=2;
    // Mutation is an explicitly supplied new observation; don't fabricate a
    // displacement accepted by the previous private state.
    const previous={...p.state,frame:w.o.myCreeps.map(({id,x,y})=>({id,x,y})),proposed:w.o.myCreeps.map(c=>({id:c.id,next:null}))};
    p=plan(w,previous);assert.equal(p.diagnostic.regroup,undefined);
});
test('disabled local option preserves the idle baseline',()=>{
    const w=world();let p=plan(w,null,{localGroup:false});for(let i=2;i<15;i++){w.o.tick=i;p=plan(w,p.state,{localGroup:false});assert.equal(p.diagnostic.regroup,undefined);assert.equal([...p.moves.values()].filter(Boolean).length,0);}
});
test('no route and unavailable terrain never issue regroup moves',()=>{
    for(const failure of ['blocked','throws']){
        const w=world();let p=plan(w);w.o.tick=2;w.read=()=>{if(failure==='throws')throw Error('terrain');return 1;};
        if(failure==='blocked'){p=plan(w,p.state);assert.equal(p.diagnostic.regroup.status,'unchanged');}
        else {p=planFlagRaid(w.o,p.state,{compatible:true,localGroup:true,groupTravelDetour:true,CostMatrix:TestCostMatrix,terrainAt:w.read,search:()=>({path:[],incomplete:true,ops:0})});assert.equal(p.state.reason,'planning-unavailable');}
        assert.equal([...p.moves.values()].filter(Boolean).length,0);
    }
});
test('failed movement cannot invent assembly or renew a contest clock',()=>{
    const w=world();let p=plan(w);
    for(let tick=2;tick<=60;tick++){w.o.tick=tick;p=plan(w,p.state);assert.equal(p.state.contest,null);assert.equal(p.diagnostic.reason,'regrouping');assert.equal(p.moves.get(w.group[0].id),null);}
});
for(const success of [true,false])test(`configured loop regroup schedules once and uses observed arrival, movement=${success}`,async t=>{
    const scene=world();const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(u=>u.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(u=>u.id===f.id));w.spacing.terrainAt=scene.read;w.distinct();}});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});let issued=0,admitted=null;
    if(!success)for(const c of scene.group.slice(2))w.returns.set(c.id,-11);
    for(let tick=1;tick<=20;tick++){
        w.step(tick);const moves=w.calls.filter(c=>c.method==='move');
        if(w.game.flagRaid.regroup){issued+=moves.length;assert(moves.every(c=>scene.group.slice(2).some(u=>u.id===c.id)));}
        if(w.game.flagRaid.contest?.localMelee){admitted=tick;break;}
        if(success)w.observe(moves);
    }
    assert(issued>0);assert.equal(admitted!==null,success);
});

test('assembly route handles a blocking wall without moving existing support',()=>{
    const w=world();const occupied=new Set(w.o.creeps.map(cell));
    w.read=p=>p.y===35&&p.x>=26&&p.x<=34&&!occupied.has(cell(p))?1:0;
    let p=plan(w),joined=false;
    for(let tick=2;tick<=30;tick++){
        next(w,p);p=plan(w,p.state);
        if(w.group.slice(1).every(c=>range(c,w.group[0])<=3)){joined=true;break;}
    }
    assert(joined,'follow a safe route around the wall to held healer support');
});
test('shared assembly field rejects oversized windows before terrain work',()=>{
    const w=world();[[50,50],[49,49],[26,26],[74,74]].forEach(([x,y],i)=>Object.assign(w.group[i],{x,y}));
    const p=planQuietAssembly(w.o,w.group,{read:()=>assert.fail('oversized window read')});
    assert.equal(p.reason,'window-limit');assert.equal(p.work.cells,0);assert.equal(p.moves.size,0);
});
test('maximum fitting assembly field stays within shared bounds',()=>{
    const w=world();[[50,50],[49,49],[35,35],[66,66]].forEach(([x,y],i)=>Object.assign(w.group[i],{x,y}));
    w.o.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:90+Math.floor(i/4)}));
    const p=planQuietAssembly(w.o,w.group,{read:()=>0});
    assert.equal(p.work.cells,1600);assert.equal(p.status,'planned');
    for(const[k,cap]of Object.entries(groupDetourLimits))assert(p.work[k]<=cap,k);
});

test('regroup leaves an actor waiting for observed flag ownership in place',()=>{
    const w=world();Object.assign(w.o.flags.find(f=>f.id==='near'),{x:w.group[2].x,y:w.group[2].y,my:undefined});
    let p=plan(w);w.o.tick=2;p=plan(w,p.state);
    assert.equal(p.diagnostic.regroup,undefined);assert.equal(p.moves.get(w.group[2].id),null);
});
