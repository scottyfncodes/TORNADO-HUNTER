// 2.43: the first storm teaches the hunt one thing at a time, on the line under the storm.
// Measured on 2.42 with a new player at phone size (a scripted player that steers at what it sees and does what the line and
// the big button say): in the first three seconds the line asked for BOOST, STAY ON IT and DRIVE FOR THE BEAM while BRAKE +
// STEER = DRIFT was called over it; herding (HADLEY IS NEXT: GET BETWEEN THEM) contradicted STAY ON IT from 14 s; a crosswind
// came at 8 s; and in WEAKEN nothing said how far off to stay, so it drove into the storm's arms and was wrecked in 10 s.
//
// A lesson is a line, the moment it belongs to, and what shows it has been learnt. Steps come one after another (the next
// waits for the last); a cue is a lesson that waits for its moment (the first circle on the ground, the first opening) and
// is said once. Each is shown at least `min` seconds and given up after `max`, so a player who already knows never waits on
// one. While a lesson is still to come, what it teaches is held back: no crosswind or lightning until the fight is learnt, and
// the TURRET waits for its own lesson. Pure: it reads the mission and keeps its own clock (tests/lesson.test.mjs).
// 2.49: the line itself now always says the one thing to do (Mission.coachLine: the step, the vehicle for it, how far), for
// everyone. What is left to teach is what that cannot say: how to drive, why the storm slows, how the guns and the gauge work.
const STEPS = [
  // 1 · CHASE
  { id: 'drive', step: 'chase', min: 2.5, max: 9, after: (m) => m.dist > m.ropeR,
    line: (m, t) => (t ? 'HOLD THE LEFT SIDE TO DRIVE · SLIDE TO STEER' : 'W TO DRIVE · A AND D TO STEER'),
    done: (m, L) => L.steered > 0.8 || L.driven > 2 },
  { id: 'speed', step: 'chase', min: 3.5, max: 3.5, after: (m) => m.dist > m.ropeR,
    line: () => 'IT IS AS FAST AS YOU · WRECKING THINGS SLOWS IT',
    done: () => true },
  // 3 · WEAKEN
  { id: 'fire', step: 'weaken', wheel: true, after: (m) => m.inRange, min: 2, max: 9,
    line: (m, t) => (t ? 'HOLD THE FIRE BUTTON · THE TURRET AIMS ITSELF' : 'HOLD SPACE TO FIRE · THE TURRET AIMS ITSELF'),
    done: (m, L) => L.held > 1 },
  { id: 'ring', step: 'weaken', wheel: true, after: (m) => m.inRange, min: 4, max: 12,
    line: (m) => (m.goIn ? green(m) : m.inReach ? 'TOO CLOSE · THE RING IS HOW FAR IT REACHES' : 'STAY OUT OF THE RING · UNTIL IT TURNS GREEN'),
    done: (m, L) => L.outside > 3 },
  { id: 'open', step: 'weaken', wheel: true, after: (m) => m.inRange, min: 3, max: 20,
    line: (m) => (m.goIn ? green(m) : m.inReach ? 'NOW GET OUT · IT CAN REACH YOU AGAIN' : 'DODGE ITS ATTACK · THEN ITS RING TURNS GREEN'),
    done: (m, L) => L.openFire > 0.4 },
  // 4 · DOROTHY
  { id: 'gauge', step: 'dorothy', min: 3, max: 8, after: (m) => m.dropped && !m.cine,
    line: () => 'TAP DEPLOY AS THE NEEDLE CROSSES THE GREEN',
    done: () => true },
];
// cues: said once, when their moment comes (and not before the step named in `after` is learnt)
const CUES = [
  { id: 'circle', step: 'chase', dur: 2.8, when: (m) => m.markedNear, line: () => 'MAGENTA CIRCLE: IT LANDS THERE · STEER CLEAR' },
  { id: 'turret', step: 'weaken', dur: 4, after: 'open', when: (m) => m.held && m.wheel, line: (m, t) => (t ? 'TURRET: YOU AIM, IT DRIVES · OPTIONAL' : 'F FOR THE TURRET: YOU AIM, IT DRIVES · OPTIONAL') },
];
// what waits for which lesson (Lesson.allows): the thing is held back until the lesson that teaches it has been learnt
const GATES = { crosswind: 'fire', lightning: 'fire', turret: 'turret' }; // (the turret is said first by its own cue)

export class Lesson {
  constructor() { this.i = 0; this.t = 0; this.learnt = new Set(); this.said = new Set(); this.cue = null; this.shownAt = -9; this.steered = 0; this.driven = 0; this.held = 0; this.outside = 0; this.openFire = 0; }
  get current() { return STEPS[this.i] || null; }
  get finished() { return this.i >= STEPS.length; }
  allows(what) { const need = GATES[what]; return !need || this.learnt.has(need); }
  // every step. f: what the mission sees this frame (Mission.lessonView). Whoever shows the line marks it: shownAt = f.time
  update(dt, f) {
    const s = this.current;
    if (f.steering) this.steered += dt;
    if (f.driving) this.driven += dt;
    if (f.holding) this.held += dt;
    if (f.step === 'weaken' && !f.inReach && f.inRange) this.outside += dt;
    if (f.holding && f.openT > 0 && f.inRange) this.openFire += dt;
    if (this.cue) { this.cue.left -= dt; if (this.cue.left <= 0) this.cue = null; }
    if (s && this.ready(s, f)) {
      if (f.time - this.shownAt < 0.25) this.t += dt; // its clock runs only while it is on the line
      if ((this.t >= s.min && s.done(f, this)) || this.t >= s.max) this.next();
    }
    // a step that belongs to a phase already gone is learnt by having got past it (a player who harpooned it before
    // the first lessons had their say has learnt to drive)
    while (this.current && PHASE_ORDER.indexOf(this.current.step) < PHASE_ORDER.indexOf(f.step)) this.next();
    if (!this.cue) for (const c of CUES) {
      if (this.said.has(c.id) || c.step !== f.step || (c.after && !this.learnt.has(c.after)) || !c.when(f)) continue;
      if (s && this.ready(s, f) && this.t < s.min) break; // a step still has the floor
      this.said.add(c.id); this.learnt.add(c.id); this.cue = { c, left: c.dur }; break;
    }
  }
  ready(s, f) { return s.step === f.step && (!s.wheel || f.wheel) && (!s.after || s.after(f)); }
  next() { const s = this.current; if (s) this.learnt.add(s.id); this.i++; this.t = 0; }
  // the line, if a lesson has the floor this frame (the mission ranks it under threats and seat changes)
  line(f, touch) {
    if (this.cue && this.cue.c.step === f.step) return this.cue.c.line(f, touch);
    const s = this.current; if (!s || !this.ready(s, f)) return '';
    return s.line(f, touch);
  }
}
const PHASE_ORDER = ['chase', 'hold', 'weaken', 'dorothy', 'kill'];
const green = (m) => (m.inReach ? 'EVERY ROUND COUNTS · POUR IT ON' : 'GREEN RING: IT IS OPEN · GO IN AND FIRE'); // 2.50: whatever is being taught, green says go
export const LESSON_STEPS = STEPS.map((s) => s.id);
