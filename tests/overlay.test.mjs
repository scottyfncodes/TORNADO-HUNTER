// The ?perf readout's arithmetic (src/perf.js), under Node: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { Meter, rows } from '../src/perf.js';

test('a window of frames gives its frame rate, mean and worst frame time, and draws per frame', () => {
  const m = new Meter(0.5); let s = null;
  for (let i = 0; i < 29; i++) assert.equal(m.add(1 / 60, 200, 250000), null, 'nothing until half a second has passed');
  s = m.add(1 / 60, 200, 250000); assert.equal(s, null);
  s = m.add(0.05, 260, 270000); // a hitch closes the window: 30 frames of 1/60 s and one of 50 ms
  assert.ok(s, 'the window closes once half a second has gone by');
  assert.ok(Math.abs(s.fps - 31 / (30 / 60 + 0.05)) < 1e-9 && Math.abs(s.ms - (30 / 60 + 0.05) / 31 * 1000) < 1e-9, `fps ${s.fps}, ms ${s.ms}`);
  assert.ok(Math.abs(s.worst - 50) < 1e-9, 'the worst frame is the hitch');
  assert.ok(Math.abs(s.calls - (30 * 200 + 260) / 31) < 1e-9 && Math.abs(s.tris - (30 * 250000 + 270000) / 31) < 1e-6, 'draws are a mean per frame');
  assert.equal(m.add(1 / 60, 1, 1), null, 'and the next window starts empty');
  assert.ok(m.n === 1 && m.worst === 1 / 60);
});

test('a frame with no interval (the first, or a clock that did not move) is not counted', () => {
  const m = new Meter(0.1); assert.equal(m.add(0, 5, 5), null); assert.equal(m.add(NaN, 5, 5), null); assert.equal(m.n, 0);
});

test('the plate reads as numbers with units, and flags a slow or hitching window', () => {
  const R = rows({ fps: 59.6, ms: 16.78, worst: 21.2, calls: 206.4, tris: 254463 }, { scale: 2, detail: 1, px: 780, floor: 1.5 }, false);
  assert.deepEqual(R.map((r) => r.slice(0, 2)), [['60', 'fps'], ['16.8', 'ms'], ['21', 'ms max'], ['×2.00', 'scale'], ['1.00', 'detail'], ['780', 'px high'], ['206', 'calls'], ['254k', 'tris']]);
  assert.ok(R.every((r) => r[2] === ''), 'a good window is not flagged');
  const slow = rows({ fps: 27, ms: 37, worst: 120, calls: 9, tris: 9000 }, { scale: 0.4, detail: 0.3, px: 156, floor: 0.34 }, true);
  assert.equal(slow[0][2], 'bad'); assert.equal(slow[2][2], 'bad'); assert.equal(slow[3][1], 'scale low'); assert.equal(slow[7][0], '9000');
  assert.equal(slow[3][2], '', 'above its floor, the scale is not flagged'); assert.equal(slow[4][2], 'warn', 'distant detail given up is flagged');
  assert.equal(rows({ fps: 45, ms: 22, worst: 60, calls: 1, tris: 1 }, { scale: 1.2, detail: 1, px: 1, floor: 1.5 }, false)[3][2], 'warn', 'under the clarity floor');
  assert.equal(rows({ fps: 45, ms: 22, worst: 60, calls: 1, tris: 1 }, { scale: 1, detail: 1, px: 1, floor: 0.75 }, false)[0][2], 'warn');
});

test('on a small screen the plate says the same eight numbers under shorter names (2.35)', () => {
  const s = { fps: 59.6, ms: 16.78, worst: 21.2, calls: 206.4, tris: 254463 }, g = { scale: 2, detail: 1, px: 780, floor: 1.5 };
  const wide = rows(s, g, false), small = rows(s, g, false, true);
  assert.deepEqual(small.map((r) => r[1]), ['fps', 'ms', 'max', 'res', 'det', 'px', 'calls', 'tris']);
  assert.deepEqual(small.map((r) => [r[0], r[2]]), wide.map((r) => [r[0], r[2]]), 'the values and flags do not change');
  assert.equal(rows(s, g, true, true)[3][1], 'low', 'the software tier still says so');
});
