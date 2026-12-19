// Generated observations only. No replay payload, opponent AI or damage engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest,validFlagContestState,flagContestLimits,supportFlagWithdrawal} from '../../src/strategy/flag-raid-contest.js';
import {meleeRecoveryWorld,meleeIds as ids,cell,range} from '../fixtures/local-melee-recovery-world.js';
import {localWorld} from '../fixtures/local-flag-group-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const frame = w => w.o.creeps.map(({id,x,y})=>({id,x,y}));
function plan(w, previous=null, prior=null, enabled=true) {
    const before=JSON.stringify([w.o,previous,prior]);
    const p=planFlagContest(w.o,previous,prior,{read:w.read,occupied:new Set(w.o.creeps.filter(c=>c.hits>0).map(cell)),groupTravelDetour:enabled,localGroup:enabled});
    assert.equal(JSON.stringify([w.o,previous,prior]),before);
    for(const [k,v]of Object.entries(p.diagnostic?.work??{}))assert(v<=flagContestLimits[k],k);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,enabled || p.state?.localMelee === true));
    return p;
}
function safe(w,p){
    const destinations=[];
    for(const [id,next]of p.moves)if(next){
        const c=w.group.find(c=>c.id===id);assert.equal(range(c,next),1);assert.equal(w.read(next),0);assert.equal(c.fatigue,0);
        assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(next)));destinations.push(cell(next));
        for(const e of w.o.enemies.filter(c=>c.hits>0&&c!==w.guard)){
            const has=k=>e.body.some(p=>p.type===k&&p.hits>0);
            if(has('attack')||has('ranged_attack'))assert(range(next,e)-(has('ranged_attack')?3:1)-(has('move')?1:0)>=8);
        }
        if(id===ids[0]&&w.guard.hits>0)assert(range(next,w.guard)>=3,'healer outside current/next melee reach');
    }
    assert.equal(new Set(destinations).size,destinations.length);
    for(let mask=0;mask<16;mask++){
        const next=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        assert(next.slice(1).every(c=>range(c,next[0])<=3),`independent support ${mask}`);
    }
}
for(let symmetry=0;symmetry<8;symmetry++)test(`local melee formation admits isolated guarded objective, symmetry=${symmetry}`,()=>{
    const w=meleeRecoveryWorld(symmetry),p=plan(w);
    assert.equal(p.state?.localMelee,true);assert.equal(p.state.mode,'contest');assert.deepEqual(p.state.ids,ids);
    assert.equal(p.diagnostic.localMelee,true);assert.equal(p.diagnostic.deadline,248);
    assert(Math.abs(p.diagnostic.strength[0]-475.2)<1e-9);assert.deepEqual(p.diagnostic.strength.slice(1),[240,0]);
    assert(p.diagnostic.strength[0]>1.25*(p.diagnostic.strength[1]+p.diagnostic.strength[2]));safe(w,p);
});
test('disabled local-group option retains ordinary rejection',()=>{
    const p=plan(meleeRecoveryWorld(),null,null,false);assert.equal(p.state,null);assert.equal(p.diagnostic.reason,'no-supported-advantage');
});
test('ordinary groups and quiet mixed groups retain first refusal',()=>{
    for(const ordinary of [false,true]){
        const w=localWorld();
        if(ordinary)Object.assign(w.o.myCreeps.find(c=>c.id==='guardR2'),w.project({x:31,y:41}));
        const p=plan(w);assert.equal(p.state?.phase,'active');assert.equal(p.state.localMelee,undefined);
        assert.equal(p.state.localMixed,ordinary?undefined:true);
    }
});
test('declared movement reaches current melee attack range before capture is supplied',()=>{
    const w=meleeRecoveryWorld();let p=plan(w),prior;assert.equal(p.state?.localMelee,true);
    const start=w.o.tick;let attackTick;
    for(;w.o.tick<start+48;w.o.tick++){
        safe(w,p);assert.equal(p.state.started,start);assert.equal(p.diagnostic.deadline,start+48);
        if(w.group.slice(1).every(c=>range(c,w.guard)<=1)){attackTick=w.o.tick;break;}
        prior=frame(w);const state=p.state;
        for(const [id,next]of p.moves)if(next)Object.assign(w.group.find(c=>c.id===id),next);
        w.o.tick++;p=plan(w,state,prior);w.o.tick--;
        assert.equal(p.state?.phase,'active');
    }
    assert(attackTick!==undefined,'all three functioning melee actors must actually reach range1');
    assert.equal(w.goal.my,false,'no capture/damage resolver exists');
});
for(const [name,change]of [
    ['opening',w=>w.o.tick=1],
    ['no income deficit',w=>{w.o.flags.find(f=>f.id==='north').my=true;}],
    ['damaged local member',w=>w.group[1].hits--],
    ['fatigued local member',w=>w.group[1].fatigue=1],
    ['local MOVE loss',w=>w.group[1].body.forEach(p=>{if(p.type==='move')p.hits=0;})],
    ['local ATTACK loss',w=>w.group[1].body.forEach(p=>{if(p.type==='attack')p.hits=0;})],
    ['destroyed off-role part',w=>w.group[1].body.push({type:'ranged_attack',hits:0})],
    ['fourth local weapon',w=>Object.assign(w.o.myCreeps.find(c=>c.id==='guardM2'),w.project({x:30,y:42}))],
    ['unsupported member',w=>Object.assign(w.group[1],w.project({x:26,y:39}))],
    ['unoccupied target',w=>Object.assign(w.guard,w.project({x:51,y:40}))],
    ['guard nominal healer hybrid',w=>w.guard.body.push({type:'heal',hits:0})],
    ['ranged guard',w=>w.guard.body.forEach(p=>{if(p.type==='attack')p.type='ranged_attack';})],
    ['ranged reserve',w=>Object.assign(w.o.enemies.find(c=>c.id==='foe1'),w.project({x:50,y:50}))],
    ['healing reserve',w=>Object.assign(w.o.enemies.find(c=>c.id==='foe0'),w.project({x:50,y:50}))],
    ['unarmed rival',w=>Object.assign(w.o.enemies.find(c=>c.id==='foe12'),w.project({x:50,y:50}))],
    ['other pressure outside target envelope',w=>Object.assign(w.o.enemies.find(c=>c.id==='foe1'),w.project({x:20,y:40}))],
    ['no remaining geometric scoring time',w=>w.o.tick=1999],
])test(`does not admit new melee recovery with ${name}`,()=>{
    const w=meleeRecoveryWorld();
    // Keep this a rejection control for the selected target: distant guards
    // are nominal hybrids, so the new staging tier cannot select them instead.
    for(const id of ['foe4','foe5'])w.o.enemies.find(c=>c.id===id).body.push({type:'heal',hits:0});
    change(w);assert.equal(plan(w).state?.localMelee,undefined);
});
test('existing option gates and marked state are validated, not silently downgraded',()=>{
    const w=meleeRecoveryWorld(),p=plan(w),roster=w.o.myCreeps.map(c=>c.id);assert(p.state.localMelee);
    assert.equal(validFlagContestState(p.state,200,roster,w.o.flags),false);
    for(const localMelee of [false,'true'])assert.equal(validFlagContestState({...p.state,localMelee},200,roster,w.o.flags,true),false);
    assert.equal(validFlagContestState({...p.state,mode:'travel'},200,roster,w.o.flags,true),false);
    assert.equal(validFlagContestState({...p.state,localMixed:true},200,roster,w.o.flags,true),false);
    w.o.tick++;const next=plan(w,p.state,frame(w),false);assert.equal(next.diagnostic.reason,'local-group-disabled');
    assert.equal(next.state.localMelee,true);assert.equal(next.diagnostic.localMelee,true);
});
test('current safety loss releases; a sole departing guard retains the objective',()=>{
    for(const kind of ['health','role','reinforcement','guard-leash','closure']){
        const w=meleeRecoveryWorld(),first=plan(w);w.o.tick++;
        if(kind==='health')w.group[1].hits=w.group[1].hitsMax*.79;
        if(kind==='role')w.group[1].body[0].type='ranged_attack';
        if(kind==='reinforcement')Object.assign(w.o.enemies.find(c=>c.id==='foe1'),w.project({x:50,y:50}));
        if(kind==='guard-leash')Object.assign(w.guard,w.project({x:57,y:40}));
        if(kind==='closure')Object.assign(w.o.myCreeps.find(c=>c.id==='guardM2'),w.project({x:30,y:42}));
        const p=plan(w,first.state,frame(w));
        if(kind==='guard-leash'){
            assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.phase,'capture');
            assert.equal(p.state.started,200);assert.equal(p.diagnostic.deadline,248);
            continue;
        }
        assert.equal(p.state.phase,'cooldown',kind);
        assert.equal(p.diagnostic.reason,kind==='health'||kind==='role'?'capability-or-health':kind==='closure'?'outside-support':'guard-pressure');
    }
});
test('blocked and withheld movement release under the original three-stall rule',()=>{
    for(const blocked of [false,true]){
        const w=meleeRecoveryWorld();if(blocked){const occupied=new Set(w.o.creeps.map(cell));w.read=p=>occupied.has(cell(p))?0:1;}
        let p=plan(w);assert.equal(p.state.localMelee,true);
        for(w.o.tick=201;w.o.tick<=203;w.o.tick++)p=plan(w,p.state,frame(w));
        assert.equal(p.diagnostic.reason,'stalled');assert.equal(p.state.until,208);assert.equal(p.state.localMelee,true);
    }
});
test('declared local contact is safe for healer, permits melee attacks and never substitutes ranged damage',()=>{
    const w=meleeRecoveryWorld();let p=plan(w);const prior=frame(w);
    [[46,40],[49,39],[49,40],[49,41]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));w.o.tick++;
    p=plan(w,p.state,prior);assert.equal(p.state.phase,'active');assert.equal(p.state.localMelee,true);safe(w,p);
    assert(w.group.slice(1).every(c=>range(c,w.guard)===1));assert.equal(range(w.group[0],w.guard),4);
    assert(p.diagnostic.strength[0]>1.25*(p.diagnostic.strength[1]+p.diagnostic.strength[2]));
});
test('supplied guard death/ownership starts observed local defense without renewing travel',()=>{
    const w=meleeRecoveryWorld();let p=plan(w);const start=w.o.tick,prior=frame(w);
    // This is an explicit new observation, not damage resolved by proposed moves.
    w.guard.hits=0;w.goal.my=true;
    [[47,40],[49,39],[49,40],[49,41]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));w.o.tick++;
    p=plan(w,p.state,prior);assert.equal(p.state.started,start);assert.equal(p.state.defenseStarted,201);
    assert.equal(p.diagnostic.budget,'defense');assert.equal(p.diagnostic.deadline,249);safe(w,p);
    const held=p.state;w.o.tick=249;const terminal=plan(w,held,frame(w));assert.equal(terminal.diagnostic.reason,'defense-deadline');
    w.o.tick=202;w.goal.my=false;assert.equal(plan(w,held,frame(w)).diagnostic.reason,'territory-lost');
});
for(const symmetry of [0,6])test(`actual configured loop reaches observed melee attack opportunity, symmetry=${symmetry}`,async t=>{
    const scene=meleeRecoveryWorld(symmetry);
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},
        configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(u=>u.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(u=>u.id===f.id));w.spacing.terrainAt=scene.read;w.distinct();
        }});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});w.step(1);let attackTick;
    for(let tick=2;tick<=49;tick++){
        w.step(tick);const c=w.game.flagRaid.contest;
        assert.equal(c?.localMelee,true);assert.equal(c.deadline,50);assert.equal(c.budget,'travel');
        assert.deepEqual(c.members.map(i=>w.game.creeps[i].id),ids);
        const observed=w.myCreeps.filter(c=>ids.slice(1).includes(c.id)&&range(c,w.enemies.find(c=>c.id===scene.guard.id))<=1);
        for(const a of w.calls.filter(c=>c.method==='attack'&&ids.includes(c.id)))assert(observed.some(c=>c.id===a.id),'attacks use current range');
        if(observed.length===3){attackTick=tick;assert.equal(w.calls.filter(c=>c.method==='attack'&&ids.includes(c.id)).length,3);break;}
        w.observe(w.calls.filter(c=>c.method==='move'));
    }
    assert(attackTick!==undefined);t.diagnostic(JSON.stringify({supplied:true,symmetry,attackTick,enemyHPUnchanged:scene.guard.hits}));
});

for(let mask=0;mask<16;mask++)test(`partial observed first-step outcome retains melee support and fixed travel clock, mask=${mask}`,()=>{
    const w=meleeRecoveryWorld();let p=plan(w),prior=frame(w);
    w.group.forEach((c,i)=>{if(mask&(1<<i)){const next=p.moves.get(c.id);if(next)Object.assign(c,next);}});
    w.o.tick++;p=plan(w,p.state,prior);assert.equal(p.state.phase,'active');assert.equal(p.state.started,200);
    assert.equal(p.diagnostic.deadline,248);safe(w,p);
});
test('melee cooldown reuses supported escape subsets and releases urgent escape',()=>{
    for(const urgent of [false,true]){
        const w=meleeRecoveryWorld(),first=plan(w);
        const contest={state:{phase:'cooldown',until:205,ids:first.state.ids.slice(),localMelee:true},moves:new Map(),
            diagnostic:{work:{assessments:0,neighbours:0,supportPairs:0,withdrawalSubsets:0}}};
        const escapes=new Map(w.group.map(c=>[c.id,{x:c.x,y:c.y-1}]));
        supportFlagWithdrawal(w.o,contest,escapes,p=>urgent?2:45-p.y);
        if(urgent){assert.equal(contest.state.ids,undefined);assert.equal(contest.moves.size,0);}
        else {assert.equal(contest.diagnostic.withdrawal,'supported');assert.equal(contest.diagnostic.work.withdrawalSubsets,16);
            assert.equal(contest.diagnostic.work.supportPairs,192);safe(w,contest);}
    }
});

test('projected capture power must pass the same strict strength factor on continuation',()=>{
    const w=meleeRecoveryWorld(),first=plan(w);w.o.tick++;
    for(const c of w.group.slice(1)){
        let lost=0;for(const part of c.body)if(part.type==='attack'&&lost++<2)part.hits=0;
        c.hits=1400;
    }
    // Six functioning ATTACK per actor still pass current ownership (356.4>300),
    // but capture removes enemy vulnerability and raises our incoming (324<330).
    assert(3*6*30*.6*1.1>1.25*240);assert(3*6*30*.6<1.25*240*1.1);
    const p=plan(w,first.state,frame(w));assert.equal(p.diagnostic.reason,'unfavourable-strength');
    assert.equal(p.state.phase,'cooldown');assert.equal(p.moves.size,0);
});
