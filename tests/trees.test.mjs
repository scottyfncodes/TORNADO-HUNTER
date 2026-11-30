// The trees (src/trees.js), under Node: node --test tests/
// Each kind in three levels of detail within its triangle budget, the size of the tree it replaced (the collision radius and
// the scatter's spacing were set for that), sound geometry, and the one rule the shader leans on: a leaf's colour is green
// over red and bark's is not, because src/world.js reshapes and tints only the leaves, telling them apart by colour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TREES } from '../src/trees.js';

const TRIS = { oak: [400, 90, 30], pine: [260, 90, 24], bush: [130, 45, 24] };   // near, middle, far: at most
const SIZE = { oak: [6.2, 7.6, 7.2], pine: [6.6, 7.6, 4.6], bush: [1.2, 1.8, 3.2] }; // height from .. to, width at most (m)
const geo = (k, l) => { const g = TREES[k][l](); g.computeBoundingBox(); return g; };

test('every tree, at every distance, keeps to its triangle budget, and each level is lighter than the one before', () => {
  for (const [k, lim] of Object.entries(TRIS)) {
    const n = ['hero', 'mid', 'far'].map((l) => geo(k, l).attributes.position.count / 3);
    n.forEach((v, i) => assert.ok(v <= lim[i], `${k} level ${i}: ${v} triangles (${lim[i]} at most)`));
    assert.ok(n[0] > n[1] && n[1] > n[2], `${k}: ${n.join(' > ')}`);
  }
});

test('each is the size of the tree it replaced, at every level (the radius, the spacing and the gunner\'s sightlines stay true)', () => {
  for (const [k, [lo, hi, w]] of Object.entries(SIZE)) for (const l of ['hero', 'mid', 'far']) {
    const b = geo(k, l).boundingBox, h = b.max.y, wide = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
    assert.ok(h >= lo && h <= hi, `${k} ${l}: ${h.toFixed(2)} m tall`); assert.ok(wide <= w, `${k} ${l}: ${wide.toFixed(2)} m across`);
    assert.ok(b.min.y > -0.5 && b.min.y < 0.6, `${k} ${l}: stands on the ground (${b.min.y.toFixed(2)})`);
  }
});

test('sound geometry: whole triangles, finite numbers, unit normals, colours in range', () => {
  for (const k of Object.keys(TREES)) for (const l of ['hero', 'mid', 'far']) {
    const g = geo(k, l), p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    assert.equal(p.count % 3, 0); assert.equal(n.count, p.count); assert.equal(c.count, p.count);
    for (let i = 0; i < p.count; i++) {
      assert.ok([p.getX(i), p.getY(i), p.getZ(i)].every(Number.isFinite), `${k} ${l}: a vertex is not a number`);
      assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 1e-3, `${k} ${l}: normal ${i} is not a unit`);
      for (const v of [c.getX(i), c.getY(i), c.getZ(i)]) assert.ok(v >= 0 && v <= 1, `${k} ${l}: colour out of range`);
    }
  }
});

test('leaf and bark can be told apart by colour (src/world.js reshapes only the leaves): none sits on the line between', () => {
  for (const k of Object.keys(TREES)) for (const l of ['hero', 'mid', 'far']) {
    const c = geo(k, l).attributes.color; let leaf = 0, bark = 0;
    for (let i = 0; i < c.count; i++) { const d = c.getY(i) - c.getX(i); assert.ok(Math.abs(d) > 0.003, `${k} ${l}: vertex ${i} is neither (${d.toFixed(4)})`); if (d > 0) leaf++; else bark++; } // (the shader's test is the sign)
    assert.ok(leaf > bark, `${k} ${l}: mostly leaves`); if (k !== 'bush' && l !== 'far') assert.ok(bark > 0, `${k} ${l}: has a trunk`);
  }
});
