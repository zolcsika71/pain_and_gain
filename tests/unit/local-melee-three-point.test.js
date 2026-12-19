// Invented rosters/plain terrain; no retained payload reader or combat engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest,validFlagContestState,flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {meleeRecoveryWorld,meleeIds as ids,cell,range} from '../fixtures/local-melee-recovery-world.js';
import {localWorld} from '../fixtures/local-flag-group-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const frame=w=>w.o.creeps.map(({id,x,y})=>({id,x,y}));
function world(symmetry=0,kind='near') {
    const w=meleeRecoveryWorld(symmetry);
    Object.assign(w.goal,w.project({x:95,y:5}));
    w.goal=w.o.flags.find(f=>f.id===kind);Object.assign(w.goal,w.project({x:50,y:40}),{my:false});
    return w;
}
function plan(w,previous=null,prior=null,options={}) {
    const before=JSON.stringify([w.o,previous,prior]);
    const p=planFlagContest(w.o,previous,prior,{read:w.read,occupied:new Set(w.o.creeps.filter(c=>c.hits>0).map(cell)),groupTravelDetour:true,localGroup:true,...options});
    assert.equal(JSON.stringify([w.o,previous,prior]),before);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,true));
    for(const [k,n]of Object.entries(p.diagnostic?.work??{}))assert(n<=flagContestLimits[k],k);
    for(const [id,q]of p.moves)if(q){assert.equal(range(w.group.find(c=>c.id===id),q),1);assert.equal(w.read(q),0);assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(q)));}
    for(let mask=0;mask<16;mask++){const next=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);assert(next.slice(1).every(c=>range(c,next[0])<=3),'independent support');}
    return p;
}
for(const kind of ['near','east'])for(let symmetry=0;symmetry<8;symmetry++)test(`isolated guarded three-point ${kind} recovery, symmetry=${symmetry}`,()=>{
    const w=world(symmetry,kind),p=plan(w);assert.equal(w.goal.scorePerTick,3);assert.equal(p.state?.localMelee,true);assert.equal(p.state.flagId,w.goal.id);assert.equal(p.state.mode,'contest');assert.deepEqual(p.state.ids,ids);assert.equal(p.diagnostic.deadline,248);
    assert(p.diagnostic.strength[0]>1.25*(p.diagnostic.strength[1]+p.diagnostic.strength[2]));
});
for(let mask=0;mask<16;mask++)test(`three-point partial first movement retains support and clock, mask=${mask}`,()=>{
    const w=world(),p=plan(w),prior=frame(w);assert.equal(p.state?.localMelee,true);
    w.group.forEach((c,i)=>{if(mask&(1<<i)){const q=p.moves.get(c.id);if(q)Object.assign(c,q);}});w.o.tick++;
    const next=plan(w,p.state,prior);assert.equal(next.state.phase,'active');assert.equal(next.state.started,200);assert.equal(next.diagnostic.deadline,248);
});
test('higher-value melee choices retain priority without extra assessments',()=>{
    const w=meleeRecoveryWorld();const low=w.o.flags.find(f=>f.id==='near');Object.assign(low,{x:10,y:40,my:false});Object.assign(w.o.enemies.find(c=>c.id==='foe6'),{x:10,y:40});
    const p=plan(w);assert.equal(p.state?.localMelee,true);assert.equal(p.state.flagId,'centre');assert.equal(p.diagnostic.work.assessments,3); // two ordinary strength failures plus the existing high-value melee assessment
});
test('eligible original quiet mixed group retains first refusal',()=>{
    const w=localWorld();const p=planFlagContest(w.o,null,null,{read:w.read,occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:true,localGroup:true});assert.equal(p.state.localMixed,true);assert.equal(p.state.localMelee,undefined);
});
for(const [name,mutate]of [
    ['opening',w=>w.o.tick=1],['not behind',w=>w.o.flags.forEach(f=>f.my=true)],
    ['injured member',w=>w.group[1].hits--],['fatigued member',w=>w.group[1].fatigue=1],
    ['extra opponent',w=>Object.assign(w.o.enemies.find(c=>c.id==='foe12'),{x:50,y:50})],
    ['nominal hybrid guard',w=>w.guard.body.push({type:'heal',hits:0})],
    ['disarmed fresh guard',w=>w.guard.body.forEach(p=>{if(p.type==='attack')p.hits=0;})],
])test(`guarded three-point admission retains ${name} restriction`,()=>{const w=world();
    // Isolate the tested target from otherwise eligible distant staging guards.
    for(const id of ['foe4','foe5'])w.o.enemies.find(c=>c.id===id).body.push({type:'heal',hits:0});
    mutate(w);assert.equal(plan(w).state?.localMelee,undefined);});
for(const option of ['localGroup','groupTravelDetour'])test(`three-point recovery requires ${option}`,()=>{const w=world();assert.equal(plan(w,null,null,{[option]:false}).state?.localMelee,undefined);});
test('attack-flag capture projection still rejects weakened continuation',()=>{
    const w=world(0,'east'),first=plan(w);assert.equal(first.state?.localMelee,true);const prior=frame(w);w.o.tick++;
    for(const c of w.group.slice(1)){let n=0;for(const p of c.body)if(p.type==='attack'&&n++<3)p.hits=0;c.hits=1300;}
    // Current ownership passes396>240; capture would yield297<=300.
    const p=plan(w,first.state,prior);assert.equal(p.state.phase,'cooldown');assert.equal(p.diagnostic.reason,'unfavourable-strength');
});
test('a blocked three-point contact retains the three-stall bound',()=>{
    const w=world(),occupied=new Set(w.o.creeps.map(cell));w.read=p=>occupied.has(cell(p))?0:1;let p=plan(w);assert.equal(p.state?.localMelee,true);
    for(w.o.tick=201;w.o.tick<=203;w.o.tick++)p=plan(w,p.state,frame(w));assert.equal(p.diagnostic.reason,'stalled');assert.equal(p.state.until,208);
});
for(const symmetry of [0,6])test(`configured loop attacks a three-point guard and observes defense, symmetry=${symmetry}`,async t=>{
    const scene=world(symmetry);const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(u=>u.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(u=>u.id===f.id));w.spacing.terrainAt=scene.read;w.distinct();}});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});w.step(1);let attackTick;
    const group=ids.map(id=>w.myCreeps.find(c=>c.id===id)),guard=w.enemies.find(c=>c.id===scene.guard.id),goal=w.flags.find(f=>f.id===scene.goal.id);
    for(let tick=2;tick<50;tick++){
        w.step(tick);const c=w.game.flagRaid.contest;assert.equal(c?.localMelee,true);assert.equal(w.game.flags[c.flag].scorePerTick,3);assert.equal(c.deadline,50);
        if(group.slice(1).every(c=>range(c,guard)===1)){attackTick=tick;assert.equal(w.calls.filter(c=>c.method==='attack'&&ids.includes(c.id)).length,3);break;}
        w.observe(w.calls.filter(c=>c.method==='move'&&ids.includes(c.id)));
    }
    assert(attackTick!==undefined);assert.equal(guard.hits,1600);assert.equal(goal.my,false);
    guard.hits=0;for(const p of guard.body)p.hits=0;w.distinct=()=>{const live=w.spacing.creeps.filter(c=>c.hits>0);assert.equal(new Set(live.map(cell)).size,live.length);};
    w.step(attackTick+1);assert.equal(w.game.flagRaid.contest.phase,'capture');let defense;
    for(let tick=attackTick+2;tick<50;tick++){
        w.observe(w.calls.filter(c=>c.method==='move'&&ids.includes(c.id)));if(group.some(c=>cell(c)===cell(goal)))goal.my=true;
        w.step(tick);if(w.game.flagRaid.contest.budget==='defense'){defense=tick;assert.equal(w.game.flagRaid.contest.deadline,tick+48);break;}
    }
    assert(defense!==undefined);t.diagnostic(JSON.stringify({supplied:true,symmetry,attackTick,defense,enemyHPBeforeSuppliedDeath:1600}));
});
