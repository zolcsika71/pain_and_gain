// Generated full armies and supplied ownership; no capture/combat engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {safety, cell} from '../fixtures/group-arrival-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';

const regularIds = ['medic','bow1','bow2','guardR2'];
function disable(c, type, n) {
    for (const p of c.body.filter(p => p.type===type && p.hits>0).slice(0,n)) {p.hits=0;c.hits-=100;}
}
function world(options={}) {
    const {points=5,symmetry=0,mixed=false,safe=false,equality=false}=options;
    const owner=Object.hasOwn(options,'owner')?options.owner:false;
    const o=presetFixture();o.tick=2;
    o.myCreeps.forEach((c,i)=>Object.assign(c,{x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:90+Math.floor(i/4)}));
    const ids=mixed?['medic','bow1','bow2','blade']:regularIds;
    const group=ids.map(id=>o.myCreeps.find(c=>c.id===id));
    [[30,40],[30,41],[31,40],[31,41]].forEach(([x,y],i)=>Object.assign(group[i],{x,y}));
    if(mixed)Object.assign(o.myCreeps.find(c=>c.id==='guardR2'),{x:80,y:10});
    const positions={centre:[5,8,points===4],north:[90,90,false],south:[90,88,false],
        east:[92,88,false],west:[94,90,false],near:[5,5,true],far:[94,88,false]};
    for(const f of o.flags){const[x,y,my]=positions[f.id];Object.assign(f,{x,y,my});}
    const goal=o.flags.find(f=>f.id===(points===5?'centre':'north'));
    Object.assign(goal,{x:45,y:40,my:owner});
    const guards=o.enemies.filter(c=>c.body.some(p=>p.type==='ranged_attack')).slice(0,2);
    const healer=o.enemies.find(c=>c.body.some(p=>p.type==='heal'));
    Object.assign(guards[0],{x:57,y:40});Object.assign(healer,{x:56,y:41});
    if(points===4){
        if(mixed)disable(guards[0],'ranged_attack',2);
        else{disable(group[1],'ranged_attack',1);disable(group[2],'ranged_attack',1);}
    }else if(mixed){
        if(owner===false)disable(healer,'heal',1);
        else disable(guards[0],'ranged_attack',1);
    }else{
        Object.assign(guards[1],{x:57,y:41});
        disable(guards[1],'ranged_attack',equality?3:1);
        if(owner!==false&&!equality){disable(guards[0],'ranged_attack',1);disable(healer,'heal',1);}
    }
    if(safe)disable(guards[0],'ranged_attack',points===5&&!mixed?3:2);
    const project=({x,y})=>{
        if(symmetry&1)[x,y]=[y,x];
        if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};
    };
    o.creeps=[...o.myCreeps,...o.enemies];
    for(const c of[...o.creeps,...o.flags])Object.assign(c,project(c));
    assert.equal(new Set(o.creeps.map(cell)).size,28);
    return{o,group,goal,guards,healer,ids,mixed,project};
}
function plan(w,detour=true,previous=null,frame=null){
    const before=JSON.stringify([w.o,previous,frame]);
    const p=planFlagContest(w.o,previous,frame,{read:()=>0,occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:detour,localGroup:w.mixed});
    assert.equal(JSON.stringify([w.o,previous,frame]),before);
    safety(w.o,w.group,p.moves,()=>0,p.diagnostic);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,w.mixed));
    return p;
}
const unsafe=[{points:4,owner:false},{points:5,owner:false},{points:5,owner:undefined}];
for(let symmetry=0;symmetry<8;symmetry++){
    test(`quiet high-value captures reject ownership-induced strength reversal, symmetry=${symmetry}`,()=>{
        for(const scenario of unsafe)for(const detour of[false,true]){
            const w=world({...scenario,symmetry}),p=plan(w,detour);
            assert.equal(p.state,null,JSON.stringify({scenario,detour}));assert.equal(p.moves.size,0);
            assert.equal(p.diagnostic.reason,'no-supported-advantage');
        }
    });
    test(`still favourable high-value captures retain current diagnostics and clocks, symmetry=${symmetry}`,()=>{
        for(const points of[4,5])for(const owner of[false,undefined])for(const detour of[false,true]){
            const w=world({points,owner,symmetry,safe:true}),p=plan(w,detour);
            assert.equal(p.state?.flagId,w.goal.id);assert.deepEqual(p.state.ids,regularIds);
            assert.equal(p.diagnostic.deadline,50);
            if(points===4&&owner===false){
                assert.equal(p.diagnostic.strength[0],128);
                assert(Math.abs(p.diagnostic.strength[1]-35.2)<1e-10);
                assert.equal(p.diagnostic.strength[2],36,'diagnostics describe current enemy healing, not projected54');
            }
        }
    });
    test(`mixed capture screens post-transfer strength without giving melee ranged credit, symmetry=${symmetry}`,()=>{
        for(const scenario of unsafe)for(const safe of[false,true]){
            const w=world({...scenario,symmetry,mixed:true,safe}),p=plan(w);
            if(safe){assert.equal(p.state?.flagId,w.goal.id);assert.equal(p.state.localMixed,true);assert.deepEqual(p.state.ids,w.ids);}
            else{assert.equal(p.state,null);assert.equal(p.moves.size,0);}
        }
    });
}
test('strict high-value projection rejects equality and allows a weaker opponent',()=>{
    for(const safe of[false,true]){
        // Neutral vulnerability: current144>1.25*(72+36); projected144==1.25*(79.2+36).
        const w=world({owner:undefined,equality:true,safe}),p=plan(w);
        if(safe)assert.equal(p.state?.flagId,w.goal.id);else assert.equal(p.state,null);
    }
});
test('rejected high-value choice leaves the existing safe three-point fallback available',()=>{
    const w=world(),alternative=w.o.flags.find(f=>f.id==='east');
    Object.assign(alternative,{x:30,y:57,my:undefined});
    assert.equal(plan(w).state?.flagId,alternative.id);
});
test('guarded contact and staging retain their original current-strength admission',()=>{
    for(const distance of[14,44]){
        const w=world();
        Object.assign(w.goal,{x:31+distance,y:40});
        Object.assign(w.guards[0],{x:w.goal.x+5,y:w.goal.y});
        Object.assign(w.guards[1],{x:w.goal.x+12,y:w.goal.y+1});
        Object.assign(w.healer,{x:w.goal.x+11,y:w.goal.y+1});
        const p=plan(w);assert.equal(p.state?.flagId,w.goal.id);
        assert.equal(p.state.mode,distance===14?'contest':'stage');
    }
});
test('already-owned local defense needs no hypothetical second transfer',()=>{
    const w=world({safe:true});
    for(const c of w.group)Object.assign(c,{x:c.x+14,y:c.y});w.goal.my=true;
    w.o.enemies.forEach((c,i)=>Object.assign(c,{x:90+i%4,y:90+Math.floor(i/4)}));
    const previous={phase:'cooldown',until:2,defendedFlagId:w.goal.id};
    for(const f of w.o.flags)f.my=true;
    assert.equal(plan(w,true,previous).state?.defenseStarted,2);
});
test('active travel remains current-observation driven; ownership alone can release it',()=>{
    const w=world(),previous={phase:'active',mode:'travel',flagId:w.goal.id,ids:w.ids,started:2,
        defenseStarted:null,arrivalWait:null,stalls:0,enemyHits:10000,owner:'enemy'};
    const frame=w.o.creeps.map(({id,x,y})=>({id,x,y}));w.o.tick=3;
    const p=plan(w,true,previous,frame);assert.equal(p.state?.flagId,w.goal.id);assert.equal(p.state.started,2);
    w.goal.my=true;w.o.tick=4;
    assert.equal(plan(w,true,p.state,frame).diagnostic.reason,'unfavourable-strength');
});
test('actual configured loop declines the high-value reversal before spending a travel episode',async t=>{
    const scene=world(),w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(s=>s.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(s=>s.id===f.id));
            w.spacing.terrainAt=()=>0;w.distinct();
        }});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});
    for(const tick of[1,2]){w.step(tick);assert(!w.game.flagRaid.contest?.members);}
    assert.equal(w.game.flagRaid.contest.reason,'no-supported-advantage');
});
