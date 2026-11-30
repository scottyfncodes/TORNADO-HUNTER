// Phase 5, step 0 (2.38): the arithmetic behind ?bench's frame pacing and its account of slow frames (src/perf.js), and the
// translucent-layer counts (src/overdraw.js), under Node: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { frameStats, attribute, attributionLine } from '../src/perf.js';
import { layerStats } from '../src/overdraw.js';

test('even frames: percentiles at the frame time, no spread, nothing slow', () => {
  const s = frameStats(Array(120).fill(16.7));
  assert.equal(s.frames, 120); assert.equal(s.p50, 16.7); assert.equal(s.p99, 16.7);
  assert.ok(s.sd < 1e-9 && s.jitter < 1e-9); assert.equal(s.slow, 0); assert.equal(s.dropped, 0); assert.equal(s.worstRun, 0);
});

test('uneven frames are told from slow ones: the same mean, paced differently', () => {
  // one frame in ten at 33.4 ms (a refresh missed), against the same time spread evenly
  const hitchy = Array.from({ length: 100 }, (_, i) => (i % 10 === 9 ? 33.4 : 16.7));
  const even = Array(100).fill(hitchy.reduce((a, b) => a + b) / 100);
  const a = frameStats(hitchy), b = frameStats(even);
  assert.equal(a.slow, 10); assert.equal(a.dropped, 10); assert.equal(a.worstRun, 1); assert.equal(a.p95, 33.4); assert.equal(a.p50, 16.7);
  assert.ok(a.jitter > 3 && a.sd > 4, `jitter ${a.jitter}, sd ${a.sd}`);
  assert.equal(b.slow, 0); assert.ok(b.jitter < 1e-9);
  // three slow frames together are one run of three
  const run = frameStats([16.7, 16.7, 25, 25, 25, 16.7, 25, 16.7, 16.7, 16.7]); assert.equal(run.worstRun, 3); assert.equal(run.slow, 4); assert.equal(run.dropped, 0);
  assert.deepEqual(frameStats([]).frames, 0);
});

test('a slow interval is laid to the work of the frame before it', () => {
  // every tenth frame captures the reflection; the interval after it is slow. A strike lands in the slow frame itself: not to blame
  const frames = Array.from({ length: 200 }, (_, i) => ({ ms: i % 10 === 1 ? 30 : 16.7, cpu: i % 10 === 0 ? 9 : 4, ev: { capture: i % 10 === 0 ? 1 : 0, bolt: i % 20 === 1 ? 1 : 0 } }));
  const a = attribute(frames);
  assert.equal(a.slow, 20); assert.equal(a.events.capture.slow, 20); assert.equal(a.events.capture.all, 20);
  assert.equal(a.events.bolt.slow, 0, 'an event in the slow frame itself, not before it, is not counted against it');
  assert.ok(Math.abs(a.cpuSlow - 9) < 1e-9 && a.cpuAll < 5, 'the work before a slow frame is what is averaged');
  const line = attributionLine(a);
  assert.match(line, /^20 slow frames; cpu 4\.\d ms a frame, 9\.0 before a slow one; before them: capture 20\/20 \(in 10% of frames\)$/);
  assert.equal(attributionLine(attribute([{ ms: 16, cpu: 1, ev: {} }, { ms: 16, cpu: 1, ev: {} }])), '0 slow frames; cpu 1.0 ms a frame, 0.0 before a slow one');
});

test('translucent layers: shaded against seen, coverage, the deepest stacks, and a region of the screen', () => {
  const w = 10, h = 10, buf = new Uint8Array(w * h * 4);
  const set = (x, y, shaded, seen) => { const i = (y * w + x) * 4; buf[i] = shaded; buf[i + 1] = seen; };
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) set(x, y, 3, 2); // a 5x5 corner, three layers shaded, two of them seen
  set(9, 9, 12, 12); // one pixel twelve deep
  const s = layerStats(buf, w, h);
  assert.equal(s.px, 100); assert.ok(Math.abs(s.shaded - (25 * 3 + 12) / 100) < 1e-12); assert.ok(Math.abs(s.seen - (25 * 2 + 12) / 100) < 1e-12);
  assert.equal(s.covered, 0.26); assert.equal(s.max, 12); assert.equal(s.hist[8], 1, 'eight and over share the last bin'); assert.equal(s.hist[2], 25); assert.equal(s.hist[0], 74);
  assert.equal(s.p95, 2, 'the 95th percentile of layers seen');
  const r = layerStats(buf, w, h, [0, 0, 5, 5]); assert.equal(r.px, 25); assert.equal(r.shaded, 3); assert.equal(r.seen, 2); assert.equal(r.covered, 1); assert.equal(r.max, 2);
  const clipped = layerStats(buf, w, h, [-4, -4, 2.5, 2.5]); assert.equal(clipped.px, 9, 'a region is clipped to the screen, its far edge rounded up');
});
