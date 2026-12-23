// 2.47, the light: node --test tests/
// From 2.26 to 2.46 two lines of Sky.update sat behind an inline comment: the gold light under the shelf never came on, and the
// rain's box stayed at the middle of the map. Both are quiet failures (nothing throws, no other test looks), so they are held here,
// with the two rules that keep the sun's shadows inside the frame's budget.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';

const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { Sky, SHADOW_REACH } = await import('../src/sky.js'), { World } = await import('../src/world.js'), { shadowed } = await import('../src/rig.js');

function sky() {
  const camera = new THREE.PerspectiveCamera(), s = new Sky(new THREE.Scene(), camera, false);
  // what load() builds from its pictures, as far as update() touches it
  s.clearHorizon = new THREE.Color('#9fb0b0'); s.clearAmbient = new THREE.Color('#9fb0b0');
  const mesh = (...u) => ({ visible: true, position: new THREE.Vector3(), scale: new THREE.Vector3(), material: { uniforms: Object.fromEntries(u) } });
  s.wall = mesh(['uSpin', { value: 0 }], ['uAlpha', { value: 0 }]);
  s.rain = mesh(['uAmount', { value: 0 }], ['uCam', { value: new THREE.Vector3() }], ['uWind', { value: new THREE.Vector3() }], ['uStreak', { value: new THREE.Vector3() }]);
  return { s, camera };
}
const storm = (id) => ({ def: { id }, visible: true, alive: true, fade: 1, x: 300, z: 0, groundY: 0, height: 200, shadowR: 40, wallR: 200, spin: 1, topOffset: { x: 0, z: 0 } });

test('under a storm the gold light comes on, and the rain falls where the camera is', () => {
  const { s, camera } = sky(); camera.position.set(-640, 12, 410);
  for (let i = 0; i < 600; i++) s.update(1 / 60, i / 60, 1, storm('pete'), 0.5, null);
  assert.ok(s.uniforms.uGoldK.value > 0.9, `gold light at ${s.uniforms.uGoldK.value}`);
  assert.deepEqual(s.rain.material.uniforms.uCam.value.toArray(), [-640, 12, 410]);
});
test('each storm brings its own light, and the night storm no gold', () => {
  const { s } = sky(), look = (id, night) => { s.nightTarget = night; for (let i = 0; i < 900; i++) s.update(1 / 60, i / 60, 1, storm(id), 0.5, null); return [s.uniforms.uGoldHaze.value.getHex(), s.uniforms.uGoldK.value]; };
  const seen = [look('pete', 0), look('agnes', 0), look('sisters', 0), look('midnight', 1)];
  assert.equal(new Set(seen.map((v) => v[0])).size, 4); assert.ok(seen[2][1] > 0.9 && seen[3][1] < 0.1, `gold ${seen.map((v) => v[1].toFixed(2))}`);
});
test('a device that has given up its distant detail gives up the shadows too, and gets them back', () => {
  const { s } = sky(), r = { shadowMap: { needsUpdate: false } }; s.sun.shadow.map = { texture: null }; const run = (d) => { for (let i = 0; i < 40; i++) s.drawShadows(r, d); };
  run(1); assert.ok(r.shadowMap.needsUpdate && s.uniforms.uShK.value > 0.8); run(0.3); assert.ok(!r.shadowMap.needsUpdate && s.uniforms.uShK.value === 0); run(1); assert.ok(s.uniforms.uShK.value > 0.8);
});
test('only the chunks with something near the truck are drawn into the shadow map', () => {
  const w = Object.create(World.prototype), near = { mesh: {}, spots: [{ x: 900, z: 900 }, { x: 40, z: -30 }] }, far = { mesh: {}, spots: [{ x: 400, z: 0 }] }; w.casters = [near, far];
  w.shadowsNear(0, 0, SHADOW_REACH * 2.2); assert.equal(near.mesh.castShadow, true); assert.equal(far.mesh.castShadow, false);
  w.shadowsNear(390, 0, SHADOW_REACH * 2.2); assert.equal(near.mesh.castShadow, false); assert.equal(far.mesh.castShadow, true);
});
test('a vehicle\'s big parts cast; its hubs, lamps and glass only catch', () => {
  const part = (r, n, transparent = false) => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p[i * 3] = i % 2 ? r : -r; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent })); };
  const body = part(3, 9000), hub = part(0.2, 594), pane = part(3, 300), glass = part(3, 9000, true), g = new THREE.Group(); g.add(body, hub, pane, glass); shadowed(g, false);
  assert.deepEqual([body, hub, pane, glass].map((m) => [m.castShadow, m.receiveShadow]), [[true, true], [false, true], [false, true], [false, false]]);
  const low = part(3, 9000); shadowed(low, true); assert.equal(low.castShadow, false, 'nothing on the low tier');
});
