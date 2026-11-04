// Generated observations and fixed Arena response tables only. The transport
// calls the actual loop and centre policy; it never replaces proposal selection.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adoptionFlow,moveCalls,serialize} from '../fixtures/opening-adoption-flow-world.js';
import {planCentreSupport} from '../../src/strategy/opening-centre-support.js';
import {openingCentreRotationExperiment} from '../../src/config.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {logMapOnce} from '../../src/debug/game-state.js';
import {centreWorld} from '../fixtures/opening-centre-support-world.js';

const roles=['guardH2','blade','guardR0','guardR1'];
const cell=p=>`${p.x},${p.y}`,point=p=>p?{x:p.x,y:p.y}:null;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
async function world(t,{rotate=true,coordinate=false,trace=false,mx=false,my=false,rename=false,reverse=false,
    layout='ambiguous',configure=null,...extra}={}){
    const p=(x,y)=>({x:mx?99-(x+10):x+10,y:my?99-y:y});
    const enabled=rotate===true&&process.env.PAIN_GAIN_ROTATION_FORCE_BASELINE==='1'?false:rotate;
    const w=await adoptionFlow(t,{opening:true,probe:false,adoption:false,joint:false,hold:false,
        mode:'no-conflict',...extra,coordinate,rotate:enabled,trace,rename,configure(w){
            Object.assign(w.centre,{x:mx?50:49,y:my?50:49});
            [[22,17],[22,14],[23,14],[21,14]].forEach(([x,y],i)=>Object.assign(w.actor(roles[i]),p(x,y)));
            const walls=[[24,15],[23,16],[23,17]];
            if(layout==='corridor')walls.push([23,15]);
            const blocked=new Set(walls.map(([x,y])=>cell(p(x,y))));
            w.spacing.terrainAt=q=>blocked.has(cell(q))?1:0;
            configure?.(w,p);
            if(reverse){w.myCreeps.reverse();w.enemies.reverse();w.spacing.creeps.reverse();}
        }});
    w.ids=roles.map(id=>w.actor(id).id);w.point=p;return w;
}
const own=w=>moveCalls(w).filter(c=>w.ids.includes(c.id));
const selected=w=>Object.fromEntries(own(w).map(c=>[c.id,point(c)]));
const departing=w=>moveCalls(w).filter(c=>!w.centrePlan.moves.has(c.id));
function profile(w){
    const {trace,...plan}=w.centrePlan,{coordination,rotation,...work}=plan.work;
    const {centreTrace,...diagnostic}=w.d;
    return serialize({plan:{...plan,work},diagnostic,calls:w.calls,state:w.livePlan.state,
        requests:w.requests.map(({origin,goal,range,maxOps,result})=>({origin,goal,range,maxOps,result}))});
}
function input(w){
    return{observation:w,membership:w.membership,spacing:w.spacing,mission:{...w.livePlan,
        moves:new Map(w.d.travel.actors.map(a=>[w.game.creeps[w.d.memberSlots[a.slot]].id,a.admitted]))}};
}
function safe(w){
    assert.equal(w.d.phase,'active',JSON.stringify(w.d));assert.equal(w.d.startedAt,1);
    assert(w.d.queries<=(w.tick===1?24:4));assert(w.d.travel.examined<=16);
    const work=w.centrePlan.work;
    assert.equal(work.actors,8);assert(work.neighbours<=64);assert.equal(work.searches,0);
    assert.equal(work.subsets.length,2);assert(work.subsets.every(s=>s.examined<=16));
    assert.equal(work.coordination,undefined);assert.equal(work.rotation.length,2);
    for(const row of work.rotation){
        assert(row.nodes<=341&&row.assignments<=256&&row.supportProofs<=256);
        assert(row.scorePairs<=1536&&row.keyBuilds<=256&&row.keyComparisons<=2048&&row.actorComparisons<=6);
    }
    const moves=new Map([...w.centrePlan.moves,...input(w).mission.moves]);
    assert.equal(moves.size,12);
    const cells=[];
    for(const[id,p]of moves){
        const calls=w.calls.filter(c=>c.id===id&&['move','moveTo'].includes(c.method));
        assert.equal(calls.length,p?1:0);
        if(p){assert.equal(calls[0].method,'move');assert.deepEqual(point(calls[0]),p);
            assert.equal(range(w.actor(id),p),1);assert.equal(w.spacing.terrainAt(p),0);
            assert(!w.spacing.creeps.some(c=>c.hits>0&&cell(c)===cell(p)));cells.push(cell(p));}
    }
    assert.equal(new Set(cells).size,cells.length);
    for(const squad of w.membership.squads){
        assert(secondaryStepSupport(w.myCreeps,squad.memberIds,moves));
        for(let mask=0;mask<16;mask++){
            const group=squad.memberIds.map((id,i)=>({...w.actor(id),...(mask&(1<<i)?moves.get(id):null)}));
            const has=(c,type)=>c.body.some(p=>p.type===type&&p.hits>0);
            const hs=group.filter(c=>has(c,'heal')),ws=group.filter(c=>has(c,'attack')||has(c,'ranged_attack'));
            assert(ws.every(c=>hs.some(h=>range(c,h)<=3)));assert(hs.every(h=>ws.filter(c=>range(c,h)<=3).length>=2));
        }
    }
    if(w.d.centreTrace){
        assert.equal(w.d.centreTrace.owned,true);assert.equal(w.d.centreTrace.actors.length,8);
        assert(w.d.centreTrace.actors.every(r=>r[1]>=0&&r[1]<=5));
    }
    assert(JSON.stringify(w.d).length<2700);
}

test('configured runtime rotation selects three supported steps where baseline and conservative policies freeze contenders',async t=>{
    const baseline=await world(t,{rotate:false});baseline.step(1);const n=own(baseline).length;
    const conservative=await world(t,{rotate:false,coordinate:true});conservative.step(1);
    assert.equal(own(conservative).length,n);
    const w=await world(t,{trace:true});w.step(1);assert.equal(own(w).length,3);assert(own(w).length>n);safe(w);
    const row=w.centrePlan.work.rotation.find(r=>r.squadId==='B');assert(row.ties>1);assert.equal(row.tieIndex,0);
});

for(const options of[{mx:true},{my:true},{mx:true,my:true},{rename:true},{reverse:true},{mx:true,my:true,rename:true,reverse:true}])
    test(`physical rotating decisions preserve geometry under ${JSON.stringify(options)}`,async t=>{
        const a=await world(t);a.step(1);const expected=selected(a);
        const w=await world(t,options);w.step(1);safe(w);
        const actual=Object.fromEntries(own(w).map(c=>{
            const id=options.rename?c.id.slice('renamed-'.length):c.id;
            return[id,{x:options.mx?99-c.x:c.x,y:options.my?99-c.y:c.y}];
        }));assert.deepEqual(actual,expected);
    });

test('unchanged tied state rotates without a persistent winner while only departing observations replenish progress',async t=>{
    const w=await world(t);const batches=[],indices=[],ties=[];
    for(let tick=1;tick<=7;tick++){
        w.step(tick);safe(w);batches.push(serialize(selected(w)));
        const row=w.centrePlan.work.rotation.find(r=>r.squadId==='B');indices.push(row.tieIndex);ties.push(row.ties);
        if(tick<7)w.observe(departing(w));
    }
    assert(ties.every(n=>n===ties[0]&&n>1));assert.deepEqual(indices,indices.map((_,i)=>i%ties[0]));
    assert.notEqual(batches[0],batches[1]);assert.equal(w.d.startedAt,1);
});

test('default-off and the conservative entry retain their original smaller work shapes',async t=>{
    assert.equal(openingCentreRotationExperiment,false);
    for(const coordinate of[false,true]){
        const w=await world(t,{rotate:false,coordinate});w.step(1);
        assert.equal(w.centrePlan.work.rotation,undefined);
        if(coordinate)assert(w.centrePlan.work.coordination.every(r=>r.cellChecks<=128&&r.supportProofs<=1));
        else assert.equal(w.centrePlan.work.coordination,undefined);
    }
});

test('opening-off ignores rotation and even otherwise incompatible centre flags',async t=>{
    const calls=[];
    for(const rotate of[false,true,'unknown']){
        const w=await world(t,{opening:false,rotate,coordinate:true});w.step(1);
        assert.equal(w.d,undefined);assert.equal(w.centreEvaluations,0);assert.equal(w.requests.length,0);calls.push(serialize(w.calls));
    }
    assert.equal(calls[0],calls[1]);assert.equal(calls[1],calls[2]);
});

test('unknown or simultaneous centre modes reject before any opening query or centre scan',async t=>{
    for(const options of[{rotate:null},{rotate:1},{rotate:'true'},{rotate:true,coordinate:true}]){
        const w=await world(t,options);w.step(1);assert.equal(w.d.reason,'incompatible-configuration');
        assert.equal(w.requests.length,0);assert.equal(w.centreEvaluations,0);
    }
});

test('invalid or expired original start clocks fall back without enumeration or a replacement clock',async t=>{
    const w=await world(t);w.step(1);const original=input(w);
    for(const startedAt of[undefined,null,0,2,1.5]){
        const mission={...original.mission,state:{...original.mission.state,
            selection:{...original.mission.state.selection,startedAt}}};
        const baseline=planCentreSupport({...original,mission}),actual=planCentreSupport({...original,mission,rotate:true});
        const {rotation,...work}=actual.work;assert.deepEqual({...actual,work},baseline);
        assert(rotation.every(r=>r.status==='unsupported-clock'&&r.nodes===0));
    }
    const at61={...original,observation:{...w,tick:61},membership:{...w.membership,lastTick:61}};
    const actual=planCentreSupport({...at61,rotate:true});assert(actual.work.rotation.every(r=>r.status==='unsupported-clock'&&r.nodes===0));
});

test('a tied ambiguous physical frame preserves original proposals, holds and subset results',async t=>{
    const w=await world(t);w.step(1);const original=input(w);
    const flags=w.flags.map(f=>f===w.centre?{...f,x:32}:f),observation={...w,flags};
    const baseline=planCentreSupport({...original,observation}),actual=planCentreSupport({...original,observation,rotate:true});
    assert.equal(actual.work.rotation.find(r=>r.squadId==='B').status,'ambiguous-frame');
    for(const id of w.ids){assert.deepEqual(actual.moves.get(id),baseline.moves.get(id));
        assert.deepEqual(actual.details.find(d=>d.actorId===id),baseline.details.find(d=>d.actorId===id));}
});

test('duplicate physical origins fall back before actor ordering can create an input-order winner',async t=>{
    const w=await world(t);w.step(1);Object.assign(w.actor('guardH2'),point(w.actor('blade')));
    const original=input(w),baseline=planCentreSupport(original),actual=planCentreSupport({...original,rotate:true});
    const row=actual.work.rotation.find(r=>r.squadId==='B');assert.equal(row.status,'ambiguous-frame');assert.equal(row.nodes,0);
    for(const id of w.ids){assert.deepEqual(actual.moves.get(id),baseline.moves.get(id));
        assert.deepEqual(actual.details.find(d=>d.actorId===id),baseline.details.find(d=>d.actorId===id));}
});

test('ambiguous frames can spend both original16-subset budgets, never an extra selection',async t=>{
    const w=await world(t,{configure(w){
        w.centre.x=12;
        for(const[id,x,y]of[['guardH1',12,7],['guardM0',12,4],['guardM1',13,4],['guardM2',11,4],
            ['guardH2',12,17],['blade',12,14],['guardR0',13,14],['guardR1',11,14]])Object.assign(w.actor(id),{x,y});
        const walls=new Set(['14,5','13,6','13,7','14,15','13,16','13,17']);
        w.spacing.terrainAt=p=>walls.has(cell(p))?1:0;
    }});w.step(1);safe(w);assert.deepEqual(w.centrePlan.work.subsets.map(s=>s.examined),[16,16]);
    assert(w.centrePlan.work.rotation.every(r=>r.status==='ambiguous-frame'));
});

test('rank and rotation match an independent complete assignment oracle on a generated state',async t=>{
    const w=await world(t,{trace:true});w.step(1);safe(w);
    const rows=w.d.centreTrace.actors,ids=w.ids,group=ids.map(id=>w.actor(id));
    const offsets=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
    const options=group.map(c=>[null,...offsets.flatMap(([dx,dy],n)=>{
        const row=rows.find(r=>w.game.creeps[r[0]].id===c.id);
        return row[4][n]==='9'?[{x:c.x+dx,y:c.y+dy}]:[];
    })]);
    const tuples=[];
    // Test oracle checks all16 realised support outcomes, without the policy's
    // pairwise proof, candidate enumerator or ordering implementation.
    for(const a of options[0])for(const b of options[1])for(const c of options[2])for(const d of options[3]){
        const values=[a,b,c,d],dest=values.filter(Boolean);if(new Set(dest.map(cell)).size!==dest.length)continue;
        let valid=true;
        for(let mask=0;mask<16;mask++){
            const projected=group.map((c,i)=>({...c,...(mask&(1<<i)?values[i]:null)}));
            const hs=projected.filter(c=>c.body.some(p=>p.type==='heal'&&p.hits>0));
            const ws=projected.filter(c=>c.body.some(p=>['attack','ranged_attack'].includes(p.type)&&p.hits>0));
            if(!ws.every(c=>hs.some(h=>range(c,h)<=3))||!hs.every(h=>ws.filter(c=>range(c,h)<=3).length>=2)){valid=false;break;}
        }
        if(!valid)continue;
        const final=values.map((p,i)=>p??group[i]);
        const spread=final.reduce((n,p,i)=>n+final.slice(i+1).reduce((s,q)=>s+range(p,q),0),0);
        tuples.push({values,score:[-dest.length,spread,final.reduce((n,p)=>n+Math.abs(p.x-w.centre.x)+Math.abs(p.y-w.centre.y),0)]});
    }
    const cmp=(a,b)=>a.score[0]-b.score[0]||a.score[1]-b.score[1]||a.score[2]-b.score[2];tuples.sort(cmp);
    const best=tuples.filter(t=>cmp(t,tuples[0])===0),row=w.centrePlan.work.rotation.find(r=>r.squadId==='B');
    assert.deepEqual(row.score,tuples[0].score);assert.equal(row.ties,best.length);
    const physical=[...group].sort((a,b)=>a.x-b.x||a.y-b.y);
    const key=t=>JSON.stringify(physical.map(c=>{const p=t.values[ids.indexOf(c.id)];return p?[p.x-w.centre.x,p.y-w.centre.y]:null;}));
    best.sort((a,b)=>key(a)<key(b)?-1:key(a)>key(b)?1:0);
    assert(best[row.tieIndex??0].values.every((p,i)=>serialize(point(p))===serialize(point(w.centrePlan.moves.get(ids[i])))));
});

test('all eight actors and both enumerations reach256 assignments/341 nodes with no larger scan or search budget',async t=>{
    const w=await world(t,{configure(w){
        for(const[id,x,y]of[['guardH1',11,5],['guardM0',10,5],['guardM1',12,5],['guardM2',13,5],
            ['guardH2',31,14],['blade',30,14],['guardR0',32,14],['guardR1',33,14]])Object.assign(w.actor(id),{x,y});
        w.spacing.terrainAt=()=>0;
    }});w.step(1);safe(w);assert.equal(w.centrePlan.work.neighbours,64);
    assert(w.centrePlan.work.rotation.every(r=>r.nodes===341&&r.assignments===256));
});

test('occupied and departing-reserved cells remain unavailable to rotating batches',async t=>{
    const w=await world(t,{configure(w,p){Object.assign(w.actor('scout1'),p(20,15));}});w.step(1);safe(w);
    const original=input(w),reserved=new Set([cell(w.point(22,15))]);
    const plan=planCentreSupport({...original,spacing:{...w.spacing,reserved},rotate:true});
    assert(![...plan.moves.values()].some(p=>p&&reserved.has(cell(p))));
    assert(![...plan.moves.values()].some(p=>p&&cell(p)===cell(w.actor('scout1'))));
});

test('individually safe cells cannot combine into an unsupported batch or an invalid diagnostic mask',async t=>{
    const w=await world(t,{trace:true,configure(w){
        [[33,17],[32,15],[33,15],[31,15]].forEach(([x,y],i)=>Object.assign(w.actor(roles[i]),{x,y}));
        const walls=new Set(['33,16','34,16','32,18','33,18']);w.spacing.terrainAt=p=>walls.has(cell(p))?1:0;
    }});w.step(1);safe(w);
    const unsafe=new Map(w.ids.map((id,i)=>[id,[{x:34,y:18},{x:31,y:16},{x:32,y:16},{x:30,y:16}][i]]));
    for(const[id,p]of unsafe)assert(secondaryStepSupport(w.myCreeps,w.ids,new Map(w.ids.map(i=>[i,i===id?p:null]))));
    assert.equal(secondaryStepSupport(w.myCreeps,w.ids,unsafe),false);
    assert(w.d.centreTrace.actors.some(r=>w.ids.includes(w.game.creeps[r[0]].id)&&r[1]===4&&r[2]===0&&r[3]===0&&r[4].includes('9')));
});

test('duplicate squad labels cannot reuse another group enumeration or support certificate',async t=>{
    const w=await world(t);w.step(1);const original=input(w),baseline=planCentreSupport({...original,rotate:true});
    const membership={...w.membership,squads:w.membership.squads.map(s=>({...s,id:'duplicate-label'}))};
    const actual=planCentreSupport({...original,membership,rotate:true});
    assert.deepEqual(actual.moves,baseline.moves);assert.deepEqual(actual.details,baseline.details);
});

test('new combined cross-squad collision restores both original batches without a group winner',async t=>{
    const configure=w=>{
        for(const[id,x,y]of[['guardH1',28,16],['guardM0',28,14],['guardM1',29,14],['guardM2',27,14]])
            Object.assign(w.actor(id),{x,y});
    };
    const baseline=await world(t,{layout:'corridor',configure,rotate:false});baseline.step(1);
    assert(baseline.centrePlan,JSON.stringify(baseline.d));const saved=profile(baseline);
    const w=await world(t,{layout:'corridor',configure});w.step(1);safe(w);
    assert(w.centrePlan.work.rotation.every(r=>r.status==='cross-squad-fallback'));
    assert.equal(profile(w),saved);
});

test('an original cross-squad fence bypasses enumeration for both groups',()=>{
    const w=centreWorld(),positions={guardH1:[10,10],guardM0:[11,9],guardM1:[11,10],guardM2:[10,11],
        guardH2:[13,10],blade:[14,9],guardR0:[14,10],guardR1:[13,11]};
    for(const[id,[x,y]]of Object.entries(positions))Object.assign(w.actor(id),{x,y});
    w.centre.x=12;w.membership=null;w.bind();w.reports();const mission=w.plan();
    const base={observation:w,membership:w.membership,mission,spacing:w.spacing};
    const baseline=planCentreSupport(base),actual=planCentreSupport({...base,rotate:true});
    const {rotation,...work}=actual.work;assert.deepEqual({...actual,work},baseline);
    assert(rotation.every(r=>r.status==='cross-squad-fallback'&&r.assignments===0));
});

test('trace on/off changes no rotating decision, terrain count, route/cache state or tactical call',async t=>{
    const frames=[];
    for(const trace of[false,true]){
        const w=await world(t,{trace});logMapOnce(2000,()=>({}));const terrain=w.spacing.terrainAt;let reads=0;
        w.spacing.terrainAt=p=>{reads++;return terrain(p);};const series=[];
        for(let tick=1;tick<=7;tick++){
            w.step(tick);safe(w);series.push({profile:profile(w),rotation:w.centrePlan.work.rotation,reads});
            if(tick<7)w.observe(departing(w));
        }frames.push(series);
    }assert.deepEqual(frames[0],frames[1]);
});

test('rotation adds no terrain or route calls and does not change current-position tactics',async t=>{
    const rows=[];
    for(const rotate of[false,true]){
        const w=await world(t,{rotate});logMapOnce(2000,()=>({}));const terrain=w.spacing.terrainAt;let reads=0;
        w.spacing.terrainAt=p=>{reads++;return terrain(p);};w.step(1);
        rows.push(serialize({reads,neighbours:w.centrePlan.work.neighbours,state:w.livePlan.state,diagnostic:w.d,
            tactics:w.calls.filter(c=>!['move','moveTo'].includes(c.method)),
            requests:w.requests.map(({origin,goal,range,maxOps,result})=>({origin,goal,range,maxOps,result}))}));
    }assert.equal(rows[0],rows[1]);
});

test('refresh and partial departing displacement retain the original cache age and start deadline',async t=>{
    const w=await world(t);
    for(let tick=1;tick<=7;tick++){
        w.step(tick);safe(w);if(tick<7)w.observe(departing(w).slice(0,2));
    }
    assert.equal(w.d.startedAt,1);assert(w.requests.some(r=>r.tick>=6));
});

test('return errors and centre-only observed steps cannot extend the four-observation departing stall',async t=>{
    for(const errors of[false,true]){
        const w=await world(t);if(errors)for(const c of w.myCreeps){const move=c.move;c.move=function(...args){move.apply(this,args);return -2;};}
        for(let tick=1;tick<=6;tick++){
            w.step(tick);
            if(tick<5){safe(w);assert.equal(w.d.unchanged,tick-1);if(!errors)w.observe(own(w));}
            else{assert.equal(w.d.phase,'finished');assert.equal(w.d.reason,'no-displacement');assert.equal(w.d.queries,0);
                assert(!w.logs.some(r=>r.type==='action-decision'&&/^(opening-centre|capture-route)-/.test(r.reason)));}
        }assert.equal(w.centreEvaluations,4);
    }
});

test('capture, timeout, enemy ownership and injury release both groups before another rotating pass',async t=>{
    for(const event of['captured','timeout','enemy','injury']){
        const w=await world(t);w.step(1);safe(w);
        if(event==='captured')w.flags.find(f=>f.id==='east').my=true;
        if(event==='enemy')w.centre.my=false;
        if(event==='injury')w.actor('blade').hits--;
        w.step(event==='timeout'?61:2);assert.equal(w.d.phase,'finished');assert.equal(w.centreEvaluations,1);
        assert(!w.logs.some(r=>r.type==='action-decision'&&/^(opening-centre|capture-route)-/.test(r.reason)));
    }
});

test('duplicate ticks spend the mission; only strict rewind to a new match restarts rotation',async t=>{
    const w=await world(t);w.step(1);safe(w);const first=selected(w);w.step(1);
    assert.equal(w.d.phase,'finished');assert.equal(w.centreEvaluations,1);w.step(2);assert.equal(w.centreEvaluations,1);
    w.step(1);safe(w);assert.deepEqual(selected(w),first);assert.equal(w.centreEvaluations,2);
});

test('priority owners and explicit reservations keep their original preflight boundaries',async t=>{
    const w=await world(t);w.step(1);const original=input(w);
    for(const extra of[{escort:{healerId:w.ids[0],allyId:w.ids[1]}},{pair:{moves:new Map([[w.ids[0],null]])}}]){
        const baseline=planCentreSupport({...original,...extra}),actual=planCentreSupport({...original,...extra,rotate:true});
        assert.deepEqual(actual,baseline);assert.equal(actual.work.neighbours,0);
    }
});

test('existing probe/adoption and both departing joint policies compose with the same rotating centre pass',async t=>{
    for(const options of[{probe:true},{probe:true,adoption:true},{joint:true},{joint:true,hold:true}]){
        const w=await world(t,{...options,trace:true,mode:'improve'});w.step(1);safe(w);w.step(2);safe(w);
        if(options.probe)assert.equal(w.requests.filter(r=>r.diagnostic).length,2);
        if(options.joint)assert(w.d.jointProposal);
    }
});

test('late adoption cancellation discards rotating moves and diagnostic ownership before execution',async t=>{
    const w=await world(t,{probe:true,adoption:true,trace:true,mode:'improve'});w.step(1);safe(w);
    w.afterSearch=({extra})=>{if(extra)w.flags.find(f=>f.id==='east').my=false;};w.step(2);
    assert.equal(w.d.phase,'finished');assert.equal(w.d.routeAdoption[0],7);assert.equal(w.d.centreTrace.owned,false);
    assert.deepEqual(w.d.centreTrace.actors,[]);assert(!w.logs.some(r=>r.type==='action-decision'&&/^(opening-centre|capture-route)-/.test(r.reason)));
});
