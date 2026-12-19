#!/usr/bin/env node
// Offline necessary-condition screen for an explicitly supplied reviewed snapshot.
// This deliberately grants ideal recruitment/range. Passing is NOT admission.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {flagContestLimits} from '../src/strategy/flag-raid-contest.js';

const need = (value, reason) => { if (!value) throw Error(reason); };
const range = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const point = p => Number.isInteger(p?.x) && p.x >= 0 && p.x < 100 && Number.isInteger(p.y) && p.y >= 0 && p.y < 100;
const id = s => typeof s === 'string' && s.length > 0 && s.length <= 128;
const part = (c, type) => c.activeBodyParts[type] ?? 0;
const role = c => ['attack', 'ranged_attack', 'heal'].filter(type => part(c, type) > 0);
const effects = {eff_damage_taken_modifier:[1,5], eff_heal_modifier:[2,4], eff_attack_modifier:[2,3], eff_ranged_attack_modifier:[2,3]};

export function contestCapacityReport(z) {
    need(z?.type === 'game-state' && z.phase === 'before-actions' && /^[a-f0-9]{64}$/.test(z.buildId) &&
        Number.isInteger(z.tick) && z.tick >= 1 && z.tick <= 2000, 'snapshot-identity');
    need(Array.isArray(z.creeps) && z.creeps.length <= 28 && Array.isArray(z.flags) && z.flags.length === 7, 'snapshot-bounds');
    need(new Set(z.creeps.map(c=>c?.id)).size === z.creeps.length && new Set(z.flags.map(f=>f?.id)).size === 7, 'duplicate-id');
    for (const c of z.creeps) {
        need(c && id(c.id) && point(c) && typeof c.my === 'boolean' && Number.isInteger(c.fatigue) && c.fatigue >= 0 &&
            Number.isInteger(c.hits) && c.hits > 0 && c.hits === c.hitsMax && c.exists !== false, 'intact-live-creep-required');
        const body = c.activeBodyParts;
        need(body && typeof body === 'object' && !Array.isArray(body) && Object.entries(body).every(([k,n]) =>
            ['move','attack','ranged_attack','heal','tough'].includes(k) && Number.isInteger(n) && n >= 0 && n <= 50) &&
            Object.values(body).reduce((n,v)=>n+v,0) <= 50 && Object.values(body).reduce((n,v)=>n+v,0)*100 === c.hitsMax, 'intact-body-counts-required');
    }
    const friends = z.creeps.filter(c=>c.my), foes = z.creeps.filter(c=>!c.my);
    need(friends.length <= 14 && foes.length <= 14 && new Set(z.creeps.map(c=>`${c.x},${c.y}`)).size === z.creeps.length, 'roster-bounds-or-occupancy');
    for (const f of z.flags) need(f && id(f.id) && point(f) && Object.hasOwn(effects,f.effectType) &&
        effects[f.effectType][1] === f.scorePerTick && ['me','enemy','neutral'].includes(f.owner), 'flag-shape');
    need(new Set(z.flags.map(f=>`${f.x},${f.y}`)).size === 7 && Object.entries(effects).every(([type,[count]]) =>
        z.flags.filter(f=>f.effectType === type).length === count), 'flag-roster');
    const modifiers = (owner, capture = null) => {
        const count = type => z.flags.filter(f=>(f === capture ? 'me' : f.owner) === owner && f.effectType === type).length;
        return {attack:1-0.2*count('eff_attack_modifier'), ranged:1-0.2*count('eff_ranged_attack_modifier'),
            heal:1-0.25*count('eff_heal_modifier'), damage:1+0.1*count('eff_damage_taken_modifier')};
    };
    // Full health makes these active counts sufficient for nominal pure roles.
    // Fatigue/distance/support are optimistically ignored, never repaired.
    const weapons = friends.filter(c=>part(c,'move') && role(c).length === 1 &&
        (part(c,'attack') || part(c,'ranged_attack'))).sort((a,b)=>a.id.localeCompare(b.id));
    const healers = friends.filter(c=>part(c,'move') && role(c).length === 1 && part(c,'heal'));
    const income = ['me','enemy'].map(owner=>z.flags.filter(f=>f.owner === owner).reduce((n,f)=>n+f.scorePerTick,0));
    let subsets = 0;
    const targets = z.flags.filter(f=>f.owner !== 'me').sort((a,b)=>a.id.localeCompare(b.id)).map(flag => {
        // This is a lower bound on runtime opposition: member-proximity reserves
        // can only add enemies. Failure against this subset proves strength failure.
        const defenders = foes.filter(e=>range(e,flag) <= 12);
        const powers = [null,flag].map(capture => {
            const mine = modifiers('me',capture), theirs = modifiers('enemy',capture);
            const damage = weapons.map(c=>(part(c,'attack')*30*mine.attack + part(c,'ranged_attack')*10*mine.ranged)*theirs.damage);
            const incoming = defenders.reduce((n,e)=>n+(part(e,'attack')*30*theirs.attack+part(e,'ranged_attack')*10*theirs.ranged)*mine.damage,0);
            const healing = defenders.reduce((n,e)=>n+part(e,'heal')*12*theirs.heal,0);
            return {damage,incoming,healing,threshold:1.25*(incoming+healing)};
        });
        const maxima = powers.map(p=>p.damage.slice().sort((a,b)=>b-a).slice(0,flagContestLimits.members-1).reduce((n,v)=>n+v,0));
        let minimum = null;
        if (healers.length) for (let mask=1; mask < 2**weapons.length; mask++) {
            subsets++;
            const indices = weapons.map((_,i)=>i).filter(i=>mask & (1<<i));
            if (minimum && indices.length >= minimum.weaponIds.length) continue;
            const outgoing = powers.map(p=>indices.reduce((n,i)=>n+p.damage[i],0));
            if (outgoing.every((n,i)=>n > powers[i].threshold)) minimum = {weaponIds:indices.map(i=>weapons[i].id),outgoing};
        }
        return {flagId:flag.id, incomeSwing:flag.scorePerTick*(flag.owner === 'enemy' ? 2 : 1),
            defenders:defenders.map(c=>c.id).sort(),
            before:{incoming:powers[0].incoming, healing:powers[0].healing, threshold:powers[0].threshold, maximumQuartetOutgoing:maxima[0]},
            afterCapture:{incoming:powers[1].incoming, healing:powers[1].healing, threshold:powers[1].threshold, maximumQuartetOutgoing:maxima[1]},
            quartetStrengthImpossible:maxima[0] <= powers[0].threshold,
            captureStableQuartetImpossible:maxima.some((n,i)=>n <= powers[i].threshold),
            minimumNominalForce:minimum ? {...minimum, members:minimum.weaponIds.length+1} : null};
    });
    return {buildId:z.buildId,tick:z.tick,income,groupMemberCap:flagContestLimits.members,targets,work:{subsets},
        limitations:'Optimistic intact-roster strength screen only. Member-proximity reserves, recruitment, support, ranges, terrain, healing allocation, movement, HP attrition and clocks can veto every reported force. No admission, capture, simulation or win prediction. After-capture strength is a recovery design screen; not every existing ranged contact branch checks it.'};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        need(process.argv.length === 3,'usage: node tools/contest-capacity-report.js <reviewed-snapshot.json>');
        const bytes = fs.readFileSync(process.argv[2]);
        console.log(JSON.stringify({inputSha256:createHash('sha256').update(bytes).digest('hex'),
            ...contestCapacityReport(JSON.parse(bytes))},null,2));
    } catch (error) { console.error(error.message); process.exitCode=1; }
}
