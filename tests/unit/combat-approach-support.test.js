// Generated observations only. No replay reader or simulated moveTo path.
import test from 'node:test';
import assert from 'node:assert/strict';
import {gateCombatApproaches, canPrepareCombatApproachSupport} from '../../src/tactics/combat-approach-support.js';
import {selectMovementPlan, budgetedApproachSupportHold} from '../../src/tactics/movement.js';
import {moveCreeps} from '../../src/arena/execute.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';

const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const point=c=>({x:c.x,y:c.y});
const cell=c=>`${c.x},${c.y}`;
function unit(id,x,y,types=['attack','move'],extra={}){
    return {id,x,y,my:true,hits:200,hitsMax:200,fatigue:0,returnCode:0,body:types.map(type=>({type,hits:100})),
        getRangeTo(p){return range(this,p);},...extra};
}
const approach=c=>({plan:{target:{x:c.x-2,y:c.y,id:'enemy'},reason:'combat-approach',outcome:'selected',
    targetKind:'creep',engagement:{id:'enemy',outsideTicks:0}},method:'moveTo'});
const healerRecord=(c,method='moveTo',target={x:c.x+1,y:c.y})=>({plan:{target,reason:'healer-pressure-retreat'},method});
function nearby(c){
    const out=[];for(let y=c.y-1;y<=c.y+1;y++)for(let x=c.x-1;x<=c.x+1;x++)
        if(x>=0&&y>=0&&x<100&&y<100)out.push({x,y});return out;
}
const held=(r,id='m')=>r.plans.get(id).plan.reason==='await-committed-healer';

test('Cartesian oracle: stay/all adjacent moveTo outcomes and one same healer witness',()=>{
    for(const origin of [{x:20,y:20},{x:0,y:0},{x:99,y:99}])
        for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){
            const m=unit('m',origin.x,origin.y),h=unit('h',origin.x+dx,origin.y+dy,['heal','move']);
            if(h.x<0||h.y<0||h.x>=100||h.y>=100)continue;
            for(const method of ['moveTo','move',null]){
                const target=method?{x:h.x+(h.x===99?-1:1),y:h.y}:null;
                const hp=method==='moveTo'?nearby(h):method==='move'?[point(h),target]:[point(h)];
                const mp=nearby(m),covers=p=>hp.every(q=>range(p,q)<=3);
                const expected=covers(m)&&!mp.every(covers);
                const prepared=new Map([['m',approach(m)],['h',healerRecord(h,method,target)]]);
                const before=JSON.stringify([...prepared]);
                const r=gateCombatApproaches([m,h],prepared);
                assert.equal(held(r),expected,JSON.stringify({origin,dx,dy,method}));
                assert.equal(JSON.stringify([...prepared]),before);
                assert(r.work.pairs<=1&&r.work.distances<=81&&r.work.points<=18);
            }
        }
});

test('one robust healer permits approach; unrelated or unknown healer orders cannot manufacture support',()=>{
    const m=unit('m',20,20),a=unit('a',23,20,['heal','move']),b=unit('b',21,20,['heal','move']);
    const prepared=new Map([['m',approach(m)],['a',healerRecord(a,null,null)],['b',healerRecord(b)]]);
    assert(!held(gateCombatApproaches([m,a,b],prepared)));
    prepared.get('b').method='unsupported';
    assert(held(gateCombatApproaches([m,a,b],prepared)));
    prepared.get('a').method='move';prepared.get('a').plan.target={x:30,y:30};
    assert(!held(gateCombatApproaches([m,a,b],prepared)));
    prepared.delete('a');assert(!held(gateCombatApproaches([m,a,b],prepared)));
});

test('full coverage cannot switch healer identity between possible outcomes',()=>{
    const m=unit('m',20,20),a=unit('a',17,20,['heal']),b=unit('b',23,20,['heal']);
    const prepared=new Map([['m',approach(m)],['a',healerRecord(a,null,null)],['b',healerRecord(b,null,null)]]);
    assert(nearby(m).every(p=>[a,b].some(h=>range(p,h)<=3)),'union covers all outcomes');
    assert(held(gateCombatApproaches([m,a,b],prepared)),'no single healer covers the full product');
});

test('role, ownership, fatigue, existing waits/rejoin and spent/invalid budgets bypass',()=>{
    const m=unit('m',20,20),h=unit('h',23,20,['heal']);
    for(const modify of [
        (m,r)=>{m.exists=false;},(m,r)=>{m.my=false;},(m,r)=>{m.hits=0;},(m,r)=>{m.fatigue=1;},
        (m,r)=>{m.body.push({type:'ranged_attack',hits:0});},(m,r)=>{m.body.push({type:'heal',hits:0});},
        (m,r)=>{m.body[0].hits=0;},(m,r)=>{m.body[1].hits=0;},
        (m,r)=>{r.objectiveOwned=true;},(m,r)=>{r.engagementOwned=true;},
        (m,r)=>{r.plan.reason='combat-in-range';},(m,r)=>{r.plan.reason='await-local-healer';},
        (m,r)=>{r.plan.engagement.rejoin={done:true};},
        ...[2,-1,1.5,NaN].map(n=>(m,r)=>{r.plan.engagement.supportWaitTicks=n;})
    ]){
        const actor=structuredClone({...m,getRangeTo:undefined}),r=approach(m);modify(actor,r);
        assert(!held(gateCombatApproaches([actor,h],new Map([['m',r],['h',healerRecord(h,null,null)]]))));
    }
    const prepared=new Map([['m',approach(m)],['h',healerRecord(h,null,null)]]);
    assert(!held(gateCombatApproaches([m,h],prepared,new Set(['m']))));
    assert(!held(gateCombatApproaches([m,h],prepared,new Set(['h']))));
    h.body.push({type:'attack',hits:0});assert(!held(gateCombatApproaches([m,h],prepared)));
});

test('bounded observation admission rejects malformed or oversized inputs',()=>{
    const m=unit('m',20,20),h=unit('h',23,20,['heal']);
    assert(canPrepareCombatApproachSupport([m,h],[]));
    for(const friends of [null,Array(15).fill(m),[m,m],[m,{...h,body:[null]}],
        [m,{...h,body:Array(51).fill({type:'heal',hits:100})}],[m,{...h,x:100}],
        [m,{...h,x:NaN}],[m,{...h,body:[{type:'heal',hits:NaN}]}]])
        assert.equal(canPrepareCombatApproachSupport(friends,[]),false);
    assert.equal(canPrepareCombatApproachSupport([m,h],Array(15).fill(m)),false);
    assert.equal(canPrepareCombatApproachSupport([m,h],[{...m,id:'h',my:false}]),false);
});

test('fourteen actors bound pair/product work without searches or terrain reads',()=>{
    // Deliberately coincident adversarial proof inputs, not a legal match layout.
    const friends=Array.from({length:14},(_,i)=>unit(String(i),i<7?20:22,20,i<7?['attack','move']:['heal','move']));
    const prepared=new Map(friends.map((c,i)=>[c.id,i<7?approach(c):healerRecord(c)]));
    const {work,plans}=gateCombatApproaches(friends,prepared);
    assert.equal(work.pairs,49);assert.equal(work.points,126);assert(work.distances<=3969);
    assert.equal([...plans.values()].filter(r=>r.plan.reason==='await-committed-healer').length,7);
});

const front='blade',medic='guardH2';
const semantic=r=>JSON.parse(JSON.stringify(r,(key,value)=>['sequence','recordId','decisionId','actionId'].includes(key)?undefined:value instanceof Map?[...value]:value));
const decision=(w,id)=>w.logs.find(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===id);
const movements=(w,id)=>w.calls.filter(c=>(!id||c.id===id)&&['move','moveTo'].includes(c.method));
function contact(w,{toward=false,pressure=true}={}){
    Object.assign(w.actor(front),{x:20,y:20});Object.assign(w.actor(medic),{x:22,y:20});
    Object.assign(w.actor('guardR0'),{x:21,y:21});Object.assign(w.actor('guardR1'),{x:21,y:22});
    Object.assign(w.actor('scout1'),{x:27,y:24});
    for(const [i,id]of ['medic','bow1','bow2','guardR2'].entries())Object.assign(w.actor(id),{x:50+i,y:50});
    w.enemies.forEach((c,i)=>Object.assign(c,{x:80+i%4,y:80+Math.floor(i/4)}));
    for(const [i,p,type]of [[0,{x:18,y:20},'attack'],[1,pressure?{x:20,y:23}:{x:17,y:19},'ranged_attack']])
        Object.assign(w.enemies[i],p,{body:[{type:'move',hits:100},{type,hits:100}],hits:200,hitsMax:200});
    const c=w.actor(front);c.hits-=10;c.body.find(p=>p.hits>10).hits-=10;
    const origin=point(w.actor(medic)),occupied=new Set(w.spacing.creeps.map(cell));
    const allowed=toward?'21,19':'23,19';
    w.spacing.terrainAt=(p,y)=>{p=typeof p==='number'?{x:p,y}:p;
        return pressure&&range(p,origin)===1&&cell(p)!==allowed&&!occupied.has(cell(p))?1:0;};
    w.distinct();
}
const world=(t,options={},config={})=>adoptionFlow(t,{opening:false,probe:false,adoption:false,approachSupport:true,
    configure:w=>contact(w,options),...config});
function frame(w,tick){
    for(const c of w.spacing.creeps)assert.equal(w.spacing.terrainAt(c.x,c.y),0);
    const before=JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body]));w.step(tick);
    assert.equal(JSON.stringify(w.spacing.creeps.map(c=>[c.id,c.x,c.y,c.hits,c.body])),before);
    assert.equal(w.requests.length,0);
    for(const c of w.myCreeps){assert(movements(w,c.id).length<=1);
        assert.equal(w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement'&&r.actorId===c.id).length,1);}
}
function observe(w,id,p){
    assert.equal(movements(w,id).length,1);assert.equal(range(w.actor(id),p),1);
    assert.equal(w.spacing.terrainAt(p),0);
    assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p)));
    Object.assign(w.actor(id),p);w.distinct();
}

test('real runtime switch gates only the approach; healer command/tactics stay identical',async t=>{
    const off=await world(t,{}, {approachSupport:false});frame(off,1);
    const calls=off.calls.filter(c=>c.id!==front),healerDecision=decision(off,medic);
    assert.equal(decision(off,front).reason,'combat-approach');
    const on=await world(t);frame(on,1);
    assert.equal(decision(on,front).reason,'await-committed-healer');assert.equal(movements(on,front).length,0);
    assert.deepEqual(on.calls.filter(c=>c.id!==front),calls);
    assert.deepEqual(semantic(decision(on,medic)),semantic(healerDecision));
    assert.equal(decision(on,medic).actions[0].method,'moveTo');
    assert(on.calls.some(c=>c.id===medic&&c.method==='rangedHeal'&&c.target===front));
});

test('stationary support and staged adjacent healer arrival admit useful progress',async t=>{
    const w=await world(t,{toward:true});frame(w,1);
    assert.equal(decision(w,front).reason,'await-committed-healer');
    assert.equal(decision(w,medic).reason,'healer-pressure-retreat');
    assert.deepEqual(point(decision(w,medic).actions[0].target),{x:21,y:19});
    observe(w,medic,{x:21,y:19});frame(w,2);
    assert.equal(decision(w,medic).reason,'injured-ally-in-range');
    assert.equal(decision(w,front).reason,'combat-approach');
    observe(w,front,{x:19,y:20});assert(range(w.actor(front),w.actor(medic))<=3);frame(w,3);
    assert.equal(decision(w,front).reason,'combat-in-range');
    assert(w.calls.some(c=>c.id===front&&c.method==='attack'));
    assert(w.calls.some(c=>c.id===medic&&c.method==='rangedHeal'&&c.target===front));
});

test('no observed progress spends exactly two pauses then releases without a new budget',async t=>{
    const w=await world(t),reasons=[];
    for(let tick=1;tick<=5;tick++){frame(w,tick);reasons.push(decision(w,front).reason);}
    assert.deepEqual(reasons,['await-committed-healer','await-committed-healer',...Array(3).fill('combat-approach')]);
    assert.equal(decision(w,medic).reason,'healer-pressure-retreat');
    frame(w,1);assert.equal(decision(w,front).reason,'await-committed-healer','match rewind resets original engagements');
});

test('existing local/contact waits share the gate budget across retarget, range and support arrival',()=>{
    const m=unit('m',20,20),h=unit('h',24,20,['heal','move']);
    const enemy=unit('enemy',18,20,['attack'],{my:false});
    const first=selectMovementPlan(m,[enemy],null,null,[m,h]);
    assert.equal(first.reason,'await-local-healer');assert.equal(first.engagement.supportWaitTicks,1);
    h.x=23;
    const second=selectMovementPlan(m,[enemy],null,first.engagement,[m,h]);
    // No ranged pressure => ordinary approach, gated using the same counter.
    const gate=gateCombatApproaches([m,h],new Map([['m',{plan:second,method:'moveTo'}],['h',healerRecord(h,null,null)]]));
    assert(held(gate));const spent=gate.plans.get('m').plan;
    assert.equal(spent.engagement.supportWaitTicks,2);
    enemy.id='retarget';
    const third=selectMovementPlan(m,[enemy],null,spent.engagement,[m,h]);
    assert.equal(budgetedApproachSupportHold(m,third),third);
    enemy.x=19;const inRange=selectMovementPlan(m,[enemy],null,third.engagement,[m,h]);
    assert.equal(inRange.reason,'combat-in-range');assert.equal(inRange.engagement.supportWaitTicks,2);
    h.x=21;enemy.x=18;const arrived=selectMovementPlan(m,[enemy],null,inRange.engagement,[m,h]);
    assert.equal(arrived.engagement.supportWaitTicks,2);
    assert.equal(selectMovementPlan(m,[],null,arrived.engagement,[m,h]).engagement,null);
});

test('current range-three plus opaque healer movement cannot certify a hold and keeps ordinary approach',async t=>{
    const w=await world(t,{pressure:false});Object.assign(w.actor(medic),{x:23,y:20});
    const scout=w.actor('scout1');Object.assign(scout,{x:27,y:20});scout.hits-=10;scout.body[0].hits-=10;
    frame(w,1);assert.equal(decision(w,medic).reason,'injured-ally-approach');
    assert.equal(decision(w,front).reason,'combat-approach');
});

function execute(friends,enemies,{enabled=true,escort=null,pair=null,objective=null,engagement=null,closing=null,
    entries=new Map(),terrainAt=()=>0}={}){
    const calls=[],decisions=[];for(const c of friends){
        c.moveTo=(p,...options)=>{calls.push([c.id,'moveTo',point(p),options]);return c.returnCode;};
        c.move=d=>{calls.push([c.id,'move',d]);return c.returnCode;};
    }
    moveCreeps(friends,enemies,{id:'flag',x:40,y:40},entries,new Map(),escort,null,
        {decision:d=>{decisions.push(d);return null;}},false,pair,{creeps:[...friends,...enemies],terrainAt},
        null,objective,'contest',closing,engagement,null,null,enabled);
    return {calls,decisions,entries};
}

test('objective/engagement-owned holds and steps, closing, escort and pair rejection retain priority',()=>{
    const scene=()=>{const m=unit('m',20,20),h=unit('h',23,20,['heal','move']);
        m.hits=190;return {friends:[m,h],enemies:[unit('e',18,20,['attack'],{my:false})]};};
    for(const opts of [
        {objective:new Map([['m',null],['h',{x:22,y:20}]])},
        {engagement:new Map([['m',{x:19,y:20}],['h',null]])},
        {closing:{healModifier:1}},
        {escort:{healerId:'h',allyId:'m',ally:{x:20,y:20},mode:'hold'}},
        {pair:{context:{leaderId:'m',followerId:'h'},moves:new Map([
            ['m',{target:{x:19,y:20},reason:'pair-leader'}],
            ['h',{target:{x:20,y:20},reason:'pair-follower',followsLeader:true}]])}}
    ]){
        const a=scene(),b=scene();a.friends[0].returnCode=b.friends[0].returnCode=-11;
        const on=execute(a.friends,a.enemies,{...opts,enabled:true}),off=execute(b.friends,b.enemies,{...opts,enabled:false});
        if(opts.closing){
            assert.deepEqual(on.calls.filter(c=>c[0]==='h'),off.calls.filter(c=>c[0]==='h'));
            assert.deepEqual(on.decisions.filter(c=>c.actorId==='h'),off.decisions.filter(c=>c.actorId==='h'));
        }else assert.deepEqual(semantic(on),semantic(off));
    }
});

test('preparation preserves retreat reservation/actor order for successful, rejected and unknown calls',()=>{
    for(const code of [0,-11,undefined]){
        const scene=()=>{
            const a=unit('a',20,20,['ranged_attack','move']),b=unit('b',21,20,['ranged_attack','move']);
            const enemy=unit('enemy',20,21,['attack','move'],{my:false});
            return {friends:[a,b],enemies:[enemy]};
        };
        const a=scene(),b=scene(),visitsA=[],visitsB=[];
        for(const c of [...a.friends,...b.friends])c.returnCode=code;
        const enabled=execute(a.friends,a.enemies,{terrainAt:p=>{visitsA.push(cell(p));return 0;}});
        const disabled=execute(b.friends,b.enemies,{enabled:false,terrainAt:p=>{visitsB.push(cell(p));return 0;}});
        assert.deepEqual(enabled,disabled);assert.deepEqual(visitsA,visitsB,'no second retreat scan');
        assert.equal(new Set(enabled.calls.map(c=>cell(c[2]))).size,2);
    }
});

test('real opening owners remain unchanged; invalid switch rejects before route work',async t=>{
    const off=await adoptionFlow(t,{probe:false,adoption:false,approachSupport:false});off.step(1);
    const expected={calls:off.calls,decisions:off.logs.filter(r=>r.type==='action-decision')};
    const on=await adoptionFlow(t,{probe:false,adoption:false,approachSupport:true});on.step(1);
    assert.deepEqual(semantic({calls:on.calls,decisions:on.logs.filter(r=>r.type==='action-decision')}),semantic(expected));
    assert(on.logs.some(r=>r.type==='action-decision'&&/capture-route|opening-centre/.test(r.reason)));
    const invalid=await adoptionFlow(t,{probe:false,adoption:false,approachSupport:'true'});invalid.step(1);
    assert.equal(invalid.requests.length,0);assert.notEqual(invalid.d?.phase,'active');
});


test('contact waits share the same allowance, and actor removal clears the engagement',()=>{
    const m=unit('m',20,20),h=unit('h',22,20,['heal','move']);
    const e=unit('e',18,20,['attack','move'],{my:false}),r=unit('r',20,23,['ranged_attack'],{my:false});
    const first=selectMovementPlan(m,[e,r],null,null,[m,h]);
    assert.equal(first.reason,'await-close-combat-support');assert.equal(first.engagement.supportWaitTicks,1);
    const cover=unit('cover',19,21,['ranged_attack','move']);
    const second=selectMovementPlan(m,[e,r],null,first.engagement,[m,h,cover]);
    const gated=gateCombatApproaches([m,h,cover],new Map([['m',{plan:second,method:'moveTo'}],['h',healerRecord(h)]]));
    assert.equal(gated.plans.get('m').plan.engagement.supportWaitTicks,2);
    const entries=new Map([['m',gated.plans.get('m').plan.engagement]]);
    execute([h],[e,r],{entries});assert(!entries.has('m'));
});

test('opening-off unknown switch stays disabled and preserves original decisions',async t=>{
    const off=await world(t,{}, {approachSupport:false});frame(off,1);
    const expected={calls:off.calls,decisions:off.logs.filter(r=>r.type==='action-decision')};
    const unknown=await world(t,{}, {approachSupport:'true'});frame(unknown,1);
    assert.deepEqual(semantic({calls:unknown.calls,decisions:unknown.logs.filter(r=>r.type==='action-decision')}),semantic(expected));
});
