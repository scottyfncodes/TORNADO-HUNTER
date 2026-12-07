// 2.40: the living tornado's brain, under Node: node --test tests/
// The storm is run by the real brain (src/instinct.js) on the real plains (src/world.js's layout) against a scripted truck
// (tests/hunt.lib.mjs hunt()): nobody, a truck tailing it, a truck screening the town it is going for, a truck guarding that town.
// What is held: herding works and tailing does not; it only knows what it can sense; it moves like weather (no snap turns, no
// unnatural acceleration); the forecast tells the truth; it is weaker-and-warier, cornered-and-reckless; and its temperament,
// not separate code, makes one storm unlike another.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hunt, storm, startOf, ASSETS } from './hunt.lib.mjs';
import { Mind, glide, temperOf } from '../src/instinct.js';
import { Ledger, footOf, startBody } from '../src/hunt.js';
import { stream } from '../src/daily.js';
import { STORMS, TEMPER, INSTINCT, HUNT } from '../src/config.js';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const mean = (id, policy, secs, o) => SEEDS.reduce((a, s) => a + hunt(id, s, policy, secs, o).lost, 0) / SEEDS.length;

test('every storm runs the same brain: a temperament is TEMPER with a few dials turned', () => {
  for (const s of STORMS) {
    const T = temperOf(s); assert.deepEqual(Object.keys(T).sort(), Object.keys(TEMPER).sort(), s.id);
    for (const [k, v] of Object.entries(T)) assert.ok(k === 'agility' ? v > 0.2 && v <= 1.2 : k === 'stamina' ? v >= 5 && v <= 30 : v >= 0 && v <= 1, `${s.id}.${k} = ${v}`);
  }
});

test('herding: getting in its way prevents damage for every storm, and far more than tailing it; tailing does not help', () => {
  // over a hunt: the first 60 s at full strength and 90 s at 0.6. (2.41: a fast storm with a town 500 m ahead at the rolling start,
  // Big Agnes, can beat any truck starting behind her to it, so a window is not judged alone; over the two she is herded)
  let tails = 0, nones = 0;
  for (const s of STORMS) {
    let none = 0, tail = 0, best = 0;
    for (const [secs, strength] of [[60, 1], [90, 0.6]]) {
      none += mean(s.id, 'none', secs, { strength }); tail += mean(s.id, 'tail', secs, { strength });
      best += Math.min(mean(s.id, 'screen', secs, { strength }), mean(s.id, 'guard', secs, { strength }));
    }
    assert.ok(best < none * 0.85, `${s.id}: in its way saved too little (${Math.round(best)} against ${Math.round(none)} left alone)`);
    assert.ok(tail > best * 1.25, `${s.id}: tailing it did nearly as well as getting in its way (${Math.round(tail)} against ${Math.round(best)})`);
    tails += tail; nones += none;
  }
  assert.ok(tails > nones * 0.9, `chasing storms from behind prevented damage (${Math.round(tails)} against ${Math.round(nones)}): pushing it should not herd it`);
});

test('it gives up a town because a truck was in the way, and never with nobody there', () => {
  let screened = 0;
  for (const s of STORMS) for (const seed of SEEDS) {
    assert.equal(hunt(s.id, seed, 'none', 60).log.abandons.length, 0, `${s.id}/${seed}: it abandoned prey with nobody hunting it`);
    screened += hunt(s.id, seed, 'screen', 60).log.abandons.length;
  }
  assert.ok(screened >= SEEDS.length * 2, `screened storms gave up prey only ${screened} times`);
});

test('it is not omniscient: a truck beyond its senses changes nothing, and one it has lost is forgotten', () => {
  const def = storm('pete'), st = startOf(def), run = (far) => {
    const mind = new Mind({ def, rng: stream(5, 'juke'), heading: st.heading }), b = startBody(st, def), ledger = new Ledger(ASSETS), got = [], me = { strength: 1 }, path = [];
    for (let t = 0; t < 40; t += HUNT.dt) {
      Object.assign(me, { x: b.x, z: b.z, vx: b.vx, vz: b.vz }); const H = far ? [{ id: 'you', w: 1, x: b.x + INSTINCT.senseHunters + 60, z: b.z, vx: 0, vz: 0 }] : [];
      mind.step(HUNT.dt, me, H, ledger.prey(), { think: true }); b.moveX = mind.hx; b.moveZ = mind.hz; b.moveSpeed = def.run * mind.speed; glide(b, HUNT.dt);
      if (ledger.sweep(b.x, b.z, footOf(def), got).length) for (const [id, v] of Ledger.byCluster(got)) mind.feed(id, v); path.push(b.x.toFixed(3) + ',' + b.z.toFixed(3));
    }
    return path.join(' ');
  };
  assert.equal(run(true), run(false), 'a truck it could not sense bent its path');
  // felt once, then gone: remembered for a few seconds, fading, then dropped
  const m = new Mind({ def, rng: stream(1, 'juke') }), me = { x: 0, z: 0, vx: 0, vz: 0, strength: 1 };
  m.step(0.05, me, [{ id: 'you', w: 1, x: 100, z: 0, vx: 0, vz: 0 }], [], {}); assert.equal(m.threats(me).length, 1, 'a truck 100 m off was not felt');
  for (let t = 0; t < 2; t += 0.05) m.step(0.05, me, [{ id: 'you', w: 1, x: 2000, z: 0, vx: 0, vz: 0 }], [], {});
  const held = m.threats(me); assert.equal(held.length, 1, 'it forgot a truck at once'); assert.equal(held[0].x, 100, 'it knew where the truck went after it left its senses');
  for (let t = 0; t < 20; t += 0.05) m.step(0.05, me, [], [], {}); assert.equal(m.threats(me).length, 0, 'it never forgot a truck it had lost');
});

test('it moves like weather: no snap turns, no unnatural acceleration, whoever is chasing it', () => {
  for (const s of STORMS) {
    const ag = temperOf(s).agility;
    for (const seed of [1, 2, 3]) for (const policy of ['none', 'tail', 'screen']) for (const strength of [1, 0.3]) {
      const { log } = hunt(s.id, seed, policy, 90, { strength });
      assert.ok(log.maxRate <= ag * 1.5 + 1e-6, `${s.id}/${seed} ${policy}: swung at ${log.maxRate.toFixed(2)} rad/s (agility ${ag})`);
      assert.ok(log.maxAcc <= 40, `${s.id}/${seed} ${policy}: accelerated at ${log.maxAcc.toFixed(1)} m/s^2`);
    }
  }
});

test('the forecast tells the truth: where it says the storm will be after a turn is where it goes', () => {
  for (const s of STORMS) {
    const def = storm(s.id), st = startOf(def), mind = new Mind({ def, rng: stream(3, 'juke'), heading: st.heading }), b = startBody(st, def), ledger = new Ledger(ASSETS), got = [], me = { strength: 1 };
    const checks = []; let worst = 0, t = 0, n = 0;
    for (; t < 150; t += HUNT.dt) {
      Object.assign(me, { x: b.x, z: b.z, vx: b.vx, vz: b.vz }); mind.step(HUNT.dt, me, [], ledger.prey(), { think: true });
      for (const e of mind.events) if (e.kind === 'turn') { const sp = Math.hypot(b.vx, b.vz), secs = e.lead + 1.2, P = mind.path(b.x, b.z, e.ang, e.lead, secs, sp, 20); checks.push({ at: t + secs, x: P[20][0], z: P[20][1], lead: e.lead }); }
      b.moveX = mind.hx; b.moveZ = mind.hz; b.moveSpeed = def.run * mind.speed; glide(b, HUNT.dt);
      if (ledger.sweep(b.x, b.z, footOf(def), got).length) for (const [id, v] of Ledger.byCluster(got)) mind.feed(id, v);
      for (let i = checks.length - 1; i >= 0; i--) if (t >= checks[i].at) { worst = Math.max(worst, Math.hypot(b.x - checks[i].x, b.z - checks[i].z)); n++; checks.splice(i, 1); }
    }
    assert.ok(n >= 3, `${s.id}: only ${n} forecast turns in 150 s`);
    // (within about a storm's foot: the forecast is drawn at the speed it is going, and a storm closing on a town speeds up as it
    // pounces; measured 13 to 30 m, the Sisters the most)
    assert.ok(worst < 40, `${s.id}: the storm ended up ${worst.toFixed(1)} m from where its forecast said`);
  }
});

test('the weaker it is the more it runs; pressed hard and blocked it gets desperate', () => {
  for (const id of ['pete', 'sisters', 'midnight']) {
    const flee = (strength) => SEEDS.reduce((a, s) => { const m = hunt(id, s, 'screen', 60, { strength }).log.moods; return a + (m.fleeing || 0) + (m.evading || 0) + (m.cornered || 0); }, 0);
    assert.ok(flee(0.25) > flee(1), `${id}: a weak storm did not run from the truck more than a strong one`);
  }
  let desperate = 0; for (const s of STORMS) for (const seed of SEEDS) if (hunt(s.id, seed, 'screen', 90, { strength: 0.4 }).log.desp > 0.55) desperate++;
  assert.ok(desperate >= 4, `only ${desperate} weakened, screened storms got desperate`);
  for (const s of STORMS) for (const seed of [1, 2]) assert.ok(hunt(s.id, seed, 'none', 90).log.desp < 0.05, `${s.id}/${seed}: desperate with nobody chasing it`);
});

test('its temperament, not separate code, makes the difference: evasive storms are easier to herd, predictable ones say so earlier', () => {
  const id = 'midnight', base = temperOf(storm(id));
  const at = (evasion, preservation) => mean(id, 'screen', 60, { temper: { ...base, evasion, preservation } });
  assert.ok(at(1, 1) < at(0, 0), 'a skittish storm was no easier to turn aside than a bold one');
  const firstLead = (predictability) => { const def = storm(id), st = startOf(def), m = new Mind({ temper: { ...base, predictability }, rng: stream(9, 'juke'), heading: st.heading }), b = startBody(st, def), L = new Ledger(ASSETS);
    for (let t = 0; t < 60; t += HUNT.dt) { m.step(HUNT.dt, { x: b.x, z: b.z, vx: b.vx, vz: b.vz, strength: 1 }, [], L.prey(), { think: true }); for (const e of m.events) if (e.kind === 'turn') return e.lead; b.moveX = m.hx; b.moveZ = m.hz; b.moveSpeed = def.run * m.speed; glide(b, HUNT.dt); } return 0; };
  assert.ok(firstLead(1) > firstLead(0) + 0.5, `a predictable storm did not commit to its turns earlier (${firstLead(1)} s against ${firstLead(0)} s)`);
  assert.ok(firstLead(0) >= INSTINCT.minLead, 'a turn came with less than the least warning');
});

test('the pursuit (2.41): pressed, a fresh storm sprints past its run and tires within its stamina; left alone it does neither', () => {
  for (const s of STORMS) {
    const T = temperOf(s); let tired = 0;
    for (const seed of [1, 2, 3, 4]) {
      const tail = hunt(s.id, seed, 'tail', 60, { pursuit: true }).log, none = hunt(s.id, seed, 'none', 60, { pursuit: true }).log;
      assert.ok(tail.maxSpeed > 1.03, `${s.id}/${seed}: pressed, it never sprinted past its run (${tail.maxSpeed.toFixed(2)})`);
      if (tail.runDown !== null) { tired++; assert.ok(tail.runDown > T.stamina * 0.8, `${s.id}/${seed}: run down in ${tail.runDown.toFixed(1)} s, quicker than its stamina allows (${T.stamina} s)`); }
      assert.equal(none.runDown, null, `${s.id}/${seed}: it tired with nobody chasing it`); assert.ok(none.maxSpeed <= 1 + 1e-6 && none.minWind === 1, `${s.id}/${seed}: it sprinted, or tired, with nobody chasing it`);
    }
    assert.ok(tired >= 3, `${s.id}: a truck on its tail for a minute ran it down only ${tired} times in 4`);
    const base = hunt(s.id, 1, 'none', 60).log; assert.ok(base.maxSpeed <= 1 + 1e-6 && base.minWind === 1, `${s.id}: the unopposed run sprinted or tired`);
  }
  // cut off, it loses its wind; a sharp turn costs it too; it gets it back when it is left alone
  const m = new Mind({ def: storm('pete'), rng: stream(1, 'juke') }); m.rest(0.75); assert.equal(m.wind, 0.75); m.blow(INSTINCT.interceptWind); assert.ok(Math.abs(m.wind - (0.75 - INSTINCT.interceptWind)) < 1e-9);
  const me = { x: 0, z: 0, vx: 0, vz: 0, strength: 1 }; for (let t = 0; t < 4; t += 0.05) m.step(0.05, me, [], [], { pursuit: true }); assert.ok(Math.abs(m.wind - Math.min(0.75, 0.75 - INSTINCT.interceptWind + 4 * INSTINCT.recover)) < 0.02, `left alone it did not get its wind back at INSTINCT.recover (${m.wind.toFixed(2)})`);
});

test('the same seed is the same storm; another seed is another', () => {
  const a = hunt('sisters', 11, 'screen', 45), b = hunt('sisters', 11, 'screen', 45), c = hunt('sisters', 12, 'screen', 45);
  assert.equal(a.lost, b.lost); assert.deepEqual(a.log.moods, b.log.moods);
  assert.notDeepEqual(a.log.moods, c.log.moods);
});

test('the pursuit is pressure (2.42): it tires only while it is pressed, faster the harder; a hit gives it wind back; a pursuit is a minute or two, the first of a fight under one', () => {
  const runDown = (id, P, secs = 400) => { const m = new Mind({ def: storm(id), rng: stream(3, 'juke') }), me = { x: 0, z: 0, vx: 0, vz: 0, strength: 1 }; m.rest(1);
    for (let t = 0; t < secs; t += 0.05) { m.step(0.05, me, [], [], { pursuit: true, pressure: P }); if (m.wind <= INSTINCT.winded) return t; } return null; };
  for (const s of STORMS) {
    const full = runDown(s.id, 1), half = runDown(s.id, 0.5), none = runDown(s.id, 0, 200);
    assert.equal(none, null, `${s.id}: it tired with nobody pressing it`);
    assert.ok(full !== null && half !== null && half > full * 1.6, `${s.id}: pressing it half as hard did not take much longer (${half} s against ${full} s)`);
    // under full pressure from start to finish (the best a driver can do, without a cut-off), the first pursuit still takes a minute to two and a half
    assert.ok(full >= 60 && full <= 150, `${s.id}: run down under full pressure in ${full && full.toFixed(1)} s`);
  }
  // 2.44: the first pursuit of a fight is the short one (INSTINCT.firstChase of it): pressed hard all the way, under a minute, and
  // still twice as long pressed half as hard. In play a storm sprinting from you also spends wind, so it comes in 25 to 35 s
  // (tests/firstminute.mjs). Breaking away and later bands keep the full pursuit above
  const first = (id, P) => { const m = new Mind({ def: storm(id), rng: stream(3, 'juke') }), me = { x: 0, z: 0, vx: 0, vz: 0, strength: 1 }; m.rest(1);
    for (let t = 0; t < 300; t += 0.05) { m.step(0.05, me, [], [], { pursuit: true, pressure: P, chase: INSTINCT.firstChase }); if (m.wind <= INSTINCT.winded) return t; } return null; };
  const firsts = STORMS.map((s) => first(s.id, 1));
  for (const [i, s] of STORMS.entries()) {
    const full = firsts[i], half = first(s.id, 0.5);
    assert.ok(full !== null && full >= 30 && full <= 60, `${s.id}: the first pursuit under full pressure took ${full && full.toFixed(1)} s`);
    assert.ok(half > full * 1.6, `${s.id}: in the first pursuit, pressing it half as hard did not take much longer (${half} s against ${full} s)`);
  }
  // each keeps its temperament: skittish Pete tires first, Agnes (slow to give up) and bold Old Midnight last
  const at = (id) => firsts[STORMS.findIndex((s) => s.id === id)];
  assert.ok(at('pete') < at('sisters') && at('sisters') < at('agnes') && at('pete') < at('midnight'), `first pursuits: ${STORMS.map((s, i) => `${s.id} ${firsts[i].toFixed(1)}`).join(', ')}`);
  // fall away and it gets its wind back: pressed most of the way down, then left alone for 20 s
  { const m = new Mind({ def: storm('pete'), rng: stream(2, 'juke') }), me = { x: 0, z: 0, vx: 0, vz: 0, strength: 1 }; m.rest(1);
    for (let t = 0; t < 26; t += 0.05) m.step(0.05, me, [], [], { pursuit: true, pressure: 1, chase: INSTINCT.firstChase });
    const low = m.wind; for (let t = 0; t < 20; t += 0.05) m.step(0.05, me, [], [], { pursuit: true, pressure: 0, chase: INSTINCT.firstChase });
    assert.ok(low < 0.55 && m.wind > low + 0.3, `falling away for 20 s took it from ${low.toFixed(2)} to ${m.wind.toFixed(2)} wind`); }
  const m = new Mind({ def: storm('agnes'), rng: stream(1, 'juke') }); m.rest(0.6); m.blow(0.3); m.breathe(INSTINCT.hitBack); assert.ok(Math.abs(m.wind - (0.3 + INSTINCT.hitBack)) < 1e-9); m.breathe(5); assert.equal(m.wind, 0.6, 'a hit never gives it more wind than the band allows');
});

// 2.44: the storms' wind keeps its order: Pete the teacher is the shortest-winded, then the Sisters (they run more and pay for it),
// Agnes, and Old Midnight the longest (13.5 since 2.44, 14 before it: its first chase ran past 35 s for a good driver)
test('the stamina order holds: Pete < the Sisters < Agnes < Midnight', () => {
  const st = (id) => temperOf(STORMS.find((s) => s.id === id)).stamina;
  assert.ok(st('pete') < st('sisters') && st('sisters') < st('agnes') && st('agnes') < st('midnight'), ['pete', 'sisters', 'agnes', 'midnight'].map((id) => `${id} ${st(id)}`).join(', '));
});
