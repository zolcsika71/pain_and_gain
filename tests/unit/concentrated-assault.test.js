// Isolated invented combat geometry; supplied movement/damage/capture are not
// Arena resolutions. Candidate is never imported by the live loop.
import test from 'node:test';
import {world} from '../fixtures/concentrated-assault-world.js';
import assert from 'node:assert/strict';
import {range,cell} from '../fixtures/local-melee-recovery-world.js';
import {planConcentratedAssault,assaultLimits} from '../fixtures/concentrated-assault-candidate.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {planFlagContest} from '../../src/strategy/flag-raid-contest.js';
import {moveCreeps,executeTactics} from '../../src/arena/execute.js';
import {applyMeleeFocus,selectCombatDecision} from '../../src/tactics/combat.js';

function plan(w,previous=null){
    const before=JSON.stringify([w.o,previous]);const p=planConcentratedAssault(w.o,previous,{read:w.read});
    assert.equal(JSON.stringify([w.o,previous]),before);
    assert(p.work.neighbours<=assaultLimits.neighbours);assert(p.work.supportPairs<=assaultLimits.supportPairs);
    if(p.phase==='approach')for(const k of ['cells','nodes','edges'])assert(p.work[k]<=assaultLimits[k],k);
    const next=[...p.moves.values()].filter(Boolean);assert.equal(new Set(next.map(cell)).size,next.length);
    for(const[id,q]of p.moves)if(q){assert.equal(range(w.o.myCreeps.find(c=>c.id===id),q),1);assert.equal(w.read(q),0);assert(!w.o.creeps.some(c=>c.hits>0&&cell(c)===cell(q)));}
    if(['active','withdraw'].includes(p.state.phase)&&p.phase!=='assemble'){
        assert(secondaryStepSupport(w.o.myCreeps,p.state.ids,p.moves));
        for(let mask=0;mask<32;mask++){
            const positions=p.state.ids.map((id,i)=>mask&(1<<i)?p.moves.get(id)??w.o.myCreeps.find(c=>c.id===id):w.o.myCreeps.find(c=>c.id===id));
            assert(positions.slice(1).every(c=>range(c,positions[0])<=3));
        }
    }
    if(p.state.phase==='withdraw')for(const[id,q]of p.moves)if(q){
        const c=w.o.myCreeps.find(c=>c.id===id);
        // Independently check enemy envelope membership, not the planner's score.
        for(const e of w.o.enemies.filter(e=>e.hits>0)){
            const mobile=e.body.some(p=>p.type==='move'&&p.hits>0)?1:0;
            for(const[type,reach]of [['attack',1],['ranged_attack',3]])
                if(e.body.some(p=>p.type===type&&p.hits>0)&&range(c,e)>reach+mobile)
                    assert(range(q,e)>reach+mobile,`${id} entered ${e.id} ${type} reach`);
        }
    }
    return p;
}
function execute(w,p){
    w.calls=[];
    const owned=new Map(w.o.myCreeps.map(c=>[c.id,p.moves.get(c.id)??null]));
    moveCreeps(w.o.myCreeps,w.o.enemies,w.goal,new Map(),new Map(),null,null,null,false,null,
        {creeps:w.o.creeps,terrainAt:w.read,flags:w.o.flags},null,owned,'contest');
    executeTactics(w.o.myCreeps,w.o.enemies,w.o.myCreeps.filter(c=>c.hits<c.hitsMax),null,w.o,false,false,false,null,p.focus);
    for(const c of w.o.myCreeps)assert(w.calls.filter(a=>a.actor===c.id&&['move','moveTo'].includes(a.method)).length<=1);
}
function supply(w,p,mask=31){
    for(const[id,q]of p.moves)if(q&&(mask&(1<<p.state.ids.indexOf(id))))Object.assign(w.o.myCreeps.find(c=>c.id===id),q);
    w.o.tick++;
}
for(let symmetry=0;symmetry<8;symmetry++)test(`five-member candidate assembles and reaches real executor melee calls, orientation=${symmetry}`,t=>{
    const w=world(symmetry),old=planFlagContest(w.o,null,null,{read:w.read,occupied:new Set(w.o.creeps.map(cell)),localGroup:true,groupTravelDetour:true});
    assert.equal(old.diagnostic.reason,'no-supported-advantage');assert.equal(old.moves.size,0);
    let p=plan(w),attacked=false,assembled=false;
    assert.equal(p.phase,'assemble');
    for(let i=0;i<45&&p.state.phase==='active';i++){
        execute(w,p);assembled||=p.phase==='approach';
        if(w.calls.filter(a=>a.method==='attack'&&a.target===p.focus?.target.id).length===4){attacked=true;break;}
        supply(w,p);p=plan(w,p.state);
    }
    assert(assembled);assert(attacked,JSON.stringify({p,positions:w.group.map(c=>[c.id,c.x,c.y])}));
    t.diagnostic(JSON.stringify({orientation:symmetry,firstFourAttackTick:w.o.tick,start:p.state.started,deadline:p.state.started+48}));
});
for(let mask=0;mask<32;mask++)test(`all independent five-member arrivals preserve support, mask=${mask}`,()=>{
    const w=world();Object.assign(w.group[4],{x:30,y:42});const p=plan(w);
    assert.equal(p.phase,'approach');assert([...p.moves.values()].some(Boolean));
    supply(w,p,mask);assert(secondaryStepSupport(w.o.myCreeps,p.state.ids,new Map()));
    const q=plan(w,p.state);assert.equal(q.state.phase,'active');
});
test('unchanged observations cannot extend the fixed assault clock',()=>{
    const w=world();let p=plan(w);const started=w.o.tick;
    for(let tick=started+1;tick<=started+48;tick++){w.o.tick=tick;p=plan(w,p.state);}
    assert.equal(p.state.reason,'deadline');w.o.tick++;assert.equal(plan(w,p.state).state.reason,'deadline');
});
test('blocked terrain grants no move or imaginary assembly',()=>{
    const w=world();w.read=()=>1;const p=plan(w);assert.equal(p.phase,'assemble');assert.equal(p.moves.size,0);
});
test('capture is only accepted from a later observed owner',()=>{
    const w=world();let p=plan(w);supply(w,p);w.goal.my=true;p=plan(w,p.state);
    assert.equal(p.state.reason,'capture-observed');assert.equal(p.moves.size,0);assert.equal(p.focus,null);
});
test('health reserve uses no promised heal and owns withdrawal before two possible volleys',()=>{
    const w=world();let p=plan(w);
    while(range(w.group[1],w.o.enemies.find(c=>c.id==='foe3'))>1){supply(w,p);p=plan(w,p.state);assert.equal(p.state.phase,'active');}
    supply(w,p);w.group[1].hits=240;w.group[1].body.forEach(part=>part.hits=15);
    p=plan(w,p.state);assert.equal(p.state.reason,'health-reserve');assert.equal(p.state.phase,'withdraw');assert.equal(p.moves.size,5);assert.equal(p.focus,null);
});
test('injury still uses the existing healing selector/executor exactly once',()=>{
    const w=world();Object.assign(w.group[4],{x:30,y:42});const p=plan(w);
    w.group[1].hits-=100;w.group[1].body[0].hits=0;execute(w,p);
    assert.deepEqual(w.calls.filter(a=>a.actor===w.group[0].id&&['heal','rangedHeal'].includes(a.method)),
        [{actor:w.group[0].id,method:'heal',target:w.group[1].id}]);
});
for(const [name,mutate,reason]of[
    ['new reserve',w=>Object.assign(w.o.enemies.find(c=>c.id==='foe4'),{x:49,y:39}),'strength'],
    ['lost MOVE',w=>w.group[1].body.filter(p=>p.type==='move').forEach(p=>p.hits=0),'capability-or-support'],
    ['outside weapon',w=>Object.assign(w.o.myCreeps.find(c=>c.id==='bow1'),{x:30,y:39}),'capability-or-support'],
    ['gap',w=>w.o.tick++,'state-binding'],
    ['unproposed displacement',w=>w.group[1].x+=5,'observation-binding'],
    ['changed objective geometry',w=>w.goal.x++,'observation-binding'],
])test(`continuation releases on ${name}`,()=>{
    const w=world();let p=plan(w);supply(w,p);mutate(w);p=plan(w,p.state);assert.equal(p.state.reason,reason);assert.equal(p.moves.size,0);
});
test('melee focus redirects competing adjacent targets without adding an attack',()=>{
    const w=world(),c=w.group[1],target=w.o.enemies.find(c=>c.id==='foe3'),decoy=w.o.enemies.find(c=>c.id==='foe1');
    Object.assign(c,{x:49,y:40});Object.assign(decoy,{x:49,y:39});
    const baseline=selectCombatDecision(c,w.o.enemies,null);assert.equal(baseline.actions[0].target,decoy);
    const focused=applyMeleeFocus(baseline,c,w.o.enemies,{target,participants:[c]});
    assert.equal(focused.actions.length,baseline.actions.length);assert.equal(focused.actions[0].target,target);
    assert.equal(baseline.actions[0].target,decoy);
    for(const focus of [null,{target,participants:[]},{target:{...target},participants:[c]}])assert.equal(applyMeleeFocus(baseline,c,w.o.enemies,focus),baseline);
    Object.assign(target,{x:52,y:40});assert.equal(applyMeleeFocus(baseline,c,w.o.enemies,{target,participants:[c]}),baseline);
});
test('focus cannot create an action suppressed by healing or arm a hybrid',()=>{
    const w=world(),c=w.group[1],target=w.o.enemies.find(c=>c.id==='foe3');Object.assign(c,{x:49,y:40});
    const focus={target,participants:[c]},suppressed=selectCombatDecision(c,w.o.enemies,{method:'heal',target:c});
    assert.equal(applyMeleeFocus(suppressed,c,w.o.enemies,focus),suppressed);
    const baseline=selectCombatDecision(c,w.o.enemies,null);c.body.push({type:'ranged_attack',hits:0});
    assert.equal(applyMeleeFocus(baseline,c,w.o.enemies,focus),baseline);
});
test('explicit melee focus changes four executor targets; omitted focus retains baseline splitting',()=>{
    const w=world(),target=w.o.enemies.find(c=>c.id==='foe3'),decoy=w.o.enemies.find(c=>c.id==='foe1');
    Object.assign(w.group[0],{x:47,y:40});Object.assign(decoy,{x:50,y:41});
    [[49,39],[49,40],[49,41],[50,39]].forEach(([x,y],i)=>Object.assign(w.group[i+1],{x,y}));
    const moves=new Map(w.group.map(c=>[c.id,null]));execute(w,{moves,focus:null});
    const baseline=w.calls.filter(a=>a.method==='attack');assert.equal(baseline.length,4);assert(baseline.some(a=>a.target!==target.id));
    execute(w,{moves,focus:{target,participants:w.group.slice(1)}});
    const focused=w.calls.filter(a=>a.method==='attack');assert.equal(focused.length,4);assert(focused.every(a=>a.target===target.id));
});
test('observed guard removal permits flag entry without inventing a capture',()=>{
    const w=world();let p=plan(w);
    while(range(w.group[1],w.o.enemies.find(c=>c.id==='foe3'))>1){supply(w,p);p=plan(w,p.state);assert.equal(p.state.phase,'active');}
    supply(w,p);
    // Explicit fixture observation, NOT damage calculated from accepted attacks.
    for(const c of w.o.enemies.filter(c=>range(c,w.goal)<=12)){c.hits=0;c.body.forEach(part=>part.hits=0);}
    p=plan(w,p.state);assert.equal(p.state.phase,'active');assert.equal(w.goal.my,false);
    assert([...p.moves.values()].some(q=>q&&cell(q)===cell(w.goal)));
    supply(w,p);w.goal.my=true;assert.equal(plan(w,p.state).state.reason,'capture-observed');
});

function contact(symmetry=0){
    const w=world(symmetry);let p=plan(w);
    for(let i=0;i<40;i++){
        execute(w,p);
        if(w.calls.filter(a=>a.method==='attack'&&a.target===p.focus?.target.id).length===4){
            supply(w,p);return {w,previous:p.state};
        }
        supply(w,p);p=plan(w,p.state);assert.equal(p.state.phase,'active');
    }
    assert.fail('contact not reached');
}
function lose(c,type,count){
    for(const p of c.body.filter(p=>p.type===type&&p.hits>0).slice(0,count)){c.hits-=p.hits;p.hits=0;}
    assert.equal(c.hits,c.body.reduce((sum,p)=>sum+p.hits,0));
}
for(const [name,mutate,reason]of[
    ['six ATTACK parts',w=>lose(w.group[1],'attack',6),'strength'],
    ['all ATTACK parts',w=>lose(w.group[1],'attack',50),'capability-or-support'],
    ['all MOVE parts',w=>lose(w.group[1],'move',50),'capability-or-support'],
    ['three HEAL parts',w=>lose(w.group[0],'heal',3),'healing-capacity'],
])test(`contact attrition owns five withdrawal intents after ${name}`,()=>{
    const {w,previous}=contact();mutate(w);const p=plan(w,previous);
    assert.equal(p.state.phase,'withdraw');assert.equal(p.state.reason,reason);assert.equal(p.moves.size,5);assert.equal(p.focus,null);
    assert.equal(p.state.withdrawUntil,w.o.tick+5);
    for(const c of w.group)if(!c.body.some(p=>p.type==='move'&&p.hits>0))assert.equal(p.moves.get(c.id),null);
    execute(w,p);assert(w.calls.some(a=>['heal','rangedHeal'].includes(a.method)));
});
test('sequential observed attack loss crosses the original strength threshold',()=>{
    const {w,previous}=contact();lose(w.group[1],'attack',1);let p=plan(w,previous);
    assert.equal(p.state.phase,'active');supply(w,p);lose(w.group[1],'attack',5);p=plan(w,p.state);
    assert.equal(p.state.phase,'withdraw');assert.equal(p.state.reason,'strength');
});
test('zero HEAL is an explicit unsupported failure, never certified withdrawal',()=>{
    const {w,previous}=contact();lose(w.group[0],'heal',50);const p=plan(w,previous);
    assert.equal(p.state.phase,'finished');assert.equal(p.state.reason,'withdrawal-support-unavailable');assert.equal(p.moves.size,0);
});
for(let symmetry=0;symmetry<8;symmetry++)test(`withdrawal preserves injured healing bands under all partial arrivals, orientation=${symmetry}`,()=>{
    const {w,previous}=contact(symmetry);lose(w.group[0],'heal',1);
    // Includes the currently adjacent melee when the contact geometry has one.
    for(const c of w.group.slice(1))lose(c,'move',1);
    const p=plan(w,previous);assert.equal(p.state.phase,'withdraw');
    assert.equal(p.withdrawal,'progress');
    for(let mask=0;mask<32;mask++){
        const positions=p.state.ids.map((id,i)=>mask&(1<<i)?p.moves.get(id)??w.o.myCreeps.find(c=>c.id===id):w.o.myCreeps.find(c=>c.id===id));
        positions.slice(1).forEach((c,i)=>{
            const original=w.o.myCreeps.find(c=>c.id===p.state.ids[i+1]);
            assert(range(c,positions[0])<=(range(original,w.group[0])<=1?1:3));
        });
    }
});
test('blocked withdrawal retains five holds and expires without extending the clock',()=>{
    const {w,previous}=contact();lose(w.group[0],'heal',1);w.read=()=>1;
    let p=plan(w,previous);const deadline=p.state.withdrawUntil;
    for(let i=0;i<5;i++){
        assert.equal(p.state.phase,'withdraw');assert.equal(p.withdrawal,'blocked');assert.equal(p.moves.size,5);
        assert([...p.moves.values()].every(q=>q===null));assert.equal(p.state.withdrawUntil,deadline);
        supply(w,p,0);p=plan(w,p.state);
    }
    assert.equal(w.o.tick,deadline);assert.equal(p.state.reason,'withdrawal-deadline');assert.equal(p.state.phase,'finished');
});
test('recovered HP and HEAL do not rearm or renew withdrawal',()=>{
    const {w,previous}=contact();lose(w.group[0],'heal',1);let p=plan(w,previous);const deadline=p.state.withdrawUntil;
    supply(w,p,0);w.group[0].body.forEach(p=>p.hits=100);w.group[0].hits=w.group[0].hitsMax;
    p=plan(w,p.state);assert.equal(p.state.phase,'withdraw');assert.equal(p.state.reason,'healing-capacity');assert.equal(p.state.withdrawUntil,deadline);
});
test('fatigue and an outside wounded dependent hold their actors during withdrawal',()=>{
    const {w,previous}=contact();lose(w.group[0],'heal',1);w.group[1].fatigue=1;
    const outside=w.o.myCreeps.find(c=>!w.group.includes(c));lose(outside,'move',1);Object.assign(outside,{x:w.group[0].x-1,y:w.group[0].y});
    const p=plan(w,previous);assert.equal(p.state.phase,'withdraw');assert.equal(p.moves.get(w.group[0].id),null);assert.equal(p.moves.get(w.group[1].id),null);
});
for(const [name,mutate,reason]of[
    ['gap',w=>w.o.tick++,'state-binding'],
    ['displacement',w=>w.group[1].x+=5,'observation-binding'],
    ['geometry',w=>w.goal.x++,'observation-binding'],
])test(`withdrawal rejects changed ${name}`,()=>{
    const {w,previous}=contact();lose(w.group[0],'heal',1);const p=plan(w,previous);supply(w,p,0);mutate(w);
    const q=plan(w,p.state);assert.equal(q.state.phase,'finished');assert.equal(q.state.reason,reason);
});
test('withdrawal clears only after an explicitly supplied quiet observation',()=>{
    const {w,previous}=contact();lose(w.group[0],'heal',1);const p=plan(w,previous);supply(w,p,0);
    // External observation, not a predicted result of our attack or retreat calls.
    for(const c of w.o.enemies.filter(c=>range(c,w.goal)<=12)){c.hits=0;c.body.forEach(p=>p.hits=0);}
    const q=plan(w,p.state);assert.equal(q.state.phase,'finished');assert.equal(q.state.reason,'withdrawal-clear');
});
test('new pressure preserves an injured adjacent weapon direct-heal band in every outcome',()=>{
    const w=world();Object.assign(w.group[4],{x:30,y:42});let p=plan(w);supply(w,p,0);
    lose(w.group[1],'move',1);assert.equal(range(w.group[1],w.group[0]),1);
    // Newly observed reinforcement breaks strength without moving our members.
    Object.assign(w.o.enemies.find(c=>c.id==='foe4'),{x:33,y:39});
    p=plan(w,p.state);assert.equal(p.state.phase,'withdraw');assert.equal(p.state.reason,'strength');
    for(let mask=0;mask<32;mask++){
        const next=c=>mask&(1<<p.state.ids.indexOf(c.id))?p.moves.get(c.id)??c:c;
        assert(range(next(w.group[1]),next(w.group[0]))<=1);
    }
});
for(let mask=0;mask<32;mask++)test(`partial withdrawal observation remains bound without rearming, mask=${mask}`,()=>{
    const {w,previous}=contact();lose(w.group[0],'heal',1);const p=plan(w,previous);supply(w,p,mask);
    const q=plan(w,p.state);assert.equal(q.state.phase,'withdraw');assert.equal(q.state.withdrawUntil,p.state.withdrawUntil);
    assert.equal(q.state.started,previous.started);assert.equal(q.state.reason,'healing-capacity');
});
for(const trigger of ['deadline','capture-observed'])test(`contact ${trigger} withdraws instead of dropping movement ownership`,()=>{
    const {w,previous}=contact();let p;
    if(trigger==='capture-observed'){w.goal.my=true;p=plan(w,previous);}
    else{
        p=plan(w,previous);
        while(w.o.tick<previous.started+48){supply(w,p,0);p=plan(w,p.state);}
    }
    assert.equal(p.state.phase,'withdraw');assert.equal(p.state.reason,trigger);assert.equal(p.moves.size,5);
});
