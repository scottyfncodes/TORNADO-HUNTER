// Issue #55: the grain elevator's collider. Its model is a tower 10 m square with an annex off one side to 17 m from its middle;
// until 2.45 its collider was the 8 m circle every building had, and a truck drove 9 m into the annex (454 of 784 approaches
// here ended inside the model). Circles laid along the annex made pockets between them a truck was held in; a capsule over both
// had flat sides, and a truck pressed square into one with the way on straight behind it went back and forth along it (the
// slide the way its nose points, tests/collide.test.mjs, changed sides as its wheel crossed the line) for 20 s. It is an oval:
// two end circles joined by two wide arcs that meet them edge to edge, round everywhere, met by World.collideRig as the circle
// of the oval nearest the truck, so it is treated as any other building is
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World, KIT, ovalArc, ovalAt } from '../src/world.js';
import { rig } from './driving.lib.mjs';

const DT = 1 / 60, E = KIT.elevator;
// the model's footprint (src/world.js: KIT.elevator.g), rot 0: the tower and the annex toward +x
const BOXES = [[-5, 5, -5, 5], [3, 17, -4, 4]];
const toFoot = (x, z) => Math.min(...BOXES.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d))));
const outside = (x, z, kit = E) => { const [cx, cz, r] = ovalArc(kit, 0, 0, 0, 1, x, z); return Math.hypot(x - cx, z - cz) - r; };

test('the oval covers the model: every point of the footprint\'s edge inside it, and it no more than a metre wider than its ends', () => {
  for (const [a, b, c, d] of BOXES) for (let i = 0; i <= 200; i++) for (const [x, z] of [[a + (b - a) * i / 200, c], [a + (b - a) * i / 200, d], [a, c + (d - c) * i / 200], [b, c + (d - c) * i / 200]]) assert.ok(outside(x, z) < 0, `${x.toFixed(2)},${z.toFixed(2)} is ${outside(x, z).toFixed(3)} m outside it`);
  const [L, r] = E.oval; assert.ok(outside(L / 2, r + 1) > 0 && outside(L / 2, -r - 1) > 0, 'its sides bulge less than a metre past its end circles');
  assert.ok(outside(-r - 0.01, 0) > 0 && outside(L + r + 0.01, 0) > 0, 'its ends are its end circles');
  assert.equal(E.r, 8, 'its circle (what the storm eats and the hunt counts) is as it was');
});

test('round everywhere: the circle it is met as changes edge to edge round it (no corner, no flat side)', () => {
  let prev = null, most = 0;
  for (let i = 0; i <= 3600; i++) { const a = i / 3600 * Math.PI * 2, x = 5.75 + Math.cos(a) * 40, z = Math.sin(a) * 40, [cx, cz, cr] = ovalArc(E, 0, 0, 0, 1, x, z), d = Math.hypot(x - cx, z - cz), px = cx + (x - cx) / d * cr, pz = cz + (z - cz) / d * cr; // (the point of the oval nearest)
    if (prev) most = Math.max(most, Math.hypot(px - prev[0], pz - prev[1])); prev = [px, pz]; assert.ok(cr <= 30.0001, 'no side flatter than a 30 m circle'); }
  assert.ok(most < 0.5, `the nearest point moves smoothly round it (${most.toFixed(3)} m at most between neighbouring looks)`);
});

test('turned and scaled, it turns and scales with the model (rotation.y: local +x is world (cos, -sin))', () => {
  const at = (x, z) => ovalArc(E, 100, 50, Math.PI / 2, 2, x, z), [L, r] = E.oval;
  let [cx, cz, cr] = at(100, 50 - (L * 2 + 40)); assert.ok(Math.abs(cx - 100) < 1e-9 && Math.abs(cz - (50 - L * 2)) < 1e-9 && cr === r * 2, `beyond the annex end: its end circle (${cx},${cz},${cr})`);
  [cx, cz, cr] = at(100, 90); assert.ok(Math.abs(cx - 100) < 1e-9 && Math.abs(cz - 50) < 1e-9 && cr === r * 2, 'beyond the tower end: its end circle');
  const p = { x: 100, z: 50, rot: Math.PI / 2, scale: 2, kit: E, type: 'elevator', y: 3, state: 0 }, q = ovalAt(p, 140, 50 - L); assert.equal(q.rec, p); assert.equal(q.type, 'elevator'); assert.equal(q.y, 3); assert.equal(q.r, E.oval[2] * 2, 'beside it: its side');
});

// a lone elevator at the origin, driven at with World.collideRig on a stub world holding only it (as tests/collide.test.mjs does)
function approach(kit, ang, off, aim, backs, far = 90, beyond = 300) {
  const el = { type: 'elevator', kit, x: 0, z: 0, y: 0, rot: 0, scale: 1, r: 8, state: 0 }, stub = { near: (x, z, rad, f) => f(el), launch() {} };
  const [ax0, az0] = aim, sx = ax0 - Math.sin(ang) * far + Math.cos(ang) * off, sz = az0 - Math.cos(ang) * far - Math.sin(ang) * off, tx = ax0 + Math.sin(ang) * beyond, tz = az0 + Math.cos(ang) * beyond;
  if (outside(sx, sz, kit) < 6) return null;
  const { r, w } = rig(undefined, 2, 40); r.x = sx; r.z = sz; r.heading = Math.atan2(ax0 - sx, az0 - sz); r.vx = Math.sin(r.heading) * 40; r.vz = Math.cos(r.heading) * 40;
  let stood = 0, worst = 0, contact = null, clear = null, jump = 0, clip = -Infinity, inside = Infinity, pinT = 0, backT = 0;
  for (let i = 0; i < 60 * 25; i++) {
    const t = i * DT, dx = tx - r.x, dz = tz - r.z, l = Math.hypot(dx, dz), hx = Math.sin(r.heading), hz = Math.cos(r.heading), steer = Math.max(-1, Math.min(1, (hx * dz / l - hz * dx / l) * 3));
    let ax = { steer, throttle: 1 };
    if (backs) { if (backT > 0) { backT -= DT; ax = { steer: -Math.sign(steer || 1), throttle: -1 }; } else { pinT = Math.abs(r.speed) < 3 && Math.hypot(r.vx, r.vz) < 12 ? pinT + DT : 0; if (pinT > 1.2) { pinT = 0; backT = 1.1; } } }
    r.update(DT, ax, w, 0, 0); const px = r.x, pz = r.z; World.prototype.collideRig.call(stub, r);
    const c = Math.hypot(r.x - px, r.z - pz); jump = Math.max(jump, c); if (c > 1e-6 && contact === null) contact = t;
    const o = outside(r.x, r.z, kit); inside = Math.min(inside, o - 1.5); clip = Math.max(clip, 1.5 - toFoot(r.x, r.z));
    const by = o < 4.5; stood = by && Math.hypot(r.vx, r.vz) < 5 ? stood + DT : 0; worst = Math.max(worst, stood);
    if (contact !== null && clear === null && t > contact + 0.5 && !by) clear = t - contact;
    if (l < 30) break;
  }
  return contact === null ? null : { worst, clear, jump, clip, inside };
}
// at the tower, the annex, and each notch where the annex meets the tower, from every side and either side of the line
const AIMS = [[0, 0], [10, 0], [5, 7], [5, -7]];
const sweep = (kit, backs, n = 48, offs = [-8, -4, 0, 4, 8], far, beyond) => { const res = []; for (const aim of AIMS) for (let k = 0; k < n; k++) for (const off of offs) { const t = approach(kit, k / n * Math.PI * 2, off, aim, backs, far, beyond); if (t) res.push(t); } return res; };

for (const backs of [false, true]) test(`driving at the elevator from every side (${backs ? 'a driver who backs out when held' : 'a driver who only steers for the far side'}): never into the model, never held`, () => {
  const res = sweep(E, backs), held = res.filter((t) => t.worst > 3).length, slow = res.filter((t) => t.clear === null || t.clear > 8).length;
  assert.ok(res.length > 600, `it was reached (${res.length} approaches)`);
  assert.ok(Math.min(...res.map((t) => t.inside)) > -1e-6, `never inside the oval (${Math.min(...res.map((t) => t.inside)).toFixed(4)} m)`);
  assert.ok(Math.max(...res.map((t) => t.clip)) <= 0, `never into the model (${Math.max(...res.map((t) => t.clip)).toFixed(3)} m)`);
  assert.ok(Math.max(...res.map((t) => t.jump)) < 1.5, `put out of it, not moved: ${Math.max(...res.map((t) => t.jump)).toFixed(2)} m in one frame at most`);
  assert.ok(held < res.length * 0.01, `held more than 3 s in ${held} of ${res.length} (${Math.max(...res.map((t) => t.worst)).toFixed(1)} s at worst)`);
  assert.equal(slow, 0, `${slow} of ${res.length} not clear of it 8 s after they hit it`);
});

// the flat side's trap: the approaches of the world's trap sweep (from 120 m, for a point 400 m beyond), where a capsule held a
// truck against its side in 8 of 276 here and for 20 s in a town. The oval holds none; the capsule it replaced (the same ends,
// straight sides) still does, which is what this checks it can see
test('pressed square into its side with the way on straight behind it, a driver who only steers is not held', () => {
  const held = (kit) => sweep(kit, false, 24, [-6, 0, 6], 120, 400).filter((t) => t.worst > 3).length;
  assert.equal(held(E), 0);
  assert.ok(held({ ...E, oval: [E.oval[0], E.oval[1], 1e9] }) > 0, 'flat-sided, it is');
});
