// Invented observations and supplied arrivals; no combat or capture simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {world} from '../fixtures/concentrated-assault-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {adoptionFlow} from '../fixtures/opening-adoption-flow-world.js';
const raidUrl=process.env.PAG_ASSAULT_PREPARATION_BASELINE?pathToFileURL(process.env.PAG_ASSAULT_PREPARATION_BASELINE):
    new URL('../../src/strategy/flag-raid.js',import.meta.url);
const {planFlagRaid}=await import(raidUrl);
const {planConcentratedAssault}=await import(new URL('./concentrated-assault.js',raidUrl));
const {groupDetourLimits}=await import(new URL('./group-travel-detour.js',raidUrl));
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=c=>`${c.x},${c.y}`;
const options={compatible:true,localGroup:true,groupTravelDetour:true,concentratedAssault:true,
    CostMatrix:TestCostMatrix,search:()=>({path:[],incomplete:true,ops:0})};
function scene(symmetry=0,distance=30){
    const w=world(symmetry);w.o.tick=1;
    [[30,40],[29,39],[31,40],[29,41],[30,42]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    Object.assign(w.goal,w.project({x:30+distance,y:40}));
    ['foe3','foe1','foe2','foe0'].forEach((id,i)=>Object.assign(w.o.enemies.find(c=>c.id===id),w.project({x:30+distance+i%2,y:40+Math.floor(i/2)})));
    return w;
}
function plan(w,previous=null,overrides={}){
    const before=JSON.stringify(w.o),p=planFlagRaid(w.o,previous,{...options,terrainAt:w.read,...overrides});
    assert.equal(JSON.stringify(w.o),before);assert.equal(p.state.phase,'active',p.state.reason);assert.equal(p.moves.size,14);
    const destinations=[...p.moves.values()].filter(Boolean);assert.equal(new Set(destinations.map(cell)).size,destinations.length);
    for(const[id,q]of p.moves)if(q){assert.equal(range(w.o.myCreeps.find(c=>c.id===id),q),1);assert.equal(w.read(q),0);assert(!w.o.creeps.some(c=>cell(c)===cell(q)));}
    const regroup=p.diagnostic.regroup;
    if(regroup){for(const[k,limit]of Object.entries(groupDetourLimits))assert(regroup.work[k]<=limit,k);assert(regroup.work.selectionChecks<=3136);}
    if(regroup?.reason==='bounded-melee-staging-follow'||p.state.assault?.phase==='active')for(let mask=0;mask<32;mask++){
        const positions=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        assert(positions.slice(1).every(c=>range(c,positions[0])<=3),'every independent movement outcome keeps support');
    }
    return p;
}
function arrive(w,p,mask=31){w.group.forEach((c,i)=>{const q=p.moves.get(c.id);if(q&&mask&(1<<i))Object.assign(c,q);});w.o.tick++;}
function stage(w=scene()){
    let p=plan(w);arrive(w,p,0);p=plan(w,p.state);
    assert.equal(p.state.assault,undefined);assert.equal(p.diagnostic.regroup?.reason,'bounded-melee-staging-follow');
    assert([...p.moves.values()].some(Boolean));return {w,p};
}
for(let symmetry=0;symmetry<8;symmetry++)test(`quiet five-member staging precedes one fixed assault clock orientation=${symmetry}`,()=>{
    const w=scene(symmetry);let p=plan(w),stages=0,started=null,contact=null;
    for(let step=0;step<70;step++){
        if(p.diagnostic.regroup?.reason==='bounded-melee-staging-follow'){
            stages++;assert.equal(p.state.assault,undefined);assert(range(w.group[0],w.goal)>24);
        }
        if(p.state.assault?.phase==='active'){
            started??=w.o.tick;assert.equal(p.state.assault.started,started);assert.equal(p.diagnostic.assault.deadline,started+48);
            if(p.meleeFocus?.participants.every(c=>range(c,p.meleeFocus.target)<=1)){contact=w.o.tick;break;}
        }
        arrive(w,p);p=plan(w,p.state);
    }
    assert(stages>0);assert(started!==null);assert(contact!==null);assert(started+48-contact>=5);
});
test('all32 supplied partial staging outcomes preserve current support and recover',()=>{
    for(let mask=0;mask<32;mask++){
        let {w,p}=stage();arrive(w,p,mask);p=plan(w,p.state);
        for(let i=0;i<40&&!p.state.assault;i++){arrive(w,p);p=plan(w,p.state);}
        assert.equal(p.state.assault?.phase,'active',`mask=${mask}`);assert.equal(p.state.assault.started,w.o.tick);
    }
});
test('failed preparation arrivals spend no assault attempt; failed assault arrivals keep its original deadline',()=>{
    let {w,p}=stage();const held=w.group.map(cell);
    for(let i=0;i<12;i++){arrive(w,p,0);p=plan(w,p.state);assert.equal(p.state.assault,undefined);assert.deepEqual(w.group.map(cell),held);}
    for(let i=0;i<40&&!p.state.assault;i++){arrive(w,p);p=plan(w,p.state);}
    assert.equal(p.state.assault?.phase,'active');const started=p.state.assault.started;
    while(w.o.tick<started+48){arrive(w,p,0);p=plan(w,p.state);}
    assert.equal(p.state.assault.reason,'deadline');assert.equal(p.state.assault.phase,'finished');
});
test('fully assembled cohort is not displaced by a cheaper remote healer preparation choice',()=>{
    const w=scene(0,38),other=w.o.myCreeps.find(c=>!w.group.includes(c)&&c.body.some(p=>p.type==='heal'));
    Object.assign(w.goal,{x:68,y:26});Object.assign(other,{x:44,y:48});
    [[30,37],[30,41],[29,42],[28,39]].forEach(([x,y],i)=>Object.assign(w.group[i+1],{x,y}));
    ['foe3','foe1','foe2','foe0'].forEach((id,i)=>Object.assign(w.o.enemies.find(c=>c.id===id),{x:68+i%2,y:26+Math.floor(i/2)}));
    const p=planConcentratedAssault(w.o,null,{read:w.read});assert.equal(p.state.phase,'finished');
    assert.equal(p.preparation?.ids[0],w.group[0].id);assert.equal(p.preparation.flagId,w.goal.id);
    const q=stage(w).p;assert.equal(w.o.creeps[q.diagnostic.regroup.members[0]].id,w.group[0].id);
});
test('nearby original assembly remains available, but cannot borrow another healer supported member',()=>{
    const w=world();assert.equal(planConcentratedAssault(w.o,null,{read:w.read}).phase,'assemble');
    const other=w.o.myCreeps.find(c=>!w.group.includes(c)&&c.body.some(p=>p.type==='heal'));
    Object.assign(other,{x:24,y:41});
    assert.equal(planConcentratedAssault(w.o,null,{read:w.read}).state.phase,'finished');
});
for(const distance of [24,25])test(`fresh close-range boundary distance=${distance}`,()=>{
    const w=scene(0,distance),p=planConcentratedAssault(w.o,null,{read:w.read});
    assert.equal(p.state.phase,distance===24?'active':'finished');assert.equal(!!p.preparation,distance===25);
});
for(const condition of ['gate-off','injury','fatigue','outside-dependent','other-healer','pressure','strength','no-deficit','spent','occupied-flag'])test(`quiet preparation preserves ${condition} exclusion`,()=>{
    const w=scene();let p=plan(w);arrive(w,p,0);const override={};
    if(condition==='gate-off')override.concentratedAssault=false;
    if(condition==='injury')w.group[1].hits--;
    if(condition==='fatigue')w.group[1].fatigue=1;
    if(condition==='outside-dependent'){
        const c=w.o.myCreeps.find(c=>c.body.every(p=>p.type==='move'));Object.assign(c,{x:30,y:39});c.hits--;
        p.state.frame.find(r=>r.id===c.id).x=c.x;p.state.frame.find(r=>r.id===c.id).y=c.y;
    }
    if(condition==='other-healer'){
        const c=w.o.myCreeps.find(c=>!w.group.includes(c)&&c.body.some(p=>p.type==='heal'));Object.assign(c,{x:29,y:38});
        p.state.frame.find(r=>r.id===c.id).x=c.x;p.state.frame.find(r=>r.id===c.id).y=c.y;
    }
    if(condition==='pressure')Object.assign(w.o.enemies.find(c=>c.id==='foe3'),{x:38,y:40});
    if(condition==='strength')Object.assign(w.o.enemies.find(c=>c.id==='foe4'),{x:59,y:39});
    if(condition==='no-deficit')w.o.flags.find(f=>f.scorePerTick===5).my=true;
    if(condition==='spent')p.state.assault={phase:'finished',reason:'deadline'};
    if(condition==='occupied-flag'){
        Object.assign(w.group[1],{x:w.goal.x,y:w.goal.y});p.state.frame.find(r=>r.id===w.group[1].id).x=w.goal.x;p.state.frame.find(r=>r.id===w.group[1].id).y=w.goal.y;
        // The supplied enemy guard vacates, but no ownership change is invented.
        Object.assign(w.o.enemies.find(c=>c.id==='foe3'),{x:62,y:42});
    }
    p=plan(w,p.state,override);assert.notEqual(p.diagnostic.regroup?.reason,'bounded-melee-staging-follow');
});
test('preparation cannot bypass the original remaining-match-time screen',()=>{
    const w=scene();w.o.tick=1980;const p=planConcentratedAssault(w.o,null,{read:w.read});
    assert.equal(p.state.phase,'finished');assert.equal(p.preparation,undefined);
});
for(const blocked of [1,2])test(`blocked terrain=${blocked} cannot produce a preparation move`,()=>{
    const w=scene();w.read=()=>blocked;let p=plan(w);arrive(w,p,0);p=plan(w,p.state);
    assert.equal(p.state.assault,undefined);assert([...p.moves.values()].every(q=>q===null));
});
test('real loop owns staging holds/steps and starts the assault only after observed preparation',async t=>{
    const source=scene(),w=await adoptionFlow(t,{opening:false,probe:false,adoption:false,
        configurationOverrides:{flagRaidExperiment:true,raidLocalGroupExperiment:true,raidGroupTravelDetourExperiment:true,raidConcentratedAssaultExperiment:true},configure(w){
            for(const c of w.spacing.creeps){const p=source.o.creeps.find(p=>p.id===c.id);Object.assign(c,{x:p.x,y:p.y});}
            for(const f of w.flags)Object.assign(f,source.o.flags.find(p=>p.id===f.id));
        }});
    w.spacing.terrainAt=()=>0;w.searchPath=()=>({path:[],incomplete:true,ops:0});let staged=0,admission=null;
    for(let tick=1;tick<=35;tick++){
        w.step(tick);const raid=w.game.flagRaid;assert.equal(raid.phase,'active');
        for(const c of w.myCreeps){assert(raid.ownedMask&(1<<w.spacing.creeps.indexOf(c)));assert(w.calls.filter(a=>a.id===c.id&&['move','moveTo'].includes(a.method)).length<=1);}
        assert(!w.calls.some(c=>c.method==='moveTo'));
        if(raid.regroup?.reason==='bounded-melee-staging-follow'){staged++;assert.equal(raid.assault,undefined);}
        if(raid.assault?.phase==='active'){admission=tick;assert.equal(raid.assault.deadline,tick+48);break;}
        w.observe();
    }
    assert(staged>0);assert(admission!==null);
});
