// 2.49: the hunt in five steps, and who does what in each (src/combat.js): CHASE it down and harpoon it, HOLD it with a second
// line from a second vehicle, WEAKEN it with the guns, DOROTHY, ROCKET. It runs as fast as you drive; what it tears up slows it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STORMS, RIGS, FEEL, RACE } from '../src/config.js';
import { Mission } from '../src/combat.js';

const P = Mission.prototype;
// a mission with only what the rule under test reads: the real methods and getters, no page and no scene
const mission = (o = {}) => { const m = Object.create(P), def = o.def || STORMS[0], rigDef = o.rigDef || Object.values(RIGS)[0]; Object.assign(m, { def, phase: 'chase', held: false, result: null, rig: { x: 0, z: 0, surface: 0, def: rigDef }, storm: { x: 0, z: 0 }, dist: 150, zone: def.zone, time: 0, bandAt: 0, rematch: 0, ai: { wind: 1 }, drag: 0, dragT: 0, slowSaid: 0, stats: { slowed: 0 }, anchors: [], home: null, gn: { on: false }, sp: { busy: false }, G: { hud: { burst() {} }, audio: {} } }); return Object.assign(m, o); };
const settled = (m) => { for (let i = 0; i < 300; i++) m.racePace(1 / 30); return m.racePace(1 / 30); };

test('fresh, every storm runs at least as fast as the truck behind it, on a road and off it, whatever the truck', () => {
  for (const def of STORMS) for (const rigDef of Object.values(RIGS)) for (const surface of [0, 1]) {
    const top = (surface ? FEEL.rigTopSpeedRoad : FEEL.rigTopSpeedField) * rigDef.speed, v = settled(mission({ def, rigDef, rig: { x: 0, z: 0, surface, def: rigDef } }));
    assert.ok(v >= top, `${def.id} against ${rigDef.name}, surface ${surface}: it runs ${v.toFixed(1)}, the truck ${top.toFixed(1)}`);
    assert.ok(v < top * FEEL.boostMultiplier, `${def.id}: a boost must gain on it`);
  }
});

test('it can always be caught: a long chase tires it below your speed, and far ahead it waits', () => {
  for (const def of STORMS) {
    const rigDef = Object.values(RIGS)[0], top = FEEL.rigTopSpeedField * rigDef.speed;
    assert.ok(settled(mission({ def, time: RACE.late[1], ai: { wind: 0 } })) < top, `${def.id}: worn out, still faster than you`);
    assert.ok(settled(mission({ def, dist: RACE.waits[1] })) < top * 0.8, `${def.id}: out of sight, it does not wait`);
  }
});

test('destruction slows it: a house a lot, a church more, a fence hardly; never to a stop, and only while it is loose', () => {
  const m = mission(); m.slow(RACE.hit); assert.ok(m.slowed); const house = m.drag;
  m.slow(RACE.critical); assert.ok(m.drag > house); for (let i = 0; i < 9; i++) m.slow(RACE.critical); assert.equal(m.drag, RACE.most); assert.ok(RACE.most < 1);
  const f = mission(); f.slow(RACE.small); assert.equal(f.slowed, false, 'a fence is not worth saying');
  assert.ok(settled(mission()) * (1 - RACE.hit) < FEEL.rigTopSpeedField * Object.values(RIGS)[0].speed, 'one house torn up and you gain on it');
  const h = mission({ held: true }); h.slow(1); assert.equal(h.drag, 0, 'held, it is going nowhere anyway');
});

test('each step needs one vehicle, and says which', () => {
  const at = (o) => { const m = mission(o); return [m.step, m.need]; };
  assert.deepEqual(at({}), ['chase', 'rig']);
  assert.deepEqual(at({ phase: 'hold', anchors: [{ by: 'rig', x: 1, z: 0 }] }), ['hold', 'harpoon']);
  assert.deepEqual(at({ held: true }), ['weaken', 'rig']);
  assert.deepEqual(at({ held: true, phase: 'rip' }), ['dorothy', 'dorothy']);
  assert.deepEqual(at({ held: true, phase: 'kill' }), ['kill', 'rocket']);
  const winch = mission({ home: {}, busUnit: { role: 'harpoon' } }); assert.equal(winch.need, 'harpoon', 'Winch can run it down too');
  const second = mission({ phase: 'hold', anchors: [{ by: 'harpoon', x: 1, z: 0 }] }); assert.equal(second.need, 'rig', 'and then the second line is yours');
});

test('the big button in the wrong vehicle is the switch to the right one; nothing switches in mid-shot', () => {
  const m = mission({ phase: 'hold', anchors: [{ by: 'rig', x: 1, z: 0 }], reload: 0, switchTo(r) { this.to = r; return true; } }); m.storm.band = {};
  assert.equal(m.actionState().switch, 'harpoon'); m.act(); assert.equal(m.to, 'harpoon');
  assert.equal(m.canSwitch, true); m.harpoonFly = { by: 'rig' }; assert.equal(m.canSwitch, false);
  assert.equal(mission({ grab: {} }).canSwitch, false); assert.equal(mission({ phase: 'rip', dropped: true }).canSwitch, false, 'she is on the ground: deploy her');
});

test('the first line goes in from anywhere in range; the second only from the far side', () => {
  const m = mission(), R = m.ropeR; m.dist = R + 1; assert.equal(m.rope().ready, false); m.dist = R - 1; assert.equal(m.rope().ready, true);
  const h = mission({ phase: 'hold', anchors: [{ by: 'rig', x: -R, z: 0 }], dist: R * 0.9 });
  h.rig.x = -R * 0.9; assert.equal(h.rope().side, false, 'beside the first line');
  h.rig.x = R * 0.9; assert.equal(h.rope().ready, true, 'straight across from it');
});

test('2.50: its ring is green while it is open and nothing is on its way down, and under its arms nearly every round is critical', () => {
  const m = mission({ held: true, openT: 1.5, cr: { armLen: 180 } });
  assert.ok(m.goIn); m.melee = { kind: 'slam' }; assert.ok(!m.goIn, 'the slam is still coming'); m.melee = null; m.openT = FEEL.diveLast; assert.ok(!m.goIn, 'nearly recovered: get out'); m.openT = 1; m.held = false; assert.ok(!m.goIn);
  assert.ok(FEEL.diveCrit > 3 * FEEL.openCrit && FEEL.diveLast < FEEL.open.lightning);
});

test('2.50: a crew member hit again says the next thing, not the same thing', async () => {
  const { CREW } = await import('../src/config.js');
  for (const c of CREW) { const m = mission({ crew: [c] }), said = []; for (let i = 0; i < 4; i++) { m.say('hurt', c); said.push(m.bark.text); } assert.equal(new Set(said.slice(0, 3)).size, 3, c.name); assert.equal(said[3], said[0]); m.say('win', c); assert.equal(m.bark.text, c.barks.win); }
});

test('2.51: its ring is how far it reaches: nothing its arms bring down lands past it, however fast you are leaving', () => {
  for (const def of STORMS) {
    const armLen = def.height * 0.58, m = mission({ def, held: true, cr: { armLen } }), reach = m.reach;
    for (const d of [reach - 5, reach, reach + 30]) for (const a of [0, 1, 2.5, 4]) { const p = m.within({ x: Math.cos(a) * d, z: Math.sin(a) * d }, FEEL.slamRadius); assert.ok(Math.hypot(p.x, p.z) + FEEL.slamRadius <= reach + 1e-6, `${def.id}: a slam out to ${(Math.hypot(p.x, p.z) + FEEL.slamRadius).toFixed(0)} m of ${reach.toFixed(0)}`); }
    const near = m.within({ x: 50, z: 20 }, FEEL.slamRadius); assert.deepEqual([near.x, near.z], [50, 20], 'well inside it, it lands where it was aimed');
  }
});

test('2.51: while the Sister you hold is open her sisters are down with her, and they are up again only after a warning', () => {
  const m = mission({ held: true, openT: 2, satK: 1 }); for (let i = 0; i < 15; i++) m.satsTick(1 / 60); assert.equal(m.satK, 0, 'down in a quarter of a second'); assert.equal(m.satsBite, false);
  m.openT = 0; let t = 0; while (!m.satsBite) { m.satsTick(1 / 60); t += 1 / 60; assert.ok(t < 3); } assert.ok(t >= FEEL.telegraphMin - 0.02, `${t.toFixed(2)} s of warning`);
  const loose = mission({ held: false, openT: 2, satK: 1 }); loose.satsTick(1 / 60); assert.equal(loose.satsBite, true, 'not held, they are as they ever were');
});
