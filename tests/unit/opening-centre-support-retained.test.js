// Explicit retained-extract entry point. Never imported by generated-only tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {adaptOpeningWorld} from '../fixtures/opening-secondary-generated-world.js';
import {useGeneratedOpeningSearch} from '../fixtures/opening-secondary-search-api.js';
import {centreFrame,supplySteps} from '../fixtures/opening-centre-support-world.js';
import {withCentreSupport} from '../fixtures/opening-centre-support-candidate.js';
import {range} from '../fixtures/secondary-generated-world.js';

const retained=JSON.parse(fs.readFileSync(new URL('../fixtures/opening-centre-retained-window.json',import.meta.url)));
const fullBody=c=>{
    assert.equal(c.hits,c.hitsMax);
    assert.equal(Object.values(c.activeBodyParts).reduce((a,b)=>a+b,0)*100,c.hitsMax);
    return Object.entries(c.activeBodyParts).flatMap(([type,n])=>Array.from({length:n},()=>({type,hits:100})));
};
function world(){
    const s=structuredClone(retained.states[0]),all=s.creeps.map(c=>({...c,body:fullBody(c)}));
    const w=adaptOpeningWorld({tick:1,observationComplete:true,centreId:s.selectedFlagId,
        flags:s.flags.map(f=>({...f,my:undefined})),myCreeps:all.filter(c=>c.my),enemies:all.filter(c=>!c.my)},
        {targets:['pg_flag_ranged_attack_reduction_a'],diagonal:true});
    assert.deepEqual(w.membership.squads,retained.membership.squads);
    return useGeneratedOpeningSearch(w);
}
function suppliedRetainedObservation(w,s){
    for(const c of s.creeps)Object.assign(w.spacing.creeps.find(p=>p.id===c.id),{x:c.x,y:c.y,hits:c.hits,
        hitsMax:c.hitsMax,fatigue:c.fatigue,body:fullBody(c)});
    w.tick=s.tick;w.bind();w.reports();w.distinct();
}

test('retained ticks1–3 reproduce original centre fallback calls; tick4 support separation reproduces cancellation',()=>{
    const w=world();w.plan();
    for(const s of retained.states.slice(0,3)){
        if(s.tick>1)suppliedRetainedObservation(w,s);
        const d=s.secondaryObjective,steps=new Map(d.travel.actors.map(a=>[s.creeps[d.memberSlots[a.slot]].id,a.admitted]));
        const actual=w.execute({moves:steps}).calls.filter(c=>c.method==='moveTo');
        const expected=retained.movement.filter(r=>r.tick===s.tick&&r.type==='action-attempt'&&r.method==='moveTo')
            .map(r=>({id:r.actorId,method:r.method,target:r.target.id,x:r.target.x,y:r.target.y}));
        assert.deepEqual(actual,expected);
    }
    suppliedRetainedObservation(w,retained.states[3]);
    w.searchPath=()=>{throw Error('Separation must cancel before any query');};
    const cancelled=w.plan();assert.equal(cancelled.diagnostic.reason,'centre-mission-unavailable');
    for(const id of ['pg_player1_melee_3','pg_player1_melee_4']){
        const c=w.actor(id);assert.deepEqual(['pg_player1_healer_1','pg_player1_healer_2'].map(h=>range(c,w.actor(h))),[5,6]);
    }
});

test('historical terrain and moveTo adjacent paths are missing: unknown terrain cannot establish an alternative departure',()=>{
    const w=world(),mission=w.plan();w.spacing.terrainAt=()=>undefined;
    const candidate=withCentreSupport(w,mission);
    assert([...candidate.centre.moves.values()].every(p=>p===null));
    assert(retained.provenance.scope.includes('Missing terrain'));
});

test('actual retained start plus GENERATED plain terrain, routes and successive positions retains congestion outcomes',()=>{
    const w=world(),frames=[];let crossTraffic=0;
    for(let i=0;i<9;i++){
        const f=centreFrame(w),centre=f.plan.centre;
        frames.push({tick:w.tick,phase:f.plan.state.phase,reason:f.plan.diagnostic.reason,
            centreMoves:[...centre.moves??[]].filter(([,p])=>p).length,
            secondaryMoves:[...f.mission.moves??[]].filter(([,p])=>p).length});
        if(f.plan.state.phase!=='active')break;
        const secondary=[...f.mission.moves.values()].filter(Boolean);
        for(const [id,p] of centre.moves){
            crossTraffic+=secondary.filter(q=>range(w.actor(id),q)===1).length;
            if(p)assert(!secondary.some(q=>range(p,q)===0));
        }
        const direct=f.calls.filter(c=>c.method==='move');
        // These are declared successes, not inferred from accepted calls.
        supplySteps(w,f,direct.map(c=>c.id));
    }
    assert(frames[0].centreMoves>0);assert(frames[0].secondaryMoves>0);
    assert(frames.every(f=>f.reason!=='centre-mission-unavailable'));
    // Preserve this trace even when local convergence stalls the opening.
    assert(frames.length>=5);assert(frames.length<=9);
    assert.equal(frames.at(-1).reason,'no-displacement');
    console.log('RETAINED-START/GENERATED-CONTINUATION',JSON.stringify({frames,crossTraffic}));
});
