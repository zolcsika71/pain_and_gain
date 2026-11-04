// Generated-only group evaluation and precontact reform. No runtime caller,
// engine action, path search, HP resolver or changes to production timers.
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {localRetreatStep} from '../../src/tactics/movement.js';
import {closingHealModifier} from '../../src/tactics/healer-closing.js';
import {preparedMovementOutcomes} from '../../src/tactics/combat-approach-support.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<100&&p.y<100;
const pos=p=>({x:p.x,y:p.y}),cell=p=>`${p.x},${p.y}`;
const count=(c,type)=>c.body.filter(p=>p.type===type&&p.hits>0).length;
const live=c=>c.exists===true&&c.hits>0;
const role=c=>{const a=['attack','ranged_attack','heal'].filter(t=>c.body.some(p=>p.type===t));return a.length===1?a[0]:a.length?'mixed':'scout';};
const armed=c=>count(c,'attack')||count(c,'ranged_attack');
const valid=c=>c&&point(c)&&typeof c.id==='string'&&c.id.length>0&&c.id.length<=128&&typeof c.my==='boolean'&&c.exists===true&&typeof c.getRangeTo==='function'&&
    Number.isSafeInteger(c.hits)&&Number.isSafeInteger(c.hitsMax)&&c.hits>=0&&c.hitsMax>0&&c.hits<=c.hitsMax&&
    Number.isSafeInteger(c.fatigue)&&c.fatigue>=0&&Array.isArray(c.body)&&c.body.length>0&&c.body.length<=50&&
    Array.from(c.body).every(p=>p&&['move','attack','ranged_attack','heal','tough'].includes(p.type)&&Number.isFinite(p.hits)&&p.hits>=0&&p.hits<=100);
function domain(w){
    const {friends,enemies,groups,flags}=w??{};
    if(!Array.isArray(friends)||friends.length!==14||!Array.isArray(enemies)||enemies.length>14||
        !Array.from([...friends,...enemies]).every(valid)||friends.some(c=>!c.my)||enemies.some(c=>c.my)||
        [...friends,...enemies].some(c=>role(c)==='mixed')||closingHealModifier(flags)===null)return false;
    const all=[...friends,...enemies],living=all.filter(live);
    if(new Set(all.map(c=>c.id)).size!==all.length||new Set(living.map(cell)).size!==living.length||
        !Array.isArray(groups)||groups.length!==2||Array.from(groups).some(g=>!Array.isArray(g?.memberIds)||g.memberIds.length!==6))return false;
    const ids=groups.flatMap(g=>g.memberIds),army=friends.filter(c=>ids.includes(c.id));
    return new Set(ids).size===12&&army.length===12&&army.every(c=>role(c)!=='scout')&&friends.filter(c=>!ids.includes(c.id)).every(c=>role(c)==='scout')&&
        ['attack','ranged_attack','heal'].every((type,i)=>army.filter(c=>role(c)===type).length===[4,5,3][i]);
}
const multiplier=(flags,my,type,amount)=>1-amount*flags.filter(f=>f.my===my&&f.effectType===type).length;
const weaponPower=(c,flags)=>count(c,'attack')*30*multiplier(flags,c.my,'eff_attack_modifier',.2)+
    count(c,'ranged_attack')*10*multiplier(flags,c.my,'eff_ranged_attack_modifier',.2);
const vulnerability=(flags,my)=>1+.1*flags.filter(f=>f.my===my&&f.effectType==='eff_damage_taken_modifier').length;
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};

// Deliberately loose ceilings: <=14 actors/side; one side's enemy positions
// stay fixed; pure healer/weapon pairs are disjoint (<=49/side).
export const groupReadinessLimits=Object.freeze({outcomePoints:110,fireDistances:7056,healDistances:8036,supportDistances:3969});
export function groupReadiness(w,prepared=null){
    const work={outcomePoints:0,fireDistances:0,healDistances:0,supportDistances:0};
    const reject=reason=>({status:'unavailable',reason,work});
    if(!domain(w)||prepared!==null&&(!(prepared instanceof Map)||prepared.size>14))return reject('input-unavailable');
    const {friends,enemies,flags,groups}=w,ids=groups.flatMap(g=>g.memberIds),army=friends.filter(c=>ids.includes(c.id));
    const actual=new Map(),current=new Map();
    for(const c of friends){
        current.set(c.id,[pos(c)]);
        const r=prepared?.get(c.id),p=prepared===null||role(c)==='scout'?[pos(c)]:r?.plan&&preparedMovementOutcomes(c,r);
        if(!p)return reject('orders-unavailable');actual.set(c.id,p);work.outcomePoints+=p.length;
    }
    const fixed=new Map(enemies.map(c=>[c.id,[pos(c)]]));
    const foes=enemies.filter(c=>live(c)&&role(c)!=='scout');
    const fire=(sources,targets,sourcePoints,targetPoints)=>{
        let nominal=0,lower=0,upper=0,ready=0,possible=0;const rows=[];
        for(const c of sources.filter(c=>live(c)&&armed(c))){
            const power=weaponPower(c,flags)*vulnerability(flags,!c.my),radius=role(c)==='attack'?1:3;
            const reach=targets.filter(live).map(t=>{const booleans=[];
                for(const a of sourcePoints.get(c.id))for(const b of targetPoints.get(t.id)){work.fireDistances++;booleans.push(range(a,b)<=radius);}
                return {id:t.id,all:booleans.every(Boolean),some:booleans.some(Boolean)};});
            const certain=reach.filter(r=>r.all).map(r=>r.id),maybe=reach.filter(r=>r.some).map(r=>r.id);
            nominal+=power;if(certain.length){lower+=power;ready++;}if(maybe.length){upper+=power;possible++;}
            rows.push({id:c.id,power,certainTargets:certain,possibleTargets:maybe});
        }
        return {nominal,lower,upper,ready,possible,units:rows.length,rows};
    };
    const healing=(side,points)=>{
        let directLower=0,totalLower=0,totalUpper=0;const rows=[];
        for(const h of side.filter(c=>live(c)&&role(c)==='heal'&&count(c,'heal'))){
            let lower=0,upper=0,direct=false;const witnesses=[];
            for(const c of side.filter(c=>live(c)&&armed(c))){
                const distances=[];for(const a of points.get(h.id))for(const b of points.get(c.id)){work.healDistances++;distances.push(range(a,b));}
                const guaranteed=distances.every(d=>d<=1)?12:distances.every(d=>d<=3)?4:0;
                const possible=distances.some(d=>d<=1)?12:distances.some(d=>d<=3)?4:0;
                lower=Math.max(lower,guaranteed);upper=Math.max(upper,possible);if(guaranteed===12)direct=true;
                if(guaranteed)witnesses.push({weaponId:c.id,band:guaranteed===12?1:3});
            }
            const factor=count(h,'heal')*multiplier(flags,h.my,'eff_heal_modifier',.25);
            directLower+=direct?12*factor:0;totalLower+=lower*factor;totalUpper+=upper*factor;
            rows.push({id:h.id,lower:lower*factor,upper:upper*factor,witnesses});
        }
        return {directLower,totalLower,totalUpper,healers:rows.length,rows};
    };
    const metrics=points=>({ownFire:fire(army,foes,points,fixed),enemyFire:fire(foes,army,fixed,points),
        ownHealingOpportunity:healing(army,points),enemyHealingOpportunity:healing(foes,fixed)});
    let supported=true;
    for(const g of groups){
        const members=army.filter(c=>g.memberIds.includes(c.id));
        if(members.some(c=>!live(c)))supported=false;
        for(const c of members.filter(c=>armed(c)))if(!members.some(h=>live(h)&&role(h)==='heal'&&count(h,'heal')&&
            actual.get(c.id).every(a=>actual.get(h.id).every(b=>{work.supportDistances++;return range(a,b)<=3;}))))supported=false;
    }
    const now=metrics(current),bounds=metrics(actual);
    const contact=now.ownFire.upper>0||now.enemyFire.upper>0;
    const choice=!contact?'observe':!supported?'regroup-support':bounds.ownFire.lower<bounds.ownFire.nominal?'regroup-participation':
        bounds.ownFire.lower<bounds.enemyFire.upper?'regroup-nominal-disadvantage':'commit-candidate';
    return {status:'assessed',current:now,bounds,supportProved:supported,choice,runtimeAdmitted:false,work};
}

// Compare the EXISTING gapped travel layout with a staggered contact posture.
// Anchors/groups are supplied overlays, not production birth-squad reassignment.
export function compactContactSlots(w,layout='original'){
    if(!['original','lateral','screen'].includes(layout)||!domain(w))return null;
    const army=w.friends.filter(c=>w.groups.some(g=>g.memberIds.includes(c.id))),foes=w.enemies.filter(c=>live(c)&&armed(c));
    if(!foes.length)return null;
    const mean=list=>({x:list.reduce((n,c)=>n+c.x,0)/list.length,y:list.reduce((n,c)=>n+c.y,0)/list.length});
    const a=mean(army),b=mean(foes),dx=b.x-a.x,dy=b.y-a.y;
    if(Math.abs(dx)===Math.abs(dy))return null;
    const f=Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)},p={x:-f.y,y:f.x};
    const project=(c,v)=>c.x*v.x+c.y*v.y,slots=new Map();
    for(const g of w.groups){
        const anchor=army.find(c=>c.id===g.anchorId),members=army.filter(c=>g.memberIds.includes(c.id));
        if(!anchor||role(anchor)!=='heal')return null;
        const ordered=type=>members.filter(c=>role(c)===type).sort((a,b)=>project(a,p)-project(b,p)||project(a,f)-project(b,f));
        const melee=ordered('attack'),ranged=ordered('ranged_attack'),healers=ordered('heal');
        if(melee.length!==2||!([1,2].includes(healers.length))||ranged.length!==4-healers.length)return null;
        const add=(c,u,v)=>slots.set(c.id,{x:anchor.x+u*f.x+v*p.x,y:anchor.y+u*f.y+v*p.y});
        add(anchor,0,0);melee.forEach((c,i)=>add(c,layout==='screen'?-1:1,i===0?-1:1));
        ranged.forEach((c,i)=>layout!=='original'&&i===2?add(c,-2,0):add(c,layout==='screen'?1:-1,[-1,1,2][i]));
        healers.filter(c=>c!==anchor).forEach(c=>add(c,0,2));
    }
    return [...slots.values()].every(point)&&new Set([...slots.values()].map(cell)).size===12?slots:null;
}

export const groupReformLimits=Object.freeze({ticks:32,stalls:3,cells:96,proofs:194,range:4});
export function planGroupReform(w,previous=null){
    const work={cells:0,terrainReads:0,supportProofs:0},tick=w?.tick;
    const result=(phase,reason,moves=null,state=previous)=>({phase,reason,moves,work,state:{...state,phase,reason,lastTick:tick}});
    if(previous&&['formed','released'].includes(previous.phase))return result(previous.phase,previous.reason);
    if(!domain(w)||!Number.isSafeInteger(tick)||tick<1||typeof w.terrainAt!=='function'||
        !(w.slots instanceof Map)||w.slots.size!==12||!Array.isArray(w.ownedIds)||w.ownedIds.length>14||
        !(w.reservedCells instanceof Set)||w.reservedCells.size>28||[...w.reservedCells].some(k=>typeof k!=='string'||
            !/^(?:[0-9]|[1-9][0-9]),(?:[0-9]|[1-9][0-9])$/.test(k)))return result('released','input-unavailable');
    const {friends,enemies,groups,flags,slots}=w,ids=groups.flatMap(g=>g.memberIds),army=ids.map(id=>friends.find(c=>c.id===id));
    if(new Set(w.ownedIds).size!==w.ownedIds.length||w.ownedIds.some(id=>!friends.some(c=>c.id===id)))return result('released','owners-unavailable');
    if(previous&&(!Number.isSafeInteger(previous.startedAt)||previous.deadline!==previous.startedAt+groupReformLimits.ticks||
        !Number.isInteger(previous.cursor)||previous.cursor<0||previous.cursor>=12||!Number.isInteger(previous.stalls)||previous.stalls<0||previous.stalls>=3||
        !previous.frame||!previous.proposed||!previous.foeFrame))return result('released','state-unavailable');
    if(ids.some(id=>!point(slots.get(id)))||new Set([...slots.values()].map(cell)).size!==12||
        [...slots.values()].some(p=>w.reservedCells.has(cell(p))||flags.some(f=>f.my!==true&&cell(f)===cell(p))))return result('released','slots-unavailable');
    const key=JSON.stringify([groups.map(g=>g.memberIds),[...slots],flags.map(f=>[f.id,f.my,f.x,f.y,f.effectType,f.scorePerTick])]);
    const signature=JSON.stringify([...friends,...enemies].map(c=>[c.id,c.x,c.y,c.hits,c.fatigue,c.body.map(p=>[p.type,p.hits])]));
    if(previous&&(previous.key!==key||tick!==previous.lastTick&&tick!==previous.lastTick+1))return result('released','binding-or-observation-gap');
    if(previous&&tick===previous.lastTick)return signature===previous.signature?result(previous.phase,'duplicate'):result('released','conflicting-duplicate');
    if(friends.some(c=>!live(c)||c.hits<c.hitsMax))return result('released','injury-priority');
    if(army.some(c=>w.ownedIds.includes(c.id)))return result('released','priority-owner');
    if(army.some(c=>c.fatigue!==0||!count(c,'move')||!count(c,role(c))))return result('released','active-capacity-unavailable');
    if(enemies.some(e=>live(e)&&armed(e)&&army.some(c=>range(c,e)<=(count(e,'ranged_attack')?5:3))))return result('released','pressure-before-formation');
    if(!previous&&army.some(c=>range(c,slots.get(c.id))>groupReformLimits.range))return result('released','local-acquisition-range');
    const deadline=previous?.deadline??tick+groupReformLimits.ticks;
    if(tick>=deadline)return result('released','deadline');
    let stalls=previous?.stalls??0;
    if(previous){
        if(enemies.length!==Object.keys(previous.foeFrame).length||enemies.some(e=>!point(previous.foeFrame[e.id])||range(e,previous.foeFrame[e.id])>1))return result('released','unexpected-enemy-observation');
        if(friends.some(c=>!point(previous.frame[c.id])||cell(c)!==cell(previous.frame[c.id])&&
            (!previous.proposed[c.id]||cell(c)!==cell(previous.proposed[c.id]))))return result('released','unexpected-displacement');
        const moved=army.some(c=>cell(c)!==cell(previous.frame[c.id]));stalls=moved?0:stalls+1;
        if(stalls>=groupReformLimits.stalls)return result('released','no-progress');
    }
    const supported=moves=>groups.every(g=>{work.supportProofs++;return secondaryStepSupport(friends,g.memberIds,moves);});
    if(!supported(new Map()))return result('released','current-support-lost');
    if(army.every(c=>cell(c)===cell(slots.get(c.id))))return result('formed','posture-observed',null,{...previous,deadline});
    const start=previous?.cursor??0;let selected=null,cursor=start;
    try{
        for(let n=0;n<12&&!selected;n++){
            const index=(start+n)%12,c=army[index],goal=slots.get(c.id);if(cell(c)===cell(goal))continue;
            let best=null,tied=false;
            localRetreatStep(c,enemies,{creeps:[...friends,...enemies],reserved:w.reservedCells,terrainAt:p=>{work.terrainReads++;return w.terrainAt(p);}},p=>{
                if(flags.some(f=>f.my!==true&&cell(f)===cell(p))||range(p,goal)>=range(c,goal))return false;
                const proposal=new Map(ids.map(id=>[id,id===c.id?p:null]));if(!supported(proposal))return false;
                const score=[range(p,goal),(p.x-goal.x)**2+(p.y-goal.y)**2],order=best?compare(score,best.score):-1;
                if(order<0){best={p,score};tied=false;}else if(order===0)tied=true;
                return false;
            },()=>{work.cells++;});
            if(best&&!tied){selected=new Map(ids.map(id=>[id,id===c.id?best.p:null]));cursor=(index+1)%12;}
        }
    }catch{return result('released','terrain-unavailable');}
    if(!selected)return result('released','no-supported-local-step');
    const state={key,signature,deadline,stalls,cursor,startedAt:previous?.startedAt??tick,foeFrame:Object.fromEntries(enemies.map(c=>[c.id,pos(c)])),frame:Object.fromEntries(friends.map(c=>[c.id,pos(c)])),proposed:Object.fromEntries(selected),lastTick:tick};
    return result('reform','supported-serial-step',selected,state);
}
