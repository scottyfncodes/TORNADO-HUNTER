// In-mission HUD: hull and speed on the left, the storm in the middle, the pad under the right thumb.
// At the wheel the pad is BOOST and one action button. On the gun it is FIRE, a weapon swap and DRIVE, and the
// centre of the screen gets the sights: a reticle per weapon, a hit marker, and the health of whatever you are hitting.
// Writes to the DOM only when a value actually changes.
import * as THREE from '../vendor/three.module.min.js';
import { FEEL, CREW, efLabel } from './config.js';
import { money } from './hunt.js';
import { ROLES } from './combat.js';
import { duelling } from './duel.js';

const $ = (id) => document.getElementById(id);
const _v = new THREE.Vector3();
const overlap = (a, b) => { const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); return A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom; };
// hit markers: a tick for a hit, a wider amber one for a critical, a green burst when it comes apart, grey when it did nothing
const SEAT = { rocket: 'Sparks · rocket truck' };
// 2.49: the hunt's five steps (Mission.step)
const PHASES = ['chase', 'hold', 'weaken', 'dorothy', 'kill'], PHASE_NAME = { chase: 'Chase', hold: 'Hold', weaken: 'Weaken', dorothy: 'Dorothy', kill: 'Rocket' };
const MARK = { hit: [1.0, 0.82, 130], crit: [1.5, 1.0, 190], kill: [1.95, 1.2, 320], weak: [0.8, 0.7, 110], far: [0.8, 0.7, 110] };

export class Hud {
  constructor() {
    this.el = $('hud'); this.last = {}; this.hullSegs = [];
    const segs = $('hull-segs'); for (let i = 0; i < 12; i++) { const s = document.createElement('i'); segs.appendChild(s); this.hullSegs.push(s); }
    this.flashEl = $('flash'); this.flashV = 0; this.calm = false;
    this.ret = $('reticle'); this.hm = $('hitmark'); this.hmAt = 0; this.targetT = 0; this.clock = 0;
    this.marks = []; const mk = $('marks'); for (let i = 0; i < 5; i++) { const e = document.createElement('i'); e.hidden = true; mk.appendChild(e); this.marks.push({ e, on: false, cls: '' }); }
  }
  set(key, val, fn) { if (this.last[key] !== val) { this.last[key] = val; fn(val); } }
  deny(id) { const b = $(id); if (!b) return; b.classList.remove('deny'); void b.offsetWidth; b.classList.add('deny'); }
  show(on) { this.el.hidden = !on; if (!on) { document.body.classList.remove('duel'); this.last = {}; this.ret.hidden = true; } }
  // 2.29: a big beat punches in over the footage as a comic burst (and is gone in under a second)
  burst(kind, text, sub = '', ms = 950) {
    const e = $('burst'); $('burst-w').textContent = text; $('burst-s').textContent = sub; e.dataset.kind = kind; e.hidden = false; e.style.animationDuration = `${ms - 50}ms`;
    e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); document.body.classList.add('bursting'); this.burstAt = this.clock; clearTimeout(this.burstT); this.burstT = setTimeout(() => { e.hidden = true; e.classList.remove('go'); document.body.classList.remove('bursting'); }, ms);
  }
  flash(strength, color) { this.flashV = Math.max(this.flashV, strength * 0.7); this.flashEl.style.background = color || '#ffffff'; }

  // a shot landed: kind is hit, crit, kill, weak (it barely marked it) or far (out of range)
  hit(kind) {
    const m = MARK[kind] || MARK.hit; if (kind !== 'kill' && kind !== 'crit' && this.clock - this.hmAt < 0.05) return; this.hmAt = this.clock;
    this.set('hmk', kind, (v) => { this.hm.setAttribute('class', 'hitmark ' + v); });
    if (this.hm.animate) this.hm.animate(this.calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: `scale(${m[0]})` }, { opacity: 1, transform: `scale(${m[1]})`, offset: 0.35 }, { opacity: 0, transform: `scale(${m[1]})` }], { duration: m[2], easing: 'ease-out' });
  }
  // the thing under the sights: its name and how much of it is left. what: haz, sat or band.
  target(label, frac, what) {
    this.targetT = frac <= 0 ? 0.7 : 1.3; const f = Math.max(0, Math.min(1, frac));
    this.set('tOn', true, () => { $('ret-info').hidden = false; });
    this.set('tLabel', frac <= 0 ? (what === 'band' ? 'TORN OPEN' : label.includes('DESTROYED') ? label : label + ' DESTROYED') : label, (v) => { $('ret-label').textContent = v; });
    this.set('tFill', Math.round(f * 40), (v) => { $('ret-fill').style.transform = `scaleX(${v / 40})`; });
    this.set('tTone', frac <= 0 ? 'dead' : f < 0.34 ? 'low' : f < 0.67 ? 'mid' : '', (v) => { $('ret-info').className = 'ret-info ' + v; });
  }

  begin(m) {
    this.last = {}; this.targetT = 0; $('burst').hidden = true; clearTimeout(this.burstT); document.body.classList.remove('bursting'); this.burstAt = -9; this.burstCall = null; $('ret-info').hidden = true; $('ret-note').hidden = true; this.ret.hidden = true; for (const k of this.marks) { k.on = false; k.e.hidden = true; }
    $('storm-name').textContent = m.def.name; $('storm-ef').textContent = m.daily === 'scored' ? 'DAILY' : m.daily ? 'PRACTICE' : efLabel(m.ef);
    const pips = $('band-pips'); pips.textContent = ''; this.pips = m.storm.bands.map(() => { const i = document.createElement('i'); pips.appendChild(i); return i; });
  }

  update(dt, m, camera, touch, calm) {
    const r = m.rig, s = m.storm; this.clock += dt; this.calm = !!calm;
    this.flashV = Math.max(0, this.flashV - dt * 3.5); this.set('flash', Math.round(this.flashV * 20), (v) => { this.flashEl.style.opacity = v / 20; });
    this.set('duel', duelling(m), (v) => document.body.classList.toggle('duel', v)); // 2.50: face to face, the picture's middle is the storm's
    this.set('touch', touch, (v) => document.body.classList.toggle('touch', v));
    const hull = Math.ceil(r.hull / r.hullMax * 12);
    this.set('hull', hull, (v) => { this.hullSegs.forEach((e, i) => e.classList.toggle('off', i >= v)); $('hud-hull').classList.toggle('low', v <= 3); });
    this.set('hit', r.immune > 0.2, (v) => $('hud-hull').classList.toggle('hit', v));
    this.set('data', Math.round(m.dataShown), (v) => { $('hud-data').textContent = v; });
    this.set('mph', Math.round(r.mph / 2) * 2, (v) => { $('rig-mph').textContent = v; });
    this.set('boosting', r.boostT > 0, (v) => $('hud-speed').classList.toggle('boost', v));
    this.set('smph', Math.round(m.stormMph / 5) * 5, (v) => { $('storm-mph').textContent = v; }); // ground speed: on the line, the anchor's creep
    this.set('lunge', !!(m.tether && m.tether.dangerous), (v) => $('hud-storm').classList.toggle('lunge', v)); // and the lunges on top of it
    this.set('pips', s.bands.map((b) => (b.gone ? 'gone' : '')).join(','), (v) => v.split(',').forEach((c, i) => { this.pips[i].className = c; }));
    // one bar: the storm's strength while the guns work on it, then the window for whichever step comes next
    // (2.49) while it runs from you the bar is how near you are to harpoon range; on one line, how long that line will last
    const ph = m.phase, run = m.pursuit, mode = ph === 'kill' || ph === 'dorothy' ? 'stagger' : ph === 'hold' || ph === 'rip' ? 'open' : run ? 'wind' : '';
    this.set('mode', mode, (v) => { const e = $('hud-storm'); e.classList.toggle('open', v === 'open'); e.classList.toggle('stagger', v === 'stagger'); e.classList.toggle('wind', v === 'wind'); });
    // the label is the step you are on, of five (the strip under the bar shows them)
    const step = m.step, idx = PHASES.indexOf(step);
    this.set('stabLabel', step, (v) => { $('stab-label').textContent = `${idx + 1}/5 ${PHASE_NAME[v] || v}`; });
    this.set('track', idx + (m.result ? 10 : 0), () => { $('phase-track').querySelectorAll('i').forEach((e, i) => { e.className = m.result && m.result.won ? 'done' : i < idx ? 'done' : i === idx ? 'now' : ''; }); });
    const fill = ph === 'won' ? 0 : ph === 'kill' ? m.killT / m.p.kill : ph === 'dorothy' ? 1 - m.phaseT / FEEL.dorothySeconds : ph === 'rip' ? m.hookT / m.p.hook : ph === 'hold' ? m.holdT / m.holdMax : run ? 1 - (m.dist - m.ropeR) / 420 : m.shield;
    this.set('slowed', !!m.slowed && s.alive, (v) => $('hud-storm').classList.toggle('slowed', v)); // what it tore up is costing it: its speed goes green
    this.set('stab', Math.round(Math.max(0, Math.min(1, fill)) * 100), (v) => { $('stab-fill').style.transform = `scaleX(${v / 100})`; });
    this.set('stabHit', ph === 'chase' && s.hit > 0.3, (v) => $('stab-bar').classList.toggle('hit', v));
    this.set('zone', ph === 'chase' && m.inZone, (v) => $('hud-storm').classList.toggle('inzone', v));
    // 2.40: where it is going, as a tracker reads it (the town it is after and how far it has to go, or that it is running, or
    // cornered), and what it has cost so far. Magenta when a town is close and in its path
    const ai = m.ai, f = ai.focus, fd = f ? Math.hypot(f.x - s.x, f.z - s.z) : 0, free = m.pursuit || (ph === 'surge' && !m.held); // (2.49: held, it is going nowhere)
    const path = !s.alive ? 'Gone' : !free ? 'Held' : ai.mood === 'cornered' ? 'Cornered' : ai.mood === 'fleeing' ? 'Running' : f && f.kind === 'town' ? `${f.name} ${Math.max(0, Math.round(fd / 50) * 50)} m` : f ? 'Farmland' : 'Open country';
    this.set('path', path, (v) => { $('path-to').textContent = v; });
    this.set('pathTone', ai.mood === 'cornered' || (free && f && f.kind === 'town' && fd < 700) ? 'threat' : ai.mood === 'fleeing' ? 'running' : '', (v) => { $('storm-path').className = 'path ' + v; });
    this.set('loss', money(m.ledger.lost), (v) => { const e = $('hud-loss'); e.textContent = v; if (m.ledger.lost > 0) { e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); } }); // it flashes as it rises
    const gun = m.view === 'gun' && !m.cine, g = m.gn;
    if (!gun) { // at the wheel: BOOST, and one button that is always the next thing to do
      const a = m.actionState();
      this.set('alabel', a.label, (v) => { $('action-label').textContent = v; });
      this.set('ahint', a.hint || '', (v) => { $('action-hint').textContent = v; });
      this.set('aready', (a.ready ? 1 : 0) + (a.ready && a.danger ? 2 : 0) + (a.hot ? 4 : 0) + (a.switch ? 8 : 0), (v) => { const b = $('btn-action'); b.classList.toggle('ready', (v & 3) === 1); b.classList.toggle('danger', (v & 3) === 3); b.classList.toggle('hot', (v & 7) >= 4); b.classList.toggle('sw', v >= 8); if ((v & 3) === 3) this.onReady && this.onReady(); });
      this.set('afill', Math.round(a.fill * 20), (v) => { $('btn-action').style.setProperty('--k', v / 20); });
      this.set('afiring', !!a.hold && m.firing > 0, (v) => $('btn-action').classList.toggle('firing', v)); // 2.42: held, it fires
      this.set('turret', m.phase === 'chase' && m.held && !m.result && !m.home && (!m.lesson || m.lesson.allows('turret')), (v) => $('btn-turret').classList.toggle('gone', !v));
      this.set('boost', Math.round(r.boostCharge * 20), (v) => { $('btn-boost').style.setProperty('--k', v / 20); $('btn-boost').classList.toggle('ready', v >= 20); });
    }
    this.set('cine', !!m.cine, (v) => this.el.classList.toggle('cine', v));
    this.set('gun', gun, (v) => { this.ret.hidden = !v; if (!v) { $('pip').hidden = true; this.last.pip = false; } // (the lead pip is the sights': it goes with them)
      $('hud-speed').classList.toggle('auto', v); this.last.seat = null; $('rig-mph').hidden = false; $('mph-lbl').textContent = v ? 'mph · auto' : 'mph'; if (!v) { for (const k of this.marks) { k.on = false; k.e.hidden = true; } this.targetT = 0; } });
    // 2.49: the four vehicles: the one you are in, the one this step needs, and which are holding a line
    const role = m.role, need = m.result ? role : m.need, can = m.canSwitch, tied = m.anchors.map((x) => x.by).join();
    this.set('crew', `${role}|${need}|${can}|${tied}`, () => { for (const k of ROLES) { const e = $('crew-' + k), now = k === role; e.classList.toggle('now', now); e.classList.toggle('need', !now && k === need && can); e.classList.toggle('tied', tied.includes(k)); e.setAttribute('aria-pressed', now); } $('crew-bar').classList.toggle('off', !can); });
    if (gun) this.gunner(dt, m, g, camera);
    const gr = m.grab; this.set('grab', !!gr, (v) => { $('grab').hidden = !v; });
    if (gr) this.set('grabGot', Math.round(Math.min(1, gr.got / gr.need) * 40), (v) => { $('grab-got').style.transform = `scaleX(${v / 40})`; });
    const ga = !gun && m.phase === 'rip' && m.dropped && !m.cine; this.set('gauge', ga, (v) => { $('gauge').hidden = !v; if (v) $('gauge-sweet').style.width = `${FEEL.deploySweet * 100}%`; });
    if (ga) { this.set('needle', Math.round(m.needle * 120), (v) => { $('gauge-needle').style.transform = `translateX(${v * 2}px)`; }); this.set('gaugeIn', m.deploySweet(), (v) => $('gauge').classList.toggle('in', v)); this.set('drums', m.tries ? m.tries.drums : 0, (v) => { $('gauge-label').textContent = `DEPLOY ON THE GREEN · ${v} ${v === 1 ? 'DRUM' : 'DRUMS'}`; }); }
    // green: why the game just changed your seat (and how to get the wheel back). Magenta: you are losing it. Amber: do this
    const line = m.coachLine(), n = m.seatNote, tone = /^SWITCH/.test(line) ? 'seat' : n && (line === n.text || line === n.shown) ? 'seat' : /SKIP$/.test(line) ? '' : /CATCH|CLOSER|OUTRUN|ARMOUR|INCOMING/.test(line) ? 'bad' : /FIRE|GLOW|BOOST|DEPLOY|ITS FOOT|LOCK|HARPOON|SLOWED|BEACON/.test(line) ? 'good' : '';
    this.set('coach', line, (v) => { $('hud-coach').textContent = v; }); this.set('coachTone', tone, (v) => { $('hud-coach').className = 'coach ' + v; });
    if (m.callout !== this.callObj) { this.callObj = m.callout; this.callAt = this.clock; } // when each call went up
    if (m.callout && m.callout !== this.burstCall && Math.abs(this.callAt - this.burstAt) < 0.15) this.burstCall = m.callout; // the call raised with a burst: the burst said it
    const call = m.calloutT > 0 && m.callout && m.callout !== this.burstCall ? m.callout : null;
    this.set('callout', call ? call.text + call.tone : '', () => { const e = $('hud-callout'); e.hidden = !call; if (call) { e.textContent = call.text; e.className = 'callout ' + call.tone; } this.last.clash = null; });
    const bark = m.barkT > 0 && m.bark ? m.bark : null;
    this.set('bark', bark ? bark.text : '', () => { $('hud-bark').hidden = !bark; if (bark) { $('bark-name').textContent = bark.name; $('bark-text').textContent = bark.text; const c = CREW.find((x) => x.name === bark.name); $('hud-bark').classList.toggle('has-face', !!c); if (c) $('bark-face').style.backgroundImage = `url(ui/crew/${c.id}.svg)`; } this.last.clash = null; }); // 2.29: a face beside the line
    // a callout outranks the crew's chatter: where the two would overlap (it depends on the screen and the words), the bark steps aside
    this.set('clash', !!(call && bark) && overlap($('hud-callout'), $('hud-bark')), (v) => $('hud-bark').classList.toggle('aside', v));
    // an arrow on the screen edge when the storm is out of frame
    _v.set(s.x, s.groundY + 40, s.z).project(camera);
    const off = _v.z > 1 || Math.abs(_v.x) > 1.02 || Math.abs(_v.y) > 1.2;
    const arrow = off && s.alive && !(gun && this.hotOn);
    this.set('arrowOn', arrow, (v) => { $('storm-arrow').hidden = !v; });
    if (arrow) {
      let x = _v.x, y = _v.y; if (_v.z > 1) { x = -x; y = -y; } const k = 1 / Math.max(Math.abs(x), Math.abs(y), 0.001); x *= k * 0.86; y *= k * 0.7;
      const W = window.innerWidth, H = window.innerHeight, py = Math.max(H * 0.36, Math.min(H * 0.78, (-y * 0.5 + 0.5) * H)); // keep it off the plates and the pad
      $('storm-arrow').style.transform = `translate(${(x * 0.5 + 0.5) * W - 15}px, ${py - 15}px) rotate(${Math.atan2(x, y)}rad)`;
    }
  }

  // ---- the sights ----
  gunner(dt, m, g, camera) {
    const kill = m.phase !== 'chase', w = g.weapon, rk = w !== 'mg', locks = w === 'rocket', a = g.aim, W = window.innerWidth, H = window.innerHeight; // kill: any finale seat, where the pad is one button
    this.set('wpn', rk, (v) => { this.ret.classList.toggle('rk', v); });
    // whose seat: your own speed while the truck drives itself, or the crew member and the vehicle you are sitting on
    this.set('seat', SEAT[g.seatId] || '', (v) => { $('rig-mph').hidden = !!v; $('mph-lbl').textContent = v || 'mph · auto'; });
    // reticle: cream at rest, amber on something you can hurt, magenta on the seam (or a lock), dim when out of range
    // in a finale seat the launcher can only ever be fired at the core: a satellite or a piece of wreckage under its sights is not a target
    const can = m.canFire, reach = kill ? a.kind === 'core' && can : a.kind === 'haz' || a.kind === 'sat' || ((a.kind === 'band' || a.kind === 'hide') && m.inZone);
    this.set('aim', kill && !can ? 'far' : !a.kind ? '' : !reach ? 'far' : g.locked || (a.crit && !rk) ? 'hot' : 'on', (v) => { this.ret.classList.toggle('on', v === 'on'); this.ret.classList.toggle('hot', v === 'hot'); this.ret.classList.toggle('far', v === 'far'); });
    this.set('lock', locks ? Math.round(Math.min(1, g.lockT / FEEL.rocketLockSeconds) * 12) : 0, (v) => { this.ret.style.setProperty('--lock', v / 12); });
    const fin = m.phase === 'kill', note = g.noteT > 0 ? g.note : fin ? (!can ? 'CLOSING IN' : m.coreOpen ? 'OPEN: FIRE' : 'WALL SHUT: WAIT') : g.locked ? 'LOCKED' : locks && g.lock ? 'LOCKING' : '';
    this.set('note', note, (v) => { const e = $('ret-note'); e.hidden = !v; e.textContent = v; e.classList.toggle('hot', v === 'LOCKED' || v === 'OPEN: FIRE'); });
    const pipOn = g.leadOn && fin && can; this.set('pip', pipOn, (v) => { $('pip').hidden = !v; });
    if (pipOn) { _v.copy(g.lead).project(camera); const px = Math.round((_v.x * 0.5 + 0.5) * W), py = Math.round((-_v.y * 0.5 + 0.5) * H); this.set('pipXY', _v.z < 1 ? px * 10000 + py : -1, () => { $('pip').style.transform = `translate(${px}px, ${py}px)`; }); this.set('pipOpen', m.coreOpen, (v) => $('pip').classList.toggle('open', v)); }
    // OVERDRIVE: fills with crits on the heart, fired from its own button (or Shift / R)
    this.set('odGone', fin || m.phase !== 'chase', (v) => { $('btn-od').classList.toggle('gone', v); });
    this.set('od', Math.round(g.od * 20) + (g.odT > 0 ? 100 : 0), (v) => { const b = $('btn-od'); b.style.setProperty('--k', v >= 100 ? 1 : v / 20); b.classList.toggle('ready', v === 20); b.classList.toggle('on', v >= 100); });
    if (this.targetT > 0) { this.targetT -= dt; if (this.targetT <= 0) this.set('tOn', false, () => { $('ret-info').hidden = true; }); }
    // the pad
    this.set('fLabel', kill ? 'Rocket' : 'Fire', (v) => { $('fire-label').textContent = v; });
    const left = m.tries ? m.tries.rockets : 0;
    this.set('fHint', kill ? (m.phase === 'dorothy' ? 'AWAY' : !can ? 'CLOSING IN' : `${left} LEFT · ${Math.ceil(m.killT)} s`) : rk ? `ROCKET ${g.rockets}/${g.rocketMax}` : m.gun.name.toUpperCase(), (v) => { $('fire-hint').textContent = v; });
    this.set('fState', kill ? (m.phase === 'kill' ? (can && m.coreOpen ? 3 : can ? 2 : 0) : can ? 3 : 0) : rk ? (g.locked ? 3 : g.rockets > 0 && g.reload <= 0 ? 1 : 0) : 1, (v) => { const b = $('btn-fire'); b.classList.toggle('ready', v === 1 || v === 2); b.classList.toggle('danger', v === 3); if (v === 3 && kill) this.onReady && this.onReady(); });
    this.set('sLabel', rk ? 'Gun' : 'Rockets', (v) => { $('swap-label').textContent = v; });
    this.set('sHint', kill ? '' : rk ? '' : `${g.rockets} LEFT`, (v) => { $('swap-hint').textContent = v; });
    this.set('sOff', !kill && !rk && g.rockets <= 0, (v) => { $('btn-swap').classList.toggle('off', v); });
    this.set('solo', kill, (v) => { $('btn-swap').classList.toggle('gone', v); $('btn-drive').classList.toggle('gone', v); }); // the kill shot is one button
    // what is coming at the truck: a bracket on each piece in the air, an arrow at the edge when it is out of frame. A piece that
    // will land on the truck is marked as such, first, with a ring that closes on it as it comes: the circle on the ground,
    // brought up to where the gunner is looking
    let n = 0; const fly = this.fly || (this.fly = []); fly.length = 0;
    // the top of the picture belongs to the plates and the coach line: marks stop below them (measured, it differs by screen)
    if (!this.topAt || this.clock - this.topAt > 1) { this.topAt = this.clock; const cb = $('hud-coach').getBoundingClientRect(), sb = $('hud-storm').getBoundingClientRect(); this.topY = 1 - 2 * (Math.max(cb.bottom, sb.bottom) + 40) / H; }
    const top = this.topY, placed = this.placed || (this.placed = []); placed.length = 0;
    for (const z of m.hz) if (z && z.state === 'fly') { z.hot = m.willHit(z); fly.push(z); }
    fly.sort((p, q) => (q.hot - p.hot) || (p.h.dur - p.h.t) - (q.h.dur - q.h.t));
    for (const z of fly) {
      if (n >= this.marks.length) break; const h = z.h, k = this.marks[n++], left = h.dur - h.t;
      _v.set(h.x, h.y, h.z).project(camera); let x = _v.x, y = _v.y; const behind = _v.z > 1, off = behind || Math.abs(x) > 0.94 || y > top || y < -0.8; // off the picture, or under the plates along the top
      if (!off && !z.hot && Math.abs(x) * W < 84 && Math.abs(y) * H < 84) { n--; continue; } // the reticle is already on it
      if (off) { if (behind) { x = -x; y = -y; } const s = 1 / Math.max(Math.abs(x) / 0.9, y > 0 ? y / top : -y / 0.72, 0.001); x *= s; y *= s; }
      const px = Math.round((x * 0.5 + 0.5) * W), py = Math.round((-y * 0.5 + 0.5) * H);
      if (!z.hot && placed.some((q) => Math.abs(q[0] - px) < 48 && Math.abs(q[1] - py) < 48)) { n--; continue; } // it would sit on top of a mark already placed (pieces from one direction share an edge arrow): the hit keeps the spot
      placed.push([px, py]);
      const cls = (z.big ? 'big ' : '') + (left < 0.8 ? 'urgent ' : '') + (z.hot ? 'hit ' : '') + (off ? 'off' : '');
      if (!k.on) { k.on = true; k.e.hidden = false; } if (k.cls !== cls) { k.cls = cls; k.e.className = cls; }
      const ring = z.hot ? Math.round(Math.min(1, left / 1.4) * 14) : -1; if (k.ring !== ring) { k.ring = ring; k.e.style.setProperty('--k', ring < 0 ? 0 : ring / 14); }
      k.e.style.transform = `translate(${px}px, ${py}px)` + (off ? ` rotate(${Math.atan2(x, y).toFixed(2)}rad)` : '');
    }
    this.hotOn = fly.some((z) => z.hot); // a hit is coming: the storm's own arrow steps aside for it
    for (; n < this.marks.length; n++) { const k = this.marks[n]; if (k.on) { k.on = false; k.e.hidden = true; } }
  }
}
