// Supplied action outcomes and ownership, not native gameplay or win evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {runQuietRecovery, range} from '../fixtures/quiet-safe-recruitment-world.js';

for (let symmetry = 0; symmetry < 8; symmetry++) {
    test(`safe reserve completes the declared plain journey, symmetry=${symmetry}`, () => {
        const r = runQuietRecovery({symmetry}), last = r.rows.at(-1);
        assert.equal(r.outcome, 'defense');
        assert.equal(last.tick, 49);
        assert.equal(last.state.defenseStarted, 49);
        assert.equal(last.state.started, 2);
        assert(r.rows.some(x => x.diagnostic.phase === 'assemble'));
        assert(r.rows.some(x => x.diagnostic.phase === 'travel'));
        const healer = last.positions.find(c => c.id === 'medic');
        assert(last.state.ids.slice(1).every(id => range(last.positions.find(c => c.id === id), healer) <= 3));
    });
}
for (let mask = 0; mask < 16; mask++) {
    test(`four-actor travel move/stay subset preserves support and clocks, mask=${mask}`, () => {
        const r = runQuietRecovery({displacement:({tick,index}) => tick !== 22 || Boolean(mask & (1 << index))});
        // The runner independently proves move/stay support before every step.
        const before = r.rows.find(x => x.tick === 22), after = r.rows.find(x => x.tick === 23);
        assert.equal(before.moves.filter(([,p]) => p).length, 4, 'four actual proposals make all16 subsets distinct');
        for (const [index,id] of before.state.ids.entries()) {
            const expected = mask & (1 << index) ? before.moves.find(([actor]) => actor === id)[1] :
                before.positions.find(c => c.id === id);
            assert.equal(range(after.positions.find(c => c.id === id), expected), 0);
        }
        assert.equal(r.outcome, 'defense');
        assert(r.rows.at(-1).tick <= 50);
        for (const row of r.rows.filter(x => x.state?.phase === 'active')) assert.equal(row.state.started, 2);
    });
}
for (const kind of ['none','alternate','reserve-held','healer-held','blocked']) {
    test(`adverse supplied observations cannot renew the mission, ${kind}`, () => {
        const r = runQuietRecovery({
            displacement:({tick,id}) => kind === 'none' ? false : kind === 'alternate' ? tick % 2 === 0 :
                kind === 'reserve-held' ? id !== 'guardR0' : kind === 'healer-held' ? id !== 'medic' : true,
            read:() => kind === 'blocked' ? 1 : 0,
        });
        assert.equal(r.outcome, 'release');
        const last = r.rows.at(-1);
        assert.equal(last.diagnostic.reason, kind === 'alternate' ? 'deadline' : 'stalled');
        assert.equal(last.tick, kind === 'alternate' ? 50 : kind === 'healer-held' ? 27 : 5);
        assert.equal(last.moves.length, 0);
        assert.equal(last.state.until, last.tick + 5);
    });
}
test('standing on the flag without ownership cannot establish a defense budget', () => {
    const r = runQuietRecovery({captureObserved:false}), last = r.rows.at(-1);
    const pending = r.rows.find(x => x.diagnostic.phase === 'capture-pending');
    assert.equal(pending.tick, 50);
    assert.equal(pending.state.defenseStarted, null);
    assert.equal(pending.diagnostic.deadline, 51);
    assert.equal(r.outcome, 'release');
    assert.equal(last.tick, 51);
    assert.equal(last.diagnostic.reason, 'capture-unconfirmed');
});
