// Admission arithmetic only. No durable evidence context or qualification workers.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {qualificationCapacity} from '../../tools/qualification-storage.js';
import {capacityReservations,checkCapacity,measureM2hCapacity,validateBackupDisks} from '../../tools/qualify-m2h.js';
import {durableParent} from '../fixtures/qualification-evidence.js';

const reserve=100_000_000_000,GiB=2**30;
const stat=bytes=>({bavail:BigInt(bytes),bsize:1n});

test('M2h rejects backup partitions on any source disk and unidentified pools',()=>{
    const volume=(container,...stores)=>({FilesystemType:'apfs',Writable:true,Internal:false,
        APFSContainerReference:container,APFSPhysicalStores:stores.map(APFSPhysicalStore=>({APFSPhysicalStore}))});
    const local=volume('disk3','disk0s2','disk1s1'),external=volume('disk4','disk10s1');
    assert.deepEqual(validateBackupDisks(local,external),{source:local,backup:external});
    for(const backup of [volume('disk3','disk5s1'),volume('disk4','disk0s2'),volume('disk4','disk5s1','disk1s2'),
        {...external,Internal:true},{...external,Writable:false}])
        assert.throws(()=>validateBackupDisks(local,backup),/Independent writable external/);
    for(const invalid of [volume('disk4'),volume('disk4',{}),volume('disk4','unknown'),volume({},'disk5s1')]){
        assert.throws(()=>validateBackupDisks(local,invalid),/APFS/);
        assert.throws(()=>validateBackupDisks(invalid,external),/APFS/);
    }
});

test('one shared pool charges simultaneous allocations together and reserves space once',t=>{
    const allocations={fixtures:600,generated:300,closeout:100};
    let available=reserve+1000;
    t.mock.method(fs,'statfsSync',()=>stat(available));
    const admission=qualificationCapacity('pool',allocations);
    assert.equal(admission.required,available);
    assert.equal(admission.declaredPeakBytes,1000);
    available-=100;
    assert.throws(()=>qualificationCapacity('pool',allocations),/missing=100/);
});

test('missing, fractional, unsafe or overflowing estimates reject before measuring',t=>{
    const probe=t.mock.method(fs,'statfsSync',()=>stat(2*reserve));
    for(const input of [undefined,null,{},[],{a:Number.MAX_SAFE_INTEGER,b:1}])
        assert.throws(()=>qualificationCapacity('pool',input),/estimate|Unsafe/);
    for(const bytes of [undefined,null,true,'1',NaN,Infinity,-1,0,1.1,2**53])
        assert.throws(()=>qualificationCapacity('pool',{fixtures:1,closeout:bytes}),/closeout/);
    assert.throws(()=>qualificationCapacity('pool',{scratch:1},0,reserve-1),/estimate/);
    assert.equal(probe.mock.callCount(),0);
});

test('M2h budgets one restore on the local pool and one independently verified backup',t=>{
    const policy={attemptBytes:120*GiB,lowWaterBytes:20*GiB};
    const storage={policy,closeout:20,verification:30,backupMetadata:40};
    const available={[durableParent]:reserve+240*GiB+70,external:reserve+120*GiB+60};
    t.mock.method(fs,'statfsSync',directory=>stat(available[directory]));
    const check=()=>measureM2hCapacity('external',capacityReservations({}),storage);
    const {local,independent}=check();
    assert.equal(local.required,available[durableParent]);
    assert.equal(independent.required,available.external);
    for(const pool of Object.keys(available)){
        available[pool]--;
        assert.throws(check,/missing=1/);
        available[pool]++;
    }
    for(const role of ['closeout','verification','backupMetadata'])
        assert.throws(()=>measureM2hCapacity('external',capacityReservations({}),{...storage,[role]:undefined}),/estimate/);
});

test('M2h keeps stronger minimums, overrides and strict low-water comparison',t=>{
    const policy={attemptBytes:1,lowWaterBytes:1};
    const storage={policy,closeout:1,verification:1,backupMetadata:1};
    t.mock.method(fs,'statfsSync',()=>stat(600*GiB));
    const check=config=>measureM2hCapacity('external',capacityReservations(config),storage);
    const floors=check({});
    assert.equal(floors.local.required,212.21875*GiB);
    assert.equal(floors.independent.required,116.109375*GiB);
    const raised=check({localGiB:400,backupGiB:300});
    assert.equal(raised.local.required,400*GiB);
    assert.equal(raised.independent.required,300*GiB);
    policy.lowWaterBytes=300*GiB;
    assert.equal(check({}).local.required,300*GiB+1+5);
    assert.throws(()=>checkCapacity('external',601),/Insufficient capacity.*missing=1073741824/);
    assert.throws(()=>check({localGiB:2**30}),/Invalid capacity reservation/);
});

test('M2h rejects inconsistent statfs data and a failed backup refresh',t=>{
    let sample={...stat(400*GiB),bfree:1n};
    t.mock.method(fs,'statfsSync',directory=>{
        if(directory===durableParent)return stat(400*GiB);
        if(!sample)throw Error('EIO');
        return sample;
    });
    const storage={policy:{attemptBytes:100*GiB,lowWaterBytes:1},closeout:1,verification:1,backupMetadata:1};
    const check=()=>measureM2hCapacity('external',capacityReservations({}),storage);
    assert.throws(check,/external.*Invalid statfs/);
    sample=stat(400*GiB);
    check();
    sample=null;
    assert.throws(check,/external.*available=unknown.*EIO/);
});
