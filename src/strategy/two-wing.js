import {secondaryStepSupport} from './supported-contest.js';
import {selectMovementPlan} from '../tactics/movement.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<100&&p.y<100;
const pos=p=>({x:p.x,y:p.y}),cell=p=>`${p.x},${p.y}`;
// Arena fields can be inherited accessors; spreading a Creep loses them.
const projected=(c,next)=>({...pos(next??c),body:c.body});
const alive=c=>c.exists!==false&&c.hits>0;
const has=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
const armed=c=>has(c,'attack')||has(c,'ranged_attack');
const hit=(c,p)=>has(c,'attack')&&range(c,p)<=1||has(c,'ranged_attack')&&range(c,p)<=3;
const mean=list=>({x:list.reduce((n,c)=>n+c.x,0)/list.length,y:list.reduce((n,c)=>n+c.y,0)/list.length});
const role=c=>{
    const parts=['attack','ranged_attack','heal'].filter(type=>c.body.some(p=>p.type===type));
    return parts.length===1?parts[0]:parts.length===0?'scout':'mixed';
};
const valid=c=>c&&typeof c.id==='string'&&c.id.length>0&&c.id.length<=128&&point(c)&&typeof c.my==='boolean'&&
    Number.isSafeInteger(c.hits)&&Number.isSafeInteger(c.hitsMax)&&c.hits>=0&&c.hitsMax>0&&c.hits<=c.hitsMax&&
    Number.isSafeInteger(c.fatigue)&&c.fatigue>=0&&Array.isArray(c.body)&&c.body.length>0&&c.body.length<=50&&
    Array.from(c.body).every(p=>p&&['move','attack','ranged_attack','heal','tough'].includes(p.type)&&
        Number.isFinite(p.hits)&&p.hits>=0&&p.hits<=100);
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};
const project=(p,v)=>p.x*v.x+p.y*v.y;
const sum=(a,b,scale=1)=>({x:a.x+b.x*scale,y:a.y+b.y*scale});
const direction=(from,to)=>({x:to.x-from.x,y:to.y-from.y});
const templates=[[
    ['heal',0,0],['attack',2,-2],['attack',2,0],['ranged_attack',-2,-2],['ranged_attack',0,-2],['ranged_attack',-2,0],
],[
    ['heal',0,0],['heal',-2,0],['attack',2,-2],['attack',2,0],['ranged_attack',-2,-2],['ranged_attack',0,-2],
]];
// Acquire the ranged front directly, without a later role-crossing reform.
// Same gapped grid and wing composition; both melee slots stay behind range3 fire.
const rangedTemplates=[[
    ['heal',0,0],['attack',-2,-2],['attack',0,-2],['ranged_attack',2,-2],['ranged_attack',2,0],['ranged_attack',2,2],
],[
    ['heal',0,0],['heal',-2,0],['attack',-2,-2],['attack',0,-2],['ranged_attack',2,0],['ranged_attack',2,2],
]];
// Same tested 2M/3R/1H + 2M/2R/2H overlays, compact contact geometry.
// This is an alternative control mode, not a nominal-capacity combat gate.
const contactTemplates=[[
    ['heal',0,0],['attack',1,-1],['attack',1,1],['ranged_attack',-1,-1],['ranged_attack',-1,1],['ranged_attack',-1,2],
],[
    ['heal',0,0],['heal',0,2],['attack',1,-1],['attack',1,1],['ranged_attack',-1,-1],['ranged_attack',-1,1],
]];
export const twoWingLimits=Object.freeze({queries:4,maxOps:1000,route:20,rectangle:400,assembly:20,lifetime:64,
    assemblyStall:6,wingStall:3,arrivalSkew:2,detour:4,layouts:16,matchings:2400,terrainReads:10000,
    contactReform:32,contactSupportProofs:10,approachPairs:16,detourAhead:8,detourPairs:3});

function permutations(list){
    if(list.length===0)return [[]];
    return list.flatMap((c,i)=>permutations(list.filter((_,j)=>i!==j)).map(rest=>[c,...rest]));
}
function chooseFormation(friends,foes,read,work,lanes=false,ranged=false){
    const combat=friends.filter(c=>role(c)!=='scout'),centre=mean(combat),enemy=mean(foes);
    const dx=enemy.x-centre.x,dy=enemy.y-centre.y;
    const axes=Math.abs(dx)>Math.abs(dy)?[{x:Math.sign(dx),y:0}]:Math.abs(dy)>Math.abs(dx)?[{x:0,y:Math.sign(dy)}]
        :dx&&dy?[{x:Math.sign(dx),y:0},{x:0,y:Math.sign(dy)}]:[];
    let best=null,tied=false;
    for(const f of axes){
        const p={x:-f.y,y:f.x};
        const lists=['attack','ranged_attack','heal'].map(type=>combat.filter(c=>role(c)===type)
            .sort((a,b)=>project(a,p)-project(b,p)||project(a,f)-project(b,f)));
        const choices=lists.map(permutations);
        for(const x of new Set([Math.floor(centre.x),Math.ceil(centre.x)]))
            for(const y of new Set([Math.floor(centre.y),Math.ceil(centre.y)]))for(const sign of [-1,1]){
                work.layouts++;
                const slots=(ranged?rangedTemplates:templates).flatMap((template,g)=>{
                    const side=g===0?sign:-sign,anchor=sum({x,y},p,side*(lanes?3:2));
                    return template.map(([type,u,v],i)=>{
                        // Put one ranged actor on each inner front corner;
                        // retain two-cell spacing and room between the wings.
                        if(lanes){if(!ranged&&type==='ranged_attack'&&i===template.length-1){u=2;v=2;}v*=-side;}
                        return {...sum(sum(anchor,f,u),p,v),type,group:g,anchor:i===0};
                    });
                });
                if(slots.some(s=>!point(s)||read(s)!==0)||new Set(slots.map(cell)).size!==12)continue;
                const matched=[];let max=0,total=0,squared=0;
                for(let k=0;k<3;k++){
                    const targets=slots.filter(s=>s.type===['attack','ranged_attack','heal'][k]);let selected=null;
                    for(const permutation of choices[k]){
                        work.matchings++;
                        const distances=permutation.map((c,i)=>range(c,targets[i]));
                        const score=[Math.max(...distances),distances.reduce((n,d)=>n+d,0),
                            permutation.reduce((n,c,i)=>n+(c.x-targets[i].x)**2+(c.y-targets[i].y)**2,0)];
                        // Residual matching ties retain physical lateral/forward
                        // order of the source actors, never actor IDs.
                        if(!selected||compare(score,selected.score)<0)selected={permutation,score};
                    }
                    max=Math.max(max,selected.score[0]);total+=selected.score[1];squared+=selected.score[2];
                    selected.permutation.forEach((c,i)=>matched.push({...targets[i],id:c.id}));
                }
                if(max>8)continue;
                const score=[max,total,squared];
                if(!best||compare(score,best.score)<0){best={slots:matched,forward:f,score};tied=false;}
                else if(compare(score,best.score)===0)tied=true;
            }
    }
    return tied?null:best;
}

// Preserve acquired tactical membership/anchors. Reform only the observed
// travel offsets; source ordering is geometric, never ID arbitration.
function contactSlots(state,friends){
    const f=state.forward,p={x:-f.y,y:f.x};
    return state.groups.flatMap((g,index)=>{
        const anchor=friends.find(c=>c.id===g.anchorId),members=g.memberIds.map(id=>friends.find(c=>c.id===id));
        const roles=new Map(['attack','ranged_attack','heal'].map(type=>[type,members.filter(c=>role(c)===type)
            .sort((a,b)=>Number(b.id===g.anchorId)-Number(a.id===g.anchorId)||project(a,p)-project(b,p)||project(a,f)-project(b,f))]));
        return contactTemplates[index].map(([type,u,v],i)=>{
            // The staged rear ranged slot leaves cardinal translation cells
            // clear. Older compact geometry remains its comparison control.
            if(state.mode==='staged'&&index===0&&type==='ranged_attack'&&v===2){u=-2;v=0;}
            return {...sum(sum(anchor,f,u),p,v),id:roles.get(type).shift().id,type,group:index,anchor:i===0};
        });
    });
}

export function planTwoWings(observation,membership,previous=null,context={}){
    const work={queries:0,ops:0,matrixWrites:0,clones:0,terrainReads:0,footprintCells:0,layouts:0,matchings:0,supportProofs:0};
    const tick=observation?.tick,routes=[],staged=context.mode==='staged',ranged=context.mode==='ranged',lanes=ranged||context.mode==='lanes',compact=staged||lanes||context.mode==='compact';
    let state=previous,routeBudgetStop=false;
    const finish=(reason)=>{state={...state,phase:'finished',reason,lastTick:tick};return result(null);};
    function result(moves){
        const owned=new Set(moves?.keys()??[]);
        return {state,moves,diagnostic:{phase:state?.phase??'finished',reason:state?.reason??null,
            startedAt:state?.startedAt??null,deadline:state?.deadline??null,queries:work.queries,ops:work.ops,
            timing:state?.timing??null,...(routes.length?{routes}:{}),...(routeBudgetStop?{routeBudgetStop:true}:{}),
            ownedMask:(Array.isArray(observation?.creeps)?observation.creeps:[]).slice(0,28).reduce((bits,c,i)=>bits|(owned.has(c?.id)?1<<i:0),0),work}};
    }
    if(context.compatible!==true||!['pincer','concentrated','compact','staged','lanes','ranged'].includes(context.mode))return finish('incompatible-configuration');
    if(previous?.phase==='finished')return result(null);
    if(previous&&tick===previous.lastTick)return {...result(null),diagnostic:{...result(null).diagnostic,reason:'duplicate'}};
    if(!Number.isSafeInteger(tick)||tick<1||previous&&tick!==previous.lastTick+1)return finish('observation-gap');
    const friends=observation?.myCreeps,foes=observation?.enemies;
    const compactContinuation=compact&&Boolean(previous);
    const raw=observation?.creeps;
    if(!Array.isArray(raw)||raw.length>28||!raw.every(valid))return finish('observation-unavailable');
    const all=raw.filter(c=>c.my||alive(c));
    if(!Array.isArray(friends)||friends.length<(compactContinuation?12:14)||friends.length>14||!Array.isArray(foes)||foes.length>14||!all||all.length>28||
        !all.every(valid)||new Set(all.map(c=>c.id)).size!==all.length||new Set(all).size!==all.length||
        friends.some(c=>!all.includes(c)||!c.my)||foes.some(c=>!all.includes(c)||c.my||!alive(c))||
        all.length!==friends.length+foes.length||!membership?.initialized||membership.lastTick!==tick||
        !Array.isArray(membership.members)||friends.some(c=>!membership.members.some(m=>m.id===c.id&&m.presence==='present')))
        return finish('observation-unavailable');
    const flags=observation.flags;
    if(!Array.isArray(flags)||flags.length!==7||flags.some(g=>!point(g)||typeof g.id!=='string')||
        new Set(flags.map(g=>g.id)).size!==7)return finish('flags-unavailable');
    const forbidden=new Set(flags.filter(g=>g.my!==true).map(cell));
    if(previous?.mode&&previous.mode!==context.mode)return finish('binding-changed');
    const fighters=foes.filter(armed);
    if(!fighters.length)return finish('no-armed-enemy');
    const combat=friends.filter(c=>role(c)!=='scout'),ids=combat.map(c=>c.id),scouts=friends.filter(c=>role(c)==='scout');
    if(combat.length!==12||['attack','ranged_attack','heal'].some((type,i)=>
        friends.filter(c=>role(c)===type).length!==[4,5,3][i])||!compactContinuation&&scouts.length!==2)return finish('composition-unavailable');
    if(compactContinuation&&(!Array.isArray(previous.scoutIds)||previous.scoutIds.length!==2||
        new Set(previous.scoutIds).size!==2||previous.scoutIds.some(id=>typeof id!=='string'||
            !membership.members.some(m=>m.id===id&&m.role==='scout'&&m.late===false))||
        scouts.some(c=>!previous.scoutIds.includes(c.id))))return finish('binding-changed');
    if(combat.some(c=>!alive(c)||c.hits!==c.hitsMax||!has(c,'move')||!has(c,role(c))))return finish('member-unavailable');
    if(combat.some(c=>c.fatigue!==0))return finish('member-fatigue');
    if(typeof context.search!=='function'||typeof context.CostMatrix!=='function'||typeof context.terrainAt!=='function'||
        friends.some(c=>typeof c.getRangeTo!=='function'||typeof c.move!=='function'))return finish('api-unavailable');
    const owners=new Set([context.escort?.healerId,context.escort?.allyId,...(context.pair?.moves?.keys()??[]),
        ...(context.externalMoves?.keys()??[])]);
    if(ids.some(id=>owners.has(id))||compact&&context.externalMoves?.size>0)return finish('priority-owner');
    const spacing={creeps:all,terrainAt:context.terrainAt,reserved:new Set()};
    try{for(const c of combat){
        const ordinary=selectMovementPlan(c,foes,context.flag,context.engagements?.get(c.id),friends,false,spacing);
        if(!['flag-fallback','combat-approach','combat-in-range'].includes(ordinary.reason))return finish('movement-priority');
    }}catch{return finish('movement-unavailable');}
    const supported=moves=>(state?.phase==='reform'?state.groups.map(g=>g.memberIds):[ids]).every(members=>{
        work.supportProofs++;return secondaryStepSupport(friends,members,moves);
    });
    if(!supported(new Map()))return finish('current-support-lost');
    const terrain=new Map();
    const read=p=>{
        if(!point(p))return 1;const key=cell(p);
        if(!terrain.has(key)){
            if(work.terrainReads>=twoWingLimits.terrainReads)throw Error('terrain-limit');
            work.terrainReads++;const value=context.terrainAt(p);
            if(![0,1,2].includes(value))throw Error('terrain-unavailable');terrain.set(key,value);
        }
        return terrain.get(key);
    };
    try{
        if(!state){
            if(tick!==1)return finish('initial-tick-missed');
            const selected=chooseFormation(friends,fighters,q=>forbidden.has(cell(q))?1:read(q),work,lanes,ranged);
            if(!selected)return finish('formation-unavailable');
            const groups=[0,1].map(g=>{
                const slots=selected.slots.filter(s=>s.group===g),anchor=slots.find(s=>s.anchor);
                const p={x:-selected.forward.y,y:selected.forward.x};
                return {memberIds:slots.map(s=>s.id),anchorId:anchor.id,
                    side:Math.sign(project(anchor,p)-project(mean(selected.slots),p))};
            });
            state={phase:'assemble',mode:context.mode,reason:'formation-selected',startedAt:tick,deadline:tick+64,assemblyDeadline:tick+20,
                ...(compact?{scoutIds:scouts.map(c=>c.id)}:{}),
                forward:selected.forward,slots:selected.slots,groups,compactSpan:range(selected.slots.find(s=>s.id===groups[0].anchorId),
                    selected.slots.find(s=>s.id===groups[1].anchorId)),cursor:0,stalls:[0,0],lastTick:tick-1,frame:null,proposed:null};
        }
        if(state.slots.length!==12||state.slots.some(s=>!ids.includes(s.id)))return finish('binding-changed');
        if(tick>=state.deadline)return finish('deadline');
        if(state.phase==='reform'&&(!state.contactFoes||foes.length!==Object.keys(state.contactFoes).length||
            foes.some(c=>!point(state.contactFoes[c.id])||range(c,state.contactFoes[c.id])>1)))return finish('enemy-observation-changed');
        if(state.phase==='reform'&&state.slots.some(s=>forbidden.has(cell(s))))return finish('contact-slots-unavailable');
        if(state.frame){
            if(combat.some(c=>!point(state.frame[c.id])||cell(c)!==cell(state.frame[c.id])&&
                (!state.proposed[c.id]||cell(c)!==cell(state.proposed[c.id]))))return finish('unexpected-displacement');
            const stalled=state.lastWasPlanning?[0,0]:state.groups.map((g,i)=>g.memberIds.every(id=>cell(friends.find(c=>c.id===id))===cell(state.frame[id]))
                ?state.stalls[i]+1:0);
            state={...state,stalls:stalled};
            if((state.phase==='assemble'?stalled.every(n=>n>=6):state.phase==='reform'?stalled.every(n=>n>=3):
                state.phase!=='routes'&&stalled.some(n=>n>=3)))return finish('no-progress');
        }
        const anchors=state.groups.map(g=>friends.find(c=>c.id===g.anchorId));
        const enemy=mean(fighters),centre=mean(anchors),f=state.forward,p={x:-f.y,y:f.x};
        if(project(direction(centre,enemy),f)<=0)return finish('enemy-frame-changed');
        if(lanes){
            const before=state.enemyObservation;let motion=null;
            if(before&&Object.keys(before).length===fighters.length&&fighters.every(c=>point(before[c.id]))){
                const step=direction(before[fighters[0].id],fighters[0]);
                if(Math.abs(step.x)<=1&&Math.abs(step.y)<=1&&fighters.every(c=>cell(sum(before[c.id],step))===cell(c))){
                    if(step.x||step.y)motion={...step,tick};
                    else if(state.enemyMotion&&tick-state.enemyMotion.tick<=2)motion=state.enemyMotion;
                }
            }
            state={...state,enemyObservation:Object.fromEntries(fighters.map(c=>[c.id,pos(c)])),enemyMotion:motion};
        }
        let base=null;
        const path=(from,to,group=null,localAlternative=false,defer=false,peerGoal=null)=>{
            // At most four private path preparations, even if none reaches the
            // native query. A failed start must not evade the matrix/work cap.
            if(routes.length>=4){routeBudgetStop=true;return null;}
            const row=[group?state.groups.indexOf(group)+1:0,null,
                point(from)?from.x:null,point(from)?from.y:null,point(to)?to.x:null,point(to)?to.y:null,
                point(to)?to.x:null,point(to)?to.y:null,null,null,null];routes.push(row);
            const end=(code,value=null)=>{row[1]=code;return value;};
            if(!point(from)||!point(to))return end(2);
            if(cell(from)===cell(to))return end(1,[]);
            const minX=Math.max(0,Math.min(from.x,to.x)-2),maxX=Math.min(99,Math.max(from.x,to.x)+2);
            const minY=Math.max(0,Math.min(from.y,to.y)-2),maxY=Math.min(99,Math.max(from.y,to.y)+2);
            if(maxX-minX+1>20||maxY-minY+1>20)return end(4);
            try{
                if(!base){base=new context.CostMatrix();for(let y=0;y<100;y++)for(let x=0;x<100;x++){
                    base.set(x,y,255);work.matrixWrites++;}}
                const matrix=base.clone();if(matrix===base)throw Error('invalid-matrix-clone');work.clones++;
                const members=group?.memberIds??[from.id];
                const root=group?state.slots.find(s=>s.id===group.anchorId):from;
                const offsets=group?state.slots.filter(s=>members.includes(s.id)).map(s=>({x:s.x-root.x,y:s.y-root.y})):[{x:0,y:0}];
                const foreign=new Set(all.filter(c=>alive(c)&&!members.includes(c.id)).map(cell));
                const ownFirstStep=staged&&state.contactReformed&&group
                    ?new Set(friends.filter(c=>members.includes(c.id)).map(cell)):null;
                if(peerGoal){
                    const peer=state.groups[1-state.groups.indexOf(group)],root=state.slots.find(s=>s.id===peer.anchorId);
                    for(const slot of state.slots.filter(s=>peer.memberIds.includes(s.id)))
                        foreign.add(cell({x:peerGoal.x+slot.x-root.x,y:peerGoal.y+slot.y-root.y}));
                }
                for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
                    let cost=2;
                    // Only adjacent anchors can be the next command. Farther
                    // path cells remain guidance; each tick queries afresh.
                    const immediate=ownFirstStep&&Math.max(Math.abs(x-from.x),Math.abs(y-from.y))===1;
                    for(const offset of offsets){
                        work.footprintCells++;const q={x:x+offset.x,y:y+offset.y},tile=read(q);
                        if(tile===1||foreign.has(cell(q))||forbidden.has(cell(q))||immediate&&ownFirstStep.has(cell(q)))cost=255;
                        else if(tile===2)cost=Math.max(cost,10);
                    }
                    matrix.set(x,y,cost);work.matrixWrites++;
                }
                if(matrix.get(from.x,from.y)===255)return end(5);
                const requested=pos(to);
                const query=(target,code)=>{
                    try{
                        to=target;row[6]=to.x;row[7]=to.y;
                        if(cell(from)===cell(to))return end(17,[]);
                        work.queries++;
                        const report=context.search(pos(from),{pos:pos(to),range:0},{maxOps:1000,costMatrix:matrix});
                        if(Number.isSafeInteger(report?.ops)&&report.ops>=0&&report.ops<=1000){work.ops+=report.ops;row[8]=report.ops;}
                        row[9]=Array.isArray(report?.path)?Math.min(21,report.path.length):null;
                        if(report?.incomplete===true)return end(7);
                        if(report?.incomplete!==false||row[8]===null||!Array.isArray(report.path)||report.path.length===0||report.path.length>20)return end(8);
                        let last=from;const seen=new Set([cell(from)]),accepted=[];
                        for(const q of report.path){
                            if(!point(q)||range(last,q)!==1||seen.has(cell(q))||matrix.get(q.x,q.y)===255)return end(9);
                            accepted.push(pos(q));seen.add(cell(q));last=q;
                        }
                        if(cell(last)!==cell(to))return end(10);
                        if((defer||code===13||code===21||lanes&&state.phase==='concentrated')&&accepted.length!==1)return end(15);
                        return end(code,accepted);
                    }catch(error){end(11);throw error;}
                };
                const diagonal=Math.abs(to.x-from.x)===1&&Math.abs(to.y-from.y)===1;
                const components=()=>{
                    row[10]=0;
                    return [{x:requested.x,y:from.y},{x:from.x,y:requested.y}].filter((q,i)=>{
                        if(matrix.get(q.x,q.y)===255)return false;row[10]|=1<<i;return true;
                    });
                };
                if(defer){
                    // Compact adjacent approach only: prepare both footprint
                    // matrices before selecting either native query goal.
                    const clear=components(),original=matrix.get(to.x,to.y)!==255;
                    return {targets:[...(original?[requested]:[]),...clear,pos(from)],
                        query:target=>query(target,cell(target)===cell(requested)?0:original?16:13)};
                }
                let redirected=false;
                if(localAlternative&&matrix.get(to.x,to.y)===255){
                    // Staged lateral alignment may step around one blocked
                    // footprint by backing away, never by approaching combat.
                    // Select before the native call; this is not a query retry.
                    if(staged&&!state.contactReformed&&group&&range(from,to)===1&&project(direction(from,to),f)===0){
                        const stagingGoal=sum(to,f,-1);
                        if(!point(stagingGoal)||matrix.get(stagingGoal.x,stagingGoal.y)===255)return end(6);
                        return query(stagingGoal,21);
                    }
                    if(!diagonal)return end(6);
                    const clear=components();
                    if(clear.length!==1)return end(clear.length===2?14:6);
                    to=clear[0];redirected=true;
                }
                return query(to,redirected?13:0);
            }catch(error){end(11);throw error;}
        };
        const clearDestinations=moves=>{
            const destinations=[...moves.values()].filter(Boolean);
            return !destinations.some((q,i)=>!point(q)||all.some(c=>alive(c)&&cell(c)===cell(q))||
                destinations.some((r,j)=>j<i&&cell(q)===cell(r)));
        };
        const admit=moves=>clearDestinations(moves)&&supported(moves);
        const emit=(moves,planning=false)=>{
            state={...state,lastTick:tick,lastWasPlanning:planning,frame:Object.fromEntries(combat.map(c=>[c.id,pos(c)])),
                proposed:Object.fromEntries([...moves].map(([id,q])=>[id,q&&pos(q)])),
                ...(state.phase==='reform'?{contactFoes:Object.fromEntries(foes.map(c=>[c.id,pos(c)]))}:{})};return result(moves);
        };
        const hold=()=>new Map(ids.map(id=>[id,null]));
        const pressure=members=>fighters.some(e=>members.some(c=>hit(e,c)));
        if(state.phase==='assemble'||state.phase==='reform'){
            const reform=state.phase==='reform';
            if(tick>=(reform?state.reformDeadline:state.assemblyDeadline))return finish(reform?'reform-deadline':'assembly-deadline');
            if(fighters.some(e=>combat.some(c=>range(c,e)<=5)))return finish('assembly-pressure');
            if(state.slots.every(s=>cell(s)===cell(friends.find(c=>c.id===s.id))))
                state={...state,phase:'approach',stalls:[0,0],...(reform?{contactReformed:true}:{})};
            else{
                const moves=hold();let visited=0,cursor=state.cursor;
                while(visited<12&&work.queries<4&&routes.length<4){
                    const slot=state.slots[cursor],c=friends.find(c=>c.id===slot.id);cursor=(cursor+1)%12;visited++;
                    if(cell(slot)===cell(c))continue;
                    const route=path(c,slot),next=route?.[0];
                    if(!next||pressure([next]))continue;
                    const attempt=new Map(moves);attempt.set(c.id,next);
                    if(admit(attempt)){moves.set(c.id,next);if(reform&&!staged)break;}
                }
                if(visited<12&&work.queries<4&&routes.length>=4)routeBudgetStop=true;
                state={...state,cursor,reason:reform?'contact-forming':'forming'};return emit(moves);
            }
        }
        // Once formed, a partial engine outcome must never be treated as a
        // translated whole formation. Release; ordinary recovery owns the tick.
        if(state.groups.some((g,i)=>g.memberIds.some(id=>{
            const slot=state.slots.find(s=>s.id===id),root=state.slots.find(s=>s.id===g.anchorId),c=friends.find(c=>c.id===id);
            return c.x-anchors[i].x!==slot.x-root.x||c.y-anchors[i].y!==slot.y-root.y;
        })))return finish('formation-broken');
        const contact=state.groups.map(g=>g.memberIds.some(id=>{
            const c=friends.find(c=>c.id===id);return armed(c)&&fighters.some(e=>hit(c,e));
        }));
        if(contact.some(Boolean))return finish(contact.every(Boolean)?'contact-handoff':'contact-unsynchronized');
        const translation=targets=>{
            const moves=hold();
            for(let i=0;i<2;i++){
                const delta=direction(anchors[i],targets[i]);
                if(Math.abs(delta.x)>1||Math.abs(delta.y)>1)return null;
                for(const id of state.groups[i].memberIds){const c=friends.find(c=>c.id===id);
                    moves.set(id,delta.x||delta.y?sum(c,delta):null);}
            }
            return moves;
        };
        const translate=targets=>{
            const moves=translation(targets);
            if(!moves||!admit(moves))return null;
            for(let i=0;i<2;i++){
                work.supportProofs++;
                if(!secondaryStepSupport(friends,state.groups[i].memberIds,moves))return null;
                const future=state.groups[i].memberIds.map(id=>projected(friends.find(c=>c.id===id),moves.get(id)));
                const threats=fighters.filter(e=>future.some(c=>hit(e,c)));
                const peer=state.groups[1-i].memberIds.map(id=>projected(friends.find(c=>c.id===id),moves.get(id)));
                if(threats.length>future.filter(armed).length&&!peer.some(c=>threats.some(e=>hit(c,e))))return null;
            }
            return moves;
        };
        const front=Math.min(...fighters.map(c=>project(c,f)));
        if(state.phase==='approach'){
            const limit=state.compactSpan+2;
            const stagingAhead=Math.min(1,Math.max(0,Math.floor(front-project(centre,f)-14)));
            const separated=targets=>[anchors[0],targets[0]].some(a=>[anchors[1],targets[1]].some(b=>range(a,b)>limit));
            const advance=(reports,reason,detourGoals=null)=>{
                if(reports.some(r=>!r))return finish('approach-route-unavailable');
                if(detourGoals&&Math.abs(reports[0].length-reports[1].length)>twoWingLimits.arrivalSkew)return finish('detour-arrival-skew');
                let next=reports.map((r,i)=>r[0]??anchors[i]);
                if(detourGoals){
                    let best=null,tied=false;const seen=new Set();work.detourPairs=0;
                    for(const targets of [next,[next[0],anchors[1]],[anchors[0],next[1]]]){
                        const key=targets.map(cell).join('|');if(seen.has(key))continue;seen.add(key);work.detourPairs++;
                        if(targets.every((q,i)=>cell(q)===cell(anchors[i])))continue;
                        const moves=translation(targets);
                        if(!clearDestinations(moves)||separated(targets)||pressure(combat.map(c=>projected(c,moves.get(c.id)))))continue;
                        const remaining=reports.map((r,i)=>r.length-(cell(targets[i])===cell(anchors[i])?0:1));
                        const score=[Math.max(...remaining),remaining[0]+remaining[1]];
                        if(!best||compare(score,best.score)<0){best={targets,score};tied=false;}
                        else if(compare(score,best.score)===0)tied=true;
                    }
                    if(!best||tied)return finish('approach-step-unavailable');
                    next=best.targets;
                    next.forEach((q,i)=>{if(cell(q)===cell(anchors[i])&&reports[i].length)routes[routes.length-2+i][1]=20;});
                }
                if(staged&&!state.contactReformed&&next.some((q,i)=>project(direction(anchors[i],q),f)>stagingAhead))
                    return finish('staging-forward-step');
                const moves=translate(next);
                if(!moves||pressure(combat.map(c=>projected(c,moves.get(c.id)))))return finish('approach-step-unavailable');
                if(separated(next))return finish('approach-separation');
                state={...state,reason,...(detourGoals?{detourGoals}: {})};return emit(moves);
            };
            if(state.detourGoals){
                if(state.detourGoals.some(q=>forbidden.has(cell(q))))return finish('detour-goals-unavailable');
                if(anchors.every((a,i)=>cell(a)===cell(state.detourGoals[i])))state={...state,detourGoals:null};
                else return advance(anchors.map((a,i)=>path(a,state.detourGoals[i],state.groups[i],false,false,state.detourGoals[1-i])),
                    'approach-detouring',state.detourGoals);
            }
            const forwardGap=front-project(centre,f),lateralGap=project(enemy,p)+1-project(centre,p);
            // Overlap distant lateral alignment with one forward cell, keeping
            // a fourteen-cell front gap for contact preparation. Once compact,
            // retain these lanes; older modes keep their original approach.
            const align=Math.abs(lateralGap)>2&&(!staged||!state.contactReformed);
            if(staged&&!state.contactReformed?align:forwardGap>14||align){
                const sideways=align?Math.sign(lateralGap):0;
                const ahead=staged&&!state.contactReformed?stagingAhead:Math.min(sideways?1:8,Math.max(0,Math.floor(forwardGap-12)));
                const delta=sum(sum({x:0,y:0},f,ahead),p,sideways);
                const waypoints=anchors.map(a=>sum(a,delta));
                const joint=compact&&Math.abs(delta.x)===1&&Math.abs(delta.y)===1;
                const prepared=anchors.map((a,i)=>path(a,waypoints[i],state.groups[i],true,joint));
                if(prepared.some(r=>!r))return finish('approach-route-unavailable');
                let next,reports,coordinating=false;
                if(joint){
                    let best=null,tied=false;work.approachPairs=0;
                    for(const a of prepared[0].targets)for(const b of prepared[1].targets){
                        if(++work.approachPairs>twoWingLimits.approachPairs)return finish('planning-unavailable');
                        const targets=[a,b],candidate=translation(targets);
                        if(!clearDestinations(candidate)||separated(targets)||pressure(combat.map(c=>projected(c,candidate.get(c.id)))))continue;
                        const squared=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
                        const score=[anchors.reduce((n,a,i)=>n+squared(a,waypoints[i])-squared(targets[i],waypoints[i]),0),
                            targets.filter((q,i)=>cell(q)!==cell(anchors[i])).length];
                        if(score[0]<=0)continue;
                        if(!best||compare(score,best.score)>0){best={targets,score};tied=false;}
                        else if(compare(score,best.score)===0)tied=true;
                    }
                    if(!best||tied){
                        routes.forEach(row=>{row[1]=18;row[6]=null;row[7]=null;});
                        const ahead=Math.min(twoWingLimits.detourAhead,Math.max(0,Math.floor(forwardGap-12)));
                        if(staged&&!state.contactReformed||!prepared.some(r=>r.targets.length===1)||ahead<2)return finish('approach-step-unavailable');
                        // No local query has run. A boxed-in wing may need a
                        // first step away from its adjacent inward waypoint.
                        // Pin farther goals; validate fresh native reports each
                        // tick within the original preparation/query/lifetime caps.
                        const delta=sum(sum({x:0,y:0},f,ahead),p,sideways),goals=anchors.map(a=>sum(a,delta));
                        routes.forEach(row=>{row[1]=19;});
                        return advance(anchors.map((a,i)=>path(a,goals[i],state.groups[i],false,false,goals[1-i])),
                            'approach-detouring',goals);
                    }
                    next=best.targets;coordinating=next.some((q,i)=>cell(q)!==cell(waypoints[i]));
                    reports=prepared.map((r,i)=>r.query(next[i]));
                }else reports=prepared;
                return advance(reports,coordinating?'approach-coordinating':'approaching');
            }
            if(compact){
                if(!state.contactReformed&&!lanes){
                    if(fighters.some(e=>combat.some(c=>range(c,e)<=5)))return finish('assembly-pressure');
                    const slots=contactSlots(state,friends);
                    if(slots.some(s=>!point(s)||forbidden.has(cell(s))||read(s)!==0)||new Set(slots.map(cell)).size!==12)
                        return finish('contact-slots-unavailable');
                    state={...state,slots,phase:'reform',reason:'contact-reform-selected',cursor:0,stalls:[0,0],
                        reformDeadline:Math.min(state.deadline,tick+twoWingLimits.contactReform)};
                    if(!supported(new Map()))return finish('current-support-lost');
                    return emit(hold(),true);
                }
                // Keep acquired lanes. The lanes alternative retains its
                // gapped travel shape; older compact modes require reform.
                const world=(u,v)=>({x:f.x*u+p.x*v,y:f.y*u+p.y*v});
                state={...state,phase:'concentrated',reason:lanes?'lane-contact':'compact-contact',enemy:pos(enemy),
                    goals:anchors.map(a=>({control:world(front-(lanes?4:2),project(a,p))})),stalls:[0,0]};
            }else{
                const edge=fighters.filter(e=>project(e,f)<=front+2),low=Math.min(...edge.map(c=>project(c,p))),high=Math.max(...edge.map(c=>project(c,p)));
                const middle=(low+high)/2;
                const world=(u,v)=>({x:f.x*u+p.x*v,y:f.y*u+p.y*v});
                const goals=state.groups.map(g=>{
                    const side=g.side,v=side<0?low-1:high+1,contact=world(front-3,v);
                    return {contact,stage:sum(sum(contact,f,-3),p,side*2),control:world(front-3,(side<0?Math.floor(middle):Math.ceil(middle))+side*2)};
                });
                if(goals.some(g=>![g.stage,g.contact,g.control].every(point)))return finish('goals-unavailable');
                state={...state,phase:'routes',reason:'planning',enemy:pos(enemy),goals,prepared:null,stalls:[0,0]};
            }
        }
        if(state.enemy&&range(enemy,state.enemy)>2)return finish('enemy-frame-changed');
        if((staged||lanes)&&state.phase==='concentrated'){
            // Refresh only the observed front inside the original enemy frame.
            // Prepared lateral lanes, progress counters and clocks stay pinned.
            state={...state,goals:state.goals.map(g=>({control:sum(sum({x:0,y:0},f,front-(lanes?4:2)),p,project(g.control,p))}))};
        }
        if(state.phase==='routes'){
            if(pressure(combat))return finish('planning-pressure');
            if(!state.prepared){
                const prepared=state.groups.map((g,i)=>({stage:path(anchors[i],state.goals[i].stage,g),
                    commit:path(state.goals[i].stage,state.goals[i].contact,g)}));
                state={...state,prepared,reason:'planning'};return emit(hold(),true);
            }
            const controls=state.groups.map((g,i)=>path(anchors[i],state.goals[i].control,g));
            if(controls.some(r=>!r))return finish('control-route-unavailable');
            const r=state.prepared;
            const cachedClear=(i,points)=>{
                const g=state.groups[i],root=state.slots.find(s=>s.id===g.anchorId);
                const foreign=new Set(all.filter(c=>alive(c)&&!g.memberIds.includes(c.id)).map(cell));
                return points.every(anchor=>state.slots.filter(s=>g.memberIds.includes(s.id)).every(slot=>{
                    work.footprintCells++;const q={x:anchor.x+slot.x-root.x,y:anchor.y+slot.y-root.y};
                    return read(q)!==1&&!foreign.has(cell(q))&&!forbidden.has(cell(q));
                }));
            };
            const clear=r.every((g,i)=>g.stage&&g.commit&&cachedClear(i,[anchors[i],...g.stage,state.goals[i].stage,...g.commit]));
            const timing=r.map((g,i)=>[g.stage?.length??null,g.commit?.length??null,controls[i].length]);
            const rejected=!clear?'pincer-route-unavailable':Math.abs(r[0].stage.length-r[1].stage.length)>2?'staging-skew':
                Math.abs(r[0].stage.length+r[0].commit.length-r[1].stage.length-r[1].commit.length)>2?'arrival-skew':
                r.some((g,i)=>g.stage.length+g.commit.length-controls[i].length>4)?'detour-limit':null;
            const valid=rejected===null;
            state={...state,phase:context.mode==='pincer'&&valid?'stage':'concentrated',reason:context.mode==='pincer'&&valid?'pincer':context.mode==='concentrated'?'control-mode':rejected,
                timing,prepared:null,stalls:[0,0]};return emit(hold(),true);
        }
        if(state.phase==='stage'&&anchors.every((a,i)=>cell(a)===cell(state.goals[i].stage)))state={...state,phase:'commit',stalls:[0,0]};
        const goals=state.goals.map(g=>state.phase==='stage'?g.stage:state.phase==='commit'?g.contact:g.control);
        if(lanes&&Math.abs(range(anchors[0],goals[0])-range(anchors[1],goals[1]))>2)return finish('arrival-skew');
        // Pin each contact step to its acquired lane. A far endpoint alone
        // permits native guidance to drift sideways into the peer's corridor.
        let requested=lanes?goals.map((goal,i)=>sum(anchors[i],f,Math.sign(project(direction(anchors[i],goal),f)))):goals;
        if(lanes){
            // Measure forward reach on each fixed lane. A recent coherent
            // enemy step is guidance only; current contact/priority still wins.
            const gapTo=foes=>state.groups.map(g=>Math.min(...friends.filter(c=>g.memberIds.includes(c.id)&&armed(c)).flatMap(c=>{
                const radius=has(c,'ranged_attack')?3:1;
                return foes.map(e=>{
                    const d=direction(c,e),ahead=project(d,f);
                    return Math.abs(project(d,p))<=radius&&ahead>=-radius?Math.max(0,ahead-radius):Infinity;
                });
            })));
            const motion=state.enemyMotion,forecast=motion&&fighters.every(e=>point(sum(e,motion)))?fighters.map(e=>sum(e,motion)):null;
            let gaps=gapTo(forecast??fighters);
            if(forecast&&gaps.some(n=>!Number.isFinite(n)))gaps=gapTo(fighters);
            if(gaps.some(n=>!Number.isFinite(n)))return finish('goals-unavailable');
            const behind=Math.max(...gaps);
            requested=requested.map((q,i)=>gaps[i]<behind?anchors[i]:q);
        }
        const reports=state.groups.map((g,i)=>path(anchors[i],requested[i],g));
        if(reports.some(r=>!r))return finish('wing-route-unavailable');
        if(Math.abs(reports[0].length-reports[1].length)>2)return finish('arrival-skew');
        const targets=reports.map((r,i)=>r[0]??anchors[i]),moves=translate(targets);
        if(!moves)return finish('wing-step-unavailable');
        if(state.phase==='stage'&&pressure(combat.map(c=>projected(c,moves.get(c.id)))))return finish('staging-pressure');
        if(anchors.some((a,i)=>cell(a)===cell(targets[i])&&pressure(state.groups[i].memberIds.map(id=>friends.find(c=>c.id===id)))))
            return finish('waiting-under-fire');
        if(anchors.every((a,i)=>cell(a)===cell(goals[i])))return finish('contact-handoff');
        return emit(moves);
    }catch{return finish('planning-unavailable');}
}
