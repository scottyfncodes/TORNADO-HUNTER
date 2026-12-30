// 2.49: FIVE STEPS, FOUR VEHICLES, and you jump between them yourself (RIG, WINCH, DOC, SPARKS: switchTo).
//   1 CHASE     it runs, as fast as you can drive or faster (RACE). What it tears up slows it: that is when you close. Inside rope
//               range the button is HARPOON: one line in it
//   2 HOLD      one line only drags on it, and will not last. Take Winch's truck round to its far side and put the second line in
//   3 WEAKEN    held by two it can hardly move, and it is furious: worse the weaker it gets. The guns are on your rig: back to the
//               rig, hold FIRE (it is hurt most when it is open, just after it attacks), or take the turret and aim it yourself
//   4 DOROTHY   weakened: Doc's bus, right to its foot, past its lunges (src/tether.js), and deploy her on the green
//   5 ROCKET    the core is critical: Sparks' truck, one rocket while the wall is open
// The storm is a creature (src/creature.js): it looks back, reaches into the plains for what it throws, swipes, slams, guards,
// grabs, fights the lines and dies. Storms with more than one band shed the outer ones to gunfire first (a debris wall, each time).
import * as THREE from '../vendor/three.module.min.js';
import { FEEL, PALETTE, CREW, BUS, CREW_RIGS, TETHER, GRADE, HUNT, INSTINCT, RACE, upgradeFx } from './config.js';
import { Rig } from './rig.js';
import { box, cyl, merge } from './geo.js';
import { Lesson } from './lesson.js';
import { Storm } from './tornado.js';
import { Convoy } from './convoy.js';
import { Gunner, TARGET } from './gunner.js';
import { STUFF } from './wreck.js';
import { Tether } from './tether.js';
import { stream } from './daily.js';
import { SetPiece } from './setpiece.js';
import { Chase } from './chase.js';
import { Mind } from './instinct.js';
import { assetsOf, Ledger, simulate, report, startBody } from './hunt.js';
import { TOWNS } from './world.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _hb = {}; // the band the heart is on (centre, radius, height), for its size
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const SAT_RING = new THREE.RingGeometry(7, 8.6, 28), SAT_MAT = new THREE.MeshBasicMaterial({ color: PALETTE.accent, transparent: true, opacity: 0.85, depthWrite: false, fog: false, side: THREE.DoubleSide });
// rolling starts: rig on a road at speed, storm already running ahead of it
const STARTS = { pete: [768, -1100, 0], agnes: [-1050, 768, Math.PI / 2], sisters: [256, 1050, Math.PI], midnight: [-768, -1100, 0] };
const SEATS = { kill: 'rocket' };
// 2.49: the four vehicles, in the order they stand on the HUD: whose it is and what it is for
export const ROLES = ['rig', 'harpoon', 'dorothy', 'rocket'];
export const DRIVER = { rig: 'RIG', harpoon: 'WINCH', dorothy: 'DOC', rocket: 'SPARKS' };
const RIG_OF = { harpoon: CREW_RIGS.harpoon, dorothy: BUS, rocket: CREW_RIGS.rocket };
// DOROTHY herself: a steel drum of sensors with a beacon on it, set down at the foot of the funnel
const DOROTHY_GEO = merge([cyl(0.95, 1.05, 1.5, '#c9cdca', 0, 0.75, 0, 10), cyl(1.0, 1.0, 0.22, '#e8b21c', 0, 0.5, 0, 10), cyl(1.0, 1.0, 0.22, '#e8b21c', 0, 1.1, 0, 10), cyl(0.8, 0.95, 0.12, '#1b2224', 0, 1.56, 0, 10),
  cyl(0.2, 0.2, 0.5, '#62f58c', 0.4, 1.85, 0.25, 7), cyl(0.2, 0.2, 0.5, '#62f58c', -0.4, 1.85, 0.25, 7), cyl(0.2, 0.2, 0.5, '#62f58c', 0, 1.85, -0.42, 7), box(0.08, 1.3, 0.08, '#1b2224', 0, 2.2, 0), box(0.3, 0.3, 0.3, '#ffc531', 0, 2.95, 0),
  // 2.29: her yellow roll cage, four posts and two square frames, so she reads as a thing built to be left in a tornado
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => box(0.12, 1.78, 0.12, '#e8b21c', x * 1.1, 0.89, z * 1.1)),
  ...[0.08, 1.7].flatMap((y) => [box(2.32, 0.1, 0.1, '#e8b21c', 0, y, 1.1), box(2.32, 0.1, 0.1, '#e8b21c', 0, y, -1.1), box(0.1, 0.1, 2.32, '#e8b21c', 1.1, y, 0), box(0.1, 0.1, 2.32, '#e8b21c', -1.1, y, 0)])]);
const _sat = new THREE.Vector3();
const SMALL = ['cow', 'bale', 'cow', 'door', 'cow', 'sign'], BIG = ['car', 'tractor', 'tree'];
// 2.42: what it can tear out of the plains to throw, and what each is when thrown
const PROP_KIND = { cow: 'cow', bale: 'bale', car: 'car', sign: 'sign', fence: 'door', oak: 'tree', pine: 'tree' };
// where the second line has to come from: a ring to drive into and a beam to find it by
const POST_RING = new THREE.RingGeometry(0.86, 1, 40), POST_BEAM = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true); g.translate(0, 0.5, 0); return g; })();
const STAKE_GEO = merge([cyl(0.5, 0.9, 3.6, '#2a2f30', 0, 1.8, 0, 6), box(2.6, 0.5, 2.6, '#e8b21c', 0, 0.25, 0), cyl(0.25, 0.25, 1.2, '#ff3f8e', 0, 4, 0, 6)]);
const NONE = [], STILL = { steer: 0, throttle: 0 };

export class Mission {
  constructor(G, def, loadout, upgrades, opts = {}) {
    this.G = G; this.def = def; this.coach = !!opts.coach; this.lesson = this.coach ? new Lesson() : null; /* 2.43: the first storm teaches one thing at a time (src/lesson.js) */ this.dmgBy = { close: 0, far: 0 }; this.boostAsk = false; this.daily = opts.daily || null; this.seed = opts.seed ?? null; // daily: 'scored' or 'practice'
    // the decisions that make a fight this fight, each from its own stream: seeded (the Daily Storm) the same for everyone
    const S = (name) => (this.seed === null ? Math.random : stream(this.seed, name));
    // 2.40: the storm's mind draws from its own seeded stream in every fight (the Daily Storm's is the day's), so the unopposed run it is
    // measured against (src/hunt.js) can be the same storm: the same seed, the same start, nobody chasing it
    this.mindSeed = this.seed ?? ((Math.random() * 4294967296) >>> 0); this.rj = stream(this.mindSeed, 'juke'); this.ra = S('attack'); this.rt = S('tether'); this.rg = S('guard'); this.rs = S('setpiece'); this.ef = def.ef + (opts.rematch || 0); this.rematch = opts.rematch || 0;
    const has = (id) => loadout.crew.includes(id), up = upgradeFx(upgrades);
    this.crew = loadout.crew.map((id) => CREW.find((c) => c.id === id)).filter(Boolean); // none, one or two lead
    this.p = {
      kill: FEEL.killSeconds + (has('doc') ? 3 : 0), dorothyThin: has('doc') ? 0.5 : 0.62,
      rope: FEEL.ropeSeconds * (this.lesson ? FEEL.ropeFirst : 1) + (has('winch') ? 8 : 0) + 2 * up.hook, hook: FEEL.hookSeconds + up.hook,
            regen: has('sparks') ? 1.3 : 0, dataMul: (has('june') ? 1.2 : 1) * (1 + this.rematch * 0.5), tele: 1 - this.rematch * 0.12,
    };
    this.zone = def.zone; this.pay = def.pay; this.stageMax = def.stageHp * (1 + this.rematch * 0.3); this.hp = this.stageMax;
    const w = G.world, [rx, rz, hd] = STARTS[def.id] || STARTS.pete, fx = Math.sin(hd), fz = Math.cos(hd), lead = def.lead || FEEL.startLead;
    const sx = rx + fx * lead + fz * 40, sz = rz + fz * lead - fx * 40, heading = Math.atan2(fz, fx);
    this.storm = new Storm(G.scene, G.sky.uniforms, def, w, { low: !!G.low }); this.storm.place(sx, sz);
    // 2.40: the storm is an animal now (src/instinct.js): it hunts the towns and farms, and evades you. The steering winds it rides
    // come from the south-west, give or take, each fight. Its ledger counts what it tears up; the unopposed run is what it would have
    const plains = w.hunt || (w.hunt = assetsOf(w.structures(), TOWNS, w.farms)); this.flow = -Math.PI / 4 + (stream(this.mindSeed, 'weather')() - 0.5) * 1.2;
    Object.assign(this.storm, startBody({ x: sx, z: sz, heading }, def, this.rematch)); // already running, as the unopposed one starts
    this.ai = new Mind({ def, rng: () => this.rj(), heading, flow: this.flow }); this.held = false; this.ai.rest(INSTINCT.windBands[0]); this.ledger = new Ledger(plains); this.got = []; this.hitT = {}; this.moodT = {}; this.drag = 0; this.dragT = 0; this.slowSaid = -99; // 2.49: what tearing things up has cost it (RACE)
    this.base = simulate({ def, seed: this.mindSeed, start: { x: sx, z: sz, heading }, assets: plains, until: HUNT.life, flow: this.flow, rematch: this.rematch });
    this.rig = G.makeRig(); const gun = this.rig.def.gun, gk = (has('june') ? 1.3 : 1); this.gun = gun;
    // wreckRange: how far out your turret reaches wreckage (the rig's gun); mgRange: the crew's cover at the wheel
    Object.assign(this.p, { wreckRange: FEEL.gunWreckRange * gun.range * gk, /* (2.23: June's reach on the turret too, as her card says) */ mgRange: FEEL.mgRange * gun.range * gk, mgDps: FEEL.mgDebrisDps * gun.dps * gk, gunStorm: FEEL.gunStormDps * gun.dps * gk * up.gun });
    this.rig.place(rx, rz, hd, w); this.rig.vx = fx * 40; this.rig.vz = fz * 40; this.rig.speed = 40;
    this.convoy = new Convoy(G.scene, w, G.fx.dustTex, G.sky.stormEnv || G.sky.envMap, !!G.low); this.convoy.place(this.rig);
    this.phase = 'chase'; this.time = 0; this.phaseT = 0; this.stage = 0; this.data = 0; this.dataShown = 0; this.owed = 0; this.result = null; // owed: band data on its way to the truck as shards, before the multiplier
    this.view = 'drive'; this.zoneLatch = false; this.autoHold = 0; this.inZone = false; this.killT = 0; this.cine = null; this.podBusy = false; this.reload = 0; this.shotgunCd = 0; this.mgT = 0; this.firing = 0;
    this.holdT = this.holdMax = 0; this.hookT = 0; this.tether = null; this.tetherSeed = 0; this.mercyT = 0; this.taughtLunge = false; this.home = null; this.busUnit = null; this.dropped = false; this.line = null; this.surge = null; this.wind = null; this.windWait = 0; this.hz = []; this.sats = []; this.satK = 1; this.attackT = 3.2;
    this.dist = lead; this.tension = null; this.bark = null; this.barkT = 0; this.callout = null; this.calloutT = 0; this.calloutUp = 0; this.callQ = []; this.far = 0;
    this.seatT = -9; this.attacks = 0; this.lastAttack = ''; this.lastAimed = false; this.pipT = 0; this.seatWhy = ''; this.seatNote = null; this.skipped = false;
    this.stats = { snaps: 0, shot: 0, rockets: 0, direct: 0, hits: 0, close: 0, dorothys: 0, fired: 0, rounds: 0, crits: 0, sats: 0, intercepts: 0, airtime: 0, jumps: 0, grabs: 0, freed: 0, turned: 0 }; // turned (2.40): towns it gave up because you were in the way // fired: turret rounds that hit something, rounds: all of them
    // how each phase went, for the share text: hull lost at the wheel and the turret's rounds per band, each window of the finale
    this.rec = { wheel: [], rounds: [], hits: [], harpoon: [], dorothy: [], kill: [], busHits: 0, chase: [] }; this.spent = { chase: 0, hold: 0, weaken: 0, dorothy: 0, kill: 0 }; // 2.46: seconds in each of the five steps (?playtest's fight record) // chase (2.41): s to run each band down
    this.gn = new Gunner(this, upgrades);
    this.dorothy = new THREE.Mesh(DOROTHY_GEO, new THREE.MeshLambertMaterial({ vertexColors: true })); this.dorothy.scale.setScalar(1.5); this.dorothy.visible = false; G.scene.add(this.dorothy);
    this.say('start'); this.spawnSats(); this.sp = new SetPiece(this); this.chase = new Chase(this); this.ambushT = 0;
    // 2.42: the creature, and the fight's half of it: what it is doing with its arms, whether it is open to the guns, where it looks
    this.cr = this.storm.creature; this.seq = null; this.openT = 0; this.openWhy = ''; this.glanceT = 1.5; this.glance = 0; this.swipeCd = 3; this.wheelT = 0; this.wheelHit = 0;
    this.mark = null; this.anchors = []; this.harpoonFly = null; this.guard = 'open'; this.guardT = 0; this.melee = null; this.stats.anchors = 0; this.stats.swatted = 0; this.stats.openHits = 0; this.stats.switches = 0; this.stats.slowed = 0;
    this.postMat = new THREE.MeshBasicMaterial({ color: PALETTE.signal, transparent: true, opacity: 0.9, depthWrite: false, fog: false, side: THREE.DoubleSide });
    this.beamMat = new THREE.MeshBasicMaterial({ color: PALETTE.signal, transparent: true, opacity: 0.35, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    this.stakeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  }
  dispose() { this.clearLines(); if (this.mark) this.G.scene.remove(this.mark.ring, this.mark.beam); this.postMat.dispose(); this.beamMat.dispose(); this.stakeMat.dispose(); this.chase.dispose(); this.sp.dispose(); this.leaveUnit(); this.G.scene.remove(this.dorothy); this.dorothy.material.dispose(); this.gn.dispose(); this.storm.dispose(); this.convoy.dispose(); for (const s of this.sats) { s.storm.dispose(); this.G.scene.remove(s.mark); } this.rig.dispose(); this.G.fx.reset(); }

  ar(a, b) { return a + this.ra() * (b - a); } // an attack draw
  say(key, who) { const c = who || this.crew[(Math.random() * this.crew.length) | 0]; if (!c) return; let text = c.barks[key]; if (Array.isArray(text)) { const n = this.barkN || (this.barkN = {}); n[c.id] = (n[c.id] ?? -1) + 1; text = text[n[c.id] % text.length]; } this.bark = { name: c.name, text }; this.barkT = 3.4; }
  // one callout at a time, and everything that matters gets read. pri: 4 a turn in the fight (BAND SHOT OFF, WEAKENED: they
  // clear the sky), 3 a threat, 2 a beat, 1 chatter (BOOM, CLOSE CALL, the band cracking: the sound and the bar carry it). Nothing is replaced before it has been up FEEL.calloutRead unless by something more urgent, and a beat that
  // was cut short comes back afterwards. Chatter that would have to wait is dropped. next: wait behind whatever is up.
  call(text, tone = 'warn', dur = 1.5, pri, next) {
    const c = { text, tone, dur, pri: pri ?? (tone === 'bad' ? 3 : 2), at: this.time }, cur = this.calloutT > 0 ? this.callout : null;
    const read = cur ? this.calloutUp >= Math.min(FEEL.calloutRead, cur.dur) : true;
    if (!cur || (!next && ((read && c.pri >= cur.pri) || c.pri > cur.pri))) {
      if (cur && !read && cur.pri >= 2 && !cur.moot) { cur.dur = Math.max(FEEL.calloutRead, this.calloutT); cur.at = this.time; this.callQ.unshift(cur); } // cut short: it comes back
      this.showCall(c);
    } else if (c.pri >= 2) { this.callQ.push(c); this.callQ.sort((a, b) => b.pri - a.pri); if (this.callQ.length > 3) this.callQ.length = 3; }
  }
  // every seat change the game makes for you comes with its reason on the coach line, then how to take the wheel back
  // (design question 4: being put on the gun must never feel like having the wheel taken away)
  note(text, then) { this.seatNote = { text, then: then || null, at: this.time }; }
  noteLine() {
    const n = this.seatNote; if (!n) return ''; const age = this.time - n.at;
    if (age < FEEL.seatNoteSeconds) return n.text; if (n.then && age < FEEL.seatNoteSeconds * 2) return (n.shown = typeof n.then === 'function' ? n.then() : n.then); this.seatNote = null; return '';
  }
  // the two cinematics: skippable once each has been watched to the end
  canSkip() { const c = this.cine, seen = this.G.save && this.G.save.s.seen; return !!(c && seen && !this.result && (c.kind === 'pod' ? seen.dorothy : seen.kill)); }
  sawCine(kind) { const s = this.G.save; if (!s || this.skipped || s.s.seen[kind]) return; s.s.seen[kind] = true; s.write(); }
  skipCine() { if (!this.canSkip()) return false; this.skipped = true; if (this.cine.kind === 'pod') this.G.fx.skipSwarm(); else this.G.fx.skipRockets(); return true; }
  // the sky has been cleared (a band shot off, the storm weakened): what was about to be said about it is moot, and so is a crosswind still coming
  clearCalls() { for (const c of [this.callout, ...this.callQ]) if (c && c.pri <= 3) c.moot = true; this.callQ.length = 0; this.windWait = 0; this.wind = null; }
  showCall(c) { this.callout = c; this.calloutT = c.dur; this.calloutUp = 0; }
  tickCall(dt) {
    this.calloutT -= dt; this.calloutUp += dt; if (this.calloutT > 0) return;
    while (this.callQ.length) { const c = this.callQ.shift(); if (c.pri >= 3 || this.time - c.at < FEEL.calloutStale) { this.showCall(c); return; } } // a beat that waited too long is old news
  }
  // data is earned until the fight has a result, and never after: what is still in the air when it ends is settled once, in end()
  earn(n) { if (this.result) return; this.data += n * this.p.dataMul; }
  get dropR() { return this.storm.radiusAt(0.02) + FEEL.dropMargin; } // the ring at the funnel's foot where DOROTHY is set down
  // the ring is drawn round the line's anchor, not the funnel: you drive to a place, not after every lunge
  get ringDist() { return Math.hypot(this.rig.x - this.ringX, this.rig.z - this.ringZ); }
  get ringX() { const d = this.def.twist && this.def.twist.drift; return this.storm.ax + (d ? Math.cos(this.time * 0.4) * d : 0); } // 2.29: Agnes's ring drifts with her bulk
  get ringZ() { const d = this.def.twist && this.def.twist.drift; return this.storm.az + (d ? Math.sin(this.time * 0.4) * d : 0); }
  // 2.49: which of the hunt's five steps this is: CHASE, HOLD, WEAKEN, DOROTHY, ROCKET
  get step() { const ph = this.phase; return ph === 'hold' ? 'hold' : ph === 'rip' || ph === 'dorothy' ? 'dorothy' : ph === 'kill' || ph === 'won' ? 'kill' : this.held ? 'weaken' : 'chase'; }
  // 2.43: how far its arms reach (inside it, held, it swipes and slams): the ring on the ground in WEAKEN
  get reach() { return this.cr ? this.cr.armLen * 0.92 : this.zone; }
  get inReach() { return this.dist < this.reach; }
  // 2.51: a place its arms may come down on, r wide: never past its ring, which says how far it reaches (a slam led a truck that was leaving out to 182 m of 171)
  within(p, r) { const s = this.storm, dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), most = this.reach - r; if (d > most) { p.x = s.x + dx / d * most; p.z = s.z + dz / d * most; } return p; }
  get goIn() { return this.held && this.phase === 'chase' && this.openT > FEEL.diveLast && !this.melee; } // 2.50: its ring is green: it is open, and nothing is on its way down: in under its arms, every round counts (FEEL.diveCrit)
  get shield() { return this.phase === 'rip' ? 0 : this.hp / this.stageMax; }
  get stability() { return this.shield; }
  get stormMph() { return Math.round(Math.hypot(this.storm.vx, this.storm.vz) * FEEL.mph); }
  // danger close pays: a miss by a truck length tops up the boost
  closeCall() { if (this.result) return; this.stats.close++; if (this.pursuit) this.ai.blow(INSTINCT.dodgeCost); if (this.cr) this.cr.express('surprised', 0.7); /* 2.42: a miss costs it */ this.earn(3); this.rig.addBoost(FEEL.boostFromNearMiss); this.call('CLOSE CALL', 'good', 0.7, 1); this.G.audio.tick(); }

  spawnSats() {
    for (const s of this.sats) { s.storm.dispose(); this.G.scene.remove(s.mark); } this.sats = [];
    const n = this.def.satellites ? this.def.satellites[Math.min(this.stage, this.def.satellites.length - 1)] : 0;
    for (let i = 0; i < n; i++) {
      const st = new Storm(this.G.scene, this.G.sky.uniforms, { ...this.def, r0: 3.4, r1: 18, height: 90, bands: 0, type: 'Rope', wob: 3 }, this.G.world, { mini: true });
      const mark = new THREE.Mesh(SAT_RING, SAT_MAT); mark.rotation.x = -Math.PI / 2; mark.renderOrder = 4; this.G.scene.add(mark);
      this.sats.push({ storm: st, mark, ang: (i / n) * 6.283, i, hit: 0, hp: 100 });
    }
  }

  // ---- seats. Yours: the wheel and the turret of your own rig. The crew's: one vehicle for each phase of the finale ----
  // why: 'auto' (you crossed into the danger zone) and 'manual' (you asked) put you on your own turret;
  // 'kill' is Sparks' rocket truck. (Winch's truck and Doc's bus are not gun seats: you drive them, takeUnit.)
  enterGun(why) {
    if (this.result || this.rig.dead) return; const role = SEATS[why], unit = role ? this.convoy.unit(role) : null; if (this.gn.on && this.gn.mount === unit && this.gn.why === why) return;
    if (why === 'manual' && (this.phase !== 'chase' || !this.held || this.home)) { this.call(this.home && this.held ? 'THE TURRET IS ON YOUR RIG' : this.pursuit || this.phase === 'hold' ? 'HOLD IT WITH TWO LINES FIRST' : 'NOT NOW', 'warn', 0.8, 1); this.G.audio.deny(); return; } // (2.42: the turret is for the fight, not the pursuit)
    this.gn.enter(why, unit); this.convoy.seat(unit); this.view = 'gun'; this.zoneLatch = true; this.seatT = this.time; this.seatWhy = why;
    if (why === 'auto') { this.call('GUNS UP: AUTODRIVE', 'good', 1.1); this.note('IN RANGE: YOU SHOOT, IT DRIVES', () => (this.G.input.usingTouch ? 'TAP DRIVE TO STEER IT YOURSELF' : 'F TO STEER IT YOURSELF')); } else if (why === 'manual') { this.call('TURRET: AUTODRIVE', 'good', 0.8); this.note('YOU AIM, IT DRIVES: CRITS ON THE HEART', () => (this.G.input.usingTouch ? 'TAP DRIVE TO TAKE THE WHEEL' : 'F TO TAKE THE WHEEL')); }
    else { const c = CREW.find((x) => x.id === unit.crew); this.bark = { name: c.name, text: c.barks.seat }; this.barkT = 2.6; } // whose seat this is, in their own words
  }
  leaveGun(manual) { if (!this.gn.on) return; this.gn.exit(); this.convoy.seat(null); this.view = 'drive'; this.seatT = this.time; this.seatWhy = manual ? 'manual' : 'back'; if (manual) { this.autoHold = 4; this.call('YOU HAVE THE WHEEL', 'warn', 0.8); } } // you took the wheel on purpose: it stays yours for a few seconds whatever the range
  // the vehicle you are sitting on (your rig, or a crew member's), and where its weapon leaves from
  get seatAt() { return this.gn.mount || this.rig; }
  // 2.49: which of the four vehicles you are in, and the one this step needs
  get role() { return this.home ? this.busUnit.role : this.gn.on && this.gn.mount ? this.gn.mount.role : 'rig'; }
  seatMuzzle(out) { const u = this.gn.mount || (this.home && this.busUnit); return u ? this.convoy.muzzle(u, out) : this.rig.muzzle(out); }

  // ---- 2.49: the four vehicles. They are all yours, and you say when: a chip on the HUD (or 1 to 4), or the big button when this
  // step needs another one. The one you leave looks after itself; the hull is the crew's, one between you ----
  get need() {
    const ph = this.phase, at = this.role, a = this.anchors[0]; if (ph === 'rip' || ph === 'dorothy') return 'dorothy'; if (ph === 'kill') return 'rocket';
    if (ph === 'hold') return a && a.by === 'harpoon' ? 'rig' : 'harpoon'; if (this.held) return ph === 'surge' && !this.dug ? at : 'rig'; return at === 'harpoon' ? at : 'rig'; // (either truck with a harpoon can chase it down)
  }
  get canSwitch() { return !this.result && !this.cine && !this.harpoonFly && !this.grab && !(this.dropped && this.phase === 'rip') && !this.sp.busy && this.phase !== 'dorothy' && !this.rig.dead; }
  get newDuel() { const v = this.G.save; return !!v && !v.s.seen.duel; }
  get dug() { return !!(this.home && this.busUnit.anchored); } // in Winch's truck with her line holding it: she cannot drive off
  switchTo(role) {
    const G = this.G, seat = role === 'rocket' && this.phase === 'kill'; if (!ROLES.includes(role) || (role === this.role && !(seat && this.view !== 'gun'))) return false;
    if (!this.canSwitch) { this.call('NOT NOW', 'warn', 0.6, 1); return false; }
    this.leaveGun(); this.leaveUnit(); this.stats.switches++; this.autoHold = 0; this.seatT = this.time; this.seatNote = null;
    if (seat) this.enterGun('kill'); else if (role !== 'rig') this.takeUnit(role);
    if (this.view !== 'gun') { const c = CREW.find((x) => x.id === (this.busUnit ? this.busUnit.crew : 'june')); if (this.busUnit) { this.bark = { name: c.name, text: c.barks.seat }; this.barkT = 2.6; } }
    this.rig.immune = Math.max(this.rig.immune, FEEL.switchGrace); this.mercyT = Math.max(this.mercyT, FEEL.switchGrace); this.attackT = Math.max(this.attackT, 1.6); // a moment to see where you are
    G.audio.ping && G.audio.ping(); G.kickFov(); return true;
  }
  // the wheel of a crew vehicle: your own handling (src/rig.js, never drawn), and the convoy's own model moved with it
  takeUnit(role) {
    const G = this.G, u = this.convoy.unit(role); if (this.home || !u) return; const r = new Rig(G.scene, RIG_OF[role], G.sky.envMap, { hull: 1, boost: 1, recharge: this.rig.mods.recharge || 1, glow: null, ghost: true, low: true });
    r.place(u.x, u.z, u.heading, G.world); r.vx = Math.sin(u.heading) * u.speed; r.vz = Math.cos(u.heading) * u.speed; r.speed = u.speed; r.hullMax = this.rig.hullMax; r.hull = this.rig.hull; r.gripMul = this.rig.gripMul; r.boostCharge = u.charge ?? 1;
    this.home = this.rig; this.rig = r; this.busUnit = u; u.driven = true;
  }
  // hand it back to whoever it belongs to, where it stands, and you are back in your own rig
  leaveUnit() {
    if (!this.home) return; const r = this.rig, u = this.busUnit; u.x = r.x; u.z = r.z; u.heading = r.heading; u.speed = Math.hypot(r.vx, r.vz); u.driven = false; u.charge = r.boostT > 0 ? 0 : r.boostCharge;
    this.home.hull = r.hull; r.dispose(); this.rig = this.home; this.home = null; this.busUnit = null;
  }
  // where the vehicle that holds a line is, whoever is driving it
  bodyOf(role) { return role === 'rig' ? this.home || this.rig : this.role === role && this.home ? this.rig : this.convoy.unit(role); }

  // ---- the action button at the wheel ----
  act() {
    if (this.result || !this.storm.band || this.sp.busy) return false; if (this.role !== this.need) return this.switchTo(this.need);
    if (this.pursuit || this.phase === 'hold') return this.fireLine();
    if (this.phase === 'chase' || this.phase === 'surge') return true; // FIRE, held (wheelGun reads it)
    if (this.phase === 'rip') { if (!this.dropped) return false; if (this.deploySweet()) this.deployNow = true; else this.tumble(); return true; } // DEPLOY, once she is on the ground, on the needle (done at the top of the next step: it changes which rig is yours)
    return this.phase === 'kill' && this.switchTo('rocket');
  }
  // a lock means the shot will go: the rocket needs its truck inside its range
  get canFire() { return this.phase !== 'kill' || this.dist <= FEEL.rocketRange; }

  // ---- steps 1 and 2: the two lines. The first from your rig (or Winch's truck, if that is what you caught it in); the second
  // from the other, and from the far side: two lines from one side only pull it over ----
  get ropeR() { return this.zone * FEEL.ropeRange; }
  get guarding() { return !!this.def.guard && this.guard !== 'open'; }
  rope() {
    const q = this._rope || (this._rope = {}), r = this.rig, s = this.storm, a = this.anchors[0]; q.near = this.dist <= this.ropeR; q.side = true;
    if (this.phase === 'hold' && a) { const g = Math.atan2(a.z - s.z, a.x - s.x) - Math.atan2(r.z - s.z, r.x - s.x); q.side = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) >= FEEL.ropeSide * Math.PI / 180; }
    q.ready = q.near && q.side; return q;
  }
  fireLine() {
    const G = this.G, s = this.storm, b = s.band, r = this.rig, by = this.role, c = this.cr; if (this.harpoonFly || this.reload > 0 || !b || this.result) return false;
    const q = this.rope(); if (!q.ready) { this.call(q.near ? 'FROM ITS FAR SIDE' : 'GET CLOSER', 'warn', 0.8, 1); return false; }
    const guarded = this.phase === 'hold' && this.guarding, from = this.seatMuzzle(_a).clone(); this.harpoonFly = { by, guarded }; this.reload = FEEL.ropeReload;
    G.audio.harpoon(); G.fx.shake(3); r.aim = Math.atan2(s.x - r.x, s.z - r.z);
    if (guarded && c) { s.seam(b, r.x, r.z, _b); c.act('swat', { side: c.sideFor(r.x, r.z), at: { x: (_b.x + from.x) / 2, y: (_b.y + from.y) / 2, z: (_b.z + from.z) / 2 } }); }
    // it flies at its body where the line will bite; a guarded storm meets it halfway with the back of its hand
    G.fx.launchHarpoon(from, (out) => (guarded ? out.copy(s.seam(b, r.x, r.z, out)).lerp(from, 0.5) : s.seam(b, r.x, r.z, out)), () => this.lineHit(by, guarded));
    return true;
  }
  lineHit(by, guarded) {
    const G = this.G, fx = G.fx, s = this.storm, b = s.band, c = this.cr; this.harpoonFly = null; fx.hideCable(0); if ((!this.pursuit && this.phase !== 'hold') || !b || this.result) return;
    if (guarded) { // swatted: the line falls slack, it laughs at you
      this.stats.swatted++; fx.puff(fx.bolt.position.x, fx.bolt.position.y, fx.bolt.position.z, 10, '#b89a58', 0.8); G.audio.deny(); G.audio.impact(); fx.shake(4);
      if (c) c.express('amused', 1.4); this.call('SWATTED: WAIT FOR ITS ARM TO DROP', 'bad', 1.3, 3); this.say('hurt'); return;
    }
    const p = this.bodyOf(by), L = Math.max(this.ropeR * 0.75, Math.hypot(s.x - p.x, s.z - p.z)); this.anchors.push({ by, x: p.x, z: p.z, L, tension: 0.4, stake: null }); this.stats.anchors++;
    G.audio.twang(); G.audio.stagger(); fx.hitStop(FEEL.hitStopHarpoon); fx.shake(9); s.seam(b, p.x, p.z, _a); fx.blowout(_a.x, _a.y, _a.z, 16, PALETTE.primary, 0.5);
    if (c) { c.flinch(1.2); c.express('pain', 1.1); } this.earn(6); if (this.anchors.length > 1) this.pinIt(); else this.hooked();
  }
  // one line in: it drags whoever holds it, and it will not last
  hooked() {
    const G = this.G; this.rec.chase[this.stage] = +(this.time - (this.bandAt || 0)).toFixed(1); this.phase = 'hold'; this.phaseT = 0; this.holdT = this.holdMax = this.p.rope; this.drag = 0; this.abortSeq(); this.clearHazards(true); this.wind = null; this.windWait = 0;
    this.guard = 'guard'; this.guardT = FEEL.guardCycle[0] + 1.5; this.clearCalls(); G.audio.roar(0.6); G.hud.burst('anchor', 'HARPOONED!', 'STEP 2 OF 5 · HOLD IT', 1600);
  }
  // held from both sides. Your rig's end goes to a stake in the ground, so the rig is free to fight; Winch digs her truck in
  pinIt() {
    const G = this.G, fx = G.fx; this.rec.harpoon.push(this.stats.swatted ? 'y' : 'g'); this.hideMark();
    for (const a of this.anchors) if (a.by === 'rig') { const p = this.bodyOf('rig'); a.by = 'stake'; a.x = p.x; a.z = p.z; a.stake = new THREE.Mesh(STAKE_GEO, this.stakeMat); a.stake.position.set(p.x, fx.ground(p.x, p.z), p.z); a.stake.scale.setScalar(1.6); G.scene.add(a.stake); } else if (a.by === 'harpoon') { const u = this.convoy.unit('harpoon'); u.tow = 0; u.anchored = true; }
    this.abortSeq(); this.endGrab(); this.melee = null; // (what it was in the middle of ends with the line: a swipe cut short here used to leave it never attacking again)
    this.phase = 'chase'; this.phaseT = 0; this.held = true; this.heldAt = this.time; this.holdT = 0; this.line = { anchors: true }; this.drag = 0; this.restrainStart(); this.attackT = 2.4; this.guard = 'open'; if (this.cr) { this.cr.stop(); this.cr.act('roar', { speed: 1.2, on: { impact: () => this.cr.release() } }); }
    fx.slowMo(0.35); fx.shake(10); G.audio.roar(0.9); this.clearCalls(); G.hud.burst('hooked', 'HELD FAST!', 'STEP 3 OF 5 · SHOOT IT', 1600);
  }
  // Winch's line goes; the stake still has it, so it is step 2 again
  snapLine() {
    const G = this.G, s = this.storm, u = this.convoy.unit('harpoon'); u.anchored = false; u.tow = 0; this.anchors = this.anchors.filter((a) => a.by !== 'harpoon'); this.hideCables(); this.leaveGun(); this.line = null; this.tether = null; s.tug = null;
    this.held = false; this.phase = 'hold'; this.phaseT = 0; this.holdT = this.holdMax = this.p.rope; this.guard = 'guard'; this.guardT = FEEL.guardCycle[0]; this.openT = 0; this.abortSeq(); this.endGrab(); this.melee = null;
    if (this.cr) { this.cr.stop(); this.cr.struggle = 0; this.cr.express('amused', 2.5); this.cr.act('taunt'); }
    G.audio.lineSnap(); G.audio.roar(0.8); G.fx.shake(10); this.clearCalls(); G.hud.burst('free', "WINCH'S LINE SNAPPED!", 'STEP 2 OF 5 · ROPE IT AGAIN', 1700);
  }
  // one line was not enough, and it has gone: it runs again, with less wind than it had
  loseIt() {
    const G = this.G; this.rec.harpoon.push('r'); this.stats.escapes = (this.stats.escapes || 0) + 1; this.clearLines(); this.hideMark(); this.abortSeq(); this.melee = null; this.phase = 'chase'; this.phaseT = 0; this.freshRun(FEEL.holdRecover); this.pace = undefined;
    if (this.cr) { this.cr.stop(); this.cr.struggle = 0; this.cr.express('amused', 2.5); } G.audio.lineSnap(); G.audio.roar(0.8); G.fx.shake(10); this.clearCalls(); G.hud.burst('free', 'THE LINE SNAPPED!', 'STEP 1 OF 5 · CHASE IT DOWN', 1700);
  }
  hideCables() { for (let i = 1; i < 5; i++) this.G.fx.hideCable(i); }
  clearLines() { for (const a of this.anchors) if (a.stake) this.G.scene.remove(a.stake); this.anchors = []; this.line = null; this.hideCables(); const u = this.convoy.unit('harpoon'); if (u) { u.anchored = false; u.tow = 0; } }
  hideMark() { if (this.mark) this.mark.ring.visible = this.mark.beam.visible = false; }
  // each step on one line: it drags the truck that holds it, swipes at whoever is near, and a beacon stands where the second line
  // has to come from, straight across from the first
  holdStep(dt) {
    const s = this.storm, r = this.rig, c = this.cr, G = this.G, fx = G.fx, t = this.time, a = this.anchors[0]; if (!a) return;
    const was = this.holdT; this.holdT -= dt; if (this.holdT <= 0 && !this.harpoonFly) { this.loseIt(); return; } if (was > 6 && this.holdT <= 6) { this.call('THE LINE IS GOING', 'bad', 1.4, 3); G.audio.strain && G.audio.strain(1.2, 0.8); }
    if (a.by !== 'stake') { // towed: never further from it than the line is long
      const p = this.bodyOf(a.by), dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d; a.tension = d / a.L; if (a.by === 'harpoon') p.tow = a.L;
      if (d > a.L) { p.x = s.x + nx * a.L; p.z = s.z + nz * a.L; if (p.vx !== undefined) { const k = (p.vx - s.vx) * nx + (p.vz - s.vz) * nz; if (k > 0) { p.vx -= nx * k; p.vz -= nz * k; } } if (Math.random() < dt * 22) fx.puff(p.x, fx.ground(p.x, p.z) + 0.8, p.z, 5, '#cdb27a', 0.7, 2); }
      a.x = p.x; a.z = p.z;
    } else { const dx = s.x - a.x, dz = s.z - a.z, d = Math.hypot(dx, dz) || 1; a.tension = d / a.L; if (d > a.L) { s.x = a.x + dx / d * a.L; s.z = a.z + dz / d * a.L; const k = (s.vx * dx + s.vz * dz) / d; if (k > 0) { s.vx -= dx / d * k; s.vz -= dz / d * k; } } }
    if (c) c.struggle = Math.min(1, 0.4 + 0.6 * Math.min(1, a.tension));
    // the beacon
    if (!this.mark) { const ring = new THREE.Mesh(POST_RING, this.postMat), beam = new THREE.Mesh(POST_BEAM, this.beamMat); ring.rotation.x = -Math.PI / 2; ring.renderOrder = beam.renderOrder = 4; G.scene.add(ring, beam); this.mark = { ring, beam, x: 0, z: 0, d: 0 }; }
    const M = this.mark, g = Math.atan2(s.z - a.z, s.x - a.x), D = this.ropeR - FEEL.ropeMarkR, q = this.rope(), can = this.role === this.need, go = can && q.ready && !this.guarding;
    M.x = s.x + Math.cos(g) * D; M.z = s.z + Math.sin(g) * D; M.d = Math.hypot(r.x - M.x, r.z - M.z); const y = fx.ground(M.x, M.z); M.ring.visible = M.beam.visible = true;
    M.ring.position.set(M.x, y + 0.6, M.z); M.beam.position.set(M.x, y, M.z); M.ring.scale.setScalar(FEEL.ropeMarkR * (1 + 0.05 * Math.sin(t * 6))); const w = go ? 6 : 4; M.beam.scale.set(w, 130, w);
    this.postMat.color.set(go || !can ? PALETTE.signal : q.ready ? PALETTE.accent : PALETTE.signal); this.beamMat.color.copy(this.postMat.color);
    // its guard: up, a lash at you if you are in reach, then open
    this.guardT -= dt;
    if (this.guardT <= 0 && !this.harpoonFly) {
      if (this.guard === 'guard') { this.guard = 'open'; this.guardT = FEEL.guardCycle[1]; if (c) { if (this.def.guard) c.release(); if (this.inReach && !this.dug && !c.busy && this.time - this.seatT > 2) this.swipe(true); } }
      else { this.guard = 'guard'; this.guardT = FEEL.guardCycle[0] * (0.8 + 0.4 * this.rg()); if (this.def.guard && c && (!c.action || c.action.free)) c.act('guard', { side: c.sideFor(r.x, r.z), hold: true }); }
    }
    if (this.guard === 'open' && c && c.action && c.action.name === 'swipe' && c.action.beat < 2) this.guardT = Math.max(this.guardT, 0.9); // the lash is not the opening: the recovery after it is
    if (c) c.mood = this.guard === 'open' && this.def.guard ? 'exhausted' : 'panic';
  }
  // the vehicle you left on the end of the first line: it is pulled along behind
  towAxes(p) { const s = this.storm, a = this.anchors[0], d = Math.hypot(s.x - p.x, s.z - p.z), e = Math.atan2(s.x - p.x, s.z - p.z) - p.heading, k = this._tow || (this._tow = {}); k.steer = clamp(-2 * Math.atan2(Math.sin(e), Math.cos(e)), -1, 1); k.throttle = d > a.L * 0.92 ? 0.7 : d < a.L * 0.7 ? -0.3 : 0.2; return k; }
  // how angry it is on the two lines, 0..1: it builds all the way down to its last strength
  get rage() { return this.held ? clamp((this.stage + 1 - this.hp / this.stageMax) / this.storm.bands.length, 0, 1) : 0; }
  // the lines drawn: from whoever holds each to its body, taut as it pulls
  drawLines(t) {
    const s = this.storm, b = s.band, fx = this.G.fx; if (!b) return;
    const tie = { v: Math.max(0.05, b.v - s.heartR * 1.7 / s.height) }; // (2.49: tied under its heart, not across it: the heart is what you aim at)
    this.anchors.forEach((a, i) => {
      if (i > 3) return; if (a.by === 'stake') _a.set(a.x, fx.ground(a.x, a.z) + 4.5, a.z); else if (a.by === 'harpoon') { const u = this.convoy.unit('harpoon'); this.convoy.muzzle(u, _a); a.x = u.x; a.z = u.z; } else this.bodyOf('rig').muzzle(_a);
      s.seam(tie, a.x, a.z, _b); const tg = this.tether ? this.tether.out.tension : a.tension; fx.setCable(1 + i, _a, _b, Math.max(0.3, tg), t, 2.6);
    });
  }
  // the line bites, and the storm is restrained, not tamed: from here it fights the line (src/tether.js). G.tetherSeed replays one.
  // (2.49: the seed is the fight's, drawn once; caught again, it fights the line a new way, the same new way for everyone)
  restrainStart() { const G = this.G; if (!this.pins) this.tetherSeed = (G.tetherSeed ?? this.rt() * 4294967296) >>> 0; this.pins = (this.pins || 0) + 1; this.tether = new Tether(this.def.tether, (this.tetherSeed + (this.pins - 1) * 7919) >>> 0); this.mercyT = 0; this.taughtLunge = false; }
  // each step on the line: the tether decides what the funnel does about it, and the encounter answers (marks, sound, shake)
  restrain(dt) {
    const G = this.G, fx = G.fx, s = this.storm, te = this.tether, r = this.rig, bus = this.phase === 'rip' && this.role === 'dorothy' && !this.result, fight = this.phase === 'chase' && !this.dug && !this.result, wall = fight ? s.killRadius : this.dropR - FEEL.dropMargin + TETHER.hitPad;
    this.mercyT = Math.max(0, this.mercyT - dt);
    // no lunge is aimed at a bus that has just been hit, is in the air, or has a satellite twister on it
    let mercy = this.mercyT > 0 || r.stun > 0 || r.air > 0 || this.view === 'gun'; // (nor at a truck you are not steering)
    if (bus && !mercy) for (const st of this.sats) if (!st.dead && Math.hypot(r.x - st.storm.x, r.z - st.storm.z) < TETHER.satGuard) { mercy = true; break; }
    const c = this.tc || (this.tc = {}); c.left = fight ? 15 * (1 - this.rage) : this.hookT; c.rip = bus || (fight && this.dist < 260); c.bus = bus || fight; c.bx = r.x - s.ax; c.bz = r.z - s.az; c.wall = wall; c.mercy = mercy; // 2.49: held, it lunges harder the weaker it gets
    c.near = bus ? clamp(1 - (this.ringDist - this.dropR) / TETHER.nearRange, 0, 1) : 0; // it lashes out at whatever gets close
    s.tug = te.update(dt, c);
    if (te.ev && te.tier > 0) this.lungeCue(te.ev, c, wall);
    const cr = this.cr; if (cr && cr.action && cr.action.name === 'struggle') { cr.action.at = { x: s.ax + te.dx * 200, y: s.groundY, z: s.az + te.dz * 200 }; cr.struggle = te.dangerous ? 1 : 0.5; } // 2.42: it hauls the way it lunges
    // the ground it tears up as it goes, at the leading edge of the wall
    if (te.dangerous && te.step !== 'windup' && Math.random() < dt * (te.tier === 2 ? 26 : 14)) { const px = s.x + te.dx * (wall - 4) + rand(-9, 9), pz = s.z + te.dz * (wall - 4) + rand(-9, 9); fx.puff(px, fx.ground(px, pz) + 2, pz, 12 + te.tier * 3, '#6e5637', 0.9, 5); }
  }
  // a dangerous lunge, as the player gets it: winding up (it leans, the line groans, the ground is marked if it can reach you), going, hauled back
  lungeCue(ev, c, wall) {
    const G = this.G, fx = G.fx, s = this.storm, te = this.tether, violent = te.tier === 2;
    if (ev === 'windup') {
      const threat = te.reaches(c), tx = te.targetX(), tz = te.targetZ(); G.audio.strain(te.stepDur, violent ? 1 : 0.55);
      if (violent || threat) fx.telegraph(s.ax + tx, s.az + tz, wall, te.landsIn, null, { track: (e) => { e.x = s.ax + tx; e.z = s.az + tz; } }); // where the wall will be: the storm's own magenta
      if (!this.taughtLunge && !this.cine) { this.taughtLunge = true; this.call('IT IS FIGHTING THE LINES', 'warn', 1.8); }
      else if (threat) this.call('IT IS LUNGING', 'bad', Math.min(1.6, te.landsIn));
    } else if (ev === 'lunge') {
      G.audio.gust(); if (violent) G.audio.boom(0.35);
      const k = clamp(1 - (this.dist - wall) / 140, 0, 1); if (k > 0) fx.shake(TETHER.shake[te.tier] * k);
    } else if (ev === 'recoil') G.audio.twang();
  }
  // at the foot of the funnel: she goes over the tailgate
  dropDorothy() {
    const G = this.G, r = this.rig, s = this.storm, d = this.ringDist || 1; this.dropped = true;
    r.vx *= 0.35; r.vz *= 0.35; r.speed *= 0.35; r.immune = Math.max(r.immune, 1.2); // brakes on as she goes: a second to turn away before the wall can hurt you
    // set down on the ring, toward its anchor, and nothing is aimed at the bus while she goes over the tailgate
    const x = r.x + (this.ringX - r.x) / d * 6, z = r.z + (this.ringZ - r.z) / d * 6; this.mercyT = TETHER.mercy; this.dorothy.position.set(x, G.world.heightAt(x, z), z); this.dorothy.rotation.y = Math.random() * 6; this.dorothy.visible = true;
    G.audio.thump(); G.audio.ready_(); G.fx.shake(6); G.fx.hitStop(0.05); G.fx.puff(x, this.dorothy.position.y + 1, z, 10, '#cdb27a', 0.8); G.fx.ringAt(x, this.dorothy.position.y + 2, z, 16, PALETTE.signal, 0.45); this.call('DOROTHY IS DOWN: DEPLOY', 'good', 1.6);
  }
  // the sensors go: up the funnel, and the camera with them. The bus is Doc's again and gets out of there. Then the seat is Sparks'.
  sendDorothy() {
    const G = this.G, s = this.storm; if (this.phase !== 'rip' || this.result || !this.dropped) return false;
    _a.copy(this.dorothy.position); _a.y += 3; this.rec.dorothy.push(this.rec.busHits ? 'y' : 'g'); this.leaveUnit(); const r = this.rig;
    this.phase = 'dorothy'; this.phaseT = 0; this.stats.dorothys++; G.audio.probeLaunch(); this.clearHazards(true); r.immune = Math.max(r.immune, FEEL.dorothySeconds + 0.6);
    if (this.callout && this.calloutT > 0 && /^DOROTHY IS DOWN/.test(this.callout.text)) { this.callout.moot = true; this.calloutT = 0; } // done: it must not hang over her flight (2.24); moot, not cut short (2.25)
    this.callQ = this.callQ.filter((c) => !/^DOROTHY IS DOWN/.test(c.text));
    this.cine = { kind: 'pod', pos: G.fx.swarmCenter, at: this.time }; this.call('DOROTHY IS FLYING', 'good', 1.6);
    G.fx.flashAt(_a.x, _a.y, _a.z, 12, PALETTE.signal, 0.3); G.fx.launchSwarm(_a, s, FEEL.dorothySeconds, () => {
      this.cine = null; this.sawCine('dorothy'); this.skipped = false; if (this.phase !== 'dorothy') return; G.hud.burst('rundown', 'CORE CRITICAL!', 'STEP 5 OF 5 · ROCKET', 1600);
      this.phase = 'kill'; this.phaseT = 0; this.killT = this.p.kill; this.reload = 0; s.thinTarget = Math.max(0.28, s.thinTarget * this.p.dorothyThin); // (the seat is Sparks', and you take it yourself)
      G.audio.ping(); G.audio.dorothy(); G.audio.stagger(); G.fx.flash(0.6, PALETTE.signal); G.fx.shake(9); G.fx.hitStop(0.06); G.sky.strike(1); this.earn(10);
      for (let i = 0; i < 4; i++) { s.spineAt(0.1 + i * 0.09, _a); G.fx.blowout(s.x + _a.x, s.groundY + (0.1 + i * 0.09) * s.height, s.z + _a.z, 16, PALETTE.accent, 0.4); }
    });
    return true;
  }
  // phase 5, from Sparks' rocket truck: the launcher is locked on the core. The camera rides with the rocket.
  killShot() {
    const G = this.G, r = this.rig; if (this.phase !== 'kill' || this.reload > 0 || this.result) return false;
    if (this.dist > FEEL.rocketRange) { this.call('OUT OF RANGE', 'warn', 0.7); return false; }
    if (!this.tries || this.tries.rockets <= 0) return false;
    this.tries.rockets--; this.reload = FEEL.rocketReload; G.audio.rocket(); G.fx.shake(4); this.rkOpen = this.coreOpen; // fired into an open wall: it holds open for this rocket
    this.seatMuzzle(_a); G.fx.flashAt(_a.x, _a.y, _a.z, 7, '#ffb14a', 0.12); G.fx.puff(_a.x, _a.y, _a.z, 5, '#e9e2cc', 0.5, 2);
    // 2.29: dumb-fire. It flies straight along the sights; it kills only if it meets the core while the wall is open
    const gn = this.gn, from = _a.clone(), aimD = gn.weak.distanceTo(from), range = gn.leadOn ? gn.lead.distanceTo(from) : aimD;
    const rk = G.fx.shell('rocket', from, gn.zeroed(from, range, _c).multiplyScalar(FEEL.killSpeed), 0, (p) => (p.distanceTo(gn.weak) < gn.weakR * FEEL.killHit ? (this.coreOpen ? 'hit' : 'wall') : p.distanceTo(from) > Math.max(aimD, range) + 50 ? 'miss' : null), (res, pt) => {
      this.cine = null; this.skipped = false; this.rkOpen = false; if (this.phase !== 'kill' || this.result) return;
      if (res === 'hit') { this.sawCine('kill'); this.rec.kill.push(this.killT >= this.p.kill / 2 ? 'g' : 'y'); this.impact = pt.clone(); this.rocketHit(pt); return; } // impact: where the camera watches it die (2.24)
      G.fx.explode(pt.x, pt.y, pt.z, res === 'wall' ? 18 : 10); G.audio.boom(0.6); this.missed(res === 'wall' ? 'wall' : 'rocket', this.tries.rockets);
    });
    this.cine = { kind: 'rocket', pos: rk.p, at: this.time }; G.fx.slowMo(0.5); r.immune = Math.max(r.immune, 1.5);
    return true;
  }
  satsTick(dt) { this.satK = clamp(this.satK + dt * (this.held && this.phase === 'chase' && this.openT > 0 ? -5 : 1 / FEEL.telegraphMin), 0, 1); }
  get satsBite() { return this.satK >= 1; }
  killSat(st) {
    if (st.dead) return; const G = this.G, q = st.storm; st.dead = true; q.die(); this.stats.sats++; this.earn(5);
    G.fx.burst(q.x, q.groundY + 16, q.z, 16, ['#5d6b62', '#b89a58', '#1d2a2b'], 8); G.audio.boom(0.7); this.call('SATELLITE DOWN', 'good', 0.8, 1);
  }
  // where a satellite twister is `ahead` s from now: it orbits the anchor on a breathing radius (the Sisters' heart hops into one, so it is led there)
  satAt(st, ahead, out) { const s = this.storm, a = st.ang + s.spin * 0.55 * ahead, rad = 78 + 38 * Math.sin(((st.t || 0) + ahead) * 0.55 + st.i * 2.1); return out.set(s.ax + s.vx * ahead + Math.cos(a) * rad, st.storm.groundY + 30, s.az + s.vz * ahead + Math.sin(a) * rad); } // (the anchor travels at vx,vz)
  aimPoint(out) { const s = this.storm, b = s.band, u = this.seatAt; return b && s.alive ? s.seam(b, u.x, u.z, out) : out.set(s.x, s.groundY + 30, s.z); }
  rocketHit(pt) {
    const G = this.G; G.fx.explode(pt.x, pt.y, pt.z, 28); G.audio.boom(1); G.fx.shake(FEEL.shakeRocket * 1.6); this.storm.hit = 1;
    if (this.result || this.phase !== 'kill') return;
    this.stats.direct++; G.hud.burst('kill', 'DIRECT HIT!', this.storm.bandsLeft <= 1 ? 'IT IS COMING APART' : ''); this.ripBand();
  }
  // what the big button says. In the wrong vehicle for this step it is the switch itself, and says to whose
  actionState() {
    const ph = this.phase, d = this.dist, m5 = (v) => Math.max(5, Math.round(v / 5) * 5);
    if (ph === 'dorothy') return { label: 'DOROTHY', ready: false, fill: 0, hint: 'AWAY' };
    if (this.sp.busy) return { label: 'HARPOON', ready: false, fill: 0, hint: 'NOT NOW' }; // (the elevator coming down: nothing else)
    if (!this.result && this.role !== this.need) return { label: DRIVER[this.need], switch: this.need, ready: this.canSwitch, danger: true, fill: 0, hint: 'SWITCH TO' };
    if (this.pursuit || ph === 'hold') {
      const q = this.rope(), wait = this.reload > 0 || !!this.harpoonFly, shut = ph === 'hold' && this.guarding;
      return { label: 'HARPOON', ready: q.ready && !wait, danger: q.ready && !shut, hot: q.ready && !shut && !wait, fill: q.ready ? 0 : clamp(1 - (d - this.ropeR) / 300, 0, 1), hint: this.harpoonFly ? 'AWAY' : wait ? 'RELOADING' : q.ready ? (shut ? 'GUARDED' : 'NOW') : d > this.ropeR ? `${m5(d - this.ropeR)} M` : 'FAR SIDE' };
    }
    if (ph === 'chase' || ph === 'surge') { const reach = d <= this.zone * FEEL.wheelGunRange, up = ph === 'chase'; return { label: 'FIRE', ready: reach && up, hot: reach && up && this.openT > 0, hold: true, fill: 0, hint: !up ? 'GET CLEAR' : !reach ? `${m5(d - this.zone * FEEL.wheelGunRange)} M` : this.openT > 0 ? 'IT IS OPEN' : 'KEEP FIRING' }; } // (2.42) (HOLD until 2.45: on a fire button that reads as cease fire)
    if (ph === 'rip') return this.dropped ? { label: 'DEPLOY', ready: true, danger: true, fill: 0, hint: `${Math.ceil(this.hookT)} s` } : { label: 'DOROTHY', ready: false, fill: 0, hint: `${Math.max(0, Math.round((this.ringDist - this.dropR) / 5) * 5)} M` };
    if (ph === 'kill') return { label: 'ROCKET', ready: this.reload <= 0, danger: true, fill: 0, hint: `${Math.ceil(this.killT)} s` };
    return { label: 'GUNS', ready: false, fill: 0, hint: '' };
  }

  // ---- damage both ways ----
  damageStorm(n, pt, crit) {
    if (this.phase !== 'chase' || this.result) return;
    // 2.48: what it does at a threshold it does once: it heals a sliver between two hits (feeding), and used to cross the same line twice,
    // grabbing a truck it had just grabbed. A real meal (over 5% of the band) arms them again
    if (this.hp / this.stageMax > (this.low ?? 1) + 0.05 || this.low === undefined) this.low = this.hp / this.stageMax;
    const was = this.low; this.hp -= n; const is = this.hp / this.stageMax; this.low = Math.min(this.low, is); this.storm.hit = Math.max(this.storm.hit || 0, crit ? 1 : 0.6);
    if (this.grab) this.grab.got += n; // shooting your way out of a grab (2.29)
    else if (this.held && is > 0 && !(this.view === 'drive' && this.dist > this.zone)) for (const th of (this.def.twist && this.def.twist.grabs) || []) if (was > th && is <= th) { this.startGrab(); break; } // (2.42: at the wheel too; 2.48: not a truck it cannot reach, which it let go of a frame later)
    // a band fails in stages you can see and hear: it cracks at two thirds, it is coming apart at one third
    for (const th of [0.66, 0.33]) if (was > th && is <= th && is > 0 && pt) {
      const G = this.G; G.fx.blowout(pt.x, pt.y, pt.z, 22, th > 0.5 ? PALETTE.primary : PALETTE.accent, 0.35); G.audio.crack(); G.audio.stormCrack(th < 0.5); G.fx.shake(4); this.call(th > 0.5 ? 'IT IS CRACKING' : 'IT IS COMING APART', 'good', 0.8, 1);
    }
    if (this.hp <= 0) {
      this.hp = 0; const G = this.G, s = this.storm;
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, rr = s.radiusAt(0.1) * 1.4; G.fx.explode(s.x + Math.cos(a) * rr, s.groundY + 18 + Math.random() * 30, s.z + Math.sin(a) * rr, 14); }
      if (s.bandsLeft > 1) { this.clearCalls(); this.call('TORN OPEN', 'good', 0.75, 4); G.hud.burst('torn', 'TORN OPEN!', `${s.bandsLeft - 1} TO GO`); this.ripBand(); return; }   // a phase lost: it tears, roars, surges and runs, and comes back angrier
      // 2.49: weakened, on its two lines: it is Doc's turn
      this.phase = 'rip'; this.phaseT = 0; this.hookT = this.p.hook; this.dropped = false; this.dorothy.visible = false; this.rec.busHits = 0; this.tries = { drums: FEEL.dorothyDrums, rockets: FEEL.killRockets }; this.endGrab(); this.wind = null; this.abortSeq(); this.melee = null; this.openT = 0; this.leaveGun();
      if (this.cr) { this.cr.stop(); this.cr.express('surprised', 0.8); this.cr.fray = Math.max(this.cr.fray, 0.5); this.cr.act('struggle', { hold: true }); }
      G.audio.stagger(); G.audio.roar(0.8); G.audio.boom(0.9); G.fx.hitStop(0.08); G.fx.shake(11); G.fx.flash(0.6); G.sky.strike(0.8); this.clearCalls(); G.hud.burst('weak', 'WEAKENED!', 'STEP 4 OF 5 · DOROTHY', 1600); this.clearHazards(true);
    }
  }
  // ---- 2.29: the storm grabs back. Halfway through a band (twice for Agnes) it reaches for the truck and drags it toward the
  // funnel; put FEEL.grabBreak of a band into its heart in FEEL.grabSeconds and you tear free, or it keeps you: hull, and flung ----
  startGrab() {
    const G = this.G; this.stats.grabs++; this.grab = { t: FEEL.grabSeconds, need: this.stageMax * FEEL.grabBreak, got: 0, pull: (this.def.twist && this.def.twist.pull) || 1 };
    this.abortSeq(); const c = this.cr, r = this.rig; if (c) { this.grab.act = c.act('reach', { side: c.sideFor(r.x, r.z), at: { x: r.x, y: r.y, z: r.z }, hold: true }); c.express('amused', 1.5); } // 2.42: its hand, round your truck
    this.openT = Math.max(this.openT, FEEL.grabSeconds); // while it holds you its guard is down: shoot it loose
    G.hud.burst('grab', 'GRAB!', 'SHOOT THE HEART TO BREAK FREE'); G.audio.roar(0.7); G.audio.gust(); G.fx.shake(10); G.fx.flash(0.35, PALETTE.accent); this.clearCalls(); this.call('IT HAS YOU', 'bad', 1.2, 4);
  }
  holdGrab(dt, nx, nz) {
    const g = this.grab, G = this.G, fx = G.fx, r = this.rig, s = this.storm;
    if (this.result || this.phase !== 'chase' || !s.alive || (this.view === 'drive' && this.dist > this.zone)) { this.endGrab(); return; } // over, or you drove out of it
    if (g.act) { g.act.at.x = r.x; g.act.at.y = r.y; g.act.at.z = r.z; }
    g.t -= dt; fx.shake(2.5); if (Math.random() < dt * 26) fx.puff(r.x - nx * (8 + Math.random() * 30), r.y + 2 + Math.random() * 5, r.z - nz * (8 + Math.random() * 30), 6, '#b89a58', 0.6, 2, -nx * 24, -nz * 24);
    if (g.got >= g.need) { // torn free: it reels
      this.endGrab(); this.stats.freed++; s.hit = 1; this.attackT = Math.max(this.attackT, 2.2); r.addBoost(0.3); this.earn(6); this.opening('grab'); if (this.cr) this.cr.flinch(1.5);
      this.gn.placeSeam(0); const W = this.gn.weak; fx.blowout(W.x, W.y, W.z, 26, PALETTE.primary, 0.6); fx.hitStop(0.08); fx.shake(9); G.audio.twang(); G.audio.boom(0.7);
      G.hud.burst('broke', 'BROKE FREE!', 'IT REELS'); this.call('BROKE FREE', 'good', 1.0, 3);
    } else if (g.t <= 0) { // it kept you
      this.endGrab(); if (this.hurt(FEEL.grabHull) && r.hull > 0) { r.fling(nx, nz, 26, 7); this.call('IT HAD YOU', 'bad', 1.0, 3); }
    }
  }
  endGrab() { const g = this.grab; this.grab = null; if (g && g.act && this.cr && this.cr.action === g.act) this.cr.release(); }
  hurt(n, key = 'hurt') {
    if (this.dug || !this.rig.damage(n)) return false; // (dug in on the line in Winch's truck you cannot drive, so nothing is thrown at your account)
    this.stats.hits++; this.mercyT = TETHER.mercy; this.dmgBy[this.dist < this.reach + 10 ? 'close' : 'far'] += n; // 2.43: the wreck's advice reads it
    if (this.view === 'gun' && this.phase === 'chase') this.attackT = Math.max(this.attackT, FEEL.gunnerMercy); // hit on the gun, where you cannot dodge: it does not throw again at once
    if (this.pursuit) this.ai.breathe(INSTINCT.hitBack); // 2.42: it landed one: it gets some wind back
    if (this.view === 'drive' && this.phase === 'chase') this.attackT = Math.max(this.attackT, FEEL.wheelMercy); // and gives you a moment to get going again
    if (this.cr && !this.cr.dead) { this.cr.express('amused', 1.6); if (this.pursuit && !this.cr.busy && Math.random() < 0.35) this.cr.act('taunt'); }
    if (this.phase === 'rip') this.rec.busHits++; else if (this.view === 'drive' && this.phase !== 'kill') this.rec.wheel[this.stage] = (this.rec.wheel[this.stage] || 0) + n;
    const fx = this.G.fx; fx.hitStop(FEEL.hitStopHull); fx.shake(FEEL.shakeHull); fx.flash(0.5, PALETTE.accent); this.G.audio.hurt(); if (Math.random() < 0.6) this.say(key);
    fx.puff(this.rig.x, this.rig.y + 2, this.rig.z, 9, '#2a2f30', 0.8);
    if (this.rig.hull <= 0) this.end(false, 'wrecked'); return true;
  }

  // will this piece land on the truck, where the truck will be when it lands? (On the gun you cannot see the circle on the
  // ground: the HUD marks these pieces in the air, and the coach line names them.)
  willHit(z) { if (!z || z.state !== 'fly' || z.ranging) return false; const r = this.rig, h = z.h, left = Math.max(0, h.dur - h.t); return Math.hypot(h.tx - r.x - r.vx * left, h.tz - r.z - r.vz * left) < z.rad * FEEL.threatMargin; }
  // something is coming down on you and you are steering out from under it: the game does not take the wheel off you now
  // (it waits for it to land, never more than FEEL.seatWait)
  dodging() { const r = this.rig; if (this.inZone && this.zoneT > FEEL.seatWait) return false; return this.hz.some((z) => { if (z.state !== 'fly') return false; const left = Math.max(0, z.h.dur - z.h.t); return Math.hypot(z.h.tx - r.x - r.vx * left, z.h.tz - r.z - r.vz * left) < z.rad * 2.4 + 8; }); } // where it lands, against where you will be

  // ---- wreckage: thrown at where you are going, marked on the ground, shootable in the air ----
  throwAt(kind, lead, lateral, extra = 0, ranging = false, beside = false) {
    // on the gun the only answer is to shoot it down, so it hangs in the air a little longer for you (FEEL.gunnerAir)
    if (this.heldKind) { kind = this.heldKind; this.heldKind = null; } // 2.42: the first piece is what it tore up and carried
    const G = this.G, r = this.rig, s = this.storm, big = BIG.includes(kind), dur = Math.max(FEEL.telegraphMin, (big ? 1.9 : 1.55) * this.p.tele) + extra + (this.view === 'gun' ? FEEL.gunnerAir : 0);
    const sp = Math.hypot(r.vx, r.vz), ux = sp > 4 ? r.vx / sp : Math.sin(r.heading), uz = sp > 4 ? r.vz / sp : Math.cos(r.heading);
    const tx = clamp(r.x + ux * Math.max(18, sp * dur * lead) - uz * lateral, -1480, 1480), tz = clamp(r.z + uz * Math.max(18, sp * dur * lead) + ux * lateral, -1480, 1480);
    s.spineAt(0.2, _a); const from = this.throwFrom || { x: s.x + _a.x, y: s.groundY + s.height * 0.2, z: s.z + _a.z };
    const h = G.fx.hazard(kind, from, { x: tx, y: G.fx.ground(tx, tz) + 1, z: tz }, dur); if (!h) return; if (this.throwFrom) h.s0 = h.s1 * 2.2; // (2.42: from its hand)
    // it is thrown at where you will be, and corrects in flight until it locks: the last stretch is yours to dodge
    if (kind === 'cow' && this.time - (this.mooT || -9) > 1.6) { this.mooT = this.time; G.audio.moo(); if (Math.random() < 0.4) this.call('COW', 'bad', 0.7, 1); }
    const rad = big ? 10 : 7.5, lock = dur - Math.max(0.75, dur * 0.42), off = { x: -uz * lateral, z: ux * lateral };
    // a ranging shot is never aimed at you: it holds its place beside the truck, in the truck's own frame, all the way down
    const track = ranging ? (e) => { const left = Math.max(0, h.dur - h.t), q = this.rig, sp = Math.hypot(q.vx, q.vz) || 1; e.x = clamp(q.x + q.vx * left - q.vz / sp * lateral, -1480, 1480); e.z = clamp(q.z + q.vz * left + q.vx / sp * lateral, -1480, 1480); h.tx = e.x; h.tz = e.z; h.ty = G.fx.ground(e.x, e.z) + 1; }
      : (e, dt) => { const left = Math.max(0.2, h.dur - h.t), k = Math.min(1, dt * 4); e.x += (clamp(r.x + r.vx * left * lead + off.x, -1480, 1480) - e.x) * k; e.z += (clamp(r.z + r.vz * left * lead + off.z, -1480, 1480) - e.z) * k; h.tx = e.x; h.tz = e.z; h.ty = G.fx.ground(e.x, e.z) + 1; };
    const tele = G.fx.telegraph(tx, tz, rad, dur + 0.05, null, { lock: ranging ? dur + 1 : lock, track });
    const hp = big ? FEEL.wreckHpBig : FEEL.wreckHp; this.hz.push({ h, big, hp, max: hp, rad, state: 'fly', tele, ranging, beside });
  }
  dropHazard(z, how) { // shot down, landed small, or blasted
    const G = this.G, h = z.h; if (z.tele) { z.tele.on = false; z.tele.g.visible = false; }
    if (how !== 'land') { // it comes apart in its own colours, still carrying the way it was going
      const k = h.landed ? 0 : 0.3 / h.dur; G.fx.burst(h.x, h.y, h.z, z.big ? 15 : 9, TARGET[h.kind].cols, z.big ? 11 : 6, (h.tx - h.fx) * k, 3, (h.tz - h.fz) * k);
      G.audio.crack(); if (z.big) G.audio.boom(0.55); this.stats.shot++; this.earn(this.view === 'gun' ? 4 : 2); this.rig.addBoost(FEEL.boostFromKill * (z.big ? 2 : 1));
    }
    G.fx.freeHazard(h); z.state = 'gone';
  }
  clearHazards(all) { for (const z of this.hz) if (z.state !== 'gone' && (all || z.state === 'fly')) this.dropHazard(z, 'land'); this.hz.length = 0; this.G.fx.clearTelegraphs(); }
  attack() {
    const stage = Math.min(this.stage, this.def.attacks.length - 1), list = this.def.attacks[stage], THROWS = ['debris', 'big', 'field'];
    const G = this.G, fx = G.fx, r = this.rig, pick = (a) => a[(this.ra() * a.length) | 0], rand = (a, b) => this.ar(a, b), c = this.cr;
    // its first throw of the fight is a ranging shot: one piece, a truck's width wide. Then never two attacks in a row
    // that throw nothing (lightning, crosswind), so the wreckage keeps coming.
    // On the gun the truck holds a steady line and cannot dodge: a throw aimed at it always arrives. So there the storm
    // throws at most one piece per attack that will hit, and never in two attacks running; the rest land beside the truck,
    // and the ring (hud.js) says which is which. The side and the distance are drawn for every attack, whatever the seat,
    // so the day's storm makes the same draws for everyone.
    const gun = this.view === 'gun', ws = this.ra() < 0.5 ? 1 : -1, wb = this.ra(), aimed = !gun || !this.lastAimed, beside = (rad, side = ws) => side * rad * (1.6 + 0.5 * wb);
    let kind = this.attacks === 0 ? 'ranging' : pick(list);
    if (this.lesson && (kind === 'crosswind' || kind === 'lightning') && !this.lesson.allows(kind)) kind = list.find((k) => THROWS.includes(k)) || 'debris'; // 2.43: not while the first pursuit is still being taught
    if (kind !== 'ranging' && !THROWS.includes(kind) && !THROWS.includes(this.lastAttack) && this.lastAttack) kind = pick(list.filter((k) => THROWS.includes(k)));
    // 2.42: in reach of its arms, run down and fighting, it swipes or slams as often as it throws (you at the wheel: on the turret
    // you cannot dodge, so it keeps to throwing there)
    const melee = this.ra();
    if (c && !c.dead && kind !== 'ranging' && this.held && !gun && this.dist < c.armLen * 0.92 && melee < 0.5 + 0.2 * this.rage) { this.attacks++; this.lastAttack = 'debris'; if (melee < 0.3 || this.dist < 60) this.swipe(); else this.slam(); return; }
    this.attacks++; this.lastAttack = kind === 'ranging' ? 'debris' : kind; if (THROWS.includes(kind)) this.lastAimed = aimed; else if (kind === 'ranging') this.lastAimed = false;
    let go = null, carry = 'small';
    if (kind === 'ranging') { const side = this.ra() < 0.5 ? 1 : -1, k = pick(SMALL); go = () => { this.throwAt(k, 1.0, side * FEEL.rangingWide, 0, true); G.audio.whistle(1.3); }; }
    else if (kind === 'debris') { const n = this.def.volley[stage] + (this.rematch ? 1 : 0), ks = [], lats = []; for (let i = 0; i < n; i++) { ks.push(pick(SMALL)); lats.push(i ? rand(-13, 13) : rand(-1.5, 1.5)); } go = () => { for (let i = 0; i < n; i++) { const far = gun && (i > 0 || !aimed); this.throwAt(ks[i], 1.0 + i * 0.14, far ? beside(7.5, i % 2 ? -ws : ws) + lats[i] * 0.1 : lats[i], i * 0.16, false, far); } G.audio.whistle(1.3); }; }
    else if (kind === 'big') { const lat = rand(-3, 3), k = pick(BIG); carry = 'big'; go = () => { this.throwAt(k, 1.0, aimed ? lat : beside(10), 0, false, !aimed); G.audio.whistle(1.7); this.call('INCOMING', 'bad', 0.9); }; }
    else if (kind === 'field') { const gap = gun ? -1 : (this.ra() * 4) | 0, ks = [-21, -7, 7, 21].map((o, i) => (i % 2 ? pick(BIG) : pick(SMALL))), lats = [0, 1, 2, 3].map(() => rand(-2, 2)); carry = 'big';
      go = () => { [-21, -7, 7, 21].forEach((o, i) => { if (i !== gap && !(gun && (i === 0 || i === 3))) this.throwAt(ks[i], 1.0, (gun ? (i === 1 ? beside(10) : aimed ? 0 : beside(7.5, -ws)) : o) + lats[i], i * 0.1, false, gun && !(i === 2 && aimed)); }); G.audio.whistle(1.8); this.call('DEBRIS FIELD', 'bad', 1.1); }; } // on the gun: the armour comes down beside you, and the small piece is the one at you (or beside you too, on the other side)
    if (go) { if (c && !c.dead) this.grabThrow(carry, go); else go(); return; }
    if (kind === 'lightning') {
      const dur = Math.max(FEEL.telegraphMin, 1.3 * this.p.tele), lock = dur - 0.5;
      if (c && !c.busy) c.act('roar', { speed: 1.6, on: { impact: () => c.release() } }); // it calls it down
      fx.telegraph(r.x, r.z, 11, dur, (e) => {
        const y = fx.ground(e.x, e.z); fx.lightning.play(e.x, y, e.z, 120, 170, { ground: true, fps: 30 }); fx.lightning.play(e.x + 6, y, e.z - 4, 90, 150, { ground: true, fps: 36, rot: 0.1 });
        G.sky.strike(1); fx.flash(0.7); G.audio.thunder(); fx.shake(6); const d = Math.hypot(r.x - e.x, r.z - e.z); if (d < 10.5) this.hurt(FEEL.dmgLightning); else if (d < 24) this.closeCall();
        this.opening('lightning');
      }, { lock, track: (e, dt) => { const k = Math.min(1, dt * 5), lead = this.view === 'gun' ? 0.16 : 0.3; e.x += (r.x + r.vx * lead - e.x) * k; e.z += (r.z + r.vz * lead - e.z) * k; } }); // on the gun you cannot swerve: it trails a truck at speed and finds a slow one
      G.audio.warn();
    } else if (kind === 'crosswind') { const side = this.ra() < 0.5 ? 1 : -1; this.windWait = Math.max(FEEL.telegraphMin, 0.95 * this.p.tele); this.windSide = side; this.call(side > 0 ? 'CROSSWIND  >>>' : '<<<  CROSSWIND', 'bad', this.windWait + 0.4); G.audio.warn(); }
  }

  // ---- 2.42: what it throws, it reaches for. A prop off the plains near its foot (a car, a tree, a cow, a bale, a sign or a
  // length of fence: whatever is there), or a fistful of the dirt it is chewing; carried up behind it, wound up, thrown ----
  grabThrow(carry, go) {
    const c = this.cr, s = this.storm, G = this.G, w = G.world, r = this.rig, big = carry === 'big', R = c.armLen * 0.78, toward = Math.atan2(r.z - s.z, r.x - s.x);
    let best = null, bs = -1e9;
    w.near(s.x, s.z, R, (p) => { if (p.state !== 0 || p.belt) return; const k = PROP_KIND[p.type]; if (!k || BIG.includes(k) !== big) return; const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < s.eatRadius + 6 || d > R) return;
      const sc = -d * 0.4 + 60 * Math.cos(Math.atan2(p.z - s.z, p.x - s.x) - toward) + (k === 'car' || k === 'cow' ? 25 : 0); if (sc > bs) { bs = sc; best = p; } });
    const kind = best ? PROP_KIND[best.type] : big ? (Math.random() < 0.5 ? 'tractor' : 'car') : SMALL[(Math.random() * SMALL.length) | 0];
    const ga = toward + (Math.random() - 0.5) * 1.4, gr = s.eatRadius + 14, at = best ? { x: best.x, y: best.y, z: best.z } : { x: s.x + Math.cos(ga) * gr, y: G.fx.ground(s.x + Math.cos(ga) * gr, s.z + Math.sin(ga) * gr), z: s.z + Math.sin(ga) * gr };
    const side = c.sideFor(at.x, at.z), speed = this.held ? 1.3 : 1.15, seq = { side, kind, prop: best, go };
    this.abortSeq(); this.seq = seq;
    c.act('grab', { side, at, speed, hold: true, on: {
      grab: () => { if (this.seq !== seq) return; const p = seq.prop; if (p && p.state === 0) { p.state = 2; w.place(p, 0, 0, 0); } G.fx.puff(at.x, at.y + 2, at.z, 12, '#b89a58', 0.9, 4); c.hold(side, G.fx.hazGeo[kind], BIG.includes(kind) ? 2.6 : 2.2); seq.held = true; },
      lifted: () => this.windUp(seq),
    } });
  }
  windUp(seq) {
    const c = this.cr, r = this.rig; if (this.seq !== seq || !c) return;
    c.act('throw', { side: seq.side, at: { x: r.x, y: r.y, z: r.z }, speed: this.held ? 1.25 : 1.1, on: {
      release: () => { if (this.seq !== seq) return; c.drop(seq.side); this.seq = null; if (this.result || (this.phase !== 'chase' && this.phase !== 'surge' && this.phase !== 'hold')) return;
        this.throwFrom = c.handAt(seq.side, new THREE.Vector3()); this.heldKind = seq.kind; seq.go(); this.throwFrom = null; this.heldKind = null; this.opening('throw'); },
    } });
    seq.thrown = c.action; this.G.audio.whistle && this.G.audio.gust();
  }
  // a throw it had started and will not finish (a seat change, a band torn off, the fight over): what it held falls
  abortSeq() { const q = this.seq, c = this.cr; this.seq = null; if (!q || !c) return; if (q.held) { const p = c.handAt(q.side, _c); this.G.fx.debris(p.x, p.y, p.z, 6, TARGET[q.kind].cols, 1.4, 10); c.drop(q.side); } if (c.action && (c.action.name === 'grab' || c.action.name === 'throw')) c.stop(); }

  // the swipe: an arm drawn back and swept across the ground at you, its path marked as it draws back. Its hand is what hits
  swipe(lash = false) {
    const c = this.cr, s = this.storm, r = this.rig, G = this.G, fx = G.fx; if (!c || c.dead) return;
    const R = clamp(this.dist, 45, this.reach - FEEL.swipeBand), ang = Math.atan2(r.z - s.z, r.x - s.x), side = c.sideFor(r.x, r.z), sg = side ? 1 : -1, speed = lash ? 1.15 : 1;
    const ox = Math.cos(ang) * R, oz = Math.sin(ang) * R, draw = 0.95 / speed, sweep = 0.36 / speed;
    // the arc it will sweep, marked: circles that close as its hand comes round to each
    for (let k = 0; k < 5; k++) { const u = k / 4, a = ang + sg * (1.1 - 2.2 * u), dx = Math.cos(a) * R, dz = Math.sin(a) * R; fx.telegraph(s.x + dx, s.z + dz, FEEL.swipeBand, Math.max(FEEL.telegraphMin, draw + sweep * u), null, { lock: 99, track: (e) => { e.x = s.x + dx; e.z = s.z + dz; } }); }
    this.melee = { kind: 'swipe', side, hit: false };
    c.act('swipe', { side, at: { x: s.x + ox, y: s.groundY, z: s.z + oz }, speed, on: { done: () => { if (this.melee && this.melee.kind === 'swipe') { if (!this.melee.hit && !this.melee.near && this.dist < R + 40 && !this.result) this.closeCall(); this.melee = null; } this.opening('swipe'); } } });
    G.audio.warn(); this.call(lash ? 'IT LASHES OUT' : 'SWIPE: GET CLEAR', 'bad', 1.0, 3);
  }
  // the slam: both arms up, down on where you will be, and it is dazed after
  slam() {
    const c = this.cr, s = this.storm, r = this.rig, G = this.G, fx = G.fx; if (!c || c.dead) return;
    const lead = 1.3, { x: tx, z: tz } = this.within({ x: r.x + r.vx * lead, z: r.z + r.vz * lead }, FEEL.slamRadius), ac = c.act('slam', { at: { x: tx, y: fx.ground(tx, tz), z: tz } }); // (it comes down where you would be if you held your line: brake, boost or swerve)
    const T = 1.1 + 0.2; this.melee = { kind: 'slam', hit: false };
    fx.telegraph(tx, tz, FEEL.slamRadius, T, (e) => {
      if (this.result) return; fx.shockwave(e.x, e.z, FEEL.slamRadius * 3.2, 0.5); fx.shake(9); G.audio.boom(0.8); G.audio.impact(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; fx.puff(e.x + Math.cos(a) * 14, fx.ground(e.x, e.z) + 2, e.z + Math.sin(a) * 14, 16, '#6e5637', 1.1, 5, Math.cos(a) * 20, Math.sin(a) * 20); }
      const d = Math.hypot(r.x - e.x, r.z - e.z); if (d < FEEL.slamRadius && r.air <= 0) { if (this.hurt(FEEL.dmgSlam) && r.hull > 0) r.fling((r.x - e.x) / (d || 1), (r.z - e.z) / (d || 1), 22, 9); } else if (d < FEEL.slamRadius * 2) this.closeCall();
      this.melee = null; this.opening('slam');
    }, { lock: T - 1.0, track: (e, dt) => { const k = Math.min(1, dt * 4); e.x += (r.x + r.vx * 1.0 - e.x) * k; e.z += (r.z + r.vz * 1.0 - e.z) * k; this.within(e, FEEL.slamRadius); if (ac) { ac.at.x = e.x; ac.at.z = e.z; } } });
    G.audio.warn(); this.call('SLAM: OUT OF THE CIRCLE', 'bad', 1.1, 3);
  }
  // the swipe's hand, every step: a truck it passes over is hit
  meleeStep() {
    const c = this.cr, m = this.melee, r = this.rig; if (!c || !m || m.kind !== 'swipe' || !c.action || c.action.name !== 'swipe') return;
    if (c.action.beat !== 1 || m.hit) return; const h = c.handAt(m.side, _c), d = Math.hypot(h.x - r.x, h.z - r.z);
    if (d < FEEL.swipeBand && h.y < r.y + 14 && r.air <= 0) { m.hit = true; if (this.hurt(FEEL.dmgSwipe) && r.hull > 0) { const hv = c.arms[m.side].handV, l = Math.hypot(hv.x, hv.z) || 1; r.fling(hv.x / l, hv.z / l, 26, 6); } }
    else if (d < FEEL.swipeBand * 2.4 && !m.near) { m.near = true; this.closeCall(); }
  }
  // after an attack it is open: its heart flares, it is off balance, and the guns hurt it most (2.42)
  opening(why) {
    const k = FEEL.open[why] || 0; if (!k || !this.held || this.phase !== 'chase' || this.result) return;
    const was = this.openT > 0; this.openT = Math.max(this.openT, k); this.openWhy = why; if (this.cr) { this.cr.express(why === 'slam' ? 'exhausted' : 'surprised', k * 0.8); }
    if (!was && k >= 1.5 && this.G.audio.ping) this.G.audio.ping(); // (2.50: heard, and seen: its ring turns green, its heart flares, the button lights. It was shouted as well until you could see it)
  }

  // ---- 2.29: the finale can be missed ----
  // each step: the needle on DEPLOY, the wall over the core (open in windows; Pete's shrink as he ropes out, Midnight's come with lightning)
  finale(dt) {
    const G = this.G, tw = this.def.twist || {};
    if (this.phase === 'rip' && this.dropped) this.needleT = (this.needleT || 0) + dt;
    if (this.phase !== 'kill' || this.result) { this.coreOpen = false; this.wallT = 0; this.roaring = false; return; }
    const cyc = FEEL.coreCycle * (tw.cycle || 1), was = this.coreOpen;
    let open = FEEL.coreOpen; if (tw.id === 'ropeout') open *= 0.45 + 0.55 * Math.max(0, this.killT / this.p.kill);
    this.wallT = (this.wallT || 0) + dt; const ph = this.wallT % cyc;
    if (tw.id === 'lightning') { if (ph < dt && this.wallT > dt) { G.sky.strike(1.2); G.fx.flash(0.5); G.audio.thunder(); } } // it only opens in the light
    this.coreOpen = (ph < open && this.wallT > 0.6) || !!this.rkOpen; // a moment to settle on Sparks' launcher first; and a rocket fired into the open wall is let in
    // 2.42: the core opens when it roars: it rears back half a second before (the tell), arms flung wide, chest out, mouth open
    const c = this.cr; if (c && !c.dead) { const pre = cyc - ph; if (!this.roaring && (pre < 0.47 || this.coreOpen)) { this.roaring = true; c.act('roar', { hold: true, speed: 1 }); } else if (this.roaring && !this.coreOpen && ph > open + 0.05 && pre > 0.6) { this.roaring = false; c.release(); } }
    if (this.coreOpen && !was) { G.audio.tick && G.audio.tick(); if (tw.id === 'ropeout' && this.killT < this.p.kill * 0.5) this.call('ROPING OUT', 'bad', 0.7, 1); }
  }
  get needle() { return 0.5 - 0.5 * Math.cos((this.needleT || 0) / FEEL.deployPeriod * Math.PI * 2); } // 0..1..0 over a period
  deploySweet() { return this.needle >= 1 - FEEL.deploySweet; } // the green band is the top of the sweep: the inflow at its strongest
  tumble() { // DEPLOY off the needle: the drum goes over and tumbles, the sensors scatter
    const G = this.G, d = this.dorothy.position; this.tries.drums--; G.fx.puff(d.x, d.y + 1.5, d.z, 14, '#c9cdca', 0.8, 3); G.fx.debris(d.x, d.y + 2, d.z, 8, ['#c9cdca', '#62f58c', '#e8b21c'], 0.6, 12); G.audio.impact(); G.fx.shake(5);
    this.dorothy.visible = false; this.dropped = false; this.needleT = 0; // (the next drum goes down as soon as the bus is in the ring)
    this.missed('dorothy', this.tries.drums);
  }
  // a finishing shot missed: a try gone, or the last one and it tears free
  missed(what, left) {
    const G = this.G, say = { rocket: 'ROCKET MISSED', wall: 'THE WALL WAS SHUT', dorothy: 'DOROTHY TUMBLED' }[what];
    this.stats.misses = (this.stats.misses || 0) + 1; G.audio.deny();
    if (left > 0) { this.call(`${say}: ONE LEFT`, 'bad', 1.4, 3); G.hud.burst('miss', 'MISSED!', `${left} LEFT`); this.say('hurt'); return; }
    this.tearFree(what === 'wall' ? 'rocket' : what, FEEL.freeRecover);
  }
  // a finishing shot was the last one, or the time ran out: it tears Winch's line loose and gets some of its strength back. Your rig's
  // stake still has it, so it is step 2 again: rope it from the far side
  tearFree(where, recover) {
    const G = this.G, s = this.storm; if (this.result) return;
    this.rec[{ dorothy: 'dorothy', rip: 'dorothy' }[where] || 'kill'].push('r'); this.stats.escapes = (this.stats.escapes || 0) + 1;
    this.leaveUnit(); this.leaveGun(); this.dorothy.visible = false; this.dropped = false; this.cine = null; G.fx.endSwarm(); this.coreOpen = false; this.rkOpen = false;
    this.hp = this.stageMax * recover; this.low = undefined; s.thinTarget = 0.42 + 0.58 * s.bandsLeft / s.bands.length; this.snapLine();
  }

  // ---- the harpoon pays off ----
  ripBand() {
    const s = this.storm, b = s.band, G = this.G, fx = G.fx, r = this.rig; if (!b || this.result) return; // a band breaks once, and never after the fight is over
    s.seam(b, r.x, r.z, _a); const bx = _a.x, by = _a.y, bz = _a.z;
    s.snapBand(b); this.stats.snaps++; this.stage++; this.cine = null; if (s.bandsLeft === 0) this.line = null; fx.hideCable(0); this.abortSeq(); this.clearHazards(true); this.openT = 0; this.melee = null;
    if (this.cr) { this.cr.stop(); this.cr.flinch(2); this.cr.express('pain', 1.0); } /* 2.42: it is torn open: it reels */ const wasGun = this.view === 'gun'; this.leaveGun(); this.zoneLatch = false; if (wasGun && s.bandsLeft > 0) this.note('YOUR WHEEL: OUTRUN THE WALL');
    fx.debris(bx, by, bz, 10, ['#5d6b62', '#b89a58', '#1d2a2b'], 2.2, 30);
    fx.hitStop(FEEL.hitStopBandSnap); fx.shake(FEEL.shakeBandSnap); fx.flash(1); G.audio.bandSnap(); G.audio.roar(1); G.audio.boom(1); G.sky.strike(1.2);
    fx.blowout(bx, by, bz, 40, PALETTE.accent, 1); fx.explode(bx, by, bz, 26);
    const each = this.pay / 12; this.owed += this.pay; fx.shardBurst(s.x, s.groundY + 12, s.z, 12, r, (i) => { if (!this.result) { this.owed -= each; this.earn(each); } G.audio.pickup(i); }); // the last band's shards land after the result: end() has banked them
    this.say('snap'); for (const st of this.sats) { st.storm.die(); st.dead = true; }
    if (s.bandsLeft === 0) { this.end(true, 'destroyed'); return; }
    // it does not take that quietly: a wall of debris rolls out from where it stands. The lines still have it, but a storm of three
    // bands breaks one of them the first time (2.49): when the wall has passed, it has to be roped again
    this.phase = 'surge'; this.phaseT = 0; this.surge = { x: s.x, z: s.z, r: 24, hit: false }; this.hp = this.stageMax; this.low = undefined; this.attackT = 4.5; this.snapNext = this.stage === 1 && s.bands.length > 2;
    const n = this.gn.resupply(); this.call(n ? `GET CLEAR  ·  +${n} ROCKETS` : 'GET CLEAR', 'bad', 1.6, 3, true); G.audio.warn(); r.immune = Math.max(r.immune, 0.4);
  }
  end(won, reason) {
    if (this.result) return; const s = this.storm, fx = this.G.fx, lostIn = this.step, lostOn = this.view;
    this.leaveUnit(); this.leaveGun(); this.hideMark(); this.phase = won ? 'won' : 'lost'; this.phaseT = 0; this.cine = null; this.clearHazards(true); fx.hideCable(0); fx.hideRing(); this.line = null; this.tether = null; s.tug = null; this.surge = null; this.wind = null;
    if (this.owed > 1e-6) { this.data += this.owed * this.p.dataMul; this.owed = 0; } // shards still flying are paid now, so the HUD, the results and the save agree
    const lines = [['Storm data', Math.round(this.data)]];
    if (won) {
      const fin = this.pay * this.p.dataMul, hull = Math.round(this.pay * 0.4 * (this.rig.hull / this.rig.hullMax) * this.p.dataMul);
      lines.push(['Storm destroyed', Math.round(fin)], ['Hull intact', hull]); this.data += fin + hull;
      s.die(); fx.slowMo(1.4); fx.flash(1); fx.shake(18); fx.hitStop(0.12); this.G.audio.win(); this.G.audio.death(); this.say('win'); fx.blowout(s.x, s.groundY + 24, s.z, 60, PALETTE.accent, 1);
      // 2.42: it dies as a creature: it screams with its arms thrown up, they come apart, it slumps and spreads, and everything it
      // was carrying comes down out of it
      const c = this.cr; if (c) { c.stop(); c.act('collapse'); this.clearLines();
        for (let i = 0; i < 8; i++) fx.anim(0.6 + i * 0.22, () => {}, () => { const side = i % 2, h = c.handAt(side, new THREE.Vector3()), v = 0.2 + 0.1 * i; fx.debris(h.x, h.y, h.z, 7, ['#3f4d45', '#6e5637', '#1d2a2b', '#b89a58'], 2.2, 16); s.spineAt(v, _b); fx.burst(s.x + _b.x, s.groundY + v * s.height, s.z + _b.z, 14, ['#5d6b62', '#b89a58', '#f1eee2'], 8, 0, -6, 0); }); }
      for (let i = 0; i < 4; i++) fx.anim(0.25 + i * 0.3, () => {}, () => { fx.explode(s.x + rand(-20, 20), s.groundY + 20 + i * 28, s.z + rand(-20, 20), 22); this.G.audio.boom(0.8); fx.shake(8); });
      fx.shardBurst(s.x, s.groundY + 14, s.z, 20, this.rig, (i) => this.G.audio.pickup(i));
    } else { if (this.cr) { this.cr.stop(); this.cr.act('taunt'); } this.G.audio.fail(); this.rig.dead = true; this.G.hud.burst('wreck', 'WRECKED!', reason === 'wrecked' ? 'THE HULL IS GONE' : '', 1700); /* it holds until the results come up */ fx.shake(14); fx.flash(0.6, PALETTE.accent); const d = this.dist || 1; this.rig.fling((this.rig.x - s.x) / d, (this.rig.z - s.z) / d, 24, 13); fx.explode(this.rig.x, this.rig.y + 2, this.rig.z, 14); this.G.audio.boom(0.9); }
    this.result = { won, reason, storm: this.def, data: Math.round(this.data), lines, time: this.time, stats: this.stats, rematch: this.rematch, hull: Math.max(0, this.rig.hull), hullMax: this.rig.hullMax, rows: this.rows(), daily: this.daily, hunt: this.measure(won), lostIn, lostOn, spent: { ...this.spent }, dmgBy: { ...this.dmgBy } };
  }

  // ---- 2.42: FIRE at the wheel. Run down and in reach, the turret on your truck tracks its heart while you drive: hold FIRE.
  // Its guard takes most of it; just after it attacks it is open, and every round counts for more (and some are criticals) ----
  wheelGun(dt, input) {
    const G = this.G, fx = G.fx, s = this.storm, r = this.rig; this.wheelT -= dt;
    const held = !!input && (input.holding ? input.holding('action') : false) || !!G.botWheel;
    if (!held || this.view !== 'drive' || this.phase !== 'chase' || !this.held || this.result || !s.alive || this.home || this.cine) return;
    if (this.wheelT > 0) return; const every = this.gun.every; this.wheelT = every;
    const open = this.openT > 0, reach = this.dist <= this.zone * FEEL.wheelGunRange;
    r.muzzle(_a); _c.copy(s.heart); _c.x += rand(-2, 2); _c.y += rand(-2, 2); _c.z += rand(-2, 2); r.aim = Math.atan2(s.x - r.x, s.z - r.z);
    this.firing = 0.15; this.stats.rounds++; this.rec.rounds[this.stage] = (this.rec.rounds[this.stage] || 0) + 1;
    if (!reach) { _b.subVectors(_c, _a).setLength(this.zone * FEEL.wheelGunRange * 0.9).add(_a); _b.y = Math.max(_b.y, fx.ground(_b.x, _b.z)); fx.tracer(_a, _b); G.audio[this.gun.sound](); if (Math.random() < 0.3) fx.puff(_b.x, _b.y + 0.5, _b.z, 3, '#b89a58', 0.4, 2); return; }
    fx.tracer(_a, _c); fx.flashAt(_a.x, _a.y, _a.z, 2.6, '#ffd27a', 0.05); G.audio[this.gun.sound]();
    const crit = open && Math.random() < (this.inReach ? FEEL.diveCrit : FEEL.openCrit), // 2.50: in under its arms, nearly every round
      mul = (open ? FEEL.openMul : FEEL.guardMul) * (crit ? FEEL.gunCrit : 1) * (this.ambushT > 0 ? FEEL.ambushMul : 1);
    fx.sparks(_c.x, _c.y, _c.z, crit ? 5 : open ? 3 : 1, 2.5, 14, crit ? PALETTE.accent : open ? '#ffd27a' : '#9fb0ac');
    if (open && this.inReach && this.barkT <= 0 && this.doveAt !== this.stage) { this.doveAt = this.stage; this.say('dive'); } // 2.50: the crew see you go in, once a band
    if (open) { this.stats.fired++; this.stats.openHits++; this.rec.hits[this.stage] = (this.rec.hits[this.stage] || 0) + 1; if (crit) this.stats.crits++; if (Math.random() < 0.4) fx.flashAt(_c.x, _c.y, _c.z, crit ? 7 : 4, crit ? '#ffffff' : '#ffd27a', 0.07); }
    this.damageStorm(this.p.gunStorm * every * mul, _c, crit);
    if (this.cr && open && (this.wheelHit -= every) <= 0) { this.wheelHit = 0.28; this.cr.flinch(crit ? 0.9 : 0.45); G.audio.hit && G.audio.hit(true); }
  }
  // ---- 2.42: the creature, every step: where it looks, what it feels, how it carries itself ----
  creatureTick(dt) {
    const c = this.cr, s = this.storm, r = this.rig; if (!c) return; this.openT = Math.max(0, this.openT - dt);
    if (this.result) { if (!this.result.won) { c.lookAt(r.x, r.z); c.mood = 'amused'; } return; }
    c.rage = s.rage; c.fray = Math.max(c.fray * 0.999, 1 - s.bandsLeft / Math.max(1, s.bands.length) + (this.held && this.phase === 'chase' ? 0.3 * (1 - this.hp / this.stageMax) : 0));
    // where it looks: running, it watches the way it goes and glances back at you (always, when it is about to throw); fighting, at you
    const ph = this.phase, run = this.pursuit, sp = Math.hypot(s.vx, s.vz);
    this.glanceT -= dt; if (this.glanceT <= 0) { this.glance = this.glance > 0 ? 0 : 1; this.glanceT = this.glance ? 1.1 + Math.random() * 0.8 : 1.4 + Math.random() * 2.2 * this.ai.wind; }
    const watch = !run || this.glance > 0 || c.busy || this.dist < 200 || sp < 6;
    if (watch) c.lookAt(this.home ? r.x : r.x, r.z); else c.lookAt(s.x + s.vx * 8, s.z + s.vz * 8);
    // its mood
    if (ph === 'chase' || ph === 'surge') {
      if (run) { const w = this.ai.wind, d = this.dist; c.mood = w < 0.25 ? (d < 220 ? 'panic' : 'exhausted') : w < 0.55 ? (d < 200 ? 'aggressive' : 'menace') : d > 380 ? 'amused' : 'arrogant'; c.pump = 1 + 0.5 * (1 - w); }
      else { const f = this.hp / this.stageMax; c.mood = this.openT > 0 ? 'exhausted' : f < 0.3 ? 'pain' : 'aggressive'; c.pump = 0.9 + 0.6 * this.rage; c.struggle = 0.35 + 0.65 * this.rage; }
    } else if (ph === 'rip' || ph === 'dorothy') c.mood = 'panic';
    else if (ph === 'kill') c.mood = this.coreOpen ? 'roar' : 'panic';
    // the swipe's hand, the throw it is carrying if the moment for it has gone
    this.meleeStep();
    if (this.seq && ph !== 'chase' && ph !== 'surge' && ph !== 'hold') this.abortSeq();
  }

  // ---- the race (2.49) ----
  get pursuit() { return !this.held && (this.phase === 'chase' || this.phase === 'surge') && !this.result; }
  freshRun(wind = 1) { this.held = false; this.bandAt = this.time; this.ai.rest(wind); }
  // how fast it runs: as fast as what you are driving can go where you are driving it (RACE), or faster. It gives a little as its
  // wind goes, looks back and waits when it has left you far behind, and is slowed by whatever it stops to tear up
  racePace(dt) {
    const r = this.rig, ramp = (v, k) => clamp((v - k[0]) / (k[1] - k[0]), 0, 1), top = (r.surface > 0 ? FEEL.rigTopSpeedRoad : FEEL.rigTopSpeedField) * r.def.speed;
    this.pace = this.pace === undefined ? top : this.pace + (top - this.pace) * Math.min(1, dt * RACE.ease);
    const wind = clamp(this.ai.wind / 0.6, 0, 1);
    return this.pace * this.def.pace * (1 + 0.03 * this.rematch) * (RACE.tired + (1 - RACE.tired) * wind) * (1 - (1 - RACE.late[2]) * ramp(this.time - (this.bandAt || 0), RACE.late)) * (1 - (1 - RACE.waits[2]) * ramp(this.dist, RACE.waits));
  }
  // something slowed it: what it tore up, or you cutting it off
  slow(n) {
    if (!this.pursuit && this.phase !== 'hold') return; this.drag = Math.min(RACE.most, this.drag + n); this.dragT = RACE.keep;
    if (this.pursuit && this.drag >= 0.3 && this.dist > this.ropeR && this.dist < 520 && this.time - this.slowSaid > 10) { this.slowSaid = this.time; this.stats.slowed++; this.G.hud.burst('slowed', 'IT SLOWED!', 'CLOSE IN NOW'); this.G.audio.ping && this.G.audio.ping(); }
  }
  get slowed() { return this.drag > RACE.shown && (this.pursuit || this.phase === 'hold'); }

  // ---- 2.40: what the storm feels, what it is told, and what it costs ----
  // itself: where it is and how strong (its bands left, and this band's strength), 0..1
  sense() { const s = this.storm, me = this.me || (this.me = {}), n = s.bands.length || 1; me.x = s.x; me.z = s.z; me.vx = s.vx; me.vz = s.vz; me.strength = Math.max(0, s.bandsLeft - 1 + (this.phase === 'chase' || this.phase === 'hold' ? this.hp / this.stageMax : 1)) / n; return me; }
  // the hunters: your truck (or Doc's bus, while you drive it) and the crew's vehicles, which weigh less (src/instinct.js sorts out
  // which it can feel)
  hunters() {
    const L = this.hs || (this.hs = [{ id: 'you', w: 1 }, ...this.convoy.units.map((u) => ({ id: u.role, w: 0.25, u }))]), r = this.rig;
    L[0].x = r.x; L[0].z = r.z; L[0].vx = r.vx; L[0].vz = r.vz;
    for (let i = 1; i < L.length; i++) { const h = L[i], u = h.u; h.x = u.x; h.z = u.z; h.vx = Math.sin(u.heading) * u.speed; h.vz = Math.cos(u.heading) * u.speed; }
    return L;
  }
  // what it decided, as the player gets it: the turn painted on the ground, the town it is going for, the town it gave up on
  instinct(e) {
    const G = this.G, s = this.storm;
    if (e.kind === 'turn') {
      if (this.phase === 'chase') this.chase.decided(e.ang, e.lead);
      const turn = Math.atan2(Math.sin(e.ang - this.ai.h), Math.cos(e.ang - this.ai.h)); if (this.dist < 420 && Math.abs(turn) > 0.5 && this.view === 'drive' && this.coach && !this.taughtDrift && (!this.lesson || this.lesson.allows('crosswind'))) { this.taughtDrift = true; this.call('BRAKE + STEER = DRIFT', 'good', 2.2); }
      return;
    }
    if (this.result || (this.phase !== 'chase' && this.phase !== 'surge')) return;
    const town = e.c && e.c.kind === 'town', NAME = town ? e.c.name.toUpperCase() : '';
    if (e.kind === 'focus' && town && Math.hypot(e.c.x - s.x, e.c.z - s.z) < 1000 && this.time - (this.moodT[NAME] || -99) > 8) { this.moodT[NAME] = this.time; this.call(`IT IS GOING FOR ${NAME}`, 'bad', 1.6, 1); } // (chatter: the storm plate's path says it all the time)
    else if (e.kind === 'abandon' && town) {
      // you were in its way and it gave up: the herding paid. Once a town in a while, so it cannot be farmed
      if (this.time - (this.moodT['off:' + NAME] || -99) < 20) return; this.moodT['off:' + NAME] = this.time; this.stats.turned++; this.earn(8); this.rig.addBoost(0.3);
      this.call(`IT BROKE OFF ${NAME}`, 'good', 1.4, 1); // (chatter: TURNED AWAY! says it louder)
      G.hud.burst('turned', 'TURNED AWAY!', `${NAME} IS SAFE FOR NOW`); G.audio.ping && G.audio.ping();
    } else if (e.kind === 'mood' && e.mood === 'cornered' && this.time - (this.moodT.cornered || -99) > 10) { this.moodT.cornered = this.time; this.call('IT IS CORNERED', 'bad', 1.2, 1); G.audio.roar(0.5); } // (the roar, its fury and the path say it too)
    else if (e.kind === 'mood' && e.mood === 'fleeing' && this.pursuit && this.view === 'drive' && this.time - (this.moodT.flee || -99) > 8) { this.moodT.flee = this.time; this.call('IT IS RUNNING', 'good', 0.9, 1); }
  }
  // the storm's foot has just torn these up: hunger eases, it is slowed by it (2.49: RACE; until then it was fed, and stronger), and
  // the places hit are named
  fed(list) {
    // one call for it, the most that matters: a critical site down, or a town newly hit. Chatter: the
    // storm plate's loss flashes as it rises, so the fight's beats are never held up for it
    let say = null;
    for (const [id, val] of Ledger.byCluster(list)) {
      this.ai.feed(id, val); const c = this.ledger.clusters.get(id);
      if (c.kind === 'town' && this.time - (this.hitT[id] ?? -99) > 10) { this.hitT[id] = this.time; say = say || [`${c.name.toUpperCase()} IS HIT`, 1]; }
    }
    const crit = list.find((a) => a.critical); if (crit) say = [`${crit.critical.toUpperCase()} IS DOWN`, 1];
    if (this.cr && !this.cr.dead && !this.cr.busy && (crit || list.length > 1) && this.dist < 420 && this.time - (this.smugT ?? -99) > 9) { this.smugT = this.time; this.cr.express('amused', 1.6); } // 2.48: it enjoys that
    let n = 0; for (const a of list) n += a.critical ? RACE.critical : a.type === 'pole' || a.type === 'windmill' ? RACE.small * 3 : RACE.hit; this.slow(n);
    if (say) this.call(say[0], 'bad', 1.4, say[1]);
  }
  // the hunt's measure, when it ends: the unopposed run to the horizon, and after a wreck the storm you were hunting carried on
  // unopposed from where it is (src/hunt.js). 2.44: the horizon is HUNT.life whatever the hunt took. It was the hunt's own length
  // when that was longer, and with fights now longer than the 180 s it was, a slow hunt was measured against a storm left alone
  // for longer: a bigger potential, and more of it 'prevented' (a sharp gunner graded below a thumb one on Agnes, the same seeds)
  measure(won) {
    const T = this.time, H = HUNT.life, s = this.storm;
    if (!won && T < H) simulate({ def: this.def, seed: (this.mindSeed ^ 0x5bd1e995) >>> 0, until: H, rematch: this.rematch, from: { mind: this.ai, body: { x: s.x, z: s.z, vx: s.vx, vz: s.vz, moveX: this.ai.hx, moveZ: this.ai.hz, moveSpeed: 0 }, ledger: this.ledger, t: T, thin: s.thin, stage: this.stage, strength: this.sense().strength } });
    return report(this.base, this.ledger, T, H, !won && T < H);
  }

  // ---- the storm has somewhere to be (2.40: src/instinct.js decides where; this is the weather carrying it there) ----
  drive(dt, t, over) {
    const s = this.storm, a = this.ai, d = this.dist, free = !over && (this.phase === 'chase' || this.phase === 'surge');
    // it chooses only while it is free (a chase, a bolt); staggered or on the line it carries on as it was going
    const pursuit = this.pursuit;
    // 2.42: how hard you are on it: the closer, the harder (only you: the crew follow you, they do not chase it). It is what tires it
    const P = INSTINCT.pressure, pressure = pursuit && !over && this.view === 'drive' && !this.home ? Math.pow(clamp((P[1] - d) / (P[1] - P[0]), 0, 1), 1.2) : 0; this.pressure = pressure;
    // on one line it still picks its way (the towns, the edge of the map) but no longer shies from you: it is too busy pulling
    const hold = this.phase === 'hold' && !over, think = hold || (free && !this.held);
    a.step(dt, this.sense(), think && !hold ? this.hunters() : NONE, this.ledger.prey(), { think, pursuit, pressure });
    for (const e of a.events) this.instinct(e);
    if ((this.dragT -= dt) <= 0) this.drag = Math.max(0, this.drag - RACE.back * dt);
    // how fast (2.49): running, as fast as you or faster (racePace), less what it is tearing up; on one line, dragging you; held by
    // two, pinned, and the tether does the fighting on top of it
    let sp = this.def.run * (1 + this.rematch * 0.1) * a.speed;
    if (pursuit && !over) sp = this.racePace(dt) * (1 - this.drag);
    else if (hold) sp = (this.pace ?? FEEL.rigTopSpeedField) * FEEL.towPace * (1 - 0.5 * this.drag);
    else if (this.held) sp *= FEEL.hookedSpeed;
    if (over) sp = this.phase === 'won' ? 0 : sp * 0.5;
    s.moveX = a.hx; s.moveZ = a.hz; s.moveSpeed = sp; s.thrash = hold ? 10 : this.held && this.phase === 'chase' ? 4 + 8 * this.rage : 0; s.fury = this.held ? this.rage : free ? a.desp : 0; // held, it shows it: darker, its heart racing
    // on the lines the anchor creeps at that speed (what the HUD reads) and the tether does the fighting on top of it
    if (this.tether && this.line && s.alive && !over) this.restrain(dt); else { s.tug = null; this.tether = null; }
    s.update(dt, t);
    if (hold) this.holdStep(dt);
  }

  update(dt, t, axes, input) {
    if (this.deployNow) { this.deployNow = false; this.sendDorothy(); }
    // the tap that started a cinematic (DEPLOY, FIRE) is not a request to skip it: only a tap once it is under way counts
    if (input && input.take && input.take('skip') && this.cine && this.time - (this.cine.at ?? -9) > FEEL.gunGuard) this.skipCine();
    const G = this.G, s = this.storm, r = this.rig, fx = G.fx, w = G.world;
    this.time += dt; this.phaseT += dt; if (!this.result && this.phase !== 'won' && this.phase !== 'lost') this.spent[this.step] += dt; this.barkT -= dt; this.tickCall(dt); this.reload = Math.max(0, this.reload - dt); this.shotgunCd = Math.max(0, this.shotgunCd - dt); this.firing = Math.max(0, this.firing - dt); this.autoHold = Math.max(0, this.autoHold - dt);
    const over = this.phase === 'won' || this.phase === 'lost';
    let dx = r.x - s.x, dz = r.z - s.z, dist = Math.hypot(dx, dz) || 0.01; this.dist = dist; let nx = dx / dist, nz = dz / dist;
    r.aim = Math.atan2(-dx, -dz); r.alert = dist < 420 && s.alive ? 1 : 0;

    // ---- input: at the wheel, BOOST and the action button; on the gun, the sights and the trigger (src/gunner.js) ----
    if (!over) {
      // crossing into the danger zone puts you on the gun; leave it yourself and it stays your call until you come back in
      // (2.42: only the tests' aimer is put on the turret by the zone now: you keep the wheel and hold FIRE)
      if (this.phase === 'chase' && this.view === 'drive' && G.autoTurret) { if (this.inZone && !this.zoneLatch) { if (this.held && !this.home && this.phaseT > 0.5 && this.autoHold <= 0 && r.stun <= 0 && r.air <= 0 && this.windWait <= 0 && !this.wind && !this.dodging() && !this.sp.armed) this.enterGun('auto'); } else if (dist > this.zone * 1.12) this.zoneLatch = false; }
      this.gn.handle(dt, input);
      for (const q of ROLES) if (input.take(q) && q !== this.role && !this.switchTo(q)) { G.audio.deny(); G.hud.deny('crew-' + q); } // 2.49: the vehicle you asked for
      if (this.dug) axes = STILL; // (her truck is dug in)
      if (this.view === 'drive' && input.take('action', FEEL.inputBuffer)) { if (!this.act()) { G.audio.deny(); G.hud.deny('btn-action'); } }
      if (this.view === 'drive' && input.take('boost')) { if (r.boost()) { G.audio.boost(r.mods.ups ? Math.min(5, r.mods.ups.turbo | 0) : 0); fx.shake(4); G.kickFov(); const bx = r.x - Math.sin(r.heading) * 3, bz = r.z - Math.cos(r.heading) * 3; fx.flashAt(bx, r.y + 1, bz, 7, '#ff9a3c', 0.18); for (let i = 0; i < 5; i++) fx.puff(bx + rand(-1.5, 1.5), r.y + 0.8, bz + rand(-1.5, 1.5), 4 + i, '#e9e2cc', 0.6, 2); } else { G.audio.deny(); G.hud.deny('btn-boost'); } }
    }

    // hands off: on the gun, and while the camera is away with DOROTHY or the rocket, the truck drives itself
    if (!over && (this.view === 'gun' || this.phase === 'dorothy' || (this.cine && this.cine.kind === 'rocket'))) axes = this.gn.autodrive(dt);

    // ---- the storm moves ----
    if (!this.introSaid && this.time > 0.5 && !over) { this.introSaid = true; G.hud.burst('rundown', 'CHASE IT DOWN!', 'STEP 1 OF 5 · HARPOON IT', 1600); }
    if (this.duelSaid && this.time - this.duelSaid < 0.1 && (this.duelT = (this.duelT || 0) + dt) > FEEL.duelNote && this.newDuel) { this.G.save.s.seen.duel = true; this.G.save.write(); }
    if (this.lesson && !over) this.lesson.update(dt, this.lessonView(axes, input));
    this.drive(dt, t, over); this.creatureTick(dt); if (!over) this.wheelGun(dt, input);
    // what its foot tears up is counted (2.40, src/hunt.js): the same test as the world's, so what you see go is what is counted
    if (s.alive && s.eats && !this.result && this.ledger.sweep(s.x, s.z, s.eatRadius, this.got).length) this.fed(this.got);
    this.finale(dt);
    // ---- forces on the rig: suction, crosswind, the cable ----
    let ax = 0, az = 0; this.tension = null;
    // the pinned storm still breathes in: the closer the bus gets, the harder the inflow pulls and shakes it
    if (this.phase === 'rip' && this.role === 'dorothy' && s.alive && dist < 120) { const k = 1 - dist / 120; ax -= nx * 7 * k * r.def.resist / 0.45; az -= nz * 7 * k * r.def.resist / 0.45; fx.shake(1.5 + 5 * k); if (Math.random() < dt * 20 * k) fx.puff(r.x + rand(-9, 9), r.y + rand(0.5, 3), r.z + rand(-9, 9), 4, '#b89a58', 0.5, 1); }
    if (this.grab) this.holdGrab(dt, nx, nz); if (this.grab && !over) { const k = FEEL.grabPull * this.grab.pull * r.def.resist; ax -= nx * k; az -= nz * k; }
    if (s.alive && (this.phase === 'chase' || this.phase === 'hold') && !this.dug && dist < this.def.suckR) { const k = Math.pow(1 - dist / this.def.suckR, 1.6) * this.def.suck * r.def.resist; ax -= nx * k; az -= nz * k; }
    if (this.windWait > 0) { this.windWait -= dt; if (this.windWait <= 0) { this.wind = { t: 1.4, side: this.windSide }; G.audio.gust(); } }
    if (this.wind) {
      const wn = this.wind; wn.t -= dt; const px = -Math.cos(r.heading) * wn.side, pz = Math.sin(r.heading) * wn.side, k = FEEL.crosswind * Math.min(1, wn.t * 3) * r.def.resist; ax += px * k; az += pz * k;
      if (Math.random() < dt * 30) fx.puff(r.x - px * rand(6, 22) + rand(-14, 14), r.y + rand(0.5, 3), r.z - pz * rand(6, 22) + rand(-14, 14), 4, '#d9c9a0', 0.5, 0.5);
      if (wn.t <= 0) this.wind = null;
    }
    const b = s.band;
    if (this.held && !over && this.line && b) {
      // restrained: the lines hold it to a crawl (2.42: from every stake)
      this.tension = 0.5 + 0.5 * Math.sin(t * 9); const hk = this.anchors.length ? this.anchors[(t * 3 | 0) % this.anchors.length] : r;
      if (Math.random() < dt * 12) { s.seam(b, hk.x, hk.z, _a); fx.flashAt(_a.x, _a.y, _a.z, 9, '#ff3f8e', 0.1); }
      fx.shake((this.view === 'gun' ? 0.6 : 2) * (this.phase === 'chase' ? 0.3 + 0.7 * this.rage : 1));
      // 2.49: neither clock runs until you are in the vehicle for it
      if (this.phase === 'rip' && this.role === 'dorothy') this.hookT -= dt; else if (this.phase === 'kill' && this.role === 'rocket' && !(this.cine && this.cine.kind === 'rocket')) this.killT -= dt;
      if ((this.phase === 'rip' && this.hookT <= 0) || (this.phase === 'kill' && this.killT <= 0 && !(this.cine && this.cine.kind === 'rocket'))) this.tearFree(this.phase === 'rip' ? 'dorothy' : 'kill', FEEL.hookRecover);
    }

    // ---- rig ----
    r.update(dt, axes, w, ax, az); if (!over) this.chase.ramp(dt); // ramps: up the slope, off the lip, the landing (src/chase.js)
    if (this.dug) { r.vx = r.vz = r.speed = 0; } if (this.home) { // you are driving a crew vehicle: it is drawn where you are, and your own rig looks after itself
      const u = this.busUnit; u.x = r.x; u.z = r.z; u.heading = r.heading; u.speed = Math.hypot(r.vx, r.vz); const a = this.anchors[0]; this.home.update(dt, this.phase === 'hold' && a && a.by === 'rig' ? this.towAxes(this.home) : this.gn.autodrive(dt, this.home), w, 0, 0); if (this.home.landed) this.home.landed = false;
    }
    if (!over) this.sp.update(dt); // the grain elevator
    if (r.landed) { r.landed = false; fx.puff(r.x, r.y + 1, r.z, 10); G.audio.impact(); }
    if (r.launch) for (let i = 0; i < 4; i++) fx.puff(r.x - Math.sin(r.heading) * (2.5 + i) + rand(-1, 1), r.y + 0.6, r.z - Math.cos(r.heading) * (2.5 + i) + rand(-1, 1), 4 + i, r.surface === 2 ? '#8d9392' : '#cdb27a', 0.6, 2);
    for (const e of w.collideRig(r)) { if (e.kind === 'rubble' || e.kind === 'stand') { /* 2.48: over what is left of a building */ const S = STUFF[e.type], st = e.kind === 'stand'; fx.debris(e.x, e.y + (st ? 2 : 0.5), e.z, st ? 10 : 4, S.bits, st ? 0.9 : 0.5, st ? 14 : 9, r.vx * 0.4, 3, r.vz * 0.4); fx.puff(e.x, e.y + 1, e.z, st ? 9 : 5, S.dust, 0.7); fx.shake(st ? 6 : 2.5); G.audio.rubble(S.sound, st); } else if (e.kind === 'smash') { G.audio.smash(); fx.shake(e.tree ? 4 : 2); fx.puff(e.x, e.y + 1.5, e.z, e.tree ? 9 : 6, e.type === 'bale' ? '#d9b45a' : '#cdb27a', 0.6); } else { G.audio.impact(); fx.shake(6); if (e.dmg && !over && this.view === 'drive' && !this.cine) this.hurt(e.dmg); } } // a building costs hull only with your hands on the wheel: the autodrive's crashes are not yours to pay for
    if (!over && this.p.regen && r.hull > 0 && r.hull < r.hullMax) r.hull = Math.min(r.hullMax, r.hull + this.p.regen * dt);
    const spd = Math.hypot(r.vx, r.vz);
    // dust off the rear wheels, drifting with the inflow toward the storm (src/fx.js trail); the convoy's too, while they drive themselves
    const inflow = s.alive && dist < 600 ? 6 * (1 - dist / 600) : 0, wx = -nx * inflow, wz = -nz * inflow;
    if (r.air <= 0) { const hx = Math.sin(r.heading), hz = Math.cos(r.heading), back = r.def.len * 0.33 * 1.2, side = r.def.wid * 0.55 * 1.2;
      for (const sd of [1, -1]) fx.trail(r.x - hx * back + hz * side * sd, r.y, r.z - hz * back - hx * side * sd, dt, spd, r.surface, r.drifting, r.vx, r.vz, wx, wz); }
    for (const u of this.convoy.units) if (!u.driven && u.speed > 7) { const hx = Math.sin(u.heading), hz = Math.cos(u.heading); for (const sd of [1, -1]) fx.trail(u.x - hx * 2 + hz * 1.2 * sd, u.y, u.z - hz * 2 - hx * 1.2 * sd, dt, u.speed, w.surfaceAt(u.x, u.z), false, hx * u.speed, hz * u.speed, wx, wz, 0.7); }
    dx = r.x - s.x; dz = r.z - s.z; dist = Math.hypot(dx, dz) || 0.01; this.dist = dist; nx = dx / dist; nz = dz / dist;

    // ---- wreckage in the air and on the ground ----
    let target = null, soonest = 1e9;
    for (let i = this.hz.length - 1; i >= 0; i--) {
      const z = this.hz[i]; if (!z) continue; // the list is cleared when the fight ends mid-loop
      const h = z.h; if (z.state === 'gone') { this.hz.splice(i, 1); continue; }
      const hd = Math.hypot(h.x - r.x, h.z - r.z);
      if (z.state === 'fly') {
        if (h.t >= h.dur) { // it lands
          fx.puff(h.tx, h.ty + 1, h.tz, z.big ? 20 : 12, '#b89a58', 1.1); G.audio.impact(); if (hd < 60) fx.shake(z.big ? 7 : 4);
          if (!over) { if (hd < z.rad) this.hurt(z.big ? FEEL.dmgBigDebris : FEEL.dmgDebris); else if (hd < z.rad * 2.4 && !z.beside) this.closeCall(); } // (a piece thrown beside a truck on the gun is not a dodge)
          if (z.big) { z.state = 'wreck'; z.life = 9; h.landed = true; h.x = h.tx; h.y = h.ty + 0.6; h.z = h.tz; h.m.rotation.set(rand(-0.4, 0.4), rand(0, 6), rand(-0.5, 0.5)); if (z.tele) { z.tele.on = false; z.tele.g.visible = false; } } else this.dropHazard(z, 'land');
          continue;
        }
        const left = h.dur - h.t, d3 = Math.hypot(hd, h.y - r.y);
        if (h.t > 0.2 && d3 < this.p.mgRange && left < soonest && !z.ranging) { soonest = left; target = z; }
        if (!over && this.shotgunCd <= 0 && d3 < FEEL.shotgunRange && left < 0.5 && !(z.ranging && Math.hypot(h.tx - r.x, h.tz - r.z) > z.rad) && (this.view !== 'gun' || this.willHit(z))) this.shotgun(z); // on the gun the shell is slow to come round again: it is kept for a piece that will hit
      } else { // a wreck on the ground: go round it, or let the shotgun clear it
        z.life -= dt; if (Math.random() < dt * 5) fx.puff(h.x, h.y + 2, h.z, 5, '#2a2420', 1.0, 5);
        const ahead = (h.x - r.x) * r.vx + (h.z - r.z) * r.vz > 0;
        if (!over && this.view !== 'gun' && this.shotgunCd <= 0 && hd < FEEL.shotgunRange + spd * 0.12 && ahead) this.shotgun(z);
        else if (!over && hd < 4.4) { if (this.view !== 'gun') this.hurt(FEEL.dmgWreck); r.vx *= 0.5; r.vz *= 0.5; r.speed *= 0.5; this.dropHazard(z, 'ram'); }
        else if (z.life <= 0 || hd > 700) this.dropHazard(z, 'land');
      }
    }
    // ---- the guns. On the turret they are yours. At the wheel the crew cover the truck: they shoot wreckage, never the storm ----
    this.inZone = dist < this.zone; this.zoneT = this.inZone ? (this.zoneT || 0) + dt : 0; if (!over) this.chase.update(dt, t); else this.chase.hideForecast();
    if (!over) {
      if (this.view === 'gun') { r.aim = this.gn.yaw; this.gn.update(dt, input); }
      else if (target && target.state === 'fly') { const h = target.h; _b.set(h.x, h.y, h.z); this.mg(dt, _b, this.gun.every); target.hp -= this.p.mgDps * FEEL.crewGunShare * dt; h.dmg = clamp(1 - target.hp / target.max, 0, 1); if (target.hp <= 0) this.dropHazard(target, 'mg'); }
    }

    // ---- contact with the funnel, satellites, the surge ----
    if (!over && this.phase === 'rip' && this.role === 'dorothy' && s.alive) { // DOROTHY's run: the ring is the place, the wall behind it is too far
      const foot = this.dropR - FEEL.dropMargin + TETHER.hitPad; // (2.49: its foot leans off the ring as it writhes, and you can come at it from any side now: touching the foot sets her down too, unless it is already lunging at you: a windup is a warning, not a bite)
      if (!this.dropped && (this.ringDist < this.dropR + 4 || (dist < foot + 4 && !(this.tether && this.tether.dangerous && this.tether.step !== 'windup' && this.tether.reaches(this.tc))))) this.dropDorothy();
      if (dist < foot && r.immune <= 0) { if (this.hurt(FEEL.dmgTooClose) && r.hull > 0) { r.fling(nx, nz, 30, 5); this.call('TOO CLOSE', 'bad', 0.8); } }
    }
    if (!over && s.alive && this.role !== 'dorothy' && !this.dug && ['chase', 'hold', 'rip'].includes(this.phase) && dist < s.killRadius && r.immune <= 0) { if (this.hurt(FEEL.dmgCore) && r.hull > 0) { r.fling(nx, nz, 55); this.call('TOO CLOSE', 'bad'); } }
    // satellites circle the anchor (the same point as the funnel until it is harpooned): on the line they do not lunge with her
    // 2.51: and when she is open they falter with her: they stop, thin out, their rings go out and they cannot hurt you, so a green
    // ring means what it says. Their rings come back before they do (satK: 1 up and dangerous, 0 reeling)
    if (this.sats.length) { this.satsTick(dt); SAT_MAT.opacity = 0.85 * this.satK; }
    for (let i = this.sats.length - 1; i >= 0; i--) {
      const st = this.sats[i], m = st.storm; st.hit -= dt;
      if (!st.dead) { st.ang += s.spin * 0.55 * dt * this.satK; st.t = t; m.thinTarget = 0.35 + 0.65 * this.satK; this.satAt(st, 0, _sat); m.spin = s.spin; m.place(_sat.x, _sat.z); if (!over && this.satsBite && st.hit <= 0 && Math.hypot(r.x - m.x, r.z - m.z) < 7.5) { st.hit = 1.5; if (this.hurt(FEEL.dmgSatellite) && r.hull > 0) { const d = Math.hypot(r.x - m.x, r.z - m.z) || 1; r.fling((r.x - m.x) / d, (r.z - m.z) / d, 24, 6); } } }
      m.update(dt, t); st.mark.visible = !st.dead; st.mark.position.set(m.x, m.groundY + 0.5, m.z); if (st.dead && !m.visible) { m.dispose(); G.scene.remove(st.mark); this.sats.splice(i, 1); }
    }
    if (this.phase === 'surge' && this.surge) {
      const sg = this.surge; sg.r += FEEL.surgeSpeed * dt; const rd = Math.hypot(r.x - sg.x, r.z - sg.z), k = sg.r / FEEL.surgeRadius;
      fx.setRing(sg.x, sg.z, sg.r, 1, 0.9 * (1 - k * k * 0.7), PALETTE.accent, 9);
      for (let i = 0; i < 3; i++) if (Math.random() < dt * 30) { const a = Math.random() * 6.283, px = sg.x + Math.cos(a) * sg.r, pz = sg.z + Math.sin(a) * sg.r; fx.puff(px, fx.ground(px, pz) + 3, pz, 14, '#6e5637', 0.8, 6); }
      if (!sg.hit && !over && Math.abs(rd - sg.r) < 8 && sg.r > 40) { sg.hit = true; if (this.hurt(FEEL.dmgSurge) && r.hull > 0) r.fling((r.x - sg.x) / (rd || 1), (r.z - sg.z) / (rd || 1), 34, 8); }
      if (sg.r >= FEEL.surgeRadius) { if (!sg.hit && !over) { r.addBoost(0.6); this.earn(5); this.call('CLEAN ESCAPE', 'good', 0.9, 3); this.attackT = Math.max(this.attackT, FEEL.calloutRead); /* it gets read: nothing thrown over it */ } this.surge = null; fx.hideRing(); if (!over) { this.phase = 'chase'; this.phaseT = 0; this.spawnSats(); if (this.snapNext) { this.snapNext = false; this.snapLine(); } } }
    }

    // ---- attacks ----
    const running = this.pursuit; // (2.41: it throws further and more often while it runs from you)
    if (!over && s.alive && this.phase === 'chase' && !this.dug && dist < (running ? INSTINCT.pursuitThrow : 360)) {
      // a piece that will land on the truck is heard as well as ringed: pings that close up as it comes down
      if (this.view === 'gun') { let hot = null; for (const z of this.hz) if (this.willHit(z) && (!hot || z.h.dur - z.h.t < hot.h.dur - hot.h.t)) hot = z; if (!hot) this.pipT = 0; else if ((this.pipT -= dt) <= 0) { const left = hot.h.dur - hot.h.t; G.audio.incoming(clamp(1 - left / 2.2, 0, 1), hot.big); this.pipT = clamp(left * 0.28, 0.11, 0.5); } }
      if (!this.seq && !this.melee && !(this.cr && this.cr.busy)) this.attackT -= dt * (this.inZone ? 1.1 : 1) * (1 + 0.5 * this.ai.desp) * (running ? 1.15 : FEEL.pinRage[0] + (FEEL.pinRage[1] - FEEL.pinRage[0]) * this.rage); /* (2.42: not while its hands are full) */ if (this.attackT <= 0 && this.time - this.seatT >= FEEL.seatQuiet && !this.sp.busy && !this.grab) { const ev = this.def.attackEvery[Math.min(this.stage, this.def.attackEvery.length - 1)]; this.attackT = ev * this.ar(0.8, 1.2) * this.p.tele * (this.view === 'gun' ? FEEL.gunnerBreather : 1); this.attack(); }
    }

    // ---- cable, the monster, what the storm ate ----
    // no ring since 2.14: the storm itself shows it. Its heart glows on the funnel where it can be hurt (on the side you are shooting
    // from), cracks spread from it as this phase's strength goes, and it is brightest when it is yours to hit. The funnel thins too.
    const frac = this.hp / this.stageMax;
    if (b && s.alive) {
      const fin = this.phase !== 'chase' && this.phase !== 'surge' && this.phase !== 'hold', P = this.view === 'gun' ? this.gn.weak : r, B = this.gn.bandGeo(_hb);
      const open = this.openT > 0 || (this.phase === 'hold' && !this.guarding); // (2.42: open, its heart flares)
      s.setHeart(P.x, P.z, b.v, fin ? (open ? 1.3 : 1) : this.phase === 'surge' ? 0.3 : open ? 1.35 : this.inZone ? 0.85 : 0.5, this.gn.heartSize(B, fin) * (open ? 1.35 : 1)); s.wound = fin ? 1 : 1 - frac; // the size the gun's hit test uses
    }
    if ((this.phase === 'chase' || this.phase === 'hold') && s.alive) s.thinTarget = 0.42 + 0.58 * (s.bandsLeft - 0.45 * (1 - frac)) / s.bands.length;
    if (this.anchors.length && b && !over) this.drawLines(t); else if (this.anchors.length && over) this.hideCables(); // 2.42: a line from every stake
    // rope range: amber while you are outside it, green once the harpoon can reach (2.49)
    if (!this.surge) { if (!over && this.phase === 'rip' && !this.dropped) fx.setRing(this.ringX, this.ringZ, this.dropR, 1, 0.6 + 0.3 * Math.sin(t * 7), PALETTE.signal, 4); else if (!over && this.phase === 'chase' && this.held && this.view === 'drive' && dist < this.zone * 2.6) { const inR = dist < this.reach, go = this.goIn, hot = inR && !go; fx.setRing(s.x, s.z, this.reach, 1, go ? 0.85 : hot ? 0.55 + 0.3 * Math.sin(t * 9) : 0.4, go ? PALETTE.signal : hot ? PALETTE.accent : PALETTE.primary, go || hot ? 7 : 4); } /* 2.43: run down, at the wheel, the ring is its reach: magenta and pulsing while you are inside it. 2.50: green while it is open: go in */ else if (!over && this.pursuit && dist < this.zone * 3) { const inR = dist <= this.ropeR; fx.setRing(s.x, s.z, this.ropeR, 1, inR ? 0.5 + 0.3 * Math.sin(t * 9) : 0.55 + 0.2 * Math.sin(t * 5), inR ? PALETTE.signal : PALETTE.primary, inR ? 6 : 5); } else fx.hideRing(); }
    this.convoy.update(dt, t, this.home || r, s);
    w.update(dt, s);
    for (const e of w.events) { if (e.kind === 'rip') { fx.puff(e.x, e.y + 3, e.z, e.big ? 22 : 9, '#b89a58', 1.2); if (e.cow && dist < 420 && this.time - (this.mooT || -9) > 2.2) { this.mooT = this.time; G.audio.moo(); } if (e.big) this.wrecked(e, 'strain'); else this.slow(RACE.small); } else if (e.type && (e.kind === 'tear' || e.kind === 'crash' || e.kind === 'land')) this.wrecked(e, e.kind); else if (e.kind === 'land' && Math.hypot(e.x - r.x, e.z - r.z) < 120) fx.puff(e.x, e.y + 1, e.z, 7); }
    w.events.length = 0;
    s.hit = Math.max(0, (s.hit || 0) - dt * 3); const core = this.phase === 'dorothy' ? 0.3 + 0.5 * Math.min(1, this.phaseT / FEEL.dorothySeconds) : this.phase === 'kill' ? (this.coreOpen ? 1.0 + 0.2 * Math.sin(t * 30) : 0.3) : this.phase === 'rip' ? 0.5 + 0.2 * Math.sin(t * 10) : Math.max(s.hit * 0.8, this.inZone && this.firing > 0 ? 0.18 : 0);
    s.mat.uniforms.uCore.value += (core - s.mat.uniforms.uCore.value) * Math.min(1, dt * 10);
    this.far = dist > 460 ? this.far + dt : 0;
    this.dataShown += (this.data - this.dataShown) * Math.min(1, dt * 8);
  }
  // 2.48: a building coming apart (src/wreck.js), as it is seen, heard and felt from where you are: it leans and groans (strain), the
  // roof goes (tear), a wall comes down (crash), and what went up comes down somewhere else (land)
  wrecked(e, what) {
    const G = this.G, fx = G.fx, r = this.rig, S = STUFF[e.type]; if (!S) return; const d = Math.hypot(e.x - r.x, e.z - r.z), near = 1 - Math.min(1, d / 260), big = Math.max(1, Math.min(2.2, d * 0.006)); // (bits grow with distance, as sparks do, so it reads from the wheel)
    if (d > 700) return; const rn = () => fx.rnd() - 0.5, low = fx.low;
    if (what === 'tear') { fx.debris(e.x, e.y, e.z, low ? 4 : 12, S.bits, 1.1 * big, 17, 0, 6); for (let i = 0; i < (low ? 1 : 4); i++) fx.puff(e.x + rn() * 9, e.y + rn() * 3, e.z + rn() * 9, 9 + 5 * fx.rnd(), S.dust, 1.3, 4); }
    else if (what === 'crash') { const n = low ? 2 : 3 + Math.min(4, e.big * 0.4); for (let i = 0; i < n; i++) fx.puff(e.x + rn() * e.big, e.y + 1 + fx.rnd() * 2, e.z + rn() * e.big, 7 + 6 * fx.rnd(), S.dust, 1.2 + 0.5 * fx.rnd(), 2, rn() * 14, rn() * 14); fx.debris(e.x, e.y + 1, e.z, low ? 3 : 9, S.bits, 0.9 * big, 15); }
    else if (what === 'land') { if (d < 420) { fx.puff(e.x, e.y + 1, e.z, 12, S.dust, 1.1); fx.debris(e.x, e.y + 1, e.z, low ? 2 : 6, S.bits, big, 13); } }
    if (what !== 'strain') fx.shake((what === 'crash' ? 7 : what === 'tear' ? 5 : 4) * near * near);
    const c = G.camera, cx = c.matrixWorld.elements; G.audio.wreck(S.sound, what, d, d > 1 ? ((e.x - r.x) * cx[0] + (e.z - r.z) * cx[2]) / d : 0);
  }
  // the share text's rows: one square per band at the wheel and on the gun, one per window of the finale
  rows() {
    const R = this.rec, n = Math.min(this.stage + (this.result || this.phase === 'won' ? 0 : 1), this.storm.bands.length), chase = [], guns = [];
    for (let i = 0; i < Math.max(1, n); i++) {
      const w = R.wheel[i] || 0, S = GRADE.share; chase.push(w <= 0 ? 'g' : w < S.hullOk ? 'y' : 'r');
      const a = R.rounds[i] ? (R.hits[i] || 0) / R.rounds[i] : 0; guns.push(!R.rounds[i] ? 'y' : a >= S.accGood ? 'g' : a >= S.accOk ? 'y' : 'r');
    }
    return { chase, guns, harpoon: R.harpoon.slice(), dorothy: R.dorothy.slice(), kill: R.kill.slice() };
  }
  mg(dt, pos, every) {
    const G = this.G, r = this.rig; r.aim = Math.atan2(pos.x - r.x, pos.z - r.z); this.firing = 0.15; this.mgT -= dt; if (this.mgT > 0) return; this.mgT = every;
    const snd = this.gun.sound;
    r.muzzle(_a); _c.set(pos.x + rand(-1.2, 1.2), pos.y + rand(-1.2, 1.2), pos.z + rand(-1.2, 1.2)); G.fx.tracer(_a, _c); G.fx.sparks(_c.x, _c.y, _c.z, 1, 2.5, 12, '#ffd27a'); G.fx.flashAt(_a.x, _a.y, _a.z, snd === 'cannon' ? 5 : 2.6, '#ffd27a', 0.05); G.audio[snd](); if (snd === 'cannon') { G.fx.tracer(_a, _c); G.fx.flashAt(_c.x, _c.y, _c.z, 6, '#ffb14a', 0.12); }
    if (Math.random() < 0.35) G.fx.flashAt(_c.x, _c.y, _c.z, 2.2, '#ffe9b0', 0.06);
  }
  shotgun(z) {
    const G = this.G, r = this.rig, h = z.h; this.shotgunCd = FEEL.shotgunReload * (this.view === 'gun' ? FEEL.gunnerShotgun : 1); r.muzzle(_a); r.aim = Math.atan2(h.x - r.x, h.z - r.z);
    for (let i = 0; i < 7; i++) { _c.set(h.x + rand(-4, 4), h.y + rand(-3, 3), h.z + rand(-4, 4)); G.fx.tracer(_a, _c); }
    G.fx.flashAt(_a.x, _a.y, _a.z, 8, '#fff1c4', 0.1); G.audio.shotgun(); G.fx.shake(5); this.dropHazard(z, 'shotgun'); this.call('BOOM', 'good', 0.5, 1);
  }

  // 2.43: what the first storm's lesson reads (src/lesson.js): the moment, as the player sees it
  lessonView(axes, input) {
    const r = this.rig, wheel = this.view === 'drive', v = this._lv || (this._lv = {}); v.time = this.time; v.step = this.step; v.phase = this.phase; v.dist = this.dist; v.ropeR = this.ropeR; v.role = this.role; v.need = this.need; v.slowed = this.slowed;
    v.inReach = this.held && this.inReach; v.inRange = this.dist <= this.zone * FEEL.wheelGunRange; v.openT = this.openT; v.goIn = this.goIn; v.wheel = wheel; v.held = this.held; v.dropped = !!this.dropped; v.cine = !!this.cine; v.boostReady = r.boostCharge >= 1; v.lines = this.anchors.length;
    v.markedNear = this.hz.some((z) => { if (!z || z.state !== 'fly') return false; const left = Math.max(0, z.h.dur - z.h.t); return Math.hypot(z.h.tx - r.x - r.vx * left, z.h.tz - r.z - r.vz * left) < z.rad * 2.4 + 8; }); // a circle where you are going
   
    if (axes) { v.steering = wheel && Math.abs(axes.steer) > 0.3; v.driving = wheel && axes.throttle > 0.5; v.holding = !!(input && input.holding && input.holding('action')) || !!this.G.botWheel; }
    return v;
  }
  // the one line of coaching for this moment
  coachLine() {
    const ph = this.phase, d = this.dist;
    if (this.cine) return this.canSkip() ? (this.G.input.usingTouch ? 'TAP TO SKIP' : 'SPACE TO SKIP') : ph === 'dorothy' ? 'DOROTHY IS READING THE CORE' : '';
    if (ph === 'chase' && this.view === 'gun' && this.gn.weapon !== 'rocket' && this.hz.some((z) => this.willHit(z))) return this.hz.some((z) => z.big && this.willHit(z)) && this.gn.rockets > 0 ? 'ARMOUR INCOMING: SWAP TO ROCKETS' : 'INCOMING: SHOOT IT DOWN'; // a hit coming outranks everything on this line (armour thrown beside the truck is not named)
    const touch = this.G.input.usingTouch, m5 = (v) => { const k = v > 100 ? 25 : v > 40 ? 10 : 5; return Math.max(5, Math.round(v / k) * k); }; if (this.result) return ''; // (2.50: coarser far out: in fives, at 120 mph, the line changed ten times a second)
    const out = this.sp.coach(); if (out) return out;
    // what it is about to do to you outranks the rest
    const c = this.cr, ca = c && c.action;
    if (ca && ca.name === 'swipe' && ca.beat < 2 && this.view === 'drive' && !this.dug) return 'SWIPE: BRAKE OR GET OUT OF ITS REACH';
    if (ca && ca.name === 'slam' && ca.beat < 2 && this.view === 'drive' && !this.dug) return 'SLAM: GET OUT OF THE CIRCLE';
    if (this.grab) return this.view === 'drive' ? 'IT HAS YOU: KEEP FIRING ON IT TO BREAK FREE' : 'IT HAS YOU: SHOOT THE HEART TO BREAK FREE';
    if (ph === 'surge' && this.surge && !this.dug) { const gap = Math.hypot(this.rig.x - this.surge.x, this.rig.z - this.surge.z) - this.surge.r; return gap > 0 ? `OUTRUN THE WALL: ${Math.round(gap / 10) * 10} M BEHIND YOU` : 'OUTRUN THE WALL'; }
    // 2.49: then the one thing to do now, and in the wrong vehicle for it, that is the switch
    if (this.role !== this.need) return { harpoon: "SWITCH TO WINCH: IT NEEDS A SECOND LINE", rig: ph === 'hold' ? 'SWITCH TO YOUR RIG: IT NEEDS A SECOND LINE' : this.held ? 'SWITCH TO YOUR RIG: IT HAS THE GUNS' : 'SWITCH TO YOUR RIG', dorothy: 'SWITCH TO DOC: DOROTHY IS ON THE BUS', rocket: 'SWITCH TO SPARKS: FINISH IT WITH A ROCKET' }[this.need];
    if (this.lesson && this.view === 'drive') { const l = this.lesson.line(this.lessonView(), touch); if (l) { this.lesson.shownAt = this.time; return l; } } // 2.43: the first storm's lesson
    if (this.pursuit) {
      if (d <= this.ropeR) return touch ? 'IN RANGE: TAP HARPOON' : 'IN RANGE: SPACE TO HARPOON IT';
      if (this.slowed) return 'IT IS SLOWED: CLOSE IN NOW';
      if (this.chase.forecast.on && d > this.zone) return 'IT WILL TURN: CUT IT OFF AT THE BEAM';
      this.boostAsk = this.rig.boostCharge >= 1 && d > this.ropeR + (this.boostAsk ? 20 : 45); if (this.boostAsk) return 'BOOST TO CLOSE IN'; // (2.43: held until it is nearer, so the line does not flicker on the edge)
      return this.far > 2.5 ? 'CATCH IT: ROADS ARE FASTER' : `CATCH IT: ${m5(d - this.ropeR)} M TO HARPOON RANGE`;
    }
    if (ph === 'hold') {
      if (this.newDuel && this.view === 'drive') { this.duelSaid = this.time; return touch ? 'NOW PUSH WHERE YOU WANT TO GO · UP IS AT IT' : 'W GOES AT IT · S AWAY · A AND D ROUND IT'; } // 2.50: how you drive has changed: said once, ever
      const q = this.rope(); if (!q.side) return `GO ROUND IT TO THE BEACON: ${m5(this.mark ? this.mark.d : d)} M`; if (!q.near) return `GET CLOSER: ${m5(d - this.ropeR)} M`;
      return this.guarding ? 'ITS ARM IS UP: WAIT FOR IT TO DROP' : touch ? 'TAP HARPOON: SECOND LINE' : 'SPACE TO HARPOON: SECOND LINE';
    }
    if (ph === 'chase') {
      const why = this.noteLine(); if (why) return why;
      if (this.view === 'gun') {
        if (this.gn.weapon === 'rocket') return 'ROCKETS: HOLD ON TARGET TO LOCK';
        if (this.gn.od >= 1 && this.gn.odT <= 0) return touch ? 'OVERDRIVE READY: TAP IT' : 'OVERDRIVE READY: SHIFT';
        return d > this.zone ? `AUTODRIVE IS CLOSING IN: ${m5(d - this.zone)} M` : 'SHOOT ITS GLOWING HEART';
      }
      if (d > this.zone * FEEL.wheelGunRange) return `GET IN RANGE: ${m5(d - this.zone * FEEL.wheelGunRange)} M`;
      if (this.goIn) return this.inReach ? 'EVERY ROUND COUNTS: POUR IT ON' : 'GREEN RING: GO IN AND FIRE';
      if (this.inReach) return 'GET OUT OF THE RING: IT CAN REACH YOU';
      return touch ? 'HOLD THE FIRE BUTTON · KEEP MOVING' : 'HOLD SPACE TO FIRE, AND KEEP MOVING'; // 2.43: the ring is its reach: inside it swipes and slams
    }
    if (ph === 'rip') return this.dropped ? 'DEPLOY ON THE GREEN' : `DRIVE DOROTHY TO ITS FOOT: ${Math.max(0, Math.round((this.ringDist - this.dropR) / 5) * 5)} M`;
    if (ph === 'dorothy') return 'DOROTHY IS READING THE CORE';
    if (ph === 'kill') return this.coreOpen ? 'THE WALL IS OPEN: FIRE' : 'WAIT FOR THE WALL TO OPEN, THEN FIRE';
    return '';
  }
}
