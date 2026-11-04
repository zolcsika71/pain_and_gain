// Versioned selected-map helper: same retained response and parser as the pinned
// predecessor, plus full terrain for public urgent-pair neighbour verification.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {parseDecodedConsoleJson,mapChecksum} from '/Users/zoltanka/Documents/Prog/JavaScript/ScreepsArena/pain_and_gain/tools/replay-logs.js';

export function selectedMapReview(parsed,matchId,observations){
    assert.equal(parsed.kind,'log');assert(/^[a-f0-9]{24}$/.test(matchId));assert.equal(parsed.replayId,matchId);
    const terrain=parsed.map?.terrain?.rows;
    assert(Array.isArray(terrain)&&terrain.length===100&&terrain.every(r=>Array.isArray(r)&&r.length===100&&r.every(v=>Number.isInteger(v)&&[0,1,2].includes(v))));
    const rows=[];
    for(const tick of observations.ticks)for(const raw of tick.diagnostics){
        const d=JSON.parse(raw.raw);
        if(d.type==='action-decision'&&d.channel==='movement'&&d.reason==='flag-raid-route-step')for(const a of d.actions){
            const {x,y}=a.target;assert(Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<100&&y>=0&&y<100);
            rows.push({tick:tick.tick,actorId:d.actorId,x,y,tile:terrain[y][x]});
        }
    }
    const result={matchId,map:parsed.map,checksum:mapChecksum(parsed.map),rows,nonWall:rows.every(r=>r.tile!==1),
        ordinaryConsole:parsed.otherEntries.filter(e=>!e.type&&e.raw.trim()).map(e=>({key:e.key,raw:e.raw.slice(0,400)}))};
    assert(result.nonWall);return result;
}
// Diagnostic sessions inspect every fetched native log descriptor. The reader
// extracts typed records only, so later ordinary console lines need this scan.
export function diagnosticConsoleReview(chunks,matchId){
    assert(/^[a-f0-9]{24}$/.test(matchId));
    assert(Array.isArray(chunks)&&chunks.length>=1&&chunks.length<=6);
    return chunks.flatMap(parsed=>{
        assert.equal(parsed.kind,'log');assert.equal(parsed.replayId,matchId);
        assert(Array.isArray(parsed.otherEntries));
        return parsed.otherEntries.filter(e=>!e.type&&e.raw.trim())
            .map(e=>({key:e.key,raw:e.raw.slice(0,400)}));
    });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
    const b=fileURLToPath(new URL('.',import.meta.url)),number=Number(process.argv[2]);assert.equal(number,1);
    const s=path.join(b,'slot01'),t=JSON.parse(fs.readFileSync(path.join(s,'transport.json'))),o=JSON.parse(fs.readFileSync(path.join(s,'review/observations.json')));
    const first=t.requests.find(r=>r.suffix.startsWith('/log/')),bytes=fs.readFileSync(path.join(s,'source',first.file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),first.sha256);
    const parsed=parseDecodedConsoleJson(bytes,{key:'1/0/'+first.url,maxDecodedBytes:8388608,maxTickSpan:100});
    const result=selectedMapReview(parsed,t.matchId,o);
    fs.writeFileSync(path.join(s,'map-check.json'),JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify({checksum:result.checksum,ownedStepCells:result.rows.length,nonWall:result.nonWall,ordinaryConsole:result.ordinaryConsole}));
}
