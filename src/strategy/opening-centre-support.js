// Opening-only ordinary centre movement. No path search or persistent pacing.
import {localRetreatStep, selectMovementPlan} from '../tactics/movement.js';
import {secondaryStepSupport, selectSecondaryTravelSteps} from './supported-contest.js';

const range = (a,b) => Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const part = (c,t) => c.body.some(p=>p.type===t&&p.hits>0);
const armed = c => part(c,'attack')||part(c,'ranged_attack');
const point = p => p ? {x:p.x,y:p.y} : null;
const cell = p => `${p.x},${p.y}`;
// 0 means no proposal; 1..8 are row-major neighbours, excluding current cell.
const offset=(c,p)=>{if(!p)return 0;const n=(p.y-c.y+1)*3+p.x-c.x+1;return n<4?n+1:n;};
const traceStatuses=['no-safe-progress','equal-best-hold','cross-squad-convergence','group-support-hold','subset-hold','admitted'];
const position = p => Number.isInteger(p?.x)&&Number.isInteger(p?.y)&&
    p.x>=0&&p.y>=0&&p.x<100&&p.y<100;

// Strengthen the shared weapon->healer check with the opening contract's
// healer->two-weapons quorum, for every independent move/stay outcome.
function supported(friends, ids, steps) {
    if (!secondaryStepSupport(friends,ids,steps)) return false;
    const group=ids.map(id=>friends.find(c=>c.id===id));
    return group.filter(c=>part(c,'heal')).every(h=>group.filter(armed).filter(w=>
        [h,steps.get(h.id)??h].every(a=>[w,steps.get(w.id)??w].every(b=>range(a,b)<=3))).length>=2);
}

// A certificate, not assignment enumeration: every actor with a progress cell
// must move. Simultaneously forced singleton cells prove that full matching is
// unique. Otherwise keep the original policy, including its tied subset holds.
// <=4 rounds *4 actors *8 cached cells =128 cell checks per retained squad.
function uniqueProgressBatch(ids, candidates, work) {
    let pending=ids.filter(id=>candidates.get(id).length);
    const moves=new Map(ids.map(id=>[id,null])),used=new Set();
    for(let round=0;round<4&&pending.length;round++){
        work.rounds++;
        const singles=[];
        for(const id of pending){
            const choices=candidates.get(id).filter(p=>{work.cellChecks++;return !used.has(cell(p));});
            if(!choices.length)return null;
            if(choices.length===1)singles.push([id,choices[0]]);
        }
        if(!singles.length||new Set(singles.map(([,p])=>cell(p))).size!==singles.length)return null;
        // No actor wins a duplicate singleton by iteration order or ID.
        for(const [id,p]of singles){moves.set(id,p);used.add(cell(p));}
        pending=pending.filter(id=>!moves.get(id));
    }
    return pending.length?null:moves;
}

// Explicit merge passes bound key comparisons independently of Array.sort's
// implementation. At most256 keys, eight passes and2048 comparisons per squad.
function orderedBatches(rows, work) {
    let source=rows.slice(),target=Array(rows.length);
    for(let width=1;width<rows.length;width*=2){
        for(let start=0;start<rows.length;start+=2*width){
            const middle=Math.min(start+width,rows.length),end=Math.min(start+2*width,rows.length);
            let a=start,b=middle;
            for(let i=start;i<end;i++){
                if(a<middle&&b<end)work.keyComparisons++;
                target[i]=b>=end||a<middle&&source[a].key<=source[b].key?source[a++]:source[b++];
            }
        }
        [source,target]=[target,source];
    }
    return source;
}

function rotatingProgressBatch(friends, ids, candidates, centre, tick, startedAt, work) {
    if(!Number.isInteger(tick)||!Number.isInteger(startedAt)||startedAt<1||tick<startedAt||tick-startedAt>=60){
        work.status='unsupported-clock';return null;
    }
    // Strict Chebyshev progress has <=3 adjacent cells, plus an owned hold.
    if(ids.some(id=>candidates.get(id).length>3)){work.status='unsupported-candidates';return null;}
    const group=ids.map(id=>friends.find(c=>c.id===id));
    if(new Set(group.map(cell)).size!==4){work.status='ambiguous-frame';return null;}
    const values=Array(4).fill(null);
    const steps=new Map(ids.map(id=>[id,null]));let best=null,winners=[];
    const compare=(a,b)=>{for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};
    function visit(i){
        work.nodes++;
        if(i<4){
            values[i]=null;steps.set(ids[i],null);visit(i+1);
            for(const p of candidates.get(ids[i])){values[i]=p;steps.set(ids[i],p);visit(i+1);}
            return;
        }
        work.assignments++;
        const destinations=values.filter(Boolean);
        if(new Set(destinations.map(cell)).size!==destinations.length)return;
        work.supportProofs++;
        if(!supported(friends,ids,steps))return;
        const final=values.map((p,n)=>p??group[n]);let spread=0;
        for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){work.scorePairs++;spread+=range(final[a],final[b]);}
        const score=[-destinations.length,spread,final.reduce((n,p)=>n+Math.abs(p.x-centre.x)+Math.abs(p.y-centre.y),0)];
        const rank=best?compare(score,best):-1;
        if(rank<0){best=score;winners=[new Map(steps)];}
        else if(rank===0)winners.push(new Map(steps));
    }
    visit(0);work.ties=winners.length;work.score=best;
    if(!winners.length){work.status='support-rejected';return null;}
    if(winners.length===1){work.status='selected';return winners[0];}
    const sx=Math.sign(centre.x-group.reduce((n,c)=>n+c.x,0)/4);
    const sy=Math.sign(centre.y-group.reduce((n,c)=>n+c.y,0)/4);
    if(!sx||!sy){work.status='ambiguous-frame';return null;}
    // Canonical physical actor order, <=6 comparisons for four distinct cells.
    const physical=[];
    for(const c of group){
        let i=physical.length;
        while(i){work.actorComparisons++;const p=physical[i-1];
            if(sx*(p.x-c.x)<0||p.x===c.x&&sy*(p.y-c.y)<=0)break;
            i--;
        }
        physical.splice(i,0,c);
    }
    const keyed=winners.map(m=>{work.keyBuilds++;return{moves:m,key:JSON.stringify(physical.map(c=>{
        const p=m.get(c.id);return p?[sx*(p.x-centre.x),sy*(p.y-centre.y)]:null;
    }))};});
    const ordered=orderedBatches(keyed,work);work.tieIndex=(tick-startedAt)%ordered.length;
    work.status='selected';return ordered[work.tieIndex].moves;
}

/** Own only ordinary fallback of the two unchanged retained birth squads.
 * Caller supplies the already prepared secondary moves and existing tick-local
 * reservations. A priority handoff cancels the opening mission before execution;
 * ordinary fallback/priority movement after release has no support guarantee.
 */
export function planCentreSupport({observation, membership, mission, spacing,
    engagements=new Map(), escort=null, pair=null, trace=false, coordinate=false, rotate=false}) {
    const work={actors:0,neighbours:0,subsets:[],searches:0};
    const traces=trace===true?new Map():null;
    const result=(reason,moves=null,details=[])=>({reason,moves,details,work,
        ...(traces?{trace:{version:1,status:reason,actors:details.map(d=>{
            const c=observation.myCreeps.find(c=>c.id===d.actorId);
            return [spacing.creeps.indexOf(c),traceStatuses.indexOf(d.reason),offset(c,d.proposed),
                offset(c,d.admitted),traces.get(d.actorId).join('')];
        })}}:{})});
    if(mission?.state?.phase!=='active'||!mission.moves) return result('inactive');
    if(rotate!==false&&rotate!==true||rotate&&coordinate===true)return result('incompatible-configuration');
    const {myCreeps:friends,enemies}=observation;
    if(!Array.isArray(friends)||friends.length!==14||!Array.isArray(enemies)||enemies.length>14||
        !Array.isArray(spacing?.creeps)||spacing.creeps.length>28||
        !membership?.initialized||membership.lastTick!==observation.tick||
        !Array.isArray(membership.squads)||membership.squads.length!==3||
        spacing.creeps.length!==friends.length+enemies.length||
        [...friends,...enemies].some(c=>!position(c)||!spacing.creeps.includes(c)||
            !Number.isFinite(c.hits)||!Number.isFinite(c.hitsMax)||!Number.isFinite(c.fatigue)||
            !Array.isArray(c.body)||c.body.length>50||
            c.body.some(p=>!p||typeof p.type!=='string'||!Number.isFinite(p.hits)))) return result('unsupported-input');
    const centre=observation.flags.find(f=>f.id===mission.centreId);
    if(!position(centre))return result('unsupported-input');
    const squads=membership.squads.filter(s=>!s.memberIds.some(id=>mission.moves.has(id)));
    if(squads.length!==2||squads.some(s=>s.memberIds.length!==4||new Set(s.memberIds).size!==4||
        s.memberIds.some(id=>!friends.some(c=>c.id===id&&c.hits>0&&c.exists!==false))))
        return result('unsupported-membership');
    const ids=squads.flatMap(s=>s.memberIds);
    if(new Set(ids).size!==8)return result('unsupported-membership');
    // One ownership preflight before any proposal/command. Do not hide a
    // pressure/escort/injury/rejoin plan behind an ordinary owned hold.
    for(const id of ids){
        const c=friends.find(c=>c.id===id);
        if(escort&&[escort.healerId,escort.allyId].includes(id)||pair?.moves.has(id))
            return result('priority-handoff');
        const plan=selectMovementPlan(c,enemies,centre,engagements.get(id),friends,false,
            {...spacing,reserved:new Set(spacing.reserved??[])});
        if(plan.reason!=='flag-fallback')return result('priority-handoff');
    }
    const hold=new Map(ids.map(id=>[id,null]));
    if(squads.some(s=>!supported(friends,s.memberIds,hold)))return result('support-unavailable');
    // Reuse the existing ephemeral reservation representation. All secondary
    // destinations are fenced before centre proposals; no fixed squad/ID wins
    // a cross-squad convergence tie. Ordinary scouts still have opaque moveTo.
    const reserved=new Set(spacing.reserved??[]);
    for(const p of mission.moves.values())if(p)reserved.add(cell(p));
    const proposed=new Map(),details=[];
    const candidates=coordinate===true||rotate?new Map(ids.map(id=>[id,[]])):null;
    const certified=candidates?new Set():null;
    for(const squad of squads)for(const id of squad.memberIds){
        const c=friends.find(c=>c.id===id);work.actors++;
        const gates=traces?Array(8).fill(0):null;
        if(traces)traces.set(id,gates);
        let best=null,score=null,tied=false;
        if(typeof spacing.terrainAt==='function')localRetreatStep(c,enemies,{
            ...spacing,reserved,terrainAt:p=>{work.neighbours++;try{return spacing.terrainAt(p);}catch{return undefined;}}
        },p=>{
            if(range(p,centre)>=range(c,centre)){
                if(gates)gates[offset(c,p)-1]=7;
                return false;
            }
            const alone=new Map(hold);alone.set(id,p);
            if(!supported(friends,squad.memberIds,alone)){
                if(gates)gates[offset(c,p)-1]=8;
                return false;
            }
            // Gameplay-owned candidates; tracing is never a policy input.
            candidates?.get(id).push(p);
            const candidate=[range(p,centre),Math.abs(p.x-centre.x)+Math.abs(p.y-centre.y)];
            if(!score||candidate[0]<score[0]||candidate[0]===score[0]&&candidate[1]<score[1]){
                best=p;score=candidate;tied=false;
            }else if(candidate[0]===score[0]&&candidate[1]===score[1])tied=true;
            return false; // complete the same <=8-neighbour production scan
        },gates?(p,gate)=>{gates[offset(c,p)-1]=gate;}:null);
        proposed.set(id,tied?null:best);
        details.push({actorId:id,proposed:point(tied?null:best),admitted:null,
            reason:tied?'equal-best-hold':best?'proposed':'no-safe-progress'});
    }
    const crossConflicts=new Set();
    for(const s of squads)for(const id of s.memberIds){
        const p=proposed.get(id);
        if(p&&squads.filter(other=>other!==s).some(other=>other.memberIds.some(j=>
            proposed.get(j)&&cell(proposed.get(j))===cell(p))))crossConflicts.add(id);
    }
    for(const id of crossConflicts){proposed.set(id,null);details.find(d=>d.actorId===id).reason='cross-squad-convergence';}
    if(candidates){
        const trial=new Map(proposed),changed=[];
        const entries=rotate?(work.rotation=[]):(work.coordination=[]);
        for(const squad of squads){
            const entry=rotate?{squadId:squad.id,status:'not-needed',nodes:0,assignments:0,supportProofs:0,
                scorePairs:0,keyBuilds:0,keyComparisons:0,actorComparisons:0,ties:0,tieIndex:null,score:null}
                :{squadId:squad.id,status:'not-needed',rounds:0,cellChecks:0,supportProofs:0};
            entries.push(entry);
            // Preserve the original cross-group fence, without group priority.
            if(crossConflicts.size){entry.status='cross-squad-fallback';continue;}
            let batch;
            if(rotate){
                batch=rotatingProgressBatch(friends,squad.memberIds,candidates,centre,observation.tick,
                    mission.state.selection?.startedAt,entry);
                if(!batch)continue;
            }else{
                const points=squad.memberIds.map(id=>proposed.get(id)).filter(Boolean);
                if(new Set(points.map(cell)).size===points.length)continue;
                entry.status='uncertified';
                batch=uniqueProgressBatch(squad.memberIds,candidates,entry);
                if(!batch)continue;
                entry.supportProofs++;
                if(!supported(friends,squad.memberIds,batch)){entry.status='support-rejected';continue;}
            }
            entry.status='selected';changed.push(squad);
            for(const [id,p]of batch)trial.set(id,p);
        }
        const crossing=squads.some(s=>s.memberIds.some(id=>trial.get(id)&&squads.some(other=>other!==s&&
            other.memberIds.some(j=>trial.get(j)&&cell(trial.get(id))===cell(trial.get(j))))));
        if(crossing){
            for(const entry of entries)if(entry.status==='selected')entry.status='cross-squad-fallback';
        }else for(const squad of changed){
            certified.add(squad);
            for(const id of squad.memberIds){
                const p=trial.get(id);proposed.set(id,p);
                const d=details.find(d=>d.actorId===id);d.proposed=point(p);
                if(p)d.reason='proposed';
                else if(rotate&&candidates.get(id).length)d.reason='subset-hold';
            }
        }
    }
    const moves=new Map(hold);
    for(const squad of squads){
        const steps=new Map(squad.memberIds.map(id=>[id,proposed.get(id)]));
        // Preserve this policy's stronger healer->two-weapons quorum as well
        // as the shared selector's weapon->healer support validation.
        if(!certified?.has(squad)&&!supported(friends,squad.memberIds,steps)){
            work.subsets.push({squadId:squad.id,examined:1});
            for(const id of squad.memberIds)details.find(d=>d.actorId===id).reason='group-support-hold';
            continue;
        }
        const selected=selectSecondaryTravelSteps(friends,squad.memberIds,steps,spacing.creeps);
        work.subsets.push({squadId:squad.id,examined:Math.max(1,selected.examined)});
        for(const id of squad.memberIds){
            const p=selected.moves.get(id);moves.set(id,p);
            const d=details.find(d=>d.actorId===id);d.admitted=point(p);
            if(p){d.reason='admitted';reserved.add(cell(p));}
            else if(proposed.get(id))d.reason='subset-hold';
        }
    }
    return result('centre-supported',moves,details);
}
