// 2.43: the first storm teaches one thing at a time (src/lesson.js). The lessons come in order, each holds the line long
// enough to be read and gives way once it is learnt (or after its time), and what a lesson teaches is held back until then.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Lesson, LESSON_STEPS } from '../src/lesson.js';

const view = (o = {}) => ({ step: 'chase', dist: 330, ropeR: 133, role: 'rig', need: 'rig', slowed: false, inReach: false, inRange: false, openT: 0, wheel: true, held: false, dropped: false, cine: false, markedNear: false, steering: false, driving: false, holding: false, time: 0, ...o });
// run the lesson as the HUD does: read the line (that is what marks it shown), then step
let clock = 0;
const run = (L, f, secs, dt = 1 / 30) => { const lines = []; for (let t = 0; t < secs; t += dt) { clock += dt; f.time = clock; const l = L.line(f, true); if (l) L.shownAt = clock; lines.push(l); L.update(dt, f); } return lines; };

test('the chase is taught in order: drive, then why it can be caught; then the line says what to do itself', () => {
  const L = new Lesson();
  assert.equal(L.current.id, 'drive');
  assert.match(run(L, view(), 1)[0], /HOLD THE LEFT SIDE TO DRIVE/);
  run(L, view({ steering: true }), 2); assert.equal(L.current.id, 'speed', 'steering for 0.8 s and the line up for its 2.5 s: learnt');
  assert.match(L.line(view(), true), /AS FAST AS YOU.*SLOWS IT/);
  run(L, view(), 3.6); assert.equal(L.current.id, 'fire', 'the chase is learnt');
  assert.equal(L.line(view(), true), '', 'and the line is the mission\'s again');
});

test('in range of the harpoon, no lesson is in the way of saying so', () => {
  const L = new Lesson(); assert.equal(L.line(view({ dist: 120 }), true), '');
});

test('the drive lesson is learnt by driving (holding the stick) or by steering', () => {
  const L = new Lesson(); run(L, view({ driving: true }), 2.6); assert.equal(L.current.id, 'speed');
});

test('a lesson holds the line for its minimum, and gives way after its maximum', () => {
  const L = new Lesson();
  run(L, view({ steering: true }), 1); assert.equal(L.current.id, 'drive', 'learnt at once, but read for 2.5 s first');
  const M = new Lesson(); run(M, view(), 9.2); assert.equal(M.current.id, 'speed', 'never learnt: given up after 9 s');
});

test('time only counts while the lesson is on the line', () => {
  const L = new Lesson(), f = view();
  for (let i = 0; i < 600; i++) { f.time = (clock += 1 / 30); L.update(1 / 30, f); } // nobody read it: a threat had the line
  assert.equal(L.current.id, 'drive');
});

const held = (o) => view({ step: 'weaken', held: true, dist: 220, inRange: true, ...o });
test('weaken: hold FIRE, stay outside the ring, fire into the opening, then the turret; what a lesson teaches waits for it', () => {
  const L = new Lesson();
  for (const k of ['crosswind', 'lightning', 'turret']) assert.equal(L.allows(k), false, k);
  assert.equal(L.allows('anything else'), true);
  assert.equal(L.line(held({ wheel: false }), true), '', 'not in the rig: first the switch');
  L.update(1 / 30, held({ inRange: false })); assert.equal(L.line(held({ inRange: false }), true), '', 'out of range: first the way back, which the line says itself');
  L.update(1 / 30, held()); assert.match(L.line(held(), true), /HOLD THE FIRE BUTTON/);
  run(L, held({ holding: true }), 2.1); assert.equal(L.current.id, 'ring'); assert.ok(L.allows('crosswind') && L.allows('lightning'), 'the guns learnt: its hazards come in');
  assert.match(L.line(held({ inReach: true, dist: 120 }), true), /TOO CLOSE/);
  run(L, held({ inReach: true, dist: 120 }), 5); assert.equal(L.current.id, 'ring', 'inside its reach it is not learnt');
  run(L, held(), 3.1); assert.equal(L.current.id, 'open'); assert.equal(L.allows('turret'), false);
  const lines = run(L, held({ holding: true, openT: 1 }), 3.2); assert.equal(L.current.id, 'gauge');
  assert.ok(lines.concat(run(L, held(), 0.2)).some((l) => /TURRET/.test(l)) && L.allows('turret'), 'said first, then the button is there');
});

test('a cue is said once, when its moment comes, and never over a step that still has the floor', () => {
  const L = new Lesson();
  run(L, view({ markedNear: true }), 1); assert.equal(L.cue, null, 'the drive lesson has its 2.5 s first');
  const lines = run(L, view({ markedNear: true }), 2); assert.ok(lines.some((l) => /MAGENTA CIRCLE/.test(l)));
  run(L, view(), 3); run(L, view({ markedNear: true }), 3);
  assert.equal(L.said.has('circle'), true); assert.equal(L.cue, null, 'not twice');
});

test('a step got past is a lesson learnt: no lesson is left behind in the wrong step', () => {
  const L = new Lesson();
  L.update(1 / 30, view({ step: 'hold' })); assert.equal(L.current.id, 'fire'); assert.equal(L.line(view({ step: 'hold' }), true), '');
  L.update(1 / 30, view({ step: 'dorothy' })); assert.equal(L.current.id, 'gauge');
  assert.equal(L.line(view({ step: 'dorothy' }), true), '', 'the gauge lesson waits for DOROTHY to be down');
  assert.match(L.line(view({ step: 'dorothy', dropped: true }), true), /NEEDLE/);
  assert.deepEqual(LESSON_STEPS, ['drive', 'speed', 'fire', 'ring', 'open', 'gauge']);
});

test('2.50: whatever lesson is on the line, a green ring says go in', () => {
  const L = new Lesson(); L.update(1 / 30, held()); L.line(held(), true); run(L, held({ holding: true }), 2.1); assert.equal(L.current.id, 'ring');
  assert.match(L.line(held(), true), /STAY OUT OF THE RING/); assert.match(L.line(held({ goIn: true }), true), /GO IN AND FIRE/); assert.match(L.line(held({ goIn: true, inReach: true }), true), /POUR IT ON/);
  run(L, held(), 4.1); assert.equal(L.current.id, 'open'); assert.match(L.line(held({ goIn: true }), true), /GO IN AND FIRE/); assert.match(L.line(held({ inReach: true }), true), /GET OUT/);
});
