// Invented complete rosters and supplied observations. No damage/capture engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagContest, validFlagContestState, flagContestLimits} from '../../src/strategy/flag-raid-contest.js';
import {meleeRecoveryWorld, meleeIds as ids, cell, range} from '../fixtures/local-melee-recovery-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';

const frame = w => w.o.creeps.map(({id,x,y}) => ({id,x,y}));
const disarm = c => {for (const p of c.body) if (p.type === 'attack') p.hits = 0; c.hits = 800;};
function contact(w) {
    [[46,40],[49,39],[49,40],[49,41]].forEach(([x,y],i) => Object.assign(w.group[i],w.project({x,y})));
}
function plan(w, previous = null, prior = null) {
    const before = JSON.stringify([w.o,previous,prior]);
    const p = planFlagContest(w.o,previous,prior,{read:w.read,
        occupied:new Set(w.o.creeps.filter(c => c.hits > 0).map(cell)),groupTravelDetour:true,localGroup:true});
    assert.equal(JSON.stringify([w.o,previous,prior]),before,'planner inputs are immutable');
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c => c.id),w.o.flags,true));
    for (const [k,n] of Object.entries(p.diagnostic?.work ?? {})) assert(n <= flagContestLimits[k],k);
    for (const [id,q] of p.moves) if (q) {
        const c = w.group.find(c => c.id === id);
        assert.equal(range(c,q),1); assert.equal(w.read(q),0);
        assert(!w.o.creeps.some(c => c.hits > 0 && cell(c) === cell(q)),'current vacancy');
    }
    for (let mask=0; mask<16; mask++) {
        const next = w.group.map((c,i) => mask & (1<<i) ? p.moves.get(c.id) ?? c : c);
        assert(next.slice(1).every(c => range(c,next[0]) <= 3),'independent support');
    }
    return p;
}
for (let symmetry=0; symmetry<8; symmetry++) test(`disarmed blocker retains contact mission and clock, symmetry=${symmetry}`,() => {
    const w=meleeRecoveryWorld(symmetry), first=plan(w), prior=frame(w);
    assert(first.state.localMelee); contact(w); disarm(w.guard); w.o.tick++;
    const p=plan(w,first.state,prior);
    assert.equal(p.state.phase,'active'); assert.equal(p.diagnostic.phase,'engage');
    assert.equal(p.state.localMelee,true); assert.deepEqual(p.state.ids,ids);
    assert.equal(p.state.started,200); assert.equal(p.diagnostic.deadline,248);
    assert.equal(p.state.stalls,0); assert(Math.abs(p.diagnostic.strength[0]-475.2)<1e-9); assert.deepEqual(p.diagnostic.strength.slice(1),[0,0]);
    assert.equal(w.goal.my,false); assert.equal(w.guard.hits,800);
});
for (let symmetry=0; symmetry<8; symmetry++) test(`disarmed guard away from flag remains the contact focus, symmetry=${symmetry}`,() => {
    const w=meleeRecoveryWorld(symmetry); let p=plan(w), prior=frame(w);
    contact(w); disarm(w.guard); Object.assign(w.guard,w.project({x:51,y:40})); w.o.tick++;
    let reached=false;
    for (let i=0; i<8; i++) {
        p=plan(w,p.state,prior); assert.equal(p.state.phase,'active'); assert.equal(p.diagnostic.phase,'engage');
        assert.equal(p.diagnostic.deadline,248);
        if (i>0 && w.group.slice(1).some(c => range(c,w.guard) === 1)) {reached=true; break;}
        prior=frame(w); for (const [id,q] of p.moves) if(q) Object.assign(w.group.find(c => c.id === id),q);
        w.o.tick++; Object.assign(w.guard,w.project({x:52,y:40}));
    }
    assert(reached,'observed attack access to the displaced guard must precede stall release');
    assert.equal(w.guard.hits,800); assert.equal(w.goal.my,false);
});

test('fresh disarmed blockers do not grant new melee admission',() => {
    const w=meleeRecoveryWorld(); disarm(w.guard);
    // Reject this guard without admitting a different distant staging target.
    for(const id of ['foe4','foe5'])w.o.enemies.find(c=>c.id===id).body.push({type:'heal',hits:0});
    assert.equal(plan(w).state?.localMelee,undefined);
});
for (const kind of ['ranged-hybrid','heal-hybrid','move-only','reserve','member-weapon','member-health'])
    test(`disarming never bypasses ${kind} release`,() => {
        const w=meleeRecoveryWorld(), first=plan(w), prior=frame(w); contact(w); disarm(w.guard); w.o.tick++;
        if (kind.endsWith('hybrid')) w.guard.body.push({type:kind === 'ranged-hybrid' ? 'ranged_attack' : 'heal',hits:0});
        if (kind === 'move-only') for (const p of w.guard.body) if(p.type === 'attack') p.type='move';
        if (kind === 'reserve') Object.assign(w.o.enemies.find(c => c.id === 'foe12'),{x:51,y:42});
        if (kind === 'member-weapon') for (const p of w.group[1].body) if(p.type === 'attack') p.hits=0;
        if (kind === 'member-health') w.group[1].hits = w.group[1].hitsMax*.79;
        const p=plan(w,first.state,prior); assert.equal(p.state.phase,'cooldown');
        assert.equal(p.diagnostic.reason,kind.startsWith('member-') ? 'capability-or-health' : 'guard-pressure');
    });

test('disarmed blocker keeps stall/deadline bounds and death still requires ownership observation',() => {
    const w=meleeRecoveryWorld(), first=plan(w), prior=frame(w); contact(w); disarm(w.guard); w.o.tick++;
    const held=plan(w,first.state,prior); assert.equal(held.state.phase,'active');
    let p=held; for (w.o.tick=202; w.o.tick<=204; w.o.tick++) p=plan(w,p.state,frame(w));
    assert.equal(p.diagnostic.reason,'stalled'); assert.equal(p.state.until,209);
    w.o.tick=248; assert.equal(plan(w,held.state,frame(w)).diagnostic.reason,'deadline');
    w.o.tick=202; w.guard.hits=0;
    p=plan(w,held.state,frame(w)); assert.equal(p.diagnostic.phase,'capture'); assert.equal(p.state.defenseStarted,null);
    w.o.tick++; w.goal.my=true; Object.assign(w.group[0],w.project({x:47,y:40}));
    p=plan(w,p.state,frame(w)); assert.equal(p.state.defenseStarted,203); assert.equal(p.diagnostic.deadline,251);
});

for (const symmetry of [0,6]) test(`configured loop attacks the disarmed blocker before observed capture, symmetry=${symmetry}`,async t => {
    const scene=meleeRecoveryWorld(symmetry);
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true,raidLocalGroupExperiment:true},
        configure(w){
            for (const c of w.spacing.creeps) Object.assign(c,structuredClone(scene.o.creeps.find(u => u.id === c.id)));
            for (const f of w.flags) Object.assign(f,scene.o.flags.find(u => u.id === f.id));
            w.spacing.terrainAt=scene.read; w.distinct();
        }});
    w.searchPath=() => ({path:[],incomplete:true,ops:0}); w.step(1); w.step(2);
    assert.equal(w.game.flagRaid.contest?.localMelee,true);
    const group=ids.map(id => w.myCreeps.find(c => c.id === id)), guard=w.enemies.find(c => c.id === scene.guard.id);
    // Reach contact through actual issued moves; friend teleports are rejected
    // by flag-raid's existing unexpected-displacement guard.
    let contactTick;
    for (let tick=3; tick<50; tick++) {
        w.observe(w.calls.filter(c => c.method === 'move' && ids.includes(c.id)));
        w.step(tick); assert.equal(w.game.flagRaid.contest?.localMelee,true);
        if (group.slice(1).every(c => range(c,guard) === 1)) {contactTick=tick; break;}
    }
    assert(contactTick !== undefined); disarm(guard);
    const attackTick=contactTick+1;
    w.step(attackTick); const c=w.game.flagRaid.contest;
    assert.equal(c?.localMelee,true); assert.equal(c.phase,'engage'); assert.equal(c.deadline,50);
    assert.deepEqual(c.members.map(i => w.game.creeps[i].id),ids);
    const observed=w.game.creeps.find(c => c.id === guard.id);
    assert.equal(observed.activeBodyParts.attack ?? 0,0); assert.equal(observed.hits,800);
    const attacks=w.calls.filter(c => c.method === 'attack' && ids.includes(c.id));
    assert.equal(attacks.length,3);
    for (const a of attacks) assert(range(group.find(c => c.id === a.id),guard) === 1,'current attack range');
    assert.equal(guard.hits,800); assert.equal(w.flags.find(f => f.id === scene.goal.id).my,false);
    guard.hits=0; for (const p of guard.body) p.hits=0;
    // A retained dead observation does not reserve its former cell.
    w.distinct=() => {const living=w.spacing.creeps.filter(c => c.hits>0);
        assert.equal(new Set(living.map(cell)).size,living.length);};
    w.step(attackTick+1); assert.equal(w.game.flagRaid.contest.phase,'capture');
    assert.equal(w.game.flagRaid.contest.budget,'travel');
    let defenseTick;
    for (let tick=attackTick+2; tick<50; tick++) {
        w.observe(w.calls.filter(c => c.method === 'move' && ids.includes(c.id)));
        if (group.some(c => cell(c) === cell(scene.goal))) w.flags.find(f => f.id === scene.goal.id).my=true;
        w.step(tick);
        if (w.game.flagRaid.contest.budget === 'defense') {defenseTick=tick; break;}
    }
    assert(defenseTick !== undefined); assert.equal(w.game.flagRaid.contest.deadline,defenseTick+48);
    t.diagnostic(JSON.stringify({supplied:true,symmetry,attackTick,enemyHPBeforeSuppliedDeath:800,defenseTick}));
});
