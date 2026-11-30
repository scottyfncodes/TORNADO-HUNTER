// The windbreaks (src/windbreaks.js, placed by src/world.js), under Node: node --test tests/
// Where they stand (north and west of the farms, clear of the roads, the buildings and everything else), that every lane is a
// lane (16 m clear between the trees' collision circles), that the rest of the world is the world it was, that the bench's farm
// scene drives past clear, and that beltDetour sends a driver to an opening and nowhere else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BELT, planBelts, beltDetour } from '../src/windbreaks.js';
import { WORLD } from '../src/config.js';

globalThis.document = globalThis.document || { createElement: () => ({ getContext: () => null }) };
const { World } = await import('../src/world.js');
const scatter = JSON.parse(fs.readFileSync(new URL('../assets/models/terrain_scatter.json', import.meta.url)));
const make = () => { const w = new World({ add() {} }, { low: false, uniforms: {} }); w.layout(scatter); return w; };
const W = make(), P = W.placements, belt = P.filter((p) => p.belt !== undefined), rest = P.filter((p) => p.belt === undefined);
const gd = (v) => { const m = (((v - WORLD.roadOffset) % WORLD.roadSpacing) + WORLD.roadSpacing) % WORLD.roadSpacing; return Math.min(m, WORLD.roadSpacing - m); };
const R = { oak: 1.0, pine: 0.8 }, SOLID = new Set(['barn', 'silo', 'house', 'windmill', 'tower', 'elevator', 'shop', 'church', 'pole']);

test('north is -z and west is -x, and every farm with room has its windbreak to the north and west of it', () => {
  assert.deepEqual(WORLD.north, { x: 0, z: -1 });
  assert.ok(W.belts.length >= 14, `${W.belts.length} belts for ${W.farms.length} farms`);
  for (const b of W.belts) { const f = W.farms[b.farm]; for (const cp of b.comps) for (const t of cp.trees) assert.ok(t.z < f.z - BELT.inner + 4 || t.x < f.x - BELT.inner + 4, `a tree of farm ${b.farm}'s belt stands south-east of the farm`); }
  assert.ok(belt.length > 700 && belt.length < 1100, `${belt.length} belt trees`);
  assert.deepEqual(new Set(belt.map((t) => t.type)), new Set(['oak', 'pine']), 'cedars and the deciduous row, nothing new');
});

test('no belt tree within 24 m of a road (28 of the highway), near a town, or on anything solid; nothing else stands in a belt', () => {
  for (const t of belt) { assert.ok(gd(t.x) >= BELT.road && gd(t.z) >= BELT.road, `a belt tree ${gd(t.x).toFixed(1)}/${gd(t.z).toFixed(1)} m from a road`); }
  const solids = rest.filter((p) => SOLID.has(p.type));
  for (const t of belt) for (const s of solids) assert.ok(Math.hypot(s.x - t.x, s.z - t.z) > 9, `a belt tree on a ${s.type}`);
  for (const t of belt) for (const p of rest) if (!SOLID.has(p.type)) assert.ok(Math.hypot(p.x - t.x, p.z - t.z) > 2.5, `a ${p.type} inside a windbreak`);
});

test('every lane is a lane: at least 16 m clear between the collision circles of the trees either side', () => {
  let lanes = 0;
  for (const b of W.belts) b.comps.forEach((cp, i) => {
    const nb = b.comps[i + 1]; if (!nb) return; lanes++;
    for (const a of cp.trees) for (const c of nb.trees) { const gap = Math.hypot(a.x - c.x, a.z - c.z) - R[a.type] * a.scale - R[c.type] * c.scale; if (Math.abs(a.s - c.s) > 30) continue; assert.ok(gap >= BELT.lane - 0.01, `farm ${b.farm}: a lane ${gap.toFixed(1)} m wide`); }
  });
  assert.ok(lanes >= W.belts.length, `${lanes} openings`);
});

test('the rest of the world is as it was (2.36): the same layout every time, and the belts only took away what stood in them', () => {
  const again = make(); assert.equal(again.placements.length, P.length);
  for (let i = 0; i < P.length; i += 37) { const a = P[i], b = again.placements[i]; assert.ok(a.type === b.type && a.x === b.x && a.z === b.z, 'the same world twice'); }
  const bare = new World({ add() {} }, { low: false, uniforms: {} }); bare.plantBelts = () => {}; bare.layout(scatter); // the world with no windbreaks: 2.36's
  const now = new Set(rest.map((p) => `${p.type}|${p.x}|${p.z}`)), gone = bare.placements.filter((p) => !now.has(`${p.type}|${p.x}|${p.z}`));
  assert.equal(bare.placements.length - gone.length, rest.length, 'nothing besides the belts was added or moved');
  for (const p of gone) assert.ok(!SOLID.has(p.type) && belt.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 6), `a ${p.type} went that no belt tree stood on`);
  assert.ok(gone.length < 80, `${gone.length} things moved off for the belts`);
});

test("the bench's farm scene starts on the gate side and drives east past the farm without a tree or a building in its way", () => {
  const f = W.farms[3], fz = W.nearestRoadLine(f.z), side = f.z > fz ? 1 : -1, x0 = f.x - 110, z0 = fz + side * 22;
  for (const p of P) { if (!(SOLID.has(p.type) || p.type === 'oak' || p.type === 'pine')) continue; if (p.x > x0 - 5 && p.x < x0 + 320 && Math.abs(p.z - z0) < 5) assert.fail(`a ${p.type} on the bench's way at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`); }
  assert.ok(W.belts.some((b) => b.farm === 3), 'and farm 3 has its windbreak to look at');
});

// a belt on its own: one straight run either side of a lane, along x at z = 0, from x = 0 to 100, the lane at 50
const rng = (() => { let s = 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const one = planBelts([{ x: 50 + 53 - BELT.armEast, z: 53 }], { north: { x: 0, z: -1 }, rng, gridDist: () => 999, hwDist: () => 999, nearTown: () => false, inWorld: () => true, solids: [] });

test('beltDetour: across a belt, to an opening; along it or clear of it, nothing; it holds its choice; a torn run is no wall', () => {
  const b = one.belts[0]; assert.ok(b.comps.length >= 2, 'a lane splits the north arm');
  const run = b.comps.find((c) => c.segs.some((s) => Math.abs(s[1]) < 1 && Math.abs(s[3]) < 1)); // a run of the north arm (z = 0)
  const mid = run.trees.reduce((a, t) => a + t.x, 0) / run.trees.length;
  const wp = beltDetour(one.belts, mid, 30, mid, -30); assert.ok(wp, 'straight across a run: told to go round'); assert.ok(run.ends.includes(wp));
  assert.equal(beltDetour(one.belts, mid, 30, mid + 40, 25), null, 'alongside it: nothing in the way');
  assert.equal(beltDetour(one.belts, mid, 30, mid, 12), null, 'short of it: nothing in the way');
  const other = run.ends.find((e) => e !== wp); assert.equal(beltDetour(one.belts, mid, 30, mid, -30, () => true, other), other, 'it keeps the opening it chose');
  assert.equal(beltDetour(one.belts, mid, 30, mid, -30, (c) => c !== run), null, 'a run torn away is not in the way');
  const lane = run.ends.find((e) => e.lane); assert.ok(lane, 'one way round is the lane');
  assert.equal(beltDetour(one.belts, lane.x, 30, lane.x, -30), null, 'straight through the lane: nothing in the way');
});
