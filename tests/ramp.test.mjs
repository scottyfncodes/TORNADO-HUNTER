// 2.29 ramps: a truck at full speed takes off, whatever the frame rate (node --test tests/)
// Until the fix the lip was checked in a 0.8 m window just past the top of the ramp: at 60 m/s one step is a metre at 60 Hz and
// three at 20 Hz, so a fast truck stepped over the window and never left the ground. The real Rig and the real Chase, on a flat
// stub world, one ramp laid square across the road ahead.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './driving.lib.mjs';
import { Chase } from '../src/chase.js';
import { FEEL } from '../src/config.js';

function jump(hz, speed, throttle = 1) {
  const { r, w } = rig(undefined, 2, speed); w.near = () => {};
  const noop = () => {}, G = { scene: { add: noop, remove: noop }, world: w, fx: { puff: noop, ringAt: noop, shake: noop }, hud: { burst: noop }, audio: { gust: noop }, kickFov: noop };
  const m = { G, rig: r, view: 'drive', home: null, stats: {}, storm: { x: 1e5, z: 1e5 }, earn: noop, call: noop };
  const c = new Chase(m); assert.ok(c.place(0, 40, 0), 'the ramp was laid');
  const dt = 1 / hz; let air = 0, t = 0;
  while (t < 3) { r.update(dt, { steer: 0, throttle }, w, 0, 0); c.ramp(dt); air = Math.max(air, r.air); t += dt; }
  c.dispose(); return { air, jumps: m.stats.jumps || 0 };
}

for (const hz of [60, 30, 20]) for (const speed of [25, 45, 62]) {
  test(`a ramp at ${speed} m/s launches the truck at ${hz} Hz`, () => {
    const J = jump(hz, speed);
    assert.equal(J.jumps, 1, `took off ${J.jumps} times`);
    assert.ok(J.air > FEEL.airBurst, `only ${J.air.toFixed(2)} s in the air (AIRTIME! needs ${FEEL.airBurst})`);
  });
}
test('too slow to launch: coasting onto it, it rolls over the top', () => { const J = jump(60, FEEL.rampMinSpeed - 6, 0); assert.equal(J.jumps, 0); });
