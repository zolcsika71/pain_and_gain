// Whole-preset invented geometry. No replay input, damage resolver or engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {groupReadiness,compactContactSlots,planGroupReform,groupReformLimits,groupReadinessLimits} from '../fixtures/group-engagement-candidate.js';
import {openingWorld} from '../fixtures/opening-secondary-generated-world.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
const point=c=>({x:c.x,y:c.y}),cell=c=>`${c.x},${c.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const has=(c,k)=>c.body.some(p=>p.type===k&&p.hits>0),count=(c,k)=>c.body.filter(p=>p.type===k&&p.hits>0).length;
const groups=[{id:'A',anchorId:'guardH1',memberIds:['guardH1','guardM0','guardM1','guardR0','guardR1','guardR2']},
    {id:'B',anchorId:'guardH2',memberIds:['guardH2','medic','guardM2','blade','bow1','bow2']}];
const ids=groups.flatMap(g=>g.memberIds);
const original={guardH1:[20,30],guardM0:[22,28],guardM1:[22,30],guardR0:[18,28],guardR1:[20,28],guardR2:[18,30],
    guardH2:[20,36],medic:[18,36],guardM2:[22,34],blade:[22,36],bow1:[18,34],bow2:[20,34],scout1:[15,30],scout2:[15,36]};
function placeEnemies(w,contact){
    const positions={attack:[[22,29],[22,31],[22,35],[22,37]],ranged_attack:[[24,28],[24,30],[24,32],[24,34],[24,36]],heal:[[26,30],[26,33],[26,36]],scout:[[28,31],[28,35]]};
    for(const role of Object.keys(positions)){
        const list=w.enemies.filter(c=>role==='scout'?c.body.every(p=>p.type==='move'):has(c,role));
        list.forEach((c,i)=>Object.assign(c,{x:positions[role][i][0]+(contact?0:15),y:positions[role][i][1]}));
    }
}
function arrange(w,{compact=false,contact=false,owned=false,injured=false,layout='original'}={}){
    for(const c of w.myCreeps)Object.assign(c,{x:original[c.id][0],y:original[c.id][1]});
    w.flags.forEach((f,i)=>Object.assign(f,{exists:true,my:undefined,x:70+i,y:10}));
    if(owned)w.flags.find(f=>f.effectType==='eff_ranged_attack_modifier').my=true;
    w.friends=w.myCreeps;w.groups=groups.map(g=>({...g,memberIds:[...g.memberIds]}));w.terrainAt=()=>0;w.spacing.terrainAt=w.terrainAt;
    placeEnemies(w,false);w.slots=compactContactSlots(w,layout);assert(w.slots);
    if(compact)for(const c of w.friends)if(w.slots.has(c.id))Object.assign(c,w.slots.get(c.id));
    placeEnemies(w,contact);w.tick=1;w.ownedIds=[];w.reservedCells=new Set();
    if(injured)for(const c of w.friends.filter(c=>has(c,'attack'))){
        for(const p of c.body.filter(p=>p.type==='move').slice(0,2))p.hits=0;c.hits-=200;
    }
    w.distinct();return w;
}
const world=options=>arrange(openingWorld(),options);
const orders=w=>new Map(w.logs.filter(d=>d.type==='action-decision'&&d.channel==='movement'&&ids.includes(d.actorId)).map(d=>{
    const a=d.actions[0];return [d.actorId,{method:a?.method??null,plan:{target:a?.target??null}}];}));
const directOrders=moves=>new Map([...moves].map(([id,p])=>[id,{method:p?'move':null,plan:{target:p}}]));
function assess(w,previous=null){
    const snapshot=()=>JSON.stringify([w.friends,w.enemies,w.groups,w.flags,w.ownedIds,[...w.reservedCells],[...w.slots],previous]);
    const before=snapshot();const r=planGroupReform(w,previous);assert.equal(snapshot(),before);
    assert(r.work.cells<=96&&r.work.terrainReads<=96&&r.work.supportProofs<=194);
    if(r.moves){
        assert.equal(r.moves.size,12);assert.equal([...r.moves.values()].filter(Boolean).length,1);
        for(const g of w.groups)assert(secondaryStepSupport(w.friends,g.memberIds,r.moves));
        const occupied=new Set([...w.friends,...w.enemies].filter(c=>c.hits>0).map(cell));
        for(const [id,p]of r.moves)if(p){assert.equal(range(w.actor(id),p),1);assert.equal(w.terrainAt(p),0);assert(!occupied.has(cell(p)));assert(!w.reservedCells.has(cell(p)));}
    }
    return r;
}
function supply(w,r,apply=true){
    if(apply)for(const [id,p]of r.moves??[])if(p)Object.assign(w.actor(id),p);
    w.distinct();w.tick++;
}

test('existing gapped first-contact posture loses firing participation; compact posture exposes all nine weapons',t=>{
    const a=groupReadiness(world({contact:true})),b=groupReadiness(world({compact:true,contact:true}));
    assert.equal(a.current.ownFire.ready,6);assert.equal(b.current.ownFire.ready,9);
    assert.equal(a.current.ownHealingOpportunity.directLower,0);assert.equal(b.current.ownHealingOpportunity.directLower,216);
    assert.equal(a.current.ownFire.lower,1080);assert.equal(b.current.ownFire.lower,1260);
    assert.equal(a.choice,'regroup-participation');assert.equal(b.choice,'commit-candidate');
    t.diagnostic(JSON.stringify({gapped:{ready:a.current.ownFire.ready,fire:a.current.ownFire.lower,direct:a.current.ownHealingOpportunity.directLower},
        compact:{ready:b.current.ownFire.ready,fire:b.current.ownFire.lower,direct:b.current.ownHealingOpportunity.directLower}}));
});

test('all4096 independent translation outcomes retain support and fall inside separately enumerated opportunity bounds',t=>{
    const w=world({contact:true}),moves=new Map(ids.map(id=>[id,{x:w.actor(id).x+1,y:w.actor(id).y}]));
    const profile=groupReadiness(w,directOrders(moves));assert.equal(profile.status,'assessed');assert(profile.supportProved);
    const weapons=w.friends.filter(c=>has(c,'attack')||has(c,'ranged_attack')),healers=w.friends.filter(c=>has(c,'heal'));
    const enemyWeapons=w.enemies.filter(c=>has(c,'attack')||has(c,'ranged_attack')),enemyArmy=w.enemies.filter(c=>!c.body.every(p=>p.type==='move'));
    const extrema={ownFire:[Infinity,-Infinity],enemyFire:[Infinity,-Infinity],heal:[Infinity,-Infinity]};
    for(let mask=0;mask<4096;mask++){
        const subset=new Map(ids.map((id,i)=>[id,mask&(1<<i)?moves.get(id):null]));
        for(const g of w.groups)assert(secondaryStepSupport(w.friends,g.memberIds,subset));
        const actual=c=>subset.get(c.id)??c,power=c=>count(c,'attack')*30+count(c,'ranged_attack')*10;
        const fire=(sources,targets,atSource,atTarget)=>sources.reduce((n,c)=>n+(targets.some(e=>range(atSource(c),atTarget(e))<=(has(c,'attack')?1:3))?power(c):0),0);
        const ownFire=fire(weapons,enemyArmy,actual,c=>c),enemyFire=fire(enemyWeapons,weapons.concat(healers),c=>c,actual);
        const heal=healers.reduce((n,h)=>n+count(h,'heal')*(weapons.some(c=>range(actual(h),actual(c))<=1)?12:weapons.some(c=>range(actual(h),actual(c))<=3)?4:0),0);
        for(const [k,v]of Object.entries({ownFire,enemyFire,heal})){extrema[k][0]=Math.min(extrema[k][0],v);extrema[k][1]=Math.max(extrema[k][1],v);}
    }
    for(const name of ['ownFire','enemyFire']){assert(profile.bounds[name].lower<=extrema[name][0]);assert(profile.bounds[name].upper>=extrema[name][1]);}
    assert(profile.bounds.ownHealingOpportunity.totalLower<=extrema.heal[0]);assert(profile.bounds.ownHealingOpportunity.totalUpper>=extrema.heal[1]);
    t.diagnostic(JSON.stringify({outcomes:4096,extrema}));
});
test('compact contact layout cannot replace a translating travel layout: current occupancy is a real blocker',()=>{
    const w=world({compact:true}),occupied=new Set(w.friends.map(cell));
    const lateral=new Map(ids.map(id=>[id,{x:w.actor(id).x,y:w.actor(id).y+1}]));
    assert([...lateral.values()].some(p=>occupied.has(cell(p))));
    // This prototype plans SERIAL, current-empty steps; it never assumes vacating.
    for(const c of w.friends)if(ids.includes(c.id))w.slots.set(c.id,lateral.get(c.id));
    const r=assess(w);assert.equal(r.phase,'reform');assert.equal([...r.moves.values()].filter(Boolean).length,1);
});
test('a healer staying while its weapon steps can lose direct healing even when range3 support remains',()=>{
    const w=world({compact:true}),c=w.actor('guardM0'),h=w.actor('guardH1');assert.equal(range(c,h),1);
    const step={x:c.x+1,y:c.y},moves=new Map(ids.map(id=>[id,id===c.id?step:null]));
    assert.equal(range(step,h),2);assert(secondaryStepSupport(w.friends,w.groups[0].memberIds,moves));
    const r=groupReadiness(w,directOrders(moves));assert(r.supportProved);
    const witness=r.bounds.ownHealingOpportunity.rows.find(row=>row.id===h.id).witnesses.find(row=>row.weaponId===c.id);
    assert.equal(witness.band,3);assert.equal(r.runtimeAdmitted,false);
});
test('opaque moveTo considers stay and all adjacent cells; incomplete or altered orders cannot be guessed',()=>{
    const w=world({contact:true}),prepared=new Map(ids.map(id=>[id,{method:'moveTo',plan:{target:{x:50,y:50}}}]));
    const r=groupReadiness(w,prepared);assert.equal(r.status,'assessed');assert.equal(r.work.outcomePoints,110);
    assert.equal(r.supportProved,false);assert.equal(r.choice,'regroup-support');
    for(const [key,limit]of Object.entries(groupReadinessLimits))assert(r.work[key]<=limit,`${key}: ${r.work[key]}`);
    prepared.delete(ids[0]);assert.equal(groupReadiness(w,prepared).reason,'orders-unavailable');
    prepared.set(ids[0],{method:'move',plan:{target:{x:99,y:99}}});assert.equal(groupReadiness(w,prepared).reason,'orders-unavailable');
});
test('healing opportunity is not missing-HP allocation or actual resolved healing',()=>{
    const w=world({compact:true,contact:true}),c=w.actor('guardM0');c.hits-=10;
    const r=groupReadiness(w);assert.equal(r.current.ownHealingOpportunity.directLower,216);
    assert.equal(w.friends.reduce((n,c)=>n+c.hitsMax-c.hits,0),10);assert(r.current.ownHealingOpportunity.totalLower>10);
    assert.equal(r.runtimeAdmitted,false);
});
test('concentrated enemy targets and later movement prevent nominal fire from proving resolved damage or victory',()=>{
    const w=world({compact:true,contact:true});
    // Every source may choose the same nearly-dead target; no kill/overkill model exists here.
    w.enemies.find(c=>has(c,'attack')).hits=1;const r=groupReadiness(w);assert.equal(r.current.ownFire.lower,1260);
    assert.equal(r.runtimeAdmitted,false);assert(!('victory' in r));
    for(const e of w.enemies)e.x+=1;
    const later=groupReadiness(w);assert(later.current.ownFire.lower<r.current.ownFire.lower);
});

const releaseCases=[
    ['injured weapon','injury-priority',w=>w.actor('guardM0').hits--],
    ['injured scout','injury-priority',w=>w.actor('scout1').hits--],
    ['dead healer','injury-priority',w=>w.actor('guardH1').hits=0],
    ['owned weapon','priority-owner',w=>w.ownedIds=['guardM0']],
    ['owned healer','priority-owner',w=>w.ownedIds=['guardH1']],
    ['fatigued member','active-capacity-unavailable',w=>w.actor('bow1').fatigue=1],
    ['inactive MOVE','active-capacity-unavailable',w=>{for(const p of w.actor('guardM0').body)if(p.type==='move')p.hits=0;}],
    ['inactive weapon','active-capacity-unavailable',w=>{for(const p of w.actor('guardM0').body)if(p.type==='attack')p.hits=0;}],
    ['lost current support','current-support-lost',w=>{w.actor('guardR0').x-=2;w.slots.set('guardR0',point(w.actor('guardR0')));}],
    ['blocked terrain','no-supported-local-step',w=>w.terrainAt=()=>1],
    ['unknown terrain','terrain-unavailable',w=>w.terrainAt=()=>{throw Error('unknown');}],
    ['neutral flag slot','slots-unavailable',w=>Object.assign(w.flags[0],w.slots.get('guardM0'))],
    ['unknown owner','owners-unavailable',w=>w.ownedIds=['unknown']],
    ['duplicate owner','owners-unavailable',w=>w.ownedIds=['bow1','bow1']],
    ['far acquisition','local-acquisition-range',w=>w.slots.set('guardM0',{x:40,y:40})],
    ['current pressure','pressure-before-formation',w=>Object.assign(w.enemies.find(c=>has(c,'ranged_attack')),{x:27,y:30})],
];
for(const [label,reason,alter]of releaseCases)test(`reform releases for ${label} without substituting a different policy`,()=>{
    const w=world();alter(w);const r=assess(w);assert.equal(r.phase,'released');assert.equal(r.reason,reason);assert.equal(r.moves,null);
});
test('owned scouts remain outside the twelve-actor overlay',()=>{
    const w=world();w.ownedIds=['scout1'];const r=assess(w);assert.equal(r.phase,'reform');assert(!r.moves.has('scout1'));
});
test('all twelve blocked actors reach the explicit96cell bound without searches or proposals',()=>{
    const w=world();w.slots=new Map(ids.map(id=>[id,{x:w.actor(id).x+1,y:w.actor(id).y}]));w.terrainAt=()=>1;
    const r=assess(w);assert.equal(r.reason,'no-supported-local-step');assert.equal(r.work.cells,groupReformLimits.cells);assert.equal(r.work.terrainReads,96);
    assert.equal(r.work.supportProofs,2);
});
test('equal best local steps decline rather than using enumeration or actor IDs as a tie-break',()=>{
    const w=world();w.slots=new Map(ids.map(id=>[id,point(w.actor(id))]));w.slots.set('guardM0',{x:24,y:28});
    w.terrainAt=p=>p.x===23&&p.y===28?1:0;
    const r=assess(w);assert.equal(r.reason,'no-supported-local-step');assert.equal(r.moves,null);
});
test('supplied foreign reservations remain blockers even when the cell is currently empty',()=>{
    const w=world();w.slots=new Map(ids.map(id=>[id,point(w.actor(id))]));w.slots.set('guardM0',{x:24,y:28});
    w.reservedCells.add('23,28');const r=assess(w);assert.equal(r.reason,'no-supported-local-step');assert.equal(r.moves,null);
});
test('reservation input must be complete, canonical and bounded; reserved goal cells decline',()=>{
    for(const reserved of [undefined,new Set(['-1,30']),new Set(['023,28']),new Set([{}]),new Set(Array.from({length:29},(_,i)=>`${i},90`))]){
        const w=world();w.reservedCells=reserved;assert.equal(planGroupReform(w).reason,'input-unavailable');
    }
    const w=world();w.reservedCells.add(cell(w.slots.get('guardM0')));assert.equal(assess(w).reason,'slots-unavailable');
});
test('stacked flag effects apply to functioning weapon and healing opportunities on the correct side',()=>{
    const w=world({compact:true,contact:true});
    for(const f of w.flags)f.my=f.effectType==='eff_damage_taken_modifier'?false:true;
    const r=groupReadiness(w);assert.equal(r.status,'assessed');
    assert(Math.abs(r.current.ownFire.lower-1260*.6*1.1)<1e-9);
    assert.equal(r.current.ownHealingOpportunity.directLower,108);assert.equal(r.current.enemyFire.upper,1260);
});
test('malformed private continuation state releases; no state can extend the fixed32tick interval',()=>{
    const w=world(),r=assess(w);supply(w,r);
    for(const state of [{...r.state,deadline:r.state.deadline+1},{...r.state,cursor:12},{...r.state,stalls:3},{...r.state,frame:null}]){
        const next=assess(w,state);assert.equal(next.reason,'state-unavailable');assert.equal(next.moves,null);
    }
});
test('reform accepts only exact repeats; observed movement and a fixed deadline are never inferred from returns',()=>{
    const w=world(),r=assess(w),again=assess(w,r.state);assert.equal(again.reason,'duplicate');assert.equal(again.moves,null);
    assert.equal(again.state.deadline,r.state.deadline);
    w.actor('scout1').x--;assert.equal(assess(w,r.state).reason,'conflicting-duplicate');
});
test('new pressure releases immediately, even on a legal one-cell enemy observation',()=>{
    const w=world(),e=w.enemies.find(c=>has(c,'ranged_attack'));Object.assign(e,{x:28,y:30});const r=assess(w);assert.equal(r.phase,'reform');
    supply(w,r);e.x--;const next=assess(w,r.state);assert.equal(next.reason,'pressure-before-formation');assert.equal(next.moves,null);
});
test('fixed deadline, gaps, changed bindings and unexpected motion release without retry or rearming',()=>{
    for(const [label,change,reason]of [
        ['gap',w=>w.tick++,'binding-or-observation-gap'],
        ['rewind',w=>w.tick=0,'input-unavailable'],
        ['flags',w=>w.flags[0].my=true,'binding-or-observation-gap'],
        ['slot',w=>w.slots.set('guardM0',{x:21,y:28}),'binding-or-observation-gap'],
        ['own displacement',w=>w.actor('scout1').x--,'unexpected-displacement'],
        ['enemy jump',w=>w.enemies[0].x+=2,'unexpected-enemy-observation'],
        ['missing enemy',w=>w.enemies.pop(),'unexpected-enemy-observation'],
    ]){
        const w=world(),r=assess(w);supply(w,r);change(w);const next=assess(w,r.state);
        assert.equal(next.reason,reason,label);assert.equal(next.moves,null);w.tick++;assert.equal(assess(w,next.state).phase,'released');
    }
    const w=world(),r=assess(w);supply(w,r);const expired={...r.state,startedAt:w.tick-32,deadline:w.tick};
    assert.equal(assess(w,expired).reason,'deadline');
});
test('formed is retained terminal disposition, not continuing ownership or proof that the shape persists',()=>{
    const w=world({compact:true}),r=assess(w);assert.equal(r.phase,'formed');assert.equal(r.moves,null);
    w.tick++;w.actor('guardM0').x++;const again=assess(w,r.state);assert.equal(again.phase,'formed');assert.equal(again.moves,null);
});
test('native inherited observations are accepted; malformed flags, bodies, rosters and partitions decline safely',()=>{
    const inherited=world();inherited.friends=inherited.friends.map(c=>Object.create(c));assert.equal(groupReadiness(inherited).status,'assessed');
    for(const alter of [w=>w.flags.pop(),w=>w.friends.pop(),w=>w.friends.push(w.friends[0]),
        w=>w.actor('bow1').body=Array(51).fill({type:'move',hits:100}),w=>w.actor('bow1').body=Array(4),
        w=>w.actor('bow1').x=NaN,w=>w.groups[0]=null,w=>w.groups[0].memberIds[0]='unknown',
        w=>w.groups[1].memberIds[0]=w.groups[0].memberIds[0],w=>w.enemies.push(...w.enemies),
        w=>w.actor('bow1').body.push({type:'heal',hits:100})]){
        const w=world();alter(w);assert.equal(groupReadiness(w).status,'unavailable');assert.equal(planGroupReform(w).moves,null);
    }
    const w=world();w.groups[0].anchorId='bow1';assert.equal(compactContactSlots(w),null);
});
test('rotating or renaming observations does not create a cardinal or ID-specific readiness advantage',()=>{
    const w=world({compact:true,contact:true}),r=groupReadiness(w);
    for(const c of [...w.friends,...w.enemies,...w.flags]){const {x,y}=c;c.x=99-y;c.y=x;}
    assert.deepEqual(groupReadiness(w).current,r.current);assert(compactContactSlots(w));
    const rename=new Map(w.friends.map((c,i)=>[c.id,`renamed-${13-i}`]));
    for(const c of w.friends)c.id=rename.get(c.id);
    for(const g of w.groups){g.memberIds=g.memberIds.map(id=>rename.get(id));g.anchorId=rename.get(g.anchorId);}
    w.friends.reverse();const after=groupReadiness(w);assert.equal(after.current.ownFire.lower,r.current.ownFire.lower);
    assert.equal(after.current.ownHealingOpportunity.directLower,r.current.ownHealingOpportunity.directLower);assert(compactContactSlots(w));
});
test('same14 living units do not imply the same functioning capacity, and flag penalties remain explicit',()=>{
    const w=world({compact:true,contact:true,owned:true}),r=groupReadiness(w);
    assert.equal(r.current.ownFire.ready,9);assert.equal(r.current.ownFire.lower,1200);assert.equal(r.current.enemyFire.upper,1260);
    assert.equal(r.choice,'regroup-nominal-disadvantage');
    const c=w.actor('guardM0');for(const p of c.body.filter(p=>p.type==='attack')){c.hits-=p.hits;p.hits=0;}
    const d=groupReadiness(w);assert.equal(w.friends.length,14);assert.equal(d.current.ownFire.units,8);assert.equal(d.current.ownFire.nominal,960);
});
test('real loop compares unchanged individual policies on equal preset bodies and declared injured-front observations',async t=>{
    const rows=[];
    for(const compact of [false,true])for(const screen of [false,true]){
        const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
            configurationOverrides:{firstContactApproachExperiment:true,rangedScreenExperiment:screen},configure:w=>arrange(w,{compact,contact:true,injured:true})});
        const before=JSON.stringify(w.myCreeps.map(c=>[c.body,c.hits]));w.step(1);assert.equal(JSON.stringify(w.myCreeps.map(c=>[c.body,c.hits])),before);
        assert.equal(w.requests.length,0);assert.equal(w.matrices,0);
        const fire=w.calls.filter(c=>['attack','rangedAttack'].includes(c.method)),heal=w.calls.filter(c=>['heal','rangedHeal'].includes(c.method));
        assert.equal(fire.length,compact?9:6);assert.equal(heal.filter(c=>c.method==='heal').length,compact?3:0);
        const profile=groupReadiness(w,orders(w));assert.equal(profile.status,'assessed');
        rows.push({compact,screen,actualCombatAttempts:fire.length,healing:heal.map(c=>c.method),currentFire:profile.current.ownFire.lower,projectedFire:[profile.bounds.ownFire.lower,profile.bounds.ownFire.upper]});
    }
    t.diagnostic(JSON.stringify(rows));
});
test('bounded serial reform reaches the compact posture through explicit observations without moving scouts or changing membership',t=>{
    const w=world(),membership=JSON.stringify(w.membership),scouts=w.friends.filter(c=>!ids.includes(c.id)).map(point);let previous=null;const rows=[];
    for(let n=0;n<=32;n++){
        const r=assess(w,previous);rows.push({tick:w.tick,phase:r.phase,reason:r.reason,mover:r.moves?[...r.moves].find(([,p])=>p)?.[0]:null});
        assert.equal(r.state.deadline,1+groupReformLimits.ticks);
        if(r.phase!=='reform'){
            assert.equal(r.phase,'formed',JSON.stringify(rows));assert.equal(r.moves,null);assert(w.friends.filter(c=>ids.includes(c.id)).every(c=>cell(c)===cell(w.slots.get(c.id))));
            assert.equal(JSON.stringify(w.membership),membership);assert.deepEqual(w.friends.filter(c=>!ids.includes(c.id)).map(point),scouts);
            t.diagnostic(JSON.stringify(rows));return;
        }
        supply(w,r);previous=r.state;
    }
    assert.fail('bounded reform must terminate');
});
test('compact posture is an observed result, never the consequence of a successful command return',()=>{
    const w=world(),r=assess(w);assert.equal(r.phase,'reform');
    for(let i=0;i<3;i++){
        supply(w,r,false);const next=assess(w,i===0?r.state:w.previous);w.previous=next.state;
        if(i===2){assert.equal(next.phase,'released');assert.equal(next.reason,'no-progress');assert.equal(next.moves,null);}
        else assert.equal(next.phase,'reform');
    }
});

// Alternative shape only: the third ranged member moves from(-1,+2) to(-2,0).
// No policy/API/engine substitution; observations below are invented fixtures.
function clearanceWorld({rotation=0,separation=6,side=1,layout='lateral'}={}){
    const w=world();
    for(const id of groups[1].memberIds)w.actor(id).y+=30+side*separation-36;
    w.slots=compactContactSlots(w,layout);assert(w.slots);
    for(const c of w.friends)if(w.slots.has(c.id))Object.assign(c,w.slots.get(c.id));
    w.forward={x:1,y:0};
    for(let n=0;n<rotation;n++){
        for(const c of [...w.friends,...w.enemies,...w.flags])Object.assign(c,{x:99-c.y,y:c.x});
        w.slots=new Map([...w.slots].map(([id,p])=>[id,{x:99-p.y,y:p.x}]));w.forward={x:-w.forward.y,y:w.forward.x};
    }
    w.distinct();return w;
}
function rigidOptions(w){
    const occupied=new Set([...w.friends,...w.enemies].filter(c=>c.hits>0).map(cell));
    const options=[];
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy){
        const targets=ids.map(id=>({x:w.actor(id).x+dx,y:w.actor(id).y+dy}));
        if(targets.some(p=>occupied.has(cell(p))))continue;
        options.push({dx,dy,moves:new Map(ids.map((id,i)=>[id,targets[i]]))});
    }
    return options;
}
for(const rotation of [0,1,2,3])for(const separation of [4,6])for(const side of [-1,1])test(`lateral-clearance shape admits four cardinal rigid steps: rotation=${rotation}, separation=${separation}, side=${side}`,()=>{
    const w=clearanceWorld({rotation,separation,side}),options=rigidOptions(w);
    assert.deepEqual(options.map(o=>`${o.dx},${o.dy}`).sort(),['-1,0','0,-1','0,1','1,0']);
    for(const o of options)for(const g of w.groups)assert(secondaryStepSupport(w.friends,g.memberIds,o.moves));
    assert.equal(w.slots.size,12);assert.equal(new Set([...w.slots.values()].map(cell)).size,12);
});
test('lateral-clearance cardinal motion retains a same-wing healer through all4096 independent outcomes',t=>{
    const w=clearanceWorld({separation:4,side:-1}),options=rigidOptions(w),weapon=c=>has(c,'attack')||has(c,'ranged_attack');
    assert.equal(options.length,4);let outcomes=0;
    for(const o of options)for(let mask=0;mask<4096;mask++){
        const at=id=>mask&(1<<ids.indexOf(id))?o.moves.get(id):w.actor(id);
        const positions=w.friends.map(c=>ids.includes(c.id)?at(c.id):c);assert.equal(new Set(positions.map(cell)).size,positions.length);
        for(const g of w.groups)for(const id of g.memberIds.filter(id=>weapon(w.actor(id))))
            assert(g.memberIds.some(h=>has(w.actor(h),'heal')&&range(at(id),at(h))<=3));
        outcomes++;
    }
    assert.equal(outcomes,16384);t.diagnostic(JSON.stringify({directions:4,outcomes,engineResolution:false}));
});

test('lateral-clearance contact trades one initial ranged opportunity for steering without increasing nominal healing',async t=>{
    const rows=[];
    for(const layout of ['original','lateral']){
        const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configurationOverrides:{firstContactApproachExperiment:true},configure:w=>arrange(w,{compact:true,contact:true,injured:true,layout})});
        w.step(1);const profile=groupReadiness(w),fire=w.calls.filter(c=>['attack','rangedAttack'].includes(c.method));
        assert.equal(w.requests.length,0);assert.equal(w.matrices,0);assert.equal(profile.status,'assessed');assert.equal(profile.runtimeAdmitted,false);
        rows.push({layout,ready:profile.current.ownFire.ready,fire:profile.current.ownFire.lower,directHealOpportunity:profile.current.ownHealingOpportunity.directLower,actualAttackAttempts:fire.length});
    }
    assert.deepEqual(rows.map(r=>r.ready),[9,8]);assert.deepEqual(rows.map(r=>r.actualAttackAttempts),[9,8]);
    assert.deepEqual(rows.map(r=>r.fire),[1260,1200]);assert.deepEqual(rows.map(r=>r.directHealOpportunity),[216,216]);
    t.diagnostic(JSON.stringify({rows,scope:'Pre-action reach and attempted commands; no allocated damage/healing, HP or victory model.'}));
});
test('lateral-clearance serial reform stays inside existing work/timing bounds and preserves scouts',t=>{
    const rows=[];
    for(const layout of ['original','lateral']){
        const w=world({layout}),scouts=w.friends.filter(c=>!ids.includes(c.id)).map(point);let previous=null,steps=0,r;
        for(let n=0;n<=32;n++){
            r=assess(w,previous);assert.equal(r.state.deadline,33);
            if(r.phase!=='reform')break;steps++;supply(w,r);previous=r.state;
        }
        assert.equal(r.phase,'formed');assert.deepEqual(w.friends.filter(c=>!ids.includes(c.id)).map(point),scouts);
        rows.push({layout,steps,formedAt:w.tick});
    }
    assert(rows[1].steps<=rows[0].steps);t.diagnostic(JSON.stringify(rows));
});
test('lateral-clearance layout selection rejects unknown values and never mutates its input',()=>{
    const w=world(),before=JSON.stringify([w.friends,w.enemies,w.groups,w.flags]);
    for(const layout of ['unknown',null,true,{}])assert.equal(compactContactSlots(w,layout),null);
    assert(compactContactSlots(w,'lateral'));assert.equal(JSON.stringify([w.friends,w.enemies,w.groups,w.flags]),before);
    assert.deepEqual([...compactContactSlots(w)],[...compactContactSlots(w,'original')]);
});

function frontageBoundary(w,layout,{injured=false}={}){
    arrange(w,{contact:false});
    if(layout==='screen'){
        w.slots=compactContactSlots(w,'screen');assert(w.slots);
        for(const c of w.friends)if(w.slots.has(c.id))Object.assign(c,w.slots.get(c.id));
    }else{
        // Declared reference of the current lanes geometry, not a policy proposal.
        const coords={guardH1:[20,30],guardM0:[22,28],guardM1:[22,30],guardR0:[18,28],guardR1:[20,28],guardR2:[22,32],
            guardH2:[20,36],medic:[18,36],guardM2:[22,38],blade:[22,36],bow1:[18,38],bow2:[22,34]};
        for(const c of w.friends)if(coords[c.id])Object.assign(c,{x:coords[c.id][0],y:coords[c.id][1]});
    }
    // Separate boundary observations, NOT equal time/positions: both meet the
    // unchanged melee enemy-range5 trigger against the same translated topology.
    const front=layout==='screen'?24:27;
    for(const e of w.enemies){if(has(e,'ranged_attack'))e.x=front;else if(has(e,'attack'))e.x=front+2;else if(has(e,'heal'))e.x=front+1;else e.x=front+4;}
    w.flags[0].my=true;
    if(injured)for(const g of w.groups){
        const c=g.memberIds.map(id=>w.actor(id)).filter(c=>has(c,'ranged_attack')).sort((a,b)=>b.x-a.x)[0];
        c.hits-=20;c.body.find(p=>p.type==='move').hits-=20;
    }
    w.distinct();return w;
}
for(const layout of ['lanes','screen'])test(`ranged-first frontage compares real ordinary tactics at the preserved escort boundary: ${layout}`,async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configure:w=>frontageBoundary(w,layout)});
    const before=JSON.stringify(w.myCreeps.map(c=>[c.x,c.y,c.hits,c.body]));w.step(1);assert.equal(JSON.stringify(w.myCreeps.map(c=>[c.x,c.y,c.hits,c.body])),before);
    const fire=w.calls.filter(c=>['attack','rangedAttack'].includes(c.method)),escort=w.logs.find(d=>d.type==='healer-escort'&&d.event==='assign');
    assert(escort);assert.equal(escort.reason,'local-engagement');assert.equal(w.requests.length,0);assert.equal(w.matrices,0);assert.equal(w.wingPlan,undefined);
    assert.equal(fire.length,layout==='screen'?4:0);const r=groupReadiness(w);assert.equal(r.status,'assessed');assert(r.supportProved);assert.equal(r.runtimeAdmitted,false);
    assert.equal(r.current.ownHealingOpportunity.directLower,layout==='screen'?216:0);
    t.diagnostic(JSON.stringify({layout,escort:escort.allyId,attacks:fire.length,ownReady:r.current.ownFire.ready,enemyReady:r.current.enemyFire.ready,directHealing:r.current.ownHealingOpportunity.directLower,fireOpportunity:r.current.ownFire.lower}));
});

for(const rotation of [0,1,2,3])test(`ranged-first frontage keeps four current-empty cardinal translations: rotation=${rotation}`,()=>{
    const w=clearanceWorld({layout:'screen',rotation}),options=rigidOptions(w);
    assert.deepEqual(options.map(o=>`${o.dx},${o.dy}`).sort(),['-1,0','0,-1','0,1','1,0']);
    for(const o of options)for(const g of w.groups)assert(secondaryStepSupport(w.friends,g.memberIds,o.moves));
    assert.equal(new Set([...w.slots.values()].map(cell)).size,12);
});
test('ranged-first frontage retains same-wing support and distinct cells in all16384 cardinal move/stay outcomes',t=>{
    const w=clearanceWorld({layout:'screen',separation:4,side:-1}),options=rigidOptions(w);let outcomes=0;
    assert.equal(options.length,4);
    for(const o of options)for(let mask=0;mask<4096;mask++){
        const at=id=>mask&(1<<ids.indexOf(id))?o.moves.get(id):w.actor(id);
        const positions=w.friends.map(c=>ids.includes(c.id)?at(c.id):c);assert.equal(new Set(positions.map(cell)).size,14);
        for(const g of w.groups)for(const id of g.memberIds.filter(id=>has(w.actor(id),'attack')||has(w.actor(id),'ranged_attack')))
            assert(g.memberIds.some(h=>has(w.actor(h),'heal')&&range(at(id),at(h))<=3));
        outcomes++;
    }
    assert.equal(outcomes,16384);t.diagnostic(JSON.stringify({outcomes,engineResolution:false}));
});
for(const layout of ['lanes','screen'])test(`ranged-first frontage compares actual healing on separately declared injured ranged units: ${layout}`,async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,configure:w=>frontageBoundary(w,layout,{injured:true})});
    w.step(1);const direct=w.calls.filter(c=>c.method==='heal'),ranged=w.calls.filter(c=>c.method==='rangedHeal');
    assert(!w.logs.some(d=>d.type==='healer-escort'&&d.event==='assign'));
    assert.equal(w.requests.length,0);assert.equal(w.matrices,0);
    assert.equal(direct.length,layout==='screen'?2:0);
    for(const c of direct)assert.equal(range(w.actor(c.id),w.actor(c.target)),1);
    t.diagnostic(JSON.stringify({layout,directAttempts:direct.length,rangedAttempts:ranged.length,missingHp:40,resolvedHealing:false}));
});
test('ranged-first frontage still exposes fewer initial weapons than the enemy and does not authorize combat',()=>{
    const w=frontageBoundary(world(),'screen'),r=groupReadiness(w);
    assert.equal(r.current.ownFire.ready,4);assert.equal(r.current.enemyFire.ready,5);
    assert.equal(r.current.ownFire.lower,240);assert(r.current.enemyFire.lower>r.current.ownFire.lower);
    assert.equal(r.choice,'regroup-participation');assert.equal(r.runtimeAdmitted,false);
    const melee=w.enemies.find(c=>has(c,'attack'));Object.assign(melee,{x:22,y:29});w.distinct();
    const closing=groupReadiness(w);assert.equal(closing.status,'assessed');
    assert(closing.current.enemyFire.lower>r.current.enemyFire.lower);assert.equal(closing.runtimeAdmitted,false);
});
test('ranged-first frontage local serial acquisition is assessed inside the unchanged32tick budget',t=>{
    const w=world({layout:'screen'}),scouts=w.friends.filter(c=>!ids.includes(c.id)).map(point);let previous=null,r,steps=0;
    for(let n=0;n<=32;n++){
        r=assess(w,previous);assert.equal(r.state.deadline,33);
        if(r.phase!=='reform')break;steps++;supply(w,r);previous=r.state;
    }
    assert.deepEqual(w.friends.filter(c=>!ids.includes(c.id)).map(point),scouts);
    t.diagnostic(JSON.stringify({phase:r.phase,reason:r.reason,steps,observedAt:w.tick}));
    assert.equal(r.phase,'formed');assert.equal(steps,26);assert.equal(w.tick,27);assert.equal(r.moves,null);
});
