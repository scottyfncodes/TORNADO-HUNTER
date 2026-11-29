// The quality governor (src/governor.js), under Node: node --test tests/
// What it gives up first is distant detail; resolution only after, and below the clarity floor only to keep 33 fps; it gives
// back clarity first; and on a 60 Hz screen, where it can never see a fast frame, it probes for room and backs off if wrong.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GOV, governed, step, clarityFloor } from '../src/governor.js';

const phone = () => governed({ scale: 2, min: 0.45, max: 2, detail: 1, low: false }); // a phone with a 2x (or 3x) screen
const run = (q, ms, n) => { const out = []; for (let i = 0; i < n; i++) out.push(step(q, ms)); return out; };

test('the clarity floor is three quarters of the top scale, never under the minimum; the software tier has none', () => {
  assert.equal(clarityFloor(phone()), 1.5);
  assert.equal(clarityFloor(governed({ scale: 1, min: 0.45, max: 1, detail: 1 })), 0.75);
  assert.equal(clarityFloor(governed({ scale: 0.5, min: 0.5, max: 0.5, detail: 1 })), 0.5, 'held fixed (as the tests hold it), the floor is that scale');
  assert.equal(clarityFloor(governed({ scale: 0.4, min: 0.34, max: 0.6, detail: 0.3, low: true })), 0.34);
});

test('a slow device gives up distant detail before any resolution', () => {
  const q = phone(), changes = run(q, 30, 3); // 1, 0.65, 0.3: two steps of detail, then resolution
  assert.deepEqual(changes, ['detail', 'detail', 'scale'], `${changes}`);
  assert.ok(Math.abs(q.detail - GOV.detailMin) < 1e-9); assert.ok(q.scale < 2 && q.scale >= clarityFloor(q));
});

test('resolution stops at the clarity floor unless the device cannot hold 33 fps', () => {
  const q = phone(); run(q, 28, 40);
  assert.ok(Math.abs(q.scale - 1.5) < 1e-9, `at 28 ms it settles on the floor (${q.scale})`);
  run(q, 36, 40); assert.ok(Math.abs(q.scale - q.min) < 1e-9, `at 36 ms, the last resort goes below it to the minimum (${q.scale})`);
});

test('with headroom it gives back clarity first, then distant detail', () => {
  const q = phone(); run(q, 36, 40); assert.ok(q.scale <= 0.46 && q.detail <= 0.31);
  const seen = []; for (let i = 0; i < 200 && (q.scale < 2 || q.detail < 1); i++) { const c = step(q, 8); if (c) seen.push([c, +q.scale.toFixed(2), +q.detail.toFixed(2)]); }
  assert.ok(q.scale === 2 && q.detail === 1, 'all the way back');
  const firstDetail = seen.findIndex(([c]) => c === 'detail'); assert.ok(firstDetail > 0 && seen.slice(0, firstDetail).every(([c]) => c === 'scale') && seen[firstDetail][1] === 2, `resolution came back to the top before any detail (${JSON.stringify(seen)})`);
});

test('a 60 Hz screen (16.7 ms frames, never faster) gets room back by probing, and backs off when a probe fails', () => {
  const q = phone(); q.scale = 1.5; q.detail = 0.3;
  const c = run(q, 16.7, GOV.probeAfter); assert.equal(c.filter(Boolean).length, 1, 'one probe after a run of steady windows'); assert.ok(q.scale > 1.5 && q.probe);
  run(q, 16.7, GOV.probeWatch); assert.equal(q.probe, null, 'it held: kept');
  const s = q.scale; run(q, 16.7, GOV.probeAfter - 1); step(q, 16.7); assert.ok(q.scale > s && q.probe, 'the next probe');
  const before = q.probe.undo.scale; assert.equal(step(q, 26), 'scale'); assert.ok(Math.abs(q.scale - before) < 1e-9, 'a slow window takes the probe back');
  assert.equal(q.probeWait, GOV.probeAfter * 2, 'and the next probe waits twice as long');
  const t = q.scale; run(q, 16.7, GOV.probeAfter * 2 - 1); assert.equal(q.scale, t); step(q, 16.7); assert.ok(q.scale > t);
});

test('it holds still between 17.5 and 24 ms, when held, and when the scale is pinned', () => {
  const q = phone(); q.scale = 1.6; assert.deepEqual(run(q, 20, 30).filter(Boolean), [], 'a steady 50 fps is left alone');
  const h = phone(); h.hold = true; assert.deepEqual(run(h, 60, 20).filter(Boolean), []); assert.ok(h.scale === 2 && h.detail === 1);
  const p = governed({ scale: 0.5, min: 0.5, max: 0.5, detail: 1 }); run(p, 60, 30); assert.equal(p.scale, 0.5, 'a pinned scale never moves (distant detail still can)');
});
