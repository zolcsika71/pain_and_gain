// Generated supported formation around a U-shaped obstacle. Gate-off controls
// measure the old cycle; enabled arrival assertions reject endless motion/holds.
// No replay input, engine arbitration, HP simulation or substitute loop policy.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid,flagRaidLimits,meleeTravelLimits} from '../../src/strategy/flag-raid.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
import {planMeleePassage,meleePassageLimits} from '../../src/strategy/melee-travel-passage.js';

const ids=['medic','blade','guardM0','guardM1','guardM2'];
const key=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
function arrange(w,symmetry=0){
    const transform=({x,y})=>{
        if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};
    };
    w.tick=1;
    w.myCreeps.forEach((c,i)=>{
        Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4),fatigue:1});
        for(const p of c.body)if(p.type==='ranged_attack')p.hits=0;
    });
    [[40,50],[43,50],[43,49],[43,51],[42,52]].forEach(([x,y],i)=>
        Object.assign(w.myCreeps.find(c=>c.id===ids[i]),{x,y,fatigue:0}));
    w.flags.forEach(f=>f.my=true);Object.assign(w.flags[0],{x:30,y:50,my:undefined});
    for(const p of [...w.myCreeps,...w.enemies,...w.flags])Object.assign(p,transform(p));
    const walls=new Set();
    for(let y=43;y<=57;y++)walls.add(key(transform({x:37,y})));
    for(let x=37;x<=46;x++)for(const y of [43,57])walls.add(key(transform({x,y})));
    return p=>walls.has(key(p))?1:0;
}
function verify(w,p,terrainAt){
    assert.equal(p.state.phase,'active');assert.equal(p.diagnostic.work.queries,0);
    assert(p.diagnostic.armyTargets.every(([,f])=>f===0),'fixed sole unowned objective');
    const steps=[...p.moves.values()].filter(Boolean);
    assert.equal(new Set(steps.map(key)).size,steps.length);
    for(const[id,q]of p.moves)if(q){
        assert.equal(range(w.myCreeps.find(c=>c.id===id),q),1);assert.equal(terrainAt(q),0);
        assert(!w.creeps.some(c=>c.hits>0&&key(c)===key(q)));
    }
    assert.equal(p.diagnostic.meleeTravel.pairs.length,4);
    for(const[h,f]of p.diagnostic.meleeTravel.pairs){
        const healer=w.creeps[h],fighter=w.creeps[f];
        for(const a of [healer,p.moves.get(healer.id)??healer])
            for(const b of [fighter,p.moves.get(fighter.id)??fighter])assert(range(a,b)<=3);
    }
    for(const[k,cap]of Object.entries(flagRaidLimits))if(k in p.diagnostic.work)assert(p.diagnostic.work[k]<=cap,k);
    for(const[k,cap]of Object.entries(meleeTravelLimits))assert(p.diagnostic.meleeTravel.work[k]<=cap,k);
    const passage=p.diagnostic.meleeTravel.passage;
    if(passage){
        for(const[k,cap]of Object.entries(meleePassageLimits))assert(passage.work[k]<=cap,k);
        assert.equal(passage.members.length,5);assert.equal(passage.goal,0);
    }
}
for(const enabled of [false,true])for(let symmetry=0;symmetry<8;symmetry++)test(`fixed-goal pocket passage=${enabled}, orientation=${symmetry}`,t=>{
    const w=presetFixture(),terrainAt=arrange(w,symmetry);w.creeps=[...w.myCreeps,...w.enemies];
    const context={compatible:true,groupTravelDetour:enabled,CostMatrix:TestCostMatrix,terrainAt,search:()=>assert.fail('no scout query')};
    let previous=null,arrival=null,firstRepeat=null,steps=0;const seen=new Map();
    for(let tick=1;tick<=100;tick++){
        w.tick=tick;
        if(w.myCreeps.some(c=>key(c)===key(w.flags[0]))){arrival=tick;break;}
        const positions=ids.map(id=>key(w.myCreeps.find(c=>c.id===id))).join(';');
        if(seen.has(positions))firstRepeat??={from:seen.get(positions),to:tick};else seen.set(positions,tick);
        const p=planFlagRaid(w,previous,context);verify(w,p,terrainAt);
        for(const[id,q]of p.moves)if(q){Object.assign(w.myCreeps.find(c=>c.id===id),q);steps++;}
        previous=p.state;
    }
    assert(steps>0,'the declared passage must exercise movement');
    if(enabled)assert(arrival!==null&&arrival<=60,'the supported formation must reach the fixed goal, not merely stop reversing');
    t.diagnostic(JSON.stringify({symmetry,arrival,firstRepeat,distinctConfigurations:seen.size,steps}));
});

for(let mask=0;mask<32;mask++)test(`passage supports independent displacement subset ${mask}`,()=>{
    const w=presetFixture(),terrainAt=arrange(w);w.creeps=[...w.myCreeps,...w.enemies];let previous=null;
    for(let tick=1;tick<=12;tick++){
        w.tick=tick;const p=planFlagRaid(w,previous,{compatible:true,groupTravelDetour:true,CostMatrix:TestCostMatrix,
            terrainAt,search:()=>assert.fail('no scout query')});verify(w,p,terrainAt);
        for(const[id,q]of p.moves)if(q&&(mask&(1<<ids.indexOf(id))))Object.assign(w.myCreeps.find(c=>c.id===id),q);
        previous=p.state;
    }
});
for(const change of ['injury','healer-loss','pressure','capture'])test(`passage releases on fresh ${change}`,()=>{
    const w=presetFixture(),terrainAt=arrange(w);w.creeps=[...w.myCreeps,...w.enemies];
    const context={compatible:true,groupTravelDetour:true,CostMatrix:TestCostMatrix,terrainAt,search:()=>assert.fail('no scout query')};
    const p=planFlagRaid(w,null,context);assert.equal(p.diagnostic.meleeTravel.passage.status,'planned');
    w.tick=2;const healer=w.myCreeps.find(c=>c.id==='medic');
    if(change==='injury')healer.hits=Math.floor(healer.hitsMax*.79);
    if(change==='healer-loss')healer.hits=0;
    if(change==='pressure')Object.assign(w.enemies.find(c=>c.body.some(p=>p.type==='attack')),{x:31,y:50});
    if(change==='capture')w.flags[0].my=true;
    const q=planFlagRaid(w,p.state,context);assert.equal(q.state.phase,'active');assert.equal(q.diagnostic.meleeTravel?.passage,undefined);
    assert.equal(q.moves.size,change==='healer-loss'?13:14,'release retains owned decisions for every living actor');
});
test('maximum passage field is bounded and an oversized window rejects before terrain work',()=>{
    const w=presetFixture();arrange(w);const group=ids.map(id=>w.myCreeps.find(c=>c.id===id));
    for(const c of group){c.x-=20;c.y-=19;}Object.assign(w.flags[0],{x:39,y:49});
    // x20..39 and y30..49 with ten-cell padding produce exactly40x40.
    let reads=0;const options={read:()=>{reads++;return 0;},danger:new Set(),reserved:new Set()};
    const p=planMeleePassage(w,group,w.flags[0],options);assert.equal(p.status,'planned',p.reason);
    assert.equal(p.work.nodes,1600);assert.equal(p.work.edges,12800);
    assert.equal(p.work.cells,1936);assert(reads<=p.work.cells+40);
    for(const[k,cap]of Object.entries(meleePassageLimits))assert(p.work[k]<=cap,k);
    w.flags[0].x=40;reads=0;const q=planMeleePassage(w,group,w.flags[0],options);
    assert.equal(q.reason,'window-limit');assert.equal(reads,0);
});
test('reserved cells and narrow goals cannot become assumed vacancies',()=>{
    const w=presetFixture(),terrainAt=arrange(w),group=ids.map(id=>w.myCreeps.find(c=>c.id===id));
    const options={read:terrainAt,danger:new Set(),reserved:new Set()};
    const p=planMeleePassage(w,group,w.flags[0],options);assert.equal(p.status,'planned');
    const next=p.moves.get('medic');assert(next);const reserved=new Set([next.y*100+next.x]);
    const q=planMeleePassage(w,group,w.flags[0],{...options,reserved});
    assert([...q.moves.values()].filter(Boolean).every(c=>!reserved.has(c.y*100+c.x)));
    const blocked=planMeleePassage(w,group,w.flags[0],{...options,read:c=>range(c,w.flags[0])===1?1:terrainAt(c)});
    assert.equal(blocked.reason,'goal-clearance');assert.equal(blocked.moves.size,0);
});
test('real loop holds on failed scheduling and releases the passage on fresh pressure',async t=>{
    let terrainAt;
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},configure:o=>{terrainAt=arrange(o);}});
    w.spacing.terrainAt=terrainAt;w.searchPath=()=>assert.fail('no scout query');w.returns.set('medic',-11);
    w.step(1);assert.equal(w.game.flagRaid.meleeTravel.passage.status,'planned');
    w.observe(w.calls.filter(c=>c.method==='move'&&c.id!=='medic'));
    w.step(2);assert.equal(w.game.flagRaid.phase,'active');
    const healer=w.actor('medic');Object.assign(w.enemies.find(c=>c.body.some(p=>p.type==='attack')),{x:healer.x-9,y:healer.y});
    w.step(3);assert.equal(w.game.flagRaid.phase,'active');assert.equal(w.game.flagRaid.meleeTravel?.passage,undefined);
    assert.equal(w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement').length,14);
});
for(const id of ['medic','blade'])test(`fatigued ${id} retains a safe owned hold during passage`,()=>{
    const w=presetFixture(),terrainAt=arrange(w);w.creeps=[...w.myCreeps,...w.enemies];
    w.myCreeps.find(c=>c.id===id).fatigue=2;
    const p=planFlagRaid(w,null,{compatible:true,groupTravelDetour:true,CostMatrix:TestCostMatrix,terrainAt,
        search:()=>assert.fail('no scout query')});verify(w,p,terrainAt);
    assert.equal(p.diagnostic.meleeTravel.passage.status,'planned');assert.equal(p.moves.get(id),null);
});
test('real loop transports the pocket assessment with one movement pass',async t=>{
    let terrainAt;
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidGroupTravelDetourExperiment:true},configure:o=>{terrainAt=arrange(o);}});
    w.spacing.terrainAt=terrainAt;w.searchPath=()=>assert.fail('no scout query');
    let arrival=null;const seen=new Set();let repeat=false;
    for(let tick=1;tick<=100;tick++){
        if(w.myCreeps.some(c=>key(c)===key(w.flags[0]))){arrival=tick;break;}
        const state=ids.map(id=>key(w.actor(id))).join(';');repeat||=seen.has(state);seen.add(state);
        w.step(tick);const calls=w.calls.filter(c=>c.method==='move');
        assert.equal(w.game.flagRaid.phase,'active');assert.equal(w.game.flagRaid.work.queries,0);
        assert.equal(new Set(calls.map(c=>c.id)).size,calls.length);assert(!w.calls.some(c=>c.method==='moveTo'));
        assert.equal(w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement').length,14);
        assert(w.logs.some(r=>r.type==='evidence-coverage'));
        for(const c of calls)assert.equal(terrainAt(c),0);w.observe(calls);
    }
    assert(arrival!==null&&arrival<=60,'real-loop configuration must reach the shared passage implementation');
    t.diagnostic(JSON.stringify({arrival,repeat,distinctConfigurations:seen.size}));
});
