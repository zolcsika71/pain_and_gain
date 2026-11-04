// Declared generated geometry: characterize the current quiet/pressure boundary.
// The actual configured loop and raid policy run unchanged. Supplied movement
// observations are not an engine/HP simulation or a reconstruction of a match.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {flagRaidLimits,meleeTravelLimits} from '../../src/strategy/flag-raid.js';
import {pairEscapeLimits} from '../../src/strategy/paired-retreat.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>`${p.x},${p.y}`;
const ids=['medic','blade','guardM0','guardM1','guardM2'];
const positions=[[40,50],[43,50],[43,49],[43,51],[42,52]];
async function world(t,followers,minimumMargin=8,overrides={}){
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidRangedFocusExperiment:true,
            raidHealingRedistributionExperiment:true,raidGroupTravelDetourExperiment:true,...overrides},
        configure(w){
            w.myCreeps.forEach((c,i)=>{
                Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4),fatigue:1});
                // Prevent an unrelated ranged contest from acquiring the healer.
                for(const p of c.body)if(p.type==='ranged_attack')p.hits=0;
            });
            positions.slice(0,followers+1).forEach(([x,y],i)=>Object.assign(w.actor(ids[i]),{x,y,fatigue:0}));
            w.enemies.forEach((c,i)=>Object.assign(c,{x:88+i%4,y:88+Math.floor(i/4)}));
            const threat=w.enemies.find(c=>c.body.some(p=>p.type==='attack'));
            Object.assign(threat,{x:40,y:49-(minimumMargin+2)});
            w.flags.forEach(f=>{f.my=true;});
            Object.assign(w.flags[0],{x:30,y:50,my:undefined});
            Object.assign(w.flags[1],{x:55,y:50,my:undefined});
            w.spacing.terrainAt=()=>0;w.distinct();
        }});
    w.searchPath=()=>assert.fail('fatigued scouts require no route query');
    w.local=ids.slice(0,followers+1).map(id=>w.actor(id));
    w.threat=w.enemies.find(c=>c.body.some(p=>p.type==='attack'));
    return w;
}
const margin=(w,p)=>Math.min(...w.enemies.filter(c=>c.body.some(p=>p.hits>0&&['attack','ranged_attack'].includes(p.type)))
    .map(c=>range(p,c)-(c.body.some(p=>p.type==='ranged_attack'&&p.hits>0)?3:1)-Number(c.body.some(p=>p.type==='move'&&p.hits>0))));
const movement=w=>w.calls.filter(c=>c.method==='move');
const next=(w,c)=>movement(w).find(p=>p.id===c.id)??c;
function checkSafety(w){
    const d=w.game.flagRaid;assert.equal(d.phase,'active');
    const decisions=w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement');
    assert.equal(decisions.length,14);assert(!w.calls.some(c=>c.method==='moveTo'));
    const steps=movement(w);assert.equal(new Set(steps.map(cell)).size,steps.length);
    for(const c of w.myCreeps){
        assert(steps.filter(p=>p.id===c.id).length<=1,'one movement pass');
        const slot=w.game.creeps.findIndex(p=>p.id===c.id);
        assert(d.ownedMask&(1<<slot),'raid owns both steps and holds');
    }
    for(const p of steps){
        const c=w.actor(p.id);assert.equal(range(c,p),1);
        assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p)),'current occupancy remains blocked');
        assert.equal(w.spacing.terrainAt(p),0);
        assert(margin(w,p)>=Math.min(8,margin(w,c)),'no escape worsens current separation');
    }
    assert.equal(d.work.queries,0);assert.equal(d.work.ops,0);assert.equal(d.work.clones,0);
    for(const[k,cap]of Object.entries(flagRaidLimits))if(k in d.work)assert(d.work[k]<=cap,k);
    for(const[k,cap]of Object.entries(pairEscapeLimits))assert(d.pairEscape.work[k]<=cap,k);
    if(d.meleeTravel)for(const[k,cap]of Object.entries(meleeTravelLimits))assert(d.meleeTravel.work[k]<=cap,k);
    assert.equal(d.pairEscape.reason,'no-pair','multiple followers must not weaken qualified single-pair admission');
    const closure=w.logs.find(r=>r.type==='evidence-coverage');assert(closure);assert.equal(closure.buildId,w.game.buildId);
}
function outcomes(w){
    const rows=[];
    for(let mask=0;mask<1<<w.local.length;mask++){
        const selected=w.local.map((c,i)=>mask&(1<<i)?next(w,c):c);
        const gaps=selected.slice(1).map(c=>range(c,selected[0]));
        if(gaps.some(g=>g>3))rows.push({mask,gaps});
    }
    return rows;
}
function localPairs(w){
    return (w.game.flagRaid.meleeTravel?.pairs??[]).map(([h,f])=>[w.game.creeps[h].id,w.game.creeps[f].id])
        .filter(([h,f])=>h==='medic'&&w.local.some(c=>c.id===f));
}
for(const followers of [2,3,4]){
    test(`margin8 quiet control preserves all move/stay outcomes for${followers} followers`,async t=>{
        const w=await world(t,followers);w.step(1);checkSafety(w);
        assert.equal(Math.min(...w.local.map(c=>margin(w,c))),8);
        assert.equal(localPairs(w).length,followers);assert.deepEqual(outcomes(w),[]);
        assert(movement(w).some(p=>w.local.some(c=>c.id===p.id)),'quiet control permits actual progress');
    });
    for(const minimumMargin of [3,4,5,6,7])test(`buffer${minimumMargin} can release support for${followers} followers under current policy`,async t=>{
        const w=await world(t,followers,minimumMargin);w.step(1);checkSafety(w);
        assert.equal(Math.min(...w.local.map(c=>margin(w,c))),minimumMargin);
        const evaders=w.local.filter(c=>margin(w,c)<8);assert(evaders.length>0);
        for(const c of evaders){
            const slot=w.game.creeps.findIndex(p=>p.id===c.id);assert(w.game.flagRaid.evadingMask&(1<<slot));
            assert(!localPairs(w).some(pair=>pair.includes(c.id)),'pressure releases only the quiet certificate');
        }
        const unsupported=outcomes(w);assert(unsupported.length>0,'characterize a supplied move/stay separation witness, not an inferred casualty');
        if(minimumMargin===7){
            assert.deepEqual({x:next(w,w.actor('medic')).x,y:next(w,w.actor('medic')).y},{x:40,y:51});
            assert.deepEqual({x:next(w,w.actor('guardM0')).x,y:next(w,w.actor('guardM0')).y},{x:44,y:50});
            assert.equal(range(next(w,w.actor('medic')),next(w,w.actor('guardM0'))),4,'both supplied moves can already separate the group');
        }
        t.diagnostic(JSON.stringify({followers,minimumMargin,unsupportedOutcomes:unsupported.length,
            outcomes:1<<w.local.length,maxInitialHealerGap:Math.max(...w.local.slice(1).map(c=>range(c,w.local[0]))),
            members:w.local.map(c=>({id:c.id,current:{x:c.x,y:c.y},next:{x:next(w,c).x,y:next(w,c).y},
                margin:margin(w,c),nextMargin:margin(w,next(w,c))}))}));
        if(minimumMargin===7){
            w.observe(movement(w));
            assert.equal(range(w.actor('medic'),w.actor('guardM0')),4,'explicit supplied observations confirm the issued-step separation');
            w.step(2);checkSafety(w);
            assert(!localPairs(w).some(pair=>pair.includes('guardM0')),'the separated follower has no false quiet support certificate');
        }
    });
    test(`quiet pressure release and failed scheduling retain actual observation ownership for${followers} followers`,async t=>{
        const w=await world(t,followers);w.step(1);checkSafety(w);assert.equal(localPairs(w).length,followers);
        // No supplied displacement: all prior owned holds remain valid.
        w.threat.y=40;w.returns.set('guardM0',-11);w.step(2);checkSafety(w);
        assert(!localPairs(w).some(pair=>pair.includes('guardM0')));
        assert(w.logs.some(r=>r.type==='action-attempt'&&r.actorId==='guardM0'&&r.returnCode===-11));
        assert.deepEqual({x:w.actor('guardM0').x,y:w.actor('guardM0').y},{x:43,y:49});
        w.threat.y=39;w.step(3);checkSafety(w);assert.equal(localPairs(w).length,followers);
        assert.deepEqual(outcomes(w),[],'quiet support reacquires from the observed unchanged cells');
    });
}
