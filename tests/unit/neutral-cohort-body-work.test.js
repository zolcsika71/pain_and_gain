// Generated mechanism inputs only. These do not prove caller admission,
// complete Arena trajectories, capture timing, or native acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveNeutralOutsiderWork, auditNeutralOutsiderWork } from '../../tools/neutral-cohort-body-work.js';

const actions = new Set(['attack', 'ranged_attack', 'heal']);
const groupIds = ['h0', 'm1', 'm2', 'm3', 'm4'];
const clone = value => structuredClone(value);

function counts(sequence) {
    const result = {};
    for (const type of sequence) result[type] = (result[type] ?? 0) + 1;
    return result;
}

function fixture(sequence = ['heal', 'move']) {
    const specifications = [
        ['h0', ['heal', 'move']],
        ...groupIds.slice(1).map(id => [id, ['attack', 'move']]),
        ['probe', sequence], ['h2', ['heal', 'move']],
        ...Array.from({ length: 5 }, (_, i) => [`r${i + 1}`, ['ranged_attack', 'move']]),
        ['s1', ['move']], ['s2', ['move']],
    ];
    const birthParts = {};
    const creeps = specifications.map(([id, body], i) => {
        const activeBodyParts = counts(body);
        birthParts[id] = { ...activeBodyParts };
        const [x, y] = i < 5 ? [[20, 20], [21, 20], [20, 21], [19, 20], [20, 19]][i] :
            [40 + (i - 5) % 7, 40 + Math.floor((i - 5) / 7)];
        return { id, my: true, x, y,
            hits: 100 * body.length, hitsMax: 100 * body.length, fatigue: 0, activeBodyParts };
    });
    return { creeps, groupIds: [...groupIds], birthParts };
}

const probe = input => input.creeps.find(creep => creep.id === 'probe');
const work = (inspections, writes = 343) => ({ outsiderBodyInspections: inspections, outsiderBandWrites: writes });

function exact(input, expected) {
    const before = clone(input);
    const result = deriveNeutralOutsiderWork(input);
    assert.equal(result.status, 'exact');
    assert.equal(result.reason, null);
    assert.equal(result.nativeAcceptance, false);
    assert.deepEqual(result.work, expected);
    assert.deepEqual(result.bounds, {
        outsiderBodyInspections: { min: expected.outsiderBodyInspections, max: expected.outsiderBodyInspections },
        outsiderBandWrites: { min: expected.outsiderBandWrites, max: expected.outsiderBandWrites },
    });
    const audited = auditNeutralOutsiderWork({ ...input, actualWork: expected });
    assert.equal(audited.accepted, true);
    assert.equal(audited.nativeAcceptance, false);
    assert.deepEqual(input, before, 'source records are never rewritten');
    assert.equal(JSON.stringify(input), JSON.stringify(before), 'original key order is preserved');
    return result;
}

test('healthy action-first, injured, scout and singleton-prefix costs are exact', () => {
    exact(fixture(['heal', 'move', 'heal', 'move']), work(9));
    const injured = fixture(['move', 'heal', 'move', 'heal']);
    probe(injured).hits = 399.5;
    exact(injured, work(8));
    const reduced = clone(injured);
    probe(reduced).activeBodyParts = { move: 1, heal: 1 };
    probe(reduced).hits = 199.5;
    exact(reduced, work(8));
    exact(fixture(['move', 'move', 'tough']), work(11, 294));
    exact(fixture(['move', 'heal', 'heal']), work(10));
    exact(fixture(['move', 'tough', 'carry', 'heal']), work(12));
    exact(fixture(['work', 'carry', 'move', 'ranged_attack']), work(12));
});

test('indistinguishable ordered counts do not establish the actual body prefix', () => {
    const first = ['move', 'heal', 'move', 'heal'];
    const second = ['move', 'move', 'heal', 'heal'];
    assert.deepEqual(counts(first), counts(second));
    assert.equal(first.findIndex(type => actions.has(type)) + 1, 2);
    assert.equal(second.findIndex(type => actions.has(type)) + 1, 3);
    const input = fixture(first), result = deriveNeutralOutsiderWork(input);
    assert.equal(result.status, 'unobservable');
    assert.equal(result.work, null);
    assert.equal(result.nativeAcceptance, false);
    assert.deepEqual(result.bounds, {
        outsiderBodyInspections: { min: 10, max: 11 },
        outsiderBandWrites: { min: 343, max: 343 },
    });
    for (const inspections of [10, 11, 12]) {
        const audited = auditNeutralOutsiderWork({ ...input, actualWork: work(inspections) });
        assert.equal(audited.status, 'unobservable');
        assert.equal(audited.work, null);
        assert.equal(audited.accepted, false);
        assert.equal(audited.reason, 'work-unobservable');
        assert.equal(audited.nativeAcceptance, false);
    }
});

test('all four-type body sequences through length six independently bound every count signature', () => {
    const alphabet = ['move', 'tough', 'attack', 'heal'];
    const signatures = new Map();
    let sequences = 0;
    // Enumerate actual ordered body entries, not the derivation's interval
    // formula. Aggregate measured scans for every original emitted key order.
    function visit(body, length) {
        if (body.length === length) {
            const emitted = counts(body), signature = JSON.stringify(emitted);
            const first = body.findIndex(type => actions.has(type));
            const scanned = first < 0 ? body.length : first + 1;
            const previous = signatures.get(signature);
            if (previous) {
                previous.min = Math.min(previous.min, scanned);
                previous.max = Math.max(previous.max, scanned);
            } else signatures.set(signature, { emitted, min: scanned, max: scanned, excluded: first >= 0 });
            sequences++;
            return;
        }
        for (const type of alphabet) visit([...body, type], length);
    }
    for (let length = 1; length <= 6; length++) visit([], length);
    assert.equal(sequences, 5460);
    let exactGroups = 0, ambiguousGroups = 0;
    for (const sample of signatures.values()) {
        // Only the emitted signature is supplied to the proof component.
        const input = fixture(['move']);
        input.birthParts.probe = { ...sample.emitted };
        Object.assign(probe(input), { activeBodyParts: { ...sample.emitted },
            hits: 100 * Object.values(sample.emitted).reduce((a, b) => a + b, 0),
            hitsMax: 100 * Object.values(sample.emitted).reduce((a, b) => a + b, 0) });
        const result = deriveNeutralOutsiderWork(input);
        const writes = sample.excluded ? 343 : 294;
        assert.deepEqual(result.bounds, {
            outsiderBodyInspections: { min: 8 + sample.min, max: 8 + sample.max },
            outsiderBandWrites: { min: writes, max: writes },
        }, JSON.stringify(sample.emitted));
        assert.equal(result.nativeAcceptance, false);
        if (sample.min === sample.max) {
            exactGroups++;
            assert.equal(result.status, 'exact');
            assert.deepEqual(result.work, work(8 + sample.min, writes));
            assert.equal(auditNeutralOutsiderWork({ ...input, actualWork: result.work }).accepted, true);
        } else {
            ambiguousGroups++;
            assert.equal(result.status, 'unobservable');
            assert.equal(result.work, null);
            for (const actual of [sample.min, sample.max])
                assert.equal(auditNeutralOutsiderWork({ ...input, actualWork: work(8 + actual, writes) }).accepted, false);
        }
    }
    assert(exactGroups > 0 && ambiguousGroups > 0, 'both proof outcomes must exercise');
});

test('band writes count clipped add attempts, including overlapping cells', () => {
    const corner = fixture();
    Object.assign(probe(corner), { x: 0, y: 0 });
    exact(corner, work(9, 310));
    const edge = fixture();
    Object.assign(probe(edge), { x: 0, y: 50 });
    exact(edge, work(9, 322));
    const overlap = fixture();
    const outsiders = overlap.creeps.filter(creep => !overlap.groupIds.includes(creep.id));
    for (let i = 0; i < outsiders.length; i++) {
        outsiders[i].activeBodyParts = { heal: 1 };
        outsiders[i].hits = outsiders[i].hitsMax = 100;
        outsiders[i].x = 40 + i;
        outsiders[i].y = 40;
        overlap.birthParts[outsiders[i].id] = { heal: 1 };
    }
    exact(overlap, work(9, 441));
    const union = new Set();
    for (const creep of outsiders) for (let y = creep.y - 3; y <= creep.y + 3; y++)
        for (let x = creep.x - 3; x <= creep.x + 3; x++) union.add(y * 100 + x);
    assert(union.size < 441, 'source charges attempts rather than unique excluded cells');
});

test('dead, nonexistent, selected and nonowned actors do not contribute', () => {
    const dead = fixture();
    probe(dead).hits = 0;
    exact(dead, work(8, 294));
    const missing = fixture();
    probe(missing).exists = false;
    exact(missing, work(8, 294));
    const selected = fixture();
    selected.creeps.find(creep => creep.id === 'h0').hits--;
    exact(selected, work(9));
    const enemy = fixture();
    enemy.creeps.push({ id: 'enemy', my: false, x: 90, y: 90, hits: 100, hitsMax: 100,
        fatigue: 0, activeBodyParts: { attack: 1 } });
    exact(enemy, work(9));
});

test('the exact scan ceiling remains 450 and a zero-write scout scan is not excluded', () => {
    const input = fixture();
    for (const creep of input.creeps.filter(creep => !input.groupIds.includes(creep.id))) {
        creep.activeBodyParts = { move: 50 };
        creep.hits = creep.hitsMax = 5000;
        input.birthParts[creep.id] = { move: 50 };
    }
    exact(input, work(450, 0));
});

test('the full 28-actor envelope and an injured actionless scout retain source semantics', () => {
    const full = fixture();
    for (let i = 0; i < 14; i++) full.creeps.push({ id: `enemy${i}`, my: false,
        x: 70 + i % 5, y: 70 + Math.floor(i / 5), hits: 100, hitsMax: 100,
        fatigue: 0, activeBodyParts: { move: 1 } });
    exact(full, work(9));
    const scout = fixture();
    scout.creeps.find(creep => creep.id === 's1').hits = 99;
    exact(scout, work(8, 392));
});

const invalidCases = [
    ['missing input', () => null],
    ['extra input authority', input => ({ ...input, nativeAcceptance: true })],
    ['missing current owned actor', input => { input.creeps.pop(); return input; }],
    ['missing birth actor', input => { delete input.birthParts.s2; return input; }],
    ['unknown current owned actor', input => { input.creeps[13].id = 'unknown'; return input; }],
    ['duplicate ID', input => { input.creeps[13].id = input.creeps[12].id; return input; }],
    ['duplicate live position', input => { Object.assign(input.creeps[13], { x: input.creeps[12].x, y: input.creeps[12].y }); return input; }],
    ['unknown body type', input => { input.birthParts.probe.fly = 1; return input; }],
    ['zero nominal count', input => { input.birthParts.probe.heal = 0; return input; }],
    ['fractional nominal count', input => { input.birthParts.probe.heal = 1.5; return input; }],
    ['negative active count', input => { probe(input).activeBodyParts.heal = -1; return input; }],
    ['more than 50 body parts', input => { input.birthParts.probe = { move: 51 }; return input; }],
    ['nominal max HP mismatch', input => { probe(input).hitsMax++; return input; }],
    ['healthy active body loss', input => { probe(input).activeBodyParts = { heal: 1 }; return input; }],
    ['new active capability', input => { probe(input).activeBodyParts.attack = 1; return input; }],
    ['HP above maximum', input => { probe(input).hits++; return input; }],
    ['nonfinite HP', input => { probe(input).hits = NaN; return input; }],
    ['nonboolean owner', input => { probe(input).my = 1; return input; }],
    ['nonboolean existence', input => { probe(input).exists = 'true'; return input; }],
    ['negative fatigue', input => { probe(input).fatigue = -1; return input; }],
    ['noninteger position', input => { probe(input).x = 1.5; return input; }],
    ['outside position', input => { probe(input).y = 100; return input; }],
    ['duplicate selected ID', input => { input.groupIds[4] = input.groupIds[0]; return input; }],
    ['unknown selected ID', input => { input.groupIds[4] = 'unknown'; return input; }],
    ['missing selected slot', input => { delete input.groupIds[4]; return input; }],
    ['dead selected actor', input => { input.creeps[0].hits = 0; return input; }],
    ['too many enemies', input => {
        for (let i = 0; i < 15; i++) input.creeps.push({ id: `enemy${i}`, my: false,
            x: 70 + i % 5, y: 70 + Math.floor(i / 5), hits: 100, hitsMax: 100,
            fatigue: 0, activeBodyParts: { move: 1 } });
        return input;
    }],
    ['accessor records', input => { Object.defineProperty(probe(input).activeBodyParts, 'attack',
        { enumerable: true, get() { throw Error('must not read getters'); } }); return input; }],
];
for (const [name, mutate] of invalidCases) test(`invalid proof input: ${name}`, () => {
    const input = mutate(fixture());
    const derived = deriveNeutralOutsiderWork(input);
    assert.equal(derived.status, 'invalid');
    assert.equal(derived.work, null);
    assert.equal(derived.nativeAcceptance, false);
    const audited = auditNeutralOutsiderWork(input && { ...input, actualWork: work(9) });
    assert.equal(audited.accepted, false);
    assert.equal(audited.nativeAcceptance, false);
});

test('strict audit rejects wrong work, extra fields and cap-shaped guesses', () => {
    const input = fixture();
    for (const actualWork of [work(10), work(9, 342), work(451), work(9, 442),
        work(-1), work(9.5), work(9, NaN), { ...work(9), assignmentChecks: 0 }, null]) {
        const result = auditNeutralOutsiderWork({ ...input, actualWork });
        assert.equal(result.accepted, false);
        assert.equal(result.nativeAcceptance, false);
    }
    const absent = auditNeutralOutsiderWork(input);
    assert.equal(absent.accepted, false);
    assert.equal(absent.nativeAcceptance, false);
});
