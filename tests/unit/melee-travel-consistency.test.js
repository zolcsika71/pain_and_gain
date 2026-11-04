// Declared generated geometry and supplied move/ownership observations only.
// This is not a replay reconstruction, capture engine or combat simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {planFlagRaid,flagRaidLimits,meleeTravelLimits} from '../../src/strategy/flag-raid.js';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';

const ids=['medic','blade','guardM0','guardM1','guardM2'];
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const key=p=>`${p.x},${p.y}`;
const context={compatible:true,CostMatrix:TestCostMatrix,terrainAt:()=>0,
    search:()=>assert.fail('fatigued scouts must not search')};
function arrange(w){
    w.tick=1;
    w.myCreeps.forEach((c,i)=>{
        Object.assign(c,{x:10+i%4,y:80+Math.floor(i/4),fatigue:1});
        for(const p of c.body)if(p.type==='ranged_attack')p.hits=0;
    });
    [[40,50],[43,50],[43,49],[43,51],[42,52]].forEach(([x,y],i)=>
        Object.assign(w.myCreeps.find(c=>c.id===ids[i]),{x,y,fatigue:0}));
    w.flags.forEach(f=>f.my=true);
    Object.assign(w.flags[0],{x:30,y:50,my:undefined});
    Object.assign(w.flags[1],{x:55,y:50,my:undefined});
    return w;
}
function world(symmetry=0){
    const w=arrange(presetFixture());w.creeps=[...w.myCreeps,...w.enemies];
    for(const p of [...w.creeps,...w.flags]){
        if(symmetry&1)[p.x,p.y]=[p.y,p.x];if(symmetry&2)p.x=99-p.x;if(symmetry&4)p.y=99-p.y;
    }
    return w;
}
function verify(w,p,terrainAt=context.terrainAt){
    assert.equal(p.state.phase,'active');
    const steps=[...p.moves.values()].filter(Boolean);
    assert.equal(new Set(steps.map(key)).size,steps.length);
    for(const[id,q]of p.moves)if(q){
        assert.equal(range(w.myCreeps.find(c=>c.id===id),q),1);assert.equal(terrainAt(q),0);
        assert(!w.creeps.some(c=>c.hits>0&&key(c)===key(q)));
    }
    for(const[h,f]of p.diagnostic.meleeTravel?.pairs??[]){
        const healer=w.creeps[h],fighter=w.creeps[f];
        for(const a of [healer,p.moves.get(healer.id)??healer])
            for(const b of [fighter,p.moves.get(fighter.id)??fighter])assert(range(a,b)<=3);
    }
    for(const[k,cap]of Object.entries(flagRaidLimits))if(k in p.diagnostic.work)assert(p.diagnostic.work[k]<=cap,k);
    for(const[k,cap]of Object.entries(meleeTravelLimits))if(p.diagnostic.meleeTravel)assert(p.diagnostic.meleeTravel.work[k]<=cap,k);
    assert.equal(p.diagnostic.work.queries,0);
}
function observe(w,p,mask=31){
    for(const[id,q]of p.moves)if(q&&(mask&(1<<ids.indexOf(id))))Object.assign(w.myCreeps.find(c=>c.id===id),q);
}
for(let symmetry=0;symmetry<8;symmetry++)test(`supported competing flags make direct progress, orientation=${symmetry}`,()=>{
    const w=world(symmetry);let previous=null,first=null,second=null;
    for(let tick=1;tick<=60;tick++){
        w.tick=tick;
        // Supply ownership on the observation after arrival, never from a call return.
        for(const f of w.flags)if(w.myCreeps.some(c=>key(c)===key(f)))f.my=true;
        if(w.flags[0].my===true)first??=tick;
        if(w.flags.every(f=>f.my===true)){second=tick;break;}
        const p=planFlagRaid(w,previous,context);verify(w,p);observe(w,p);previous=p.state;
    }
    assert(first!==null&&first<=12,`first flag observed at ${first}`);
    assert(second!==null&&second<=35,`both flags observed at ${second}`);
});

for(let mask=0;mask<32;mask++)test(`five supported actors accept independent observed subset ${mask}`,()=>{
    const w=world();let previous=null;
    for(let tick=1;tick<=12;tick++){
        w.tick=tick;const p=planFlagRaid(w,previous,context);verify(w,p);
        observe(w,p,mask);previous=p.state;
    }
});
for(let symmetry=0;symmetry<8;symmetry++)test(`ownership changes redirect travel without a retained lease, orientation=${symmetry}`,()=>{
    const w=world(symmetry);let previous=null;
    for(let tick=1;tick<=15;tick++){
        w.tick=tick;
        // Alternate the only unowned goal before either can be reached.
        const target=tick%2;w.flags[0].my=target!==0;w.flags[1].my=target!==1;
        const p=planFlagRaid(w,previous,context);verify(w,p);
        assert(p.diagnostic.armyTargets.length>0);
        assert(p.diagnostic.armyTargets.every(([,f])=>f===target));
        observe(w,p);previous=p.state;
    }
});
test('unanchored ordinary traveller retains the original coordinate tie',()=>{
    const w=world();for(const c of w.myCreeps)if(c.id!=='blade')c.fatigue=1;
    const h=w.myCreeps.find(c=>c.id==='medic');h.hits=Math.floor(h.hitsMax*.79);
    const p=planFlagRaid(w,null,context);verify(w,p);
    assert.deepEqual(p.moves.get('blade'),{x:44,y:49});
});
test('current walls cancel travel and a fresh observation restores it',()=>{
    const w=world(),initial=planFlagRaid(w,null,context);verify(w,initial);observe(w,initial);
    w.tick=2;const walls=()=>1,blocked=planFlagRaid(w,initial.state,{...context,terrainAt:walls});verify(w,blocked,walls);
    assert([...blocked.moves.values()].every(p=>p===null));
    w.tick=3;const restored=planFlagRaid(w,blocked.state,context);verify(w,restored);assert(restored.moves.get('medic'));
});
for(let symmetry=0;symmetry<8;symmetry++)test(`field detour beats geometric alignment, orientation=${symmetry}`,()=>{
    const w=world(symmetry),transform=({x,y})=>{
        if(symmetry&1)[x,y]=[y,x];if(symmetry&2)x=99-x;if(symmetry&4)y=99-y;return{x,y};
    };
    w.flags[1].my=true;
    for(const[i,id]of ids.slice(2).entries())Object.assign(w.myCreeps.find(c=>c.id===id),
        transform({x:15+i,y:80}),{fatigue:1});
    // U-shaped pocket opens away from the western goal. A geometric greedy
    // replacement would not leave it; the existing field must stay primary.
    const walls=new Set();
    for(let y=43;y<=57;y++)walls.add(key(transform({x:37,y})));
    for(let x=37;x<=46;x++)for(const y of [43,57])walls.add(key(transform({x,y})));
    const terrainAt=p=>walls.has(key(p))?1:0;let previous=null,arrived=false;
    for(let tick=1;tick<=100;tick++){
        w.tick=tick;if(w.myCreeps.some(c=>key(c)===key(w.flags[0]))){arrived=true;break;}
        const p=planFlagRaid(w,previous,{...context,terrainAt});verify(w,p,terrainAt);observe(w,p);previous=p.state;
    }
    assert(arrived,'field route must escape the pocket and reach its goal');
});
test('real loop reaches both declared captures with one movement pass',async t=>{
    const w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true},configure:arrange});
    w.searchPath=context.search;w.spacing.terrainAt=()=>0;let captured=false;
    for(let tick=1;tick<=35;tick++){
        for(const f of w.flags)if(w.myCreeps.some(c=>key(c)===key(f)))f.my=true;
        if(w.flags.every(f=>f.my===true)){captured=true;break;}
        w.step(tick);assert.equal(w.game.flagRaid.phase,'active');
        const calls=w.calls.filter(c=>c.method==='move');assert(!w.calls.some(c=>c.method==='moveTo'));
        assert.equal(new Set(calls.map(c=>c.id)).size,calls.length);
        assert.equal(w.logs.filter(r=>r.type==='action-decision'&&r.channel==='movement').length,14);
        assert(w.logs.some(r=>r.type==='evidence-coverage'));w.observe(calls);
    }
    assert(captured);
});
