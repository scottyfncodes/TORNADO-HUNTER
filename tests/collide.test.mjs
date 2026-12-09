// 2.44: driving into something solid (a barn, the church) slides you round it the way your nose points. Until 2.44 a truck
// pressed into a building head-on stood there: the wall took its speed every frame and the wheel turns too slowly at a crawl to
// steer off it (a scripted driver stood against a barn for 70 s while the storm it was chasing got all its wind back).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/world.js';
import { rig } from './driving.lib.mjs';

const DT = 1 / 60;
// one barn, a circle of radius 8 at (0, 25): the collision is World.collideRig on a stub world holding only it
function drive(heading, secs, steer = 0) {
  const { r, w } = rig(undefined, 2, 12); r.heading = heading; r.vx = Math.sin(heading) * 12; r.vz = Math.cos(heading) * 12;
  const barn = { x: 0, z: 25, r: 8, state: 0, type: 'barn', kit: {} };
  const stub = { near: (x, z, rad, f) => f(barn), launch() {} };
  let minSpeed = 99, stoodFor = 0;
  for (let t = 0; t < secs; t += DT) {
    r.update(DT, { steer, throttle: 1 }, w, 0, 0); World.prototype.collideRig.call(stub, r);
    const sp = Math.hypot(r.vx, r.vz); minSpeed = Math.min(minSpeed, sp); stoodFor = sp < 3 ? stoodFor + DT : 0;
    assert.ok(Math.hypot(r.x - barn.x, r.z - barn.z) >= barn.r + 1.5 - 1e-6, 'never inside the barn');
  }
  return { r, minSpeed, stoodFor };
}

test('head-on into a barn, wheel straight, throttle down: it slides round and carries on', () => {
  const { r, stoodFor } = drive(0, 8);
  assert.ok(r.z > 40, `got past the barn (z ${r.z.toFixed(1)})`);
  assert.ok(stoodFor < 1, `never stands against it (${stoodFor.toFixed(2)} s at a crawl at the end)`);
});

test('a glancing hit slides off on the side the nose points', () => {
  const left = drive(-0.2, 4).r, right = drive(0.2, 4).r;
  assert.ok(left.x < -4 && right.x > 4, `left ${left.x.toFixed(1)}, right ${right.x.toFixed(1)}`);
});

// 2.44: the three buildings by the grain elevator in one town (where they stand in the world, read from it): a driver steering
// past them for the storm beyond, who backs out with the wheel the other way when it is held (as tests/fullfight.mjs does).
// With the barn slide applied to each building in turn, the slide off one pushed the truck into the next every frame: it read
// 9 m/s and went nowhere, and backing out for a second did not free it (40 s here; two minutes in a scripted fight). Every
// building it touches is now settled together, and wedged against two it gets one response for both
const town = [{ type: 'house', x: -358.62, z: -302.08, r: 6.5 }, { type: 'house', x: -345.1, z: -299.47, r: 6.5 }, { type: 'elevator', x: -348, z: -312, r: 8 }].map((b) => ({ ...b, state: 0, kit: {} }));
function cluster(startX, startZ, axesOf, secs = 20) {
  const { r, w } = rig(undefined, 2, 53), h = Math.atan2(-357 - startX, -310 - startZ); r.x = startX; r.z = startZ; r.heading = h; r.vx = Math.sin(h) * 53; r.vz = Math.cos(h) * 53;
  const stub = { near: (x, z, rad, f) => town.forEach(f), launch() {} }; let first = null, clear = null, jump = 0;
  for (let i = 0; i < secs * 60; i++) {
    const t = i / 60; r.update(DT, axesOf(r, t, first), w, 0, 0); const ax = r.x, az = r.z; World.prototype.collideRig.call(stub, r);
    const c = Math.hypot(r.x - ax, r.z - az); jump = Math.max(jump, c); if (c > 1e-6 && first === null) first = t;
    for (const b of town) assert.ok(Math.hypot(r.x - b.x, r.z - b.z) >= b.r + 1.45, `never inside the ${b.type}`);
    if (first !== null && clear === null && t > first + 0.5 && town.every((b) => Math.hypot(r.x - b.x, r.z - b.z) > b.r + 4.5)) clear = t - first;
  }
  return { first, clear, jump };
}
const chaser = () => { let pinT = 0, backT = 0; return (r) => {
  const dx = -300 - r.x, dz = -300 - r.z, l = Math.hypot(dx, dz), hx = Math.sin(r.heading), hz = Math.cos(r.heading), steer = Math.max(-1, Math.min(1, (hx * dz / l - hz * dx / l) * 3));
  if (backT > 0) { backT -= DT; return { steer: -Math.sign(steer || 1), throttle: -1 }; }
  pinT = Math.abs(r.speed) < 3 && Math.hypot(r.vx, r.vz) < 12 ? pinT + DT : 0; if (pinT > 1.2) { pinT = 0; backT = 1.1; } return { steer, throttle: 1 };
}; };

test('steering past the houses by the grain elevator, a driver who backs out when held gets clear', () => {
  for (const [x, z] of [[-420, -312], [-420, -318], [-420, -305]]) {
    const { first, clear, jump } = cluster(x, z, chaser());
    assert.ok(first !== null, 'it reaches them'); assert.ok(clear !== null && clear < 8, `from ${x},${z}: clear of them ${clear === null ? 'never' : clear.toFixed(1) + ' s'} after it hit them`);
    assert.ok(jump < 1.5, `put out of them, not moved: ${jump.toFixed(2)} m in one frame at most`);
  }
});

test('held against them, straight reverse backs it out', () => {
  let held = 0, rev = false;
  const { clear, jump } = cluster(-420, -312, (r) => {
    if (!rev) { held = Math.abs(r.speed) < 3 && Math.hypot(r.vx, r.vz) < 12 ? held + DT : 0; rev = held > 1.2; }
    if (rev) return { steer: 0, throttle: -1 };
    const dx = -300 - r.x, dz = -300 - r.z, l = Math.hypot(dx, dz), hx = Math.sin(r.heading), hz = Math.cos(r.heading);
    return { steer: Math.max(-1, Math.min(1, (hx * dz / l - hz * dx / l) * 3)), throttle: 1 };
  });
  assert.ok(rev, 'it was held against them'); assert.ok(clear !== null && clear < 8, `clear ${clear === null ? 'never' : clear.toFixed(1) + ' s'} after it hit them`); assert.ok(jump < 1.5, `${jump.toFixed(2)} m in one frame`);
});
