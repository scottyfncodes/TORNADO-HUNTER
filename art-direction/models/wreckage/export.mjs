// Turns the Sculta models in this folder into the game's own model file, assets/models/wreckage.json (format 2, read by src/rig.js
// readModel like the vehicles): node art-direction/models/wreckage/export.mjs   (Node 18+, npx; the game itself needs neither)
// Every .sculta here is built by Sculta (a command-line tool, nothing of it ships), its parts joined into one piece per object (each
// top-level group of ruins.sculta, each other file whole), colours kept as a palette, and occlusion baked at every corner by casting
// rays at the object's own triangles, as the Blender models have it.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.resolve(HERE, '../../../assets/models/wreckage.json');
const SCULTA = 'sculta-3d@0.5.1', FILES = ['tractor', 'pickup', 'door', 'sign', 'ruins'], RAYS = 48, REACH = 2.6; // m an occluder counts within
const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('');

function readGLB(file) { // [{ name, group, color, pos, nor, idx }], in the game's axes (Sculta writes Y up, front +Z)
  const buf = readFileSync(file), n = buf.readUInt32LE(12), j = JSON.parse(buf.subarray(20, 20 + n)), bin = 28 + n, out = [];
  const read = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = { SCALAR: 1, VEC3: 3 }[a.type], T = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], at = bin + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(buf.buffer.slice(buf.byteOffset + at, buf.byteOffset + at + a.count * k * T.BYTES_PER_ELEMENT)); };
  // (Sculta writes a repeated part once and places the copies: a part's own scale, turn and move are applied here)
  const turn = (v, [x, y, z, w]) => { const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
  const each = (a, f) => { const r = []; for (let k = 0; k < a.length; k += 3) r.push(...f([a[k], a[k + 1], a[k + 2]])); return r; };
  const walk = (i, top) => { const nd = j.nodes[i], T = nd.translation || [0, 0, 0], Q = nd.rotation || [0, 0, 0, 1], S = nd.scale || [1, 1, 1]; if (nd.matrix || (nd.children && (nd.translation || nd.rotation || nd.scale))) throw new Error(`${file}: ${nd.name}: a placed group is not read`);
    if (nd.mesh !== undefined) for (const p of j.meshes[nd.mesh].primitives) out.push({ name: nd.name, group: top, color: hex(j.materials[p.material].pbrMetallicRoughness.baseColorFactor), idx: read(p.indices),
      pos: each(read(p.attributes.POSITION), (v) => turn(v.map((c, k) => c * S[k]), Q).map((c, k) => c + T[k])), nor: each(read(p.attributes.NORMAL), (v) => { const n = v.map((c, k) => c / S[k]), l = Math.hypot(...n) || 1; return turn(n.map((c) => c / l), Q); }) });
    for (const c of nd.children || []) walk(c, top); };
  for (const i of j.scenes[0].nodes) walk(i, j.nodes[i].name); return out;
}
const DIRS = Array.from({ length: RAYS }, (_, i) => { const z = 1 - (2 * i + 1) / RAYS, a = i * 2.399963, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; });

function join(parts, pal, ground) { // one indexed part: a corner is shared only where its place, its normal and its colour are
  const p = [], c = [], i = [], N = [], seen = new Map();
  for (const m of parts) { let ci = pal.indexOf(m.color); if (ci < 0) ci = pal.push(m.color) - 1;
    for (const k of m.idx) { const q = [0, 1, 2].map((a) => Math.round(m.pos[k * 3 + a] * 1000)), key = `${q}|${[0, 1, 2].map((a) => m.nor[k * 3 + a].toFixed(2))}|${ci}`; let v = seen.get(key);
      if (v === undefined) { v = c.length; seen.set(key, v); p.push(...q); c.push(ci); N.push(m.nor[k * 3], m.nor[k * 3 + 1], m.nor[k * 3 + 2]); } i.push(v); } }
  const T = []; for (let t = 0; t < i.length; t += 3) T.push([0, 1, 2].map((k) => [0, 1, 2].map((a) => p[i[t + k] * 3 + a] / 1000)));
  const E = T.map(([A, B, C]) => { const e1 = B.map((v, a) => v - A[a]), e2 = C.map((v, a) => v - A[a]); return [A, e1, e2]; });
  const hit = (o, d) => { for (const [A, e1, e2] of E) { const px = d[1] * e2[2] - d[2] * e2[1], py = d[2] * e2[0] - d[0] * e2[2], pz = d[0] * e2[1] - d[1] * e2[0], det = e1[0] * px + e1[1] * py + e1[2] * pz; if (Math.abs(det) < 1e-9) continue;
    const tx = o[0] - A[0], ty = o[1] - A[1], tz = o[2] - A[2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
    const qx = ty * e1[2] - tz * e1[1], qy = tz * e1[0] - tx * e1[2], qz = tx * e1[1] - ty * e1[0], v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) continue;
    const t = (e2[0] * qx + e2[1] * qy + e2[2] * qz) / det; if (t > 1e-3 && t < REACH) return true; } return ground && d[1] < 0 && o[1] / -d[1] < REACH; };
  const a = c.map((_, v) => { const n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], o = [0, 1, 2].map((k) => p[v * 3 + k] / 1000 + n[k] * 0.02); let open = 0, all = 0; for (const d of DIRS) { const w = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (w <= 0.05) continue; all += w; if (!hit(o, d)) open += w; } return Math.round(100 * Math.min(1, 1.12 * open / (all || 1))); });
  return { p, c, a, i };
}

const tmp = mkdtempSync(path.join(tmpdir(), 'wreckage-')), pal = [], parts = {};
try {
  for (const f of FILES) {
    execFileSync('npx', ['-y', SCULTA, 'eval', '--strict', '--scene', '--out', path.join(tmp, f + '.glb'), path.join(HERE, f + '.sculta')], { stdio: ['ignore', 'ignore', 'inherit'] });
    const all = readGLB(path.join(tmp, f + '.glb')), groups = f === 'ruins' ? [...new Set(all.map((m) => m.group))] : [f];
    for (const g of groups) parts[f === 'ruins' ? 'ruin_' + g : g] = join(f === 'ruins' ? all.filter((m) => m.group === g) : all, pal, f === 'ruins');
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
writeFileSync(OUT, JSON.stringify({ v: 2, meta: { id: 'wreckage' }, pal, parts }));
for (const [k, v] of Object.entries(parts)) console.log(k.padEnd(20), v.i.length / 3, 'triangles');
