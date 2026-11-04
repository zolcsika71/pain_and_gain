// Generated preset birth and declared enemy observations only. No engine,
// payload, runtime modification or successful-route substitution.
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetFixture} from '../fixtures/secondary-generated-world.js';
import {adaptOpeningWorld} from '../fixtures/opening-secondary-generated-world.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {planTwoWings} from '../../src/strategy/two-wing.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {localRetreatStep} from '../../src/tactics/movement.js';
import {compactContactSlots,planGroupReform} from '../fixtures/group-engagement-candidate.js';
const pos=c=>({x:c.x,y:c.y}),cell=c=>`${c.x},${c.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const has=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};
const permutations=a=>a.length?a.flatMap((c,i)=>permutations(a.filter((_,j)=>i!==j)).map(rest=>[c,...rest])):[[]];
function birth({rotation=0,front=80}={}){
    const w=presetFixture();w.tick=1;
    for(const e of w.enemies){e.x=front+e.x-88;e.y=30+e.y-88;}
    w.flags.forEach((f,i)=>Object.assign(f,{x:90+i,y:5,my:undefined,exists:true}));
    for(let n=0;n<rotation;n++)for(const c of [...w.myCreeps,...w.enemies,...w.flags])Object.assign(c,{x:99-c.y,y:c.x});
    adaptOpeningWorld(w);w.friends=w.myCreeps;w.terrainAt=()=>0;w.ownedIds=[];w.reservedCells=new Set();
    const before=JSON.stringify(w.spacing.creeps),membership=JSON.stringify(w.membership);let queries=0;
    // Ask the ACTUAL production selector for its fixed wings and anchor goals.
    // Declined reports cannot demonstrate route feasibility or assembly arrival.
    w.selection=planTwoWings({...w,creeps:w.spacing.creeps},w.membership,null,{
        compatible:true,mode:'lanes',CostMatrix:TestCostMatrix,terrainAt:w.terrainAt,flag:w.centre,
        search:()=>{queries++;return {path:[],incomplete:true,ops:0};},
    });
    assert.equal(JSON.stringify(w.spacing.creeps),before);assert.equal(JSON.stringify(w.membership),membership);
    assert.equal(w.calls.length,0);assert(queries<=4);assert.equal(w.selection.state.slots.length,12);
    w.groups=w.selection.state.groups;w.ids=w.groups.flatMap(g=>g.memberIds);
    // Goal construction view only. Original birth actors are NOT displaced.
    const view=w.friends.map(c=>{const s=w.selection.state.slots.find(s=>s.id===c.id);return s?Object.assign(Object.create(c),pos(s)):c;});
    w.slots=compactContactSlots({...w,friends:view},'screen');assert(w.slots);
    assert.equal(JSON.stringify(w.spacing.creeps),before);return w;
}
function distances(w){const a=[...w.slots].map(([id,p])=>range(w.actor(id),p));return {max:Math.max(...a),serialLowerBound:a.reduce((n,d)=>n+d,0)};}
function rematchWeapons(w){
    const result=new Map(w.slots);let evaluations=0;
    for(const g of w.groups)for(const role of ['attack','ranged_attack']){
        const actors=g.memberIds.map(id=>w.actor(id)).filter(c=>has(c,role));
        const goals=actors.map(c=>w.slots.get(c.id));let best=null,tied=false;
        for(const choice of permutations(goals)){
            evaluations++;const ds=choice.map((p,i)=>range(actors[i],p)),score=[Math.max(...ds),ds.reduce((n,d)=>n+d,0),
                choice.reduce((n,p,i)=>n+(p.x-actors[i].x)**2+(p.y-actors[i].y)**2,0)];
            if(!best||compare(score,best.score)<0){best={choice,score};tied=false;}else if(compare(score,best.score)===0)tied=true;
        }
        assert(!tied,'assessment requires a unique same-role assignment');actors.forEach((c,i)=>result.set(c.id,best.choice[i]));
    }
    for(const c of w.friends.filter(c=>has(c,'heal')))assert.deepEqual(result.get(c.id),w.slots.get(c.id));
    assert.equal(evaluations,12);w.slots=result;return w;
}
function serial(w,{enemyStep=false,displace=true}={}){
    const trace=[],scouts=w.friends.filter(c=>!w.ids.includes(c.id)).map(pos),membership=JSON.stringify(w.membership);let previous=null,r;
    for(let n=0;n<=32;n++){
        const before=JSON.stringify(w.spacing.creeps);r=planGroupReform(w,previous);assert.equal(JSON.stringify(w.spacing.creeps),before);
        assert(r.work.cells<=96&&r.work.terrainReads<=96&&r.work.supportProofs<=194);
        if(r.state.deadline!==undefined)assert.equal(r.state.deadline,33);
        trace.push({tick:w.tick,phase:r.phase,reason:r.reason});if(r.phase!=='reform')break;
        assert.equal(r.moves.size,12);assert.equal([...r.moves.values()].filter(Boolean).length,1);
        for(const g of w.groups)assert(secondaryStepSupport(w.friends,g.memberIds,r.moves));
        for(const [id,p]of r.moves)if(p){assert.equal(range(w.actor(id),p),1);assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p)));if(displace)Object.assign(w.actor(id),p);}
        if(enemyStep)for(const e of w.enemies)e.x--;
        w.tick++;w.distinct();previous=r.state;
    }
    assert.equal(r.phase,'released');assert.equal(r.moves,null);assert.deepEqual(w.friends.filter(c=>!w.ids.includes(c.id)).map(pos),scouts);
    assert.equal(JSON.stringify(w.membership),membership);assert.equal(w.calls.length,0);return {r,trace};
}
for(const rotation of [0,1,2,3])test(`birth-to-screen geometric assignment exceeds local range and serial time: rotation=${rotation}`,()=>{
    const w=birth({rotation});assert.deepEqual(distances(w),{max:5,serialLowerBound:33});
    const r=planGroupReform(w);assert.equal(r.reason,'local-acquisition-range');assert.equal(r.moves,null);assert.equal(r.work.cells,0);
});
test('forming the original lanes shape first does not make serial screen reform feasible',t=>{
    const w=birth();for(const s of w.selection.state.slots)Object.assign(w.actor(s.id),pos(s));w.distinct();
    const {r,trace}=serial(w);assert.equal(r.reason,'no-supported-local-step');assert.equal(w.tick,17);
    const blocked=w.ids.filter(id=>cell(w.actor(id))!==cell(w.slots.get(id))).map(id=>{
        const c=w.actor(id),goal=w.slots.get(id),options=[];
        localRetreatStep(c,w.enemies,w.spacing,p=>{
            if(range(p,goal)>=range(c,goal))return false;
            const moves=new Map(w.ids.map(id=>[id,id===c.id?p:null]));if(!w.groups.every(g=>secondaryStepSupport(w.friends,g.memberIds,moves)))return false;
            options.push([range(p,goal),(p.x-goal.x)**2+(p.y-goal.y)**2]);return false;
        });
        options.sort(compare);assert(options.length===0||options.length>1&&compare(options[0],options[1])===0);
        return {id,goalOccupiedBy:w.friends.find(a=>a.id!==id&&cell(a)===cell(goal))?.id??null,options:options.length};
    });
    assert(blocked.some(c=>c.goalOccupiedBy));t.diagnostic(JSON.stringify({steps:trace.length-1,releaseAt:w.tick,blocked,assemblyLatencyIncluded:false}));
});
test('unique same-wing weapon rematching reduces the bound but serial acquisition still stalls',t=>{
    const w=rematchWeapons(birth());assert.deepEqual(distances(w),{max:4,serialLowerBound:28});
    const {r,trace}=serial(w);assert.equal(r.reason,'no-supported-local-step');assert.equal(w.tick,19);
    t.diagnostic(JSON.stringify({matchingEvaluations:12,lowerBound:28,steps:trace.length-1,releaseAt:w.tick,reason:r.reason}));
});
for(const front of [50,55,60])test(`declared advancing enemy interrupts birth acquisition before formation: front=${front}`,t=>{
    const w=rematchWeapons(birth({front})),{r,trace}=serial(w,{enemyStep:true});
    assert.equal(r.reason,'pressure-before-formation');assert(!trace.some(d=>d.phase==='formed'));
    t.diagnostic(JSON.stringify({front,releaseAt:w.tick,reason:r.reason}));
});
test('birth acquisition does not infer progress from scheduled moves or extend its stall budget',()=>{
    const w=rematchWeapons(birth()),{r}=serial(w,{displace:false});assert.equal(r.reason,'no-progress');assert.equal(w.tick,4);
});
test('a priority owner prevents birth acquisition and terminal release never rearms',()=>{
    const w=rematchWeapons(birth());w.ownedIds=[w.groups[0].anchorId];const r=planGroupReform(w);
    assert.equal(r.reason,'priority-owner');w.ownedIds=[];w.tick++;const again=planGroupReform(w,r.state);
    assert.equal(again.phase,'released');assert.equal(again.reason,'priority-owner');assert.equal(again.moves,null);
});
test('birth acquisition keeps its fixed32tick deadline even with a supplied later consecutive state',()=>{
    const w=rematchWeapons(birth()),r=planGroupReform(w);assert.equal(r.phase,'reform');assert.equal(r.state.deadline,33);
    w.tick=33;const expired=planGroupReform(w,{...r.state,lastTick:32});assert.equal(expired.reason,'deadline');assert.equal(expired.moves,null);
});
test('ordinary scout departure is outside the local serial prototype continuation contract',()=>{
    const w=rematchWeapons(birth()),r=planGroupReform(w);assert.equal(r.phase,'reform');
    for(const [id,p]of r.moves)if(p)Object.assign(w.actor(id),p);
    const scout=w.actor('scout1'),next={x:scout.x-1,y:scout.y};assert(!w.spacing.creeps.some(c=>cell(c)===cell(next)));
    Object.assign(scout,next);w.tick++;w.distinct();const released=planGroupReform(w,r.state);
    assert.equal(released.reason,'unexpected-displacement');assert.equal(released.moves,null);
    assert(!r.moves.has(scout.id));
});
