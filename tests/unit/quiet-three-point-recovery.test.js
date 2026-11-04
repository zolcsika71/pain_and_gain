// Invented complete-roster geometry, not a replay or combat/capture engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {safety, cell, range} from '../fixtures/group-arrival-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {planFlagContest, validFlagContestState} from '../../src/strategy/flag-raid-contest.js';
const ids = ['medic', 'bow1', 'bow2', 'guardR2'];
function world(symmetry = 0) {
    const o = presetFixture(); o.tick = 2;
    o.myCreeps.forEach((c, i) => Object.assign(c, {x:5+i%4,y:80+Math.floor(i/4)}));
    o.enemies.forEach((c, i) => Object.assign(c, {x:90+i%4,y:90+Math.floor(i/4)}));
    const group = ids.map(id => o.myCreeps.find(c => c.id === id));
    [[30,40],[30,41],[31,40],[31,41]].forEach(([x,y],i) => Object.assign(group[i], {x,y}));
    const points = {centre:[90,90,false], north:[5,5,true], south:[90,88,false],
        east:[45,40,false], west:[92,88,false], near:[94,90,false], far:[92,90,false]};
    for (const f of o.flags) { const [x,y,my] = points[f.id]; Object.assign(f,{x,y,my}); }
    const project = p => {
        let {x,y} = p;
        if (symmetry & 1) [x,y] = [y,x];
        if (symmetry & 2) x = 99-x;
        if (symmetry & 4) y = 99-y;
        return {x,y};
    };
    o.creeps = [...o.myCreeps,...o.enemies];
    for (const c of [...o.creeps,...o.flags]) Object.assign(c,project(c));
    return {o,group,goal:o.flags.find(f=>f.id==='east'),project};
}
function plan(w, previous = null, frame = null, detour = true, read = () => 0) {
    const before = JSON.stringify([w.o,previous,frame]);
    const p = planFlagContest(w.o,previous,frame,{read,occupied:new Set(w.o.creeps.map(cell)),groupTravelDetour:detour});
    assert.equal(JSON.stringify([w.o,previous,frame]),before);
    safety(w.o,w.group,p.moves,read,p.diagnostic);
    return p;
}
for (let symmetry=0;symmetry<8;symmetry++) test(`quiet deficit can recover three-point flag, symmetry=${symmetry}`,()=>{
    const w=world(symmetry),p=plan(w);
    assert.equal(p.state?.phase,'active'); assert.equal(p.state.flagId,w.goal.id);
    assert.deepEqual(p.state.ids,ids); assert.equal(p.state.mode,'travel');
    assert.equal(p.state.started,2); assert.equal(p.diagnostic.deadline,50);
    assert.deepEqual(p.diagnostic.income,[4,21]); assert.equal(p.diagnostic.phase,'travel');
    assert([...p.moves.values()].some(Boolean));
});
test('ordinary direct-step path shares the fallback without optional detour',()=>{
    const w=world(),p=plan(w,null,null,false);assert.equal(p.state?.flagId,w.goal.id);assert(!p.diagnostic.detour);
});
test('admitted original high-value choice retains priority over closer three-point flag',()=>{
    const w=world(); Object.assign(w.o.flags.find(f=>f.id==='north'),{x:30,y:70,my:false});
    assert.equal(plan(w).state.flagId,'north');
});
test('opening, equal income and a lead do not admit fallback',()=>{
    for (const mode of ['opening','equal','ahead']) {
        const w=world();
        if (mode==='opening') w.o.tick=1;
        else {
            w.o.flags.find(f=>f.id==='west').my=true;
            w.o.flags.find(f=>f.id==='far').my=true;
            if (mode==='equal') w.o.flags.find(f=>f.id==='centre').my=undefined;
            else w.o.flags.find(f=>f.id==='near').my=true;
        }
        assert.equal(plan(w).state,null,mode);
    }
});
test('neutral is eligible; an already owned three-point flag is not',()=>{
    const neutral=world();neutral.goal.my=undefined;assert.equal(plan(neutral).state?.flagId,neutral.goal.id);
    const owned=world();owned.goal.my=true;assert.equal(plan(owned).state,null);
});
test('contact three-point flags cannot borrow the new quiet recovery path',()=>{
    const w=world();Object.assign(w.o.enemies.find(c=>c.id==='foe1'),{x:46,y:40});
    assert.equal(plan(w).state,null);
});
test('threat buffer8, actual strength and healthy functioning members remain required',()=>{
    for (const fault of ['margin','strength','health','move','weapon']) {
        const w=world();
        if (fault==='margin') Object.assign(w.o.enemies.find(c=>c.id==='foe1'),{x:41,y:40});
        if (fault==='strength') w.o.enemies.filter(c=>c.body.some(p=>p.type==='heal')).forEach((c,i)=>Object.assign(c,{x:50+i,y:40}));
        if (fault==='health') w.group[1].hits=1;
        if (fault==='move'||fault==='weapon') w.group[1].body.filter(p=>p.type===(fault==='move'?'move':'ranged_attack')).forEach(p=>{p.hits=0;});
        assert.equal(plan(w).state,null,fault);
    }
});
test('same48-tick admission bound rejects a distant fallback',()=>{
    const w=world();w.goal.x=82;assert.equal(plan(w).state,null);
});
test('observed progression and capture retain original membership and clock',()=>{
    const w=world();let p=plan(w),frame=null,defense=null;
    for (let tick=3;tick<=50;tick++) {
        frame=w.o.creeps.map(c=>({id:c.id,x:c.x,y:c.y}));
        for (const c of w.group) {const next=p.moves.get(c.id);if(next)Object.assign(c,next);}
        // Supplied ownership observation; no claim to simulate native capture.
        if(w.group.some(c=>range(c,w.goal)===0))w.goal.my=true;
        w.o.tick=tick;p=plan(w,p.state,frame);
        assert.deepEqual(p.state.ids,ids);assert.equal(p.state.started,2);
        if(p.state.defenseStarted!==null){defense=tick;break;}
        assert.equal(p.diagnostic.deadline,50);
    }
    assert(defense!==null&&defense<=50);
    assert(validFlagContestState(p.state,w.o.tick,w.o.myCreeps.map(c=>c.id),w.o.flags));
});
test('withheld movement still releases after three stalls and keeps cooldown',()=>{
    const w=world();let p=plan(w);assert.equal(p.state?.phase,'active');
    const frame=w.o.creeps.map(c=>({id:c.id,x:c.x,y:c.y}));
    for(const tick of [3,4,5]){w.o.tick=tick;p=plan(w,p.state,frame);}
    assert.equal(p.diagnostic.reason,'stalled');assert.equal(p.state.until,10);assert.equal(p.moves.size,0);
    w.o.tick=6;assert.equal(plan(w,p.state,frame).diagnostic.phase,'cooldown');
});
test('a completed fallback defense is not renewed as a three-point defense',()=>{
    const w=world();w.goal.my=true;
    const s={phase:'cooldown',until:2,defendedFlagId:w.goal.id};
    assert.equal(plan(w,s).state,null);
});
test('fallback ranking is independent of input permutation and actor names',()=>{
    const w=world();w.o.myCreeps.reverse();w.o.enemies.reverse();w.o.flags.reverse();
    for(const c of w.o.creeps)c.id='renamed-'+c.id;
    const p=plan(w);assert.equal(p.state?.flagId,w.goal.id);
    assert.deepEqual(new Set(p.state.ids),new Set(ids.map(id=>'renamed-'+id)));
});
test('actual tick loop enters fallback only after opening and emits owned movement',async t=>{
    const scene=world();
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},configure(w){
            for(const c of w.spacing.creeps){const p=scene.o.creeps.find(p=>p.id===c.id);Object.assign(c,{x:p.x,y:p.y});}
            for(const f of w.flags){const p=scene.o.flags.find(p=>p.id===f.id);Object.assign(f,{x:p.x,y:p.y,my:p.my});}
            w.spacing.terrainAt=()=>0;w.distinct();
        }});
    w.searchPath=()=>({path:[],incomplete:true,ops:0});
    w.step(1);assert(!w.game.flagRaid.contest?.members);
    w.step(2);const c=w.game.flagRaid.contest;
    assert(c,JSON.stringify(w.game.flagRaid));assert.equal(c.phase,'travel');assert.equal(w.game.flags[c.flag].id,'east');assert.equal(c.deadline,50);
    assert.deepEqual(new Set(c.members.map(i=>w.spacing.creeps[i].id)),new Set(ids));
    assert(w.calls.some(c=>c.method==='move'&&ids.includes(c.id)));
});
test('all quiet fallback targets use existing distance ranking, not input order',()=>{
    const w=world();Object.assign(w.o.flags.find(f=>f.id==='near'),{x:30,y:60});
    w.o.flags.reverse();assert.equal(plan(w).state?.flagId,w.goal.id);
});
test('all three healers and seven targets retain bounded strength assessments',()=>{
    const w=world();
    Object.assign(w.o.myCreeps.find(c=>c.id==='guardH1'),{x:29,y:40});
    Object.assign(w.o.myCreeps.find(c=>c.id==='guardH2'),{x:29,y:41});
    // Three quiet primary flags at margin8 see reserve strength at range12.
    // All are assessed and rejected before four low-value choices are assessed.
    w.o.enemies.forEach((c,i)=>Object.assign(c,{x:87+i%4,y:80+Math.floor(i/4)}));
    for(const [i,id]of ['centre','north','south'].entries())
        Object.assign(w.o.flags.find(f=>f.id===id),{x:75,y:80+i,my:false});
    for(const [id,x,y]of [['west',50,42],['near',40,50],['far',50,50]])Object.assign(w.o.flags.find(f=>f.id===id),{x,y});
    const p=plan(w);assert.equal(p.state?.phase,'active');
    assert.equal(p.diagnostic.work.assessments,21);
});

test('fallback cannot start a new assembly for a gun outside range-three support',()=>{
    const w=world();w.group[3].y=44;
    assert.equal(plan(w).state,null);
});
