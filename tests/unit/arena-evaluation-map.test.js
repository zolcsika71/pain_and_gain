import test from 'node:test';
import assert from 'node:assert/strict';
import {selectedMapReview} from '../../tools/arena-evaluation-map.mjs';
import {mapChecksum} from '../../tools/replay-logs.js';
const match='a'.repeat(24);
const fixture=()=>({kind:'log',replayId:match,map:{terrain:{rows:Array.from({length:100},()=>Array(100).fill(0))}},otherEntries:[]});
const observations={ticks:[{tick:1,diagnostics:[{raw:JSON.stringify({type:'action-decision',channel:'movement',reason:'flag-raid-route-step',actorId:'actor',actions:[{target:{x:20,y:21}}]})}]}]};
test('map extension retains whole parsed map and unchanged issued-step/checksum output',()=>{
    const p=fixture();p.map.terrain.rows[5][7]=2;p.otherEntries=[{key:'x',raw:'message'}];
    const r=selectedMapReview(p,match,observations);
    assert.equal(r.matchId,match);assert.deepEqual(r.map,p.map);assert.equal(r.checksum,mapChecksum(p.map));
    assert.deepEqual(r.rows,[{tick:1,actorId:'actor',x:20,y:21,tile:0}]);assert.deepEqual(r.ordinaryConsole,[{key:'x',raw:'message'}]);
});
for(const kind of ['missing','short-row','short-map','bool-tile','invalid-tile','wall-step','wrong-match','different-match'])test(`map extension fails closed: ${kind}`,()=>{
    const p=fixture();let id=match;
    if(kind==='missing')delete p.map;
    if(kind==='short-row')p.map.terrain.rows[0].pop();
    if(kind==='short-map')p.map.terrain.rows.pop();
    if(kind==='bool-tile')p.map.terrain.rows[0][0]=false;
    if(kind==='invalid-tile')p.map.terrain.rows[0][0]=3;
    if(kind==='wall-step')p.map.terrain.rows[21][20]=1;
    if(kind==='wrong-match')id='';
    if(kind==='different-match')id='b'.repeat(24);
    assert.throws(()=>selectedMapReview(p,id,observations));
});
