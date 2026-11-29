// The truck you see points where the truck goes (node --test tests/)
// 2.29 shipped with the heading dropped from the model's rotation (a comment swallowed the statement that applied it): the physics
// turned, the drawn truck kept facing one way and slid sideways, so steering looked dead. The real Rig on a flat stub world.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { rig } from './driving.lib.mjs';

const yaw = (m) => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(m.quaternion); return Math.atan2(f.x, f.z); };
for (const h of [0, 0.8, -1.4, 2.6]) {
  test(`the model faces the heading (${h} rad), on the ground and in the air`, () => {
    const { r, w } = rig(); r.heading = h; r.sync(w, 0);
    assert.ok(Math.abs(Math.atan2(Math.sin(yaw(r.model) - h), Math.cos(yaw(r.model) - h))) < 0.01, `faces ${yaw(r.model).toFixed(3)} for heading ${h}`);
    r.air = 0.3; r.jump = true; r.pitchX = 0.2; r.sync(w, 0);
    assert.ok(Math.abs(Math.atan2(Math.sin(yaw(r.model) - h), Math.cos(yaw(r.model) - h))) < 0.01, 'and in the air off a ramp');
  });
}
test('steering turns the drawn truck', () => {
  const { r, w } = rig(); const y0 = yaw(r.model); for (let i = 0; i < 60; i++) r.update(1 / 60, { steer: 1, throttle: 1 }, w, 0, 0);
  assert.ok(Math.abs(yaw(r.model) - y0) > 0.3, `the model turned ${(yaw(r.model) - y0).toFixed(2)} rad in a second of full lock`);
});
