// Disabled raid assault policy. Caller supplies
// a validated observation, exclusive movement ownership and terrain access.
import {planQuietAssembly, supportedGroupStep} from './group-travel-detour.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>`${p.x},${p.y}`;
const part=(c,type)=>c.body.filter(p=>p.type===type&&p.hits>0).length;
const live=c=>c.exists!==false&&c.hits>0;
const needsSupport=c=>c.hits<c.hitsMax||part(c,'attack')||part(c,'ranged_attack');
const nominal=(c,type)=>c.body.some(p=>p.type===type)&&!c.body.some(p=>['attack','ranged_attack','heal'].includes(p.type)&&p.type!==type);
const pure=(c,type)=>part(c,type)>0&&!c.body.some(p=>['attack','ranged_attack','heal'].includes(p.type)&&p.type!==type);
const order=(a,b)=>a.id.localeCompare(b.id);
const validGather=(g,frame)=>g===undefined||g&&typeof g==='object'&&
    Object.keys(g).length===3&&['x','y'].every(k=>Number.isInteger(g[k])&&g[k]>=0&&g[k]<100)&&
    typeof g.done==='boolean'&&(g.done||frame?.[0]?.x===g.x&&frame?.[0]?.y===g.y&&frame?.[0]?.next===null);
export const assaultLimits=Object.freeze({lifetime:48, withdrawal:5, neighbours:40, supportPairs:256, cells:49, nodes:49, edges:392});

// Separate five-member state; never widen the established quartet schema.
export function validAssaultState(s,tick,roster,flags){
    if(s==null)return true;
    if(s.phase==='finished')return typeof s.reason==='string'&&s.reason.length>0&&s.reason.length<=64;
    const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<100&&p.y<100;
    return ['active','withdraw'].includes(s.phase)&&s.lastTick===tick&&Number.isInteger(s.started)&&s.started>=1&&s.started<=tick&&
        Array.isArray(s.ids)&&s.ids.length===5&&new Set(s.ids).size===5&&Array.from(s.ids).every(id=>roster.includes(id))&&
        flags.some(f=>f.id===s.flagId&&f.scorePerTick===4)&&typeof s.binding==='string'&&s.binding.length<=2048&&
        Number.isInteger(s.healParts)&&s.healParts>=1&&s.healParts<=50&&
        Array.isArray(s.frame)&&s.frame.length===5&&Array.from(s.frame).every((p,i)=>p?.id===s.ids[i]&&point(p)&&
            (p.next===null||point(p.next)&&range(p,p.next)===1))&&
        validGather(s.gather,s.frame)&&(s.phase==='active'?tick-s.started<assaultLimits.lifetime:
            typeof s.reason==='string'&&s.reason.length>0&&s.reason.length<=64&&Number.isInteger(s.withdrawStarted)&&
            s.withdrawStarted>=s.started&&s.withdrawStarted<=tick&&s.withdrawStarted<=s.started+assaultLimits.lifetime&&
            s.withdrawUntil===Math.min(s.withdrawStarted+assaultLimits.withdrawal,2001)&&tick<s.withdrawUntil);
}

export function planConcentratedAssault(o, previous=null, {read}) {
    const work={neighbours:0,supportPairs:0,cells:0,nodes:0,edges:0};
    const none=reason=>({state:{phase:'finished',reason},moves:new Map(),focus:null,work});
    if(previous?.phase==='finished')return none(previous.reason);
    if(!Number.isInteger(o.tick)||o.tick<1||o.tick>2000||o.myCreeps.length>14||o.enemies.length>14)return none('input-bound');
    const friends=o.myCreeps.filter(live), foes=o.enemies.filter(live);
    const income=[true,false].map(my=>o.flags.filter(f=>f.my===my).reduce((n,f)=>n+f.scorePerTick,0));
    const power=(my,capture=null)=>{
        const n=type=>o.flags.filter(f=>(f===capture?true:f.my)===my&&f.effectType===type).length;
        return {attack:1-.2*n('eff_attack_modifier'),ranged:1-.2*n('eff_ranged_attack_modifier'),
            heal:1-.25*n('eff_heal_modifier'),damage:1+.1*n('eff_damage_taken_modifier')};
    };
    const mine=power(true),theirs=power(false);
    const exposure=p=>foes.reduce((n,e)=>{
        const d=range(p,e),step=part(e,'move')?1:0;
        return n+(d<=1+step?part(e,'attack')*30*theirs.attack:0)*mine.damage+
            (d<=3+step?part(e,'ranged_attack')*10*theirs.ranged:0)*mine.damage;
    },0);
    const margin=p=>Math.min(Infinity,...foes.filter(e=>part(e,'attack')||part(e,'ranged_attack')).map(e=>
        range(p,e)-(part(e,'ranged_attack')?3:1)-(part(e,'move')?1:0)));
    const closed=g=>!friends.some(c=>needsSupport(c)&&range(c,g[0])<=3&&!g.includes(c));
    const strength=(g,flag)=>{
        const opposition=foes.filter(e=>range(e,flag)<=12||g.some(c=>range(c,e)<=6));
        return [null,flag].map(capture=>{
            const a=power(true,capture),b=power(false,capture);
            const outgoing=g.slice(1).reduce((n,c)=>n+part(c,'attack')*30*a.attack*b.damage,0);
            const incoming=opposition.reduce((n,c)=>n+(part(c,'attack')*30*b.attack+part(c,'ranged_attack')*10*b.ranged)*a.damage,0);
            const healing=opposition.reduce((n,c)=>n+part(c,'heal')*12*b.heal,0);
            return {outgoing,threshold:1.25*(incoming+healing)};
        });
    };
    let group,flag;
    if(previous){
        if(!['active','withdraw'].includes(previous.phase)||previous.lastTick!==o.tick-1||!Array.isArray(previous.ids)||previous.ids.length!==5||
            new Set(previous.ids).size!==5||!Number.isInteger(previous.started)||previous.started<1||previous.started>previous.lastTick||
            !Number.isInteger(previous.healParts)||previous.healParts<1||previous.healParts>50||
            !validGather(previous.gather,previous.frame))return none('state-binding');
        if(previous.phase==='withdraw'&&(!Number.isInteger(previous.withdrawStarted)||previous.withdrawStarted<previous.started||
            previous.withdrawStarted>previous.lastTick||previous.withdrawUntil!==Math.min(previous.withdrawStarted+assaultLimits.withdrawal,2001)||
            previous.lastTick>=previous.withdrawUntil))return none('state-binding');
        group=previous.ids.map(id=>friends.find(c=>c.id===id));flag=o.flags.find(f=>f.id===previous.flagId);
    }else{
        if(income[0]>=income[1])return none('no-deficit');
        const melee=friends.filter(c=>pure(c,'attack')&&part(c,'move')&&c.hits===c.hitsMax&&!c.fatigue).sort(order);
        if(melee.length!==4)return none('force-unavailable');
        const choices=[];
        for(const h of friends.filter(c=>pure(c,'heal')&&part(c,'move')&&c.hits===c.hitsMax&&!c.fatigue)){
            const g=[h,...melee];
            if(!closed(g)||g.some(c=>margin(c)<8)||melee.some(c=>range(c,h)>24))continue;
            const assembled=melee.every(c=>range(c,h)<=3);
            // Keep nearby established assembly only when it borrows no weapon
            // currently supported by a different functioning healer.
            if(!assembled&&melee.some(c=>friends.some(other=>other!==h&&part(other,'heal')&&range(c,other)<=3)))continue;
            for(const f of o.flags.filter(f=>f.my===false&&f.scorePerTick===4)){
                if(!assembled&&range(h,f)>24)continue;
                const assembly=Math.max(0,...melee.map(c=>range(c,h)-3));
                if(assembly+range(h,f)+2>=Math.min(assaultLimits.lifetime,2000-o.tick))continue;
                if(strength(g,f).some(s=>s.outgoing<=s.threshold))continue;
                choices.push({group:g,flag:f,assembled,cost:assembly+range(h,f)});
            }
        }
        choices.sort((a,b)=>Number(b.assembled)-Number(a.assembled)||a.cost-b.cost||order(a.flag,b.flag)||order(a.group[0],b.group[0]));
        if(!choices.length)return none('no-concentration');
        ({group,flag}=choices[0]);
        // Quiet preparation owns no assault attempt or lifetime.
        if(range(group[0],flag)>24)
            return {...none('preparation-required'),preparation:{ids:group.map(c=>c.id),flagId:flag.id}};
    }
    if(!flag||flag.scorePerTick!==4||group.some(c=>!c||!live(c))||!nominal(group[0],'heal')||
        group.slice(1).some(c=>!nominal(c,'attack')))return none('capability-or-support');
    // Bind static flag geometry by ID without reordering the tactical observation.
    const binding=JSON.stringify(o.flags.map(f=>[f.id,f.x,f.y,f.effectType,f.scorePerTick])
        .sort(([a],[b])=>a<b?-1:a>b?1:0));
    if(previous&&(previous.binding!==binding||!Array.isArray(previous.frame)||previous.frame.length!==5||
        group.some((c,i)=>{const a=previous.frame[i];return !a||a.id!==c.id||
            cell(c)!==cell(a)&&(!a.next||cell(c)!==cell(a.next));})))return none('observation-binding');
    const started=previous?.started??o.tick;
    const state={phase:'active',started,lastTick:o.tick,ids:group.map(c=>c.id),flagId:flag.id,binding,
        healParts:previous?.healParts??part(group[0],'heal'),
        ...(previous?.gather?{gather:{...previous.gather}}:{})};
    const bundle=(moves,focus,phase,work)=>({state:{...state,frame:group.map(c=>({id:c.id,x:c.x,y:c.y,next:moves.get(c.id)??null}))},moves,focus,phase,work});
    const assembled=group.slice(1).every(c=>range(c,group[0])<=3);
    const withdraw=reason=>{
        if(group.every(c=>margin(c)>=8))return none(previous?.phase==='withdraw'?'withdrawal-clear':reason);
        // A lost current link or dead healer cannot be certified by future steps.
        // Explicit failure hands off, never masquerades as supported withdrawal.
        if(!assembled||!part(group[0],'heal'))return none('withdrawal-support-unavailable');
        const withdrawStarted=previous?.phase==='withdraw'?previous.withdrawStarted:o.tick;
        const withdrawUntil=Math.min(withdrawStarted+assaultLimits.withdrawal,2001);
        if(o.tick>=withdrawUntil)return none('withdrawal-deadline');
        Object.assign(state,{phase:'withdraw',reason,withdrawStarted,withdrawUntil});
        if(state.gather)state.gather.done=true;
        const healer=group[0],moves=new Map(group.map(c=>[c.id,null]));
        const occupied=new Set(o.creeps.filter(live).map(cell)),reserved=new Set();
        const heldHealer=!closed(group);
        const incoming=(p,e)=>{
            const d=range(p,e),step=part(e,'move')?1:0;
            return (d<=1+step?part(e,'attack')*30*theirs.attack:0)+(d<=3+step?part(e,'ranged_attack')*10*theirs.ranged:0);
        };
        const bands=(actor,next)=>group.slice(1).filter(c=>c.hits<c.hitsMax).every(c=>{
            const limit=range(c,healer)<=1?1:3;
            return [c,c===actor?next:moves.get(c.id)??c].every(p=>
                [healer,healer===actor?next:moves.get(healer.id)??healer].every(h=>range(p,h)<=limit));
        });
        for(const c of group.slice().sort((a,b)=>margin(a)-margin(b)||order(a,b))){
            if(c.fatigue||!part(c,'move')||c===healer&&heldHealer)continue;
            const beforeMargin=margin(c),beforeExposure=exposure(c);let best=null;
            for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
                work.neighbours++;const p={x:c.x+dx,y:c.y+dy};
                if(p.x<0||p.y<0||p.x>99||p.y>99||occupied.has(cell(p))||reserved.has(cell(p))||read(p)!==0)continue;
                const afterMargin=margin(p),afterExposure=exposure(p);
                if(afterMargin<beforeMargin||afterExposure>beforeExposure||
                    afterMargin===beforeMargin&&afterExposure===beforeExposure||
                    foes.some(e=>incoming(p,e)>0&&incoming(c,e)===0)||!bands(c,p)||
                    !supportedGroupStep(c,p,group,moves,work))continue;
                if(!best||afterExposure<best.exposure||afterExposure===best.exposure&&afterMargin>best.margin)
                    best={p,exposure:afterExposure,margin:afterMargin};
            }
            if(best){moves.set(c.id,best.p);reserved.add(cell(best.p));}
        }
        return {...bundle(moves,null,'withdraw',work),withdrawal:[...moves.values()].some(Boolean)?'progress':'blocked'};
    };
    if(previous?.phase==='withdraw')return withdraw(previous.reason);
    if(group.some(c=>!part(c,'move'))||!pure(group[0],'heal')||group.slice(1).some(c=>!pure(c,'attack'))||!closed(group))
        return withdraw('capability-or-support');
    if(part(group[0],'heal')<state.healParts)return withdraw('healing-capacity');
    if(o.tick-started>=assaultLimits.lifetime)return withdraw('deadline');
    if(flag.my===true)return withdraw('capture-observed');
    if(strength(group,flag).some(s=>s.outgoing<=s.threshold))return withdraw('strength');
    // Do not credit unissued/failed healing as HP. This only preserves a two-
    // volley reserve under current envelopes, not survival against future pursuit.
    if(group.some(c=>c.hits<=2*exposure(c)))return withdraw('health-reserve');
    if(!assembled&&group.some(c=>margin(c)<8))return withdraw('assembly-pressure');
    const focus=foes.filter(e=>range(e,flag)<=12&&(part(e,'attack')||part(e,'ranged_attack')||part(e,'heal')))
        .sort((a,b)=>Number(!!part(b,'attack'))-Number(!!part(a,'attack'))||range(a,flag)-range(b,flag)||order(a,b))[0]??null;
    if(!assembled){
        const p=planQuietAssembly(o,group,{read});
        return bundle(p.moves,null,'assemble',p.work);
    }
    const moves=new Map(group.map(c=>[c.id,null])), occupied=new Set(o.creeps.filter(live).map(cell)), reserved=new Set();
    const target=focus??flag,healer=group[0];
    // An observed stalled approach may have a rear weapon sealing every safe
    // healer step. Gather within CURRENT support before trying pursuit again.
    // The position latch allows one attempt per observed healer position: a
    // later greedy weapon stretch cannot repeatedly undo/restart this gather.
    const priorGather=previous?.gather,sameGather=priorGather&&cell(priorGather)===cell(healer);
    const quietGather=!healer.fatigue&&range(healer,target)>4&&group.every(c=>c.hits===c.hitsMax&&margin(c)>=8);
    const compact=group.slice(1).every(c=>range(c,healer)<=2);
    const gather=quietGather&&!compact&&
        (sameGather&&!priorGather.done||(!sameGather&&previous?.frame.every(p=>p.next===null)));
    // Do not immediately stretch the weapons back out before the healer can
    // use the clearance they created. Failed healer arrivals retain these holds
    // until actual displacement or a fresh safety/lifecycle guard changes them.
    const handoff=quietGather&&sameGather&&compact;
    if(gather)state.gather={x:healer.x,y:healer.y,done:false};
    else if(priorGather&&!priorGather.done)state.gather={...priorGather,done:true};
    // A stationary front must not seal the fourth weapon behind it. One tiny
    // reverse field stays within CURRENT healer support. Member cells are
    // endpoints only: the estimate never routes through an assumed vacancy.
    let contactDistances=null;
    if(gather||focus&&range(healer,focus)<=4){
        const open=new Map(),queue=[];contactDistances=new Map();
        for(let y=Math.max(0,healer.y-3);y<=Math.min(99,healer.y+3);y++)
            for(let x=Math.max(0,healer.x-3);x<=Math.min(99,healer.x+3);x++){
                work.cells++;const p={x,y},k=cell(p);
                if(read(p)!==0||occupied.has(k)||gather&&margin(p)<8)continue;open.set(k,p);
                if(gather?range(p,healer)<=2:range(p,focus)===1){contactDistances.set(k,0);queue.push(p);}
            }
        const members=new Set(group.slice(1).map(cell));
        for(let i=0;i<queue.length;i++){
            work.nodes++;const p=queue[i],d=contactDistances.get(cell(p));
            for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
                work.edges++;const q={x:p.x+dx,y:p.y+dy},k=cell(q);
                if(contactDistances.has(k)||range(q,healer)>3)continue;
                if(open.has(k)){contactDistances.set(k,d+1);queue.push(q);}
                else if(members.has(k))contactDistances.set(k,d+1);
            }
        }
    }
    for(const c of [...group.slice(1),healer]){
        if(c.fatigue||gather&&(c===healer||range(c,healer)<=2)||handoff&&c!==healer)continue;
        const desired=c===healer?(focus?3:1):focus?1:0;
        const aim=gather?healer:target;
        const distance=p=>Math.max(0,range(p,target)-desired);
        // Diagonal range3 support can expose only three contact cells. While a
        // weapon is still outside contact, align laterally along the same ring
        // with strict Manhattan progress instead of treating range3 as done.
        const align=c===healer&&focus&&range(healer,focus)===3&&group.slice(1).some(m=>range(m,focus)>1);
        if(!distance(c)&&!align)continue;
        const field= c!==healer ? contactDistances : null;
        if(field&&!field.has(cell(c)))continue;
        const current=[field?field.get(cell(c)):distance(c),Math.abs(c.x-aim.x)+Math.abs(c.y-aim.y)];
        let best=null;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
            work.neighbours++;const p={x:c.x+dx,y:c.y+dy};
            if(field&&!field.has(cell(p)))continue;
            const score=[field?field.get(cell(p)):distance(p),Math.abs(p.x-aim.x)+Math.abs(p.y-aim.y)];
            if(p.x<0||p.y<0||p.x>99||p.y>99||occupied.has(cell(p))||reserved.has(cell(p))||read(p)!==0||
                score[0]>current[0]||score[0]===current[0]&&(gather||score[1]>=current[1])||c.hits<=2*exposure(p)||
                c===healer&&foes.some(e=>part(e,'attack')&&range(p,e)<=1+(part(e,'move')?1:0))||
                align&&(range(p,focus)!==3||exposure(p)>exposure(healer)||group.slice(1).some(m=>
                    m.hits<m.hitsMax&&range(m,healer)<=1&&[m,moves.get(m.id)??m].some(q=>
                        [healer,p].some(h=>range(q,h)>1))))||
                !supportedGroupStep(c,p,group,moves,work))continue;
            if(!best||score[0]<best.score[0]||score[0]===best.score[0]&&score[1]<best.score[1])best={p,score};
        }
        if(best){moves.set(c.id,best.p);reserved.add(cell(best.p));}
    }
    return bundle(moves,focus?{target:focus,participants:group.slice(1)}:null,gather?'approach-gather':'approach',work);
}
