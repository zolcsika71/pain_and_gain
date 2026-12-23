import fs from 'node:fs';

export const freeFloorBytes=100_000_000_000;

// Each entry represents additional allocation on ONE capacity pool. Charge
// concurrent consumers together and count a shared reserve only once.
export function qualificationCapacity(directory,allocations,minimumBytes=0,floorBytes=freeFloorBytes){
    if(!allocations||typeof allocations!=='object'||Array.isArray(allocations)||
        !Object.keys(allocations).length||!Number.isSafeInteger(minimumBytes)||minimumBytes<0||
        !Number.isSafeInteger(floorBytes)||floorBytes<freeFloorBytes)
        throw Error('Missing or invalid qualification storage estimate for '+directory);
    let declaredPeakBytes=0;
    for(const [role,bytes] of Object.entries(allocations)){
        if(!Number.isSafeInteger(bytes)||bytes<=0)
            throw Error(`Invalid qualification storage estimate for ${directory} (${role} must be positive integer bytes)`);
        declaredPeakBytes+=bytes;
    }
    const required=Math.max(minimumBytes,declaredPeakBytes+floorBytes);
    if(!Number.isSafeInteger(required))throw Error('Unsafe qualification storage total for '+directory);
    return {allocations,declaredPeakBytes,freeFloorBytes:floorBytes,...measureCapacity(directory,required,'Insufficient space')};
}

export function measureCapacity(directory,required,shortfall='Insufficient capacity'){
    if(!Number.isSafeInteger(required)||required<0)throw Error('Invalid required capacity for '+directory);
    let available;
    try{
        const {bavail,bsize,bfree,blocks}=fs.statfsSync(directory,{bigint:true});
        if(typeof bavail!=='bigint'||typeof bsize!=='bigint'||bavail<0n||bsize<=0n||
            (bfree!==undefined&&(typeof bfree!=='bigint'||bfree<bavail))||
            (blocks!==undefined&&(typeof blocks!=='bigint'||blocks<=0n||blocks<(bfree??bavail)))||
            bavail*bsize>BigInt(Number.MAX_SAFE_INTEGER))
            throw Error('Invalid statfs block counts or block size');
        available=Number(bavail*bsize);
    }catch(error){
        throw Error(`Cannot measure capacity for ${directory} (bytes) available=unknown required=${required} missing=unknown (${error.message})`);
    }
    if(available<required)
        throw Error(`${shortfall} for ${directory} (bytes) available=${available} required=${required} missing=${required-available}`);
    return {directory,available,required,missing:0,at:new Date().toISOString()};
}
