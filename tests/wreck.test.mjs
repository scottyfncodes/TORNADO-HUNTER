// Buildings come apart and the ground remembers (2.48; src/wreck.js, src/scar.js): node --test tests/
// Every building in both its models (near and plain) breaks into pieces that are all there and all come down; a ruin is left inside
// where it stood; the ruins' shared buffer fills, wraps and clears; what still stands goes over under a truck; the storm's track.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { HERO } from '../src/props.js';
import { KIT } from '../src/world.js';
import { readModel } from '../src/rig.js';
import { fracture, Wreck, PLAN, STUFF, PARTS } from '../src/wreck.js';
import { Scar } from '../src/scar.js';

const file = JSON.parse(fs.readFileSync(new URL('../assets/models/wreckage.json', import.meta.url))), MODELS = readModel(file), KINDS = Object.keys(PLAN);
const flat = { heightAt: () => 0 }, storm = (x = 14, z = 6) => ({ x, z, groundY: 0, height: 170, spin: 1, alive: true, radiusAt: (v) => 9 + 30 * v, spineAt: (v, o) => o.set(0, 0, 0) });
const make = (low = false) => new Wreck(flat, new THREE.Group(), () => {}, MODELS, low);
const prop = (type, o = {}) => ({ type, kit: KIT[type], x: 0, y: 0, z: 0, rot: 0.7, scale: 1, r: KIT[type].r, ...o });

test('every big building has a plan, a sound and a ruin, and both its models come apart along it', () => {
  assert.deepEqual(Object.keys(KIT).filter((k) => KIT[k].solid && KIT[k].r > 3).sort(), [...KINDS].sort(), 'the buildings World.feed hands over');
  for (const k of KINDS) {
    assert.ok(STUFF[k] && STUFF[k].bits.length && STUFF[k].sound, `${k}: what it is made of`); assert.ok(MODELS['ruin_' + k], `${k}: a ruin`);
    for (const [name, g] of [['near', HERO[k]()], ['plain', KIT[k].g()]]) {
      const f = fracture(g, PLAN[k], k === 'shop' || k === 'elevator'), id = f.geo.attributes.aPart.array, n = new Array(PARTS + 1).fill(0);
      assert.equal(id.length, g.attributes.position.count); assert.equal(f.geo.attributes.position, g.attributes.position, 'its triangles are shared, not copied');
      for (let i = 0; i < id.length; i += 3) { assert.ok(id[i] === id[i + 1] && id[i] === id[i + 2], 'a triangle is in one piece'); n[id[i]]++; }
      assert.ok(n[0] > 0, `${k} ${name}: something goes up first`); for (const s of [2, 3, 4, 5]) assert.ok(n[s] > 0, `${k} ${name}: side ${s} has triangles (${n})`);
      assert.ok(n[PARTS] < id.length / 3 * 0.35, `${k} ${name}: most of it is still seen (${n})`); f.parts.forEach((p, i) => assert.equal(!!p, n[i] > 0));
    }
  }
});

test('it goes in order, roof first, and every piece comes down and lets go of its place', () => {
  for (const k of KINDS) {
    const w = make(), s = storm(), ev = [], b = w.start(prop(k), HERO[k](), s); let t = 0; const seen = {};
    while (b.on && t < 25) { w.update(1 / 60, ev); t += 1 / 60; for (const e of ev) seen[e.kind] = seen[e.kind] ?? t; ev.length = 0; for (const q of b.parts) if (q) assert.ok(Number.isFinite(q.p.x + q.p.y + q.p.z + q.q.w), `${k}: finite`); }
    assert.ok(!b.on && !b.mesh.visible, `${k}: over in ${t.toFixed(1)} s`); assert.ok(seen.tear > 0.3 && seen.tear < 1, `${k}: the roof at ${seen.tear}`); assert.ok(seen.crash > seen.tear && seen.land > seen.tear, `${k}: walls down after it`);
  }
});
test('a storm that dies lets go of what it was holding; the same start plays the same way', () => {
  const run = (kill) => { const w = make(), s = storm(), ev = [], b = w.start(prop('barn'), HERO.barn(), s), line = []; let t = 0; while (b.on && t < 25) { if (kill && t > 1.5) s.alive = false; w.update(1 / 60, ev); t += 1 / 60; for (const e of ev) line.push(`${t.toFixed(2)} ${e.kind} ${e.x.toFixed(2)}`); ev.length = 0; } return { t, line: line.join('|') }; };
  const a = run(false), b = run(false), c = run(true); assert.equal(a.line, b.line); assert.ok(c.t < a.t && c.t < 12, `gone ${c.t.toFixed(1)} s after`);
});

test('a ruin lies inside where the building stood, on the ground as it is, and low enough to drive over', () => {
  for (const k of KINDS) {
    const g = HERO[k](); g.computeBoundingBox(); const r = MODELS['ruin_' + k].clone(); r.computeBoundingBox(); const B = g.boundingBox, R = r.boundingBox, m = 0.75;
    assert.ok(R.min.x > B.min.x - m && R.max.x < B.max.x + m && R.min.z > B.min.z - m && R.max.z < B.max.z + m, `${k}: ${JSON.stringify(R)} in ${JSON.stringify(B)}`);
    assert.ok(R.max.y < 4.2, `${k}: ${R.max.y.toFixed(1)} m high`); assert.ok(r.attributes.position.count / 3 <= 800, `${k}: triangles`);
  }
  const w = make(); w.world = { heightAt: (x) => x * 0.1 }; w.start(prop('house', { x: 100, y: 10 }), HERO.house(), storm(114)); const P = w.buf.attributes.position; let lo = 9; for (let i = 0; i < w.ruins[0].n; i++) lo = Math.min(lo, P.getY(i) - P.getX(i) * 0.1); assert.ok(Math.abs(lo) < 0.3, 'on the slope, not over it');
});
test('the ruins share one buffer: it fills, the oldest makes way, and a new fight starts clean', () => {
  const w = make(); for (let i = 0; i < 60; i++) w.ruin(prop(KINDS[i % KINDS.length], { x: i * 40 }));
  assert.ok(w.ruins.length > 10 && w.ruins.length < 60 && w.used <= w.cap); const at = w.ruins.flatMap((r) => [r, r.stand]).filter(Boolean).sort((a, b) => a.at - b.at); for (let i = 1; i < at.length; i++) assert.ok(at[i].at >= at[i - 1].at + at[i - 1].n, 'none on top of another');
  assert.equal(w.ruins.at(-1).x, 59 * 40); w.reset(); assert.ok(!w.ruins.length && !w.rubble.visible && w.buf.drawRange.count === 0);
});
test('more buildings at once than there is room for: the oldest gives up its place', () => { const w = make(true); for (let i = 0; i < 5; i++) w.start(prop('silo', { x: i * 30 }), HERO.silo(), storm()); assert.equal(w.pool.filter((b) => b.on).length, 3); });

test('the house the shader is warmed up with still breaks like any other', () => { const w = make(), g = KIT.house.g(); w.warm(g); const b = w.start(prop('house'), g, storm()); assert.equal(b.parts.filter(Boolean).length, PARTS); });

test('a truck through a ruin: bits under the wheels, and the chimney goes over once', () => {
  const w = make(), ev = [], count = {}; w.start(prop('house', { rot: 0 }), HERO.house(), storm()); for (let i = 0; i < 1500; i++) w.update(1 / 60, ev);
  const st = w.ruins[0].stand; assert.ok(st, 'a chimney'); const rig = { x: st.x, z: -20, vx: 0, vz: 20, air: 0 };
  for (let i = 0; i < 120; i++) { rig.z += rig.vz / 60; const out = []; w.over(rig, out); for (const e of out) { count[e.kind] = (count[e.kind] || 0) + 1; assert.equal(e.dmg, 0, 'it costs nothing'); } w.update(1 / 60, ev); }
  assert.equal(count.stand, 1); assert.ok(count.rubble >= 1 && count.rubble <= 6, `${count.rubble}`); assert.equal(w.ruins[0].stand, null); assert.ok(!w.pool.some((b) => b.on), 'it is down');
});

test('the track: torn where the foot has been, never less than it was, gone with the next fight', () => {
  const s = new Scar(); for (let x = 0; x < 200; x += 2) s.paint(x, 50, 18); assert.ok(s.at(100, 50) > 0.95); assert.ok(s.at(100, 50 + 22) > 0.05 && s.at(100, 50 + 22) < 0.95); assert.equal(s.at(100, 100), 0);
  s.paint(100, 60, 18); assert.ok(s.at(100, 50) > 0.95); s.paint(1530, 1530, 30); assert.equal(s.at(1e5, 0), 0); s.reset(); assert.equal(s.at(100, 50), 0);
});

test('the thrown wreckage: the size of what it replaced, about its own middle, inside its budget', () => {
  for (const [k, len, tris] of [['tractor', 6, 1300], ['pickup', 6, 1000], ['door', 6, 400], ['sign', 6.5, 700]]) { const g = MODELS[k]; g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), c = g.boundingBox.getCenter(new THREE.Vector3()); assert.ok(Math.max(s.x, s.y, s.z) <= len && Math.max(s.x, s.y, s.z) > 3, `${k}: ${s.toArray()}`); assert.ok(c.length() < 1.4, `${k}: middle ${c.toArray()}`); assert.ok(g.attributes.position.count / 3 <= tris, `${k}: ${g.attributes.position.count / 3}`); }
});

// 2.48: four statements had been written after a comment on the same line and had not run for months (the TURNED AWAY! burst, the bench's
// throttle); in 2.29 the same thing took the truck's heading. A comment after code that reads as code fails here
test('no statement is hidden behind a comment on its own line', () => {
  const dir = new URL('../src/', import.meta.url), code = /\) (?:if|for|while) \(|[;}] (?:if|for|while) \(| else if \(|\belse [\w.]+ ?=[^=]|\) (?:this|G|r|s|m|w|fx|input|audio)(?:\.\w+)+ ?(?:=|\()/;
  for (const f of fs.readdirSync(dir)) fs.readFileSync(new URL(f, dir), 'utf8').split('\n').forEach((l, i) => { const m = l.match(/^\s*(?!\/\/|\*)\S.*?[;{})] \/\/ (.*)$/); if (m) assert.ok(!code.test(m[1]), `src/${f}:${i + 1}: ${m[1].match(code)}`); });
});
