// A post-preflight filter, not a route or support planner. Its input is the
// twelve already-admitted opening moves, including owned current-cell holds.
import {selectMovementPlan} from '../tactics/movement.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));

export function concentrateOpeningArmy({observation, membership, moves, flag,
    limit=null, startedAt, engagements=new Map(), escort=null, pair=null, spacing=null}) {
    const work={pairs:0,outcomes:0,scoutCells:0,scoutPreflights:0,searches:0};
    const reject=reason=>({moves:null,reason,work});
    const squads=membership?.squads;
    if(!Array.isArray(squads)||squads.length!==3||squads.some(s=>s.memberIds.length!==4))
        return reject('unsupported-membership');
    const ids=squads.flatMap(s=>s.memberIds),friends=observation?.myCreeps;
    if(new Set(ids).size!==12||!(moves instanceof Map)||moves.size!==12||
        !Array.isArray(friends)||friends.length!==14||ids.some(id=>!moves.has(id)))
        return reject('unsupported-army');
    const army=ids.map(id=>friends.find(c=>c.id===id));
    const scouts=membership.members.filter(m=>m.role==='scout').map(m=>friends.find(c=>c.id===m.id));
    if(army.some(c=>!c)||scouts.length!==2||scouts.some(c=>!c)||
        new Set([...army,...scouts].map(c=>c.id)).size!==14)
        return reject('unsupported-army');
    let diameter=0;
    for(let i=0;i<12;i++)for(let j=i+1;j<12;j++){
        work.pairs++;diameter=Math.max(diameter,range(army[i],army[j]));
    }
    if(limit===null&&observation.tick===1&&startedAt===1)limit=diameter;
    if(!Number.isInteger(limit)||limit<0||limit>99||diameter>limit)
        return reject('invalid-envelope');
    const held=new Set();
    // Evaluate ORIGINAL proposals once: no order-sensitive reconsideration after
    // a veto. Each pair has three non-all-stay outcomes. A conflicting pair of
    // moves loses both, never a winner chosen by identity or iteration order.
    for(let i=0;i<12;i++)for(let j=i+1;j<12;j++){
        const a=army[i],b=army[j],p=moves.get(a.id),q=moves.get(b.id);
        if(p){work.outcomes++;if(range(p,b)>limit)held.add(a.id);}
        if(q){work.outcomes++;if(range(a,q)>limit)held.add(b.id);}
        if(p&&q){work.outcomes++;if(range(p,q)>limit){held.add(a.id);held.add(b.id);}}
    }
    const filtered=new Map(moves),scoutIds=new Set();
    for(const id of held)filtered.set(id,null);
    for(const scout of scouts){
        const interferes=[...filtered.values()].some(p=>{
            if(!p)return false;work.scoutCells++;return range(scout,p)<=1;
        });
        if(!interferes)continue;
        work.scoutPreflights++;
        if(escort&&[escort.healerId,escort.allyId].includes(scout.id)||pair?.moves.has(scout.id)||
            selectMovementPlan(scout,observation.enemies,flag,engagements.get(scout.id),friends,false,
                spacing?{...spacing,reserved:new Set()}:null).reason!=='flag-fallback')
            return reject('scout-priority');
        scoutIds.add(scout.id);
    }
    for(const id of scoutIds)filtered.set(id,null);
    return {moves:filtered,held,scoutIds,diameter,limit,work,reason:'concentrated'};
}
