// 2.36: the trees of the plains, modelled (Phase 2 of the world's modernisation). Three kinds, as the scatter places them:
//   oak:  a bur oak: a short, thick trunk splitting low into three limbs, a broad, uneven crown of lumps wider than it is tall.
//         In the shader (src/world.js) some grow taller, narrower and yellower: the cottonwoods along the creeks and roads
//   pine: an eastern red cedar, the windbreak tree: a dense, ragged column narrowing to a point, dark blue-green, a little rust
//   bush: a plum or sumac thicket: low lumps on the ground
// Each in three levels of detail, all solid (no cut-out leaves: nothing to sort, no overdraw), smooth-shaded, with the
// occlusion baked into the vertex colours as the vehicles have it: dark under the crown and toward its heart, lit on top.
// The same height, footprint and collision radius as before (the kit in src/world.js owns those); only the look changed.
// Every instance is turned, sized, reshaped and tinted on its own in the vertex shader, so a hundred oaks are a hundred trees
// in one draw. Pure geometry: tested under Node (tests/trees.test.mjs).
import * as THREE from '../vendor/three.module.min.js';

const BARK = { oak: '#5d544a', cedar: '#6a4a36' };
const LEAF = { oak: ['#5c783e', '#4f6a37', '#6a8646'], cedar: ['#3e5c41', '#35523b', '#4f6d4a'], bush: ['#5e7238', '#6d7a3c', '#55683a'] };

// a cheap, smooth 3-D noise: about -1..1
const wob = (x, y, z, s) => (Math.sin(x * 2.1 + s) + Math.sin(y * 2.7 + s * 1.3) + Math.sin(z * 2.3 + s * 0.7) + Math.sin((x + z) * 3.1 + y * 1.7 + s * 2.1)) / 4;

function finish(pos, nor, col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  return g;
}

// a lump of leaves: an icosahedron pushed in and out by noise (the same push for the same direction, so no cracks), squashed
// by sy, lit on top and dark underneath, mottled vertex by vertex so it never reads as plastic
export function lobe(r, detail, color, x, y, z, sy = 0.8, seed = 0, amp = 0.22, shade = 0.6) {
  const src = new THREE.IcosahedronGeometry(1, detail), p = src.attributes.position, pos = [], nor = [], col = [], c = new THREE.Color(color), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    const k = 1 + amp * wob(d.x * 1.6, d.y * 1.6, d.z * 1.6, seed), q = r * k;
    pos.push(x + d.x * q, y + d.y * q * sy, z + d.z * q);
    const n = new THREE.Vector3(d.x, d.y / sy, d.z).normalize(); nor.push(n.x, n.y, n.z);
    const lit = shade + (1 - shade) * THREE.MathUtils.smoothstep(d.y, -0.75, 0.7), mot = 0.92 + 0.1 * wob(d.x * 5, d.y * 5, d.z * 5, seed * 3 + 1);
    col.push(c.r * lit * mot, c.g * lit * mot, c.b * lit * mot);
  }
  src.dispose(); return finish(pos, nor, col);
}

// a limb or trunk: a tapered tube from a to b, open at both ends, darker toward the ground
export function limb(a, b, r0, r1, seg, color, dark = 0.55, ground = 0, top = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), axis = B.clone().sub(A), len = axis.length(); axis.normalize();
  const u = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(axis).normalize() : new THREE.Vector3(1, 0, 0).cross(axis).normalize(), v = axis.clone().cross(u);
  const ring = (P, r, ang) => { const cs = Math.cos(ang), sn = Math.sin(ang); return [P.x + (u.x * cs + v.x * sn) * r, P.y + (u.y * cs + v.y * sn) * r, P.z + (u.z * cs + v.z * sn) * r, u.x * cs + v.x * sn, u.y * cs + v.y * sn, u.z * cs + v.z * sn]; };
  const pos = [], nor = [], col = [], c = new THREE.Color(color), k = (y) => dark + (1 - dark) * THREE.MathUtils.smoothstep(y, ground, top);
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, q = [ring(A, r0, a0), ring(A, r0, a1), ring(B, r1, a1), ring(B, r1, a0)];
    for (const j of [0, 1, 2, 0, 2, 3]) { const [x, y, z, nx, ny, nz] = q[j]; pos.push(x, y, z); nor.push(nx, ny, nz); const s = k(y); col.push(c.r * s, c.g * s, c.b * s); }
  }
  void len; return finish(pos, nor, col);
}

// a cedar's body: rings round a column, ragged by noise (shared ring vertices, so smooth normals), widest a quarter of the way up
// and drawn to a point. The light follows the raggedness: tufts that stand out are lit, the hollows between them dark, which is
// what makes a solid read as foliage
function column(h, base, r, rings, seg, colors, seed, amp) {
  const P = [], C = [], idx = [], cA = new THREE.Color(colors[0]), cB = new THREE.Color(colors[2]), cR = new THREE.Color('#6b5d40');
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, y = base + t * (h - base), prof = j === rings ? 0 : r * Math.pow(1 - t, 0.85) * (0.7 + 0.3 * Math.sin(Math.min(1, t * 3.2 + 0.25) * Math.PI / 2));
    for (let i = 0; i < seg; i++) {
      const a = (i + (j % 2) * 0.5) / seg * Math.PI * 2, n = wob(Math.cos(a) * 2.6, t * 11, Math.sin(a) * 2.6, seed), k = 1 + amp * (n + 0.35 * wob(Math.cos(a) * 6, t * 23, Math.sin(a) * 6, seed + 3)), rr = prof * k;
      P.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
      const lit = (0.6 + 0.3 * t) * (0.78 + 0.5 * (k - 1) / Math.max(amp, 1e-3) * 0.5 + 0.22), rust = Math.max(0, wob(Math.cos(a) * 2, t * 5, Math.sin(a) * 2, seed + 5)) * 0.3, cc = n > 0 ? cB : cA;
      C.push((cc.r * (1 - rust) + cR.r * rust) * lit, (cc.g * (1 - rust) + cR.g * rust) * lit, (cc.b * (1 - rust) + cR.b * rust) * lit);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
  // underneath, a floor (seen from the gun, low down, the column would otherwise be hollow)
  const mid = P.length / 3; P.push(0, base + 0.15, 0); C.push(cA.r * 0.4, cA.g * 0.4, cA.b * 0.4); for (let i = 0; i < seg; i++) idx.push(mid, i, (i + 1) % seg);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(idx); g.computeVertexNormals();
  const f = g.toNonIndexed(); g.dispose(); return f;
}

function merge(parts) {
  let n = 0; for (const p of parts) n += p.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const p of parts) { pos.set(p.attributes.position.array, o); nor.set(p.attributes.normal.array, o); col.set(p.attributes.color.array, o); o += p.attributes.position.count * 3; p.dispose(); }
  const g = finish([], [], []); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere(); return g;
}

// ---- the bur oak: about 7 m tall, the crown about 6.5 m across (the old oak's height; a little broader) ----
const OAK_LIMBS = [[1.5, 0.35, 3.9, 0.95], [-1.25, 0.95, 4.3, 0.8], [-0.2, -1.45, 4.1, 0.85]]; // where each limb ends (x, z, y) and how far it leans
export const TREES = {
  oak: {
    hero() {
      const [l0, l1, l2] = LEAF.oak, P = [limb([0, -0.2, 0], [0, 2.5, 0], 0.46, 0.33, 8, BARK.oak, 0.5, 0, 5)];
      for (const [x, z, y] of OAK_LIMBS) P.push(limb([0, 2.3, 0], [x, y, z], 0.22, 0.1, 4, BARK.oak, 0.5, 0, 5)); // three limbs from the fork, seen under the crown
      P.push(limb([0, 2.4, 0], [0.2, 5.0, 0.15], 0.2, 0.09, 4, BARK.oak, 0.5, 0, 5));
      P.push(lobe(2.0, 1, l0, 1.45, 4.6, 0.35, 0.72, 1), lobe(1.85, 1, l1, -1.3, 4.9, 0.95, 0.74, 2), lobe(1.9, 1, l2, -0.2, 4.7, -1.5, 0.72, 3),
        lobe(1.75, 0, l0, 0.25, 5.9, 0.0, 0.7, 4, 0.16), lobe(1.2, 0, l1, 1.1, 5.4, -1.2, 0.8, 5, 0.18), lobe(1.15, 0, l2, -1.35, 5.6, -0.4, 0.8, 6, 0.18));
      return merge(P);
    },
    mid() { // the same crown in three smooth lumps, the trunk and no limbs
      const [l0, l1, l2] = LEAF.oak;
      return merge([limb([0, -0.2, 0], [0, 3.2, 0], 0.46, 0.3, 5, BARK.oak, 0.5, 0, 5), lobe(2.35, 0, l0, 1.0, 4.8, 0.4, 0.72, 1, 0.12), lobe(2.25, 0, l1, -1.05, 5.0, 0.55, 0.74, 2, 0.12), lobe(2.15, 0, l2, 0.0, 5.3, -1.2, 0.72, 3, 0.12)]);
    },
    far() { // a stick and one lump
      return merge([limb([0, -0.2, 0], [0, 3.4, 0], 0.5, 0.35, 3, BARK.oak, 0.5, 0, 5), lobe(3.0, 0, LEAF.oak[0], 0, 5.0, 0, 0.66, 1, 0.05)]);
    },
  },
  // ---- the eastern red cedar: about 7 m, 4.5 m across at its fullest, foliage nearly to the ground ----
  pine: {
    hero() { return merge([limb([0, -0.2, 0], [0, 1.2, 0], 0.26, 0.2, 6, BARK.cedar, 0.55, 0, 3), column(7.2, 0.5, 2.2, 10, 10, LEAF.cedar, 7, 0.3)]); },
    mid() { return merge([limb([0, -0.2, 0], [0, 1.0, 0], 0.26, 0.2, 4, BARK.cedar, 0.55, 0, 3), column(7.2, 0.55, 2.2, 5, 7, LEAF.cedar, 7, 0.18)]); },
    far() { return merge([column(7.2, 0.3, 2.3, 2, 4, LEAF.cedar, 7, 0.05)]); },
  },
  // ---- a thicket: about 1.5 m, 3 m across ----
  bush: {
    hero() { const [a, b, c] = LEAF.bush; return merge([lobe(1.15, 1, a, 0, 0.75, 0, 0.7, 11, 0.24, 0.5), lobe(0.85, 0, b, 0.75, 0.6, 0.45, 0.72, 12, 0.18, 0.5), lobe(0.8, 0, c, -0.7, 0.65, -0.35, 0.75, 13, 0.18, 0.5)]); },
    mid() { const [a, b] = LEAF.bush; return merge([lobe(1.2, 0, a, 0.15, 0.72, 0, 0.7, 11, 0.12, 0.5), lobe(0.85, 0, b, -0.7, 0.62, -0.2, 0.75, 12, 0.1, 0.5)]); },
    far() { return merge([lobe(1.3, 0, LEAF.bush[0], 0, 0.7, 0, 0.66, 11, 0.02, 0.5)]); },
  },
};
