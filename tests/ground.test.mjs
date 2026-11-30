// The ground's close detail (src/ground.js), under Node: node --test tests/
// Four patterns that tile without a seam, average to "no change" (so the ground far off, where they are mipmapped flat, keeps
// its colour), come out the same every time, and the table of what each crop stands on adds up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { detailPattern, detailPatterns, detailAtlas, CROP_GROUND } from '../src/ground.js';

const SIZE = 128, P = detailPatterns(SIZE);
const step = (f, a, b) => Math.abs(f[a] - f[b]);

test('each pattern averages 0.5 and has texture in it', () => {
  for (const f of P) {
    let m = 0, v = 0; for (const x of f) m += x; m /= f.length; for (const x of f) v += (x - m) ** 2; v = Math.sqrt(v / f.length);
    assert.ok(Math.abs(m - 0.5) < 0.01, `mean ${m}`); assert.ok(v > 0.12 && v < 0.26, `spread ${v}`);
  }
});

test('each pattern tiles: the step across its wrapping edges is no bigger than the steps inside it', () => {
  for (const [k, f] of P.entries()) {
    let edge = 0, inside = 0;
    for (let i = 0; i < SIZE; i++) {
      edge += step(f, i * SIZE + SIZE - 1, i * SIZE) + step(f, (SIZE - 1) * SIZE + i, i); // right edge to left, bottom to top
      inside += step(f, i * SIZE + SIZE / 2 - 1, i * SIZE + SIZE / 2) + step(f, (SIZE / 2 - 1) * SIZE + i, (SIZE / 2) * SIZE + i);
    }
    assert.ok(edge < inside * 1.35, `pattern ${k}: seam ${edge.toFixed(1)} against ${inside.toFixed(1)} across the middle`);
  }
});

test('the patterns come out the same every time, and differ from one another', () => {
  const again = detailPattern(2, SIZE); assert.deepEqual(Array.from(again.slice(0, 500)), Array.from(P[2].slice(0, 500)));
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { let d = 0; for (let i = 0; i < 2000; i++) d += Math.abs(P[a][i] - P[b][i]); assert.ok(d > 100, `${a} and ${b} differ`); }
  const atlas = detailAtlas(SIZE); assert.equal(atlas.length, SIZE * SIZE * 4); assert.equal(atlas[4 * 7 + 3], Math.round(P[3][7] * 255));
});

test('every crop stands on a whole ground (its four shares add to 1); only the ploughed field is bare', () => {
  assert.equal(CROP_GROUND.length, 10, 'one for each field crop in src/world.js');
  for (const [w, h] of CROP_GROUND) { assert.equal(w.length, 4); assert.ok(Math.abs(w.reduce((a, b) => a + b, 0) - 1) < 1e-9); assert.ok(h >= 0 && h <= 1.27, 'a height the crop map can hold (200 a metre in a byte)'); }
  assert.deepEqual(CROP_GROUND.filter(([, h]) => h === 0).map(([w]) => w), [[0, 0, 1, 0]]);
});
