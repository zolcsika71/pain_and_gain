// Test-only tactical overlay. No engine APIs, runtime caller or commands.
import {routeChoices} from './generated-route-oracle.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<100&&p.y<100;
const pos=p=>({x:p.x,y:p.y}),cell=p=>`${p.x},${p.y}`;
const has=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
const armed=c=>has(c,'attack')||has(c,'ranged_attack');
const alive=c=>c.exists&&c.hits>0;
const role=c=>{
    const types=['attack','ranged_attack','heal'].filter(type=>c.body.some(p=>p.type===type));
    return types.length===0?'scout':types.length===1?types[0]:'mixed';
};
const valid=c=>c&&typeof c.id==='string'&&c.id.length>0&&c.id.length<=128&&point(c)&&
    typeof c.my==='boolean'&&typeof c.exists==='boolean'&&Number.isSafeInteger(c.hits)&&c.hits>=0&&
    Number.isSafeInteger(c.hitsMax)&&c.hitsMax>0&&c.hits<=c.hitsMax&&Number.isSafeInteger(c.fatigue)&&c.fatigue>=0&&
    Array.isArray(c.body)&&c.body.length>0&&c.body.length<=50&&Array.from(c.body).every(p=>p&&
        ['attack','ranged_attack','heal','move','tough'].includes(p.type)&&Number.isFinite(p.hits)&&p.hits>=0&&p.hits<=100);
const canHit=(c,p)=>has(c,'attack')&&range(c,p)<=1||has(c,'ranged_attack')&&range(c,p)<=3;
const centroid=creeps=>({x:creeps.reduce((n,c)=>n+c.x,0)/creeps.length,y:creeps.reduce((n,c)=>n+c.y,0)/creeps.length});
const terminal=new Set(['regroup','released','contact']);

export function assessTwoWing({tick,complete,friends,enemies,groups,bounds,terrainAt,CostMatrix,ownedIds=[]}={},previous=null){
    const work={footprintCells:0,routeCalls:0,jointChoices:0,supportProofs:0};
    const stop=(reason,mode='regroup')=>({mode,reason,moves:null,comparison:null,work,
        state:{...previous,phase:mode,reason,lastTick:tick}});
    if(!Number.isSafeInteger(tick)||tick<1||complete!==true||!Array.isArray(friends)||friends.length!==14||
        !Array.isArray(enemies)||enemies.length>14||![...friends,...enemies].every(valid)||
        friends.some(c=>!c.my)||enemies.some(c=>c.my)||
        new Set([...friends,...enemies].map(c=>c.id)).size!==friends.length+enemies.length||
        typeof terrainAt!=='function'||typeof CostMatrix!=='function'||!Array.isArray(ownedIds)||ownedIds.length>14||
        ownedIds.some(id=>typeof id!=='string'||id.length>128)||
        !point({x:bounds?.minX,y:bounds?.minY})||!point({x:bounds?.maxX,y:bounds?.maxY})||
        bounds.maxX<bounds.minX||bounds.maxY<bounds.minY||bounds.maxX-bounds.minX>=20||bounds.maxY-bounds.minY>=20)
        return stop('input-unavailable');
    if(previous&&terminal.has(previous.phase))return stop(previous.reason,previous.phase);
    if(!Array.isArray(groups)||groups.length!==2||groups.some(g=>typeof g?.id!=='string'||!g.id||
        g.id.length>128||!Array.isArray(g.memberIds)||g.memberIds.length!==6||
        g.memberIds.some(id=>typeof id!=='string'||id.length>128)||!point(g.staging)||!point(g.contact)||!point(g.control))||groups[0].id===groups[1].id)
        return stop('groups-unavailable');
    groups=groups.map(g=>({...g,memberIds:[...g.memberIds].sort()})).sort((a,b)=>a.id<b.id?-1:1);
    const members=groups.map(g=>g.memberIds.map(id=>friends.find(c=>c.id===id)));
    const ids=groups.flatMap(g=>g.memberIds);
    if(new Set(ids).size!==12||members.flat().some(c=>!c)||friends.filter(c=>!ids.includes(c.id)).some(c=>role(c)!=='scout'))
        return stop('groups-unavailable');
    const counts=members.map(list=>['attack','ranged_attack','heal'].map(type=>list.filter(c=>role(c)===type).length));
    if(!counts.some(c=>c.join(',')==='2,3,1')||!counts.some(c=>c.join(',')==='2,2,2'))return stop('composition-unavailable');
    if(members.flat().some(c=>ownedIds.includes(c.id)))return stop('priority-owner');
    if(members.flat().some(c=>!alive(c)||!has(c,'move')||!has(c,role(c))))return stop('member-unavailable');
    if(members.flat().some(c=>c.fatigue!==0))return stop('member-fatigue');
    const anchors=groups.map((g,i)=>members[i].find(c=>c.id===g.anchorId&&role(c)==='heal'));
    if(anchors.some(a=>!a))return stop('anchor-unavailable');
    const key=JSON.stringify({groups:groups.map(g=>({id:g.id,anchorId:g.anchorId,memberIds:[...g.memberIds].sort(),
        staging:pos(g.staging),contact:pos(g.contact),control:pos(g.control)})).sort((a,b)=>a.id<b.id?-1:1),
        bounds:{minX:bounds.minX,minY:bounds.minY,maxX:bounds.maxX,maxY:bounds.maxY}});
    const frame=Object.fromEntries(members.flat().map(c=>[c.id,pos(c)]));
    if(previous){
        if(previous.key!==key||!Number.isSafeInteger(previous.deadline)||!previous.frame||!previous.offsets||!previous.proposed||
            !Array.isArray(previous.stalls)||previous.stalls.length!==2||previous.stalls.some(n=>!Number.isInteger(n)||n<0||n>=3)||
            ids.some(id=>!point(previous.frame[id])||!(previous.proposed[id]===null||point(previous.proposed[id]))||!previous.offsets[id]||
                !Number.isInteger(previous.offsets[id].x)||!Number.isInteger(previous.offsets[id].y))||
            !previous.forward||!Number.isInteger(previous.forward.x)||!Number.isInteger(previous.forward.y)||
            Math.abs(previous.forward.x)+Math.abs(previous.forward.y)!==1||
            !previous.enemy||!Number.isFinite(previous.enemy.x)||!Number.isFinite(previous.enemy.y)||
            !['staging','commit','concentrated'].includes(previous.phase))
            return stop('binding-changed');
        if(tick===previous.lastTick)return JSON.stringify(frame)===JSON.stringify(previous.frame)
            ?{...stop('duplicate',previous.phase),state:previous}:stop('duplicate-conflict');
        if(tick!==previous.lastTick+1)return stop(tick<previous.lastTick?'rewind':'observation-gap','released');
        if(tick>=previous.deadline)return stop('deadline');
    }
    const offsets=Object.fromEntries(groups.flatMap((g,i)=>members[i].map(c=>[c.id,
        previous?.offsets[c.id]??{x:c.x-anchors[i].x,y:c.y-anchors[i].y}])));
    if(members.some((list,i)=>list.some(c=>!point(previous?.frame[c.id]??c)||
        c.x-anchors[i].x!==offsets[c.id]?.x||c.y-anchors[i].y!==offsets[c.id]?.y||
        previous&&range(c,previous.frame[c.id])>1)))return stop('formation-broken');
    if(previous&&members.flat().some(c=>cell(c)!==cell(previous.frame[c.id])&&
        (!previous.proposed[c.id]||cell(c)!==cell(previous.proposed[c.id]))))return stop('observation-outside-proposal');
    const stalls=anchors.map((a,i)=>previous&&cell(a)===cell(previous.frame[a.id])?previous.stalls[i]+1:0);
    if(stalls.some(n=>n>=3))return stop('no-progress');
    for(const g of groups){work.supportProofs++;if(!secondaryStepSupport(friends,g.memberIds,new Map()))return stop('current-support-lost');}
    const foes=enemies.filter(c=>alive(c)&&armed(c));
    if(!foes.length)return stop('no-armed-enemy','released');
    const enemy=centroid(foes),origin=centroid(anchors),dx=enemy.x-origin.x,dy=enemy.y-origin.y;
    const forward=previous?.forward??(Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:
        Math.abs(dy)>Math.abs(dx)?{x:0,y:Math.sign(dy)}:null);
    if(!forward)return stop('axis-ambiguous');
    const pinnedEnemy=previous?.enemy??enemy;
    if(range(enemy,pinnedEnemy)>2||(enemy.x-origin.x)*forward.x+(enemy.y-origin.y)*forward.y<=0)return stop('enemy-frame-changed');
    const lateral=p=>(p.y-enemy.y)*forward.x-(p.x-enemy.x)*forward.y;
    const shallow=groups.every(g=>lateral(g.staging)*lateral(g.contact)>0&&
        Math.abs(lateral(g.staging))>Math.abs(lateral(g.contact))&&
        Math.abs(lateral(g.staging)-lateral(g.contact))<=4&&
        (g.staging.x-enemy.x)*forward.x+(g.staging.y-enemy.y)*forward.y<0&&
        (g.contact.x-enemy.x)*forward.x+(g.contact.y-enemy.y)*forward.y<0)&&
        lateral(groups[0].staging)*lateral(groups[1].staging)<0;
    let phase=previous?.phase??'staging';
    if(phase==='staging'&&anchors.every((a,i)=>range(a,groups[i].staging)===0))phase='commit';
    const matrices=[];
    try{
        for(let i=0;i<2;i++){
            const matrix=new CostMatrix(),foreign=new Set([...friends,...enemies]
                .filter(c=>alive(c)&&!groups[i].memberIds.includes(c.id)).map(cell));
            for(let y=bounds.minY;y<=bounds.maxY;y++)for(let x=bounds.minX;x<=bounds.maxX;x++){
                let cost=2;
                for(const c of members[i]){
                    work.footprintCells++;const p={x:x+offsets[c.id].x,y:y+offsets[c.id].y};
                    if(!point(p)){cost=255;continue;}
                    const terrain=terrainAt(p);if(![0,1,2].includes(terrain))return stop('terrain-unavailable');
                    if(terrain===1||foreign.has(cell(p)))cost=255;
                    else if(terrain===2)cost=Math.max(cost,10);
                }
                matrix.set(x,y,cost);
            }
            matrices.push(matrix);
        }
    }catch{return stop('terrain-or-matrix-threw');}
    const route=(i,from,to)=>{
        work.routeCalls++;
        return routeChoices({origin:from,goal:{pos:to,range:0},bounds,terrainAt:()=>0,matrix:matrices[i]});
    };
    const control=groups.map((g,i)=>route(i,anchors[i],g.control));
    const flank=groups.map((g,i)=>phase==='commit'?[route(i,anchors[i],g.contact)]:
        [route(i,anchors[i],g.staging),route(i,g.staging,g.contact)]);
    const combine=parts=>parts.every(r=>r.status==='complete'&&r.ranges.steps[1]<=20)?{
        steps:[parts.reduce((n,r)=>n+r.ranges.steps[0],0),parts.reduce((n,r)=>n+r.ranges.steps[1],0)],
        cost:parts.reduce((n,r)=>n+r.cost,0),first:parts[0].firstSteps}:null;
    const controls=control.map(r=>combine([r])),flanks=flank.map(combine);
    const stageRanges=phase==='staging'?flank.map(parts=>parts[0].status==='complete'?parts[0].ranges.steps:null):null;
    const comparison={control:controls.map(r=>r?.steps??null),flank:flanks.map(r=>r?.steps??null),staging:stageRanges};
    let reason=phase==='concentrated'?(previous?.reason??'concentrated-selected'):'pincer-admitted';
    if(phase!=='concentrated'){
        reason=!shallow?'flank-geometry':flanks.some(r=>!r)?'flank-route-unavailable':controls.some(r=>!r)?'control-route-unavailable':
            phase==='staging'&&Math.max(stageRanges[0][1]-stageRanges[1][0],stageRanges[1][1]-stageRanges[0][0])>2?'staging-skew':
            Math.max(flanks[0].steps[1]-flanks[1].steps[0],flanks[1].steps[1]-flanks[0].steps[0])>2?'arrival-skew':
            flanks.some((r,i)=>r.steps[1]-controls[i].steps[0]>4)?'detour-limit':'pincer-admitted';
        if(reason!=='pincer-admitted'){
            if(previous)return {...stop(reason),comparison};
            phase='concentrated';
        }
    }
    const chosen=phase==='concentrated'?controls:flanks;
    if(chosen.some(r=>!r))return {...stop('route-unavailable'),comparison};
    const targets=groups.map(g=>phase==='staging'?g.staging:phase==='concentrated'?g.control:g.contact);
    const options=chosen.map((r,i)=>r.first.length?r.first:[pos(anchors[i])]);
    const accepted=[];let rejected='first-step-unavailable';
    for(const a of options[0])for(const b of options[1]){
        work.jointChoices++;
        const next=[a,b],moves=new Map(),future=members.map((list,i)=>list.map(c=>({...c,
            x:c.x+next[i].x-anchors[i].x,y:c.y+next[i].y-anchors[i].y})));
        for(let i=0;i<2;i++)for(const c of future[i])moves.set(c.id,range(c,friends.find(f=>f.id===c.id))?pos(c):null);
        const destinations=[...moves.values()].filter(Boolean);
        if(destinations.some((p,i)=>[...friends,...enemies].some(c=>alive(c)&&cell(c)===cell(p))||
            destinations.some((q,j)=>j<i&&cell(p)===cell(q))))continue;
        let supported=true;
        for(const g of groups){work.supportProofs++;if(!secondaryStepSupport(friends,g.memberIds,moves))supported=false;}
        if(!supported){rejected='step-support-lost';continue;}
        let concentrated=false;
        for(let i=0;i<2;i++){
            const threats=foes.filter(e=>future[i].some(c=>canHit(e,c)));
            if(threats.length>future[i].filter(armed).length&&!future[1-i].some(c=>threats.some(e=>canHit(c,e))))concentrated=true;
            if(phase==='staging'&&cell(next[i])===cell(anchors[i])&&threats.length&&
                range(anchors[1-i],groups[1-i].staging)>0)concentrated=true;
        }
        if(concentrated){rejected='isolated-contact';continue;}
        const remaining=next.map((p,i)=>range(p,targets[i]));
        const score=[Math.max(...remaining),remaining[0]+remaining[1],next.reduce((n,p,i)=>n+
            (p.x-targets[i].x)**2+(p.y-targets[i].y)**2,0)];
        accepted.push({moves,score});
    }
    accepted.sort((a,b)=>{for(let i=0;i<3;i++)if(a.score[i]!==b.score[i])return a.score[i]-b.score[i];return 0;});
    if(!accepted.length)return {...stop(rejected),comparison};
    if(accepted[1]&&accepted[0].score.every((n,i)=>n===accepted[1].score[i]))return {...stop('ambiguous-step'),comparison};
    if(anchors.every((a,i)=>range(a,targets[i])===0)&&phase!=='staging'){phase='contact';reason='contact-position-reached';}
    const state={phase,reason,key,proposed:Object.fromEntries([...accepted[0].moves].map(([id,p])=>[id,p&&pos(p)])),forward,enemy:pinnedEnemy,offsets,frame,stalls,lastTick:tick,
        startedTick:previous?.startedTick??tick,deadline:previous?.deadline??tick+Math.max(...chosen.map(r=>r.steps[1]))+2};
    return {mode:phase,reason,moves:accepted[0].moves,comparison,work,state};
}
