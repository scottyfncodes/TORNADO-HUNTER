// 2.40: what the storm costs and what the hunt saved, under Node: node --test tests/
// The structures counted, the ledger that counts them, the unopposed run (the potential damage) and the measure of a hunt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ASSETS, TOWNS, startOf, storm } from './hunt.lib.mjs';
import { Ledger, simulate, report, money, footOf, startBody } from '../src/hunt.js';
import { STORMS, HUNT, INSTINCT } from '../src/config.js';

test('the plains are counted: every town and farm building, the power line, each critical site named', () => {
  const towns = Object.values(TOWNS).map((t) => t.name), L = new Ledger(ASSETS), C = [...L.clusters.values()];
  for (const t of towns) { const c = L.clusters.get(t); assert.ok(c && c.kind === 'town' && c.n >= 25, `${t}: ${c && c.n} structures`); }
  assert.ok(C.filter((c) => c.kind === 'farm').length >= 12, 'too few farms counted');
  assert.ok(L.clusters.get('line') && L.clusters.get('line').n > 20, 'the power line was not counted');
  const crit = ASSETS.filter((a) => a.critical); assert.equal(crit.length, towns.length * 3, 'a church, a water tower and a grain elevator a town');
  for (const t of towns) for (const k of ['church', 'water tower', 'grain elevator']) assert.ok(crit.some((a) => a.critical === `${t}'s ${k}`), `${t}'s ${k}`);
  assert.ok(ASSETS.every((a) => a.value === HUNT.value[a.type] && a.r > 0));
});

test('the ledger counts each structure once, at the storm foot, and keeps each place up to date', () => {
  const L = new Ledger(ASSETS), town = L.clusters.get('Hadley'), was = { left: town.left, x: town.x };
  const got = L.sweep(TOWNS.pete.x, TOWNS.pete.z, 40); assert.ok(got.length > 0, 'nothing at the middle of Hadley');
  const lost = L.lost, n = L.count; assert.equal(lost, got.reduce((a, x) => a + x.value, 0));
  assert.equal(L.sweep(TOWNS.pete.x, TOWNS.pete.z, 40).length, 0, 'a structure was counted twice'); assert.equal(L.lost, lost); assert.equal(L.count, n);
  assert.equal(town.left, was.left - lost); assert.equal(town.lost, lost);
  // the radius is the storm's foot plus the structure's own reach, as World.feed reads it
  const a = ASSETS.find((x) => x.type === 'barn'), L2 = new Ledger(ASSETS);
  assert.equal(L2.sweep(a.x + a.r + 9.9, a.z, 10).includes(a), true); assert.equal(new Ledger(ASSETS).sweep(a.x + a.r + 10.1, a.z, 10).includes(a), false);
  assert.equal(footOf(storm('pete')), storm('pete').r0 * 1.5 + 6); assert.ok(footOf(storm('pete'), 0.5) < footOf(storm('pete')));
});

test('the unopposed run is deterministic, can be carried on, and always finds something to destroy', () => {
  for (const s of STORMS) {
    const st = startOf(s), go = (seed, until) => simulate({ def: s, seed, start: st, assets: ASSETS, until, flow: -Math.PI / 4 });
    const a = go(3, HUNT.life), b = go(3, HUNT.life); assert.equal(a.ledger.lost, b.ledger.lost); assert.deepEqual(a.track, b.track);
    const half = go(3, HUNT.life / 2), rest = simulate({ def: s, resume: half, until: HUNT.life }); assert.equal(rest.ledger.lost, a.ledger.lost, `${s.id}: carried on in two parts it did something else`);
    let hits = 0; for (let seed = 1; seed <= 10; seed++) { const r = go(seed, HUNT.life); assert.ok(r.ledger.lost > 0, `${s.id}/${seed}: unopposed, it destroyed nothing`); if ([...r.ledger.clusters.values()].some((c) => c.kind === 'town' && c.lost > 0)) hits++; }
    assert.ok(hits >= 8, `${s.id}: unopposed, it reached a town in only ${hits} of 10`);
    const sb = startBody(st, s); assert.ok(Math.abs(Math.hypot(sb.vx, sb.vz) - s.run * INSTINCT.cruise) < 1e-9, 'it does not start at its prowl');
  }
});

test('the measure: prevented is potential less actual, and the shares and counts follow', () => {
  const s = storm('pete'), st = startOf(s), base = simulate({ def: s, seed: 4, start: st, assets: ASSETS, until: HUNT.life }), P = base.ledger.lost;
  // killed at once, out in the fields: nothing done, all of it prevented
  const clean = report(base, new Ledger(ASSETS), 20, HUNT.life); assert.equal(clean.actual, 0); assert.equal(clean.prevented, P); assert.equal(clean.share, 1);
  assert.equal(clean.structures.saved, clean.structures.inPath); assert.equal(clean.critical.lost.length, 0);
  // exactly what it would have done: nothing prevented
  const same = new Ledger(ASSETS); for (const a of base.ledger.assets) if (base.ledger.down[a.i]) same.sweep(a.x, a.z, 0.01);
  const none = report(base, same, 180, HUNT.life); assert.equal(none.actual, P); assert.equal(none.prevented, 0); assert.equal(none.share, 0); assert.equal(none.structures.saved, 0);
  // pushed into more than it would have done: no credit, and the share never goes below nothing
  const worse = new Ledger(ASSETS); for (const t of Object.values(TOWNS)) worse.sweep(t.x, t.z, 400);
  const w = report(base, worse, 90, HUNT.life); assert.equal(w.prevented, 0); assert.equal(w.share, 0); assert.ok(w.actual > w.potential);
  // half: half
  const halfL = new Ledger(ASSETS); let got = 0; for (const a of base.ledger.assets) if (base.ledger.down[a.i] && got + a.value <= P / 2) { halfL.sweep(a.x, a.z, 0.01); got += a.value; }
  const h = report(base, halfL, 60, HUNT.life); assert.ok(Math.abs(h.share - (P - got) / P) < 1e-9 && h.share >= 0.5);
});

test('a wrecked truck leaves the storm running: what it goes on to do is counted, and nothing twice', () => {
  const s = storm('sisters'), st = startOf(s), base = simulate({ def: s, seed: 2, start: st, assets: ASSETS, until: HUNT.life });
  const live = simulate({ def: s, seed: 2, start: st, assets: ASSETS, until: 30 }), at30 = live.ledger.lost, count30 = live.ledger.count;
  simulate({ def: s, seed: 99, until: HUNT.life, from: { mind: live.mind, body: live.body, ledger: live.ledger, t: 30, thin: 1, stage: 0, strength: 1 } });
  assert.ok(live.ledger.lost >= at30 && live.ledger.count >= count30);
  assert.equal(live.ledger.down.reduce((a, d) => a + d, 0), live.ledger.count, 'a structure was counted twice');
  const r = report(base, live.ledger, 30, HUNT.life, true); assert.equal(r.projected, true); assert.equal(r.actual, live.ledger.lost);
});

test('money reads as the results screen says it', () => {
  assert.equal(money(0), '$0K'); assert.equal(money(840), '$840K'); assert.equal(money(994), '$994K'); assert.equal(money(995), '$1.0M'); assert.equal(money(3420), '$3.4M'); assert.equal(money(12400), '$12M'); assert.equal(money(-5), '$0K');
});

// 2.44: every hunt of a storm is measured against the same unopposed run, however long the hunt took. Until 2.44 the horizon was
// the hunt's own length when that was over HUNT.life (then 180 s, and most fights had grown longer): the same storm, the same
// seed, the same damage done, and the slower hunt was credited with preventing more of a bigger potential
test('the same storm hunted slower is measured against the same potential, and never grades as having prevented more', async () => {
  const { Mission } = await import('../src/combat.js');
  const s = storm('agnes'), st = startOf(s), base = simulate({ def: s, seed: 2, start: st, assets: ASSETS, until: HUNT.life });
  const live = simulate({ def: s, seed: 2, start: st, assets: ASSETS, until: 60 }); // what the hunted storm tore up before it died
  const at = (time) => Mission.prototype.measure.call({ time, base, ledger: live.ledger, def: s, storm: {}, rematch: 0 }, true);
  const fast = at(150), slow = at(250), slowest = at(HUNT.life + 60);
  assert.ok(HUNT.life >= 300, `the horizon (${HUNT.life} s) is shorter than a fight`);
  assert.equal(slow.potential, fast.potential); assert.equal(slowest.potential, fast.potential); assert.equal(slow.horizon, HUNT.life);
  assert.ok(slow.share <= fast.share && slowest.share <= fast.share);
});

// 2.48: Agnes grabbed a truck, fed, and grabbed it again 0.2 s later: a sliver of healing between two hits took it back over the line
test('what it does at a threshold it does once: a sliver healed does not arm it again, a real meal does; nor does it grab what it cannot reach', async () => {
  const { Mission } = await import('../src/combat.js');
  const make = (o = {}) => ({ phase: 'chase', stageMax: 100, hp: 100, storm: {}, runDown: true, def: { twist: { grabs: [0.5] } }, escaped: true, stage: 0, view: 'drive', dist: 100, zone: 200, n: 0, startGrab() { this.n++; }, ...o }), hit = (m, n) => Mission.prototype.damageStorm.call(m, n, null, false);
  const m = make(); hit(m, 49); assert.equal(m.n, 0); hit(m, 2); assert.equal(m.n, 1, 'over the line'); m.hp += 3; hit(m, 4); assert.equal(m.n, 1, 'a sliver: not again'); m.hp += 20; hit(m, 25); assert.equal(m.n, 2, 'a meal: again');
  m.hp = 100; hit(m, 60); assert.equal(m.n, 3, 'the next band, full again');
  const far = make({ dist: 260 }); hit(far, 60); assert.equal(far.n, 0, 'out of its reach at the wheel'); const gun = make({ dist: 260, view: 'gun' }); hit(gun, 60); assert.equal(gun.n, 1, 'on the turret, as before');
});
