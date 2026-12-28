// Buildings come apart (2.48). Until now the storm lifted a barn whole, spun it and lost it, and left clean grass. Now it leans and
// strains toward the storm, the roof goes first and is carried off round the funnel, the near walls are pulled after it, the far
// ones fall outward and are dragged in, and a ruin is left where it stood, for the rest of the fight.
// - The pieces are the building's own triangles (src/props.js, or the plain kit), sorted once per kind into up to PARTS pieces;
//   a building coming apart is one mesh, its pieces moved in the vertex shader: one draw each, POOL of them at most.
// - The ruins are modelled (art-direction/models/wreckage/ruins.sculta) and laid on the ground in one shared buffer: one draw for
//   all of them. A piece still standing (the chimney, the church doors) can be driven through.
// Nothing here steers the fight: what was eaten, and when, is World.feed's and the ledger's as before, and it draws its own random
// numbers. What happens is told as events: tear, crash, land (World.events) and rubble, stand (World.collideRig).
import * as THREE from '../vendor/three.module.min.js';

export const PARTS = 6; // and one more, NONE, for triangles nobody should see (the undersides)
const NONE = PARTS, STRAIN = 0.42, G = 22, RUBBLE_VERTS = 42000;
// which piece a triangle belongs to, by its middle: 0 and 1 the roof (or what else goes up first), 2 to 5 the sides (+x, -x, +z, -z) or corners
const side = (x, z, hx, hz) => (Math.abs(x) / hx > Math.abs(z) / hz ? (x > 0 ? 2 : 3) : z > 0 ? 4 : 5), corner = (x, z) => 2 + (x > 0 ? 0 : 1) + (z > 0 ? 0 : 2);
export const PLAN = {
  barn: (x, y, z) => (y > 5.9 ? (x < 0 ? 0 : 1) : side(x, z, 6, 8)),
  house: (x, y, z) => (y > 5 ? (x < 0 ? 0 : 1) : side(x, z, 4.5, 4)),
  shop: (x, y, z) => (y > 5.95 ? 0 : z > 5.15 && y > 3 ? 1 : side(x, z, 6, 5)),
  church: (x, y, z) => (Math.abs(x) < 2.2 && z > 5.4 && y < 25 && (z > 5.65 || y > 11.2) ? 0 : y > 6.7 ? 1 : side(x, z, 4, 7)), // (the tower goes up like a rocket, spire and all)
  silo: (x, y, z) => (y > 14 ? 0 : corner(x, z)),
  tower: (x, y, z) => (y > 22 ? 1 : y > 15.4 ? 0 : corner(x, z)),
  elevator: (x, y, z) => (x > 5.2 ? 1 : y > 21.9 ? 0 : corner(x, z)),
};
// what each is made of: the dust it gives off, its bits, and what it sounds like (src/audio.js wreck)
export const STUFF = {
  barn: { dust: '#9a7a52', bits: ['#a3352b', '#a3352b', '#7a5a3a', '#33393b', '#f1eee2'], sound: 'timber' },
  house: { dust: '#c4b594', bits: ['#e9dfc4', '#9a5a44', '#7a5a3a', '#3f7f86'], sound: 'timber' },
  church: { dust: '#cfc8b4', bits: ['#f1eee2', '#33393b', '#7a5a3a'], sound: 'church' },
  shop: { dust: '#a87a62', bits: ['#9a5a44', '#9a5a44', '#e9dfc4', '#c99a2e'], sound: 'brick' },
  silo: { dust: '#d9b45a', bits: ['#aab3b4', '#8b9495', '#d9b45a'], sound: 'tin' },
  tower: { dust: '#a9bcc0', bits: ['#f1eee2', '#5f6869', '#a3352b'], sound: 'tower' },
  elevator: { dust: '#d9c08a', bits: ['#e6e1d4', '#aab3b4', '#d9b45a'], sound: 'elevator' },
};

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _lean = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _spine = new THREE.Vector3();

// a building's geometry with a piece number at every vertex (its other attributes shared, not copied), and each piece's middle and reach
// (what was never meant to be seen goes: the undersides, and the slabs inside, a ceiling or a course of bricks drawn as a box right through)
export function fracture(geo, plan, flat = false) { // flat: it has a flat roof, which stays
  const p = geo.attributes.position, n = p.count, id = new Float32Array(n), box = Array.from({ length: PARTS }, () => new THREE.Box3());
  for (let i = 0; i < n; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    _v.fromBufferAttribute(p, i); const area = _w.fromBufferAttribute(p, i + 1).sub(_v).cross(_s.fromBufferAttribute(p, i + 2).sub(_v)).length() / 2, ny = geo.attributes.normal.getY(i), k0 = plan(x, y, z);
    const low = Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) < 0.65 && ny < -0.9, slab = area > 9 && Math.abs(ny) > 0.9 && !(flat && k0 < 2), k = low || slab ? NONE : k0;
    id[i] = id[i + 1] = id[i + 2] = k; if (k < PARTS) for (let j = i; j < i + 3; j++) box[k].expandByPoint(_v.fromBufferAttribute(p, j));
  }
  const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, geo.attributes[k]); g.setAttribute('aPart', new THREE.BufferAttribute(id, 1));
  return { geo: g, parts: box.map((b) => (b.isEmpty() ? null : { c: b.getCenter(new THREE.Vector3()), h: b.getSize(new THREE.Vector3()).multiplyScalar(0.5), foot: b.min.y })) };
}

export class Wreck {
  constructor(world, group, dissolve, models, low = false) {
    this.world = world; this.models = models || null; this.cache = new Map(); this.seed = 0; this.low = low;
    const mat = (parts) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); if (!parts) { m.onBeforeCompile = dissolve; return m; }
      m.customProgramCacheKey = () => 'wreck'; m.onBeforeCompile = (sh) => { dissolve(sh); sh.uniforms.uPart = { value: parts };
        sh.vertexShader = `attribute float aPart; uniform mat4 uPart[${PARTS + 1}];\n` + sh.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 pm = uPart[int(aPart + 0.5)]; vec3 objectNormal = mat3(pm) * normal;').replace('#include <begin_vertex>', 'vec3 transformed = (pm * vec4(position, 1.0)).xyz;'); }; return m; };
    this.pool = Array.from({ length: low ? 3 : 8 }, () => { const M = Array.from({ length: PARTS + 1 }, () => new THREE.Matrix4().makeScale(0, 0, 0)), mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat(M)); mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = !low; group.add(mesh); return { mesh, M, on: false, t: 0, parts: [] }; });
    // the ruins: one buffer, filled round and round (the oldest makes way), drawn once
    const V = low ? RUBBLE_VERTS / 3 : RUBBLE_VERTS, g = this.buf = new THREE.BufferGeometry(); this.cap = V;
    for (const k of ['position', 'normal', 'color']) { const a = new THREE.BufferAttribute(new Float32Array(V * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    g.setDrawRange(0, 0); this.rubble = new THREE.Mesh(g, mat(null)); this.rubble.frustumCulled = false; this.rubble.visible = false; this.rubble.receiveShadow = !low; group.add(this.rubble);
    this.ruins = []; this.head = 0; this.used = 0; this.lastRuin = null; this.rolled = 0;
  }
  rnd() { let t = (this.seed = this.seed + 0x6d2b79f5 >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  pieces(geo, plan, flat) { let f = this.cache.get(geo); if (!f) this.cache.set(geo, f = fracture(geo, plan, flat)); return f; }
  building(geo, type) { return this.pieces(geo, PLAN[type], type === 'shop' || type === 'elevator'); } // (World.buildProps sorts them all at load, so the first barn to go is no hitch)
  reset() {
    for (const b of this.pool) { b.on = false; b.mesh.visible = !!b.warm; } this.seed = 0; this.ruins.length = 0; this.head = this.used = 0; this.lastRuin = null; this.rolled = 0; this.buf.setDrawRange(0, 0); this.rubble.visible = false;
  }
  // its shader is made while the title is up, not on the first barn: a house with every piece at nothing, drawn until something needs it
  warm(geo) { const b = this.pool[0]; b.mesh.geometry = this.building(geo, 'house').geo; b.mesh.visible = b.warm = true; b.mesh.onAfterRender = () => { b.warm = false; if (!b.on) b.mesh.visible = false; b.mesh.onAfterRender = () => {}; }; }

  take() { let b = this.pool.find((e) => !e.on); if (!b) b = this.pool.reduce((a, e) => (e.t > a.t ? e : a)); b.on = true; b.t = 0; b.mesh.visible = true; for (const m of b.M) m.makeScale(0, 0, 0); return b; }
  // a building (a prop's record) that the storm's foot has reached
  start(p, geo, storm) {
    const f = this.building(geo, p.type), b = this.take(); this.ruin(p);
    b.mesh.geometry = f.geo; b.type = p.type; b.storm = storm; b.x = p.x; b.y = p.y; b.z = p.z; b.s = p.scale; b.rot = _q.setFromAxisAngle(_up, p.rot).clone(); b.torn = false;
    const sides = [];
    b.parts = f.parts.map((d, i) => { if (!d) return null; const c = _v.copy(d.c).multiplyScalar(p.scale).applyQuaternion(b.rot), q = { i, d, p: new THREE.Vector3(p.x + c.x, p.y + c.y, p.z + c.z), q: b.rot.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), mode: 'hold', at: STRAIN + (i ? 0.16 : 0) + this.rnd() * 0.1, life: 0 }; q.rest = q.p.clone();
      if (i > 1) sides.push(q); return q; });
    // the sides: the two the storm is nearest are pulled off, the others fall away from the middle, then are dragged after them
    sides.sort((a, c) => Math.hypot(a.p.x - storm.x, a.p.z - storm.z) - Math.hypot(c.p.x - storm.x, c.p.z - storm.z)).forEach((q, k) => { q.at = STRAIN + 0.4 + k * 0.17 + this.rnd() * 0.12; q.falls = k > 1; });
    this.pose(b); return b;
  }
  pose(b) { for (const q of b.parts) if (q) { const m = b.M[q.i]; if (q.mode === 'gone') { m.makeScale(0, 0, 0); continue; } m.compose(q.p, q.q, _s.setScalar(b.s)).multiply(_m.makeTranslation(-q.d.c.x, -q.d.c.y, -q.d.c.z)); } }
  free(q, storm, b) { // into the air, round the funnel
    q.mode = 'fly'; q.life = 0; q.ang = Math.atan2(q.p.z - storm.z, q.p.x - storm.x); q.rad = Math.hypot(q.p.x - storm.x, q.p.z - storm.z); q.h = q.p.y - storm.groundY; q.climb = 11 + this.rnd() * 13; q.out = 1.15 + this.rnd() * 0.45;
    const k = Math.min(1, 5 / Math.max(2, q.d.h.length() * b.s)); q.w.set(this.rnd() - 0.5, (this.rnd() - 0.5) * 1.4, this.rnd() - 0.5).normalize().multiplyScalar(1.1 + (1.2 + 2.2 * this.rnd()) * k); // (the big pieces turn slowly)
  }
  topple(q, b, nx, nz, speed = 0) { q.mode = 'topple'; q.nx = nx; q.nz = nz; q.tilt = 0; q.rate = speed; q.q0 = q.q.clone(); q.p0 = q.p.clone(); q.reach = (q.p.y - b.y) || 1; }
  turn(q, dt) { const l = q.w.length(); if (l > 1e-4) q.q.premultiply(_q.setFromAxisAngle(_w.copy(q.w).multiplyScalar(1 / l), l * dt)); }
  update(dt, events) {
    for (const b of this.pool) {
      if (!b.on) continue; b.t += dt; const s = b.storm; let left = 0;
      const dx = s ? s.x - b.x : 0, dz = s ? s.z - b.z : 0, dl = Math.hypot(dx, dz) || 1, k = Math.min(1, b.t / STRAIN), lean = 0.085 * k * k + 0.011 * Math.sin(b.t * 47) * k; // it leans at the storm, and shudders
      _lean.setFromAxisAngle(_w.set(dz / dl, 0, -dx / dl), lean);
      for (const q of b.parts) {
        if (!q || q.mode === 'gone') continue; left++;
        if (q.mode === 'hold') {
          q.q.multiplyQuaternions(_lean, b.rot); q.p.copy(q.rest); q.p.x -= b.x; q.p.y -= b.y; q.p.z -= b.z; q.p.applyQuaternion(_lean); q.p.x += b.x; q.p.y += b.y; q.p.z += b.z;
          if (q.i < 2) q.p.y += 0.35 * k * Math.abs(Math.sin(b.t * 19 + q.i)); // the roof lifts and bangs
          if (b.t >= q.at) {
            if (q.falls) { let nx = q.rest.x - b.x, nz = q.rest.z - b.z; const l = Math.hypot(nx, nz); if (l < 0.4) { nx = -dx / dl; nz = -dz / dl; } else { nx /= l; nz /= l; } this.topple(q, b, nx, nz); } else this.free(q, s, b);
            if (!b.torn) { b.torn = true; events.push({ kind: 'tear', type: b.type, x: q.p.x, y: q.p.y, z: q.p.z, s: b.s }); }
          }
        } else if (q.mode === 'fly') {
          q.life += dt; const v = Math.min(1, q.h / s.height), grip = Math.min(1, q.life / 0.8); q.h += q.climb * dt * (0.35 + 0.65 * grip);
          q.rad += (s.radiusAt(v) * q.out + 3 - q.rad) * Math.min(1, dt * 1.6); const w = s.spin * (1.3 + 26 / (q.rad + 8)) * grip; q.ang += w * dt; s.spineAt(v, _spine);
          const ox = q.p.x, oy = q.p.y, oz = q.p.z, tx = s.x + _spine.x + Math.cos(q.ang) * q.rad, tz = s.z + _spine.z + Math.sin(q.ang) * q.rad, near = Math.min(1, dt * (3 + 9 * grip));
          q.p.x += (tx - q.p.x) * near; q.p.z += (tz - q.p.z) * near; q.p.y = Math.max(q.p.y, s.groundY + q.h); this.turn(q, dt);
          if (v > 0.46 || q.life > 5 || !s.alive) { q.mode = 'thrown'; const d = Math.max(dt, 1e-3); q.v.set((q.p.x - ox) / d, Math.min(14, (q.p.y - oy) / d) * 0.5, (q.p.z - oz) / d).clampLength(0, 70); q.w.multiplyScalar(1.5); }
        } else if (q.mode === 'thrown') {
          q.v.y -= G * dt; q.p.addScaledVector(q.v, dt); this.turn(q, dt);
          if (q.v.y < 0 && q.p.y <= this.world.heightAt(q.p.x, q.p.z) + 0.5) { q.mode = 'gone'; events.push({ kind: 'land', type: b.type, big: q.d.h.length() * b.s, x: q.p.x, y: q.p.y, z: q.p.z }); }
        } else if (q.mode === 'topple') { // about its own foot, away from the middle, faster as it goes
          q.rate += (0.5 + 4.6 * Math.sin(Math.min(1.5, q.tilt + 0.12))) * dt * (9 / (5 + q.reach)); q.tilt = Math.min(Math.PI / 2, q.tilt + q.rate * dt); _q.setFromAxisAngle(_w.set(q.nz, 0, -q.nx), q.tilt);
          q.q.multiplyQuaternions(_q, q.q0); q.p.set(0, q.reach, 0).applyQuaternion(_q); q.p.x += q.p0.x; q.p.z += q.p0.z; q.p.y += b.y;
          if (q.tilt >= Math.PI / 2) { q.mode = 'down'; q.life = 0; q.p.y = this.world.heightAt(q.p.x, q.p.z) + 0.3; events.push({ kind: 'crash', type: b.type, big: q.reach, x: q.p.x, y: q.p.y, z: q.p.z }); }
        } else if (q.mode === 'down') { q.life += dt; // it lies there a moment, then goes after the rest
          if (!s || !s.alive) { if (q.life > 0.05) { q.mode = 'gone'; if (s) events.push({ kind: 'land', type: b.type, x: q.p.x, y: q.p.y, z: q.p.z }); } } else if (q.life > 0.45 + 0.1 * q.i) this.free(q, s, b); }
      }
      if (!left) { b.on = false; b.mesh.visible = false; } else this.pose(b);
    }
  }

  // ---- what is left ----
  lay(geo, p, stand) { // its triangles, set down on the ground as it lies, in the shared buffer
    const n = geo.attributes.position.count, A = this.buf.attributes; if (n > this.cap) return null; if (this.head + n > this.cap) this.head = 0;
    const at = this.head, end = at + n; this.head = end; this.used = Math.max(this.used, end);
    this.ruins = this.ruins.filter((r) => { const hit = [r, r.stand].some((q) => q && q.at < end && q.at + q.n > at); if (hit) { this.wipe(r); if (r.stand) this.wipe(r.stand); } return !hit; });
    const c = Math.cos(p.rot) * p.scale, s = Math.sin(p.rot) * p.scale, P = geo.attributes.position, N = geo.attributes.normal, k = 1 / p.scale;
    for (let i = 0; i < n; i++) { const x = P.getX(i), z = P.getZ(i), wx = p.x + x * c + z * s, wz = p.z - x * s + z * c, nx = N.getX(i), nz = N.getZ(i); A.position.setXYZ(at + i, wx, (stand ? p.y : this.world.heightAt(wx, wz)) + P.getY(i) * p.scale, wz); A.normal.setXYZ(at + i, (nx * c + nz * s) * k, N.getY(i), (-nx * s + nz * c) * k); }
    A.color.array.set(geo.attributes.color.array, at * 3); this.sent(at, n); this.buf.setDrawRange(0, this.used); this.rubble.visible = true; return { at, n };
  }
  sent(at, n) { for (const k of ['position', 'normal', 'color']) { const a = this.buf.attributes[k]; a.addUpdateRange(at * 3, n * 3); a.needsUpdate = true; } }
  wipe(r) { this.buf.attributes.position.array.fill(0, r.at * 3, (r.at + r.n) * 3); const a = this.buf.attributes.position; a.addUpdateRange(r.at * 3, r.n * 3); a.needsUpdate = true; }
  ruin(p) {
    const M = this.models, g = M && M['ruin_' + p.type]; if (!g) return; const st = M[`ruin_${p.type}_stand`], at = this.lay(g, p); if (!at) return;
    const r = { type: p.type, x: p.x, z: p.z, r: (p.kit.oval ? 9 : p.r * 0.95), p, ...at, stand: null };
    if (st) { const f = this.pieces(st, () => 0), c = f.parts[0].c, h = f.parts[0].h, co = Math.cos(p.rot) * p.scale, si = Math.sin(p.rot) * p.scale, a = this.lay(st, p, true); if (a) r.stand = { ...a, f, x: p.x + c.x * co + c.z * si, z: p.z - c.x * si + c.z * co, r: Math.max(h.x, h.z) * p.scale }; }
    this.ruins.push(r);
  }
  // your truck among them: bits thrown up under the wheels, and what still stands goes over the way you were going
  over(rig, out) {
    if (rig.air > 0) return;
    for (const r of this.ruins) {
      const d = Math.hypot(rig.x - r.x, rig.z - r.z); if (d > r.r + 14) continue; const sp = Math.hypot(rig.vx, rig.vz), st = r.stand;
      if (st && sp > 4 && Math.hypot(rig.x - st.x, rig.z - st.z) < st.r + 1.6) {
        this.wipe(st); r.stand = null; const b = this.take(), D = st.f.parts[0], p = r.p; b.mesh.geometry = st.f.geo; b.type = p.type; b.storm = null; b.x = p.x; b.y = p.y; b.z = p.z; b.s = p.scale; b.rot = _q.setFromAxisAngle(_up, p.rot).clone();
        const c = _v.copy(D.c).multiplyScalar(p.scale).applyQuaternion(b.rot), q = { i: 0, d: D, p: new THREE.Vector3(p.x + c.x, p.y + c.y, p.z + c.z), q: b.rot.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), life: 0 };
        b.parts = [q]; this.topple(q, b, rig.vx / sp, rig.vz / sp, Math.min(5, 1.5 + sp * 0.1)); this.pose(b); out.push({ kind: 'stand', type: p.type, x: st.x, y: p.y, z: st.z, dmg: 0 });
      }
      if (d < r.r && sp > 6) { this.rolled += sp / 60; if (this.lastRuin !== r || this.rolled > 7) { this.lastRuin = r; this.rolled = 0; out.push({ kind: 'rubble', type: r.type, x: rig.x, y: rig.y, z: rig.z, dmg: 0 }); } }
    }
  }
}
