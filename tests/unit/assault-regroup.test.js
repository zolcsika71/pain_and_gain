// Invented geometry. Supplied arrivals do not resolve combat or predict wins.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {world} from '../fixtures/concentrated-assault-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {groupDetourLimits} from '../../src/strategy/group-travel-detour.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const {planFlagRaid}=await import(process.env.PAG_ASSAULT_REGROUP_BASELINE
    ?pathToFileURL(process.env.PAG_ASSAULT_REGROUP_BASELINE):new URL('../../src/strategy/flag-raid.js',import.meta.url));
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=c=>`${c.x},${c.y}`;
const options={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:true,
    CostMatrix:TestCostMatrix,search:()=>({path:[],incomplete:true,ops:0})};
function scene(symmetry=0){
    const w=world(symmetry);w.o.tick=1;
    [[35,40],[34,39],[36,40],[34,41],[3,40]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    Object.assign(w.goal,w.project({x:60,y:40}));
    ['foe3','foe1','foe2','foe0'].forEach((id,i)=>Object.assign(w.o.enemies.find(c=>c.id===id),w.project({x:60+i%2,y:40+Math.floor(i/2)})));
    return w;
}
function plan(w,previous=null,overrides={}){
    const p=planFlagRaid(w.o,previous,{...options,terrainAt:w.read??(()=>0),...overrides});
    assert.equal(p.state.phase,'active',p.state.reason);assert.equal(p.moves.size,14);
    const steps=[...p.moves.values()].filter(Boolean);assert.equal(new Set(steps.map(cell)).size,steps.length);
    for(const[id,q]of p.moves)if(q){assert.equal(range(w.o.myCreeps.find(c=>c.id===id),q),1);assert(!w.o.creeps.some(c=>cell(c)===cell(q)));}
    if(p.diagnostic.regroup){for(const[k,cap]of Object.entries(groupDetourLimits))assert(p.diagnostic.regroup.work[k]<=cap,k);assert(p.diagnostic.regroup.work.selectionChecks<=3136);}
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`fourth melee rejoins before unchanged assault admission orientation=${symmetry}`,()=>{
    const w=scene(symmetry);let p=plan(w),gathered=0,admitted=null;
    for(let tick=2;tick<=60;tick++){
        w.o.tick=tick;p=plan(w,p.state);
        if(p.state.assault?.phase==='active'){admitted=tick;assert.equal(p.state.assault.started,tick);assert.equal(p.diagnostic.assault.deadline,tick+48);break;}
        assert.equal(p.state.assault,undefined);
        const r=p.diagnostic.regroup;assert.equal(r?.members.length,5);assert.equal(r.status,'planned');
        if(r.reason==='bounded-melee-staging-follow'){
            assert(w.group.slice(1).every(c=>range(c,w.group[0])<=3),'staging starts only after observed assembly');
            for(const c of w.group){const q=p.moves.get(c.id);if(q)Object.assign(c,q);}
        }else{
            for(const c of w.group.slice(0,4))assert.equal(p.moves.get(c.id),null,'existing support stays still during assembly');
            const q=p.moves.get(w.group[4].id);assert(q);Object.assign(w.group[4],q);gathered++;
        }
    }
    assert(gathered>0);assert(admitted!==null);
});
for(const enabled of [false,true])test(`gate=${enabled} controls only the additional regroup`,()=>{
    const w=scene();let p=plan(w,null,{concentratedAssault:enabled});w.o.tick=2;p=plan(w,p.state,{concentratedAssault:enabled});
    assert.equal(p.diagnostic.regroup?.members.length,enabled?5:undefined);
    assert.equal([...p.moves.values()].some(Boolean),enabled);
});
test('failed fourth movement preserves current support and does not start an assault clock',()=>{
    const w=scene();let p=plan(w);
    for(let tick=2;tick<=60;tick++){
        w.o.tick=tick;p=plan(w,p.state);assert.equal(p.diagnostic.regroup?.members.length,5);assert.equal(p.state.assault,undefined);
        for(const c of w.group.slice(0,4))assert.equal(p.moves.get(c.id),null);
    }
});
for(const [name,change]of [
    ['injured fourth',w=>w.group[4].hits--],['fatigued fourth',w=>w.group[4].fatigue=1],
    ['immobile fourth',w=>w.group[4].body.filter(p=>p.type==='move').forEach(p=>p.hits=0)],
    ['other healer link',w=>Object.assign(w.o.myCreeps.find(c=>c.id==='guardH1'),w.project({x:3,y:39}))],
    ['injured outside scout',w=>{const c=w.o.myCreeps.find(c=>!c.body.some(p=>['attack','ranged_attack','heal'].includes(p.type)));Object.assign(c,w.project({x:35,y:39}));c.hits--;}],
    ['no deficit',w=>w.o.flags.filter(f=>f.scorePerTick===4).forEach(f=>f.my=true)],
])test(`five-member regroup rejects ${name}`,()=>{
    const w=scene();change(w);let p=plan(w);w.o.tick=2;p=plan(w,p.state);assert.notEqual(p.diagnostic.regroup?.members.length,5);
});
test('spent assault cannot recruit again',()=>{
    const w=scene();let p=plan(w);p.state.assault={phase:'finished',reason:'deadline'};w.o.tick=2;p=plan(w,p.state);
    assert.equal(p.diagnostic.regroup,undefined);assert.equal(p.state.assault.reason,'deadline');
});
test('insufficient remaining time declines five-member preparation',()=>{
    const w=scene();let p=plan(w,null,{concentratedAssault:false});
    for(let tick=2;tick<1990;tick++){w.o.tick=tick;p=plan(w,p.state,{concentratedAssault:false});}
    w.o.tick=1990;p=plan(w,p.state);assert.notEqual(p.diagnostic.regroup?.members.length,5);
});
for(const barrier of [false,true])for(const success of [true,false])test(`real loop owns five regroup members with supplied movement=${success}, barrier=${barrier}`,async t=>{
    const source=scene();const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidLocalGroupExperiment:true,
            raidGroupTravelDetourExperiment:true,raidConcentratedAssaultExperiment:true},configure(w){
            for(const c of w.spacing.creeps){const p=source.o.creeps.find(p=>p.id===c.id);Object.assign(c,{x:p.x,y:p.y});}
            for(const f of w.flags)Object.assign(f,source.o.flags.find(p=>p.id===f.id));
        }});
    w.spacing.terrainAt=p=>barrier&&p.x===18&&p.y>=25&&p.y<=55?1:0;w.searchPath=()=>({path:[],incomplete:true,ops:0});
    const fourth=source.group[4].id;if(!success)w.returns.set(fourth,-11);
    let gathered=0,admitted=false;
    for(let tick=1;tick<=60;tick++){
        w.step(tick);const raid=w.game.flagRaid;assert.equal(raid.phase,'active');
        if(raid.assault?.phase==='active'){admitted=true;break;}
        if(raid.regroup){
            gathered++;assert.equal(raid.regroup.members.length,5);
            const calls=w.calls.filter(c=>c.method==='move');
            if(raid.regroup.reason!=='bounded-melee-staging-follow'){assert.equal(calls.length,1);assert.equal(calls[0].id,fourth);}
            else {assert(success);assert(calls.length>0);assert.equal(new Set(calls.map(c=>c.id)).size,calls.length);}
            assert(!w.calls.some(c=>c.method==='moveTo'));
            for(const c of w.myCreeps)assert(raid.ownedMask&(1<<w.spacing.creeps.indexOf(c)));
        }
        if(success)w.observe();
    }
    assert(gathered>0);assert.equal(admitted,success);
});
test('single remote member uses a cell budget even when its endpoint rectangle is oversized',()=>{
    const w=scene();Object.assign(w.group[4],w.project({x:1,y:1}));let p=plan(w);w.o.tick=2;p=plan(w,p.state);
    assert.equal(p.diagnostic.regroup?.reason,'bounded-assembly-route');
    assert(p.moves.get(w.group[4].id));
});
test('oversized fifth member does not suppress an eligible original quartet',()=>{
    const w=scene();Object.assign(w.group[3],w.project({x:31,y:30}));Object.assign(w.group[4],w.project({x:1,y:1}));
    let p=plan(w);w.o.tick=2;p=plan(w,p.state);
    assert.equal(p.diagnostic.regroup?.members.length,4);assert(p.moves.get(w.group[3].id));assert.equal(p.moves.get(w.group[4].id),null);
});
