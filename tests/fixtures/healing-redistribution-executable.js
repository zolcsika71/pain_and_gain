// Test-only return-aware adapter. Existing shared executor owns all callbacks.
import {prepareHealingRedistribution,prepareSingleHealingRedistribution} from './healing-redistribution-candidate.js';
import {runPreparedHealingTick} from './healing-joint-executable.js';
export const healingRedistributionExecutionLimits=Object.freeze({solves:3,assignments:3615,eligibilityProbes:42,exposureChecks:196,searches:0});
export const healingSingleExecutionLimits=Object.freeze({solves:3,assignments:87,eligibilityProbes:42,exposureChecks:196,searches:0});
export function runRedistributedHealingTick(world,options){return run(world,options,prepareHealingRedistribution);}
export function runSingleHealingTick(world,options){return run(world,options,prepareSingleHealingRedistribution);}
async function run(world,{order=world?.friends,movement=false}={},prepare){
    const p=prepare(world,{executionOrder:order});
    if(!p.supported)return {executed:false,reason:p.reason,calls:[],solves:[],resolved:null};
    // Shared executor reports nominal floors. Convert the fixed modified-capacity
    // floors once, without claiming any failed or prospective action accepted.
    const exposureFloor=Object.fromEntries(p.floors.map(f=>[f.targetId,f.minimumPlanned/p.modifier]));
    const problem={...p,exposureFloor,solve(completed){const result=p.solve(completed);
        return {...result,constrained:result.plan,exposureFloor};}};
    const result=await runPreparedHealingTick(world,problem,{order,movement});
    return {...result,guardFloors:p.floors,preparationWork:p.preparationWork,runtimeAdmitted:false};
}
