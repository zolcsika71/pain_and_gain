import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnosticConsoleReview} from '../../tools/arena-evaluation-map.mjs';
import {parseDecodedConsoleJson} from '../../tools/replay-logs.js';

const match='a'.repeat(24);
const chunk=entries=>({kind:'log',replayId:match,otherEntries:entries});
test('diagnostic console scan catches output present only in a later native chunk',()=>{
    const chunks=[chunk([]),chunk([]),chunk([{key:'251:1',raw:'TypeError: later chunk'}])];
    assert.deepEqual(diagnosticConsoleReview(chunks,match),[{key:'251:1',raw:'TypeError: later chunk'}]);
});
test('native decoded-console parser preserves later ordinary text for diagnostic rejection',()=>{
    const parsed=[100,200,300].map(end=>parseDecodedConsoleJson(
        Buffer.from(JSON.stringify(end===300?{'251':'TypeError: later chunk'}:{})),
        {key:`1/0/https://arena.screeps.com/api/game/${match}/log/${end}`,maxDecodedBytes:8388608,maxTickSpan:100}));
    assert.deepEqual(diagnosticConsoleReview(parsed,match),[{key:'251',raw:'TypeError: later chunk'}]);
});
test('diagnostic scan retains ordinary text while excluding typed records and blank lines',()=>{
    const p=chunk([{key:'1',type:'runtime-cpu',raw:'typed'},{key:'2',raw:'  '},{key:'3',raw:'x'.repeat(500)}]);
    assert.deepEqual(diagnosticConsoleReview([p],match),[{key:'3',raw:'x'.repeat(400)}]);
});
test('diagnostic scan requires bounded match-bound parsed log descriptors',()=>{
    for(const chunks of [[],Array(7).fill(chunk([])),[null],[{...chunk([]),kind:'replay'}],[{...chunk([]),replayId:'b'.repeat(24)}]])
        assert.throws(()=>diagnosticConsoleReview(chunks,match));
    assert.throws(()=>diagnosticConsoleReview([chunk([])],''));
});
