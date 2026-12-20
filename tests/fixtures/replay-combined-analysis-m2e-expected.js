import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hash} from './replay-combined-analysis-m2e-recipe.js';

const historical = fs.readFileSync(new URL('./replay-combined-analysis-m2e-oracle.json', import.meta.url));
const supplemental = fs.readFileSync(new URL('./replay-combined-analysis-m2e-identity-oracle.json', import.meta.url));
assert.equal(hash(historical), '3292b3759dcddae48e90497cd1e4cb694b68e19c58b63f18d291e5084e08a219');
assert.equal(hash(supplemental), 'bcea77c90373d832ad2a77e46000decd956ee6ea3d8151614c420f9e505665ae');
export const historicalM2eOracle = JSON.parse(historical);
const identity = JSON.parse(supplemental);
assert.equal(identity.historicalOracleHash, hash(historical));

// Only scenarios changed by strict match identity use the supplemental hashes.
// They were produced by the published synchronous v2 analyzer on frozen inputs.
export function expectedM2eReportHash(variant, mode) {
    return identity.scenarios[variant]?.[mode].hash ?? historicalM2eOracle.scenarios[variant].reportHashes[mode];
}

export function expectedM2eFailures(variant, mode) {
    return identity.scenarios[variant]?.[mode].fail ?? historicalM2eOracle.scenarios[variant].reports[mode].summary.fail;
}

export function assertM2eReport(actual, variant = 'scale', mode = 'full') {
    const report = JSON.stringify(actual);
    if (!Object.hasOwn(identity.scenarios, variant)) {
        assert.equal(report, JSON.stringify(historicalM2eOracle.scenarios[variant].reports[mode]));
    }
    assert.equal(hash(report + '\n'), expectedM2eReportHash(variant, mode), `${variant}/${mode} report hash`);
}
