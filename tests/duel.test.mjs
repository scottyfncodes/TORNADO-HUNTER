// 2.50: the duel (src/duel.js): from the first line until the finale the camera faces the storm, and you push where you want to go.
// The real truck (src/rig.js) on flat ground, driven by the stick as the game reads it, and the camera's arithmetic on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toTruck, frameDuel, duelling } from '../src/duel.js';
import { DUEL, FEEL, RIGS, STORMS } from '../src/config.js';
import { rig } from './driving.lib.mjs';

const DT = 1 / 60;
// the frame as src/main.js takes it: the storm at the origin, seen from where the truck will be in a moment
const frame = (r) => { const dx = -r.x - r.vx * DUEL.aim, dz = -r.z - r.vz * DUEL.aim, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, heading: r.heading, speed: Math.hypot(r.vx, r.vz), sliding: r.drifting }; };
const start = (def, dist, heading, v) => { const { r, w } = rig(def, 1); r.x = 0; r.z = -dist; r.heading = heading; const s = v ?? r.topSpeed; r.vx = Math.sin(heading) * s; r.vz = Math.cos(heading) * s; r.speed = s; return { r, w }; };
const drive = (r, w, secs, push, each) => { for (let t = 0; t < secs; t += DT) { r.update(DT, toTruck(push, frame(r)), w, 0, 0); if (each && each(t) === false) return t; } return secs; };

test('up goes at it, down gets away from it, right and left go round it', () => {
  for (const [push, along, across] of [[{ x: 0, y: 1 }, 1, 0], [{ x: 0, y: -1 }, -1, 0], [{ x: 1, y: 0 }, 0, 1], [{ x: -1, y: 0 }, 0, -1]]) {
    const { r, w } = start(RIGS[0], 260, 0, 0); drive(r, w, 1.6, push);
    const f = frame(r), v = Math.hypot(r.vx, r.vz), a = (r.vx * f.x + r.vz * f.z) / v, s = (-r.vx * f.z + r.vz * f.x) / v;
    assert.ok(v > 8 && a * along + s * across > 0.85, `${JSON.stringify(push)}: ${v.toFixed(0)} m/s, ${a.toFixed(2)} along, ${s.toFixed(2)} across`);
  }
});

test('held to one side it goes round the storm: twelve seconds, and neither in nor out by more than a tenth', () => {
  for (const def of Object.values(RIGS)) for (const x of [1, -1]) {
    const { r, w } = start(def, 210, x > 0 ? -Math.PI / 2 : Math.PI / 2); let lo = 1e9, hi = 0; drive(r, w, 12, { x, y: 0 }, () => { const d = Math.hypot(r.x, r.z); lo = Math.min(lo, d); hi = Math.max(hi, d); });
    assert.ok(lo > 189 && hi < 231, `${def.name}, ${x > 0 ? 'right' : 'left'}: between ${lo.toFixed(0)} and ${hi.toFixed(0)} m`);
  }
});

test('turned right round at full speed it is going the other way in under 1.6 s, whatever the truck', () => {
  for (const def of Object.values(RIGS)) {
    const { r, w } = start(def, 230, -Math.PI / 2); const t = drive(r, w, 4, { x: -1, y: 0 }, () => { const f = frame(r); return !(r.vx * f.z - r.vz * f.x > 12); });
    assert.ok(t < 1.6, `${def.name}: ${t.toFixed(2)} s`);
  }
});

test('a stick let go lets the truck roll, and a nudge is not a command', () => {
  const f = { x: 0, z: 1, heading: 0, speed: 30 };
  assert.deepEqual([toTruck({ x: 0, y: 0 }, f).throttle, toTruck({ x: DUEL.dead * 0.7, y: 0 }, f).steer], [0, 0]);
});

// its face as it is drawn: on the near side of its funnel, which on a wedge is some 70 m nearer than its middle (2.51: until then this
// test, like the camera, measured a face on the middle line, and passed with Big Agnes's eyes off the top of a phone on its side)
const face = (def) => { const v = def.type === 'Wedge' ? 0.4 : 0.43, h = def.type === 'Wedge' ? 0.12 : 0.115, r = def.r0 + (def.r1 - def.r0) * Math.pow(v, def.pow || (def.type === 'Wedge' ? 1.25 : def.type === 'Rope' ? 2.2 : 1.7)); return { face: def.height * (v + h * 0.45), wide: Math.max(r, def.height * h * 0.85) * 1.1 }; };
const SCREENS = [[390 / 664, DUEL.fovPort], [390 / 844, DUEL.fovPort], [844 / 390, DUEL.fov], [667 / 375, DUEL.fov], [16 / 9, DUEL.fov]];

test('at the distances it is fought from, its whole face and the truck are both in the clear, upright and on its side', () => {
  for (const def of STORMS) for (const [aspect, fov] of SCREENS) {
    const reach = def.height * 0.58 * 0.92, top = aspect < 1 ? DUEL.faceTopPort : DUEL.faceTop;
    for (const dist of [Math.max(def.killR + 45, reach * 0.55), reach, reach + 40, def.zone * FEEL.wheelGunRange, 330]) for (const across of [-1, 0, 1]) for (const away of [0, 1]) {
      const o = frameDuel({ dist, ...face(def), across, away, fov, aspect }), say = `${def.id} from ${dist.toFixed(0)} m, ${aspect.toFixed(2)}, away ${away}`;
      assert.ok(o.faceY > 0 && o.faceY < top + 0.09, `${say}: its brows at ${o.faceY.toFixed(2)}`);
      assert.ok(o.truckY < -0.25 && o.truckY > -0.63, `${say}: the truck at ${o.truckY.toFixed(2)}`);
      assert.ok(o.back <= DUEL.backMost + 1e-9, `${say}: ${o.back.toFixed(0)} m back`);
    }
  }
});

test('the duel is from the first line until the finale, with you at the wheel', () => {
  const m = (o) => duelling({ result: null, view: 'drive', cine: null, storm: { alive: true }, held: false, phase: 'chase', sp: { busy: false }, ...o });
  assert.equal(m({}), false, 'a chase is a chase');
  assert.ok(m({ phase: 'hold' }) && m({ held: true }) && m({ held: true, phase: 'surge' }) && m({ held: true, phase: 'rip' }));
  assert.ok(!m({ held: true, view: 'gun' }) && !m({ held: true, cine: {} }) && !m({ held: true, result: {} }) && !m({ held: true, storm: { alive: false } }));
});

test('up close the camera gives ground for a tall storm and not for a short one, smoothly as you go in', () => {
  const at = (h, dist, aspect = 844 / 390) => frameDuel({ dist, face: h, wide: 30, across: 0, away: 0, fov: aspect < 1 ? DUEL.fovPort : DUEL.fov, aspect });
  assert.equal(at(40, 120).back, DUEL.back, 'nothing to give ground for'); assert.ok(at(150, 90).back > DUEL.back + 15 && at(150, 90).up < at(40, 90).back * DUEL.up + 6, 'back, and no higher for it');
  for (const aspect of [390 / 664, 844 / 390]) for (const h of [90, 120, 154]) { let was = at(h, 320, aspect); for (let d = 319; d >= 60; d--) { const o = at(h, d, aspect); assert.ok(Math.abs(o.back - was.back) < 2 && Math.abs(o.pitch - was.pitch) < 0.03, `${h} m tall, ${d} m, ${aspect.toFixed(2)}: a jump of ${(o.back - was.back).toFixed(1)} m, ${(o.pitch - was.pitch).toFixed(3)} rad`); was = o; } }
});
