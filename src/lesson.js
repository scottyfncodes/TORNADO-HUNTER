// 2.43: the first storm teaches the hunt one thing at a time, on the line under the storm.
// Measured on 2.42 with a new player at phone size (a scripted player that steers at what it sees and does what the line and
// the big button say): in the first three seconds the line asked for BOOST, STAY ON IT and DRIVE FOR THE BEAM while BRAKE +
// STEER = DRIFT was called over it; herding (HADLEY IS NEXT: GET BETWEEN THEM) contradicted STAY ON IT from 14 s; a crosswind
// came at 8 s; and in WEAKEN nothing said how far off to stay, so it drove into the storm's arms and was wrecked in 10 s.
//
// A lesson is a line, the moment it belongs to, and what shows it has been learnt. Steps come one after another (the next
// waits for the last); a cue is a lesson that waits for its moment (the first circle on the ground, the first opening) and
// is said once. Each is shown at least `min` seconds and given up after `max`, so a player who already knows never waits on
// one. While a lesson is still to come, what it teaches is held back: the first pursuit has no crosswind or lightning, the
// line does not ask for herding or for the beam, and the TURRET waits for its own lesson. Pure: it reads the mission and
// keeps its own clock (tests/lesson.test.mjs).
const STEPS = [
  // 1 · CHASE
  { id: 'drive', step: 'chase', min: 2.5, max: 9,
    line: (m, t) => (t ? 'HOLD THE LEFT SIDE TO DRIVE · SLIDE TO STEER' : 'W TO DRIVE · A AND D TO STEER'),
    done: (m, L) => L.steered > 0.8 || L.driven > 2 },
  { id: 'close', step: 'chase', min: 3, max: 18,
    line: (m, t) => (m.boostReady ? (t ? 'TAP BOOST · IT TIRES ONLY WHILE YOU ARE NEAR' : 'SHIFT TO BOOST · IT TIRES ONLY WHILE YOU ARE NEAR') : (m.dist > 265 ? `CLOSE IN: ${Math.round((m.dist - 250) / 10) * 10} M · IT TIRES ONLY WHILE YOU ARE NEAR` : 'STAY THIS CLOSE · IT TIRES ONLY WHILE YOU ARE NEAR')),
    done: (m) => m.dist < 260 }, // (min: read for 3 s even when it is already close)
  { id: 'tire', step: 'chase', min: 5, max: 5,
    line: () => 'STAY ON IT · THE BIG BUTTON FILLS AS IT TIRES',
    done: () => true },
  // 2 · WEAKEN
  { id: 'fire', step: 'weaken', wheel: true, min: 2, max: 9,
    line: (m, t) => (t ? 'HOLD THE FIRE BUTTON · THE TURRET AIMS ITSELF' : 'HOLD SPACE TO FIRE · THE TURRET AIMS ITSELF'),
    done: (m, L) => L.held > 1 },
  { id: 'ring', step: 'weaken', wheel: true, min: 4, max: 14,
    line: (m) => (m.inReach ? 'TOO CLOSE · GET OUT OF THE RING: ITS REACH' : 'STAY OUTSIDE THE RING · THERE IT CAN ONLY THROW'),
    done: (m, L) => L.outside > 3 },
  { id: 'open', step: 'weaken', wheel: true, min: 3, max: 30,
    line: (m) => (m.openT > 0 ? 'IT IS OPEN: FIRE! · EVERY ROUND COUNTS NOW' : 'AFTER IT ATTACKS IT IS OPEN · THE BUTTON LIGHTS'),
    done: (m, L) => L.openFire > 0.4 },
  // the second seat, once the wheel is learnt: only after it has broken away and been run down again
  { id: 'turret', step: 'weaken', wheel: true, min: 5, max: 6, after: (m) => m.escaped && m.runDown,
    line: (m, t) => (t ? 'TURRET: YOU AIM, IT DRIVES · OPTIONAL' : 'F FOR THE TURRET: YOU AIM, IT DRIVES · OPTIONAL'),
    done: () => true },
  // 3 · RESTRAIN
  { id: 'posts', step: 'restrain', min: 4, max: 8,
    line: (m) => `DRIVE INTO A POST · HARPOON IT ON GREEN${m.anchorsLeft ? ` · ${m.anchorsLeft} LEFT` : ''}`,
    done: (m) => m.anchors && m.anchors.length > 0 },
  // 4 · DOROTHY
  { id: 'gauge', step: 'dorothy', min: 3, max: 8, after: (m) => m.dropped && !m.cine,
    line: () => 'TAP DEPLOY AS THE NEEDLE CROSSES THE GREEN',
    done: () => true },
];
// cues: said once, when their moment comes (and not before the step named in `after` is learnt)
const CUES = [
  { id: 'circle', step: 'chase', dur: 2.8, when: (m) => m.markedNear, line: () => 'MAGENTA CIRCLE: IT LANDS THERE · STEER CLEAR' },
  { id: 'beam', step: 'chase', dur: 3.5, after: 'tire', when: (m) => m.forecastOn && m.dist > m.zone, line: () => 'ITS NEXT TURN IS PAINTED AHEAD · CUT IT OFF' },
  { id: 'boost', step: 'chase', dur: 2.5, after: 'close', when: (m) => m.dist > 260 && m.boostReady, line: (m, t) => (t ? 'TAP BOOST TO CLOSE IN' : 'SHIFT TO BOOST · CLOSE IN') },
  { id: 'herd', step: 'chase', dur: 3.5, after: 'open', when: (m) => !!m.townNext, line: (m) => `${m.townNext} IS NEXT · GET BETWEEN THEM TO TURN IT` },
];
// what waits for which lesson (Lesson.allows): the thing is held back until the lesson that teaches it has been learnt
const GATES = { crosswind: 'tire', lightning: 'tire', beam: 'beam', herd: 'herd', turret: 'turret' }; // (the beam and herding are said first by their own cue)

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
    // a step that belongs to a phase already gone is learnt by having got past it (a player who ran it down before the
    // CLOSE lesson had its say has learnt to close)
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
const PHASE_ORDER = ['chase', 'weaken', 'restrain', 'dorothy', 'kill'];
export const LESSON_STEPS = STEPS.map((s) => s.id);
