// 2.37: windbreaks. On the Great Plains a farmstead's windbreak is most often an L on its north-west side, against the winter
// wind: rows of trees, red cedar the standard evergreen, deciduous trees beside it. Here each farm gets one: two rows 6 m apart,
// cedars outside and the deciduous row (the oak model) inside, the inner row 50 m out, trees about 6 m apart in the row so the
// crowns close. Each arm has a lane, at least 16 m clear between the trunks, where a farm track goes through; an arm stops 24 m
// short of any road (clear of the fence rails, the line poles and every set piece) and never stands on a building.
//
// The trees are ordinary trees (src/world.js kits 'pine' and 'oak'): the same collisions (solid below 13 m/s, smashed above it),
// shadows, wind, levels of detail and appetite of the storm. What is new is that the game knows the rows as rows: each belt is
// kept as runs of trees between its openings, and beltDetour tells anything driving itself (the convoy, the autodrive) when its
// way is blocked by one and which opening to take: a lane, or the open end of the row.
//
// Pure: no three.js, no DOM (tests/windbreaks.test.mjs). North is -z and west -x (src/config.js WORLD.north).

export const BELT = {
  inner: 50,     // m from the farm's middle to the inner row
  rowGap: 6,     // between the two rows
  spacing: 6,    // between trees in a row (crowns about 6 m across: they close)
  jitter: 0.7,   // m a tree may stand off its mark, along and across
  armEast: 62,   // the north arm runs from the corner to this far east of the farm
  armSouth: 58,  // the west arm, to this far south
  lane: 16,      // m clear between the trunks (their collision circles) in a lane
  road: 24,      // m from a road's centre line, at least
  highway: 28,   // from the highway's
  building: 10,  // from anything solid
  seed: 20261130,
};

const R_OF = { oak: 1.0, pine: 0.8 }; // the kits' collision radii (src/world.js KIT)

// a point along the belt's centre line, s metres from the east end of the north arm, and the way out (away from the farm)
function along(b, s) {
  const [P0, P1, P2] = b.pts, L0 = b.len0;
  if (s <= L0) { const t = s / L0; return { x: P0.x + (P1.x - P0.x) * t, z: P0.z + (P1.z - P0.z) * t, ox: b.n.x, oz: b.n.z, dx: (P1.x - P0.x) / L0, dz: (P1.z - P0.z) / L0 }; }
  const L1 = b.len - L0, t = (s - L0) / L1;
  return { x: P1.x + (P2.x - P1.x) * t, z: P1.z + (P2.z - P1.z) * t, ox: b.w.x, oz: b.w.z, dx: (P2.x - P1.x) / L1, dz: (P2.z - P1.z) / L1 };
}

// the belts for these farms. opt: { north, rng, gridDist, hwDist, nearTown(x, z, d), inWorld(x, z), solids: [{ x, z, r }] }
export function planBelts(farms, opt) {
  const n = opt.north, w = { x: n.z, z: -n.x }, e = { x: -w.x, z: -w.z }, s = { x: -n.x, z: -n.z }, R = opt.rng, B = BELT, trees = [], belts = [];
  const c = B.inner + B.rowGap / 2; // the centre line, between the rows
  farms.forEach((f, k) => {
    const P0 = { x: f.x + n.x * c + e.x * B.armEast, z: f.z + n.z * c + e.z * B.armEast }, P1 = { x: f.x + n.x * c + w.x * c, z: f.z + n.z * c + w.z * c }, P2 = { x: f.x + w.x * c + s.x * B.armSouth, z: f.z + w.z * c + s.z * B.armSouth };
    const len0 = Math.hypot(P1.x - P0.x, P1.z - P0.z), b = { farm: k, pts: [P0, P1, P2], len0, len: len0 + Math.hypot(P2.x - P1.x, P2.z - P1.z), n, w, comps: [], lanes: [] };
    // a lane in each arm, where a track would run out from the farm: straight out north from the yard, west from beside it
    b.lanes.push(B.armEast + (R() - 0.5) * 6, len0 + c + 12 + (R() - 0.5) * 16);
    const kept = [];
    for (let st = 2; st <= b.len - 1; st += B.spacing) {
      for (const [row, type] of [[-1, 'oak'], [1, 'pine']]) {
        const ss = st + (row > 0 ? B.spacing / 2 : 0) + (R() - 0.5) * 2 * B.jitter; if (ss > b.len) continue; // the rows staggered
        const a = along(b, ss), off = row * B.rowGap / 2 + (R() - 0.5) * 2 * B.jitter, x = a.x + a.ox * off, z = a.z + a.oz * off, r = R_OF[type];
        const scale = type === 'pine' ? 0.82 + R() * 0.16 : 0.9 + R() * 0.2, rot = R() * Math.PI * 2;
        if (b.lanes.some((l) => Math.abs(ss - l) < B.lane / 2 + r + B.jitter)) continue;                         // the lane
        if (opt.gridDist(x) < B.road || opt.gridDist(z) < B.road || opt.hwDist(x, z) < B.highway) continue;       // the roads
        if (!opt.inWorld(x, z) || opt.nearTown(x, z, 190)) continue;
        if (opt.solids.some((q) => Math.hypot(q.x - x, q.z - z) < B.building + q.r)) continue;                    // buildings, other farms
        if (kept.some((q) => Math.hypot(q.x - x, q.z - z) < 3.2)) continue;                                       // the corner, where the arms overlap
        kept.push({ type, x, z, rot, scale, belt: belts.length, s: ss });
      }
    }
    if (kept.length < 8) return; // no room: no belt
    // the runs: trees in order along the belt, broken wherever there is more than a tree and a half of nothing (a lane, a road)
    kept.sort((p, q) => p.s - q.s); let run = null;
    for (const t of kept) { if (!run || t.s - run.b > B.spacing * 1.6) { run = { a: t.s, b: t.s, trees: [] }; b.comps.push(run); } run.b = t.s; run.trees.push(t); t.comp = b.comps.length - 1; }
    b.comps.forEach((cp, i) => {
      // its line (one piece, or two round the corner), reaching half a tree past the end trees
      const a = Math.max(0, cp.a - 3), z = Math.min(b.len, cp.b + 3), pts = [along(b, a)]; if (a < len0 && z > len0) pts.push(along(b, len0)); pts.push(along(b, z));
      cp.segs = []; for (let j = 1; j < pts.length; j++) cp.segs.push([pts[j - 1].x, pts[j - 1].z, pts[j].x, pts[j].z]);
      // its two ways round: the middle of the gap to the next run, or 9 m past a free end
      const end = (sAt, toward) => { const nb = b.comps[i + toward]; const sx = nb ? (toward < 0 ? (nb.b + cp.a) / 2 : (cp.b + nb.a) / 2) : sAt + toward * 9;
        const cl = Math.max(0, Math.min(b.len, sx)), p = along(b, cl), over = sx - cl; return { x: p.x + p.dx * over, z: p.z + p.dz * over, lane: !!nb }; };
      cp.ends = [end(cp.a, -1), end(cp.b, 1)];
    });
    const xs = kept.map((t) => t.x), zs = kept.map((t) => t.z); b.box = [Math.min(...xs) - 12, Math.min(...zs) - 12, Math.max(...xs) + 12, Math.max(...zs) + 12];
    for (const t of kept) trees.push(t); belts.push(b);
  });
  return { trees, belts };
}

// do the segments a-b and c-d cross? and where along a-b (0..1)
function cross(ax, az, bx, bz, cx, cz, dx, dz) {
  const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) return -1;
  const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
}

// driving from (x, z) toward (tx, tz): if a standing run of a belt is in the way, the opening to make for (a lane, or round an
// end), else null. `standing(run)` says whether a run is still a wall (the storm may have torn it up); `prev` is the opening
// chosen last time, kept while it still serves, so a driver never dithers between two
export function beltDetour(belts, x, z, tx, tz, standing = () => true, prev = null) {
  if (!belts || !belts.length) return null;
  const lo = [Math.min(x, tx), Math.min(z, tz)], hi = [Math.max(x, tx), Math.max(z, tz)]; let best = null, bt = 2;
  for (const b of belts) {
    if (b.box[2] < lo[0] || b.box[0] > hi[0] || b.box[3] < lo[1] || b.box[1] > hi[1]) continue;
    for (const cp of b.comps) { if (!standing(cp)) continue; for (const sg of cp.segs) { const t = cross(x, z, tx, tz, sg[0], sg[1], sg[2], sg[3]); if (t >= 0 && t < bt) { bt = t; best = cp; } } }
  }
  if (!best) return null;
  if (prev && best.ends.includes(prev)) return prev;
  const cost = (p) => Math.hypot(p.x - x, p.z - z) + Math.hypot(tx - p.x, tz - p.z);
  return cost(best.ends[0]) <= cost(best.ends[1]) ? best.ends[0] : best.ends[1];
}

// how far a point is from the nearest belt's centre line, and whether it is in a lane (for the ground under them)
export function beltBand(belts, x, z) {
  let d = Infinity, lane = false;
  for (const b of belts) {
    if (x < b.box[0] || x > b.box[2] || z < b.box[1] || z > b.box[3]) continue;
    const [P0, P1, P2] = b.pts;
    for (const [A, Bp, s0] of [[P0, P1, 0], [P1, P2, b.len0]]) {
      const vx = Bp.x - A.x, vz = Bp.z - A.z, L = Math.hypot(vx, vz), t = Math.max(0, Math.min(1, ((x - A.x) * vx + (z - A.z) * vz) / (L * L))), dd = Math.hypot(A.x + vx * t - x, A.z + vz * t - z);
      if (dd < d) { d = dd; const sAt = s0 + t * L; lane = b.lanes.some((l) => Math.abs(sAt - l) < BELT.lane / 2); }
    }
  }
  return { d, lane };
}
