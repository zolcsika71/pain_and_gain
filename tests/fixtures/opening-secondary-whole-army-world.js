// One authorized retained tick1 seed; later observations/routes are GENERATED.
// Kept separate from the generated-only opening entry point's import graph.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {adaptOpeningWorld} from './opening-secondary-generated-world.js';
import {planOpeningSecondary} from './opening-secondary-candidate.js';
import {planHealerEscort} from '../../src/tactics/healer-escort.js';
import {useGeneratedOpeningSearch} from './opening-secondary-search-api.js';

export const retainedStart=JSON.parse(fs.readFileSync(new URL('./opening-secondary-retained-tick1.json',import.meta.url),'utf8'));
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const part=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
const armed=c=>part(c,'attack')||part(c,'ranged_attack');
const point=c=>({id:c.id,x:c.x,y:c.y});

export function retainedOpeningWorld(){
    const s=structuredClone(retainedStart.state);
    assert.equal(s.tick,1);assert.equal(s.creeps.length,28);assert.equal(s.flags.length,7);
    assert.equal(retainedStart.closure.closed,true);assert.equal(retainedStart.closure.tick,1);
    const creeps=s.creeps.map(c=>{
        // Full health and complete original count evidence make counts exact
        // for these predicates. No lost/damaged parts or HP are invented.
        assert.equal(c.hits,c.hitsMax);
        assert.equal(Object.values(c.activeBodyParts).reduce((n,v)=>n+v,0)*100,c.hitsMax);
        return{...c,body:Object.entries(c.activeBodyParts).flatMap(([type,n])=>
            Array.from({length:n},()=>({type,hits:100})))};
    });
    const w={tick:1,observationComplete:true,centreId:s.selectedFlagId,
        myCreeps:creeps.filter(c=>c.my),enemies:creeps.filter(c=>!c.my),
        flags:s.flags.map(f=>({...f,my:f.owner==='me'?true:f.owner==='enemy'?false:undefined}))};
    // Supply only geometrically <=40 report families, with other reports
    // explicitly incomplete. No terrain search or historical route is used.
    const originalGroup=retainedStart.membership.squads.find(s=>s.memberIds.every(id=>
        ['ranged','healer'].includes(retainedStart.membership.members.find(m=>m.id===id).role)));
    const targets=w.flags.filter(f=>f.id!==w.centreId&&Math.max(...originalGroup.memberIds.map(id=>
        range(w.myCreeps.find(c=>c.id===id),f)))<=40).map(f=>f.id);
    return adaptOpeningWorld(w,{targets,diagonal:true});
}

// Diagnostic decomposition only, not admission or a second policy selector.
export function readiness(w){
    const group=w.group().memberIds.map(id=>w.actor(id)),rest=w.myCreeps.filter(c=>!group.includes(c));
    const healers=rest.filter(c=>part(c,'heal')&&!armed(c)),weapons=rest.filter(armed);
    return{centreNeutral:w.centre.my===undefined,allHealthy:w.myCreeps.every(c=>c.hits===c.hitsMax),
        allMobile:w.myCreeps.every(c=>c.fatigue===0&&part(c,'move')),
        memberIds:group.map(c=>c.id),departingWeaponHealerRanges:group.filter(armed).map(c=>
            Math.min(...group.filter(h=>part(h,'heal')).map(h=>range(c,h)))),
        retainedWeapons:weapons.length,retainedHealers:healers.length,
        retainedWeaponHealerRanges:weapons.map(c=>Math.min(...healers.map(h=>range(c,h)))),
        weaponsPerRetainedHealer:healers.map(h=>weapons.filter(c=>range(c,h)<=3).length),
        nearestArmedEnemyCentre:Math.min(...w.enemies.filter(armed).map(e=>range(e,w.centre))),
        nearestArmedEnemyGroup:Math.min(...w.enemies.filter(armed).flatMap(e=>group.map(c=>range(c,e)))),
        nearestArmedEnemyRest:Math.min(...w.enemies.filter(armed).flatMap(e=>rest.map(c=>range(c,e)))),
        actorsAtCentreRange3:w.myCreeps.filter(c=>range(c,w.centre)<=3).length};
}

export function runWholeArmyFrames({healersStay=false,routeProvider=false}={}){
    const w=retainedOpeningWorld(),birth=new Map(w.myCreeps.map(c=>[c.id,point(c)])),frames=[];
    if(routeProvider)useGeneratedOpeningSearch(w);
    const groupIds=[...w.group().memberIds],remaining=w.myCreeps.filter(c=>!groupIds.includes(c.id));
    let escortState=null;
    for(let tick=1;tick<=7;tick++){
        const escort=planHealerEscort(w,w.centre,escortState);escortState=escort.state;
        assert.equal(escort.escort,null,'Neutral centre cannot acquire escort');
        const facts=readiness(w),baseline=w.execute(null,{escort:escort.escort});
        const requestStart=w.searchRequests?.length??0;
        const plan=w.plan({escort:escort.escort}),split=w.execute(plan,{escort:escort.escort});
        const groupSteps=[...plan.moves??[]].filter(([,p])=>p);
        frames.push({tick,kind:tick===1?'retained-input':'generated-input',positions:w.myCreeps.map(point),
            enemies:w.enemies.map(point),facts,phase:plan.state.phase,reason:plan.diagnostic.reason,
            targetId:plan.objectiveId,startedAt:plan.state.selection?.startedAt??null,
            unchanged:plan.state.selection?.unchanged??null,travel:plan.diagnostic.travel??null,
            routes:{source:routeProvider?'injected generated Arena-shaped responses; production cache':'supplied diagonal reports, generated plain terrain',reports:w.routes.length,
                lengths:w.routes.filter(r=>!r.incomplete).map(r=>r.path.length)},
            ...(routeProvider?{routeDiagnostic:plan.diagnostic,requests:w.searchRequests.slice(requestStart)}:{}),
            baselineCalls:baseline.calls,splitCalls:split.calls,splitRecords:split.records});
        if(tick===7)break;
        // Fixed test INPUT schedule, not a movement controller or arbitration:
        // the eight centre weapons/scouts translate diagonally each observation;
        // centre healers either lag one observation or never displace. Every
        // position is separately checked against original occupancy and calls.
        const supplied=remaining.map(c=>{
            const original=birth.get(c.id),n=part(c,'heal')?(healersStay?0:tick-1):tick;
            return[c.id,{x:original.x+n,y:original.y+n}];
        }).filter(([id,p])=>range(w.actor(id),p)>0);
        for(const[id,p]of supplied){
            assert.equal(range(w.actor(id),p),1);
            assert(split.calls.some(c=>c.id===id&&c.method==='moveTo'&&c.target===w.centreId));
            assert(range(p,w.centre)<range(w.actor(id),w.centre));
        }
        const next=[...supplied,...groupSteps];
        for(const[id,p]of next){
            assert(!w.spacing.creeps.some(c=>c.hits>0&&c.x===p.x&&c.y===p.y),
                `Supplied destination must already be empty: ${id}`);
            if(groupIds.includes(id))assert(split.calls.some(c=>c.id===id&&c.method==='move'&&c.x===p.x&&c.y===p.y));
        }
        assert.equal(new Set(next.map(([,p])=>`${p.x},${p.y}`)).size,next.length);
        for(const[id,p]of next)Object.assign(w.actor(id),p);
        w.distinct();w.tick++;w.bind();w.reports();
    }
    return{groupIds,frames};
}

export function noRouteScreen(w){
    return planOpeningSecondary({...w,routes:[]},w.membership,null,{spacing:w.spacing});
}
