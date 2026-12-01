// The truck you see points where the truck goes (node --test tests/)
// 2.29 shipped with the heading dropped from the model's rotation (a comment swallowed the statement that applied it): the physics
// turned, the drawn truck kept facing one way and slid sideways, so steering looked dead. The real Rig on a flat stub world.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { rig } from './driving.lib.mjs';
import { Rig } from '../src/rig.js';

const yaw = (m) => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(m.quaternion); return Math.atan2(f.x, f.z); };
for (const h of [0, 0.8, -1.4, 2.6]) {
  test(`the model faces the heading (${h} rad), on the ground and in the air`, () => {
    const { r, w } = rig(); r.heading = h; r.sync(w, 0);
    assert.ok(Math.abs(Math.atan2(Math.sin(yaw(r.model) - h), Math.cos(yaw(r.model) - h))) < 0.01, `faces ${yaw(r.model).toFixed(3)} for heading ${h}`);
    r.air = 0.3; r.jump = true; r.pitchX = 0.2; r.sync(w, 0);
    assert.ok(Math.abs(Math.atan2(Math.sin(yaw(r.model) - h), Math.cos(yaw(r.model) - h))) < 0.01, 'and in the air off a ramp');
  });
}
test('steering turns the drawn truck', () => {
  const { r, w } = rig(); const y0 = yaw(r.model); for (let i = 0; i < 60; i++) r.update(1 / 60, { steer: 1, throttle: 1 }, w, 0, 0);
  assert.ok(Math.abs(yaw(r.model) - y0) > 0.3, `the model turned ${(yaw(r.model) - y0).toFixed(2)} rad in a second of full lock`);
});

// 2.31: the modelled vehicles (art-direction/models/STANDARDS.md). Every model file is read the way the game reads it, held
// to its budget, and built into a rig at workshop level 0 and 5: the turret, the muzzle the game fires from and the axles are
// where 2.30 had them, so handling, aim and the camera cannot have moved.
import fs from 'node:fs';
import { MODELS, readModel } from '../src/rig.js';
import { RIGS } from '../src/config.js';

const file = (id) => JSON.parse(fs.readFileSync(new URL(`../assets/models/${id}.json`, import.meta.url)));
const tris = (j, keys) => keys.reduce((n, k) => n + (j.parts[k] ? j.parts[k].i.length / 3 : 0), 0);
const scene = { add() {}, remove() {} }, flat = { heightAt: () => 0, normalAt: (x, z, o) => o.set(0, 1, 0), surfaceAt: () => 2 };
const build = (id, lvl = 0) => { const r = new Rig(scene, RIGS.find((d) => d.id === id), null, { hull: 1, boost: 1, recharge: 1, glow: null, ups: { winch: lvl, cable: lvl, plating: lvl, turbo: lvl } }); r.place(0, 0, 0, flat); r.model.updateMatrixWorld(true); return r; };
const count = (r) => { let n = 0; r.model.traverse((o) => { if (o.isMesh) n += o.geometry.attributes.position.count / 3; }); return n; };
const BODY = ['paint', 'trim', 'steel', 'glass', 'lamp'], WHEEL = ['wheel_trim', 'wheel_steel', 'wheel_paint'], CONVOY = ['harpooner', 'sciencebus', 'camper'];

test('every model file is format 2, whole, and inside its budget', () => {
  for (const id of ['mule', 'bulldog', 'whippet', 'turret', ...CONVOY]) {
    const j = file(id); assert.equal(j.v, 2, `${id}: format ${j.v}`); assert.equal(j.meta.id, id);
    for (const [k, d] of Object.entries(j.parts)) {
      const n = d.c.length; assert.ok(n > 0 && d.p.length === n * 3 && !d.n && d.a.length === n && d.i.length % 3 === 0, `${id}.${k}: its arrays do not agree`);
      assert.ok(d.i.every((v) => v >= 0 && v < n) && d.c.every((c) => c >= 0 && c < j.pal.length) && d.a.every((a) => a >= 0 && a <= 100), `${id}.${k}: an index, a colour or an occlusion value is out of range`);
    }
    const g = readModel(j); for (const k of Object.keys(j.parts)) { assert.equal(g[k].attributes.position.count, j.parts[k].i.length, `${id}.${k} expanded`); const N = g[k].attributes.normal.array; let bad = 0; for (let i = 0; i < N.length; i += 3) if (Math.abs(Math.hypot(N[i], N[i + 1], N[i + 2]) - 1) > 1e-3) bad++; assert.ok(bad <= N.length / 3 * 0.002, `${id}.${k}: ${bad} corners have no normal (the file carries none: they are worked out from the faces)`); }
  }
  for (const id of CONVOY) { // a convoy vehicle is one part, wheels and all, and is never close: 10,000 triangles at most
    const j = file(id); for (const k of ['paint', 'trim', 'steel', 'lamp']) assert.ok(j.parts[k], `${id} has no ${k}`); assert.ok(Object.keys(j.parts).every((k) => BODY.includes(k)), `${id}: a part the convoy does not draw (${Object.keys(j.parts)})`);
    assert.ok(tris(j, BODY) <= 10000, `${id}: ${tris(j, BODY)} triangles (10,000 at most)`);
  }
  for (const id of ['mule', 'bulldog', 'whippet']) {
    const j = file(id); for (const k of [...BODY, 'wheel_trim', 'wheel_steel']) assert.ok(j.parts[k], `${id} has no ${k}`);
    assert.ok(tris(j, BODY) <= 15000, `${id}: the body is ${tris(j, BODY)} triangles (15,000 at most)`); assert.ok(tris(j, WHEEL) <= 3000, `${id}: a wheel is ${tris(j, WHEEL)} triangles (3,000 at most)`);
    assert.ok(j.meta.track > 0.9 && j.meta.plating.length === 4 && (id === 'whippet' || j.meta.guard.length === 4) && j.meta.tips.length === 2, `${id}: meta does not say where things bolt on`);
    const t = file('turret'); assert.ok(tris(t, ['turret_paint', 'turret_trim', 'turret_steel', 'cable_steel', `gun_${id}_paint`, `gun_${id}_trim`, `gun_${id}_steel`]) <= 6000, `the turret with the ${id}'s gun is over 6,000 triangles`);
    assert.ok(t.parts[`gun_${id}_steel`], `the turret has no gun for the ${id}`);
  }
  assert.throws(() => readModel({ p: [], n: [], c: [] }), /format 2/, 'a format 1 file is refused (the rig is then block-built)');
});

test('a modelled rig keeps the turret, the muzzle and the axles where they were', () => {
  for (const id of ['mule', 'bulldog', 'whippet']) {
    for (const k of Object.keys(MODELS)) delete MODELS[k];
    // where 2.30 had them (the Mule as modelled then, the Bulldog and the Whippet as block-built): the ring, and the muzzle 0.85 above it, at the rig's 1.2 scale
    const bt = new THREE.Vector3(...{ mule: [0, 0.98 + 0.55, -4.8 * 0.3], bulldog: [0, 1.12 + 1.35, -5.4 * 0.36], whippet: [0, 0.98 + 0.42, -4.2 * 0.26] }[id]), bm = bt.clone().add(new THREE.Vector3(0, 0.85, 0)).multiplyScalar(1.2), bw = build(id).model.userData.wheels.map((w) => w.position.clone());
    for (const m of [id, 'turret']) MODELS[m] = readModel(file(m));
    for (const lvl of [0, 5]) {
      const r = build(id, lvl), w = r.model.userData.wheels;
      const lift = (MODELS[id].meta.turret || {}).lift || 0, tp = r.model.userData.turret.position; // (the Whippet carries its turret on a tower: drawn higher and smaller, about the same axis)
      assert.ok(r.muzzle(new THREE.Vector3()).distanceTo(bm) < 1e-6, `${id}: the muzzle moved`); assert.ok(Math.abs(tp.x - bt.x) < 1e-6 && Math.abs(tp.z - bt.z) < 1e-6 && Math.abs(tp.y - bt.y - lift) < 1e-6, `${id}: the turret moved`);
      assert.equal(w.length, 4); w.forEach((q, i) => { assert.ok(Math.abs(q.position.y - bw[i].y) < 1e-6 && Math.abs(q.position.z - bw[i].z) < 1e-6, `${id}: an axle moved`); assert.ok(Math.abs(Math.abs(q.position.x) - MODELS[id].meta.track) < 1e-6 && Math.sign(q.position.x) === Math.sign(bw[i].x), `${id}: a wheel is not on its track`); });
      assert.ok(w.filter((q) => q.userData.side < 0).length === 2 && w.filter((q) => q.userData.front).length === 2, `${id}: one pair of wheels is turned about, one pair steers`);
      assert.ok(count(r) < 42000, `${id} at level ${lvl}: ${count(r)} triangles drawn`);
    }
    // Winch winds more cable on the drum; Plating and Turbo bolt more on (the upgrades still show)
    assert.ok(count(build(id, 5)) > count(build(id, 0)) + 100, `${id}: level 5 draws nothing more than level 0`);
    const r0 = build(id, 0), r5 = build(id, 5), drum = (r) => { const g = r.model.userData.turret.children[2].geometry, n = MODELS.turret.cable_steel.attributes.position.count, p = g.attributes.position, d = MODELS.turret.meta.drum; let m = 0; for (let i = p.count - n; i < p.count; i++) m = Math.max(m, Math.hypot(p.getY(i) - d[1], p.getZ(i) - d[2])); return m; };
    assert.ok(drum(r5) > drum(r0) + 0.05 && drum(r5) <= MODELS.turret.meta.wrapMax + 1e-6, `${id}: the drum holds ${drum(r0).toFixed(3)} at level 0 and ${drum(r5).toFixed(3)} at level 5`);
    // a spin of the wheels rolls both sides the same way
    r0.wheelSpin = 0.5; r0.sync(flat, 0); const top = r0.model.userData.wheels.map((q) => new THREE.Vector3(0, 1, 0).applyQuaternion(q.quaternion).z); assert.ok(top.every((z) => z > 0.4), `${id}: the wheels do not all roll forward (${top.map((z) => z.toFixed(2))})`);
  }
  for (const k of Object.keys(MODELS)) delete MODELS[k];
});

// 2.32: the convoy, modelled. Where you sit on each vehicle and where its weapon leaves from are the game's, not the model's:
// they are what they were. A modelled vehicle is five meshes at most; one whose file is missing is block-built.
import { Convoy } from '../src/convoy.js';
test('the convoy is modelled, and its seats and muzzles are where they were', () => {
  for (const k of Object.keys(MODELS)) delete MODELS[k];
  const meshes = (c) => c.units.map((u) => { let n = 0, t = 0; u.g.traverse((o) => { if (o.isMesh && o.geometry.attributes.color) { n++; t += o.geometry.attributes.position.count / 3; } }); return [n, t]; });
  const world = { heightAt: () => 0, near() {}, launch() {} }, blocks = new Convoy(scene, world, null, null, false), bm = meshes(blocks);
  for (const id of CONVOY) MODELS[id] = readModel(file(id));
  const c = new Convoy(scene, world, null, null, false), mm = meshes(c), seats = { harpoon: [0, 3.5, -1.2], dorothy: [0, 4.4, 1.7], rocket: [0, 4.75, -1.2] };
  assert.deepEqual(c.units.map((u) => u.role), ['harpoon', 'dorothy', 'rocket']);
  c.units.forEach((u, i) => {
    assert.deepEqual(u.eye, seats[u.role], `${u.role}: the seat moved`); u.x = 30; u.z = -12; u.heading = 0.7; const b = blocks.units[i]; b.x = 30; b.z = -12; b.heading = 0.7;
    assert.ok(c.muzzle(u, new THREE.Vector3()).distanceTo(blocks.muzzle(b, new THREE.Vector3())) < 1e-9, `${u.role}: the muzzle moved`);
    assert.ok(mm[i][0] <= 5 && mm[i][1] <= 10000 && mm[i][1] > bm[i][1], `${u.role}: ${mm[i][0]} meshes, ${mm[i][1]} triangles (block-built: ${bm[i][0]} meshes, ${bm[i][1]} triangles)`);
  });
  for (const k of Object.keys(MODELS)) delete MODELS[k];
});

// 2.39: a rig frees what it owns and nothing it shares (tests/playtest/lifecycle.mjs found each fight's truck left on the GPU).
// Owned: every geometry built for it, its glows' sprite materials, its shadow. Shared: the body materials (one set per tier, body
// kind and reflection, kept for the session), the quad every sprite draws with, the glow texture, the model files' geometry.
test('a rig frees what it owns, never what it shares, and can be freed twice', () => {
  for (const m of ['mule', 'turret']) MODELS[m] = readModel(file(m));
  const watch = (o) => { let n = 0; o.addEventListener('dispose', () => n++); return () => n; };
  const glow = new THREE.Texture(), env = new THREE.Texture(), mods = { hull: 1, boost: 1, recharge: 1, glow, ups: { plating: 3, turbo: 3 } };
  const a = new Rig(scene, RIGS[0], env, mods), b = new Rig(scene, RIGS[0], env, mods);
  const meshes = (r) => { const out = []; r.model.traverse((o) => { if (o.isMesh) out.push(o); }); return out; }, sprites = (r) => { const out = []; r.model.traverse((o) => { if (o.isSprite) out.push(o); }); return out; };
  const body = [...new Set(meshes(a).map((o) => o.material))];
  assert.deepEqual(new Set(meshes(b).map((o) => o.material)), new Set(body), 'two Mules share one set of body materials');
  assert.ok(sprites(a).length > 2 && sprites(a).every((s) => !sprites(b).some((t) => t.material === s.material)), 'each rig has its own glows');
  assert.ok(a.shadow.material !== b.shadow.material && a.shadow.geometry !== b.shadow.geometry, 'and its own shadow');
  assert.ok(!meshes(a).some((o) => meshes(b).some((p) => p.geometry === o.geometry)), 'no geometry is shared between two rigs');
  // what must survive: the shared materials, the sprite quad, the textures, the model files' geometry
  const shared = [...body, sprites(a)[0].geometry, glow, env, ...Object.values(MODELS.mule).filter((g) => g.isBufferGeometry), ...Object.values(MODELS.turret).filter((g) => g.isBufferGeometry)].map((o) => [o, watch(o)]);
  const owned = [...new Set(meshes(a).map((o) => o.geometry)), ...sprites(a).map((s) => s.material), a.shadow.geometry, a.shadow.material].map((o) => [o, watch(o)]);
  // the shared materials, as made: a truck's turn of play must not change them (only its own glows and shadow change)
  const props = (m) => JSON.stringify([m.color && m.color.getHex(), m.opacity, m.transparent, m.visible, m.roughness, m.metalness, m.envMap && m.envMap.uuid, m.envMapIntensity, m.vertexColors, m.fog, m.side, m.blending, m.depthWrite]);
  const before = body.map(props), w = { heightAt: () => 0, normalAt: (x, z, o) => o.set(0, 1, 0), surfaceAt: () => 2 };
  a.alert = 1; a.boostT = 1; a.immune = 1; for (let i = 0; i < 90; i++) a.update(1 / 60, { steer: 0.5, throttle: 1 }, w, 0, 0);
  assert.deepEqual(body.map(props), before, 'playing a rig does not change the shared materials');
  a.dispose(); const once = owned.map(([, n]) => n()); a.dispose();
  assert.ok(once.every((n) => n >= 1), `everything the rig owns is freed (${once.filter((n) => !n).length} not)`); // (a wheel's geometry is its four wheels', so freed four times: harmless)
  assert.deepEqual(owned.map(([, n]) => n()), once, 'a second dispose frees nothing more');
  assert.ok(shared.every(([, n]) => n() === 0), `nothing shared is freed (${shared.filter(([, n]) => n() !== 0).length} were)`);
  assert.ok(meshes(b).every((o) => o.material === body.find((m) => m === o.material)) && body.map(props).join() === before.join(), 'the other rig keeps the materials, as they were');
  const c = new Rig(scene, RIGS[0], env, mods); assert.ok(meshes(c).every((o) => body.includes(o.material)), 'a rig built later shares them too');
  const low = new Rig(scene, RIGS[0], env, { ...mods, low: true }); assert.ok(meshes(low).every((o) => !body.includes(o.material)), 'the low tier has its own set');
  for (const k of Object.keys(MODELS)) delete MODELS[k];
});
