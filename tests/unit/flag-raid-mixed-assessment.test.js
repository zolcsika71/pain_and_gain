// Generated assessment only. Supplied positions/outcomes, no HP or Arena engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {groupReadiness,groupReadinessLimits} from '../fixtures/group-engagement-candidate.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {selectHealingDecision} from '../../src/tactics/healing.js';
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=c=>`${c.x},${c.y}`,point=c=>({x:c.x,y:c.y});
const count=(c,k)=>c.body.filter(p=>p.type===k&&p.hits>0).length;
const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
const assault=['guardH1','guardM0','guardM1','guardM2','bow1','bow2'];
const reserve=['guardH2','medic','blade','guardR0','guardR1','guardR2'];
function world({mirror=false}={}){
    const w=presetFixture();w.friends=w.myCreeps;
    w.groups=[{memberIds:assault.slice()},{memberIds:reserve.slice()}];
    const xy={guardH1:[20,30],guardM0:[22,29],guardM1:[22,30],guardM2:[22,31],bow1:[21,28],bow2:[21,32],
        guardH2:[10,65],medic:[10,66],blade:[11,65],guardR0:[11,66],guardR1:[9,65],guardR2:[9,66],scout1:[5,5],scout2:[6,5]};
    for(const c of w.friends)[c.x,c.y]=xy[c.id];
    // One supplied full four-unit garrison, not an opponent-specific roster.
    w.enemies=[w.enemies.find(c=>count(c,'attack')), ...w.enemies.filter(c=>count(c,'ranged_attack')).slice(0,2),w.enemies.find(c=>count(c,'heal'))];
    const epos=[[24,30],[25,29],[25,31],[26,30]];
    w.enemies.forEach((c,i)=>[c.x,c.y]=epos[i]);
    w.flags.forEach((f,i)=>Object.assign(f,{x:70+i,y:10,my:f.scorePerTick===3,exists:true}));
    if(mirror)for(const c of [...w.friends,...w.enemies,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    for(const c of [...w.friends,...w.enemies])c.getRangeTo=function(p){return range(this,p);};
    w.actor=id=>w.friends.find(c=>c.id===id);w.direction=mirror?-1:1;
    assert.equal(new Set([...w.friends,...w.enemies].map(cell)).size,18);
    return w;
}
const proposals=w=>new Map([...assault,...reserve].map(id=>[id,assault.includes(id)?{x:w.actor(id).x+w.direction,y:w.actor(id).y}:null]));
const orders=m=>new Map([...m].map(([id,p])=>[id,{method:p?'move':null,plan:{target:p}}]));
function assess(w,m=null){
    const before=JSON.stringify([w.friends,w.enemies,w.flags,w.groups]);const r=groupReadiness(w,m&&orders(m));
    assert.equal(JSON.stringify([w.friends,w.enemies,w.flags,w.groups]),before);assert.equal(r.status,'assessed');
    for(const [k,v]of Object.entries(r.work))assert(v<=groupReadinessLimits[k]);
    assert.equal(r.runtimeAdmitted,false);return r;
}
const assaultNominal=r=>r.current.ownFire.rows.filter(x=>assault.includes(x.id)).reduce((n,c)=>n+c.power,0);
// Independent opportunity arithmetic for supplied positions; not a damage resolver.
function opportunities(w,at){
    const guns=assault.map(w.actor).filter(c=>count(c,'attack')||count(c,'ranged_attack'));
    const fire=guns.reduce((n,c)=>n+(w.enemies.some(e=>range(at(c),e)<=(count(c,'attack')?1:3))?
        (count(c,'attack')*30+count(c,'ranged_attack')*10)*.6*1.1:0),0);
    const incoming=w.enemies.reduce((n,e)=>n+(guns.concat(w.actor(assault[0])).some(c=>range(e,at(c))<=(count(e,'attack')?1:3))?
        count(e,'attack')*30+count(e,'ranged_attack')*10:0),0);
    const h=w.actor(assault[0]),heal=guns.some(c=>range(at(h),at(c))<=1)?72:guns.some(c=>range(at(h),at(c))<=3)?24:0;
    return {fire,incoming,heal};
}
for(const mirror of [false,true])test(`mixed recovery nominal advantage is not current melee participation mirror=${mirror}`,()=>{
    const w=world({mirror}),r=assess(w);
    close(assaultNominal(r),554.4);assert(554.4>1.25*(360+36));
    close(r.current.ownFire.lower,79.2);close(r.current.enemyFire.upper,120);assert(r.supportProved);
    const h=r.current.ownHealingOpportunity.rows.find(x=>x.id===assault[0]);assert.equal(h.lower,24);
    assert.equal(r.choice,'regroup-participation');
});
for(const mirror of [false,true])test(`mixed recovery all64 approach outcomes preserve access without guaranteeing fire advantage mirror=${mirror}`,t=>{
    const w=world({mirror}),moves=proposals(w),r=assess(w,moves),occupied=new Set([...w.friends,...w.enemies].map(cell));
    assert(r.supportProved);assert.equal(new Set([...moves.values()].filter(Boolean).map(cell)).size,6);
    for(const [id,p]of moves)if(p){assert.equal(range(w.actor(id),p),1);assert(!occupied.has(cell(p)));}
    const values=[];
    for(let mask=0;mask<64;mask++){
        const subset=new Map([...moves].map(([id,p])=>[id,assault.includes(id)&&mask&(1<<assault.indexOf(id))?p:null]));
        assert(secondaryStepSupport(w.friends,assault,subset));
        const at=c=>subset.get(c.id)??c,positions=w.friends.map(c=>cell(at(c)));assert.equal(new Set(positions).size,14);
        values.push(opportunities(w,at));
    }
    close(Math.min(...values.map(x=>x.fire)),79.2);close(Math.max(...values.map(x=>x.fire)),554.4);
    assert.equal(Math.min(...values.map(x=>x.incoming)),120);assert.equal(Math.max(...values.map(x=>x.incoming)),360);
    assert.equal(Math.min(...values.map(x=>x.heal)),24);assert.equal(Math.max(...values.map(x=>x.heal)),72);
    assert(values.some(x=>x.fire<x.incoming));
    close(r.bounds.ownFire.lower,79.2);close(r.bounds.ownFire.upper,554.4);close(r.bounds.enemyFire.upper,360);
    t.diagnostic(JSON.stringify({outcomes:64,fire:[79.2,554.4],enemyFire:[120,360],assaultHealingOpportunity:[24,72],engineResolved:false}));
});
test('mixed recovery one successful melee arrival exposes it before the other melee can contribute',()=>{
    const w=world(),m=proposals(w),front=w.actor('guardM1');
    const at=c=>c.id===front.id?m.get(c.id):c,r=opportunities(w,at);
    close(r.fire,237.6);assert.equal(r.incoming,360);assert.equal(r.heal,24);
    assert(secondaryStepSupport(w.friends,assault,new Map(assault.map(id=>[id,id===front.id?m.get(id):null]))));
    assert(r.fire<r.incoming); // Support access alone must not be called combat advantage.
});
test('mixed recovery observed full arrival permits participation but enemy retreat removes it again',()=>{
    const w=world();for(const [id,p]of proposals(w))if(p)Object.assign(w.actor(id),p);
    let r=assess(w);close(r.current.ownFire.lower,554.4);close(r.current.enemyFire.upper,360);
    assert.equal(r.current.ownFire.rows.filter(x=>assault.includes(x.id)&&x.certainTargets.length).length,5);
    // No claim about these supplied moves succeeding or attacks resolving.
    for(const e of w.enemies)e.x++;
    r=assess(w);close(r.current.ownFire.lower,79.2);close(r.current.enemyFire.upper,120);
    assert.equal(r.runtimeAdmitted,false);
});
test('mixed recovery one healer selects one injured ally instead of providing five simultaneous heals',()=>{
    const w=world();for(const [id,p]of proposals(w))if(p)Object.assign(w.actor(id),p);
    const h=w.actor(assault[0]),injured=assault.slice(1).map(w.actor);for(const c of injured)c.hits-=100;
    const r=assess(w),row=r.current.ownHealingOpportunity.rows.find(x=>x.id===h.id);assert.equal(row.witnesses.length,5);assert.equal(row.lower,24);
    const decision=selectHealingDecision(h,injured);assert.equal(decision.action.method,'rangedHeal');assert(injured.includes(decision.action.target));
    assert(!Array.isArray(decision.action));assert.equal(injured.reduce((n,c)=>n+c.hitsMax-c.hits,0),500);
    assert.equal(h.hits,h.hitsMax); // No healing/HP outcome is simulated.
});
test('mixed recovery support proof alone does not authorize a wall reservation or occupied destination',()=>{
    const w=world(),m=proposals(w),target=m.get('guardM1');assert(secondaryStepSupport(w.friends,assault,m));
    const reserved=new Set([cell(target)]),terrain=p=>cell(p)===cell(target)?1:0;
    assert(reserved.has(cell(target)));assert.equal(terrain(target),1);
    // Same positional certificate still passes: the future movement planner
    // must separately check terrain, reservations and current occupancy.
    Object.assign(w.actor('scout1'),target);assert(secondaryStepSupport(w.friends,assault,m));
    assert(w.friends.some(c=>cell(c)===cell(target)));
});

// Supplied three-stage sequence; not a controller, timer or resolved battle.
import {planGroupReform} from '../fixtures/group-engagement-candidate.js';
const stageMoves=(w,stage)=>new Map([...assault,...reserve].map(id=>[id,
    (stage===1?['guardH1','bow1','bow2']:stage===2?['guardM0','guardM1','guardM2']:['guardH1']).includes(id)?
        {x:w.actor(id).x+w.direction,y:w.actor(id).y}:null]));
function legalStage(w,m,{terrain=()=>0,reserved=new Set()}={}){
    const occupied=new Set([...w.friends,...w.enemies].map(cell)),destinations=new Set();
    for(const [id,p]of m)if(p){
        if(range(w.actor(id),p)!==1||p.x<0||p.x>=100||p.y<0||p.y>=100||terrain(p)!==0||
            reserved.has(cell(p))||occupied.has(cell(p))||destinations.has(cell(p)))return false;
        destinations.add(cell(p));
    }
    return secondaryStepSupport(w.friends,assault,m);
}
const observeStage=(w,m)=>{for(const [id,p]of m)if(p)Object.assign(w.actor(id),p);};
for(const mirror of [false,true])test(`contact sequence healer-ranged first then melee then healer is geometrically feasible mirror=${mirror}`,t=>{
    const w=world({mirror}),fire=[],healing=[];let checked=0;
    for(const stage of [1,2,3]){
        const moves=stageMoves(w,stage);assert(legalStage(w,moves));
        for(let mask=0;mask<64;mask++){
            const subset=new Map([...moves].map(([id,p])=>[id,assault.includes(id)&&mask&(1<<assault.indexOf(id))?p:null]));
            assert(legalStage(w,subset));checked++;
            const at=c=>subset.get(c.id)??c;assert.equal(new Set(w.friends.map(c=>cell(at(c)))).size,14);
        }
        // Explicit full-arrival observation only, never inferred from a call.
        observeStage(w,moves);const r=assess(w);fire.push(r.current.ownFire.lower);
        healing.push(r.current.ownHealingOpportunity.rows.find(x=>x.id===assault[0]).lower);
    }
    close(fire[0],79.2);close(fire[1],554.4);close(fire[2],554.4);
    assert.deepEqual(healing,[72,24,72]);assert.equal(checked,192);
    t.diagnostic(JSON.stringify({stages:3,moveStayChecks:checked,fire,healing,engineResolved:false}));
});
test('contact sequence cannot advance the healer into a merely proposed vacancy or ignore a reservation',()=>{
    const w=world();observeStage(w,stageMoves(w,1));const melee=stageMoves(w,2),healer=stageMoves(w,3);
    assert(legalStage(w,melee));assert(!legalStage(w,healer));
    const combined=new Map([...melee].map(([id,p])=>[id,healer.get(id)??p]));assert(!legalStage(w,combined));
    // Repeated commands/no displacement do not make the cell empty.
    assert(!legalStage(w,healer));observeStage(w,melee);assert(legalStage(w,healer));
    const target=healer.get('guardH1');assert(!legalStage(w,healer,{reserved:new Set([cell(target)])}));
    assert(!legalStage(w,healer,{terrain:p=>cell(p)===cell(target)?1:0}));
});
test('contact sequence group direct healing opportunity overstates capacity on the exposed partial-arrival front',()=>{
    const w=world();observeStage(w,stageMoves(w,1));const m=stageMoves(w,2),front=w.actor('guardM1');Object.assign(front,m.get(front.id));front.hits-=100;
    const r=assess(w),h=w.actor('guardH1');assert.equal(r.current.ownHealingOpportunity.rows.find(x=>x.id===h.id).lower,72);
    const selected=selectHealingDecision(h,[front]);assert.equal(selected.action.target,front);assert.equal(selected.action.method,'rangedHeal');
    assert.equal(count(h,'heal')*4,24);assert.equal(range(h,front),2);
    close(r.current.ownFire.lower,237.6);close(r.current.enemyFire.upper,360);
});
test('contact sequence enemy step can expose a front before its own melee arrival',()=>{
    const w=world();observeStage(w,stageMoves(w,1));const front=w.actor('guardM1'),foe=w.enemies.find(c=>count(c,'attack'));
    assert.equal(range(front,foe),2);
    const next={x:foe.x-1,y:foe.y};assert(![...w.friends,...w.enemies].some(c=>cell(c)===cell(next)));
    Object.assign(foe,next);const r=assess(w);
    close(r.current.enemyFire.upper,360);assert.equal(range(front,foe),1);
    // Friendly destinations were supported, but enemies were never pinned.
    assert(r.supportProved);assert.equal(r.runtimeAdmitted,false);
});
function twoHealerFront(){
    const w=world(),active=['guardH1','medic','guardM0','guardM1','guardM2','bow1'];
    w.groups=[{memberIds:active},{memberIds:reserve.filter(id=>id!=='medic').concat('bow2')}];
    const xy={guardH1:[22,28],medic:[22,30],guardM0:[21,28],guardM1:[23,29],guardM2:[21,30],bow1:[21,29],bow2:[10,66]};
    for(const [id,[x,y]]of Object.entries(xy))Object.assign(w.actor(id),{x,y});
    assert.equal(new Set([...w.friends,...w.enemies].map(cell)).size,18);return w;
}
test('contact sequence two available healers can select the same exposed front but do not establish acquisition',()=>{
    const w=twoHealerFront(),front=w.actor('guardM1');front.hits-=200;const r=assess(w),ids=w.groups[0].memberIds;
    close(r.current.ownFire.rows.filter(x=>ids.includes(x.id)).reduce((n,c)=>n+c.power,0),514.8);
    const decisions=['guardH1','medic'].map(id=>selectHealingDecision(w.actor(id),[front]));
    assert(decisions.every(d=>d.action.method==='heal'&&d.action.target===front));
    assert.equal(['guardH1','medic'].reduce((n,id)=>n+count(w.actor(id),'heal')*12,0),144);
    assert(r.supportProved);assert.equal(r.runtimeAdmitted,false);assert.equal(front.hitsMax-front.hits,200);
});
test('contact sequence competing healer injury removes the apparent two-healer front coverage',()=>{
    const w=twoHealerFront(),front=w.actor('guardM1'),healers=['guardH1','medic'].map(w.actor);front.hits-=200;
    for(const h of healers)h.hits-=200;const damaged=[front,...healers];
    const decisions=healers.map(h=>selectHealingDecision(h,damaged));assert(decisions.every((d,i)=>d.action.target===healers[i]));
    assert(assess(w).supportProved);assert.equal(decisions.filter(d=>d.action.target===front).length,0);
});
test('contact sequence existing serial reform refuses this pressured approach and remains released',()=>{
    const w=world();Object.assign(w,{tick:1,terrainAt:()=>0,ownedIds:[],reservedCells:new Set(),slots:new Map([...assault,...reserve].map(id=>[id,point(w.actor(id))]))});
    const r=planGroupReform(w);assert.equal(r.phase,'released');assert.equal(r.reason,'pressure-before-formation');assert.equal(r.moves,null);
    for(const e of w.enemies)e.x+=30;w.tick++;
    const later=planGroupReform(w,r.state);assert.equal(later.phase,'released');assert.equal(later.reason,'pressure-before-formation');
});

import {assessContactAdmission,contactAdmissionLimits} from '../fixtures/contact-admission-candidate.js';
const holdOrders=w=>new Map(w.groups.flatMap(g=>g.memberIds).map(id=>[id,null]));
function admission(w,m=holdOrders(w)){
    const before=JSON.stringify([w.friends,w.enemies,w.flags,w.groups,[...m]]),r=assessContactAdmission(w,m);
    assert.equal(JSON.stringify([w.friends,w.enemies,w.flags,w.groups,[...m]]),before);
    assert.equal(r.runtimeAdmitted,false);for(const [k,n]of Object.entries(r.work))assert(n<=contactAdmissionLimits[k]);return r;
}
function coveredContact(){
    const w=world(),xy={guardH1:[22,30],guardM0:[21,29],guardM1:[23,30],guardM2:[21,31],bow1:[20,29],bow2:[20,31]};
    for(const [id,[x,y]]of Object.entries(xy))Object.assign(w.actor(id),{x,y});
    const e=w.enemies[0];e.body=[{type:'attack',hits:100}];e.hits=e.hitsMax=100;w.enemies=[e];
    w.actor('guardM1').hits-=100;return w;
}
test('contact admission permits only the additional screen for observed allocated coverage without new exposure',()=>{
    const w=coveredContact(),m=holdOrders(w);m.set('guardM1',{x:23,y:31});const r=admission(w,m);
    assert(r.screenPass);assert.equal(r.reason,'screen-passed');assert(r.currentFire>0);
    const front=r.rows.find(x=>x.id==='guardM1');assert.deepEqual([front.currentIncoming,front.selectedHealingNow,front.nextIncomingUpper,front.futureHealingCredit],[30,72,30,0]);
    assert(!('moves' in r));
});
test('contact admission rejects unsupported current front exposure despite aggregate healing opportunity',()=>{
    const w=world();observeStage(w,stageMoves(w,1));const m=stageMoves(w,2);Object.assign(w.actor('guardM1'),m.get('guardM1'));w.actor('guardM1').hits-=100;
    const r=admission(w),front=r.rows.find(x=>x.id==='guardM1');assert(!r.screenPass);assert.equal(r.reason,'uncovered-current-exposure');
    assert.equal(front.currentIncoming,360);assert.equal(front.selectedHealingNow,24);assert.equal(front.uncoveredNow,336);
});
test('contact admission enemy mobility exposes a previously unthreatened healer and vetoes a static pass',()=>{
    const w=coveredContact();assert(admission(w).screenPass);w.enemies[0].body.push({type:'move',hits:100});w.enemies[0].hits=w.enemies[0].hitsMax=200;
    const r=admission(w),h=r.rows.find(x=>x.id==='guardH1');assert.equal(r.reason,'possible-exposure-increase');
    assert.equal(h.currentIncoming,0);assert.equal(h.nextIncomingUpper,30);assert.equal(h.futureHealingCredit,0);
});
test('contact admission selected healing follows actual self-injury diversion instead of group capacity',()=>{
    const w=twoHealerFront(),front=w.actor('guardM1');front.hits-=200;const baseline=admission(w);
    assert.equal(baseline.rows.find(x=>x.id===front.id).selectedHealingNow,144);
    for(const id of ['guardH1','medic'])w.actor(id).hits-=200;
    const diverted=admission(w);assert.equal(diverted.rows.find(x=>x.id===front.id).selectedHealingNow,0);assert(!diverted.screenPass);
    assert(diverted.healing.filter(x=>['guardH1','medic'].includes(x.healerId)).every(x=>x.targetId===x.healerId));
});
test('contact admission caps overlapping nominal healing by observed missing HP and applies flag penalties',()=>{
    const shared=twoHealerFront();shared.actor('guardM1').hits-=100;const overlap=admission(shared);
    assert.equal(overlap.healing.filter(x=>x.targetId==='guardM1').reduce((n,x)=>n+x.nominalCapacity,0),144);
    assert.equal(overlap.rows.find(x=>x.id==='guardM1').selectedHealingNow,100);
    const w=coveredContact(),front=w.actor('guardM1');front.hits=front.hitsMax-10;let r=admission(w);
    assert.equal(r.rows.find(x=>x.id===front.id).selectedHealingNow,10);assert(!r.screenPass);
    front.hits=front.hitsMax-100;for(const f of w.flags)if(f.effectType==='eff_heal_modifier')f.my=true;
    r=admission(w);assert.equal(r.rows.find(x=>x.id===front.id).selectedHealingNow,36);assert(r.screenPass);
    for(const p of w.actor('guardH1').body)if(p.type==='heal')p.hits=0;
    assert.equal(admission(w).reason,'support-unproved');
});
test('contact admission does not invent healing on healthy units or use future arrival to enable current fire',()=>{
    const w=coveredContact();w.actor('guardM1').hits=w.actor('guardM1').hitsMax;const r=admission(w);
    assert.equal(r.healing.length,0);assert.equal(r.reason,'uncovered-current-exposure');
    const quiet=world();for(const e of quiet.enemies)e.x+=30;assert.equal(admission(quiet,stageMoves(quiet,1)).reason,'no-current-fire');
});
test('contact admission handles all64 partial approach observations without granting current or future healing to peers',()=>{
    for(let mask=0;mask<64;mask++){
        const w=world(),m=proposals(w);for(let i=0;i<6;i++)if(mask&(1<<i))Object.assign(w.actor(assault[i]),m.get(assault[i]));
        const r=admission(w);assert.equal(r.status,'assessed');assert(!r.screenPass);assert(r.rows.every(x=>x.selectedHealingNow===0&&x.futureHealingCredit===0));
    }
});
test('contact admission declines missing extra opaque occupied fatigued and malformed orders',()=>{
    for(const kind of ['missing','extra','opaque','occupied','fatigue','jump','undefined','bad-world']){
        const w=coveredContact(),m=holdOrders(w);m.set('guardM1',{x:23,y:31});
        if(kind==='missing')m.delete('medic');if(kind==='extra')m.set('outsider',null);
        if(kind==='opaque')m.set('guardM1',{method:'moveTo',target:{x:24,y:30}});
        if(kind==='occupied')m.set('guardM1',point(w.actor('guardH1')));
        if(kind==='fatigue')w.actor('guardM1').fatigue=1;if(kind==='jump')m.set('guardM1',{x:30,y:30});
        if(kind==='undefined')m.set('guardM1',undefined);if(kind==='bad-world')w.groups=null;
        const r=admission(w,m);assert.equal(r.status,'unavailable',kind);assert(!r.screenPass);
    }
});
test('contact admission maximum roster and direct orders stay inside explicit evaluation ceilings',()=>{
    const w=world();
    for(const [j,g]of w.groups.entries()){
        const x=j?12:22,y=j?65:30,xy=[[x,y],[x-2,y],[x+2,y],[x-2,y+2],[x,y+2],[x+2,y+2]];
        g.memberIds.forEach((id,i)=>Object.assign(w.actor(id),{x:xy[i][0],y:xy[i][1]}));
    }
    const prototype=w.enemies[1];w.enemies=Array.from({length:14},(_,i)=>({...prototype,id:`bound-${i}`,x:60+i%7,y:50+Math.floor(i/7),
        body:[{type:'move',hits:100},...Array.from({length:6},()=>({type:'ranged_attack',hits:100}))],hits:700,hitsMax:700}));
    const m=new Map(w.groups.flatMap(g=>g.memberIds).map(id=>[id,{x:w.actor(id).x+1,y:w.actor(id).y}])),r=admission(w,m);
    assert.equal(r.status,'assessed');assert.equal(r.work.exposureChecks,504);assert.equal(r.work.healingSelections,3);
    for(const [k,n]of Object.entries(r.readinessWork))assert(n<=groupReadinessLimits[k]);
    assert.equal(r.reason,'no-current-fire');
});

// Supplied observations, not simulated damage/healing or executed movement.
test('contact progress two ranged arrivals increase current participation under unchanged covered contact',()=>{
    const w=coveredContact(),fire=[admission(w).currentFire];
    for(const [id,p]of [['bow1',{x:21,y:28}],['bow2',{x:21,y:32}]]){
        const m=holdOrders(w);m.set(id,p);assert(legalStage(w,m));
        const pending=admission(w,m);assert(pending.screenPass);
        close(pending.currentFire,fire.at(-1)); // Intent cannot create current fire.
        assert(admission(w).screenPass); // Supplied non-displacement remains covered.
        Object.assign(w.actor(id),p);
        const arrived=admission(w);assert(arrived.screenPass);fire.push(arrived.currentFire);
        close(fire.at(-1)-fire.at(-2),39.6);
    }
    close(fire[2]-fire[0],79.2);assert.equal(w.enemies[0].hits,100);
});
test('contact progress fresh healer injury invalidates yesterday coverage without caching a pass',()=>{
    const w=coveredContact();assert(admission(w).screenPass);
    w.actor('guardH1').hits-=100;
    const damaged=admission(w);assert.equal(damaged.reason,'uncovered-current-exposure');
    assert.equal(damaged.healing.find(x=>x.healerId==='guardH1').targetId,'guardH1');
    assert.equal(damaged.rows.find(x=>x.id==='guardM1').selectedHealingNow,0);
    // A distinct supplied recovery observation, not a resolved healing claim.
    w.actor('guardH1').hits=w.actor('guardH1').hitsMax;assert(admission(w).screenPass);
});
test('contact progress fresh enemy mobility and observed advance each invalidate covered contact',()=>{
    const w=coveredContact();assert(admission(w).screenPass);
    const enemy=w.enemies[0];enemy.body.push({type:'move',hits:100});enemy.hits=enemy.hitsMax=200;
    assert.equal(admission(w).reason,'possible-exposure-increase');
    Object.assign(enemy,{x:23,y:29});
    const advanced=admission(w);assert.equal(advanced.reason,'uncovered-current-exposure');
    const healer=advanced.rows.find(x=>x.id==='guardH1');assert.equal(healer.currentIncoming,30);assert.equal(healer.selectedHealingNow,0);
});
test('contact progress entry veto cannot serve as withdrawal permission even for a legal exposure reducing step',()=>{
    const w=coveredContact(),front=w.actor('guardM1');front.hits=front.hitsMax;
    const m=holdOrders(w);m.set(front.id,{x:22,y:31});assert(legalStage(w,m));
    const before=admission(w,m);assert.equal(before.reason,'uncovered-current-exposure');
    assert.equal(before.rows.find(x=>x.id===front.id).nextIncomingUpper,30); // Includes failure to move.
    Object.assign(front,m.get(front.id));
    const observed=admission(w);assert.equal(observed.rows.find(x=>x.id===front.id).currentIncoming,0);
    assert.equal(observed.reason,'no-current-fire');assert(!observed.screenPass);
    // No withdrawal order is produced; existing escape logic must remain independent.
    assert(!('moves' in before));assert(!('moves' in observed));
});

// Full-roster concentration alternative: arithmetic only, no new entry gate.
// The existing zero-uncovered-exposure veto remains unchanged and still rejects.
const frontGuns=['bow1','bow2','guardR0','guardR1','guardR2'];
function concentratedFront(mirror=false){
    const w=world();
    w.groups=[{memberIds:['guardH1','medic','guardM0','guardM1','bow1','bow2']},
        {memberIds:['guardH2','blade','guardM2','guardR0','guardR1','guardR2']}];
    const xy={guardH1:[21,29],medic:[21,31],guardH2:[21,30],guardM0:[20,28],guardM1:[20,29],blade:[20,31],guardM2:[20,32]};
    frontGuns.forEach((id,i)=>xy[id]=[22,28+i]);
    for(const [id,[x,y]]of Object.entries(xy))Object.assign(w.actor(id),{x,y});
    [[27,30],[26,29],[26,31],[27,29]].forEach(([x,y],i)=>Object.assign(w.enemies[i],{x,y}));
    w.flags.forEach(f=>f.my=f.scorePerTick===3);
    if(mirror)for(const c of [...w.friends,...w.enemies,...w.flags])Object.assign(c,{x:99-c.x,y:99-c.y});
    w.direction=mirror?-1:1;
    assert.equal(new Set([...w.friends,...w.enemies].map(cell)).size,18);return w;
}
const frontMoves=w=>new Map(w.groups.flatMap(g=>g.memberIds).map(id=>[id,frontGuns.includes(id)?{x:w.actor(id).x+w.direction,y:w.actor(id).y}:null]));
function frontEnvelope(w,m=holdOrders(w)){
    const a=admission(w,m),r=assess(w,m);assert.equal(a.status,'assessed');
    // Sum two distinct nominal attack opportunities: current positions, then
    // own move/stay plus one enemy step. No current/future healing is credited.
    // This is not a damage resolver or permission to trade HP in runtime.
    const rows=a.rows.map(row=>{const c=w.actor(row.id);return {...row,
        hpFloor:Math.ceil(c.hitsMax*.8),remainingBound:c.hits-row.currentIncoming-row.nextIncomingUpper};});
    const withinHeadroom=rows.every(row=>row.remainingBound>=row.hpFloor);
    return {a,rows,withinHeadroom,fire:r.current.ownFire.lower,incoming:r.current.enemyFire.upper,
        enemyHealing:r.current.enemyHealingOpportunity.totalUpper,support:r.supportProved};
}
for(const mirror of [false,true])test(`concentrated front distinguishes available fire from nominal strength before arrival mirror=${mirror}`,()=>{
    const w=concentratedFront(mirror),m=frontMoves(w),before=frontEnvelope(w,m);
    assert.equal(before.fire,0);assert(before.withinHeadroom);assert(before.support);assert(!before.a.screenPass);
    for(const [id,p]of m)if(p)Object.assign(w.actor(id),p);
    const after=frontEnvelope(w);close(after.fire,198);close(after.incoming,120);close(after.enemyHealing,36);
    assert(after.fire>after.incoming+after.enemyHealing);assert(after.withinHeadroom);
    assert.equal(after.a.reason,'uncovered-current-exposure');assert.equal(after.a.runtimeAdmitted,false);
    assert(after.rows.every(r=>r.futureHealingCredit===0&&r.selectedHealingNow===0));
});
for(const mirror of [false,true])test(`concentrated front enumerates all32 partial arrivals without assuming five guns fire mirror=${mirror}`,t=>{
    let advantage=0;const fire=[];
    for(let mask=0;mask<32;mask++){
        const w=concentratedFront(mirror),m=frontMoves(w);for(let i=0;i<5;i++)if(mask&(1<<i))Object.assign(w.actor(frontGuns[i]),m.get(frontGuns[i]));
        const r=frontEnvelope(w);assert(r.support);assert(r.withinHeadroom);assert(!r.a.screenPass);
        const arrived=frontGuns.filter((_,i)=>mask&(1<<i)).length;close(r.fire,arrived*39.6);
        if(r.fire>r.incoming+r.enemyHealing)advantage++;fire.push(r.fire);
        assert.equal(new Set(w.friends.map(cell)).size,14);
    }
    assert.equal(advantage,6);close(Math.min(...fire),0);close(Math.max(...fire),198);
    t.diagnostic(JSON.stringify({mirror,outcomes:32,nominalAdvantageOutcomes:advantage,fire:[0,198],runtimeAdmitted:false}));
});
test('concentrated front healthy exposure headroom is exactly bounded and fresh injury invalidates it',()=>{
    const w=concentratedFront();for(const [id,p]of frontMoves(w))if(p)Object.assign(w.actor(id),p);
    const r=frontEnvelope(w),front=r.rows.find(r=>r.id==='guardR0');
    assert.deepEqual([front.currentIncoming,front.nextIncomingUpper,front.remainingBound,front.hpFloor],[120,120,960,960]);
    w.actor('guardR0').hits--;assert(!frontEnvelope(w).withinHeadroom);
});
test('concentrated front advancing melee and extra ranged reinforcement each exceed the same headroom',()=>{
    for(const kind of ['melee','ranged']){
        const w=concentratedFront();for(const [id,p]of frontMoves(w))if(p)Object.assign(w.actor(id),p);
        if(kind==='melee'){
            w.enemies[0].x--;assert(frontEnvelope(w).withinHeadroom); // Still outside next-step melee range.
            w.enemies[0].x--; // A second adjacent observation brings next-step contact into range.
        }
        else{const e=structuredClone({...w.enemies[1],getRangeTo:undefined});Object.assign(e,{id:'reinforcement',x:26,y:30,getRangeTo(p){return range(this,p);}});w.enemies.push(e);}
        const r=frontEnvelope(w);assert(!r.withinHeadroom);assert(!r.a.screenPass);
    }
});
test('concentrated front cannot credit healer arrival before the guns vacate its cells',()=>{
    const w=concentratedFront(),healers=['guardH1','guardH2','medic'];
    const advance=()=>new Map(w.groups.flatMap(g=>g.memberIds).map(id=>[id,healers.includes(id)?{x:w.actor(id).x+1,y:w.actor(id).y}:null]));
    assert.equal(admission(w,advance()).reason,'step-unavailable');
    for(const [id,p]of frontMoves(w))if(p)Object.assign(w.actor(id),p);
    const m=advance();assert.equal(admission(w,m).status,'assessed');
    const front=w.actor('guardR0');front.hits-=200;
    assert.equal(admission(w,m).rows.find(r=>r.id===front.id).selectedHealingNow,72);
    for(const [id,p]of m)if(p)Object.assign(w.actor(id),p);
    assert.equal(admission(w).rows.find(r=>r.id===front.id).selectedHealingNow,200);
    assert.equal(front.hits,front.hitsMax-200); // No healing outcome applied.
});
test('concentrated front two-opportunity headroom cannot be refreshed without observed recovery',()=>{
    const w=concentratedFront();for(const [id,p]of frontMoves(w))if(p)Object.assign(w.actor(id),p);
    const first=frontEnvelope(w);assert(first.withinHeadroom);
    const c=w.actor('guardR0');c.hits-=120; // Supplied injury, not a resolved attack.
    const injured=frontEnvelope(w);assert(!injured.withinHeadroom);
    assert(injured.rows.find(r=>r.id===c.id).selectedHealingNow>0);
    assert.equal(c.hits,c.hitsMax-120); // A selected heal has not restored HP.
    c.hits=c.hitsMax;assert(frontEnvelope(w).withinHeadroom); // Separate supplied recovery.
});
test('concentrated front actual healing allocation covers some but not every split-fire observation',t=>{
    let uncovered=0,worst=0;
    for(let a=0;a<5;a++)for(let b=0;b<5;b++){
        const w=concentratedFront();for(const [id,p]of frontMoves(w))if(p)Object.assign(w.actor(id),p);
        for(const id of ['guardH1','guardH2','medic'])w.actor(id).x++;
        // Two supplied 60-point injury allocations. No combat/HP resolver is
        // used to predict which actor an opponent attacks or who survives.
        w.actor(frontGuns[a]).hits-=60;w.actor(frontGuns[b]).hits-=60;
        const damaged=w.friends.filter(c=>c.hits<c.hitsMax),allocated=new Map();
        for(const id of ['guardH1','guardH2','medic']){
            const h=w.actor(id),action=selectHealingDecision(h,damaged).action;assert(action);
            const capacity=count(h,'heal')*(action.method==='heal'?12:4);
            allocated.set(action.target.id,(allocated.get(action.target.id)??0)+capacity);
        }
        const useful=damaged.reduce((n,c)=>n+Math.min(c.hitsMax-c.hits,allocated.get(c.id)??0),0);
        assert(useful<=120);if(useful<120)uncovered++;worst=Math.max(worst,120-useful);
        // Independent at-most27 combinations of current legal heal targets.
        // This establishes available allocation, never commands or healing.
        const hs=['guardH1','guardH2','medic'].map(w.actor),options=hs.map(h=>[null,...damaged.filter(c=>range(h,c)<=3)]);
        let best=0,choices=0;
        for(const x of options[0])for(const y of options[1])for(const z of options[2]){
            const capacities=new Map();[x,y,z].forEach((target,i)=>{if(target)capacities.set(target.id,
                (capacities.get(target.id)??0)+count(hs[i],'heal')*(range(hs[i],target)<=1?12:4));});
            best=Math.max(best,damaged.reduce((n,c)=>n+Math.min(c.hitsMax-c.hits,capacities.get(c.id)??0),0));choices++;
        }
        assert(choices<=27);assert.equal(best,120);
        assert.equal(damaged.reduce((n,c)=>n+c.hitsMax-c.hits,0),120);
    }
    assert.equal(uncovered,6);assert.equal(worst,60);
    t.diagnostic(JSON.stringify({suppliedInjuryAllocations:25,allocationsWithUncoveredInjury:uncovered,worstUncoveredInjury:worst,healingResolved:false}));
});
