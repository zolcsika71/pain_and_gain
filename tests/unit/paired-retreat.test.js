// Generated worlds only; supplied displacement is not an Arena outcome model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {baseline,pairedRetreat,selectPairEscape,pairEscapeLimits} from '../fixtures/paired-retreat-candidate.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {flagRaidLimits} from '../../src/strategy/flag-raid.js';
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=p=>p.y*100+p.x;
function transform(p,n){if(n&1)p.x=99-p.x;if(n&2)p.y=99-p.y;if(n&4)[p.x,p.y]=[p.y,p.x];return p;}
function world(n=0){
    const w=presetFixture();w.tick=1;w.flags.forEach(f=>{f.my=true;});
    w.myCreeps.forEach((c,i)=>Object.assign(c,{x:10+i%4,y:75+Math.floor(i/4),fatigue:1}));
    const fighter=w.myCreeps.find(c=>c.id==='blade'),healer=w.myCreeps.find(c=>c.id==='medic');
    Object.assign(fighter,{x:40,y:50,fatigue:0});Object.assign(healer,{x:37,y:53,fatigue:0});
    const enemy=w.enemies.find(c=>c.body.some(p=>p.type==='attack'));
    Object.assign(enemy,{x:46,y:50});w.enemies=[enemy];w.creeps=[...w.myCreeps,...w.enemies];
    for(const p of [...w.creeps,...w.flags])transform(p,n);
    return {w,fighter,healer,enemy,terrain:()=>0};
}
function plan(policy,s,previous=null){
    const before=JSON.stringify([s.w,previous]);
    const result=policy(s.w,previous,{compatible:true,CostMatrix:TestCostMatrix,terrainAt:s.terrain,
        search:()=>assert.fail('owned-flag fixture must not search')});
    assert.equal(JSON.stringify([s.w,previous]),before);assert.equal(result.state.phase,'active');
    for(const [name,cap]of Object.entries(flagRaidLimits))if(name in result.diagnostic.work)
        assert(result.diagnostic.work[name]<=cap,name);
    const d=result.diagnostic.pairEscape;
    if(d)for(const [k,v]of Object.entries(d.work))assert(v<=pairEscapeLimits[k],k);
    const steps=[...result.moves].filter(([,p])=>p);
    assert.equal(new Set(steps.map(([,p])=>cell(p))).size,steps.length);
    for(const [id,p]of steps){
        const c=s.w.myCreeps.find(c=>c.id===id);
        assert.equal(range(c,p),1);assert.equal(c.fatigue,0);assert.equal(s.terrain(p),0);
        assert(p.x>=0&&p.x<100&&p.y>=0&&p.y<100);
        assert(!s.w.creeps.some(c=>cell(c)===cell(p)));
        assert(range(p,s.enemy)>=range(c,s.enemy),'non-worsening current enemy reach');
    }
    return result;
}
function supported(s,moves,mask){
    const h=mask&1?moves.get(s.healer.id)??s.healer:s.healer;
    const f=mask&2?moves.get(s.fighter.id)??s.fighter:s.fighter;
    return range(h,f)<=3;
}
for(let n=0;n<8;n++)for(let mask=0;mask<4;mask++)
test(`supported paired escape, symmetry ${n}, outcome ${mask}`,()=>{
    const s=world(n),a=plan(baseline,s),b=plan(pairedRetreat,s);
    assert.equal(b.diagnostic.pairEscape.reason,'supported');
    assert(supported(s,b.moves,mask));
    assert([s.healer,s.fighter].some(c=>b.moves.get(c.id)&&range(b.moves.get(c.id),s.enemy)>range(c,s.enemy)));
    assert.deepEqual(b.diagnostic.work,a.diagnostic.work,'reuse original neighbour, threat and terrain evaluations');
    // The baseline violation is not inferred from the candidate implementation.
    if(n===0)assert([0,1,2,3].some(k=>!supported(s,a.moves,k)));
});
test('partial displacement is valid input to the next real planner tick',()=>{
    for(let mask=0;mask<4;mask++){
        const s=world(),first=plan(pairedRetreat,s);
        for(const [bit,c]of [[1,s.healer],[2,s.fighter]])if(mask&bit){
            const p=first.moves.get(c.id);if(p)Object.assign(c,p);
        }
        s.w.tick=2;const second=plan(pairedRetreat,s,first.state);
        if(second.diagnostic.pairEscape.reason==='supported')for(let k=0;k<4;k++)assert(supported(s,second.moves,k));
        const repeat=plan(pairedRetreat,s,second.state);assert([...repeat.moves.values()].every(p=>p===null));
    }
});
for(const change of ['urgent-fighter','urgent-healer','injured-healer','lost-heal','hybrid-healer','hybrid-fighter','second-fighter','second-healer','injured-scout'])
test(`original map survives rejected admission: ${change}`,()=>{
    const s=world();
    if(change==='urgent-fighter')s.enemy.x=43;
    if(change==='urgent-healer')Object.assign(s.enemy,{x:34,y:53});
    if(change==='injured-healer')s.healer.hits=Math.floor(s.healer.hitsMax*0.79);
    if(change==='lost-heal')s.healer.body.filter(p=>p.type==='heal').forEach(p=>{p.hits=0;});
    if(change==='hybrid-healer')s.healer.body.push({type:'attack',hits:0});
    if(change==='hybrid-fighter')s.fighter.body.push({type:'heal',hits:0});
    if(change==='second-fighter')Object.assign(s.w.myCreeps.find(c=>c.id==='bow1'),{x:37,y:54});
    if(change==='second-healer')Object.assign(s.w.myCreeps.find(c=>c.id==='guardH1'),{x:41,y:52});
    if(change==='injured-scout')Object.assign(s.w.myCreeps.find(c=>c.id==='scout1'),{x:37,y:54,hits:50});
    const a=plan(baseline,s),b=plan(pairedRetreat,s);
    assert.equal(b.diagnostic.pairEscape.reason,'no-pair');assert.deepEqual([...b.moves],[...a.moves]);
});
test('stationary healer can support a progressing fighter without a forced wait',()=>{
    const s=world();s.healer.fatigue=1;
    const b=plan(pairedRetreat,s);assert.equal(b.diagnostic.pairEscape.reason,'supported');
    assert.equal(b.moves.get(s.healer.id),null);assert(b.moves.get(s.fighter.id));
    for(let k=0;k<4;k++)assert(supported(s,b.moves,k));
});
test('no supported progress retains the original urgent escape opportunities',()=>{
    const s=world();Object.assign(s.healer,{x:43,y:53});Object.assign(s.enemy,{x:40,y:58});
    s.healer.fatigue=1;
    s.terrain=p=>p.x===40&&p.y<=50?0:1;
    const a=plan(baseline,s),b=plan(pairedRetreat,s);
    assert.equal(b.diagnostic.pairEscape.reason,'no-supported-progress');
    assert.deepEqual([...b.moves],[...a.moves]);assert(b.moves.get(s.fighter.id));
});
test('all blocked choices do not fabricate progress or replace the map',()=>{
    const s=world();s.terrain=()=>1;const a=plan(baseline,s),b=plan(pairedRetreat,s);
    assert.equal(b.diagnostic.pairEscape.reason,'no-supported-progress');assert.deepEqual([...b.moves],[...a.moves]);
});
test('retained contest ownership excludes the pair even when withdrawal releases',()=>{
    const s=world(),first=plan(baseline,s);
    first.state.contest={phase:'cooldown',until:6,ids:['medic','bow1','bow2','guardR2']};s.w.tick=2;
    const a=plan(baseline,s,first.state),b=plan(pairedRetreat,s,first.state);
    assert.equal(b.diagnostic.pairEscape.reason,'no-pair');assert.deepEqual([...b.moves],[...a.moves]);
});
test('buffered edge legality remains enforced on captured choices',()=>{
    const s=world();Object.assign(s.fighter,{x:5,y:40});Object.assign(s.healer,{x:5,y:43});
    Object.assign(s.enemy,{x:11,y:40});const b=plan(pairedRetreat,s);
    for(const c of [s.healer,s.fighter]){
        const p=b.moves.get(c.id);if(p&&range(p,s.enemy)===range(c,s.enemy))
            assert(p.x>c.x||p.x===c.x&&Math.min(p.y,99-p.y)>Math.min(c.y,99-c.y));
    }
});
test('quiet release resumes baseline; no pair state survives',()=>{
    const s=world(),first=plan(pairedRetreat,s);s.w.tick=2;s.enemy.x=60;
    const a=plan(baseline,s,first.state),b=plan(pairedRetreat,s,first.state);
    assert.equal(b.diagnostic.pairEscape.reason,'no-pair');assert.deepEqual(b.state,a.state);
    assert.deepEqual([...b.moves],[...a.moves]);assert(!Object.hasOwn(b.state,'pairEscape'));
});

// Trusted choice reports for direct selector bounds/reservation tests. These
// exercise enumeration, not a claim that all nine margins coexist on a map.
function selection(){
    const s=world(),h=s.healer,f=s.fighter;
    const options=c=>[{p:null,safety:3},...[-1,0,1].flatMap(dy=>[-1,0,1].filter(dx=>dx||dy)
        .map(dx=>({p:{x:c.x+dx,y:c.y+dy},safety:4})))];
    return {friends:s.w.myCreeps,choices:new Map([[h.id,{current:3,options:options(h)}],[f.id,{current:3,options:options(f)}]]),
        moves:new Map(s.w.myCreeps.map(c=>[c.id,null])),reserved:new Set(),contest:{moves:new Map(),state:null}};
}
test('enumeration stays within 81 assignments and 324 outcome checks',()=>{
    const input=selection(),r=selectPairEscape(input);
    assert.equal(r.work.assignments,81);assert(r.work.supportPairs<=324);
    assert.equal(r.reason,'supported');
});
test('other actor reservations and contest destinations cannot be taken',()=>{
    const input=selection();input.moves.set('bow1',{x:39,y:51});input.reserved.add(cell({x:39,y:51}));
    input.contest.moves.set('bow2',{x:37,y:52});
    input.reserved.add(cell({x:37,y:51}));
    selectPairEscape(input);
    for(const id of ['medic','blade']){
        const p=input.moves.get(id);if(p){assert.notEqual(cell(p),5139);assert.notEqual(cell(p),5237);assert.notEqual(cell(p),5137);}
    }
    assert(input.reserved.has(5139));assert.deepEqual(input.moves.get('bow1'),{x:39,y:51});
});
test('adjacent healing is not downgraded to ranged healing by partial movement',()=>{
    const s=world();Object.assign(s.healer,{x:39,y:50});const b=plan(pairedRetreat,s);
    assert.equal(b.diagnostic.pairEscape.reason,'supported');
    for(const h of [s.healer,b.moves.get(s.healer.id)??s.healer])
        for(const f of [s.fighter,b.moves.get(s.fighter.id)??s.fighter])assert(range(h,f)<=1);
});
test('two eligible pairs do not gain an arbitrary priority or extra enumeration',()=>{
    const input=selection(),h=input.friends.find(c=>c.id==='guardH1'),f=input.friends.find(c=>c.id==='guardM0');
    Object.assign(h,{x:70,y:40});Object.assign(f,{x:70,y:43});
    for(const c of [h,f])input.choices.set(c.id,{current:4,options:[{p:null,safety:4}]});
    const before=[...input.moves],r=selectPairEscape(input);
    assert.equal(r.reason,'ambiguous-pairs');assert.equal(r.work.assignments,0);assert.deepEqual([...input.moves],before);
});
test('accepted pair releases only its old reservations',()=>{
    const input=selection(),oldH={x:36,y:53},oldF={x:39,y:49};
    input.moves.set('medic',oldH);input.moves.set('blade',oldF);
    input.reserved.add(cell(oldH));input.reserved.add(cell(oldF));input.reserved.add(9999);
    const r=selectPairEscape(input);assert.equal(r.reason,'supported');
    const expected=new Set([9999,...[input.moves.get('medic'),input.moves.get('blade')].filter(Boolean).map(cell)]);
    assert.deepEqual(input.reserved,expected);
});
test('maximum link inventory stays bounded and does not arbitrate hybrids',()=>{
    const input=selection();input.friends.forEach(c=>{c.body=[{type:'attack',hits:100},{type:'heal',hits:100}];});
    const before=[...input.moves],r=selectPairEscape(input);
    assert.equal(r.work.links,196);assert.equal(r.reason,'no-pair');assert.equal(r.work.assignments,0);
    assert.deepEqual([...input.moves],before);
});
test('full roster retains the existing 112-neighbour ceiling',()=>{
    const s=world();s.w.myCreeps.filter(c=>c!==s.healer&&c!==s.fighter).forEach((c,i)=>
        Object.assign(c,{x:40+i%4,y:44+Math.floor(i/4),fatigue:0}));
    Object.assign(s.w.myCreeps.find(c=>c.id==='scout1'),{x:44,y:51});
    Object.assign(s.w.myCreeps.find(c=>c.id==='scout2'),{x:45,y:51});
    const r=plan(pairedRetreat,s);assert.equal(r.diagnostic.work.neighbours,112);
    assert(r.diagnostic.pairEscape.work.assignments<=81);
});
test('oversized private choice reports fail before map or reservation changes',()=>{
    const input=selection();input.choices.get('medic').options.push({p:null,safety:3});
    const before=[...input.moves],reserved=[...input.reserved],r=selectPairEscape(input);
    assert.equal(r.reason,'work-limit');assert.equal(r.work.assignments,0);
    assert.deepEqual([...input.moves],before);assert.deepEqual([...input.reserved],reserved);
});
test('oversized roster fails before any pair work',()=>{
    const input=selection();input.friends.push({...input.friends[0],id:'extra'});
    const before=[...input.moves],r=selectPairEscape(input);
    assert.equal(r.reason,'work-limit');assert(Object.values(r.work).every(n=>n===0));
    assert.deepEqual([...input.moves],before);
});
