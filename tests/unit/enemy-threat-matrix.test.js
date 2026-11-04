import test from 'node:test';
import assert from 'node:assert/strict';
import {trackEnemies, relativeEnemyMotion, buildThreatMatrix} from '../fixtures/enemy-threat-matrix-candidate.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';

const unit=(id,x,y,parts=['attack','move'],extra={})=>({id,x,y,my:false,exists:true,
    body:parts.map(type=>({type,hits:100})),hits:parts.length*100,hitsMax:parts.length*100,fatigue:0,...extra});
const observe=(tick,enemies,previous=null)=>trackEnemies({tick,enemies,complete:true},previous);
const actor=()=>unit('ours',5,5,['move'],{my:true});
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const index=(x,y)=>y*100+x;
const snapshot=x=>JSON.stringify(x);
const deepFreeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);for(const v of Object.values(x))deepFreeze(v);}return x;};
function matrix(enemies,options={}){
    const tick=options.tick??1,state=observe(tick,enemies).state;
    return buildThreatMatrix({state,tick,complete:true,creeps:[actor(),...enemies],actorId:'ours',role:'scout',
        terrainAt:()=>0,CostMatrix:TestCostMatrix,...options});
}

test('initial tracks are detached scalar facts with no invented motion or objective',()=>{
    const enemy=unit('e',20,20),before=snapshot(enemy);
    const r=observe(1,deepFreeze([enemy]));assert.equal(r.reason,'initial');
    assert.deepEqual(r.state,{version:1,tick:1,enemies:[{id:'e',x:20,y:20,attack:1,ranged:0,move:1,fatigue:0,motion:null}]});
    assert.deepEqual(r.work,{observations:1,bodyParts:2});assert.equal(snapshot(enemy),before);
    assert.equal(relativeEnemyMotion(r.state.enemies[0],{x:10,y:20}),'unknown');
    r.state.enemies[0].x=40;assert.equal(enemy.x,20);
});

for(const [name,from,to,expected]of [
    ['advance',{x:20,y:20},{x:19,y:20},'closing'],
    ['retreat',{x:19,y:20},{x:20,y:20},'opening'],
    ['stationary',{x:20,y:20},{x:20,y:20},'stationary'],
    ['lateral',{x:20,y:20},{x:20,y:21},'lateral'],
])test(`consecutive observed ${name} is classified relative to a fixed reference`,()=>{
    const previous=deepFreeze(observe(1,[unit('e',from.x,from.y)]).state),before=snapshot(previous);
    const next=observe(2,[unit('e',to.x,to.y)],previous);
    assert.equal(next.reason,'observed');assert.equal(relativeEnemyMotion(next.state.enemies[0],{x:10,y:20}),expected);
    assert.equal(snapshot(previous),before);
});

test('identity survives observation reordering and immediate direction reversal',()=>{
    const first=observe(1,[unit('b',40,40),unit('a',20,20)]).state;
    const second=observe(2,[unit('a',19,20),unit('b',41,40)],first).state;
    const third=observe(3,[unit('b',40,40),unit('a',20,20)],second).state;
    assert.deepEqual(third.enemies.map(e=>[e.id,e.motion.dx]),[['a',1],['b',-1]]);
    assert.equal(relativeEnemyMotion(third.enemies[0],{x:10,y:20}),'opening');
    const unmoved=matrix([unit('a',20,20)],{state:observe(3,[unit('a',20,20)],second).state,tick:3});
    assert.equal(unmoved.reason,'ready','direction history is observational, not a path prediction');
});

test('gaps, rewind, new identities and nonadjacent observations cannot fabricate direction',()=>{
    const first=observe(10,[unit('e',20,20)]).state;
    for(const [tick,x,reason]of [[12,21,'gap'],[1,21,'reset'],[11,25,'observed']]){
        const r=observe(tick,[unit('e',x,20)],first);assert.equal(r.reason,reason);
        assert.equal(r.state.enemies[0].motion,null);
    }
    assert.equal(observe(11,[unit('new',21,20)],first).state.enemies[0].motion,null);
});

test('missing/dead enemies are removed immediately; reappearance starts with unknown motion',()=>{
    const first=observe(1,[unit('e',20,20),unit('other',40,40)]).state;
    const second=observe(2,[unit('e',20,20,undefined,{hits:0})],first).state;
    assert.deepEqual(second.enemies,[]);
    assert.equal(observe(3,[unit('e',21,20)],second).state.enemies[0].motion,null);
    assert.deepEqual(observe(3,[unit('e',20,20,undefined,{exists:false})],second).state.enemies,[]);
});

test('equivalent duplicate facts are idempotent; conflicting duplicate observations fail closed',()=>{
    const previous=observe(1,[unit('a',20,20),unit('b',30,30)]).state;
    const current=observe(2,[unit('a',21,20),unit('b',30,30)],previous).state;
    const duplicate=observe(2,[unit('b',30,30),unit('a',21,20)],deepFreeze(current));
    assert.equal(duplicate.reason,'duplicate');assert.deepEqual(duplicate.state,current);
    duplicate.state.enemies[0].motion.dx=0;assert.equal(current.enemies[0].motion.dx,1);
    const conflict=observe(2,[unit('a',22,20),unit('b',30,30)],current);
    assert.equal(conflict.reason,'duplicate-conflict');assert.equal(conflict.state,null);
});

test('malformed/incomplete observations clear availability; malformed prior state supplies no motion',()=>{
    const e=unit('e',20,20),prior=observe(1,[e]).state;
    for(const input of [null,Array(15).fill(e),[e,e],[{...e,x:100}],[{...e,my:true}],
        [{...e,fatigue:-1}],[{...e,body:[null]}],[{...e,body:new Array(2)}],
        [{...e,body:[{type:'mystery',hits:100}]}],[{...e,body:[{type:'attack',hits:101}]}],
        [{...e,body:Array(51).fill({type:'attack',hits:100})}],[{...e,hits:NaN}]]){
        const r=observe(2,input,prior);assert.equal(r.reason,'observation-unavailable');assert.equal(r.state,null);
    }
    assert.equal(trackEnemies({tick:2,enemies:[e],complete:false},prior).state,null);
    assert.equal(observe(0,[e],prior).state,null);
    for(const previous of [{version:1,tick:1,enemies:new Array(1)},
        {version:1,tick:1,enemies:[{...prior.enemies[0],motion:{dx:2,dy:0}}]},{}]){
        const r=observe(2,[e],previous);assert.equal(r.reason,'previous-unavailable');assert.equal(r.state.enemies[0].motion,null);
    }
});

test('tracker work is bounded by fourteen observations and seven hundred body parts',()=>{
    const enemies=Array.from({length:14},(_,i)=>unit(String(i),20+i,20,Array(50).fill('attack')));
    const r=observe(1,enemies);assert.equal(r.state.enemies.length,14);
    assert.deepEqual(r.work,{observations:14,bodyParts:700});
});

test('current and extra possible reach layers match an independent full-grid oracle',()=>{
    const enemies=[unit('mixed',20,20,['attack','attack','ranged_attack','move']),unit('shooter',24,20,['ranged_attack'])];
    const r=matrix(enemies);assert.equal(r.reason,'ready');
    for(let y=0;y<100;y++)for(let x=0;x<100;x++){
        const a=range({x,y},enemies[0]),b=range({x,y},enemies[1]),i=index(x,y);
        assert.equal(r.layers.melee[i],a<=1?2:0);
        assert.equal(r.layers.ranged[i],Number(a<=3)+Number(b<=3));
        assert.equal(r.layers.possibleMelee[i],a===2?2:0);
        assert.equal(r.layers.possibleRanged[i],a===4?1:0);
    }
});

test('fatigue and destroyed MOVE remove extra reach; destroyed weapons remove current threat',()=>{
    for(const change of [e=>{e.fatigue=1;},e=>{e.body.find(p=>p.type==='move').hits=0;}]){
        const e=unit('e',20,20,['attack','ranged_attack','move']);change(e);
        const r=matrix([e]);assert.equal(r.layers.melee[index(21,20)],1);assert.equal(r.layers.ranged[index(23,20)],1);
        assert.equal(r.layers.possibleMelee[index(22,20)],0);assert.equal(r.layers.possibleRanged[index(24,20)],0);
    }
    const e=unit('e',20,20,['attack','ranged_attack','move']);e.body[0].hits=e.body[1].hits=0;
    const r=matrix([e]);assert.equal(r.work.enemyCells,0);
    assert.equal(r.matrix.get(21,20),0);assert.equal(r.matrix.get(20,20),255,'occupied weaponless enemy still blocks');
});

test('role preferences stay finite and preserve an adjacent melee approach cell',()=>{
    const enemy=unit('e',20,20),costs={};
    for(const role of ['scout','healer','ranged','melee'])costs[role]=matrix([enemy],{role}).matrix.get(19,20);
    assert(costs.scout>=costs.healer&&costs.healer>costs.ranged&&costs.ranged>costs.melee);
    assert.equal(costs.melee,4);assert(costs.melee<255,'no forbidden danger moat around a melee target');
    assert.equal(matrix([enemy],{role:'melee'}).matrix.get(20,20),255,'target cell remains occupied');
});

test('terrain bases, walls, living occupancy, own origin and dead occupants are preserved',()=>{
    const e=unit('e',20,20),friend=unit('friend',19,19,['heal'],{my:true}),dead=unit('dead',21,19,['move'],{my:true,hits:0});
    const r=matrix([e],{creeps:[actor(),e,friend,dead],terrainAt:p=>
        p.x===18&&p.y===20?1:p.y===21?2:0});
    assert.equal(r.matrix.get(18,20),255);assert.equal(r.matrix.get(19,19),255);
    assert.equal(r.matrix.get(20,20),255);assert.equal(r.matrix.get(21,19),26,'dead occupant adds no blocker');
    assert.equal(r.matrix.get(19,20),26);assert.equal(r.matrix.get(19,21),34,'same danger retains eight extra swamp cost');
    assert.equal(r.matrix.get(60,21),0,'unpenalized swamp keeps API terrain default');
    assert.equal(r.matrix.get(5,5),0,'own origin is not an occupancy blocker');
});

test('overlapping functioning weapons accumulate independently; saturation never turns danger into a wall',()=>{
    const enemies=Array.from({length:14},(_,i)=>unit(String(i),20+i%4,20+Math.floor(i/4),Array(50).fill('ranged_attack')));
    const r=matrix(enemies),reverse=matrix([...enemies].reverse());
    assert.equal(r.layers.ranged[index(19,20)],550);assert.equal(r.matrix.get(19,20),254);
    assert.deepEqual(r.layers,reverse.layers);assert.deepEqual(r.matrix.data,reverse.matrix.data);
    assert.equal(r.matrix.get(20,20),255);
});

test('fresh matrices remove moved, dead and absent enemies without persistent trails',()=>{
    const e=unit('e',20,20),state=observe(1,[e]).state;
    const first=matrix([e],{state});assert(first.matrix.get(19,20)>0);
    const moved=unit('e',21,20),next=observe(2,[moved],state).state;
    const second=matrix([moved],{state:next,tick:2});
    assert.equal(second.layers.possibleMelee[index(18,20)],0);assert(first.layers.possibleMelee[index(18,20)]>0);
    assert.equal(second.matrix.get(20,20),26,'old occupied cell becomes current threat, not a lingering255');
    const empty=observe(3,[],next).state,third=matrix([],{state:empty,tick:3});
    assert.equal(third.matrix.get(20,20),0);assert.equal(third.matrix.get(21,20),0);
    assert.equal(first.matrix.get(20,20),255,'earlier output is not mutated by a rebuild');
});

test('stale tick, position, fatigue, weapon or roster bindings decline before matrix allocation',()=>{
    const e=unit('e',20,20),state=observe(1,[e]).state;
    for(const opts of [{tick:2},{creeps:[actor(),{...e,x:21}]},{creeps:[actor(),{...e,fatigue:1}]},
        {creeps:[actor(),unit('e',20,20,['ranged_attack','move'])]},{creeps:[actor()]},
        {actorId:'missing'},{complete:false},{role:'unknown'},{role:'__proto__'}]){
        const r=matrix([e],{state,...opts});assert.equal(r.matrix,null);assert.equal(r.work.matrixAllocations,0);
        assert.equal(r.work.terrainReads,0);
    }
});

test('malformed/oversized occupancy is not converted into an empty safe matrix',()=>{
    const e=unit('e',20,20);
    for(const creeps of [null,Array(29).fill(e),[actor(),e,e],[actor(),{...e,body:[null]}],
        [actor(),...Array.from({length:15},(_,i)=>unit(String(i),20+i,20))],
        [e],new Array(1)])assert.equal(matrix([e],{creeps}).matrix,null);
});

test('unknown terrain and injected API failures expose no partial matrix or layers',()=>{
    for(const options of [
        {terrainAt:()=>undefined},{terrainAt:p=>p.x===99&&p.y===99?undefined:0},
        {terrainAt:()=>{throw Error('injected terrain');}},
        {CostMatrix:class{constructor(){throw Error('injected matrix');}}},
        {CostMatrix:class{}},{CostMatrix:class extends TestCostMatrix{set(){throw Error('injected write');}}},
    ]){
        const r=matrix([unit('e',20,20)],options);assert.equal(r.matrix,null);assert.equal(r.layers,null);
        assert(r.work.matrixAllocations<=1&&r.work.terrainReads<=10000&&r.work.matrixWrites<=10000);
    }
});

test('map edges clip reach envelopes without coordinates outside the matrix',()=>{
    for(const [x,y]of [[0,0],[99,99],[0,99],[99,0]]){
        const r=matrix([unit('e',x,y,['ranged_attack','move'])]);assert.equal(r.reason,'ready');
        assert.equal(r.work.enemyCells,25);assert.equal(r.matrix.get(x,y),255);
    }
});

test('maximum construction work is explicit for all four role matrices, with zero searches',()=>{
    const enemies=Array.from({length:14},(_,i)=>unit('e'+i,40+i%4,40+Math.floor(i/4),
        [...Array(48).fill('ranged_attack'),'attack','move']));
    const friends=Array.from({length:14},(_,i)=>unit('a'+i,5+i,5,Array(50).fill('move'),{my:true}));
    const state=deepFreeze(observe(1,enemies).state),creeps=deepFreeze([...friends,...enemies]);
    let reads=0;const before=snapshot({state,creeps}),sum={enemyCells:0,terrainReads:0,matrixWrites:0};
    for(const role of ['scout','healer','ranged','melee']){
        const r=matrix(enemies,{state,creeps,actorId:'a0',role,terrainAt:()=>{reads++;return 0;}});
        assert.equal(r.reason,'ready');assert.deepEqual(r.work,{observations:28,bodyParts:1400,enemyCells:1134,
            terrainReads:10000,matrixAllocations:1,matrixWrites:10000,searches:0});
        for(const key of Object.keys(sum))sum[key]+=r.work[key];
    }
    assert.deepEqual(sum,{enemyCells:4536,terrainReads:40000,matrixWrites:40000});assert.equal(reads,40000);
    assert.equal(snapshot({state,creeps}),before);
});


test('observed movement never narrows possible reach to a guessed continuation',()=>{
    const e=unit('e',20,20,['attack','ranged_attack','move']),current=observe(2,[e]).state;
    const before=snapshot(current),expected=matrix([e],{state:current,tick:2});
    for(const motion of [{dx:0,dy:0},{dx:1,dy:0},{dx:-1,dy:1}]){
        const state={...current,enemies:[{...current.enemies[0],motion}]};
        const r=matrix([e],{state,tick:2});assert.deepEqual(r.layers,expected.layers);
        assert.deepEqual(r.matrix.data,expected.matrix.data);
    }
    assert.equal(snapshot(current),before);
});
