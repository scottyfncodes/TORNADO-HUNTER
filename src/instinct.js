// 2.40: the living tornado. The weather is the physics; this is the animal deciding where it goes.
// Pure: no three.js, no DOM (tests/instinct.test.mjs). One brain runs every storm, and the unopposed baseline it is measured
// against (src/hunt.js) asks the same brain the same questions with nobody chasing it.
//
// What it knows. The land within INSTINCT.sensePrey: the towns and farms, and how much of each is still standing. The hunters
// within INSTINCT.senseHunters: where they are and how fast they are closing. A hunter that leaves its senses is remembered where
// it was last felt, for a few seconds, fading; never where it is now. It is not omniscient.
// What it wants. Two things at once: to feed (a town most, a farm when it is near or the storm is hungry) and to live (away from
// whatever is closing on it, the more so the weaker it gets). A hunter standing near a town guards it: the town tempts it less.
// How it chooses. Every INSTINCT.think s it weighs 24 headings: the prey along each, the danger along each, the course it is
// already on (persistence), the steering winds (the flow), the edge of the map, and a little noise (less in a predictable
// storm). A change of course of more than INSTINCT.turnMin is a decision: committed FEEL.forecastLead-ish seconds before it
// starts (the forecast paints it), and then it swings round at its agility, and no tighter than it can corner at its speed.
// Smaller corrections it drifts into.
// What it feels. Fear (the danger it is in now), hunger (it grows, feeding takes it away), boredom (a town it has fed on tempts it
// less for a while), and desperation: when the guns are on it and every good way out is blocked (or the edge of the map is
// behind it), it gets reckless: quicker to decide, quicker to turn, faster, noisier, and readier to dash past the guns for prey.
// Its temperament (TEMPER in config.js, a storm's own `temper`) sets how much each of those weighs: the dials, not the code,
// make one storm different from another.
import { TEMPER, INSTINCT as I, FEEL } from './config.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const TAU = Math.PI * 2;
export const BOUND = 1120; // m from the middle the storm keeps inside (it turns back in at once past it)
export const temperOf = (def) => ({ ...TEMPER, ...((def && def.temper) || {}) });
// a heading as the storm reads it: x = cos, z = sin (the rig reads its own the other way round)
export const dirOf = (a) => [Math.cos(a), Math.sin(a)];

// the body: how a storm's ground track follows the heading and speed it is given. Storm.update runs this for the funnel you
// chase and simulate() (src/hunt.js) for the one nobody chases, so the two move by the same physics
export function glide(b, dt, lim = 1440) {
  const k = Math.min(1, dt * 1.8);
  b.vx += (b.moveX * b.moveSpeed - b.vx) * k; b.vz += (b.moveZ * b.moveSpeed - b.vz) * k;
  b.x = clamp(b.x + (b.vx + (b.thrashX || 0)) * dt, -lim, lim); b.z = clamp(b.z + (b.vz + (b.thrashZ || 0)) * dt, -lim, lim);
}

export class Mind {
  // temper: the dials; rng: its own stream (the Daily Storm's juke stream); x, z, heading: where it starts and which way it runs;
  // flow: the heading the steering winds would carry it on
  constructor({ temper, def, rng, heading = 0, flow = -Math.PI / 4 }) {
    this.T = temper || temperOf(def); this.rng = rng || Math.random; this.flow = flow;
    this.h = this.goal = heading; this.hx = Math.cos(heading); this.hz = Math.sin(heading);
    this.pending = null; this.hold = 0; this.thinkT = I.firstThink; this.urgent = false; this.edgeCd = 0; this.t = 0;
    this.hunger = I.hunger[0]; this.desp = 0; this.startled = 0; this.fear = 0; this.speed = I.cruise; this.arousal = 0; this.wind = 1; this.windMax = 1; this.pursuit = false; this.flee = 0;
    this.focus = null; this.mood = 'roaming'; this.seen = new Map(); this.fed = new Map(); this.lastFed = -99;
    this.pulse = ((flow * 7.31) % TAU + TAU) % TAU; // the storm's own breathing: its energy waxes and wanes over a minute or so
    this.events = []; this.why = { prey: 0, danger: 0 }; // what the last decision weighed most (for the HUD and the tests)
  }
  // the atmosphere's energy now, 0..1: a storm in a strong phase is bolder about its prey
  get energy() { return 0.5 + 0.5 * Math.sin(this.t * TAU / 47 + this.pulse); }

  // something outside the storm sets its course (the grain elevator): it goes there and makes no decisions for `hold` s
  steer(ang, lead, hold = 0) { this.pending = { ang, t: lead }; this.hold = Math.max(this.hold, hold); }
  // it has just been torn open: it bolts. The next decision comes now, on short notice, with fear at its height
  startle() { this.startled = 1; this.pending = null; this.hold = 0; this.urgent = true; this.thinkT = 0; }
  // 2.41: the start of a band's pursuit, with `max` wind; and wind knocked out of it (cut off)
  rest(max) { this.windMax = max; this.wind = max; }
  blow(k) { this.wind = Math.max(0, this.wind - k); }
  breathe(k) { this.wind = Math.min(this.windMax, this.wind + k); } // 2.42: it hit you: it gets some wind back
  // it tore up `v` ($k) of `id`: hunger eases, and that place tempts it less for a while
  feed(id, v) { this.hunger = Math.max(0, this.hunger - v / I.hunger[2]); this.fed.set(id, this.t); this.lastFed = this.t; }

  // one step. me: where the storm is and how strong ({ x, z, vx, vz, strength 0..1 }); hunters: [{ id, x, z, vx, vz, w }] (its
  // senses decide which it feels); prey: [{ id, kind, x, z, left }] (src/hunt.js Ledger.prey); o.think: whether it is free to
  // choose (a chase, a bolt) or only carrying on (staggered, on the line); o.bound: the edge it keeps inside
  step(dt, me, hunters, prey, o = {}) {
    this.t += dt; this.events.length = 0; this.hold = Math.max(0, this.hold - dt); this.startled = Math.max(0, this.startled - dt / 6); this.edgeCd -= dt;
    for (const h of hunters) { const d = Math.hypot(h.x - me.x, h.z - me.z); if (d < I.senseHunters) this.seen.set(h.id, { x: h.x, z: h.z, vx: h.vx, vz: h.vz, w: h.w, at: this.t }); }
    const B = o.bound ?? BOUND, out = (Math.abs(me.x) > B && me.x * this.hx > 0) || (Math.abs(me.z) > B && me.z * this.hz > 0);
    if (o.think && out && this.edgeCd <= 0) { this.steer(Math.atan2(-me.z, -me.x) + (this.rng() - 0.5) * 1.2, 0.3); this.edgeCd = 2.5; } // the edge of the world: back in, at once
    if (this.pending) { this.pending.t -= dt; if (this.pending.t <= 0) { this.goal = this.pending.ang; this.pending = null; } }
    else if (o.think && this.hold <= 0 && ((this.thinkT -= dt) <= 0 || this.urgent)) { this.thinkT = I.think; this.decide(me, prey, B); this.urgent = false; }
    // it swings round at its agility (a little quicker when desperate), and no tighter than it can corner at the speed it is going
    // (INSTINCT.lateral): never a snap
    const rate = this.rate(Math.hypot(me.vx, me.vz)), d = wrap(this.goal - this.h);
    this.h = wrap(this.h + clamp(d, -rate * dt, rate * dt)); this.hx = Math.cos(this.h); this.hz = Math.sin(this.h);
    this.hunger = Math.min(1, this.hunger + I.hunger[1] * dt);
    // 2.41, the pursuit (o.pursuit: hunted and not yet run down): pressed, it sprints, up to INSTINCT.sprint of its run when fresh and
    // toward its run as its wind goes. Sprinting costs wind (all of it in T.stamina s flat out); left alone it gets it back
    this.pursuit = !!o.pursuit;
    if (this.pursuit) {
      // (2.42: with o.pressure, how hard the hunter is on it, 0..1, from the fight: that is what tires it, and nothing else does)
      const P = o.pressure, drain = P === undefined ? (this.flee > 0.15 ? this.flee / this.T.stamina : 0) : P > 0.02 || this.flee > 0.15 ? (P + I.sprintCost * this.flee) / (this.T.stamina * I.chaseStamina * (o.chase ?? 1)) : 0; // (sprinting away costs it too, less)
      this.wind = clamp(this.wind + (drain > 0 ? -drain : I.recover) * dt, 0, this.windMax);
      const run = P === undefined ? this.flee : Math.max(this.flee, Math.min(1, P * 1.4));
      const sprint = (I.sprint - 1) * this.wind * run; this.speed += (I.cruise + (1 - I.cruise) * Math.max(this.arousal, run) + sprint - this.speed) * Math.min(1, dt * I.arouseRate * 1.5);
    } else this.speed += ((I.cruise + (1 - I.cruise) * this.arousal) * (I.spent + (1 - I.spent) * this.wind) - this.speed) * Math.min(1, dt * I.arouseRate); // (run down, it is spent: slower until the band is torn off)
    return this;
  }

  // the hunters it knows of: felt now, or remembered where they were last felt
  threats(me) {
    const out = [], mem = I.memory[0] + (I.memory[1] - I.memory[0]) * this.T.preservation;
    for (const [id, s] of this.seen) {
      const age = this.t - s.at, k = age < 1e-6 ? 1 : Math.exp(-age / mem); if (k < 0.05) { this.seen.delete(id); continue; }
      const dx = s.x - me.x, dz = s.z - me.z, d = Math.hypot(dx, dz) || 1, prox = Math.pow(clamp(1 - d / I.senseHunters, 0, 1), 1.4); if (prox <= 0) continue;
      const closing = age < 1e-6 ? Math.max(0, -(dx * (s.vx - me.vx) + dz * (s.vz - me.vz)) / d) : 0; // only what it feels now is closing
      out.push({ a: Math.atan2(dz, dx), th: s.w * prox * (1 + 0.8 * Math.min(1.5, closing / 30)) * k, x: s.x, z: s.z, w: s.w * k, d });
    }
    return out;
  }

  decide(me, prey, B) {
    const T = this.T, S = clamp(me.strength ?? 1, 0, 1), now = this.t, th = this.threats(me), K = I.dirs;
    let threat = 0; for (const t of th) threat += t.th;
    // the prey it knows, and how hard each pulls: how much is left, how near, guarded or not, fed on lately or not
    const d0 = I.reach * (1.25 - 0.5 * T.opportunism), pulls = [];
    for (const c of prey) {
      if (c.left <= 0) continue; const d = Math.hypot(c.x - me.x, c.z - me.z); if (d > I.sensePrey) continue;
      let guard = 0; for (const t of th) guard += t.w * Math.max(0, 1 - Math.hypot(t.x - c.x, t.z - c.z) / I.guardR);
      const fedAt = this.fed.get(c.id), bored = fedAt === undefined ? 0 : Math.max(0, 1 - (now - fedAt) / I.boredom);
      let v = Math.pow(c.left / I.townValue, 0.6) * (1 - Math.min(0.9, guard * (1.25 - T.risk))) * (1 - 0.6 * bored) / (1 + Math.pow(d / d0, 1.3));
      if (c === this.focus) v *= 1 + 0.6 * T.persistence;
      pulls.push({ c, a: d < 25 ? this.goal : Math.atan2(c.z - me.z, c.x - me.x), v, d });
    }
    // how much each weighs now
    const Wp = (0.55 + 0.5 * T.aggression) * (0.6 + 0.8 * this.hunger) * (0.85 + 0.3 * this.energy);
    // (every storm can be turned: its temperament sets how much a hunter in the way counts, never whether it does)
    const Wd = I.danger * (0.45 + 0.55 * T.evasion) * (0.6 + 0.9 * T.preservation * (1 - S)) * (1 - 0.3 * T.aggression * S) * (1 - 0.5 * this.desp * T.risk) * (1 + 1.5 * this.startled);
    const Wc = 0.12 + 0.25 * T.persistence, noise = 0.015 + 0.07 * (1 - T.predictability) + 0.1 * this.desp;
    const preyAt = (a) => { let p = 0; for (const q of pulls) { const c = Math.cos(a - q.a); if (c > 0) p += q.v * c * c * c * c * c * c; } return p; };
    const dangerAt = (a) => { let g = 0; for (const t of th) { const c = Math.cos(a - t.a); if (c > 0) g += t.th * c * c; } return g; };
    const edgeAt = (a) => { const ex = me.x + Math.cos(a) * I.edge, ez = me.z + Math.sin(a) * I.edge; return 3 * (Math.max(0, Math.abs(ex) - B) + Math.max(0, Math.abs(ez) - B)) / I.edge; };
    const free = (a, n) => Wp * preyAt(a) + Wc * Math.cos(wrap(a - this.goal)) + I.flow * Math.cos(wrap(a - this.flow)) - edgeAt(a) + n;
    let best = -1e9, bestA = this.goal, bestFree = -1e9, preyBest = 0, preyA = this.goal, trapped = 0;
    for (let k = 0; k < K; k++) {
      const a = (k / K) * TAU, n = (this.rng() - 0.5) * 2 * noise, f = free(a, n), u = f - Wd * dangerAt(a), p = preyAt(a);
      if (u > best) { best = u; bestA = a; } if (f > bestFree) bestFree = f; if (p > preyBest) { preyBest = p; preyA = a; } if (edgeAt(a) > 0.3) trapped++;
    }
    const keep = free(this.goal, 0) - Wd * dangerAt(this.goal), diff = wrap(bestA - this.goal);
    // desperation: how much the guns cost it (the best it can do against the best it could do without them), the edge at its back,
    // and how weak it is, all scaled by how hard it is being pressed
    const press = Math.min(1, threat * 2), blocked = clamp((bestFree - best) / (0.15 + Math.abs(bestFree)), 0, 1), weak = 1 - S;
    const want = clamp(press * (blocked * (0.4 + 0.6 * weak) + 0.7 * trapped / K + 0.35 * weak * threat), 0, 1);
    this.desp += (want - this.desp) * Math.min(1, I.think * (want > this.desp ? 0.6 : 0.25));
    // the decision: a real change of course is committed early and painted; a small one it drifts into
    let chosen = this.goal;
    if (Math.abs(diff) > I.turnMin && best > keep + I.hysteresis) {
      const max = I.maxTurn[0] + (I.maxTurn[1] - I.maxTurn[0]) * this.desp, ang = wrap(this.goal + clamp(diff, -max, max));
      const lead = this.urgent ? 0.6 : Math.max(I.minLead, FEEL.forecastLead * (0.65 + 0.35 * T.predictability) * (1 - 0.3 * this.desp));
      this.pending = { ang, t: lead }; chosen = ang; this.events.push({ kind: 'turn', ang, lead });
      if (this.pursuit && this.flee > 0.15) this.blow(I.turnCost * Math.abs(wrap(ang - this.h))); // (2.41: hard turns cost a running storm its wind)
    } else if (Math.abs(diff) > 0.02 && Math.abs(diff) <= I.turnMin) { this.goal = wrap(this.goal + clamp(diff, -0.06, 0.06)); chosen = this.goal; }
    // what it is going for: the prey that pulls hardest along the course it chose. Giving one up because of the guns is news
    let top = null, tv = 0; for (const q of pulls) { const c = Math.cos(chosen - q.a), s = c > 0 ? q.v * Math.pow(c, 6) : 0; if (s > tv) { tv = s; top = q; } }
    const next = tv > 0.02 ? top.c : null, old = this.focus;
    if (next !== old) {
      const fedOn = this.fed.get(old && old.id), sated = fedOn !== undefined && now - fedOn < I.boredom; // (moving on from a town it has just fed on is boredom, not you)
      if (old && old.left > 0.4 * old.total && !sated) {
        const q = pulls.find((x) => x.c === old);
        if (q && Wd * dangerAt(q.a) + 0.04 > 0.35 * Wp * q.v && threat > 0.08) this.events.push({ kind: 'abandon', c: old }); // the guns, not the prey running out
      }
      if (next) this.events.push({ kind: 'focus', c: next }); this.focus = next;
    }
    // how it feels, for anyone watching: fear now, and the mood the HUD and the crew read
    this.fear = clamp(threat * (0.4 + 0.6 * Wd), 0, 1);
    const near = th.reduce((a, t) => (!a || t.d < a.d ? t : a), null), away = !!near && Math.cos(wrap(chosen - near.a)) < -0.2;
    const pounce = this.focus && Math.hypot(this.focus.x - me.x, this.focus.z - me.z) < 300 && this.hunger > 0.4 ? 0.5 * T.aggression : 0;
    // fear quickens it only as it gets away (bearing down on a town with you beside it, it does not hurry because of you), and only
    // once you are close (a truck still a long way behind it does not set it running)
    const fleeK = near ? clamp(0.5 - Math.cos(wrap(chosen - near.a)), 0, 1) : 0;
    // (2.41: hunted and not yet run down, it runs flat out at much less fear: the pursuit is a sprint)
    const f0 = this.pursuit ? 0.05 : I.fearRun, f1 = this.pursuit ? 0.6 : 1;
    this.flee = this.pursuit ? Math.max(clamp((this.fear - f0) / (f1 - f0), 0, 1) * fleeK, this.desp) : 0; // running from you: what sprints, and what tires it
    this.arousal = Math.max(clamp((this.fear - I.fearRun) / (1 - I.fearRun), 0, 1) * fleeK, this.flee, this.desp, pounce, this.startled);
    const mood = this.desp > 0.55 ? 'cornered' : this.fear > 0.35 && away ? 'fleeing' : threat > 0.1 && preyBest > 0.05 && Math.abs(wrap(chosen - preyA)) > 0.5 ? 'evading'
      : this.focus ? (now - this.lastFed < 1.5 ? 'feeding' : 'hunting') : 'roaming';
    if (mood !== this.mood) { this.events.push({ kind: 'mood', mood, was: this.mood }); this.mood = mood; }
    this.why.prey = Wp * preyAt(chosen); this.why.danger = Wd * dangerAt(chosen); this.why.threat = threat;
  }

  // how fast it can swing round, rad/s, going at v m/s
  rate(v) { return Math.min(this.T.agility * (1 + 0.5 * this.desp), I.lateral * (1 + 0.3 * this.desp) / Math.max(v, 12)); }
  // the forecast: where it will be over the next `secs` s if it turns onto `ang` after `lead` s (the swing included), at `sp` m/s
  path(x, z, ang, lead, secs, sp, n = 20) {
    const pts = [[x, z]], dt = secs / n, rate = this.rate(sp); let h = this.h;
    for (let i = 1; i <= n; i++) { const g = i * dt <= lead ? this.goal : ang, d = wrap(g - h); h += clamp(d, -rate * dt, rate * dt); x += Math.cos(h) * sp * dt; z += Math.sin(h) * sp * dt; pts.push([x, z]); }
    return pts;
  }

  // the same storm, from here on, with a stream of its own (the projection after a wreck: src/hunt.js)
  clone(rng) {
    const m = new Mind({ temper: this.T, rng, heading: this.h, flow: this.flow });
    for (const k of ['goal', 'hold', 'thinkT', 'edgeCd', 't', 'hunger', 'desp', 'startled', 'fear', 'speed', 'arousal', 'mood', 'lastFed', 'pulse', 'wind', 'windMax']) m[k] = this[k];
    m.pending = this.pending && { ...this.pending }; m.fed = new Map(this.fed); m.focus = this.focus; return m;
  }
}
