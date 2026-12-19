// Territory alternative: safe captures, selective supported contests, pressure evasion.
import {planOpeningCohort,validOpeningCohortState,openingCohortSeparated,openingCohortLimits,validNeutralCohort} from './opening-melee-cohort.js';
import {planConcentratedAssault,validAssaultState,assaultLimits} from './concentrated-assault.js';
import {planQuietAssembly,planQuietAssaultStage,planQuietRendezvous,planQuietRelief,planQuietHealerRecovery,groupDetourLimits} from './group-travel-detour.js';
import {selectPairEscape} from './paired-retreat.js';
import {planMeleePassage,meleePassageLimits} from './melee-travel-passage.js';
import {selectEarlyFlag} from './early-flag-priority.js';
import {planFlagContest,validFlagContestState,supportFlagWithdrawal} from './flag-raid-contest.js';
// Arena APIs are injected; observations, calls and displacement remain separate.
const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<100&&p.y<100;
// All keys follow validated 0..99 coordinates. Numeric keys avoid repeated
// coordinate-string allocation in the full-map flood and terrain memo.
const pos=p=>({x:p.x,y:p.y}),cell=p=>p.y*100+p.x;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const edgeRoom=p=>{const x=Math.min(p.x,99-p.x),y=Math.min(p.y,99-p.y);return [Math.min(x,y),Math.max(x,y)];};
const live=c=>c.exists!==false&&c.hits>0;
const has=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0);
const scout=c=>!c.body.some(p=>['attack','ranged_attack','heal'].includes(p.type));
const id=s=>typeof s==='string'&&s.length>0&&s.length<=128;
const valid=c=>c&&id(c.id)&&point(c)&&typeof c.my==='boolean'&&Number.isSafeInteger(c.hits)&&Number.isSafeInteger(c.hitsMax)&&
    c.hits>=0&&c.hits<=c.hitsMax&&c.hitsMax>0&&Number.isSafeInteger(c.fatigue)&&c.fatigue>=0&&Array.isArray(c.body)&&c.body.length>0&&c.body.length<=50&&
    Array.from(c.body).every(p=>p&&['move','attack','ranged_attack','heal','tough'].includes(p.type)&&Number.isFinite(p.hits)&&p.hits>=0&&p.hits<=100);
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};
const effects={eff_damage_taken_modifier:[1,5],eff_attack_modifier:[2,3],eff_ranged_attack_modifier:[2,3],eff_heal_modifier:[2,4]};
export const flagRaidLimits=Object.freeze({queries:2,maxOps:1000,route:20,rectangle:400,cacheTicks:4,stalls:3,
    neighbours:112,terrainReads:10000,matrixWrites:10802,clones:2,threatCells:2366,threatChecks:4096,
    armyThreatCells:7406,fieldCells:10000,fieldEdges:80000});
export const meleeTravelLimits=Object.freeze({links:196,supportChecks:336});
export function planFlagRaid(o,previous=null,context={}){
    let openingCohort=null,openingCohortState=previous?.openingCohort??null;
    let neutralCapture=null,neutralBinding=null;
    let cohortRetirement=previous?.cohortRetirement??null;
    let assault=null,assaultPreparation=null,assaultState=previous?.assault??null;
    let rendezvous=null,rendezvousState=null,relief=null,reliefState=null,reliefPin=null,reliefRetired=false;
    let contest=null,pairEscape=null,meleeTravel=null,regroup=null,healerRecovery=null;const escapeChoices=new Map();const prepositioning=new Set();
    const tick=o?.tick,work={queries:0,ops:0,neighbours:0,terrainReads:0,matrixWrites:0,clones:0,threatCells:0,threatChecks:0,
        armyThreatCells:0,fieldCells:0,fieldEdges:0};
    const friends=o?.myCreeps,foes=o?.enemies,all=o?.creeps,flags=o?.flags;
    // Keep admitted 5/7 identity outside the helper's two-key finished state.
    const validRetirement=(r,s,lastTick,roster,scouts)=>{
        const neutral=context.neutralCohortCaptureExperiment===true&&['cohort-neutral-captured','cohort-neutral-aborted'].includes(r?.reason);
        const admissionWorkAbort=neutral&&r.reason==='cohort-neutral-aborted'&&r.admissionWorkAbort===true;
        if(!r||typeof r!=='object'||Object.keys(r).length!==(admissionWorkAbort?6:neutral?5:4)||
            !['ids','retainedIds','at','reason',...(neutral?['neutral']:[]),...(admissionWorkAbort?['admissionWorkAbort']:[])].every(k=>Object.hasOwn(r,k))||
            s?.phase!=='finished'||r.reason!==s.reason||!Number.isSafeInteger(r.at)||r.at>lastTick||
            (neutral?r.at<2||r.at>=49: r.reason==='cohort-health-or-flag'?r.at<2||r.at>=49:r.reason!=='cohort-opening-expired'||r.at!==49)||
            neutral&&(!validNeutralCohort(r.neutral,admissionWorkAbort?r.at:r.at-1,r.ids)||!['travel','pending'].includes(r.neutral.phase)||
                admissionWorkAbort&&(r.neutral.phase!=='travel'||r.neutral.triedAt!==r.at||r.neutral.pendingAt!==null||r.neutral.pendingActorId!==null)||
                r.reason==='cohort-neutral-captured'&&r.neutral.phase!=='pending'||
                !flags.some(f=>['id','x','y','effectType','scorePerTick'].every(k=>f[k]===r.neutral.target?.[k])))||
            !Array.isArray(r.ids)||r.ids.length!==5||!Array.isArray(r.retainedIds)||r.retainedIds.length!==7)return false;
        const ids=[...r.ids,...r.retainedIds];
        if(new Set(ids).size!==12||ids.some(i=>!id(i)||!roster.includes(i)||scouts.includes(i)))return false;
        const role=(i,k)=>{const c=friends.find(c=>c.id===i);return !c||(c.body.some(p=>p.type===k)&&
            !c.body.some(p=>['attack','ranged_attack','heal'].includes(p.type)&&p.type!==k));};
        return role(r.ids[0],'heal')&&r.ids.slice(1).every(i=>role(i,'attack'))&&
            r.retainedIds.slice(0,2).every(i=>role(i,'heal'))&&r.retainedIds.slice(2).every(i=>role(i,'ranged_attack'));
    };
    // Failure holds also see unvalidated HP. Keep unknown actors owned without
    // coercing their health; a missing value is not proof that an actor is dead.
    const holds=()=>new Map((Array.isArray(friends)&&friends.length<=14?friends:[]).filter(c=>c&&id(c.id)&&c.exists!==false&&
        (!Number.isFinite(c.hits)||c.hits>0)).map(c=>[c.id,null]));
    const result=(state,moves,targets=[],evading=new Set(),routes=[],armyTargets=[])=>({state,moves,...(assault?.focus?{meleeFocus:assault.focus}:{}),diagnostic:{phase:state.phase,reason:state.reason,
        ownedMask:(Array.isArray(all)?all:[]).slice(0,28).reduce((bits,c,i)=>bits|(moves?.has(c?.id)?1<<i:0),0),
        ...(prepositioning.size?{prepositioningMask:all.reduce((bits,c,i)=>bits|(prepositioning.has(c.id)?1<<i:0),0)}:{}),
        ...(pairEscape?{pairEscape:{reason:pairEscape.reason,work:pairEscape.work,
            ...(pairEscape.ids?{members:pairEscape.ids.map(id=>all.findIndex(c=>c.id===id))}:{})}}:{}),
        ...(meleeTravel?{meleeTravel:meleeTravel.diagnostic}:{}),
        ...(neutralCapture?{neutralCapture}:{}),...(openingCohort?{openingCohort}:{}),...(regroup?{regroup}:{}),...(rendezvous?{rendezvous}:{}),...(relief?{relief}:{}),...(healerRecovery?{healerRecovery}:{}),
        ...(cohortRetirement?{cohortRetirement:{members:cohortRetirement.ids.map(i=>all.findIndex(c=>c.id===i)),
            retained:cohortRetirement.retainedIds.map(i=>all.findIndex(c=>c.id===i)),at:cohortRetirement.at,reason:cohortRetirement.reason,
            ...(cohortRetirement.neutral?{neutral:{phase:cohortRetirement.neutral.phase,triedAt:cohortRetirement.neutral.triedAt,
                target:flags.findIndex(f=>f.id===cohortRetirement.neutral.target.id),pendingAt:cohortRetirement.neutral.pendingAt,
                pendingActor:cohortRetirement.neutral.pendingActorId===null?null:(all.some(c=>c.id===cohortRetirement.neutral.pendingActorId)?all.findIndex(c=>c.id===cohortRetirement.neutral.pendingActorId):null)}}:{})}}:{}),
        ...(assault?{assault:{phase:assault.state.phase,reason:assault.state.reason??assault.phase,
            members:(assault.state.ids??[]).map(id=>all.findIndex(c=>c.id===id)),
            deadline:assault.state.withdrawUntil??(assault.state.started?assault.state.started+assaultLimits.lifetime:null),
            fallback:assault.state.phase==='finished'?'raid-evasion':null,work:assault.work}}:{}),
        evadingMask:(Array.isArray(all)?all:[]).slice(0,28).reduce((bits,c,i)=>bits|(evading.has(c?.id)?1<<i:0),0),targets,routes,armyTargets,work,...(contest?.diagnostic?{contest:contest.diagnostic}:{})}});
    const stop=reason=>{neutralCapture=null;openingCohort=null;cohortRetirement=null;assault=null;contest=null;pairEscape=null;meleeTravel=null;regroup=null;healerRecovery=null;rendezvous=null;rendezvousState=null;relief=null;reliefState=null;prepositioning.clear();return result({phase:'finished',reason,lastTick:tick},holds());};
    if(context.compatible!==true || ['earlyFlagPriority','groupTravelDetour','localGroup','concentratedAssault','quietHealerRecovery','openingCohort','neutralCohortCaptureExperiment'].some(k=>Object.hasOwn(context,k)&&typeof context[k]!=='boolean') ||
        context.neutralCohortCaptureExperiment===true&&context.openingCohort!==true||
        (previous?.openingCohort?.neutral||previous?.cohortRetirement?.neutral)&&context.neutralCohortCaptureExperiment!==true||
        context.openingCohort===true&&(context.concentratedAssault!==true||context.localGroup!==true||context.groupTravelDetour!==true)||
        previous?.openingCohort&&context.openingCohort!==true||
        context.localGroup===true&&context.groupTravelDetour!==true||
        context.quietHealerRecovery===true&&(context.concentratedAssault!==true||context.localGroup!==true||context.groupTravelDetour!==true)||
        context.concentratedAssault===true&&context.localGroup!==true||previous?.assault&&context.concentratedAssault!==true)return stop('incompatible-configuration');
    if(previous?.phase==='finished')return previous.cohortRetirement!==undefined?stop('state-unavailable'):result(previous,holds());
    if(!Number.isSafeInteger(tick)||tick<1||tick>2000)return stop('tick-unavailable');
    if(!Array.isArray(friends)||friends.length>14||!Array.isArray(foes)||foes.length>14||!Array.isArray(all)||all.length>28||
        !Array.from(all).every(valid)||new Set(all.map(c=>c.id)).size!==all.length||new Set(all).size!==all.length||
        new Set(friends).size!==friends.length||new Set(foes).size!==foes.length||
        Array.from(friends).some(c=>!all.includes(c)||!c.my)||Array.from(foes).some(c=>!all.includes(c)||c.my||!live(c))||
        all.some(c=>c.my?!friends.includes(c):live(c)&&!foes.includes(c))||
        new Set(all.filter(live).map(cell)).size!==all.filter(live).length)return stop('observation-unavailable');
    if(!Array.isArray(flags)||flags.length!==7||flags.some(f=>!f||!id(f.id)||!point(f)||f.exists===false||![true,false,undefined].includes(f.my)||
        !Object.hasOwn(effects,f.effectType)||f.scorePerTick!==effects[f.effectType][1])||new Set(flags.map(f=>f.id)).size!==7||new Set(flags.map(cell)).size!==7||
        Object.entries(effects).some(([type,[n]])=>flags.filter(f=>f.effectType===type).length!==n))return stop('flags-unavailable');
    if(typeof context.search!=='function'||typeof context.CostMatrix!=='function'||typeof context.terrainAt!=='function')return stop('api-unavailable');
    const flagKey=JSON.stringify(flags.map(f=>[f.id,f.x,f.y,f.effectType,f.scorePerTick]).sort((a,b)=>a[0].localeCompare(b[0])));
    const signature=JSON.stringify([all.map(c=>[c.id,c.my,c.exists!==false,c.x,c.y,c.hits,c.hitsMax,c.fatigue,c.body.map(p=>[p.type,p.hits])]),flags.map(f=>[f.id,f.my])]);
    if(previous){
        if(previous.phase!=='active'||!Number.isSafeInteger(previous.lastTick)||previous.lastTick<1||previous.lastTick>2000||
            !Array.isArray(previous.roster)||previous.roster.length!==14||!Array.from(previous.roster).every(id)||new Set(previous.roster).size!==14||
            !Array.isArray(previous.scouts)||previous.scouts.length!==2||new Set(previous.scouts).size!==2||Array.from(previous.scouts).some(s=>!previous.roster.includes(s))||
            !Array.isArray(previous.assignments)||previous.assignments.length>2||new Set(previous.assignments.map(a=>a?.actorId)).size!==previous.assignments.length||
            Array.from(previous.assignments).some(a=>!previous.scouts.includes(a?.actorId)||!flags.some(f=>f.id===a.targetId)||!point(a.from)||
                a.next!==null&&!point(a.next)||!Number.isSafeInteger(a.madeAt)||a.madeAt<1||a.madeAt>previous.lastTick||
                !Number.isInteger(a.stalls)||a.stalls<0||a.stalls>=3||!Array.isArray(a.path)||a.path.length>20||!Array.from(a.path).every(point))||
            !Array.isArray(previous.blocked)||previous.blocked.length>14||Array.from(previous.blocked).some(b=>!previous.scouts.includes(b?.actorId)||!flags.some(f=>f.id===b.targetId)||!Number.isSafeInteger(b.until)||
                b.until<=previous.lastTick||b.until>previous.lastTick+3)||
            !Array.isArray(previous.frame)||previous.frame.length>14||!Array.isArray(previous.proposed)||previous.proposed.length>14||
            Array.from(previous.frame).some(p=>!previous.roster.includes(p?.id)||!point(p))||Array.from(previous.proposed).some(p=>!previous.roster.includes(p?.id)||p.next!==null&&!point(p.next)))return stop('state-unavailable');
        const lastFrame=new Map(previous.frame.map(p=>[p.id,p]));
        const lastProposed=new Map(previous.proposed.map(p=>[p.id,p.next]));
        if(lastFrame.size!==previous.frame.length||lastProposed.size!==previous.proposed.length||lastFrame.size!==lastProposed.size||
            previous.proposed.some(p=>!lastFrame.has(p.id)||p.next!==null&&range(lastFrame.get(p.id),p.next)!==1))return stop('state-unavailable');
        const rv=previous.rendezvous;
        if(rv!==undefined&&(!rv||typeof rv!=='object'||Object.keys(rv).length!==3||
            !['donorId','receiverId','flagId'].every(k=>id(rv[k]))||rv.donorId===rv.receiverId||
            !previous.roster.includes(rv.donorId)||!previous.roster.includes(rv.receiverId)||
            !flags.some(f=>f.id===rv.flagId&&f.scorePerTick===4)))return stop('state-unavailable');
        // Disabled relief has no state authority; retain the parent planner behavior.
        const rf=context.concentratedAssault===true?previous.relief:undefined;
        if(rf!==undefined){
            const lists=['carriedIds','escortIds','guardIds'];
            if(!rf||typeof rf!=='object'||Object.keys(rf).length!==6||
                !['donorId','receiverId','flagId'].every(k=>id(rf[k]))||
                lists.some(k=>!Array.isArray(rf[k])||rf[k].length!==1||!Array.from(rf[k]).every(id))||
                !flags.some(f=>f.id===rf.flagId&&f.scorePerTick===4))return stop('state-unavailable');
            const bound=[rf.donorId,rf.receiverId,...lists.flatMap(k=>rf[k])];
            if(new Set(bound).size!==5||bound.some(i=>!previous.roster.includes(i)||previous.scouts.includes(i)))return stop('state-unavailable');
            // Validate every present nominal role before treating actor loss as normal.
            const role=(i,k)=>{const c=friends.find(c=>c.id===i);return !c||(c.body.some(p=>p.type===k)&&
                !c.body.some(p=>['attack','ranged_attack','heal'].includes(p.type)&&p.type!==k));};
            if(!role(rf.donorId,'heal')||!role(rf.receiverId,'heal')||!role(rf.carriedIds[0],'attack')||
                !role(rf.escortIds[0],'ranged_attack')||!role(rf.guardIds[0],'ranged_attack'))return stop('state-unavailable');
            // A casualty retires only this preparation pin. Ordinary planning and
            // emergency evasion still run this tick; do not reacquire relief yet.
            reliefRetired=bound.some(i=>{const c=friends.find(c=>c.id===i);return !c||!live(c);});
            reliefPin=reliefRetired?null:rf;
        }
        if(!validOpeningCohortState(previous.openingCohort,previous.lastTick,previous.roster,context.neutralCohortCaptureExperiment===true))return stop('state-unavailable');
        if(previous.openingCohort?.neutral){
            const prior=previous.openingCohort;
            const role=(i,k)=>{const c=friends.find(c=>c.id===i);return !c||(c.body.some(p=>p.type===k)&&
                !c.body.some(p=>['attack','ranged_attack','heal'].includes(p.type)&&p.type!==k));};
            if(!role(prior.ids[0],'heal')||prior.ids.slice(1).some(i=>!role(i,'attack'))||
                prior.retainedIds.slice(0,2).some(i=>!role(i,'heal'))||prior.retainedIds.slice(2).some(i=>!role(i,'ranged_attack')))
                return stop('state-unavailable');
            const n=prior.neutral;
            if(n.target){
                let target=null,checks=0;
                for(const f of flags){checks++;if(f.id===n.target.id){target=f;break;}}
                if(!target)return stop('flag-binding-changed');
                for(const k of ['id','x','y','effectType','scorePerTick']){checks++;if(target[k]!==n.target[k])return stop('flag-binding-changed');}
                neutralBinding={target,checks};
            }
            if(n.phase==='pending'&&!previous.frame.some(c=>c.id===n.pendingActorId&&cell(c)===cell(n.target)))return stop('state-unavailable');
        }
        if(previous.cohortRetirement!==undefined&&(!validRetirement(previous.cohortRetirement,previous.openingCohort,
            previous.lastTick,previous.roster,previous.scouts)||context.openingCohort!==true))return stop('state-unavailable');
        if(!validAssaultState(previous.assault,previous.lastTick,previous.roster,flags)||
            previous.assault&&previous.assault.phase!=='finished'&&previous.contest!=null)return stop('state-unavailable');
        if(!validFlagContestState(previous.contest,previous.lastTick,previous.roster,flags,context.localGroup===true))return stop('state-unavailable');
        if(previous.flagKey!==flagKey)return stop('flag-binding-changed');
        if(tick===previous.lastTick)return signature===previous.signature?result(previous,holds()):stop('conflicting-duplicate');
        if(tick!==previous.lastTick+1)return stop('observation-gap');
        if(friends.some(c=>!previous.roster.includes(c.id)))return stop('unknown-friendly');
        if(friends.filter(live).some(c=>{const before=lastFrame.get(c.id),proposed=lastProposed.get(c.id);
            return !before||cell(c)!==cell(before)&&(!proposed||cell(c)!==cell(proposed));}))return stop('unexpected-displacement');
    }else if(tick!==1||friends.length!==14||friends.some(c=>!live(c))||friends.filter(scout).length!==2)return stop('initial-admission');
    const scouts=previous?.scouts??friends.filter(scout).map(c=>c.id),roster=previous?.roster??friends.map(c=>c.id);
    // The caller has validated prior ownership/continuity, including at expiry.
    const retainCohortSupport=handoff=>{
        const prior=previous?.openingCohort,s=handoff?.state;
        if(handoff?.neutralRetirement){
            const r=handoff.neutralRetirement,admissionWorkAbort=r.admissionWorkAbort===true,n=admissionWorkAbort?r.neutral:prior?.neutral;
            if(cohortRetirement||previous.lastTick!==tick-1||r.at!==tick||!validRetirement(r,s,tick,roster,scouts))return false;
            if(admissionWorkAbort){
                const marker=handoff.neutralCapture,target=flags.find(f=>f.id===n.target.id);
                if(!['assemble','active'].includes(prior?.phase)||prior.neutral!==undefined||
                    !validOpeningCohortState(prior,previous.lastTick,roster,true)||
                    !target||target.my!==undefined||handoff.moves.size!==0||
                    marker?.status!=='aborted'||marker.reason!=='work-unavailable'||marker.admittedAt!==tick||
                    marker.target!==flags.indexOf(target)||marker.pendingAt!==null||marker.pendingActor!==null||
                    marker.capturedAt!==null||!(marker.work.targetChecks>0))return false;
            }else if(prior?.phase!=='active'||!['travel','pending'].includes(n?.phase)||
                JSON.stringify(r.neutral)!==JSON.stringify(n))return false;
            const same=(list,source)=>list.every((i,k)=>{
                handoff.diagnostic.work.selectionChecks++;handoff.neutralCapture.work.retirementChecks++;return i===source[k];
            });
            if(!same(r.ids,prior.ids)||!same(r.retainedIds,prior.retainedIds)||
                handoff.diagnostic.work.selectionChecks>openingCohortLimits.selectionChecks)return false;
            if(r.reason==='cohort-neutral-captured'&&(n.phase!=='pending'||
                !flags.some(f=>f.id===n.target.id&&f.my===true)||!friends.some(c=>c.id===n.pendingActorId&&live(c)&&cell(c)===cell(n.target))))return false;
            if(r.reason==='cohort-neutral-aborted'&&!['higher-priority-owner','health-or-mobility','pressure','current-support',
                'current-separation','flag-occupancy','target-enemy','target-owned-other','pending-left','stalled','work-unavailable'].includes(handoff.neutralCapture?.reason))return false;
            cohortRetirement=r;return true;
        }
        if(cohortRetirement||!['assemble','active'].includes(prior?.phase)||s?.phase!=='finished'||
            !['cohort-health-or-flag','cohort-opening-expired'].includes(s.reason))return true;
        if(previous.lastTick!==tick-1||!validOpeningCohortState(prior,previous.lastTick,roster,context.neutralCohortCaptureExperiment===true))return false;
        if(s.reason==='cohort-health-or-flag'){
            const army=[...prior.ids,...prior.retainedIds].map(i=>friends.find(c=>c.id===i));
            if(army.some(c=>!c||!live(c)||!has(c,'move')||c.fatigue!==0||flags.some(f=>cell(c)===cell(f)))||
                !army.some(c=>c.hits<c.hitsMax)||friends.some(c=>!army.includes(c)&&c.hits<c.hitsMax))return true;
        }
        const r={ids:prior.ids.slice(),retainedIds:prior.retainedIds.slice(),at:tick,reason:s.reason};
        if(!validRetirement(r,s,tick,roster,scouts))return false;
        cohortRetirement=r;return true;
    };
    if(friends.some(c=>scouts.includes(c.id)&&!scout(c)))return stop('state-unavailable');
    const moves=holds(),reserved=new Set(),occupied=new Set(all.filter(live).map(cell)),evading=new Set(),routes=[],targets=[];
    let terrain=null;
    const armed=foes.filter(c=>has(c,'attack')||has(c,'ranged_attack')).map(c=>{
        const ranged=has(c,'ranged_attack'),mobile=has(c,'move');
        return {c,radius:(ranged?3:1)+(mobile?1:0),mobile};
    });
    const margin=p=>{let value=Infinity;for(const {c,radius}of armed){work.threatChecks++;value=Math.min(value,range(p,c)-radius);}return value;};
    const read=p=>{
        // Validated map cells use one byte: zero is unread, 1..3 encode 0..2.
        // Allocate only on demand and never retain terrain across observations.
        const k=cell(p);if(terrain===null)terrain=new Uint8Array(10000);
        const known=terrain[k];if(known)return known-1;
        if(work.terrainReads>=flagRaidLimits.terrainReads)throw Error('terrain-limit');
        work.terrainReads++;const v=context.terrainAt(p);
        if(v!==0&&v!==1&&v!==2)throw Error('terrain-unavailable');
        terrain[k]=v+1;return v;
    };
    const danger=new Set();
    let blocked=(previous?.blocked??[]).filter(b=>b.until>tick),assignments=[];
    try{
        for(const {c,radius}of armed)for(let y=Math.max(0,c.y-radius-2);y<=Math.min(99,c.y+radius+2);y++)
            for(let x=Math.max(0,c.x-radius-2);x<=Math.min(99,c.x+radius+2);x++){work.threatCells++;danger.add(y*100+x);}
        // Contest owns a separate string-key occupancy interface. Preserve it;
        // only this planner's private lookup representation changes.
        const contestOccupied=new Set(all.filter(live).map(c=>`${c.x},${c.y}`));
        const continuingAssault=assaultState&&assaultState.phase!=='finished';
        let openingHandoff=null,openingAssaultChecked=false;
        // Only a real admitted quiet birth preparation may defer FRESH territory
        // acquisition. Existing contest/assault owners and emergency movement
        // retain priority; declined preparation takes the original contest path.
        const activeNeutral=context.neutralCohortCaptureExperiment===true&&['travel','pending'].includes(openingCohortState?.neutral?.phase);
        const openingQuiet=context.openingCohort===true&&openingCohortState?.phase!=='finished'&&
            (activeNeutral||!continuingAssault&&previous?.contest==null)&&
            friends.filter(live).every(c=>margin(c)>=(scouts.includes(c.id)?3:8));
        if(context.openingCohort===true&&openingCohortState?.phase!=='finished'&&(activeNeutral||openingQuiet)){
            openingHandoff=planOpeningCohort(o,openingCohortState,{read,previousFrame:previous?.frame,previousProposed:previous?.proposed,
                neutralCohortCaptureExperiment:context.neutralCohortCaptureExperiment===true,occupied,neutralBinding,
                pressureOverride:!openingQuiet,assaultOwner:!!continuingAssault,higherPriorityOwner:previous?.contest!=null,
                prepareAssault:context.concentratedAssault===true&&!assaultState&&tick>1?()=>{
                    // The helper invokes this ONCE, only after observed35-pair
                    // clearance plus selected/retained current support. The
                    // original selector still owns admission, strength and clock.
                    openingAssaultChecked=true;
                    const proposal=planConcentratedAssault(o,assaultState,{read});
                    assaultPreparation=proposal.preparation??null;
                    if(proposal.state.phase!=='finished'){
                        assault={...proposal,moves:new Map([...(proposal.state.ids??[]).map(id=>[id,null]),...proposal.moves])};
                        assaultState=proposal.state;
                        const limits=proposal.phase==='assemble'?groupDetourLimits:assaultLimits;
                        if(Object.entries(proposal.work).some(([k,n])=>!Number.isFinite(n)||n<0||n>(limits[k]??0)))throw Error('assault-work-limit');
                        for(const[id,q]of assault.moves){moves.set(id,q);if(q)reserved.add(cell(q));}
                    }
                    return {admitted:assault!==null,preparation:assaultPreparation};
                }:null});
            if(openingHandoff.invalid)return stop('state-unavailable');
            neutralCapture=openingHandoff.neutralCapture??null;
            openingCohortState=openingHandoff.state;
            openingCohort=assault?null:openingHandoff.diagnostic;
            if(Object.entries(openingHandoff.diagnostic.work).some(([k,n])=>!Number.isFinite(n)||n<0||
                n>({...groupDetourLimits,...openingCohortLimits}[k]??0)))return stop('work-limit');
            if(!retainCohortSupport(openingHandoff))return stop('state-unavailable');
        }
        const cohortOwned=openingHandoff&&['assemble','active'].includes(openingHandoff.state.phase)&&openingHandoff.moves.size===12;
        contest=continuingAssault||assault||cohortOwned?{state:null,moves:new Map()}:planFlagContest(o,previous?.contest,previous?.frame,{read,occupied:contestOccupied,groupTravelDetour:context.groupTravelDetour===true,localGroup:context.localGroup===true,partitionSupport:context.openingCohort===true&&openingCohortState?.phase==='finished'&&(openingCohortState.reason==='cohort-partition-unavailable'||cohortRetirement!==null)});
        if(context.concentratedAssault===true&&!openingAssaultChecked&&(!activeNeutral||continuingAssault)&&(continuingAssault||!assaultState&&tick>1&&
            (!['assemble','active'].includes(openingCohortState?.phase)||openingCohortSeparated(o,openingCohortState))&&
            contest.state===null&&contest.diagnostic?.reason==='no-supported-advantage')){
            const proposal=planConcentratedAssault(o,assaultState,{read});
            assaultPreparation=proposal.preparation??null;
            // A declined acquisition consumes nothing. An admitted attempt is
            // never replenished after capture, attrition, or blocked withdrawal.
            if(continuingAssault||proposal.state.phase!=='finished'){
                assault={...proposal,moves:new Map([...(proposal.state.ids??[]).map(id=>[id,null]),...proposal.moves])};assaultState=proposal.state;
                const limits=proposal.phase==='assemble'?groupDetourLimits:assaultLimits;
                if(Object.entries(proposal.work).some(([k,n])=>!Number.isFinite(n)||n<0||n>(limits[k]??0)))return stop('work-limit');
                for(const[id,q]of assault.moves){moves.set(id,q);if(q)reserved.add(cell(q));}
            }
        }
        if(activeNeutral&&assault&&openingCohortState?.reason==='assault-admitted')openingCohort=null;
        const owned=new Map([...contest.moves,...(assault?.moves??[]),...(cohortOwned?openingHandoff.moves:[])]);
        if(cohortOwned)for(const[id,q]of openingHandoff.moves){moves.set(id,q);if(q)reserved.add(cell(q));}
        // Lower-priority travel must not create an outside dependency that
        // cancels the active assault. Cover either healer arrival outcome;
        // emergency evasion below keeps its original priority and freedom.
        const assaultHealer=assault?.state.phase==='active'?friends.find(c=>c.id===assault.state.ids[0]):null;
        const supportOutsiders=new Set(assaultHealer?friends.filter(c=>!owned.has(c.id)&&
            (c.hits<c.hitsMax||has(c,'attack')||has(c,'ranged_attack'))).map(c=>c.id):[]);
        const preservesAssaultSupport=(c,p)=>!supportOutsiders.has(c.id)||
            range(p,assaultHealer)>3&&range(p,moves.get(assaultHealer.id)??assaultHealer)>3;
        // Army units need more departure room; scouts retain their capture buffer.
        // Both use the same current-reach metric and bounded local escape scan.
        for(const c of friends.filter(live).slice().sort((a,b)=>margin(a)-margin(b)||a.y-b.y||a.x-b.x)){
            if(owned.has(c.id))continue;
            const safetyMargin=scouts.includes(c.id)?3:8;
            const current=margin(c);if(current>=safetyMargin)continue;evading.add(c.id);
            const options=[{p:null,safety:current}];escapeChoices.set(c.id,{current,options});
            if(c.fatigue||!has(c,'move'))continue;
            // With a positive buffer, preserve room to turn before reaching an
            // edge. Immediate danger and scouts still maximize separation first.
            const inward=!scouts.includes(c.id)&&current>=3&&edgeRoom(c)[0]<8;
            let best=null;
            for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
                work.neighbours++;const p={x:c.x+dx,y:c.y+dy};
                if(!point(p)||occupied.has(cell(p))||reserved.has(cell(p))||read(p)!==0)continue;
                const safety=margin(p);if(safety<current)continue;
                // In buffered edge evasion, holding beats a step that improves
                // neither separation nor inward room. Reassess every tick;
                // immediate danger keeps the original escape choices.
                if(inward&&safety===current&&compare(edgeRoom(p),edgeRoom(c))<=0)continue;
                let room=0;
                for(let vy=-1;vy<=1;vy++)for(let vx=-1;vx<=1;vx++)if(vx||vy){const q={x:p.x+vx,y:p.y+vy};
                    if(point(q)&&!occupied.has(cell(q))&&!danger.has(cell(q))&&read(q)===0)room++;}
                const score=inward?[...edgeRoom(p),Math.min(safetyMargin,safety),room]:
                    [Math.min(safetyMargin,safety),room,Math.min(p.x,p.y,99-p.x,99-p.y)];
                options.push({p,safety,score});
                if(!best||compare(score,best.score)>0)best={p,score};
            }
            if(best){moves.set(c.id,best.p);reserved.add(cell(best.p));}
        }
        pairEscape=selectPairEscape({friends,choices:escapeChoices,moves,reserved,contest,previousContest:previous?.contest});
        supportFlagWithdrawal(o,contest,moves,margin);
        if(contest.diagnostic?.withdrawal==='supported')for(const[id,q]of contest.moves){
            const prior=moves.get(id);if(prior&&!q)reserved.delete(cell(prior));
            // This proposal already won ordinary escape reservation. Remove only
            // its own reservation before the shared contest-map merge below.
            if(q)reserved.delete(cell(q));
        }
        // Emergency escape reserves first. The contest certificate covers every
        // independent move/stay outcome, so a conflicting contest step may hold.
        for(const [id,p]of contest.moves){
            const next=p&&!reserved.has(cell(p))?p:null;
            // Supported withdrawal can acquire holds after the initial ownership
            // snapshot. Keep those members out of ordinary travel and regrouping.
            owned.set(id,next);moves.set(id,next);if(next)reserved.add(cell(next));
        }
        // The optional birth handoff owns a fixed12-actor partition. Existing
        // contest/assault ownership and emergency escape retain first refusal.
        if(context.openingCohort===true&&openingCohortState?.phase!=='finished'&&openingHandoff===null){
            if(assault?.state.phase==='active'||assault?.state.phase==='withdraw')
                openingCohortState={phase:'finished',reason:'assault-admitted'};
            else if(contest.state!==null||owned.size||evading.size)
                openingCohortState={phase:'finished',reason:'movement-priority'};
            else{
                const handoff=planOpeningCohort(o,openingCohortState,{read,previousFrame:previous?.frame,previousProposed:previous?.proposed,
                    neutralCohortCaptureExperiment:context.neutralCohortCaptureExperiment===true,occupied,neutralBinding,
                    preparation:assaultPreparation});
                if(handoff.invalid)return stop('state-unavailable');
                neutralCapture=handoff.neutralCapture??null;
                openingCohortState=handoff.state;openingCohort=handoff.diagnostic;
                if(Object.entries(handoff.diagnostic.work).some(([k,n])=>!Number.isFinite(n)||n<0||
                    n>({...groupDetourLimits,...openingCohortLimits}[k]??0)))return stop('work-limit');
                if(!retainCohortSupport(handoff))return stop('state-unavailable');
                for(const[id,q]of handoff.moves){owned.set(id,q);moves.set(id,q);if(q)reserved.add(cell(q));}
            }
        }
        // Scouts preposition with the army's wider envelope. Build it lazily
        // and reuse it for army travel, retaining the original cell-visit bound.
        let armyDanger=null;
        const wideDanger=()=>{
            if(armyDanger===null){
                armyDanger=new Set();
                for(const {c,radius}of armed)for(let y=Math.max(0,c.y-radius-7);y<=Math.min(99,c.y+radius+7);y++)
                    for(let x=Math.max(0,c.x-radius-7);x<=Math.min(99,c.x+radius+7);x++){work.armyThreatCells++;armyDanger.add(y*100+x);}
            }
            return armyDanger;
        };
        let base=null;const set=(matrix,x,y,value)=>{work.matrixWrites++;matrix.set(x,y,value);};
        // Validated flag positions and the prepared enemy envelope are fixed
        // within this call. Share their margins without retaining them next tick.
        let flagMargins=null;
        const flagMargin=f=>{
            if(!armed.length)return Infinity;
            if(flagMargins===null)flagMargins=new Map();
            if(!flagMargins.has(f))flagMargins.set(f,margin(f));
            return flagMargins.get(f);
        };
        const claimed=new Set(),armyClaimed=new Set();
        for(const actorId of scouts){
            const c=friends.find(c=>c.id===actorId&&live(c));if(!c||c.fatigue||!has(c,'move')||evading.has(c.id))continue;
            // Keep an already occupied owned flag against an immediate unarmed
            // recapture. Escape wins above; retention needs the wider buffer.
            // Reassess every tick, without a route, reservation or sticky lease.
            if(flags.some(f=>f.my===true&&cell(f)===cell(c))&&margin(c)>=8&&
                foes.some(e=>!e.fatigue&&has(e,'move')&&!has(e,'attack')&&!has(e,'ranged_attack')&&range(c,e)===1))continue;
            // A scout cannot take another living actor's cell. Reconsider
            // next tick without route-failure backoff; keep its own flag hold.
            const available=f=>f.my!==true&&(!occupied.has(cell(f))||cell(f)===cell(c))&&!claimed.has(f.id)&&flagMargin(f)>=3&&
                !blocked.some(b=>b.actorId===c.id&&b.targetId===f.id);
            const arrivesFirst=f=>armed.every(({c:e,radius,mobile})=>!mobile||range(f,e)-radius>range(c,f)+2);
            const eligible=f=>available(f)&&arrivesFirst(f);
            const rank=(a,b)=>range(c,a)-range(c,b)||b.scorePerTick-a.scorePerTick||a.id.localeCompare(b.id);
            const old=previous?.assignments.find(a=>a.actorId===c.id);
            let target=old&&flags.find(f=>f.id===old.targetId&&eligible(f)),staging=false;
            if(context.earlyFlagPriority===true)target=selectEarlyFlag(c,flags.filter(eligible),flags,friends,foes,tick,
                {state:contest.state,moves,retainedTarget:target}).target;
            else if(!target)target=flags.filter(eligible).sort(rank)[0];
            // Prefer any admitted capture. Only then approach a currently safe
            // flag without assuming the enemy will keep moving away. Re-evaluate
            // capture admission and the wider current/next-cell buffer each tick.
            if(!target&&margin(c)>=8){
                target=old&&flags.find(f=>f.id===old.targetId&&available(f));
                // Prefer geometric progress over a boundary hold. This does
                // not certify a route; retain that hold if no alternative fits.
                const hasProgressRoom=f=>range(c,f)>Math.max(0,8-flagMargin(f));
                if(!target||!hasProgressRoom(target)){
                    const choices=flags.filter(available).sort(rank);
                    target=choices.find(hasProgressRoom)??target??choices[0];
                }
                staging=!!target;
            }
            if(!target)continue;claimed.add(target.id);targets.push([all.indexOf(c),flags.indexOf(target)]);
            if(staging)prepositioning.add(c.id);
            if(cell(c)===cell(target))continue; // Capture needs a later ownership observation.
            // A buffered approach may stop short of the flag. Its closest
            // possible endpoint is at least 8-margin(target) cells away.
            const targetRange=range(c,target),goalRange=Math.max(0,targetRange-8,staging?8-flagMargin(target):0);
            if(staging&&goalRange>=targetRange){claimed.delete(target.id);continue;}
            const routeDanger=staging?wideDanger():danger;
            let path=[],madeAt=tick,stalls=0;
            if(old&&old.targetId===target.id){
                stalls=old.next&&cell(c)===cell(old.from)?old.stalls+1:0;
                if(stalls>=3){blocked.push({actorId:c.id,targetId:target.id,until:tick+3});claimed.delete(target.id);continue;}
                if(tick-old.madeAt<=4){path=old.path.map(pos);madeAt=old.madeAt;if(path.length&&cell(path[0])===cell(c))path.shift();}
            }
            const clear=p=>point(p)&&range(c,p)===1&&preservesAssaultSupport(c,p)&&!occupied.has(cell(p))&&!reserved.has(cell(p))&&!routeDanger.has(cell(p))&&read(p)===0;
            if(!path.length||!clear(path[0])){
                path=[];madeAt=tick;
                if(base===null){base=new context.CostMatrix();for(let y=0;y<100;y++)for(let x=0;x<100;x++)set(base,x,y,255);}
                const matrix=base.clone();work.clones++;
                const minX=Math.max(0,Math.min(80,c.x-9)),minY=Math.max(0,Math.min(80,c.y-9));
                for(let y=minY;y<minY+20;y++)for(let x=minX;x<minX+20;x++){
                    const p={x,y};if(read(p)===0&&!routeDanger.has(cell(p))&&!occupied.has(cell(p))&&!reserved.has(cell(p)))set(matrix,x,y,0);
                }
                set(matrix,c.x,c.y,0);
                // Let the bounded search choose a reachable progress cell, rather
                // than requiring one geometric waypoint that may be a wall.
                const goal=pos(target);
                work.queries++;const report=context.search(c,{pos:goal,range:goalRange},{maxOps:1000,costMatrix:matrix});
                if(!report||!Number.isSafeInteger(report.ops)||report.ops<0||report.ops>1000||typeof report.incomplete!=='boolean'||
                    !Array.isArray(report.path)||report.path.length>20||!Array.from(report.path).every(point))return stop('route-report-unavailable');
                work.ops+=report.ops;
                // A failed route owns no capture attempt. Let the other scout
                // try from its own position within its existing one-query cap.
                if(report.incomplete||!report.path.length){blocked.push({actorId:c.id,targetId:target.id,until:tick+3});
                    claimed.delete(target.id);routes.push([all.indexOf(c),1]);continue;}
                const sequence=[c,...report.path];
                if(range(report.path.at(-1),goal)>goalRange||new Set(sequence.map(cell)).size!==sequence.length||
                    report.path.some((p,i)=>range(sequence[i],p)!==1||p.x<minX||p.x>=minX+20||p.y<minY||p.y>=minY+20||matrix.get(p.x,p.y)===255))return stop('route-report-unavailable');
                path=report.path.map(pos);routes.push([all.indexOf(c),0]);
            }else routes.push([all.indexOf(c),2]);
            if(path.length&&clear(path[0])){moves.set(c.id,pos(path[0]));reserved.add(cell(path[0]));armyClaimed.add(target.id);}
            assignments.push({actorId:c.id,targetId:target.id,from:pos(c),next:moves.get(c.id)?pos(moves.get(c.id)):null,path,madeAt,stalls});
        }
        // One shared, fresh multi-source field lets the safe army leave spawn and
        // navigate around walls. Current occupancy and all prior steps stay blocked.
        const armyTargets=[],travellers=friends.filter(c=>live(c)&&!scouts.includes(c.id)&&!evading.has(c.id)&&
            !owned.has(c.id)&&!c.fatigue&&has(c,'move')&&!flags.some(f=>f.my!==true&&cell(f)===cell(c)));
        if(travellers.length&&flags.some(f=>f.my!==true)){
            wideDanger();
            const open=p=>point(p)&&!armyDanger.has(cell(p))&&!occupied.has(cell(p))&&!reserved.has(cell(p))&&read(p)===0;
            // Keep scout targets distinct, but exclude one from the army only
            // when a validated scout route actually supplies a legal next step.
            const candidates=flags.filter(f=>f.my!==true&&open(f)),unclaimed=candidates.filter(f=>!armyClaimed.has(f.id));
            const goals=(unclaimed.length?unclaimed:candidates).sort((a,b)=>b.scorePerTick-a.scorePerTick||a.id.localeCompare(b.id));
            if(goals.length){
                const distance=new Int16Array(10000).fill(-1),labels=new Int8Array(10000).fill(-1),queue=new Uint16Array(10000);
                let end=0;
                for(const [i,f]of goals.entries()){const k=f.y*100+f.x;distance[k]=0;labels[k]=i;queue[end++]=k;}
                for(let head=0;head<end;head++){
                    work.fieldCells++;const k=queue[head],x=k%100,y=Math.floor(k/100);
                    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
                        // Reject bounds/visited cells before constructing the
                        // point needed by occupancy and terrain admission.
                        // Check both axes before flattening to avoid row wrap.
                        work.fieldEdges++;const nx=x+dx,ny=y+dy;
                        if(nx<0||nx>=100||ny<0||ny>=100)continue;const n=ny*100+nx;
                        if(distance[n]!==-1)continue;
                        // The flood's occupancy/reservations/terrain are fixed.
                        // Remember rejected cells in this tick-local array too;
                        // selection below still checks fresh step reservations.
                        if(!open({x:nx,y:ny})){distance[n]=-2;continue;}
                        distance[n]=distance[k]+1;labels[n]=labels[k];queue[end++]=n;
                    }
                }
                // Preserve quiet ranged links after partition refusal or a
                // proved admitted retirement. Owners/evasion remain outside this
                // ordinary-field authority; no new acquisition or field is paid.
                const rangedSupport=context.openingCohort===true&&openingCohortState?.phase==='finished'&&
                    (openingCohortState.reason==='cohort-partition-unavailable'||cohortRetirement!==null);
                meleeTravel=prepareMeleeTravel(friends,evading,owned,moves,all,travellers,rangedSupport);
                const passageMembers=new Set();
                if(context.groupTravelDetour===true&&meleeTravel){
                    const group=meleeTravel.groups.filter(g=>g.length>=3&&g.length<=5&&g.some(c=>travellers.includes(c))&&
                        !g.some(c=>flags.some(f=>f.my!==true&&cell(f)===cell(c))))
                        .sort((a,b)=>b.length-a.length||a[0].y-b[0].y||a[0].x-b[0].x)[0];
                    if(group){
                        let best=null,goalNeighbours=0;const healer=group[0];
                        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
                            goalNeighbours++;const p={x:healer.x+dx,y:healer.y+dy};if(!point(p))continue;
                            const k=cell(p);if(distance[k]<0)continue;const score=[distance[k],labels[k],p.y,p.x];
                            if(!best||compare(score,best.score)<0)best={score,label:labels[k]};
                        }
                        if(best){
                            const goal=goals[best.label],passage=planMeleePassage(o,group,goal,{read,danger:armyDanger,reserved});
                            passage.work.goalNeighbours=goalNeighbours;
                            if(Object.entries(meleePassageLimits).some(([k,cap])=>passage.work[k]>cap))return stop('work-limit');
                            meleeTravel.diagnostic.passage={status:passage.status,reason:passage.reason,work:passage.work,
                                members:group.map(c=>all.indexOf(c)),goal:flags.indexOf(goal)};
                            if(passage.status==='planned')for(const[id,q]of passage.moves){
                                passageMembers.add(id);moves.set(id,q);
                                if(q){reserved.add(cell(q));armyTargets.push([all.findIndex(c=>c.id===id),flags.indexOf(goal)]);}
                            }
                        }
                    }
                }
                for(const c of meleeTravel?.order??travellers){
                    if(passageMembers.has(c.id))continue;
                    let best=null,hold=null;
                    const compareHold=rangedSupport&&cohortRetirement!==null&&meleeTravel?.mixedHealer(c);
                    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
                        work.neighbours++;const p={x:c.x+dx,y:c.y+dy};if(!point(p))continue;const k=p.y*100+p.x;
                        // The occupied current cell has distance -2. Recover
                        // its field potential from this same eight-cell scan;
                        // keep the distance and goal label from one neighbour.
                        if(compareHold&&distance[k]>=0){
                            const score=[distance[k]+1,labels[k]];
                            if(!hold||compare(score,hold)<0)hold=score;
                        }
                        if(distance[k]<0||!open(p)||!preservesAssaultSupport(c,p)||meleeTravel&&!meleeTravel.allows(c,p))continue;
                        // Supported travellers break equal field/goal ties toward
                        // that goal, avoiding coordinate-driven lateral drift.
                        // Field distance still wins around walls; no sticky target.
                        const goal=goals[labels[k]],alignment=meleeTravel?.guided.has(c.id)?Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y):0;
                        const score=[distance[k],labels[k],alignment,p.y,p.x];
                        if(!best||compare(score,best.score)<0)best={p,score,label:labels[k]};
                    }
                    if(best&&hold){
                        const goal=goals[hold[1]],alignment=meleeTravel.guided.has(c.id)?Math.abs(c.x-goal.x)+Math.abs(c.y-goal.y):0;
                        // Existing current links certify this healer hold;
                        // later follower steps still prove both endpoint pairs.
                        // Field/goal/alignment must improve; coordinate-only
                        // arbitration cannot force a supported band to churn.
                        if(compare(best.score.slice(0,3),[...hold,alignment])>=0)best=null;
                    }
                    if(best){moves.set(c.id,best.p);reserved.add(cell(best.p));armyTargets.push([all.indexOf(c),flags.indexOf(goals[best.label])]);}
                }
            }
        }
        // With no useful territory step, rebuild one separated melee cohort.
        // All existing owners retain priority; this never cancels a proposal or
        // releases raid ownership to ordinary pursuit/escort.
        if(context.localGroup===true&&tick>1&&contest.diagnostic?.reason==='no-supported-advantage'&&
            ![...moves.values()].some(Boolean)&&!meleeTravel){
            const ready=c=>live(c)&&c.hits===c.hitsMax&&!c.fatigue&&has(c,'move')&&!evading.has(c.id)&&!owned.has(c.id)&&
                !flags.some(f=>f.my!==true&&cell(f)===cell(c));
            const pure=(c,type)=>has(c,type)&&!c.body.some(p=>['heal','attack','ranged_attack'].includes(p.type)&&p.type!==type);
            const healers=friends.filter(c=>ready(c)&&pure(c,'heal'));
            const weapons=friends.filter(c=>live(c)&&(has(c,'attack')||has(c,'ranged_attack')));
            const assaultMelee=context.concentratedAssault===true&&!assaultState&&
                flags.filter(f=>f.my===true).reduce((n,f)=>n+f.scorePerTick,0)<
                flags.filter(f=>f.my===false).reduce((n,f)=>n+f.scorePerTick,0)
                ?weapons.filter(c=>pure(c,'attack')):[];
            const prepareAssault=assaultMelee.length===4&&assaultMelee.every(ready);
            let selected=null,selectionChecks=0;
            for(const h of healers){
                const candidates=[];
                for(const c of weapons){
                    selectionChecks++;
                    if(!ready(c)||!pure(c,'attack')||!prepareAssault&&range(c,h)>24)continue;
                    // Never take a weapon away from any other functioning healer,
                    // including one unavailable for this regroup (fatigue/injury).
                    let elsewhere=false;
                    for(const other of friends){selectionChecks++;
                        if(other!==h&&live(other)&&has(other,'heal')&&range(c,other)<=3)elsewhere=true;}
                    if(!elsewhere)candidates.push(c);
                }
                candidates.sort((a,b)=>range(a,h)-range(b,h)||a.y-b.y||a.x-b.x);
                // Prepare the full force required by the optional assault. A
                // remote fourth weapon may use the same bounded quiet field;
                // this is assembly only, not combat admission or a new clock.
                const force=[h,...candidates];
                // A single remote weapon uses the sparse route's cell budget;
                // a rectangular span must not cut that detour off mid-journey.
                // Multi-outsider fields still use the original padded area cap.
                const span=axis=>Math.min(99,Math.max(...force.map(c=>c[axis]))+4)-
                    Math.max(0,Math.min(...force.map(c=>c[axis]))-4)+1;
                const assembleFour=prepareAssault&&candidates.length===4&&
                    (candidates.filter(c=>range(c,h)>3).length===1||span('x')*span('y')<=groupDetourLimits.cells)&&
                    !friends.some(c=>{selectionChecks++;return live(c)&&c.hits<c.hitsMax&&range(c,h)<=3&&!candidates.includes(c)&&c!==h;})&&
                    flags.some(f=>f.my===false&&f.scorePerTick===4&&
                        Math.max(0,...candidates.map(c=>range(c,h)-3))+range(h,f)+2<2000-tick);
                const group=[h,...(assembleFour?candidates:candidates.filter(c=>range(c,h)<=24).slice(0,3))];
                const stageFlag=assembleFour&&group.slice(1).every(c=>range(c,h)<=3)&&
                    assaultPreparation?.ids[0]===h.id&&assaultPreparation.ids.every(id=>group.some(c=>c.id===id))
                    ?flags.find(f=>f.id===assaultPreparation.flagId&&range(h,f)>24):null;
                if(group.length!==(assembleFour?5:4)||group.slice(1).every(c=>range(c,h)<=3)&&!stageFlag)continue;
                // Existing local support must remain closed and stationary.
                if(weapons.some(c=>{selectionChecks++;return range(c,h)<=3&&!group.includes(c);}))continue;
                const score=[assembleFour?0:1,Math.max(...group.slice(1).map(c=>range(c,h))),h.y,h.x];
                if(!selected||compare(score,selected.score)<0)selected={group,score,stageFlag};
            }
            // Only an idle unspent assault may consolidate existing healthy
            // melee support partitions. A small pin keeps receiver/goal roles
            // stable while shared support changes; it owns no assault clock.
            let pairing=null;
            if(prepareAssault&&(previous?.rendezvous||!selected)){
                const safeActor=c=>{selectionChecks++;return ready(c)&&margin(c)>=8&&
                    !flags.some(f=>cell(f)===cell(c));};
                const needs=c=>c.hits<c.hitsMax||has(c,'attack')||has(c,'ranged_attack');
                const dependencies=h=>friends.filter(c=>{selectionChecks++;return live(c)&&c!==h&&needs(c)&&range(c,h)<=3;});
                const available=healers.filter(safeActor),pin=previous?.rendezvous;
                if(assaultMelee.every(safeActor))for(const receiver of available)for(const donor of available){
                    selectionChecks++;
                    if(donor===receiver||range(donor,receiver)>24||pin&&(pin.donorId!==donor.id||pin.receiverId!==receiver.id))continue;
                    const receiving=dependencies(receiver),donating=dependencies(donor);
                    if(!receiving.length||!donating.length||receiving.some(c=>!assaultMelee.includes(c))||
                        donating.some(c=>!assaultMelee.includes(c)))continue;
                    // Never borrow a third healer's support or leave a hidden
                    // ranged/injured dependant behind either selected healer.
                    if(assaultMelee.some(c=>friends.some(h=>{selectionChecks++;return h!==donor&&h!==receiver&&live(h)&&has(h,'heal')&&range(c,h)<=3;})))continue;
                    const carried=donating.filter(c=>range(c,receiver)>3).sort((a,b)=>a.y-b.y||a.x-b.x);
                    for(const goal of flags){selectionChecks++;
                        if(goal.my!==false||goal.scorePerTick!==4||pin&&pin.flagId!==goal.id||
                            Math.max(0,...assaultMelee.map(c=>range(c,receiver)-3))+range(receiver,goal)+2>=2000-tick)continue;
                        const score=[range(receiver,goal),range(donor,receiver),receiver.y,receiver.x,donor.y,donor.x,goal.y,goal.x];
                        if(!pairing||compare(score,pairing.score)<0)pairing={donor,receiver,goal,carried,score};
                    }
                }
            }
            // Finish an observed pinned peel before its own assembly holds the
            // donor inside the receiver's support band. A failed/held arrival
            // removes this precedence; no preparation clock or new pin is added.
            let advancingRelief=false;
            if(prepareAssault&&reliefPin&&selected?.group.length===5&&!selected.stageFlag&&!pairing&&!reliefRetired&&
                selected.group[0].id===reliefPin.donorId&&
                selected.group.some(c=>{selectionChecks++;return c.id===reliefPin.carriedIds[0];})){
                const donor=selected.group[0];
                const receiver=friends.find(c=>{selectionChecks++;return c.id===reliefPin.receiverId;});
                const priorDonor=previous.frame.find(c=>{selectionChecks++;return c.id===reliefPin.donorId;});
                const priorReceiver=previous.frame.find(c=>{selectionChecks++;return c.id===reliefPin.receiverId;});
                const gap=receiver?range(donor,receiver):Infinity;
                advancingRelief=receiver&&priorDonor&&priorReceiver&&cell(receiver)===cell(priorReceiver)&&
                    gap<=3&&gap>range(priorDonor,priorReceiver);
            }
            if(advancingRelief){
                const guard=friends.find(c=>{selectionChecks++;return c.id===reliefPin.guardIds[0];});
                const escort=friends.find(c=>{selectionChecks++;return c.id===reliefPin.escortIds[0];});
                advancingRelief=guard&&escort&&ready(guard)&&pure(guard,'ranged_attack')&&
                    ready(escort)&&pure(escort,'ranged_attack')&&
                    flags.some(f=>f.my===true&&cell(f)===cell(guard));
            }
            // Existing movement retains priority. Only a still-valid relief
            // choice may supersede that same donor's five-member assembly.
            let reliefChoice=null;
            if(prepareAssault&&(!selected||advancingRelief)&&!pairing&&!reliefRetired){
                const pin=reliefPin;
                const needs=c=>c.hits<c.hitsMax||has(c,'attack')||has(c,'ranged_attack');
                const dependencies=h=>friends.filter(c=>{selectionChecks++;return live(c)&&c!==h&&needs(c)&&range(c,h)<=3;});
                const movable=c=>{selectionChecks++;return ready(c)&&margin(c)>=8&&!flags.some(f=>cell(f)===cell(c));};
                const available=healers.filter(movable);
                for(const donor of available)for(const receiver of available){
                    selectionChecks++;
                    if(donor===receiver||range(donor,receiver)>24||pin&&(pin.donorId!==donor.id||pin.receiverId!==receiver.id))continue;
                    const donating=dependencies(donor),receiving=dependencies(receiver);
                    const carried=pin?pin.carriedIds.map(i=>friends.find(c=>c.id===i)):donating.filter(c=>pure(c,'attack'));
                    const guards=pin?pin.guardIds.map(i=>friends.find(c=>c.id===i)):donating.filter(c=>pure(c,'ranged_attack'));
                    const escort=pin?pin.escortIds.map(i=>friends.find(c=>c.id===i)):receiving.filter(c=>pure(c,'ranged_attack'));
                    if(carried.length!==1||guards.length!==1||escort.length!==1||[...carried,...guards,...escort].some(c=>!c)||
                        new Set([donor,receiver,...carried,...guards,...escort]).size!==5)continue;
                    const bound=[...carried,...guards,...escort];
                    if(donating.some(c=>!bound.includes(c))||receiving.some(c=>!bound.includes(c))||
                        !carried.every(c=>assaultMelee.includes(c)&&movable(c)&&range(c,donor)<=3)||
                        !escort.every(c=>pure(c,'ranged_attack')&&movable(c)&&range(c,receiver)<=3)||
                        !guards.every(c=>{selectionChecks++;return ready(c)&&pure(c,'ranged_attack')&&margin(c)>=8&&
                            flags.some(f=>f.my===true&&cell(f)===cell(c))&&(range(c,donor)<=3||range(c,receiver)<=3);})||
                        !assaultMelee.every(movable))continue;
                    // A third healer's existing support is never borrowed.
                    if(bound.some(c=>friends.some(h=>{selectionChecks++;return h!==donor&&h!==receiver&&live(h)&&has(h,'heal')&&range(c,h)<=3;})))continue;
                    const waiting=assaultMelee.filter(c=>!carried.includes(c));
                    if(waiting.some(c=>friends.some(h=>{selectionChecks++;return live(h)&&has(h,'heal')&&range(c,h)<=3;})))continue;
                    const anchor=[...waiting].sort((a,b)=>range(a,donor)-range(b,donor)||a.y-b.y||a.x-b.x)[0];
                    for(const goal of flags){selectionChecks++;
                        if(goal.my!==false||goal.scorePerTick!==4||pin&&goal.id!==pin.flagId||
                            Math.max(0,...assaultMelee.map(c=>range(c,donor)-3))+range(donor,goal)+2>=2000-tick)continue;
                        const score=[range(donor,goal),range(receiver,guards[0]),donor.y,donor.x,receiver.y,receiver.x,goal.y,goal.x];
                        if(!reliefChoice||compare(score,reliefChoice.score)<0)reliefChoice={donor,receiver,carried,escort,guards,anchor,goal,score};
                    }
                }
            }
            if(pairing){
                const {donor,receiver,goal,carried}=pairing;
                const unsupported=assaultMelee.filter(c=>!friends.some(h=>{
                    selectionChecks++;return live(h)&&has(h,'heal')&&range(c,h)<=3;
                }));
                const proposal=planQuietRendezvous(o,[donor,...carried],receiver,{read,
                    remote:unsupported.length===1?unsupported[0]:null,
                    reserved:new Set([...reserved].map(k=>`${k%100},${Math.floor(k/100)}`))});
                if(selectionChecks>3136||Object.entries(groupDetourLimits).some(([k,cap])=>proposal.work[k]>cap))return stop('work-limit');
                rendezvousState={donorId:donor.id,receiverId:receiver.id,flagId:goal.id};
                rendezvous={phase:carried.length?'approach':'handoff',status:proposal.status,reason:proposal.reason,
                    donor:all.indexOf(donor),receiver:all.indexOf(receiver),goal:flags.indexOf(goal),
                    members:carried.map(c=>all.indexOf(c)),work:{...proposal.work,selectionChecks}};
                if(proposal.status==='planned')for(const[id,q]of proposal.moves){moves.set(id,q);if(q)reserved.add(cell(q));}
            }else if(reliefChoice){
                const {donor,receiver,carried,escort,guards,goal}=reliefChoice;
                const proposal=planQuietRelief(o,reliefChoice,{read,
                    reserved:new Set([...reserved].map(k=>`${k%100},${Math.floor(k/100)}`))});
                if(selectionChecks>3136||Object.entries(groupDetourLimits).some(([k,cap])=>proposal.work[k]>cap))return stop('work-limit');
                reliefState={donorId:donor.id,receiverId:receiver.id,flagId:goal.id,
                    carriedIds:carried.map(c=>c.id),escortIds:escort.map(c=>c.id),guardIds:guards.map(c=>c.id)};
                relief={phase:guards.every(c=>range(c,receiver)<=3)?'peel':'approach',status:proposal.status,reason:proposal.reason,
                    donor:all.indexOf(donor),receiver:all.indexOf(receiver),goal:flags.indexOf(goal),
                    carried:carried.map(c=>all.indexOf(c)),escort:escort.map(c=>all.indexOf(c)),guards:guards.map(c=>all.indexOf(c)),
                    work:{...proposal.work,selectionChecks}};
                if(proposal.status==='planned')for(const[i,q]of proposal.moves){moves.set(i,q);if(q)reserved.add(cell(q));}
            }else if(selected){
                const assemblyContext={read,remoteRoute:selected.group.length===5,
                    reserved:new Set([...reserved].map(k=>`${k%100},${Math.floor(k/100)}`))};
                const proposal=selected.stageFlag?planQuietAssaultStage(o,selected.group,selected.stageFlag,assemblyContext):
                    planQuietAssembly(o,selected.group,assemblyContext);
                if(selectionChecks>3136||Object.entries(groupDetourLimits).some(([k,cap])=>proposal.work[k]>cap))return stop('work-limit');
                regroup={status:proposal.status,reason:proposal.reason,members:selected.group.map(c=>all.indexOf(c)),
                    work:{...proposal.work,selectionChecks}};
                if(proposal.status==='planned')for(const[id,q]of proposal.moves){moves.set(id,q);if(q)reserved.add(cell(q));}
            }
            // Last idle option only: no prior field, owner, route or emergency
            // proposal may be replaced or receive a second group-work budget.
            if(context.quietHealerRecovery===true&&!regroup&&!rendezvous&&!relief&&!assault&&!assaultPreparation&&
                contest.state===null&&owned.size===0&&evading.size===0&&!pairEscape?.ids?.length&&
                !targets.length&&!routes.length&&!armyTargets.length&&!prepositioning.size&&work.fieldCells===0&&
                ![...moves.values()].some(Boolean)){
                const nominalHealer=c=>c.body.some(p=>p.type==='heal')&&
                    !c.body.some(p=>p.type==='attack'||p.type==='ranged_attack');
                const needs=c=>c.hits<c.hitsMax||has(c,'attack')||has(c,'ranged_attack');
                const offFlag=c=>!flags.some(f=>cell(f)===cell(c));
                const patients=friends.filter(c=>{selectionChecks++;return live(c)&&c.hits<c.hitsMax&&
                    nominalHealer(c)&&!has(c,'heal')&&has(c,'move')&&!c.fatigue&&!owned.has(c.id)&&
                    !moves.get(c.id)&&offFlag(c)&&margin(c)>=8;});
                let recovery=null;
                for(const h of healers)for(const patient of patients){
                    selectionChecks++;
                    if(!offFlag(h)||margin(h)<8||range(h,patient)<=3||
                        friends.some(c=>{selectionChecks++;return c!==h&&c!==patient&&live(c)&&needs(c)&&range(c,h)<=3;})||
                        friends.some(c=>{selectionChecks++;return c!==h&&live(c)&&has(c,'heal')&&range(c,patient)<=3;}))continue;
                    const score=[range(h,patient),patient.hits-patient.hitsMax,h.y,h.x,patient.y,patient.x];
                    if(!recovery||compare(score,recovery.score)<0)recovery={h,patient,score};
                }
                if(selectionChecks>3136)return stop('work-limit');
                if(recovery){
                    const {h,patient}=recovery,proposal=planQuietHealerRecovery(o,h,patient,{read,
                        reserved:new Set([...reserved].map(k=>`${k%100},${Math.floor(k/100)}`))});
                    if(Object.entries(groupDetourLimits).some(([k,cap])=>proposal.work[k]>cap))return stop('work-limit');
                    const next=proposal.moves.get(h.id);
                    if(next&&friends.some(c=>c!==h&&c!==patient&&live(c)&&needs(c)&&
                        [c,moves.get(c.id)??c].some(at=>range(at,next)<=3))){
                        proposal.status='unchanged';proposal.reason='healer-recovery-step-dependency';proposal.moves.clear();
                    }
                    healerRecovery={status:proposal.status,reason:proposal.reason,healer:all.indexOf(h),target:all.indexOf(patient),
                        work:{...proposal.work,selectionChecks}};
                    if(proposal.status==='planned')for(const[id,q]of proposal.moves){moves.set(id,q);if(q)reserved.add(cell(q));}
                }
            }
        }
        preserveBufferedHealerEscape(friends,escapeChoices,moves,reserved,owned,pairEscape?.ids??[]);
        if(meleeTravel&&Object.entries(meleeTravelLimits).some(([k,cap])=>meleeTravel.diagnostic.work[k]>cap))return stop('work-limit');
        for(const [k,limit]of Object.entries(flagRaidLimits))if(Object.hasOwn(work,k)&&work[k]>limit)return stop('work-limit');
        const state={phase:'active',reason:evading.size?'evading':targets.length||armyTargets.length?'capturing':(regroup?.status==='planned'||rendezvous?.status==='planned'||relief?.status==='planned'||healerRecovery?.status==='planned')&&[...moves.values()].some(Boolean)?'regrouping':'waiting-safe',lastTick:tick,flagKey,signature,
            roster,scouts,assignments,blocked,...(openingCohortState?{openingCohort:openingCohortState}:{}),...(cohortRetirement?{cohortRetirement}:{}),...(assaultState?{assault:assaultState}:{}),...(rendezvousState?{rendezvous:rendezvousState}:{}),...(reliefState?{relief:reliefState}:{}),contest:contest.state,frame:friends.filter(live).map(c=>({...pos(c),id:c.id})),
            proposed:[...moves].map(([id,next])=>({id,next:next?pos(next):null}))};
        return result(state,moves,targets,evading,routes,armyTargets);
    }catch{return stop('planning-unavailable');}
}

// Reconsider one buffered healer only after every ally's proposal is final.
// Reuse admitted steps and their scores; no terrain or threat scan is repeated.
function preserveBufferedHealerEscape(friends,choices,moves,reserved,owned,paired){
    if(!choices.size)return;
    const healers=friends.filter(c=>live(c)&&has(c,'heal'));
    const dependants=friends.filter(c=>live(c)&&(c.hits<c.hitsMax||has(c,'attack')||has(c,'ranged_attack')));
    for(const [id,escape]of choices){
        const h=healers.find(c=>c.id===id),old=moves.get(id);
        if(!h||!old||escape.current<3||h.hits*5<h.hitsMax*4||owned.has(id)||paired.includes(id)||
            h.body.some(p=>p.type==='attack'||p.type==='ranged_attack'))continue;
        const original=escape.options.find(c=>c.p&&cell(c.p)===cell(old));
        if(!original)continue;
        const needed=dependants.filter(c=>c!==h&&range(c,h)<=3).map(c=>({c,next:moves.get(c.id)??c,
            band:c.hits<c.hitsMax&&range(c,h)<=1?1:3})).filter(({c,next,band})=>
            !healers.some(other=>other!==h&&[c,next].every(p=>range(p,other)<=band&&
                range(p,moves.get(other.id)??other)<=band)));
        const supported=p=>needed.every(({c,next,band})=>[c,next].every(q=>range(q,h)<=band&&range(q,p)<=band));
        if(!needed.length||supported(old))continue;
        let best=null;
        for(const choice of escape.options){
            if(!choice.p||choice.safety<original.safety||
                reserved.has(cell(choice.p))&&cell(choice.p)!==cell(old)||!supported(choice.p))continue;
            if(!best||compare(choice.score,best.score)>0)best=choice;
        }
        if(!best)continue; // Never replace emergency freedom with an imposed hold.
        reserved.delete(cell(old));moves.set(id,best.p);reserved.add(cell(best.p));
        break; // Later healer changes must not invalidate this support proof.
    }
}

// Preserve existing nearby healing access during ordinary quiet flag travel.
// Anchors are tick-local, outside pressure/contest ownership. No rejoin route or
// future vacancy is assumed. Healers choose first, constrained by melee holds
// and opted-in ranged holds after a birth-partition refusal;
// melee steps then cover both the healer's current cell and its prepared step.
function prepareMeleeTravel(friends,evading,owned,moves,all,travellers,rangedSupport=false){
    const quiet=c=>live(c)&&!evading.has(c.id)&&!owned.has(c.id);
    const healers=friends.filter(c=>quiet(c)&&has(c,'heal')&&c.hits*5>=c.hitsMax*4&&
        !c.body.some(p=>p.type==='attack'||p.type==='ranged_attack'));
    const melee=friends.filter(c=>quiet(c)&&has(c,'attack')&&!c.body.some(p=>p.type==='heal'||p.type==='ranged_attack'));
    const ranged=rangedSupport?friends.filter(c=>quiet(c)&&has(c,'ranged_attack')&&
        !c.body.some(p=>p.type==='heal'||p.type==='attack')):[];
    const anchors=new Map(),followers=new Map(),rangedAnchors=new Map(),rangedFollowers=new Map(),work={links:0,supportChecks:0};
    for(const c of rangedSupport?[...melee,...ranged]:melee){
        let best=null;
        for(const h of healers){work.links++;const gap=range(c,h);
            if(gap<=3&&(!best||compare([gap,h.y,h.x],[best.gap,best.h.y,best.h.x])<0))best={h,gap};
        }
        if(best){
            const aa=melee.includes(c)?anchors:rangedAnchors,ff=melee.includes(c)?followers:rangedFollowers;
            aa.set(c.id,best.h);const list=ff.get(best.h.id)??[];list.push(c);ff.set(best.h.id,list);
        }
    }
    const supported=(a,b)=>{work.supportChecks++;return range(a,b)<=3;};
    return {diagnostic:{pairs:[...anchors].map(([id,h])=>[all.indexOf(h),all.findIndex(c=>c.id===id)]),
        ...(rangedSupport?{rangedPairs:[...rangedAnchors].map(([id,h])=>[all.indexOf(h),all.findIndex(c=>c.id===id)])}:{}),work},
        guided:new Set([...anchors.keys(),...followers.keys()]),
        mixedHealer:c=>followers.has(c.id)&&rangedFollowers.has(c.id),
        // Passage proves only its melee members. A ranged-linked healer uses
        // the ordinary field below, whose allows() sees every current follower.
        groups:[...followers].filter(([id])=>!rangedFollowers.has(id)).map(([id,list])=>[friends.find(c=>c.id===id),...list]),
        order:rangedSupport?[...travellers.filter(c=>followers.has(c.id)),
            ...travellers.filter(c=>!followers.has(c.id)&&rangedFollowers.has(c.id)),
            ...travellers.filter(c=>!followers.has(c.id)&&!rangedFollowers.has(c.id))]:
            [...travellers.filter(c=>followers.has(c.id)),...travellers.filter(c=>!followers.has(c.id))],
        allows(c,p){
            if(followers.has(c.id)&&!followers.get(c.id).every(f=>supported(p,f)))return false;
            const h=anchors.get(c.id);
            if(h&&(!supported(p,h)||!supported(p,moves.get(h.id)??h)))return false;
            if(rangedFollowers.has(c.id)&&!rangedFollowers.get(c.id).every(f=>supported(p,f)))return false;
            const rh=rangedAnchors.get(c.id);
            return !rh||supported(p,rh)&&supported(p,moves.get(rh.id)??rh);
        }};
}
