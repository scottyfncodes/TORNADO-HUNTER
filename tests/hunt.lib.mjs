// The plains as the storm sees them, under Node: the world's layout (src/world.js, no textures, no GPU) and the counted structures.
// Shared by tests/hunt.test.mjs and tests/instinct.test.mjs.
import { World, TOWNS } from '../src/world.js';
import { assetsOf } from '../src/hunt.js';
import { STORMS, FEEL } from '../src/config.js';

const w = new World({ add() {} }, { low: false }); w.layout({ vegetation: [] });
export const ASSETS = assetsOf(w.structures(), TOWNS, w.farms);
export { TOWNS };
// where each storm starts (src/combat.js STARTS and the rolling start's lead), as simulate() wants it
const STARTS = { pete: [768, -1100, 0], agnes: [-1050, 768, Math.PI / 2], sisters: [256, 1050, Math.PI], midnight: [-768, -1100, 0] };
export function startOf(def) {
  const [rx, rz, hd] = STARTS[def.id], fx = Math.sin(hd), fz = Math.cos(hd), lead = def.lead || FEEL.startLead;
  return { x: rx + fx * lead + fz * 40, z: rz + fz * lead - fx * 40, heading: Math.atan2(fz, fx), rig: { x: rx, z: rz, hd } };
}
export const storm = (id) => STORMS.find((s) => s.id === id);

// A hunter under Node: a truck that drives like the rig at the wheel (top speed, acceleration, turn rate), following one of three
// policies against a storm run by the real brain on the real plains, for the herding tests. Nothing shoots: this measures what
// position alone does to where the storm goes.
//   tail:   chase it from behind (where it has been)
//   screen: get between it and the town it is going for (the HUD names it), 160 m out from the storm
//   guard:  stand in front of the town it is going for (or the nearest), between it and the storm
//   none:   stay home
// o.pursuit (2.41): the storm is hunted and not yet run down: pressed, it sprints and tires (the unopposed storm, run step by step the same way)
import { Mind, glide, temperOf } from '../src/instinct.js';
import { Ledger, footOf, startBody } from '../src/hunt.js';
import { stream } from '../src/daily.js';
import { HUNT, INSTINCT } from '../src/config.js';
export function hunt(id, seed, policy, secs = 60, o = {}) {
  const def = storm(id), st = startOf(def), dt = HUNT.dt, ledger = new Ledger(ASSETS), rng = stream(seed, 'juke');
  const mind = new Mind({ temper: o.temper || temperOf(def), rng, heading: st.heading, flow: -Math.PI / 4 });
  const b = startBody(st, def), h = { x: st.rig.x, z: st.rig.z, hd: st.rig.hd, sp: 40 };
  const me = { x: 0, z: 0, vx: 0, vz: 0, strength: o.strength ?? 1 }, H = [{ id: 'you', w: 1, x: 0, z: 0, vx: 0, vz: 0 }], got = [], log = { moods: {}, turns: 0, abandons: [], maxRate: 0, maxAcc: 0, minD: 1e9, desp: 0, minWind: 1, runDown: null, maxSpeed: 0 };
  let t = 0, lastH = mind.h, lastSp = 0;
  while (t < secs) {
    me.x = b.x; me.z = b.z; me.vx = b.vx; me.vz = b.vz;
    // the hunter's target point
    let tx = h.x, tz = h.z; const f = mind.focus, sd = Math.hypot(b.x - h.x, b.z - h.z);
    if (policy === 'tail') { const l = Math.hypot(b.vx, b.vz) || 1; tx = b.x - b.vx / l * 150; tz = b.z - b.vz / l * 150; }
    else if (policy === 'screen') { if (f) { const l = Math.hypot(f.x - b.x, f.z - b.z) || 1; tx = b.x + (f.x - b.x) / l * 160; tz = b.z + (f.z - b.z) / l * 160; } else { tx = b.x; tz = b.z; } }
    else if (policy === 'guard') { // stand in front of the town it is going for (or the nearest town), 150 m out toward the storm
      const T = f && f.kind === 'town' ? f : ledger.prey().filter((c) => c.kind === 'town').reduce((a, c) => (!a || Math.hypot(c.x - b.x, c.z - b.z) < Math.hypot(a.x - b.x, a.z - b.z) ? c : a), null);
      const l = Math.hypot(b.x - T.x, b.z - T.z) || 1; tx = T.x + (b.x - T.x) / l * 150; tz = T.z + (b.z - T.z) / l * 150; }
    else if (policy === 'none') { tx = h.x; tz = h.z; }
    if (policy !== 'none') { // drive there: turn toward it at 2 rad/s, full throttle until close, then match
      const want = Math.atan2(tx - h.x, tz - h.z), d = Math.atan2(Math.sin(want - h.hd), Math.cos(want - h.hd)), gap = Math.hypot(tx - h.x, tz - h.z);
      h.hd += Math.max(-2 * dt, Math.min(2 * dt, d)); const top = gap > 40 ? 53 : Math.max(10, Math.hypot(b.vx, b.vz)); h.sp += Math.max(-36 * dt, Math.min(30 * dt, top - h.sp));
      h.x += Math.sin(h.hd) * h.sp * dt; h.z += Math.cos(h.hd) * h.sp * dt;
    }
    H[0].x = h.x; H[0].z = h.z; H[0].vx = Math.sin(h.hd) * h.sp; H[0].vz = Math.cos(h.hd) * h.sp;
    mind.step(dt, me, policy === 'none' ? [] : H, ledger.prey(), { think: true, pursuit: !!o.pursuit });
    log.minWind = Math.min(log.minWind, mind.wind); if (o.pursuit && log.runDown === null && mind.wind <= INSTINCT.winded) log.runDown = t; log.maxSpeed = Math.max(log.maxSpeed, mind.speed);
    for (const e of mind.events) { if (e.kind === 'turn') log.turns++; if (e.kind === 'abandon') log.abandons.push(e.c.name); }
    log.moods[mind.mood] = (log.moods[mind.mood] || 0) + dt; log.desp = Math.max(log.desp, mind.desp);
    b.moveX = mind.hx; b.moveZ = mind.hz; b.moveSpeed = def.run * mind.speed; if (o.pursuit) b.moveSpeed = Math.min(b.moveSpeed, 64 * INSTINCT.sprintCap); else if (sd > 170) b.moveSpeed = Math.min(b.moveSpeed, 53 * 0.86); // (src/combat.js drive)
    const vx0 = b.vx, vz0 = b.vz; glide(b, dt);
    log.maxRate = Math.max(log.maxRate, Math.abs(Math.atan2(Math.sin(mind.h - lastH), Math.cos(mind.h - lastH))) / dt); lastH = mind.h;
    log.maxAcc = Math.max(log.maxAcc, Math.hypot(b.vx - vx0, b.vz - vz0) / dt); log.minD = Math.min(log.minD, sd);
    if (ledger.sweep(b.x, b.z, footOf(def), got).length) for (const [cid, v] of Ledger.byCluster(got)) mind.feed(cid, v);
    t += dt;
  }
  const towns = Object.fromEntries([...ledger.clusters.values()].filter((c) => c.kind === 'town').map((c) => [c.name, c.lost]));
  return { lost: ledger.lost, towns, log, mind };
}
