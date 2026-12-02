// 2.40: what the storm costs the plains, and what the hunt saved. Pure: no three.js, no DOM (tests/hunt.test.mjs).
// The hunt is scored on the damage it prevented, not on the storm it killed. Prevented against what? Against the same storm left
// alone: at the start of every fight the same brain (src/instinct.js), from the same place, heading and seed, on the same plains,
// is run with nobody chasing it for HUNT.life seconds (or as long as the hunt itself took, if that was longer). What it tears up
// there is the potential damage. What the storm you hunted actually tore up is counted the same way, by the same ledger, as it
// goes: actual damage. Prevented is the difference.
//   A kill early, out in the fields, prevents nearly all of it. A kill after it has been through a town prevents only what it
//   would have gone on to do. A storm herded off a town it was going for prevents the town. Letting it grow, or feed, never pays.
//   A wrecked truck leaves the storm running: from where it is, as it is, it is run on unopposed to the horizon, and that is added.
// The structures: every building in the towns and on the farms, and the poles of the highway's power line, each with a value
// (HUNT.value, $k) and, for a few, a name the town cannot do without (HUNT.critical). Trees, cattle, bales and cars are not counted.
import { HUNT, INSTINCT } from './config.js';
import { Mind, BOUND, glide, temperOf } from './instinct.js';
import { stream } from './daily.js';

const FARMS = ['Ostrander', 'Hale', 'Brandt', 'Kowalski', 'Pruitt', 'Vance', 'Lindqvist', 'Dorsey', 'Ames', 'Teague', 'Halvorsen', 'Rusk', 'Whitley', 'Novak', 'Garrity', 'Shaw'];
const CELL = 64;

// the counted structures, from the world's layout: [{ type, x, z, r }] (World.structures), the towns and the farms
export function assetsOf(list, towns, farms) {
  const T = Object.values(towns), out = [];
  for (const s of list) {
    const value = HUNT.value[s.type]; if (!value) continue;
    let cluster = null, kind = 'other', name = '';
    const t = T.find((q) => Math.abs(s.x - q.x) < 240 && Math.abs(s.z - q.z) < 200);
    if (t) { cluster = t.name; kind = 'town'; name = t.name; }
    else { const i = farms.findIndex((f) => Math.hypot(s.x - f.x, s.z - f.z) < 90); if (i >= 0) { name = `the ${FARMS[i % FARMS.length]} farm`; cluster = name; kind = 'farm'; } else if (s.type === 'pole') { cluster = 'line'; kind = 'line'; name = 'the power line'; } }
    out.push({ type: s.type, x: s.x, z: s.z, r: s.r, value, critical: HUNT.critical[s.type] ? `${name ? name + "'s " : ''}${HUNT.critical[s.type]}` : '', cluster: cluster || 'open', kind, i: out.length });
  }
  return out;
}

// which of them are still standing, and what has been lost: one per fight, and one per unopposed run
export class Ledger {
  constructor(assets) {
    this.assets = assets; this.down = new Uint8Array(assets.length); this.lost = 0; this.count = 0; this.grid = new Map(); this.maxR = 0;
    const C = new Map();
    for (const a of assets) {
      const k = Math.floor(a.x / CELL) + ',' + Math.floor(a.z / CELL); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(a); this.maxR = Math.max(this.maxR, a.r);
      if (!C.has(a.cluster)) C.set(a.cluster, { id: a.cluster, name: a.cluster === 'line' ? 'the power line' : a.cluster, kind: a.kind, total: 0, left: 0, sx: 0, sz: 0, x: 0, z: 0, n: 0, lost: 0 });
      const c = C.get(a.cluster); c.total += a.value; c.left += a.value; c.sx += a.x * a.value; c.sz += a.z * a.value; c.n++;
    }
    this.clusters = C; for (const c of C.values()) { c.x = c.sx / c.left; c.z = c.sz / c.left; }
    this.preyList = [...C.values()].filter((c) => c.kind === 'town' || c.kind === 'farm'); // what the storm hunts (the power line it only crosses)
  }
  // the storm's foot at (x, z), radius R: whatever it reaches is down. The same test as World.feed, so what you see go is what is counted
  sweep(x, z, R, out = []) {
    out.length = 0; const reach = R + this.maxR, x0 = Math.floor((x - reach) / CELL), x1 = Math.floor((x + reach) / CELL), z0 = Math.floor((z - reach) / CELL), z1 = Math.floor((z + reach) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const list = this.grid.get(i + ',' + j); if (!list) continue;
      for (const a of list) {
        if (this.down[a.i]) continue; const dx = a.x - x, dz = a.z - z, rr = R + a.r; if (dx * dx + dz * dz > rr * rr) continue;
        this.down[a.i] = 1; this.lost += a.value; this.count++; const c = this.clusters.get(a.cluster);
        c.left -= a.value; c.lost += a.value; c.sx -= a.x * a.value; c.sz -= a.z * a.value; if (c.left > 1e-6) { c.x = c.sx / c.left; c.z = c.sz / c.left; } else c.left = 0;
        out.push(a);
      }
    }
    return out;
  }
  prey() { return this.preyList; }
  get critical() { return this.assets.filter((a) => a.critical && this.down[a.i]); }
  // what a list of freshly downed structures was worth, place by place
  static byCluster(list) { const m = new Map(); for (const a of list) m.set(a.cluster, (m.get(a.cluster) || 0) + a.value); return m; }
}

// the storm's foot, as World.feed reads it (Storm.eatRadius): r0 x its thinness x 1.5, and 6 m
export const footOf = (def, thin = 1) => def.r0 * thin * 1.5 + 6;

// run a storm on with nobody hunting it. From the start of a fight (start: { x, z, heading }) for the potential damage, or from
// `resume` (an earlier run, carried on) or `from` (the storm you were hunting: { mind, body, ledger, t, thin, stage }) for the rest
// of it. Fixed steps of HUNT.dt; the same brain, the same body physics, the same ledger test as the fight.
export function simulate(o) {
  const def = o.def, dt = HUNT.dt, src = o.resume || o.from || null;
  const ledger = src ? src.ledger : new Ledger(o.assets);
  const rng = o.resume ? o.resume.rng : stream(o.seed >>> 0, 'juke');
  const mind = o.resume ? o.resume.mind : o.from ? o.from.mind.clone(rng) : new Mind({ temper: temperOf(def), rng, heading: o.start.heading, flow: o.flow });
  const b = src ? { ...src.body } : startBody(o.start, def, o.rematch);
  const thin = o.from ? o.from.thin : 1, stage = o.from ? o.from.stage : 0, R = footOf(def, thin);
  const run = def.run * (1 + (o.rematch || 0) * 0.1) * (1 + 0.06 * stage), track = src && src.track ? src.track : [[b.x, b.z]], none = [], got = [];
  let t = src ? src.t : 0, mark = 0;
  const me = { x: 0, z: 0, vx: 0, vz: 0, strength: o.from ? o.from.strength : 1 };
  while (t < o.until - 1e-9) {
    me.x = b.x; me.z = b.z; me.vx = b.vx; me.vz = b.vz;
    mind.step(dt, me, none, ledger.prey(), { think: true, bound: BOUND });
    b.moveX = mind.hx; b.moveZ = mind.hz; b.moveSpeed = run * mind.speed; glide(b, dt);
    if (ledger.sweep(b.x, b.z, R, got).length) for (const [id, v] of Ledger.byCluster(got)) mind.feed(id, v);
    t += dt; if ((mark += dt) >= 0.5) { mark = 0; track.push([Math.round(b.x), Math.round(b.z)]); }
  }
  return { ledger, mind, rng, body: b, t, track };
}

// the storm at the rolling start: already running, at its prowl, the way it is heading (Mission and simulate both start it so)
export function startBody(start, def, rematch = 0) {
  const v = def.run * (1 + rematch * 0.1) * INSTINCT.cruise, x = Math.cos(start.heading), z = Math.sin(start.heading);
  return { x: start.x, z: start.z, vx: x * v, vz: z * v, moveX: x, moveZ: z, moveSpeed: v };
}

// the measure of a hunt. base: the unopposed run (carried on to `horizon`); live: the fight's ledger (carried on unopposed after a
// wreck); time: how long the hunt took
export function report(base, live, time, horizon, projected = false) {
  const B = base.ledger, L = live, P = B.lost, A = L.lost;
  const inPath = B.assets.filter((a) => B.down[a.i]), saved = inPath.filter((a) => !L.down[a.i]);
  const crit = inPath.filter((a) => a.critical), critSaved = crit.filter((a) => !L.down[a.i]);
  const towns = [...L.clusters.values()].filter((c) => c.kind === 'town').map((c) => ({ name: c.name, lost: c.lost, would: B.clusters.get(c.id).lost, total: c.total }));
  return {
    potential: P, actual: A, prevented: Math.max(0, P - A), share: P > 0 ? Math.max(0, Math.min(1, (P - A) / P)) : A > 0 ? 0 : 1, // (nothing in its path: nothing to prevent, and nothing lost is all of it)
    structures: { inPath: inPath.length, saved: saved.length, lost: L.count },
    critical: { inPath: crit.length, saved: critSaved.length, lost: L.critical.map((a) => a.critical), kept: critSaved.map((a) => a.critical) },
    towns, time, horizon, projected,
  };
}

// money as the results screen says it: $840K, $3.4M
export function money(k) { const v = Math.max(0, k); return v >= 995 ? `$${(v / 1000).toFixed(v >= 9950 ? 0 : 1)}M` : `$${Math.round(v)}K`; }
