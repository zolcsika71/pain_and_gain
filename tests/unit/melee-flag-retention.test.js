// Generated observations and supplied ownership; no combat or scoring engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {meleeRecoveryWorld, cell, range} from '../fixtures/local-melee-recovery-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const {planFlagContest, validFlagContestState, flagContestLimits} = await import(
    process.env.PAG_RETENTION_PARENT ? pathToFileURL(process.env.PAG_RETENTION_PARENT).href : '../../src/strategy/flag-raid-contest.js');

function defense(symmetry = 0) {
    const w = meleeRecoveryWorld(symmetry);
    w.goal = w.o.flags.find(f => f.id === 'east');
    Object.assign(w.goal, w.project({x:50,y:40}));
    w.o.flags.forEach(f => f.my = ['east','north','near','far'].includes(f.id));
    // Sole melee opponent is within the defense assessment, outside flag range6.
    Object.assign(w.guard, w.project({x:41,y:49}));
    [[49,41],[51,41],[50,40],[50,41]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    w.o.tick = 261;
    w.state = {phase:'active',mode:'contest',flagId:w.goal.id,ids:w.group.map(c=>c.id),
        started:200,defenseStarted:213,arrivalWait:null,stalls:0,enemyHits:w.guard.hits,owner:'own',localMelee:true};
    return w;
}
function plan(w, previous = w.state) {
    const before = JSON.stringify([w.o,previous]);
    const p = planFlagContest(w.o,previous,w.o.myCreeps,{read:w.read,
        occupied:new Set(w.o.creeps.filter(c=>c.hits>0).map(cell)),groupTravelDetour:true,localGroup:true});
    assert.equal(JSON.stringify([w.o,previous]),before);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,true));
    for(const [k,n] of Object.entries(p.diagnostic.work))assert(n<=flagContestLimits[k],k);
    return p;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`income-critical melee flag stays occupied after defense expiry, symmetry=${symmetry}`,()=>{
    const w=defense(symmetry);let p;
    for(;w.o.tick<511;w.o.tick++){
        p=plan(w);assert.equal(p.diagnostic.phase,'guard');assert.equal(p.diagnostic.budget,'retention');
        assert.equal(p.diagnostic.deadline,w.o.tick+1);assert.equal(p.state.retainedAt,w.o.tick);
        assert.equal(p.state.started,200);assert.equal(p.state.defenseStarted,213);
        assert.deepEqual(p.state.ids,w.group.map(c=>c.id));assert.deepEqual([...p.moves],w.group.map(c=>[c.id,null]));
        assert.equal(p.diagnostic.work.neighbours,0);assert(!p.diagnostic.detour);
        w.state=p.state;
    }
});
const changes={
    injury:w=>w.group[1].hits=w.group[1].hitsMax*.79,
    weapon:w=>w.group[1].body.forEach(p=>{if(p.type==='attack')p.hits=0;}),
    healer:w=>w.group[0].body.forEach(p=>{if(p.type==='heal')p.hits=0;}),
    support:w=>Object.assign(w.group[1],{x:54,y:41}),
    remote:w=>Object.assign(w.group[0],{x:46,y:41}),
    vacant:w=>Object.assign(w.group[2],{x:51,y:40}),
    lost:w=>w.goal.my=false,
    neutral:w=>w.goal.my=undefined,
    deficit:w=>w.o.flags.find(f=>f.id==='north').my=false,
    redundant:w=>w.o.flags.find(f=>f.id==='centre').my=true,
    closure:w=>Object.assign(w.o.myCreeps.find(c=>c.id==='bow1'),{x:48,y:41}),
    closeGuard:w=>Object.assign(w.guard,{x:44,y:46}),
    reserve:w=>Object.assign(w.o.enemies.find(c=>c.id==='foe4'),{x:52,y:49}),
    strength:w=>w.group.slice(1).forEach(c=>{let kept=false;c.body.forEach(p=>{
        if(p.type==='attack'){if(kept)p.hits=0;kept=true;}
    });}),
    end:w=>w.o.tick=2000,
};
for(const [name,change] of Object.entries(changes))for(const retained of [false,true])test(`retention releases on ${name}, already retained=${retained}`,()=>{
    const w=defense();if(retained){w.state=plan(w).state;w.o.tick++;}change(w);
    const p=plan(w);assert.equal(p.state.phase,'cooldown');assert.equal(p.diagnostic.phase,'withdraw');assert(!p.state.retainedAt);
});
test('original defense clock and travel deadline are unchanged before retention',()=>{
    const w=defense();w.o.tick=260;const p=plan(w);assert.equal(p.diagnostic.budget,'defense');assert.equal(p.diagnostic.deadline,261);
    assert.equal(p.state.retainedAt,undefined);
    w.o.tick=248;w.state.defenseStarted=null;w.state.owner='enemy';w.goal.my=false;
    const q=plan(w);assert.equal(q.diagnostic.budget,'capture-confirmation');assert.equal(q.diagnostic.deadline,249);
    w.o.tick++;const r=plan(w,q.state);assert.equal(r.diagnostic.reason,'capture-unconfirmed');
});
test('approaching pure scouts cannot evict the occupied retained flag, regardless of roster order',()=>{
    for(const reverse of [false,true]){
        const w=defense(),scout=w.o.enemies.find(c=>c.id==='foe12');
        if(reverse){w.o.enemies.reverse();w.o.creeps.reverse();}
        for(let x=56;x>=51;x--){Object.assign(scout,{x,y:40});const p=plan(w);
            assert.equal(p.diagnostic.budget,'retention');assert([...p.moves.values()].every(p=>p===null));
            w.state=p.state;w.o.tick++;}
    }
});
for(const role of ['heal','attack','ranged_attack'])test(`a nominal ${role} body is not a harmless scout`,()=>{
    const w=defense(),scout=w.o.enemies.find(c=>c.id==='foe12');Object.assign(scout,{x:51,y:40});
    scout.body.push({type:role,hits:0});assert.equal(plan(w).diagnostic.reason,'guard-pressure');
});
test('retention state is tick-bound, owned, local melee and beyond the original defense window',()=>{
    const w=defense(),s=plan(w).state,valid=x=>validFlagContestState(x,261,w.o.myCreeps.map(c=>c.id),w.o.flags,true);
    assert(valid(s));
    for(const change of [s=>delete s.retainedAt,s=>s.retainedAt=260,s=>s.retainedAt=262,s=>s.retainedAt='261',
        s=>s.defenseStarted=214,s=>s.defenseStarted=null,s=>delete s.localMelee,s=>s.localMixed=true,
        s=>s.mode='stage',s=>s.owner='enemy',s=>s.arrivalWait=261]){
        const bad=structuredClone(s);change(bad);assert.equal(valid(bad),false,JSON.stringify(bad));
    }
    assert.equal(validFlagContestState(s,261,w.o.myCreeps.map(c=>c.id),w.o.flags,false),false);
});

test('configured loop keeps the captured flag through expiry, then releases on guard return',async t=>{
    const scene=meleeRecoveryWorld();
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(u=>u.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(u=>u.id===f.id));
            w.spacing.terrainAt=scene.read;w.distinct();
        }});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});w.step(1);w.step(2);
    const ids=scene.group.map(c=>c.id),group=ids.map(id=>w.myCreeps.find(c=>c.id===id));
    const guard=w.enemies.find(c=>c.id===scene.guard.id),goal=w.flags.find(f=>f.id===scene.goal.id);
    let expiry=null,retained=0;
    for(let tick=3;tick<100;tick++){
        w.observe(w.calls.filter(c=>c.method==='move'&&ids.includes(c.id)));
        Object.assign(guard,{x:50+Math.min(9,tick-2),y:40});
        if(group.some(c=>cell(c)===cell(goal)))goal.my=true;
        w.step(tick);const c=w.game.flagRaid.contest;
        if(c?.budget==='defense')expiry??=c.deadline;
        if(expiry&&tick>=expiry){
            assert.equal(c?.budget,'retention');assert.equal(c.deadline,tick+1);
            assert(!w.calls.some(c=>ids.includes(c.id)&&['move','moveTo'].includes(c.method)));retained++;
            if(retained===5){Object.assign(guard,{x:goal.x+6,y:goal.y});w.step(tick+1);
                assert.equal(w.game.flagRaid.contest.phase,'withdraw');break;}
        }
    }
    assert.equal(retained,5);assert(group.some(c=>cell(c)===cell(goal)));
});
