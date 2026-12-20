// Invented complete rosters and supplied steps/ownership, not a combat engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {pathToFileURL} from 'node:url';
import {meleeRecoveryWorld, cell, range} from '../fixtures/local-melee-recovery-world.js';
const {planFlagContest, validFlagContestState, flagContestLimits} = await import(
    process.env.PAG_DEPARTURE_PARENT ? pathToFileURL(process.env.PAG_DEPARTURE_PARENT).href : '../../src/strategy/flag-raid-contest.js');
const frame = w => w.o.myCreeps.map(({id,x,y}) => ({id,x,y}));
function plan(w, previous = null, prior = null) {
    const before=JSON.stringify([w.o,previous,prior]);
    const p=planFlagContest(w.o,previous,prior,{read:w.read,occupied:new Set(w.o.creeps.filter(c=>c.hits>0).map(cell)),groupTravelDetour:true,localGroup:true});
    assert.equal(JSON.stringify([w.o,previous,prior]),before);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags,true));
    for(const [k,n] of Object.entries(p.diagnostic?.work??{}))assert(n<=flagContestLimits[k],k);
    for(const [id,q] of p.moves)if(q){
        assert.equal(range(w.o.myCreeps.find(c=>c.id===id),q),1);assert.equal(w.read(q),0);
        assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(q)),'current vacancy');
    }
    if(p.state?.phase==='active')for(let mask=0;mask<16;mask++){
        const next=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        assert(next.slice(1).every(c=>range(c,next[0])<=3),'all independent outcomes stay supported');
    }
    return p;
}
function departed(symmetry=0) {
    const w=meleeRecoveryWorld(symmetry);const admitted=plan(w);
    [[46,40],[47,39],[47,40],[47,41]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    Object.assign(w.guard,w.project({x:57,y:40}));w.o.tick++;
    return {w,admitted,prior:frame(w)};
}
for(let symmetry=0;symmetry<8;symmetry++)test(`departed guard yields supported flag capture on original clock, symmetry=${symmetry}`,()=>{
    const {w,admitted}=departed(symmetry);let p=admitted,prior=frame(w),occupiedAt=null,defenseAt=null;
    for(;w.o.tick<215;w.o.tick++){
        if(w.group.some(c=>cell(c)===cell(w.goal))){occupiedAt??=w.o.tick;w.goal.my=true;}
        p=plan(w,p.state,prior);assert.equal(p.state.phase,'active');assert.equal(p.state.localMelee,true);
        assert.equal(p.state.started,200);assert.deepEqual(p.state.ids,admitted.state.ids);
        assert(['capture','guard','travel'].includes(p.diagnostic.phase));assert.notEqual(p.diagnostic.detour?.reason,'bounded-melee-approach');
        if(p.state.defenseStarted!==null){defenseAt=w.o.tick;assert.equal(p.diagnostic.deadline,defenseAt+48);break;}
        assert.equal(p.diagnostic.deadline,248);
        prior=frame(w);for(const [id,q] of p.moves)if(q){
            const actor=w.group.find(c=>c.id===id);assert(range(q,w.goal)<=range(actor,w.goal),'move toward flag');Object.assign(actor,q);
        }
    }
    assert(occupiedAt!==null&&defenseAt!==null,'supplied vacant-flag arrival and ownership must lead to local defense');
});
test('returning guard resumes original contact without renewing travel',()=>{
    const {w,admitted,prior}=departed();const capture=plan(w,admitted.state,prior);assert.equal(capture.diagnostic.phase,'capture');
    Object.assign(w.guard,{x:50,y:40});w.o.tick++;
    const returned=plan(w,capture.state,frame(w));assert.equal(returned.diagnostic.phase,'engage');assert.equal(returned.diagnostic.deadline,248);
});
test('disarmed departed nominal guard also permits flag progress',()=>{
    const {w,admitted,prior}=departed();for(const part of w.guard.body)if(part.type==='attack')part.hits=0;w.guard.hits=800;
    const p=plan(w,admitted.state,prior);assert.equal(p.diagnostic.phase,'capture');assert.equal(p.diagnostic.deadline,248);
});
for(const kind of ['reserve','ranged-hybrid','healer-hybrid','injured','no-weapon','no-healer','stage','unsupported','deadline','local-group-off'])test(`departure preserves ${kind} gate`,()=>{
    const {w,admitted,prior}=departed();
    if(kind==='reserve')Object.assign(w.o.enemies.find(c=>c.id==='foe12'),{x:51,y:42});
    if(kind.endsWith('hybrid'))w.guard.body.push({type:kind==='ranged-hybrid'?'ranged_attack':'heal',hits:0});
    if(kind==='injured')w.group[1].hits=w.group[1].hitsMax*.79;
    if(kind==='no-weapon')for(const b of w.group[1].body)if(b.type==='attack')b.hits=0;
    if(kind==='no-healer')for(const b of w.group[0].body)if(b.type==='heal')b.hits=0;
    if(kind==='stage')admitted.state.mode='stage';
    if(kind==='unsupported')Object.assign(w.group[1],{x:60,y:40});
    if(kind==='deadline')w.o.tick=248;
    let p;
    if(kind==='local-group-off')p=planFlagContest(w.o,admitted.state,prior,{read:w.read,occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:true,localGroup:false});
    else p=plan(w,admitted.state,prior);
    assert.equal(p.state.phase,'cooldown');
    if(kind==='deadline')assert.equal(p.diagnostic.reason,'deadline');
});
test('fresh admission still rejects an off-flag guard',()=>{
    const {w}=departed();for(const id of ['foe4','foe5'])w.o.enemies.find(c=>c.id===id).body.push({type:'heal',hits:0});
    assert.notEqual(plan(w).state?.localMelee,true);
});
test('no issued movement still expires the three-stall allowance',()=>{
    const {w,admitted,prior}=departed();let p=plan(w,admitted.state,prior);
    for(w.o.tick=202;w.o.tick<=203;w.o.tick++)p=plan(w,p.state,frame(w));
    assert.equal(p.diagnostic.reason,'stalled');assert.equal(p.state.until,208);
});
test('current occupied flag is never a proposed destination',()=>{
    const {w,admitted,prior}=departed();const blocker=w.o.myCreeps.find(c=>c.id==='scout');
    Object.assign(blocker??w.o.myCreeps.find(c=>!w.group.includes(c)),{x:w.goal.x,y:w.goal.y});
    const p=plan(w,admitted.state,prior);for(const q of p.moves.values())if(q)assert.notEqual(cell(q),cell(w.goal));
});

for(const symmetry of [0,6])test(`configured loop captures the supplied vacated objective, symmetry=${symmetry}`,async t=>{
    const scene=meleeRecoveryWorld(symmetry);
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},configure(w){
            for(const c of w.spacing.creeps)Object.assign(c,structuredClone(scene.o.creeps.find(u=>u.id===c.id)));
            for(const f of w.flags)Object.assign(f,scene.o.flags.find(u=>u.id===f.id));
            w.spacing.terrainAt=scene.read;w.distinct();
        }});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});w.step(1);w.step(2);
    assert.equal(w.game.flagRaid.contest?.localMelee,true);
    const ids=scene.group.map(c=>c.id),group=ids.map(id=>w.myCreeps.find(c=>c.id===id));
    const guard=w.enemies.find(c=>c.id===scene.guard.id),goal=w.flags.find(f=>f.id===scene.goal.id);
    const deadline=w.game.flagRaid.contest.deadline;let departureSeen=false,arrival=null,defense=null;
    for(let tick=3;tick<deadline;tick++){
        w.observe(w.calls.filter(c=>c.method==='move'&&ids.includes(c.id)));
        // Explicitly supplied opponent motion: one cell per observation, then hold.
        Object.assign(guard,scene.project({x:50+Math.min(7,tick-2),y:40}));
        if(group.some(c=>cell(c)===cell(goal))){arrival??=tick;goal.my=true;}
        w.step(tick);const c=w.game.flagRaid.contest;assert.equal(c?.localMelee,true);
        if(range(guard,goal)>6){departureSeen=true;assert.notEqual(c.reason,'guard-pressure');assert.notEqual(c.detour?.reason,'bounded-melee-approach');}
        const moves=w.calls.filter(c=>c.method==='move'&&ids.includes(c.id));assert.equal(new Set(moves.map(c=>c.id)).size,moves.length);
        if(c.budget==='defense'){defense=tick;assert.equal(c.deadline,tick+48);break;}
        assert.equal(c.deadline,deadline);
    }
    assert(departureSeen&&arrival!==null&&defense!==null);assert.equal(guard.hits,guard.hitsMax);
    t.diagnostic(JSON.stringify({suppliedMovementAndOwnership:true,arrival,defense,originalDeadline:deadline}));
});
