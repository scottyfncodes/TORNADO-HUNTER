// 2.35: the ground up close. A small detail texture made at load (no download): four patterns that tile, one to a channel,
//   R stubble: cut straw lying every way over dry earth
//   G grass:   clumps and blades
//   B soil:    clods with dark cracks and a few small stones
//   A gravel:  packed stones with dark joints
// src/world.js mixes them by a material mask baked from the same field map as the ground's colour, and fades them out with
// distance, so they add texture where the eye is (round the truck) and nothing at range. Each pattern averages 0.5, so
// mipmapping it toward the horizon tends to "no change", never to a darker or lighter ground. Pure: tested under Node.

// a seeded generator (mulberry32)
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// value noise that wraps every `cells` cells over a size-pixel tile, summed over octaves: 0..1
function fbm(size, rnd, octaves) {
  const out = new Float32Array(size * size); let total = 0;
  for (const [cells, amp] of octaves) {
    const lat = new Float32Array(cells * cells); for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * cells, fy = y / size * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
      let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = lat[y0 * cells + x0], b = lat[y0 * cells + x1], c = lat[y1 * cells + x0], d = lat[y1 * cells + x1];
      out[y * size + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
    }
    total += amp;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

// cells on a wrapping grid, one jittered point each: for every pixel the nearest two distances (in pixels) and the nearest cell
function worley(size, cells, rnd) {
  const step = size / cells, W = cells + 2, px = new Float32Array(W * W), py = new Float32Array(W * W), pk = new Int32Array(W * W);
  const base = new Float32Array(cells * cells * 2); for (let i = 0; i < cells * cells; i++) { base[i * 2] = 0.1 + 0.8 * rnd(); base[i * 2 + 1] = 0.1 + 0.8 * rnd(); }
  // the points with a one-cell border copied round from the other side, so the search below never wraps
  for (let gy = -1; gy <= cells; gy++) for (let gx = -1; gx <= cells; gx++) {
    const wx = (gx + cells) % cells, wy = (gy + cells) % cells, k = wy * cells + wx, j = (gy + 1) * W + gx + 1;
    px[j] = (gx + base[k * 2]) * step; py[j] = (gy + base[k * 2 + 1]) * step; pk[j] = k;
  }
  const f1 = new Float32Array(size * size), f2 = new Float32Array(size * size), id = new Int32Array(size * size);
  for (let y = 0; y < size; y++) { const cy = Math.floor(y / step) + 1;
    for (let x = 0; x < size; x++) { const cx = Math.floor(x / step) + 1; let d1 = 1e9, d2 = 1e9, best = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { // (points sit within 0.1..0.9 of their cell: the 3x3 round a pixel holds its nearest two)
        const j = (cy + oy) * W + cx + ox, dx = px[j] - x, dy = py[j] - y, d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; best = pk[j]; } else if (d < d2) d2 = d;
      }
      const i = y * size + x; f1[i] = Math.sqrt(d1); f2[i] = Math.sqrt(d2); id[i] = best;
    }
  }
  return { f1, f2, id, step };
}

// short strokes stamped into a wrapping field: (x, y) centre, angle, length and width in pixels, value 0..1
function strokes(field, size, list) {
  for (const [cx, cy, a, len, w, v] of list) {
    const dx = Math.cos(a), dy = Math.sin(a), r = w / 2;
    for (let t = -len / 2; t <= len / 2; t += 0.5) {
      const px = cx + dx * t, py = cy + dy * t;
      for (let oy = Math.floor(py - r); oy <= Math.ceil(py + r); oy++) for (let ox = Math.floor(px - r); ox <= Math.ceil(px + r); ox++) {
        if ((ox + 0.5 - px) ** 2 + (oy + 0.5 - py) ** 2 > r * r + 0.25) continue;
        field[(((oy % size) + size) % size) * size + (((ox % size) + size) % size)] = v;
      }
    }
  }
}

// set a pattern's mean to 0.5 and its spread to `sd`, clamped to 0..1
function normalise(f, sd) {
  let m = 0; for (const v of f) m += v; m /= f.length;
  let s = 0; for (const v of f) s += (v - m) ** 2; s = Math.sqrt(s / f.length) || 1;
  for (let i = 0; i < f.length; i++) f[i] = 0.5 + (f[i] - m) / s * sd;
  // clamping can move the mean (bright straw clips more than dark earth): re-centre until it holds at 0.5
  for (let k = 0, shift = 0; k < 4; k++) { let mm = 0; for (const v of f) mm += Math.min(1, Math.max(0, v + shift)); shift += 0.5 - mm / f.length; if (k === 3) for (let i = 0; i < f.length; i++) f[i] = Math.min(1, Math.max(0, f[i] + shift)); }
  return f;
}

// one pattern (0 stubble, 1 grass, 2 soil, 3 gravel): each from its own seed, so they can be made one at a time
export function detailPattern(which, size = 512, seed = 2035) {
  const rnd = seeded(seed + which * 7919), n = size * size, s = size / 512; // feature sizes are set for 512 and scale with the tile
  if (which === 0) {
  // stubble: dark earth between, mottled, and cut straw lying every way, each piece with a shadow on one side
  const stub = fbm(size, rnd, [[16, 1], [64, 0.6]]); for (let i = 0; i < n; i++) stub[i] = 0.3 + 0.16 * stub[i];
  const straws = []; for (let i = 0, k = Math.round(2600 * s * s); i < k; i++) { const x = rnd() * size, y = rnd() * size, a = rnd() * Math.PI, len = (7 + rnd() * 13) * s, w = (1.4 + rnd() * 1.2) * s; straws.push([x + 1.2 * s, y + 1.2 * s, a, len, w, 0.12], [x, y, a, len, w, 0.7 + 0.28 * rnd()]); }
  strokes(stub, size, straws);
  return normalise(stub, 0.2);
  }
  if (which === 1) {

  // grass: clumps (soft light and dark patches) and blades over them
  const grass = fbm(size, rnd, [[8, 1], [24, 0.8], [64, 0.5]]); for (let i = 0; i < n; i++) grass[i] = 0.25 + 0.5 * grass[i];
  const blades = []; for (let i = 0, k = Math.round(5200 * s * s); i < k; i++) { const lit = rnd() < 0.55; blades.push([rnd() * size, rnd() * size, -Math.PI / 2 + (rnd() - 0.5) * 1.1, (4 + rnd() * 6) * s, (1 + rnd() * 0.8) * s, lit ? 0.62 + 0.3 * rnd() : 0.08 + 0.18 * rnd()]); }
  strokes(grass, size, blades);
  return normalise(grass, 0.18);
  }
  if (which === 2) {

  // soil: lumpy clods lit from one side (the slope of the distance field), cracks where the earth has dried, a few pale stones
  const cc = Math.max(4, Math.round(26 * s)), cl = worley(size, cc, rnd), soil = new Float32Array(n), lump = fbm(size, rnd, [[16, 1], [48, 0.7]]), dry = fbm(size, rnd, [[6, 1], [12, 0.5]]);
  const tone = Float32Array.from({ length: cc * cc }, () => rnd());
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, l = cl.f1[y * size + ((x + size - 1) % size)] - cl.f1[y * size + ((x + 1) % size)] + cl.f1[((y + size - 1) % size) * size + x] - cl.f1[((y + 1) % size) * size + x];
    const crack = dry[i] > 0.55 && cl.f2[i] - cl.f1[i] < 1.3 * s ? 0.55 : 1;
    soil[i] = (0.42 + 0.12 * tone[cl.id[i]] + 0.06 * l / s + 0.3 * lump[i]) * crack;
  }
  const pebbles = []; for (let i = 0, k = Math.round(220 * s * s); i < k; i++) pebbles.push([rnd() * size, rnd() * size, 0, (1 + rnd() * 2) * s, (2.4 + rnd() * 2) * s, 0.8 + 0.2 * rnd()]);
  strokes(soil, size, pebbles);
  return normalise(soil, 0.2);
  }
  // gravel: stones of every shade, packed, with dark joints
  const gc = Math.max(8, Math.round(78 * s)), gv = worley(size, gc, rnd), gravel = new Float32Array(n), shade2 = fbm(size, rnd, [[16, 1], [48, 0.5]]);
  const stone = Float32Array.from({ length: gc * gc }, () => rnd());
  for (let i = 0; i < n; i++) { const e = gv.f2[i] - gv.f1[i], v = 0.38 + 0.5 * stone[gv.id[i]]; gravel[i] = v * (0.75 + 0.25 * (1 - gv.f1[i] / gv.step)) * (0.85 + 0.3 * shade2[i]) * (e < 0.9 * s ? 0.62 : 1); } // (soft joints: loose gravel, not cobbles)

  return normalise(gravel, 0.2);
}
export const detailPatterns = (size = 512, seed = 2035) => [0, 1, 2, 3].map((i) => detailPattern(i, size, seed));
// a pattern into its channel of an RGBA texel array
export function pack(out, which, f) { for (let i = 0; i < f.length; i++) out[i * 4 + which] = Math.round(f[i] * 255); return out; }

// the four patterns as one RGBA texel array, for a THREE.DataTexture
export function detailAtlas(size = 512, seed = 2035) { const out = new Uint8Array(size * size * 4); for (let c = 0; c < 4; c++) pack(out, c, detailPattern(c, size, seed)); return out; }

// what each field crop stands on and how tall it grows (src/world.js CROPS, by index): [stubble, grass, soil, gravel], height
// (a share of the standing crop's full metre; 0: nothing stands, the field is bare)
export const CROP_GROUND = [
  [[1, 0, 0, 0], 1.0],      // wheat
  [[1, 0, 0, 0], 0.9],      // ripe wheat, paler
  [[1, 0, 0, 0], 1.1],      // wheat
  [[0.8, 0, 0.2, 0], 0.45], // cut straw: short
  [[0, 1, 0, 0], 0.42],     // pasture
  [[0, 0.55, 0.45, 0], 0.7],// a young row crop, earth between the rows
  [[0, 0, 1, 0], 0],        // ploughed: bare earth, nothing standing
  [[1, 0, 0, 0], 1.2],      // wheat, tall and bright
  [[0, 1, 0, 0], 0.5],      // pasture
  [[1, 0, 0, 0], 1.0],      // wheat
];
