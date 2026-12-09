// 2.45: the frame's clock (src/clock.js). In play it is the real clock, exactly as it was; under G.fast (tests) it is fixed, so a
// seeded fight plays the same on any machine (tests/repeat.mjs plays it in two browsers). node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeClock, tickClock, FIXED_STEP } from '../src/clock.js';

// what main.js did until 2.45, for comparison: the step since the last frame, at most 0.1 s, and the input clock the real time
const before = (s, now) => { const raw = Math.min(0.1, (now - s.last) / 1000); s.last = now; return { raw, inT: now / 1000 }; };

test('in play the clock is the real one, frame for frame what it was before 2.45', () => {
  const frames = [16.7, 33.1, 52, 68.9, 300, 316.2, 2000, 2016.6]; // uneven frames, a hitch and a long stall
  for (const mission of [null, {}]) for (const fast of [0, undefined, false]) {
    const c = makeClock(0), s = { last: 0 };
    for (const now of frames) {
      const a = tickClock(c, now, fast, mission), b = before(s, now);
      assert.equal(a.raw, b.raw); assert.equal(a.inT, b.inT); assert.equal(a.fixed, false); assert.equal(a.restart, false);
    }
  }
});

test('on the title, G.fast changes nothing: the fixed clock needs a fight', () => {
  const c = makeClock(0), a = tickClock(c, 40, 4, null);
  assert.equal(a.fixed, false); assert.equal(a.raw, 0.04);
});

test('under G.fast with a fight on, every frame is the same fixed step, however long it really took', () => {
  const c = makeClock(0), m = {};
  for (const now of [5, 50, 51, 900, 4000]) { const a = tickClock(c, now, 4, m); assert.equal(a.fixed, true); assert.equal(a.raw, FIXED_STEP); }
});

test('a new fight under G.fast restarts its clock once, and only once', () => {
  const c = makeClock(0), m1 = {}, m2 = {};
  assert.equal(tickClock(c, 10, 4, m1).restart, true);
  assert.equal(tickClock(c, 20, 4, m1).restart, false);
  assert.equal(tickClock(c, 30, 4, m2).restart, true);
  assert.equal(tickClock(c, 40, 4, m2).restart, false);
  assert.equal(tickClock(c, 50, 0, m2).restart, false); // G.fast off
  assert.equal(tickClock(c, 60, 4, m2).restart, false); // back on, the same fight: no restart
});

test('the input clock counts fixed steps under G.fast and never runs backwards when the fixed clock starts or stops', () => {
  const c = makeClock(0), m = {};
  let t = tickClock(c, 12000, 0, m).inT; assert.equal(t, 12); // in play: the real time
  for (let i = 0; i < 60; i++) { const n = tickClock(c, 12000 + i * 3, 4, m).inT; assert.ok(Math.abs(n - t - FIXED_STEP) < 1e-9); t = n; } // 60 steps, a second, in 0.18 s of real time
  const back = tickClock(c, 12200, 0, m).inT; assert.ok(back >= t); // the real clock (12.2 s) is behind the fixed one (13 s): it waits
  assert.equal(tickClock(c, 14000, 0, m).inT, 14); // and once the real time passes it, it is the real time again
});
