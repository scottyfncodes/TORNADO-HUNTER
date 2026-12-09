// 2.43: the first storm teaches one thing at a time (src/lesson.js). The lessons come in order, each holds the line long
// enough to be read and gives way once it is learnt (or after its time), and what a lesson teaches is held back until then.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Lesson, LESSON_STEPS } from '../src/lesson.js';

const view = (o = {}) => ({ step: 'chase', dist: 330, zone: 185, inReach: false, inRange: false, openT: 0, wheel: true, escaped: false, runDown: false, anchors: [], anchorsLeft: 0, dropped: false, cine: false, forecastOn: false, boostReady: false, markedNear: false, townNext: '', steering: false, holding: false, ...o });
// run the lesson as the HUD does: read the line (that is what marks it shown), then step
let clock = 0;
const run = (L, f, secs, dt = 1 / 30) => { const lines = []; for (let t = 0; t < secs; t += dt) { clock += dt; f.time = clock; const l = L.line(f, true); if (l) L.shownAt = clock; lines.push(l); L.update(dt, f); } return lines; };

test('the chase is taught in order: drive, close, tire', () => {
  const L = new Lesson();
  assert.equal(L.current.id, 'drive');
  assert.match(run(L, view(), 1)[0], /HOLD THE LEFT SIDE TO DRIVE/);
  run(L, view({ steering: true }), 2); assert.equal(L.current.id, 'close', 'steering for 0.8 s and the line up for its 2.5 s: learnt');
  assert.match(L.line(view({ boostReady: true }), true), /TAP BOOST/, 'a full boost is part of closing in');
  run(L, view({ dist: 400 }), 4); assert.equal(L.current.id, 'close', 'still far off: still the lesson');
  run(L, view({ dist: 200 }), 0.2); assert.equal(L.current.id, 'tire');
  run(L, view({ dist: 200 }), 5.1); assert.equal(L.current.id, 'fire', 'the chase is learnt');
});

test('the drive lesson is learnt by driving (holding the stick) or by steering', () => {
  const L = new Lesson(); run(L, view({ driving: true }), 2.6); assert.equal(L.current.id, 'close');
});

test('a lesson holds the line for its minimum, and gives way after its maximum', () => {
  const L = new Lesson();
  run(L, view({ steering: true }), 1); assert.equal(L.current.id, 'drive', 'learnt at once, but read for 2.5 s first');
  const M = new Lesson(); run(M, view(), 9.2); assert.equal(M.current.id, 'close', 'never learnt: given up after 9 s');
});

test('time only counts while the lesson is on the line', () => {
  const L = new Lesson(), f = view();
  for (let i = 0; i < 600; i++) { f.time = (clock += 1 / 30); L.update(1 / 30, f); } // nobody read it: a threat had the line
  assert.equal(L.current.id, 'drive');
});

test('what a lesson teaches waits for it: crosswinds, the beam, herding and the turret', () => {
  const L = new Lesson();
  for (const k of ['crosswind', 'lightning', 'beam', 'herd', 'turret']) assert.equal(L.allows(k), false, k);
  run(L, view({ steering: true }), 3); run(L, view({ dist: 200 }), 8.5);
  assert.ok(L.allows('crosswind') && L.allows('lightning'), 'the chase learnt: its hazards come in');
  assert.equal(L.allows('beam'), false, 'the beam waits for its own cue');
  const b = run(L, view({ dist: 300, forecastOn: true }), 1); assert.ok(b.some((l) => /PAINTED/.test(l)) && L.allows('beam'), 'and the cue says it first');
  assert.equal(L.allows('herd'), false); assert.equal(L.allows('turret'), false);
  assert.equal(new Lesson().allows('anything else'), true);
});

test('weaken: hold FIRE, stay outside the ring, fire into the opening, then (later) the turret', () => {
  const L = new Lesson(); const w = (o) => view({ step: 'weaken', runDown: true, dist: 220, inRange: true, ...o });
  run(L, view({ steering: true }), 3); run(L, view({ dist: 200 }), 8.5);
  assert.match(L.line(w(), true), /HOLD THE FIRE BUTTON/);
  run(L, w({ holding: true }), 2.1); assert.equal(L.current.id, 'ring');
  assert.match(L.line(w({ inReach: true, dist: 120 }), true), /TOO CLOSE/);
  run(L, w({ inReach: true, dist: 120 }), 5); assert.equal(L.current.id, 'ring', 'inside its reach it is not learnt');
  run(L, w(), 3.1); assert.equal(L.current.id, 'open');
  run(L, w({ holding: true, openT: 1 }), 3.1); assert.equal(L.current.id, 'turret');
  assert.equal(L.line(w(), true), '', 'the turret waits until it has broken away and been run down again');
  assert.equal(L.allows('herd'), false, 'herding waits for its cue, after the fight is learnt');
  assert.match(L.line(w({ escaped: true }), true), /TURRET/);
  run(L, w({ escaped: true }), 6.1); assert.ok(L.allows('turret'));
});

test('a cue is said once, when its moment comes, and never over a step that still has the floor', () => {
  const L = new Lesson();
  run(L, view({ markedNear: true }), 1); assert.equal(L.cue, null, 'the drive lesson has its 2.5 s first');
  const lines = run(L, view({ markedNear: true }), 2); assert.ok(lines.some((l) => /MAGENTA CIRCLE/.test(l)));
  run(L, view(), 3); run(L, view({ markedNear: true }), 3);
  assert.equal(L.said.has('circle'), true); assert.equal(L.cue, null, 'not twice');
});

test('a phase got past is a lesson learnt: no lesson is left behind in the wrong phase', () => {
  const L = new Lesson();
  L.update(1 / 30, view({ step: 'restrain', time: 0 }));
  assert.equal(L.current.id, 'posts'); assert.match(L.line(view({ step: 'restrain', anchorsLeft: 2 }), true), /DRIVE INTO A POST.*2 LEFT/);
  L.update(1 / 30, view({ step: 'dorothy', time: 0 })); assert.equal(L.current.id, 'gauge');
  assert.equal(L.line(view({ step: 'dorothy' }), true), '', 'the gauge lesson waits for DOROTHY to be down');
  assert.match(L.line(view({ step: 'dorothy', dropped: true }), true), /NEEDLE/);
  assert.deepEqual(LESSON_STEPS, ['drive', 'close', 'tire', 'fire', 'ring', 'open', 'turret', 'posts', 'gauge']);
});
