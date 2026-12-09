// 2.44: room between buildings. The world's layout, run as the game runs it (the same seed, the scatter file it loads): no two
// buildings stand closer than a truck's width and a margin, so there is no pocket between them a truck can drive into and not
// out of. Until 2.44 there were 44 such pairs: a house overlapping the grain elevator and a second house in one town, a house
// overlapping a main-street shop in the other two, a house 2.3 m from the second town's elevator, and every farm's silos 2.5 m
// apart and 3.4 m from the barn. A driver steering through them for a storm beyond was held in 665 of the approaches tried round
// the world's buildings (tests/collide.test.mjs drives the worst of them); now in none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { World, TOWNS, KIT, ovalArc } from '../src/world.js';

const scatter = JSON.parse(fs.readFileSync(new URL('../assets/models/terrain_scatter.json', import.meta.url)));
const R = { barn: 9, silo: 3.6, house: 6.5, windmill: 1.4, tower: 4.5, elevator: 8, shop: 7.5, church: 6.5 }; // (KIT[].r in src/world.js)
function layout() {
  const w = Object.create(World.prototype); w.env = { low: false }; w.layout(scatter);
  return w.placements.filter((p) => R[p.type]).map((p) => ({ ...p, r: R[p.type] * p.scale }));
}

test('no two buildings stand closer than 4 m, footprint to footprint', () => {
  const B = layout(), close = [];
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], gap = Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r; if (gap < 4) close.push(`${a.type}@${a.x.toFixed(0)},${a.z.toFixed(0)} and ${b.type}@${b.x.toFixed(0)},${b.z.toFixed(0)}: ${gap.toFixed(2)} m`); }
  assert.ok(B.length > 150, `the buildings are there (${B.length})`);
  assert.deepEqual(close, []);
});

test('nothing stands on the grain elevator\'s annex (its model reaches 17 m to one side)', () => {
  const B = layout();
  for (const e of B.filter((b) => b.type === 'elevator')) { const ax = e.x + Math.cos(e.rot) * 10, az = e.z - Math.sin(e.rot) * 10;
    for (const b of B) if (b !== e) assert.ok(Math.hypot(b.x - ax, b.z - az) - 8 - b.r >= 4, `${b.type}@${b.x.toFixed(0)},${b.z.toFixed(0)} on the elevator's annex`); }
});

test('every town keeps its main street, its landmarks and every house it had (the houses that stood too close were moved a few metres, none taken away)', () => {
  const B = layout();
  for (const [id, t] of Object.entries(TOWNS)) {
    const near = B.filter((b) => Math.abs(b.x - t.x) < 260 && Math.abs(b.z - t.z) < 200), n = (type) => near.filter((b) => b.type === type).length;
    assert.ok(n('shop') >= 12 && n('elevator') === 1 && n('church') === 1 && n('tower') === 1, `${t.name}: ${n('shop')} shops, ${n('elevator')} elevator`);
    const out = near.filter((b) => b.type === 'house' && Math.hypot(b.x - t.x, b.z - t.z) > 60).length; assert.equal(out, { pete: 8, agnes: 14, sisters: 12 }[id], `${t.name}: outskirts houses`);
  }
});

// Issue #55: the elevator's collider is an oval over its tower and annex (tests/elevator.test.mjs). The room every building
// keeps is kept to that too, so there is no pocket between it and a house (the oval moved no building: the annex's room was
// already kept for its model)
test('no building stands within 4 m of the grain elevator\'s oval', () => {
  const B = layout(), close = [], E = B.filter((b) => b.type === 'elevator');
  for (const e of E) for (const b of B) if (b !== e) { const [cx, cz, r] = ovalArc(KIT.elevator, e.x, e.z, e.rot, e.scale, b.x, b.z), gap = Math.hypot(b.x - cx, b.z - cz) - r - b.r; if (gap < 4) close.push(`${b.type}@${b.x.toFixed(0)},${b.z.toFixed(0)}: ${gap.toFixed(2)} m`); }
  assert.equal(E.length, 3);
  assert.deepEqual(close, []);
});
