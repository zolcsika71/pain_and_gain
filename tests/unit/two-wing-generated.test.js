// Invented observations and a finite test routing oracle, never an Arena match.
import test from 'node:test';
import assert from 'node:assert/strict';
import {assessTwoWing} from '../fixtures/two-wing-candidate.js';
import {TestCostMatrix} from '../fixtures/arena-cost-matrix.js';
import {secondaryStepSupport} from '../../src/strategy/supported-contest.js';
import {updateMembership} from '../../src/squads/membership.js';

const pos=p=>({x:p.x,y:p.y}),cell=p=>`${p.x},${p.y}`;
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const unit=(id,x,y,type,my=true)=>{
    const moves=type==='attack'?8:type==='move'?1:6,actions=type==='move'?[]:Array(moves).fill(type);
    const body=[...Array(moves).fill('move'),...actions].map(type=>({type,hits:100}));
    return {id,x,y,my,exists:true,hits:100*body.length,hitsMax:100*body.length,fatigue:0,body};
};
function world(){
    const friends=[unit('aH',20,30,'heal'),unit('aM0',22,28,'attack'),unit('aM1',22,30,'attack'),
        unit('aR0',18,28,'ranged_attack'),unit('aR1',20,28,'ranged_attack'),unit('aR2',18,30,'ranged_attack'),
        unit('bH0',20,36,'heal'),unit('bH1',18,36,'heal'),unit('bM0',22,34,'attack'),unit('bM1',22,36,'attack'),
        unit('bR0',18,34,'ranged_attack'),unit('bR1',20,34,'ranged_attack'),unit('scout1',15,30,'move'),unit('scout2',15,36,'move')];
    const enemies=[...[30,32,34,36].map((y,i)=>unit('eM'+i,37,y,'attack',false)),
        ...[29,31,33,35,37].map((y,i)=>unit('eR'+i,42,y,'ranged_attack',false)),
        ...[30,33,36].map((y,i)=>unit('eH'+i,44,y,'heal',false)),unit('eS0',46,31,'move',false),unit('eS1',46,35,'move',false)];
    return {friends,enemies,groups:[{id:'A',anchorId:'aH',memberIds:friends.slice(0,6).map(c=>c.id),
        staging:{x:31,y:27},contact:{x:34,y:29},control:{x:34,y:30}},
        {id:'B',anchorId:'bH0',memberIds:friends.slice(6,12).map(c=>c.id),staging:{x:31,y:39},contact:{x:34,y:37},control:{x:34,y:36}}],
        bounds:{minX:19,minY:25,maxX:35,maxY:40},terrainAt:()=>0};
}
function assess(w,tick=1,previous=null,extra={}){
    const before=JSON.stringify([w.friends,w.enemies,w.groups,previous]);
    const r=assessTwoWing({tick,complete:true,CostMatrix:TestCostMatrix,...w,...extra},previous);
    assert.equal(JSON.stringify([w.friends,w.enemies,w.groups,previous]),before,'observations/state are not mutated');
    assert(r.work.footprintCells<=4800&&r.work.routeCalls<=6&&r.work.jointChoices<=64&&r.work.supportProofs<=130);
    if(r.state.deadline)assert(r.state.deadline-r.state.startedTick<=42);
    if(r.moves){
        assert.equal(r.moves.size,12);assert(!r.moves.has('scout1')&&!r.moves.has('scout2'));
        const occupied=new Set([...w.friends,...w.enemies].filter(c=>c.exists&&c.hits>0).map(cell));
        const destinations=[...r.moves.values()].filter(Boolean);
        assert.equal(new Set(destinations.map(cell)).size,destinations.length);
        for(const [id,p]of r.moves)if(p){
            assert.equal(range(w.friends.find(c=>c.id===id),p),1);assert.equal(w.terrainAt(p),0);
            assert(!occupied.has(cell(p)),'never assume a current occupant vacates');
        }
        for(const g of w.groups)assert(secondaryStepSupport(w.friends,g.memberIds,r.moves));
    }
    return r;
}
// Explicit subsequent observations. No moveTo prediction, command-return based
// displacement or engine resolver. Any partial result remains separately tested.
function supply(w,result,accept=id=>true){
    assert(result.moves);for(const [id,p]of result.moves)if(p&&accept(id))Object.assign(w.friends.find(c=>c.id===id),p);
    assert.equal(new Set([...w.friends,...w.enemies].filter(c=>c.exists&&c.hits>0).map(cell)).size,
        [...w.friends,...w.enemies].filter(c=>c.exists&&c.hits>0).length);
}
function run(w){
    const frames=[];let previous=null;
    for(let tick=1;tick<=42;tick++){
        const r=assess(w,tick,previous);frames.push({tick,mode:r.mode,reason:r.reason,
            anchors:w.groups.map(g=>pos(w.friends.find(c=>c.id===g.anchorId))),comparison:r.comparison,
            moved:r.moves?[...r.moves.values()].filter(Boolean).length:0});
        if(['contact','regroup','released'].includes(r.mode))return {frames,last:r};
        supply(w,r);previous=r.state;
    }
    assert.fail('bounded prototype must terminate');
}
const summary=r=>({mode:r.mode,reason:r.reason,comparison:r.comparison,work:r.work});

test('two six-unit wings are admitted without replacing birth membership or owning scouts',t=>{
    const w=world(),membership=updateMembership(null,{tick:1,myCreeps:w.friends}),before=JSON.stringify(membership);
    assert.equal(membership.squads.length,3);
    const r=assess(w);assert.equal(r.mode,'staging');assert.equal(r.reason,'pincer-admitted');
    assert.deepEqual(r.comparison,{control:[[14,14],[14,14]],flank:[[14,14],[14,14]],staging:[[11,11],[11,11]]});
    assert.deepEqual(r.moves.get('aH'),{x:21,y:29});assert.deepEqual(r.moves.get('bH0'),{x:21,y:37});
    assert.equal(JSON.stringify(membership),before);t.diagnostic(JSON.stringify(summary(r)));
});

test('supplied full progress reaches coordinated contact; concentrated control uses the same twelve combatants',t=>{
    const pincer=world(),control=world();control.groups.forEach(g=>{g.staging={...g.contact};});
    const a=run(pincer),b=run(control);
    assert.equal(a.last.mode,'contact');assert.equal(b.last.mode,'contact');
    assert.equal(a.frames.length,15);assert.equal(b.frames.length,15);
    assert(a.frames.some(f=>f.mode==='commit'));assert(b.frames.slice(0,-1).every(f=>f.mode==='concentrated'));
    const span=f=>Math.abs(f.anchors[0].y-f.anchors[1].y);
    assert.equal(Math.max(...a.frames.map(span)),12);assert.equal(Math.max(...b.frames.map(span)),6);
    assert.deepEqual(pincer.friends.filter(c=>c.id.startsWith('scout')).map(pos),[{x:15,y:30},{x:15,y:36}]);
    assert.equal(span(a.frames.at(-1)),8);assert.equal(span(b.frames.at(-1)),6);
    const access=w=>w.groups.map(g=>g.memberIds.map(id=>w.friends.find(c=>c.id===id)).filter(c=>
        w.enemies.some(e=>e.hits>0&&(c.body.some(p=>p.type==='attack'&&p.hits>0)&&range(c,e)<=1||
            c.body.some(p=>p.type==='ranged_attack'&&p.hits>0)&&range(c,e)<=3))).length);
    assert.deepEqual(access(pincer),[2,3]);assert.deepEqual(access(control),[2,3]);
    const directions=w=>[['aM1','eM0'],['bM1','eM3']].map(([friend,enemy])=>{
        const c=w.friends.find(c=>c.id===friend),e=w.enemies.find(c=>c.id===enemy);
        return {x:Math.sign(e.x-c.x),y:Math.sign(e.y-c.y)};
    });
    assert.deepEqual(directions(pincer),[{x:1,y:1},{x:1,y:-1}]);assert.deepEqual(directions(control),[{x:1,y:0},{x:1,y:0}]);
    t.diagnostic(JSON.stringify({pincer:a.frames,control:b.frames,pincerWeaponAccess:access(pincer),controlWeaponAccess:access(control),
        pincerAttackDirections:directions(pincer),controlAttackDirections:directions(control)}));
});

test('both current support and all4096 independent full-batch move/stay outcomes retain each wing healer',()=>{
    const w=world(),r=assess(w),ids=[...r.moves.keys()];
    for(let mask=0;mask<4096;mask++){
        const supplied=w.friends.map(c=>({...c,...(ids.includes(c.id)&&mask&(1<<ids.indexOf(c.id))?r.moves.get(c.id):{})}));
        for(const g of w.groups)assert(secondaryStepSupport(supplied,g.memberIds,new Map()));
    }
});

test('partial displacement requests regroup rather than treating the nominal template as observed progress',()=>{
    const w=world(),r=assess(w);supply(w,r,id=>id!=='aM0');
    const next=assess(w,2,r.state);assert.equal(next.mode,'regroup');assert.equal(next.reason,'formation-broken');assert.equal(next.moves,null);
    const terminal=assess(w,3,next.state);assert.equal(terminal.mode,'regroup');assert.equal(terminal.moves,null);
});

test('accepted-without-displacement observations exhaust the three-observation stall bound',()=>{
    const w=world();let r=assess(w),deadline=r.state.deadline;
    for(let tick=2;tick<=4;tick++){
        r=assess(w,tick,r.state);
        if(tick<4)assert.equal(r.state.deadline,deadline);
    }
    assert.equal(r.mode,'regroup');assert.equal(r.reason,'no-progress');assert.equal(r.moves,null);
});

test('one blocked flank falls back immediately to the supported concentrated approach',()=>{
    const w=world();w.terrainAt=p=>p.y<=27?1:0;
    const r=assess(w);assert.equal(r.mode,'concentrated');assert.equal(r.reason,'flank-route-unavailable');
    assert.deepEqual(r.moves.get('aH'),{x:21,y:30});assert.deepEqual(r.moves.get('bH0'),{x:21,y:36});
});

test('narrow single-cell corridors are not treated as navigable six-unit footprints',()=>{
    const w=world(),occupied=new Set([...w.friends,...w.enemies].map(cell));
    w.terrainAt=p=>occupied.has(cell(p))||p.y===30||p.y===36?0:1;
    const r=assess(w);assert.equal(r.mode,'regroup');assert.equal(r.reason,'route-unavailable');assert.equal(r.moves,null);
});

test('a wall beside the anchor blocks a formation goal even when the anchor cell is clear',()=>{
    const w=world();w.terrainAt=p=>p.x===33&&p.y===25?1:0;
    const r=assess(w);assert.equal(w.terrainAt(w.groups[0].staging),0);
    assert.equal(r.mode,'concentrated');assert.equal(r.reason,'flank-route-unavailable');
});

test('late second-wing arrival and excessive detours reject the pincer rather than add a waiting allowance',()=>{
    const late=world();late.groups[1].staging={x:23,y:39};
    const a=assess(late);assert.equal(a.mode,'concentrated');assert(a.reason==='staging-skew');
    const wide=world();wide.groups[0].staging.y=24;
    const b=assess(wide);assert.equal(b.mode,'concentrated');assert.equal(b.reason,'flank-geometry');
});

for(const kind of ['heal','move','death','missing','fatigue','owner'])test(`wing ${kind} loss/ownership releases the proposal before routing`,()=>{
    const w=world(),r=assess(w),h=w.friends.find(c=>c.id==='aH');
    if(kind==='heal'||kind==='move'){h.body.filter(p=>p.type===kind).forEach(p=>{p.hits=0;});h.hits=h.body.reduce((n,p)=>n+p.hits,0);}
    if(kind==='death'){h.hits=0;h.body.forEach(p=>{p.hits=0;});}if(kind==='missing')w.friends=w.friends.filter(c=>c!==h);if(kind==='fatigue')h.fatigue=1;
    const next=assess(w,2,r.state,kind==='owner'?{ownedIds:['aM0']}:{});
    assert.equal(next.mode,'regroup');assert.equal(next.moves,null);assert.equal(next.work.routeCalls,0);
});

test('compact enemy concentration against an unsupported wing prevents the contact step',t=>{
    const w=world();let r=assess(w);
    for(let tick=2;tick<=14;tick++){supply(w,r);
        if(tick>=13)for(const e of w.enemies.filter(c=>c.id.startsWith('eR')))e.x--;
        r=assess(w,tick,r.state);}
    assert.equal(r.mode,'commit');
    supply(w,r); // Next supplied observation is contact under the spread enemy.
    for(const e of w.enemies.filter(c=>c.id.startsWith('eR')))e.x--;
    assert(w.enemies.filter(c=>c.id.startsWith('eR')).every(c=>c.x===39));
    const danger=assess(w,15,r.state);assert.equal(danger.mode,'regroup');assert.equal(danger.reason,'isolated-contact');
    assert.equal(danger.moves,null);t.diagnostic(JSON.stringify(summary(danger)));
});

test('enemy movement outside the pinned shallow approach frame requests regroup',()=>{
    const w=world();let r=assess(w);
    for(let tick=2;tick<=4;tick++){supply(w,r);for(const e of w.enemies)e.x++;r=assess(w,tick,r.state);}
    assert.equal(r.mode,'regroup');assert.equal(r.reason,'enemy-frame-changed');
});

test('duplicate observation emits no second proposal; gaps/rewind do not restart a mission',()=>{
    const w=world(),r=assess(w),same=assess(w,1,r.state);assert.equal(same.reason,'duplicate');assert.equal(same.moves,null);
    const gap=assess(w,3,r.state);assert.equal(gap.mode,'released');assert.equal(gap.reason,'observation-gap');
    supply(w,r);const next=assess(w,2,r.state),rewind=assess(w,1,next.state);
    assert.equal(rewind.mode,'released');assert.equal(rewind.reason,'rewind');
});

test('changed membership/goal bindings and conflicting duplicates cannot silently replan',()=>{
    const w=world(),r=assess(w);w.groups[0].contact.x--;
    assert.equal(assess(w,2,r.state).reason,'binding-changed');
    const v=world(),s=assess(v);supply(v,s);assert.equal(assess(v,1,s.state).reason,'duplicate-conflict');
});


test('bounded lateral backtracking exceeding four extra nominal steps selects the control',()=>{
    const w=world();w.groups[0].staging={x:19,y:26};w.groups[1].staging={x:19,y:40};
    const r=assess(w);assert.equal(r.mode,'concentrated');assert.equal(r.reason,'detour-limit');
    assert.deepEqual(r.comparison.control,[[14,14],[14,14]]);assert.deepEqual(r.comparison.flank,[[19,19],[19,19]]);
});

test('progress cannot replenish the pinned deadline through repeated short stalls',()=>{
    const w=world();let r=assess(w);const deadline=r.state.deadline;
    for(let tick=2;tick<=deadline;tick++){
        if(tick%2===0)supply(w,r);r=assess(w,tick,r.state);
        if(tick<deadline){assert.equal(r.mode,'staging');assert.equal(r.state.deadline,deadline);}
    }
    assert.equal(r.mode,'regroup');assert.equal(r.reason,'deadline');assert.equal(r.moves,null);
});

test('rigid movement outside the submitted proposal is unknown, not observed planner progress',()=>{
    const w=world(),r=assess(w);
    for(const c of w.friends.filter(c=>r.moves.has(c.id)))c.x--;
    const next=assess(w,2,r.state);assert.equal(next.mode,'regroup');assert.equal(next.reason,'observation-outside-proposal');
});

test('range-three current healing alone cannot admit an unsafe rigid step',()=>{
    const w=world();Object.assign(w.friends.find(c=>c.id==='aH'),{x:21,y:31});
    assert(secondaryStepSupport(w.friends,w.groups[0].memberIds,new Map()));
    const r=assess(w);assert.equal(r.mode,'regroup');assert.equal(r.reason,'step-support-lost');assert.equal(r.moves,null);
});

test('adjacent members do not authorize entering a current cell on an assumed vacating move',()=>{
    const w=world();w.groups.forEach(g=>{g.staging={...g.contact};});
    w.friends.find(c=>c.id==='aM1').x=21;
    const r=assess(w);assert.equal(r.mode,'regroup');assert.equal(r.moves,null);
    assert(['ambiguous-step','first-step-unavailable'].includes(r.reason));
});

test('mirroring, rotation, renaming and observation order preserve geometric decisions',()=>{
    const original=assess(world());
    for(const transform of [p=>({x:99-p.x,y:p.y}),p=>({x:99-p.y,y:p.x}),p=>pos(p)]){
        const w=world();
        for(const c of [...w.friends,...w.enemies]){Object.assign(c,transform(c));c.id='renamed-'+c.id;}
        for(const g of w.groups){g.anchorId='renamed-'+g.anchorId;g.memberIds=g.memberIds.map(id=>'renamed-'+id).reverse();
            g.staging=transform(g.staging);g.contact=transform(g.contact);g.control=transform(g.control);}
        const corners=[transform({x:w.bounds.minX,y:w.bounds.minY}),transform({x:w.bounds.maxX,y:w.bounds.maxY})];
        w.bounds={minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),
            minY:Math.min(...corners.map(p=>p.y)),maxY:Math.max(...corners.map(p=>p.y))};
        w.friends.reverse();w.enemies.reverse();w.groups.reverse();
        const r=assess(w);assert.equal(r.mode,original.mode);assert.deepEqual(r.comparison,original.comparison);
        for(const [id,p]of original.moves)assert.deepEqual(r.moves.get('renamed-'+id),p&&transform(p));
    }
});

test('maximum footprint work is explicit, and malformed terrain/matrix inputs emit no proposal',()=>{
    const w=world();w.bounds={minX:18,minY:23,maxX:37,maxY:42};
    for(const c of [...w.friends,...w.enemies]){while(c.body.length<50)c.body.push({type:'tough',hits:100});c.hits=c.hitsMax=c.body.length*100;}
    const r=assess(w);assert.equal(r.mode,'staging');assert.equal(r.work.footprintCells,4800);assert.equal(r.work.routeCalls,6);
    for(const options of [{complete:false},{terrainAt:()=>undefined},{terrainAt:()=>{throw Error('injected');}},
        {CostMatrix:class{constructor(){throw Error('injected');}}},{bounds:{minX:0,minY:0,maxX:20,maxY:20}},
        {friends:w.friends.slice(1)},{enemies:[...w.enemies,w.enemies[0]]}]){
        const invalid=assess(w,1,null,options);assert.equal(invalid.mode,'regroup');assert.equal(invalid.moves,null);
    }
});


test('duplicate/reordered inputs preserve the same retained mission binding',()=>{
    const w=world(),r=assess(w);w.friends.reverse();w.enemies.reverse();w.groups.reverse();
    w.groups.forEach(g=>g.memberIds.reverse());
    w.bounds={maxY:40,maxX:35,minY:25,minX:19};
    assert.equal(assess(w,1,r.state).reason,'duplicate');
});

test('malformed retained state cannot dispatch an unverified continuation',()=>{
    const w=world(),r=assess(w);
    for(const edit of [s=>{s.frame={};},s=>{s.proposed={};},s=>{s.offsets={};},s=>{s.stalls=[-1,0];},
        s=>{s.forward={x:0.5,y:0.5};},s=>{s.deadline=NaN;}]){
        const state=structuredClone(r.state);edit(state);const next=assess(w,2,state);
        assert.equal(next.mode,'regroup');assert.equal(next.reason,'binding-changed');assert.equal(next.moves,null);
    }
});

test('enemy scouts and healers do not define the fighting-force approach axis',()=>{
    const w=world(),before=assess(w);
    w.enemies.filter(c=>c.id.startsWith('eH')||c.id.startsWith('eS')).forEach((c,i)=>Object.assign(c,{x:80+i,y:80}));
    const after=assess(w);assert.equal(after.mode,before.mode);assert.deepEqual(after.moves,before.moves);
    assert.deepEqual(after.state.enemy,before.state.enemy);
});
