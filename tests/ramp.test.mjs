// 2.29 ramps: a truck at full speed takes off, whatever the frame rate (node --test tests/)
// Until the fix the lip was checked in a 0.8 m window just past the top of the ramp: at 60 m/s one step is a metre at 60 Hz and
// three at 20 Hz, so a fast truck stepped over the window and never left the ground. The real Rig and the real Chase, on a flat
// stub world, one ramp laid square across the road ahead.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './driving.lib.mjs';
import { Chase } from '../src/chase.js';
import fs from 'node:fs';
import { FEEL } from '../src/config.js';
import { World, KIT, ovalArc } from '../src/world.js';

function jump(hz, speed, throttle = 1) {
  const { r, w } = rig(undefined, 2, speed); w.near = () => {};
  const noop = () => {}, G = { scene: { add: noop, remove: noop }, world: w, fx: { puff: noop, ringAt: noop, shake: noop }, hud: { burst: noop }, audio: { gust: noop }, kickFov: noop };
  const m = { G, rig: r, view: 'drive', home: null, stats: {}, storm: { x: 1e5, z: 1e5 }, earn: noop, call: noop };
  const c = new Chase(m); assert.ok(c.place(0, 40, 0), 'the ramp was laid');
  const dt = 1 / hz; let air = 0, t = 0;
  while (t < 3) { r.update(dt, { steer: 0, throttle }, w, 0, 0); c.ramp(dt); air = Math.max(air, r.air); t += dt; }
  c.dispose(); return { air, jumps: m.stats.jumps || 0 };
}

for (const hz of [60, 30, 20]) for (const speed of [25, 45, 62]) {
  test(`a ramp at ${speed} m/s launches the truck at ${hz} Hz`, () => {
    const J = jump(hz, speed);
    assert.equal(J.jumps, 1, `took off ${J.jumps} times`);
    assert.ok(J.air > FEEL.airBurst, `only ${J.air.toFixed(2)} s in the air (AIRTIME! needs ${FEEL.airBurst})`);
  });
}
test('too slow to launch: coasting onto it, it rolls over the top', () => { const J = jump(60, FEEL.rampMinSpeed - 6, 0); assert.equal(J.jumps, 0); });

// 2.44: a ramp is laid 9 m clear of any building, and the grain elevator's collider is an oval over its tower and annex (reaching
// 18.6 m from its middle along the annex, World.collideRig). Its clearance was measured to its old 8 m circle, so a ramp could be
// laid 17 m out along the annex: inside the oval, a truck on it run into the building. The real Chase.place and World.near (its
// 96 m cells) on a stub world holding one elevator
function lay(el, x, z) {
  const noop = () => {}, grid = new Map(), w = { gcell: 96, grid, near: World.prototype.near, heightAt: () => 0 };
  grid.set(Math.floor(el.x / 96) + ',' + Math.floor(el.z / 96), [el]);
  const G = { scene: { add: noop, remove: noop }, world: w }, c = new Chase({ G, storm: { x: 1e5, z: 1e5 } });
  const ok = c.place(x, z, 0); c.dispose(); return ok;
}
const elevator = (x, z, rot = 0) => ({ type: 'elevator', kit: KIT.elevator, x, z, y: 0, rot, scale: 1, r: KIT.elevator.r, state: 0 });
const gap = (el, x, z) => { const [cx, cz, r] = ovalArc(el.kit, el.x, el.z, el.rot, el.scale, x, z); return Math.hypot(x - cx, z - cz) - r; };

test('a ramp is never laid within 9 m of the elevator\'s oval, and is laid wherever it is further', () => {
  for (const rot of [0, 0.7, Math.PI / 2, 2.5]) {
    const el = elevator(40, 40, rot); let inside = 0, clear = 0;
    for (let i = 0; i < 72; i++) for (let d = 4; d <= 34; d += 0.5) {
      const a = i / 72 * Math.PI * 2, x = el.x + Math.cos(a) * d, z = el.z + Math.sin(a) * d, g = gap(el, x, z);
      if (Math.abs(g - 9) < 0.05) continue; // (on the line itself)
      const ok = lay(el, x, z);
      if (g < 9) { assert.equal(ok, false, `laid ${g.toFixed(2)} m from the oval (${Math.hypot(x - el.x, z - el.z).toFixed(1)} m from its middle, turned ${rot})`); inside++; }
      else { assert.equal(ok, true, `not laid ${g.toFixed(2)} m clear of the oval (turned ${rot})`); clear++; }
    }
    assert.ok(inside > 500 && clear > 500, `both sides of the line were tried (${inside} within, ${clear} clear)`);
  }
});

test('17 m out along the annex (clear of its old 8 m circle by 9 m): not laid; 9 m past the annex\'s end: laid', () => {
  const el = elevator(40, 40), [L, r] = KIT.elevator.oval;
  assert.equal(lay(el, el.x + 17, el.z), false, 'laid inside the annex');
  assert.equal(lay(el, el.x + L + r + 9.1, el.z), true, 'not laid 9.1 m past the annex\'s end');
  assert.equal(lay(el, el.x - r - 9.1, el.z), true, 'not laid 9.1 m past the tower\'s end');
});

test('across a cell edge: an elevator in the next cell is seen out to the end of its annex', () => {
  // its middle at x = 93, its annex across the edge at x = 96 to 111.6; a ramp at x = 112 is 16 m into the next cell
  const el = elevator(93, 40);
  assert.equal(lay(el, 112, 40), false, 'laid 0.4 m off the annex\'s end');
  assert.equal(lay(el, 121, 40), true, 'not laid 9.4 m past it');
});

// the worst a cell edge can do: World.near() hands buildings back by the 96 m cell their middle is in, so the one a ramp most
// easily misses has its middle just inside a cell's edge and reaches furthest across it. The elevator reaches 18.6 m along its
// annex and is kept 9 m clear of: 27.6 m (it was looked for out to 26 m, and a ramp 26 to 27.6 m off the end of its annex, in the
// next cell, was laid 7.4 m from it). Every heading of the annex, its middle at the edge and a little in from it
test('a cell edge at its worst: the elevator\'s middle just inside it, its annex reaching across it, at every heading', () => {
  const [L, r] = KIT.elevator.oval, reach = L + r + 9;
  for (let k = 0; k < 16; k++) for (const e of [0.01, 0.5, 1.6, 4, 12]) {
    const rot = k / 16 * Math.PI * 2, ux = Math.cos(rot), uz = -Math.sin(rot); // (the annex's way in the world: local +x)
    const edge = (u) => (u > 1e-9 ? 96 - e : u < -1e-9 ? e : 48), el = elevator(edge(ux), edge(uz), rot);
    const at = (d) => lay(el, el.x + ux * d, el.z + uz * d);
    assert.equal(at(reach - 0.05), false, `laid 8.95 m off the end of the annex (heading ${k}/16, ${e} m in from the edge)`);
    assert.equal(at(reach + 0.05), true, `not laid 9.05 m off the end of the annex (heading ${k}/16, ${e} m in from the edge)`);
  }
});

// and every building in the real world (assets/models/terrain_scatter.json, as World.layout lays it), each type at the largest it
// is laid, at the worst edge: a ramp just inside its 9 m is not laid, just outside it is. A building that reached further than the
// ramp looks would fail here
test('every building as the world lays it, at its largest, at the worst cell edge: kept 9 m clear', () => {
  const w = Object.create(World.prototype); w.env = { low: false };
  w.layout(JSON.parse(fs.readFileSync(new URL('../assets/models/terrain_scatter.json', import.meta.url))));
  const big = {}; for (const p of w.placements) { const kit = KIT[p.type]; if (kit && !kit.deco && !kit.soft && !(big[p.type] >= p.scale)) big[p.type] = p.scale; }
  assert.ok(big.elevator && big.barn && big.house, `the world's buildings were laid (${Object.keys(big).join(', ')})`);
  for (const [type, scale] of Object.entries(big)) {
    const kit = KIT[type], p = { type, kit, x: 96 - 0.01, z: 40, y: 0, rot: 0, scale, r: (kit.r || 0) * scale, state: 0 };
    const reach = (kit.oval ? (kit.oval[0] + kit.oval[1]) * scale : p.r || 3) + 9;
    assert.equal(lay(p, p.x + reach - 0.05, p.z), false, `${type} (scale ${scale}): laid 8.95 m from it`);
    assert.equal(lay(p, p.x + reach + 0.05, p.z), true, `${type} (scale ${scale}): not laid 9.05 m from it`);
  }
});
