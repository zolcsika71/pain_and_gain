// Territory alternative: safe captures, selective supported contests, pressure evasion.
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
    let contest=null,pairEscape=null,meleeTravel=null;const escapeChoices=new Map();const prepositioning=new Set();
    const tick=o?.tick,work={queries:0,ops:0,neighbours:0,terrainReads:0,matrixWrites:0,clones:0,threatCells:0,threatChecks:0,
        armyThreatCells:0,fieldCells:0,fieldEdges:0};
    const friends=o?.myCreeps,foes=o?.enemies,all=o?.creeps,flags=o?.flags;
    // Failure holds also see unvalidated HP. Keep unknown actors owned without
    // coercing their health; a missing value is not proof that an actor is dead.
    const holds=()=>new Map((Array.isArray(friends)&&friends.length<=14?friends:[]).filter(c=>c&&id(c.id)&&c.exists!==false&&
        (!Number.isFinite(c.hits)||c.hits>0)).map(c=>[c.id,null]));
    const result=(state,moves,targets=[],evading=new Set(),routes=[],armyTargets=[])=>({state,moves,diagnostic:{phase:state.phase,reason:state.reason,
        ownedMask:(Array.isArray(all)?all:[]).slice(0,28).reduce((bits,c,i)=>bits|(moves?.has(c?.id)?1<<i:0),0),
        ...(prepositioning.size?{prepositioningMask:all.reduce((bits,c,i)=>bits|(prepositioning.has(c.id)?1<<i:0),0)}:{}),
        ...(pairEscape?{pairEscape:{reason:pairEscape.reason,work:pairEscape.work,
            ...(pairEscape.ids?{members:pairEscape.ids.map(id=>all.findIndex(c=>c.id===id))}:{})}}:{}),
        ...(meleeTravel?{meleeTravel:meleeTravel.diagnostic}:{}),
        evadingMask:(Array.isArray(all)?all:[]).slice(0,28).reduce((bits,c,i)=>bits|(evading.has(c?.id)?1<<i:0),0),targets,routes,armyTargets,work,...(contest?.diagnostic?{contest:contest.diagnostic}:{})}});
    const stop=reason=>{contest=null;pairEscape=null;meleeTravel=null;prepositioning.clear();return result({phase:'finished',reason,lastTick:tick},holds());};
    if(context.compatible!==true || ['earlyFlagPriority','groupTravelDetour','localGroup'].some(k=>Object.hasOwn(context,k)&&typeof context[k]!=='boolean') ||
        context.localGroup===true&&context.groupTravelDetour!==true)return stop('incompatible-configuration');
    if(previous?.phase==='finished')return result(previous,holds());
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
        if(!validFlagContestState(previous.contest,previous.lastTick,previous.roster,flags,context.localGroup===true))return stop('state-unavailable');
        if(previous.flagKey!==flagKey)return stop('flag-binding-changed');
        if(tick===previous.lastTick)return signature===previous.signature?result(previous,holds()):stop('conflicting-duplicate');
        if(tick!==previous.lastTick+1)return stop('observation-gap');
        if(friends.some(c=>!previous.roster.includes(c.id)))return stop('unknown-friendly');
        if(friends.filter(live).some(c=>{const before=lastFrame.get(c.id),proposed=lastProposed.get(c.id);
            return !before||cell(c)!==cell(before)&&(!proposed||cell(c)!==cell(proposed));}))return stop('unexpected-displacement');
    }else if(tick!==1||friends.length!==14||friends.some(c=>!live(c))||friends.filter(scout).length!==2)return stop('initial-admission');
    const scouts=previous?.scouts??friends.filter(scout).map(c=>c.id),roster=previous?.roster??friends.map(c=>c.id);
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
        contest=planFlagContest(o,previous?.contest,previous?.frame,{read,occupied:contestOccupied,groupTravelDetour:context.groupTravelDetour===true,localGroup:context.localGroup===true});
        // Army units need more departure room; scouts retain their capture buffer.
        // Both use the same current-reach metric and bounded local escape scan.
        for(const c of friends.filter(live).slice().sort((a,b)=>margin(a)-margin(b)||a.y-b.y||a.x-b.x)){
            if(contest.moves.has(c.id))continue;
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
                options.push({p,safety});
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
        for(const [id,p]of contest.moves){const next=p&&!reserved.has(cell(p))?p:null;moves.set(id,next);if(next)reserved.add(cell(next));}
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
            const clear=p=>point(p)&&range(c,p)===1&&!occupied.has(cell(p))&&!reserved.has(cell(p))&&!routeDanger.has(cell(p))&&read(p)===0;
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
            !contest.moves.has(c.id)&&!c.fatigue&&has(c,'move')&&!flags.some(f=>f.my!==true&&cell(f)===cell(c)));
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
                meleeTravel=prepareMeleeTravel(friends,evading,contest,moves,all,travellers);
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
                    let best=null;
                    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
                        work.neighbours++;const p={x:c.x+dx,y:c.y+dy};if(!point(p))continue;const k=p.y*100+p.x;
                        if(distance[k]<0||!open(p)||meleeTravel&&!meleeTravel.allows(c,p))continue;
                        // Supported travellers break equal field/goal ties toward
                        // that goal, avoiding coordinate-driven lateral drift.
                        // Field distance still wins around walls; no sticky target.
                        const goal=goals[labels[k]],alignment=meleeTravel?.guided.has(c.id)?Math.abs(p.x-goal.x)+Math.abs(p.y-goal.y):0;
                        const score=[distance[k],labels[k],alignment,p.y,p.x];
                        if(!best||compare(score,best.score)<0)best={p,score,label:labels[k]};
                    }
                    if(best){moves.set(c.id,best.p);reserved.add(cell(best.p));armyTargets.push([all.indexOf(c),flags.indexOf(goals[best.label])]);}
                }
            }
        }
        if(meleeTravel&&Object.entries(meleeTravelLimits).some(([k,cap])=>meleeTravel.diagnostic.work[k]>cap))return stop('work-limit');
        for(const [k,limit]of Object.entries(flagRaidLimits))if(Object.hasOwn(work,k)&&work[k]>limit)return stop('work-limit');
        const state={phase:'active',reason:evading.size?'evading':targets.length||armyTargets.length?'capturing':'waiting-safe',lastTick:tick,flagKey,signature,
            roster,scouts,assignments,blocked,contest:contest.state,frame:friends.filter(live).map(c=>({...pos(c),id:c.id})),
            proposed:[...moves].map(([id,next])=>({id,next:next?pos(next):null}))};
        return result(state,moves,targets,evading,routes,armyTargets);
    }catch{return stop('planning-unavailable');}
}

// Preserve existing nearby healing access during ordinary quiet flag travel.
// Anchors are tick-local, outside pressure/contest ownership. No rejoin route or
// future vacancy is assumed. Healers choose first, constrained by melee holds;
// melee steps then cover both the healer's current cell and its prepared step.
function prepareMeleeTravel(friends,evading,contest,moves,all,travellers){
    const quiet=c=>live(c)&&!evading.has(c.id)&&!contest.moves.has(c.id);
    const healers=friends.filter(c=>quiet(c)&&has(c,'heal')&&c.hits*5>=c.hitsMax*4&&
        !c.body.some(p=>p.type==='attack'||p.type==='ranged_attack'));
    const melee=friends.filter(c=>quiet(c)&&has(c,'attack')&&!c.body.some(p=>p.type==='heal'||p.type==='ranged_attack'));
    const anchors=new Map(),followers=new Map(),work={links:0,supportChecks:0};
    for(const c of melee){
        let best=null;
        for(const h of healers){work.links++;const gap=range(c,h);
            if(gap<=3&&(!best||compare([gap,h.y,h.x],[best.gap,best.h.y,best.h.x])<0))best={h,gap};
        }
        if(best){anchors.set(c.id,best.h);const list=followers.get(best.h.id)??[];list.push(c);followers.set(best.h.id,list);}
    }
    const supported=(a,b)=>{work.supportChecks++;return range(a,b)<=3;};
    return {diagnostic:{pairs:[...anchors].map(([id,h])=>[all.indexOf(h),all.findIndex(c=>c.id===id)]),work},
        guided:new Set([...anchors.keys(),...followers.keys()]),
        groups:[...followers].map(([id,list])=>[friends.find(c=>c.id===id),...list]),
        order:[...travellers.filter(c=>followers.has(c.id)),...travellers.filter(c=>!followers.has(c.id))],
        allows(c,p){
            if(followers.has(c.id)&&!followers.get(c.id).every(f=>supported(p,f)))return false;
            const h=anchors.get(c.id);
            return !h||supported(p,h)&&supported(p,moves.get(h.id)??h);
        }};
}
