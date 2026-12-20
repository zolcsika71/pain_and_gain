// Default-off opening support transfer. Caller validates the full observation,
// gives existing escape/contest/assault owners priority, and merges one move map.
import {planQuietAssembly,planQuietCohortPeel,planQuietAssaultStage,planQuietNeutralCapture,groupDetourLimits} from './group-travel-detour.js';
import {secondaryStepSupport} from './supported-contest.js';

const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<100&&p.y>=0&&p.y<100;
const live=c=>c&&c.exists!==false&&c.hits>0;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>p.y*100+p.x;
const id=s=>typeof s==='string'&&s.length>0&&s.length<=128;
const part=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
const pure=(c,type)=>part(c,type)&&!c.body.some(p=>['attack','ranged_attack','heal'].includes(p.type)&&p.type!==type);
const keys=(value,names)=>value&&typeof value==='object'&&Object.keys(value).length===names.length&&names.every(k=>Object.hasOwn(value,k));
export const openingCohortLimits=Object.freeze({...groupDetourLimits,selectionChecks:512,supportChecks:4,cohortCandidateChecks:32});

export function validOpeningCohortState(s,lastTick,roster,neutralEnabled=false){
    if(s==null)return true;
    if(s.phase==='finished')return keys(s,['phase','reason'])&&typeof s.reason==='string'&&s.reason.length>0&&s.reason.length<=64;
    return (keys(s,['phase','lastTick','ids','retainedIds','anchor','stalls','attempted'])||
        neutralEnabled&&s.phase==='active'&&keys(s,['phase','lastTick','ids','retainedIds','anchor','stalls','attempted','neutral'])&&
        validNeutralCohort(s.neutral,lastTick,s.ids)&&(s.neutral.phase!=='pending'||s.attempted===false))&&['assemble','active'].includes(s.phase)&&
        Number.isInteger(s.lastTick)&&s.lastTick===lastTick&&s.lastTick>=1&&s.lastTick<49&&
        Array.isArray(roster)&&Array.isArray(s.ids)&&s.ids.length===5&&Array.isArray(s.retainedIds)&&s.retainedIds.length===7&&
        [...s.ids,...s.retainedIds].every(i=>id(i)&&roster.includes(i))&&new Set([...s.ids,...s.retainedIds]).size===12&&
        keys(s.anchor,['x','y'])&&point(s.anchor)&&Number.isInteger(s.stalls)&&s.stalls>=0&&s.stalls<3&&typeof s.attempted==='boolean';
}

// Strictly observed clearance from every retained armed/healer band. No proposed
// departure counts as a transfer; source assault admission has its own checks.
export function openingCohortSeparated(o,s){
    if(!Array.isArray(s?.ids)||s.ids.length!==5||!Array.isArray(s.retainedIds)||s.retainedIds.length!==7)return false;
    const group=s.ids.map(i=>o.myCreeps.find(c=>c.id===i)),retained=s.retainedIds.map(i=>o.myCreeps.find(c=>c.id===i));
    return [...group,...retained].every(c=>live(c)&&point(c))&&group.every(c=>retained.every(other=>range(c,other)>3));
}

export function planOpeningCohort(o,previous=null,{read,previousFrame=null,previousProposed=null,preparation=null,prepareAssault=null,
    neutralCohortCaptureExperiment=false,occupied=null,assaultOwner=false,higherPriorityOwner=false,pressureOverride=false,neutralBinding=null}){
    const work=Object.fromEntries(Object.keys(openingCohortLimits).map(k=>[k,0]));
    const slots=ids=>ids?.map(i=>o.creeps.findIndex(c=>c.id===i))??[];
    const finish=reason=>({state:{phase:'finished',reason},moves:new Map(),diagnostic:{phase:'finished',reason,status:'finished',
        members:slots(previous?.ids),retained:slots(previous?.retainedIds),deadline:49,work}});
    if(neutralCohortCaptureExperiment&&['travel','pending'].includes(previous?.neutral?.phase))
        return planActiveNeutral(o,previous,{read,previousFrame,previousProposed,prepareAssault,assaultOwner,higherPriorityOwner,pressureOverride,neutralBinding},work);
    if(previous?.phase==='finished')return finish(previous.reason);
    if(!Number.isInteger(o.tick)||o.tick<1||o.tick>=49)return finish('cohort-opening-expired');
    if(typeof read!=='function')return finish('cohort-api-unavailable');
    if(previous&&!validOpeningCohortState(previous,o.tick-1,o.myCreeps.map(c=>c.id),neutralCohortCaptureExperiment))return finish('cohort-state-unavailable');
    if(!previous&&o.tick!==1)return finish('cohort-late-start');
    const friends=o.myCreeps.filter(live),melee=friends.filter(c=>pure(c,'attack')),
        healers=friends.filter(c=>pure(c,'heal')),ranged=friends.filter(c=>pure(c,'ranged_attack'));
    if(friends.length!==14||melee.length!==4||healers.length!==3||ranged.length!==5)return finish('cohort-roster-unavailable');
    const army=[...healers,...melee,...ranged];
    if(army.some(c=>{work.selectionChecks++;return c.hits!==c.hitsMax||c.fatigue!==0||!part(c,'move')||
        o.flags.some(f=>{work.selectionChecks++;return cell(f)===cell(c);});})||
        friends.some(c=>!army.includes(c)&&c.hits<c.hitsMax))return finish('cohort-health-or-flag');
    const threats=o.enemies.filter(c=>live(c)&&(part(c,'attack')||part(c,'ranged_attack')))
        .map(c=>({c,reach:(part(c,'ranged_attack')?3:1)+(part(c,'move')?1:0)}));
    if(army.some(c=>threats.some(({c:e,reach})=>{work.selectionChecks++;return range(c,e)-reach<8;})))return finish('cohort-pressure');
    let ids=previous?.ids,retainedIds=previous?.retainedIds,anchor=previous?.anchor;
    if(!previous){
        // Select a real birth partition, not a convenient later healthy subset.
        const ordered=healers.slice().sort((a,b)=>a.y-b.y||a.x-b.x||a.id.localeCompare(b.id));
        const rangedRetained=h=>ranged.every(c=>healers.some(other=>{work.selectionChecks++;return other!==h&&range(c,other)<=3;}));
        let h=ordered.find(h=>melee.every(c=>{work.selectionChecks++;return range(c,h)<=3;})&&rangedRetained(h));
        // One remote melee may cross between observed held healing bands.
        // The whole-army proof below, not a future arrival, admits each step.
        if(!h)h=ordered.find(h=>melee.filter(c=>{work.selectionChecks++;return range(c,h)<=3;}).length===3&&
            melee.every(c=>{work.selectionChecks++;return range(c,h)<=24;})&&rangedRetained(h));
        if(!h)return finish('cohort-partition-unavailable');
        ids=[h,...melee.slice().sort((a,b)=>a.y-b.y||a.x-b.x||a.id.localeCompare(b.id))].map(c=>c.id);
        retainedIds=[...healers.filter(c=>c!==h),...ranged].map(c=>c.id);
        const retained=retainedIds.map(i=>friends.find(c=>c.id===i));
        const sx=Math.sign(7*h.x-retained.reduce((n,c)=>n+c.x,0)),sy=Math.sign(7*h.y-retained.reduce((n,c)=>n+c.y,0));
        anchor={x:Math.max(2,Math.min(97,h.x+8*sx)),y:Math.max(2,Math.min(97,h.y+8*sy))};
        if(!sx&&!sy||anchor.x<2||anchor.x>97||anchor.y<2||anchor.y>97||range(h,anchor)<8)return finish('cohort-anchor-unavailable');
    }
    const group=ids.map(i=>friends.find(c=>c.id===i)),retained=retainedIds.map(i=>friends.find(c=>c.id===i));
    if(!pure(group[0],'heal')||group.slice(1).some(c=>!pure(c,'attack'))||retained.slice(0,2).some(c=>!pure(c,'heal'))||
        retained.slice(2).some(c=>!pure(c,'ranged_attack')))return finish('cohort-role-binding');
    const outsiders=group.slice(1).filter(c=>range(c,group[0])>3);
    const assembling=(previous?.phase==='assemble'||!previous)&&outsiders.length>0;
    if(assembling&&outsiders.length!==1)return finish('cohort-assembly-unavailable');
    const state={phase:assembling?'assemble':'active',lastTick:o.tick,ids:ids.slice(),retainedIds:retainedIds.slice(),anchor:{...anchor},stalls:previous?.attempted?previous.stalls:0,attempted:false};
    const neutralWork=neutralCohortCaptureExperiment?newNeutralWork():null;
    if(previous?.attempted){
        if(!Array.isArray(previousFrame)||group.some(c=>!previousFrame.some(p=>p.id===c.id&&point(p))))return finish('cohort-frame-unavailable');
        const moved=group.some(c=>{work.selectionChecks++;if(neutralWork)neutralWork.progressChecks++;const before=previousFrame.find(p=>p.id===c.id);return cell(c)!==cell(before);});
        state.stalls=moved?0:state.stalls+1;
        if(state.stalls>=3)return finish('cohort-stalled');
    }
    if(previous?.neutral)state.neutral={...previous.neutral};
    let neutralCapture=null;
    const moves=new Map([...ids,...retainedIds].map(i=>[i,null]));
    const support=(members,steps)=>{work.supportChecks++;return secondaryStepSupport(friends,members,steps);};
    // Joint certificates cover the whole army without redundantly checking
    // ranged actors twice: four melee may use either retained held healer;
    // the retained ranged still require their independent seven-actor proof.
    const supportedIds=assembling?[...ids,...retainedIds.slice(0,2)]:ids;
    if(!support(supportedIds,moves)||!support(retainedIds,moves))return finish('cohort-current-support');
    // Treat all real flags as obstacles during preparation. A cohort has no
    // authority to capture/leave an objective before the original assault admits.
    const flagCells=new Set(o.flags.map(cell)),safeRead=p=>flagCells.has(cell(p))?1:read(p);
    let proposal=null,phase=assembling?'assemble':'ready',reason='cohort-awaiting-source-admission';
    if(assembling){
        // The healer, three nearby melee and all retained actors hold. The
        // unmodified complete route proposes only the single remote weapon.
        const remote=outsiders[0],supportCells=new Set();
        const donors=healers.filter(h=>{work.selectionChecks++;return range(remote,h)<=3;});
        // At most two retained donors (the selected healer is still out of
        // range), each with49 cells. This is a current-band mask, not predicted
        // support along a route; the next observation selects donors afresh.
        for(const h of donors)for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
            work.selectionChecks++;const p={x:h.x+dx,y:h.y+dy};if(point(p))supportCells.add(cell(p));
        }
        proposal=planQuietAssembly(o,group,{read:p=>supportCells.has(cell(p))?safeRead(p):1,remoteRoute:true});
    }else{
        work.selectionChecks+=35;if(neutralWork)neutralWork.currentSeparationChecks=35;const separated=openingCohortSeparated(o,state);
        // Fresh assault selection happens after observed/current support, once.
        // Admission ends preparation; distant staging reuses this call's field.
        if(separated&&o.tick>1&&typeof prepareAssault==='function'){
            const selected=prepareAssault();
            if(selected?.admitted===true)return finish('assault-admitted');
            preparation=selected?.preparation??null;
        }
        const stage=separated&&Array.isArray(preparation?.ids)&&preparation.ids.length===5&&preparation.ids.every(i=>ids.includes(i))
            ?o.flags.find(f=>f.id===preparation.flagId&&f.my===false&&f.scorePerTick===4):null;
        if(!separated){phase='peel';proposal=planQuietCohortPeel(o,group,anchor,{read:safeRead});}
        else if(stage){phase='stage';proposal=planQuietAssaultStage(o,group,stage,{read:safeRead});}
        else if(neutralCohortCaptureExperiment&&o.tick>=2&&!state.neutral){
            const enough=work.selectionChecks+84+78<=openingCohortLimits.selectionChecks;
            let target=null,bestDistance=Infinity;
            if(enough){
                if(!(occupied instanceof Set))return finish('cohort-state-unavailable');
                for(const f of o.flags){
                    neutralWork.targetChecks++;work.selectionChecks++;
                    if(f.my!==undefined||occupied.has(cell(f)))continue;
                    let distance=0;
                    for(const c of group){neutralWork.targetChecks++;work.selectionChecks++;distance=Math.max(distance,range(c,f));}
                    if(distance+2>49-o.tick)continue;
                    neutralWork.targetChecks++;work.selectionChecks++;
                    if(!target||distance<bestDistance||distance===bestDistance&&(f.scorePerTick>target.scorePerTick||
                        f.scorePerTick===target.scorePerTick&&f.id<target.id)){target=f;bestDistance=distance;}
                }
            }
            state.neutral={phase:target?'travel':'declined',triedAt:o.tick,target:target?flagBinding(target):null,pendingAt:null,pendingActorId:null};
            neutralCapture=neutralMarker(o,state.neutral,target?'travel':'declined',target?'admitted':enough?'no-neutral-target':'work-unavailable',neutralWork);
            if(target){phase='neutral';proposal=planQuietNeutralCapture(o,group,target,{read:p=>flagCells.has(cell(p))&&cell(p)!==cell(target)?1:read(p)});}
        }
    }
    if(proposal){
        for(const[k,n]of Object.entries(proposal.work))work[k]+=n;
        reason=proposal.reason;
        if(neutralCapture&&proposal.neutralWork)Object.assign(neutralWork,proposal.neutralWork);
        if(neutralCapture&&proposal.reason==='staging-assignment-work-unavailable'){
            // Admission happened in this observation. Preserve that explicit
            // provenance for the caller's distinct same-tick retirement check.
            const n={...state.neutral,target:{...state.neutral.target}},why='cohort-neutral-aborted';
            return {state:{phase:'finished',reason:why},moves:new Map(),
                neutralRetirement:{ids:ids.slice(),retainedIds:retainedIds.slice(),at:o.tick,reason:why,neutral:n,admissionWorkAbort:true},
                neutralCapture:neutralMarker(o,n,'aborted','work-unavailable',neutralWork),
                diagnostic:{phase:'finished',reason:why,status:'finished',members:slots(ids),retained:slots(retainedIds),deadline:49,work}};
        }
        if(proposal.status==='planned')for(const[i,p]of proposal.moves)moves.set(i,p);
    }
    let neutralSeparated=true;
    if(neutralCapture?.status==='travel'&&[...moves.values()].some(Boolean)){
        for(const c of group)for(const other of retained){neutralWork.proposedSeparationChecks++;work.selectionChecks++;
            if(range(moves.get(c.id)??c,other)<=3)neutralSeparated=false;}
    }
    if(!support(supportedIds,moves)||!support(retainedIds,moves)||!neutralSeparated){
        // A route is geometry only. Preserve the already-proved current holds
        // rather than acquire another field or borrow a missing healing band.
        for(const id of moves.keys())moves.set(id,null);
        if(neutralCapture?.status==='travel')neutralCapture.reason='certificate-hold';
        reason=assembling?'cohort-assembly-support-hold':'cohort-proposed-support-hold';proposal={status:'unchanged'};
    }
    state.attempted=[...moves.values()].some(Boolean);
    if(neutralCapture?.status==='travel'&&!state.attempted&&neutralCapture.reason!=='certificate-hold')neutralCapture.reason='geometry-hold';
    if(Object.entries(work).some(([k,n])=>!Number.isFinite(n)||n<0||n>openingCohortLimits[k]))return finish('cohort-work-limit');
    return {state,moves,...(neutralCapture?{neutralCapture}:{}),diagnostic:{phase,reason,status:proposal?.status??'holding',members:slots(ids),retained:slots(retainedIds),deadline:49,work}};
}

const flagBinding=f=>({id:f.id,x:f.x,y:f.y,effectType:f.effectType,scorePerTick:f.scorePerTick});
const newNeutralWork=()=>({targetChecks:0,bindingChecks:0,occupancyChecks:0,terminalChecks:0,retirementChecks:0,
    progressChecks:0,currentSeparationChecks:0,proposedSeparationChecks:0,outsiderBodyInspections:0,outsiderBandWrites:0,assignmentChecks:0});
export function validNeutralCohort(n,lastTick,ids){
    if(!keys(n,['phase','triedAt','target','pendingAt','pendingActorId'])||!['declined','travel','pending'].includes(n.phase)||
        !Number.isInteger(n.triedAt)||n.triedAt<2||n.triedAt>48||n.triedAt>lastTick)return false;
    if(n.phase==='declined')return n.target===null&&n.pendingAt===null&&n.pendingActorId===null;
    if(!keys(n.target,['id','x','y','effectType','scorePerTick'])||!id(n.target.id)||!point(n.target)||
        !['eff_damage_taken_modifier','eff_attack_modifier','eff_ranged_attack_modifier','eff_heal_modifier'].includes(n.target.effectType)||
        n.target.scorePerTick!==({eff_damage_taken_modifier:5,eff_attack_modifier:3,eff_ranged_attack_modifier:3,eff_heal_modifier:4})[n.target.effectType])return false;
    return n.phase==='travel'?n.pendingAt===null&&n.pendingActorId===null:
        Number.isInteger(n.pendingAt)&&n.pendingAt>=n.triedAt&&n.pendingAt<=lastTick&&n.pendingAt<49&&Array.isArray(ids)&&ids.includes(n.pendingActorId);
}
const creepSlot=(creeps,id)=>{const slot=creeps.findIndex(c=>c.id===id);return slot<0?null:slot;};
const neutralMarker=(o,n,status,reason,work)=>({status,target:n.target?o.flags.findIndex(f=>f.id===n.target.id):null,
    admittedAt:n.triedAt,pendingAt:n.pendingAt,pendingActor:n.pendingActorId===null?null:creepSlot(o.creeps,n.pendingActorId),
    capturedAt:status==='captured'?o.tick:null,reason,work});

// Only a previously validated active lease enters here. Terminal processing
// returns no owners, allowing the caller's original escape and guarded travel.
function planActiveNeutral(o,previous,{read,previousFrame,previousProposed,prepareAssault,assaultOwner,higherPriorityOwner,pressureOverride,neutralBinding},work){
    const nw=newNeutralWork(),n=previous.neutral,ids=previous.ids,retainedIds=previous.retainedIds;
    const target=neutralBinding?.target;
    if(!target||!Number.isInteger(neutralBinding.checks)||neutralBinding.checks<6||neutralBinding.checks>12)
        return {invalid:true};
    nw.bindingChecks=neutralBinding.checks;work.selectionChecks+=neutralBinding.checks;
    const charge=(key,count=1)=>{nw[key]+=count;work.selectionChecks+=count;};
    const slots=list=>list.map(i=>o.creeps.findIndex(c=>c.id===i));
    const finish=(reason,status,why,retire=false)=>{
        const state={phase:'finished',reason};
        const result={state,moves:new Map(),diagnostic:{phase:'finished',reason,status:'finished',members:slots(ids),retained:slots(retainedIds),deadline:49,work},
            neutralCapture:neutralMarker(o,n,status,why,nw)};
        if(retire){
            if(work.selectionChecks+12>openingCohortLimits.selectionChecks)return {...result,invalid:true};
            const copied=[...ids,...retainedIds];
            result.neutralRetirement={ids:copied.slice(0,5),retainedIds:copied.slice(5),at:o.tick,reason,
                neutral:{...n,target:{...n.target}}};
        }
        return result;
    };
    const abort=why=>finish('cohort-neutral-aborted','aborted',why,true);
    const check=()=>charge('terminalChecks');
    check();if(o.tick>=49)return finish('cohort-opening-expired','expired','opening-expired');
    if(typeof read!=='function')return {...finish('cohort-api-unavailable','aborted','work-unavailable'),invalid:true};
    const group=ids.map(i=>o.myCreeps.find(c=>c.id===i)),retained=retainedIds.map(i=>o.myCreeps.find(c=>c.id===i));
    const army=[...group,...retained],friends=o.myCreeps.filter(live);
    const health=army.some((c,index)=>{work.selectionChecks++;return !live(c)||c.hits!==c.hitsMax||c.fatigue!==0||!part(c,'move')||
        !part(c,index===0||index===5||index===6?'heal':index<5?'attack':'ranged_attack');})||
        friends.some(c=>!army.includes(c)&&c.hits<c.hitsMax)||friends.length!==14;
    let onFlag=false;const flagOccupants=[];
    if(!health)for(const c of army){
        const f=o.flags.find(f=>{work.selectionChecks++;return cell(f)===cell(c);});
        if(f){onFlag=true;flagOccupants.push({c,f});}
    }
    const threats=o.enemies.filter(c=>live(c)&&(part(c,'attack')||part(c,'ranged_attack')))
        .map(c=>({c,reach:(part(c,'ranged_attack')?3:1)+(part(c,'move')?1:0)}));
    const pressure=pressureOverride||!health&&army.some(c=>threats.some(({c:e,reach})=>{work.selectionChecks++;return range(c,e)-reach<8;}));
    let stalls=previous.attempted?previous.stalls:0;
    if(!health&&!pressure&&previous.attempted){
        if(!Array.isArray(previousFrame)||group.some(c=>!previousFrame.some(p=>p.id===c.id&&point(p))))
            return {...finish('cohort-frame-unavailable','aborted','stalled'),invalid:true};
        const moved=group.some(c=>{work.selectionChecks++;nw.progressChecks++;return cell(c)!==cell(previousFrame.find(p=>p.id===c.id));});
        stalls=moved?0:stalls+1;
    }
    const moves=new Map([...ids,...retainedIds].map(i=>[i,null]));
    const support=(members,steps)=>{work.supportChecks++;return secondaryStepSupport(friends,members,steps);};
    const supported=!health&&!pressure&&support(ids,moves)&&support(retainedIds,moves);
    let separated=false;
    if(supported){work.selectionChecks+=35;nw.currentSeparationChecks=35;separated=openingCohortSeparated(o,previous);}
    // Binding and predicate1 were necessarily checked globally/at entry.
    // Reserve total76 new units against original work, including the one
    // original displacement pass above; already spent neutral units are not
    // reserved twice and are still charged exactly once in the final meter.
    const originalSelection=work.selectionChecks-nw.bindingChecks-nw.terminalChecks;
    if(originalSelection+76>openingCohortLimits.selectionChecks){check();return abort('work-unavailable');}
    let occupant=null;
    for(const c of group){charge('occupancyChecks');if(live(c)&&cell(c)===cell(target))occupant=c;}
    let authorized=false;
    if(occupant){
        if(n.phase==='pending')authorized=occupant.id===n.pendingActorId;
        else{
            const before=previousFrame?.find(c=>c.id===occupant.id),proposal=previousProposed?.find(c=>c.id===occupant.id)?.next;
            authorized=point(before)&&point(proposal)&&range(before,proposal)===1&&cell(proposal)===cell(target)&&cell(before)!==cell(target);
        }
    }
    const badFlag=flagOccupants.some(({c,f})=>c!==occupant||f!==target||!authorized);
    // Fresh original assault gets first refusal only through its original
    // health/support/separation/no-flag preflight. A pending exception is not it.
    let admitted=assaultOwner;
    if(!admitted&&!higherPriorityOwner&&!health&&!pressure&&supported&&separated&&!onFlag&&typeof prepareAssault==='function')
        admitted=prepareAssault()?.admitted===true;
    check();if(admitted)return finish('assault-admitted','aborted','assault-handoff');
    check();if(higherPriorityOwner)return abort('higher-priority-owner');
    check();if(health)return abort('health-or-mobility');
    check();if(pressure)return abort('pressure');
    check();if(!supported)return abort('current-support');
    check();if(!separated)return abort('current-separation');
    check();if(badFlag)return abort('flag-occupancy');
    check();if(target.my!==undefined){
        if(target.my===true&&n.phase==='pending'&&occupant?.id===n.pendingActorId)
            return finish('cohort-neutral-captured','captured','captured',true);
        return abort(target.my===false?'target-enemy':'target-owned-other');
    }
    check();if(n.phase==='pending'&&occupant?.id!==n.pendingActorId)return abort('pending-left');
    check();if(stalls>=3)return abort('stalled');
    check();if(n.phase==='travel'&&!occupant&&originalSelection+76+78>openingCohortLimits.selectionChecks||
        work.selectionChecks+35+(n.phase==='travel'&&!occupant?78:0)>openingCohortLimits.selectionChecks)return abort('work-unavailable');
    const state={...previous,lastTick:o.tick,stalls,attempted:false,neutral:{...n,target:{...n.target}}};
    let status=n.phase,reason=n.phase==='pending'?'capture-pending':'travel',proposal=null;
    if(occupant&&authorized){
        if(n.phase==='travel')state.neutral={...state.neutral,phase:'pending',pendingAt:o.tick,pendingActorId:occupant.id};
        status='pending';reason='capture-pending';
    }else if(n.phase==='travel'){
        const flagCells=new Set(o.flags.filter(f=>f!==target).map(cell));
        proposal=planQuietNeutralCapture(o,group,target,{read:p=>flagCells.has(cell(p))?1:read(p)});
        for(const[k,value]of Object.entries(proposal.work))work[k]+=value;
        Object.assign(nw,proposal.neutralWork);
        if(proposal.reason==='staging-assignment-work-unavailable')return abort('work-unavailable');
        if(proposal.status==='planned')for(const[i,p]of proposal.moves)moves.set(i,p);
        let safe=true;
        if([...moves.values()].some(Boolean))for(const c of group)for(const other of retained){charge('proposedSeparationChecks');
            if(range(moves.get(c.id)??c,other)<=3)safe=false;}
        if(!support(ids,moves)||!support(retainedIds,moves)||!safe){
            for(const i of moves.keys())moves.set(i,null);reason='certificate-hold';
        }else if(![...moves.values()].some(Boolean))reason='geometry-hold';
        state.attempted=[...moves.values()].some(Boolean);
    }
    if(Object.entries(work).some(([k,value])=>!Number.isFinite(value)||value<0||value>openingCohortLimits[k])||
        nw.outsiderBodyInspections>450||nw.outsiderBandWrites>441)return {...finish('cohort-work-limit','aborted','work-unavailable'),invalid:true};
    return {state,moves,neutralCapture:neutralMarker(o,state.neutral,status,reason,nw),diagnostic:{phase:'neutral',reason:proposal?.reason??reason,
        status:proposal?.status??'holding',members:slots(ids),retained:slots(retainedIds),deadline:49,work}};
}
