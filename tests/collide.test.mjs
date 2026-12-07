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

// 2.44: two buildings closer than a truck is wide (a house beside the grain elevator, as one town has them) make a pocket. Until
// 2.44 each pushed the truck out into the other every frame: it read 9 m/s on the speedometer and did not move, forward or in
// reverse, for two minutes in a scripted fight. Driven into the pocket it is put out of it, and the throttle carries it on
function notch(axes, secs) {
  const { r, w } = rig(undefined, 2, 12); r.heading = 0; r.vx = 0; r.vz = 12;
  const house = { x: -8, z: 25, r: 6.5, state: 0, type: 'house', kit: {} }, elevator = { x: 8.5, z: 25, r: 8, state: 0, type: 'elevator', kit: {} };
  const stub = { near: (x, z, rad, f) => { f(house); f(elevator); }, launch() {} };
  let parked = 0, worst = 0, px = r.x, pz = r.z, win = 0;
  for (let t = 0; t < secs; t += DT) {
    r.update(DT, typeof axes === 'function' ? axes(t) : axes, w, 0, 0); World.prototype.collideRig.call(stub, r);
    for (const b of [house, elevator]) assert.ok(Math.hypot(r.x - b.x, r.z - b.z) >= b.r + 1.5 - 0.05, `never inside the ${b.type}`);
    if ((win += DT) >= 1) { const moved = Math.hypot(r.x - px, r.z - pz); parked = moved < 2 ? parked + win : 0; worst = Math.max(worst, parked); px = r.x; pz = r.z; win = 0; }
  }
  return { r, worst };
}

test('driven into a pocket between two buildings, it is put out of it and carries on', () => {
  const { worst } = notch({ steer: 0, throttle: 1 }, 10);
  assert.ok(worst < 2, `parked in the pocket for ${worst.toFixed(1)} s`);
});

