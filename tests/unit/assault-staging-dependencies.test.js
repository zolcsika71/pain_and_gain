// Invented closed-cohort geometry; supplied movement is not resolved combat.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {world} from '../fixtures/concentrated-assault-world.js';
const moduleUrl=process.env.PAG_STAGING_MASK_MODULE?pathToFileURL(process.env.PAG_STAGING_MASK_MODULE):
    new URL('../../src/strategy/group-travel-detour.js',import.meta.url);
const {planQuietAssaultStage,groupDetourLimits}=await import(moduleUrl);
const range=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const cell=c=>`${c.x},${c.y}`;
function scene(symmetry=0){
    const w=world(symmetry);
    [[30,40],[31,40],[29,39],[29,41],[30,42]].forEach(([x,y],i)=>Object.assign(w.group[i],w.project({x,y})));
    Object.assign(w.goal,w.project({x:60,y:40}));
    w.o.enemies.forEach((c,i)=>Object.assign(c,w.project({x:90+i%4,y:85+Math.floor(i/4)})));
    w.anchor=w.o.myCreeps.find(c=>c.id==='bow1');Object.assign(w.anchor,w.project({x:35,y:40}));
    return w;
}
function plan(w){
    const before=JSON.stringify(w.o);let reads=0;
    const p=planQuietAssaultStage(w.o,w.group,w.goal,{read:q=>{reads++;return w.read(q);}});
    assert.equal(JSON.stringify(w.o),before,'no observation mutation');
    assert.deepEqual(Object.keys(p.work).sort(),Object.keys(groupDetourLimits).sort());
    for(const[k,n]of Object.entries(p.work))assert(Number.isInteger(n)&&n>=0&&n<=groupDetourLimits[k],`${k}=${n}`);
    assert(reads<=p.work.terrainReads,'masked cells can avoid original terrain reads');
    const moving=[...p.moves].filter(([,q])=>q);
    assert.equal(new Set(moving.map(([,q])=>cell(q))).size,moving.length);
    for(const[id,q]of moving){
        const c=w.group.find(c=>c.id===id);assert(c,'only this group can move');
        assert.equal(range(c,q),1);assert.equal(w.read(q),0);
        assert(!w.o.creeps.some(c=>c.exists!==false&&c.hits>0&&cell(c)===cell(q)),'current vacancy');
    }
    return p;
}
function outcomes(w,p,checkBand=true){
    for(let mask=0;mask<32;mask++){
        const q=w.group.map((c,i)=>mask&(1<<i)?p.moves.get(c.id)??c:c);
        assert(q.slice(1).every(c=>range(c,q[0])<=3),'all independent outcomes preserve group support');
        if(checkBand)assert(q.every(c=>range(c,w.anchor)>3),'all members stay outside the dependency band');
    }
}
function arrive(w,p,mask=31){w.group.forEach((c,i)=>{const q=p.moves.get(c.id);if(q&&(mask&(1<<i)))Object.assign(c,q);});w.o.tick++;}
for(let symmetry=0;symmetry<8;symmetry++)test(`staging routes around stationary ranged dependency orientation=${symmetry}`,()=>{
    const w=scene(symmetry),outside=w.o.myCreeps.filter(c=>!w.group.includes(c)),fixed=JSON.stringify(outside);let proposed=0;
    for(let i=0;i<12;i++){
        const p=plan(w);outcomes(w,p);proposed+=[...p.moves.values()].filter(Boolean).length;arrive(w,p);
        assert.equal(JSON.stringify(outside),fixed,'outsiders remain stationary');
    }
    assert(proposed>0,'safety is not obtained by replacing every proposal with holds');
});
test('all32 partial arrivals retain dependency separation on the next observation',()=>{
    for(let mask=0;mask<32;mask++){
        const w=scene(),p=plan(w);outcomes(w,p);arrive(w,p,mask);outcomes(w,plan(w));
    }
});
test('failed staging arrivals remain deterministic without consuming or inventing an assault clock',()=>{
    const w=scene(),p=plan(w),original=w.group.map(cell);
    for(let i=0;i<12;i++){arrive(w,p,0);const q=plan(w);outcomes(w,q);assert.deepEqual(q,p);assert.deepEqual(w.group.map(cell),original);}
    assert.equal(p.state,undefined);
});
for(const type of ['heal','injured-move','destroyed-ranged'])test(`staging protects ${type} outside ally`,()=>{
    const w=scene();
    w.anchor.body=type==='heal'?[{type:'move',hits:100},{type:'heal',hits:100}]:type==='injured-move'?
        [{type:'move',hits:99}]:[{type:'move',hits:100},{type:'ranged_attack',hits:0}];
    w.anchor.hits=w.anchor.body.reduce((n,p)=>n+p.hits,0);w.anchor.hitsMax=w.anchor.body.length*100;
    const p=plan(w);outcomes(w,p);assert([...p.moves.values()].some(Boolean));
});
for(const condition of ['dead','missing','healthy-unarmed'])test(`${condition} outside ally adds no support exclusion`,()=>{
    const w=scene();w.anchor.body=[{type:'move',hits:100}];w.anchor.hits=w.anchor.hitsMax=100;
    if(condition==='dead')w.anchor.hits=0;if(condition==='missing')w.anchor.exists=false;
    const p=plan(w);outcomes(w,p,false);
    assert([...p.moves.values()].some(q=>q&&range(q,w.anchor)<=3),'nondependent band remains traversable');
});
test('current dependency-band occupancy is not exempted to force movement',()=>{
    const w=scene();Object.assign(w.anchor,{x:34,y:40});assert(w.group.some(c=>range(c,w.anchor)<=3));
    const p=plan(w);assert.equal(p.status,'unchanged');assert.equal(p.moves.size,0);
});
test('prototype-backed outside positions retain the exclusion',()=>{
    const w=scene(),{x,y}=w.anchor;delete w.anchor.x;delete w.anchor.y;
    Object.setPrototypeOf(w.anchor,{get x(){return x;},get y(){return y;}});
    const p=plan(w);outcomes(w,p);assert([...p.moves.values()].some(Boolean));
});
test('distant dependencies leave the exact no-dependency proposal and work unchanged',()=>{
    const w=scene();Object.assign(w.anchor,{x:10,y:13});const p=plan(w);
    for(const c of w.o.myCreeps.filter(c=>!w.group.includes(c))){c.body=[{type:'move',hits:100}];c.hits=c.hitsMax=100;}
    assert.deepEqual(plan(w),p);
});
for(const mirror of [false,true])test(`clipped edge bands cannot wrap to the opposite board edge mirror=${mirror}`,()=>{
    const w=scene();const project=p=>mirror?{x:99-p.x,y:p.y}:p;
    [[96,6],[97,6],[95,5],[95,7],[96,8]].forEach(([x,y],i)=>Object.assign(w.group[i],project({x,y})));
    Object.assign(w.goal,project({x:99,y:20}));
    w.o.myCreeps.filter(c=>!w.group.includes(c)).forEach((c,i)=>Object.assign(c,project({x:5+i,y:80})));
    w.o.enemies.forEach((c,i)=>Object.assign(c,project({x:30+i%4,y:80+Math.floor(i/4)})));
    Object.assign(w.anchor,project({x:0,y:8}));const edge=plan(w);
    Object.assign(w.anchor,project({x:0,y:70}));assert.deepEqual(plan(w),edge);
    assert([...edge.moves.values()].some(Boolean));
});
test('nine maximal outside bodies are classified once, not for every field cell',()=>{
    const w=scene();let inspections=0,reads=0;
    w.o.myCreeps.filter(c=>!w.group.includes(c)).forEach((c,i)=>{
        Object.assign(c,{x:5+i*10,y:80,hits:5000,hitsMax:5000});
        const body=Array.from({length:50},(_,j)=>({type:j===49?'heal':'move',hits:100}));
        c.body=new Proxy(body,{get(target,key,receiver){if(typeof key==='string'&&/^\d+$/.test(key))inspections++;return Reflect.get(target,key,receiver);}});
    });
    const p=planQuietAssaultStage(w.o,w.group,w.goal,{read:()=>{reads++;return 0;}});
    assert(inspections<=450,`outside body inspections=${inspections}`);assert(reads<=1600);
    assert.equal(p.status,'planned');assert([...p.moves.values()].some(Boolean));
    for(const[k,n]of Object.entries(p.work))assert(n<=groupDetourLimits[k]);
});
for(const malformed of ['body51','roster15'])test(`${malformed} declines before terrain work`,()=>{
    const w=scene();
    if(malformed==='body51')w.anchor.body=Array.from({length:51},()=>({type:'move',hits:100}));
    else w.o.myCreeps.push({...w.anchor,id:'extra',x:70,y:70});
    let reads=0;const p=planQuietAssaultStage(w.o,w.group,w.goal,{read:()=>{reads++;return 0;}});
    assert.equal(p.status,'unchanged');assert.equal(p.reason,'input-bound');assert.equal(p.moves.size,0);assert.equal(reads,0);
});
