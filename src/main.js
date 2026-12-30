// TORNADO HUNTER: boot, state machine (title, hq, playing, over), camera and the frame loop.
import { debugApi } from './debug.js';
import * as THREE from '../vendor/three.module.min.js';
import { FEEL, DUEL, STORMS, RIGS, upgradeFx } from './config.js';
import { duelling, frameDuel } from './duel.js';
import { save } from './save.js';
import { input } from './input.js';
import { audio } from './audio.js';
import { Sky, SHADOW_REACH } from './sky.js';
import { Crops } from './crops.js';
import { World, TOWNS } from './world.js';
import { Rig, loadModels } from './rig.js';
import { Storm } from './tornado.js';
import { Fx } from './fx.js';
import { Mission, ROLES } from './combat.js';
import { Hud } from './hud.js';
import { Weather } from './weather.js';
import { UI } from './ui.js';
import { grade, better } from './grade.js';
import { dayKey, dailyFor, extendStreak } from './daily.js';
import { Film } from './film.js';
import { GOV, governed, step } from './governor.js';
import { makeClock, tickClock } from './clock.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const G = { state: 'boot', paused: false, input, audio, save, mission: null, time: 0, fovKick: 0 };
window.__game = { state: 'title', score: 0, time: 0, phase: 'boot', view: 'drive', weapon: 'mg', rockets: 0, hull: 0, stability: 1, stage: 0, bands: 0, dist: 0, speed: 0, mph: 0, stormMph: 0, boost: 0, shot: 0, crits: 0, close: 0, hail: 0, data: 0, fps: 0, scale: 1 };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); }
catch { $('loading').querySelector('p').textContent = 'This device cannot run WebGL'; throw new Error('WebGL unavailable'); }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FEEL.camFov, 1, 0.5, 9000);
G.scene = scene; G.camera = camera; G.renderer = renderer; scene.add(camera); // the gunner's weapon hangs off the camera
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; // (2.47: drawn once a frame, for the picture only: never again for the sky's reflection)

// ---- resolution governor: hold the frame rate by trading pixels, never by dropping input ----
const quality = governed({ scale: Math.min(window.devicePixelRatio || 1, 2), min: 0.45, max: Math.min(window.devicePixelRatio || 1, 2), acc: 0, n: 0, detail: 1, low: false });
{ // a software rasteriser (or a very old GPU) starts on the low tier instead of discovering it the slow way
  const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software/i.test(name)) { quality.scale = 0.4; quality.min = 0.34; quality.max = 0.6; quality.detail = 0.3; quality.low = G.low = true; }
}
renderer.shadowMap.enabled = !quality.low;
function resize() {
  const w = window.innerWidth, h = window.innerHeight; renderer.setPixelRatio(quality.scale); renderer.setSize(w, h, false);
  camera.aspect = w / h; G.baseFov = camera.aspect >= 1 ? FEEL.camFov : Math.min(96, 2 * Math.atan(Math.tan(FEEL.camFov * Math.PI / 360) / Math.max(0.5, camera.aspect) * 0.9) * 180 / Math.PI);
  camera.fov = G.baseFov; camera.updateProjectionMatrix();
}
function govern(rawDt) { // 2.34: distant detail before clarity (src/governor.js)
  quality.acc += rawDt; quality.n++;
  if (quality.acc < GOV.window) return; const ms = quality.acc / quality.n * 1000; quality.acc = 0; quality.n = 0; window.__game.fps = Math.round(1000 / ms);
  if (step(quality, ms) === 'scale') { resize(); if (G.sky) G.sky.setRain(quality.scale >= 0.8 || ms < 45); }
  window.__game.scale = +quality.scale.toFixed(2); window.__game.detail = +quality.detail.toFixed(2);
}
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 250));

// ---- game api used by the menus and the mission ----
G.makeRig = () => {
  const s = save.s, def = RIGS.find((r) => r.id === s.loadout.rig) || RIGS[0], sparks = s.loadout.crew.includes('sparks'), u = upgradeFx(s.upgrades);
  return new Rig(scene, def, G.sky.stormEnv || G.sky.envMap, { low: !!G.low, hull: u.hull, boost: u.boost, recharge: u.boost * (sparks ? 1.35 : 1), glow: G.fx.dustTex, ups: s.upgrades });
};
G.kickFov = () => { G.fovKick = 10; };
// 2.25: a portrait of a rig, for the blueprint on the results screen: the real model, three-quarter front, rendered once
// off screen into a picture with a clear background, and kept
const portraits = {};
G.rigPortrait = (id) => {
  if (portraits[id]) return portraits[id];
  const def = RIGS.find((r) => r.id === id); if (!def || !renderer) return '';
  const W = 896, H = 560, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W / H, 0.5, 200), rt = new THREE.WebGLRenderTarget(W, H, { samples: G.low ? 0 : 4 });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  sc.add(new THREE.HemisphereLight('#dfe8e4', '#3a3226', 2.1)); const key = new THREE.DirectionalLight('#fff1d6', 2.6); key.position.set(6, 9, 7); sc.add(key);
  const rig = new Rig(sc, def, G.sky.stormEnv || G.sky.envMap, { low: !!G.low, hull: 1, boost: 1, recharge: 1, glow: null, ups: {} });
  rig.shadow.visible = false; rig.model.rotation.y = 0.62; rig.model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rig.model), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
  cam.position.set(c.x + r * 0.42, c.y + r * 0.5, c.z + r * 2.75); cam.lookAt(c);
  const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam);
  const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), img = cx.createImageData(W, H);
  for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); // GL rows run bottom up
  cx.putImageData(img, 0, 0); rig.dispose(); rt.dispose();
  // 2.47: framed on the vehicle itself, not on the box it was built in
  let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (img.data[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 > x0) { const w = x1 - x0 + 17, h = y1 - y0 + 17, out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(cv, x0 - 8, y0 - 8, w, h, 0, 0, w, h); return (portraits[id] = out.toDataURL('image/png')); }
  return (portraits[id] = cv.toDataURL('image/png'));
};
G.onScreen = (name) => { G.state = name === 'results' ? 'over' : name; input.setEnabled(false); input.setMode('drive'); document.body.classList.remove('playing'); G.hud.show(false); };
G.startMission = (def, opts = {}) => {
  abandon(); if (G.mission) G.mission.dispose(); if (G.attract) { G.attract.dispose(); G.attract = null; }
  G.world.reset(); G.fx.reset(); G.lastOpts = { def, opts }; G.runN = (G.runN || 0) + 1; input.setMode('drive'); view.name = 'drive'; view.t = 1;
  G.mission = new Mission(G, def, save.s.loadout, save.s.upgrades, opts); G.weather.begin(G.mission); G.sky.night = G.sky.nightTarget = def.night || 0; // (2.26)
  G.ui.hide(); G.hud.show(true); G.hud.begin(G.mission); G.state = 'playing'; G.paused = false; G.banked = false; G.resultShown = false;
  document.body.classList.add('playing'); input.clear(); input.setEnabled(true); camState.init = false; audio.suspend(false); document.activeElement && document.activeElement.blur && document.activeElement.blur();
  if (!save.s.seenCoach) { save.s.seenCoach = true; save.write(); }
};
// a scored Daily Storm left before the end (quit, or restarted) is spent: one scored attempt a day, and it does not extend the streak
function abandon() { const m = G.mission; if (m && m.daily === 'scored' && !m.result) { save.s.daily.result = { abandoned: true, won: false, time: m.time, storm: m.def.name }; save.write(); } }
// a restart of the scored Daily Storm is practice: the attempt has been used
G.restart = () => { if (!G.lastOpts) return; abandon(); const o = G.lastOpts.opts; G.startMission(G.lastOpts.def, o.daily === 'scored' ? { ...o, daily: 'practice' } : o); };
G.toHQ = () => { abandon(); if (G.mission) { G.mission.dispose(); G.mission = null; } G.sky.night = G.sky.nightTarget = 0; G.paused = false; spawnAttract(); G.ui.show('hq'); };
// the Daily Storm: today's storm in Denver, the same for everyone. 'scored' spends today's one scored attempt, 'practice' is free
G.startDaily = (mode, day = dayKey()) => {
  const D = dailyFor(day), d = save.s.daily; if (d.day !== day) { save.s.daily = { day, used: false, result: null }; }
  if (mode === 'scored') { if (save.s.daily.used) mode = 'practice'; else { save.s.daily.used = true; save.write(); } }
  G.tetherSeed = undefined; G.startMission(D.storm, { daily: mode, seed: D.seed, day });
};
G.setPaused = (on) => {
  if (G.state !== 'playing' && !G.paused) return; G.paused = on; input.setEnabled(!on); document.body.classList.toggle('playing', !on);
  if (on) { G.ui.syncPause(G.mission); G.ui.screens.pause.hidden = false; if (!input.usingTouch) $('p-resume').focus({ preventScroll: true }); } else { G.ui.screens.pause.hidden = true; input.clear(); document.activeElement && document.activeElement.blur && document.activeElement.blur(); }
  audio.suspend(on);
};
// the fight as the music hears it (score.js sectionOf, intensityOf): which part of the score, and how hard to push
function scoreState(m) {
  const last = (left, span) => THREE.MathUtils.clamp(1 - left / span, 0, 1); // 0 until the last `span` seconds of a window, 1 as it closes
  return { scene: G.resultShown ? 'results' : 'mission', run: G.runN, storm: m.def.id, phase: m.phase, view: m.view, inZone: m.inZone, cine: m.cine ? m.cine.kind : null, stage: m.stage, hull: m.rig.hull / m.rig.hullMax,
    threat: m.view === 'gun' && !!G.hud.hotOn, urgency: m.phase === 'hold' ? last(m.holdT, 6) : m.phase === 'kill' ? last(m.killT, 3) : m.phase === 'rip' ? last(m.hookT, 5) : 0, won: m.result ? m.result.won : null };
}
function spawnAttract() {
  if (G.attract) return; const t = TOWNS.pete; G.world.reset();
  G.attract = new Storm(scene, G.sky.uniforms, STORMS[0], G.world, { low: !!G.low }); G.attract.place(t.x + 420, t.z + 360);
  G.attract.rage = 0.5; // on the title it is already angry
}

// 2.42: on the title it plays to the camera: it watches you, sneers, laughs, beckons, and now and then roars
function attractActs(s, t) {
  const c = s.creature; if (!c) return; c.lookAt(camera.position.x, camera.position.z);
  const beat = Math.floor(t / 4.5); if (beat === G.attractBeat) return; G.attractBeat = beat;
  const k = beat % 4; c.mood = k === 1 ? 'amused' : 'arrogant'; if (k === 2) c.act('taunt'); else if (k === 3) c.act('roar', { on: { impact: () => G.fx.shake(2) } }); else if (k === 0 && c.action) c.release();
}
function bank(res) {
  const s = save.s, first = res.won && !s.kills[res.storm.id]; let unlock = null;
  // the grade, the best one per storm, and today's Daily Storm
  const g = grade(res); res.grade = g; res.bestBefore = s.grades[res.storm.id] || null; if (g.letter) s.grades[res.storm.id] = res.bestBefore ? better(g.letter, res.bestBefore) : g.letter;
  if (res.daily === 'scored') { s.daily.result = { won: res.won, letter: g.letter, time: res.time, storm: res.storm.name, rows: res.rows, saved: res.hunt ? +res.hunt.share.toFixed(3) : undefined }; s.streak = extendStreak(s.streak, s.daily.day); }
  s.data += res.data; s.bands += res.stats.snaps;
  if (res.won) {
    s.kills[res.storm.id] = (s.kills[res.storm.id] || 0) + 1; if (!s.best[res.storm.id] || res.time < s.best[res.storm.id]) s.best[res.storm.id] = Math.round(res.time);
    // a first win: what it opens. The blueprint is revealed on the results screen (2.25), and the next storm goes on the radar
    if (first) { const i = STORMS.indexOf(res.storm), next = STORMS[i + 1], bp = res.storm.unlocks; unlock = { rig: bp || null, next: next ? next.name : null }; if (next) { s.loadout.storm = next.id; s.loadout.rematch = false; } }
  }
  save.write(); return unlock;
}

// ---- camera: behind the rig, turned toward the storm so both stay in frame ----
// 2.50: in the duel (src/duel.js) it faces the storm, over the truck: both are in the picture whichever way you drive
const duel = { on: false, across: 0, away: 0, to: { x: 0, z: 1, heading: 0, speed: 0, sliding: false }, q: {}, out: {} };
// the way to the storm on the ground, from where the truck will be in a moment: what the camera faces, and what the stick is read by
function duelFrame(m) {
  const r = m.rig, s = m.storm, f = duel.to, k = Math.min(DUEL.aim, m.dist / 300), dx = s.ax - r.x - r.vx * k, dz = s.az - r.z - r.vz * k, d = Math.hypot(dx, dz) || 1;
  f.x = dx / d; f.z = dz / d; f.heading = r.heading; f.speed = Math.hypot(r.vx, r.vz); f.sliding = r.drifting; return f;
}
function duelCamera(dt, m) {
  const r = m.rig, s = m.storm, f = duelFrame(m), top = FEEL.rigTopSpeedField, first = !camState.init, k = (v) => (first ? 1 : Math.min(1, dt * v)), rx = -f.z, rz = f.x;
  const clamp = THREE.MathUtils.clamp; duel.across += (clamp((r.vx * rx + r.vz * rz) / top, -1, 1) - duel.across) * k(DUEL.ease); duel.away += (clamp(-(r.vx * f.x + r.vz * f.z) / top, 0, 1) - duel.away) * k(DUEL.ease);
  const q = duel.q, o = duel.out; q.dist = Math.max(20, m.dist); const c = s.creature, fv = c ? c.faceV + c.faceH * 0.45 : 0.45; q.face = s.height * fv; q.wide = s.radiusAt(c ? c.faceV : fv) * 1.1; q.across = duel.across; q.away = duel.away; q.fov = camera.fov; q.aspect = camera.aspect; frameDuel(q, o);
  _d.set(f.x, 0, f.z); if (first) camState.dir.copy(_d); camState.dir.lerp(_d, k(DUEL.swing)).normalize(); const dx = camState.dir.x, dz = camState.dir.z;
  camState.dist += (o.back - camState.dist) * k(2.5); camState.height += (o.up - camState.height) * k(2.5);
  _p.set(r.x - dx * camState.dist - dz * o.shift, r.y + camState.height, r.z - dz * camState.dist + dx * o.shift);
  const gy = G.world.heightAt(_p.x, _p.z) + 1.6; if (_p.y < gy) _p.y = gy;
  const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), lx = dx * cy - dz * sy, lz = dz * cy + dx * sy, ch = Math.cos(o.pitch) * 60; // (turned the way you are going)
  _l.set(_p.x + lx * ch, _p.y + Math.sin(o.pitch) * 60, _p.z + lz * ch);
  if (first) { camState.pos.copy(_p); camState.look.copy(_l); camState.init = true; }
  camState.pos.lerp(_p, k(11)); camState.look.lerp(_l, k(11)); camera.position.copy(camState.pos);
  const sh = G.fx.shakeAmt * 0.05; if (sh > 0) { camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh; camera.position.z += (Math.random() - 0.5) * sh; }
  camera.lookAt(camState.look); camera.updateMatrixWorld();
  G.fovKick = Math.max(0, G.fovKick - dt * 16); const fov = Math.min(100, (camera.aspect < 1 ? DUEL.fovPort : DUEL.fov) + G.fovKick * 0.5 + (r.boostT > 0 ? 4 : 0));
  if (Math.abs(fov - camera.fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
}
const camState = { init: false, dir: new THREE.Vector3(0, 0, 1), pos: new THREE.Vector3(), look: new THREE.Vector3(), dist: FEEL.camDistance, height: FEEL.camHeight, air: 0 };
const _d = new THREE.Vector3(), _p = new THREE.Vector3(), _l = new THREE.Vector3();
function missionCamera(dt, m) {
  const r = m.rig, s = m.storm, hx = Math.sin(r.heading), hz = Math.cos(r.heading), sp = r.speedFrac;
  // aimed at the storm's anchor: on the line the funnel lunges about it, and the camera you steer by must not lunge with it
  const ad = Math.hypot(s.ax - r.x, s.az - r.z) || 1, tx = (s.ax - r.x) / ad, tz = (s.az - r.z) / ad, port = camera.aspect < 1, won = m.phase === 'won';
  // look where you are going, leaning toward the storm so it stays in frame; lean hard when you are hooked to it
  const near = THREE.MathUtils.clamp((520 - m.dist) / 380, 0, 1), hooked = m.phase === 'rip' || m.phase === 'hold';
  // the grain elevator coming down: look down the road at it, not off at the storm
  const wS = !s.alive ? 0 : hooked ? 0.5 : m.sp && m.sp.busy ? 0.04 : 0.1 + 0.3 * near;
  _d.set(hx * (1 - wS) + tx * wS, 0, hz * (1 - wS) + tz * wS); if (_d.lengthSq() < 0.01) _d.set(hx, 0, hz); _d.normalize();
  if (won) { const a = m.phaseT * 0.25 + Math.atan2(camState.dir.x, camState.dir.z); _d.set(Math.sin(a), 0, Math.cos(a)); }
  if (!camState.init) camState.dir.copy(_d);
  camState.dir.lerp(_d, Math.min(1, dt * (won ? 0.6 : 4))).normalize();
  // speed pulls the camera in low and stretches the lens; boost stretches it further
  const boost = r.boostT > 0 ? 1 : 0;
  camState.air += ((r.jump && r.air > 0 ? 1 : 0) - camState.air) * Math.min(1, dt * (r.air > 0 ? 5 : 3)); // 2.29: off a ramp the camera lifts and the footage tilts
  const wantD = FEEL.camDistance - sp * 2.2 + (hooked ? 9 : 0) + (won ? 12 : 0) + (port ? 7 : 0), wantH = FEEL.camHeight - sp * 1.3 + (hooked ? 3 : 0) + (port ? 3 : 0) + camState.air * 3.5;
  camState.dist += (wantD - camState.dist) * Math.min(1, dt * 2.5); camState.height += (wantH - camState.height) * Math.min(1, dt * 2.5);
  _p.set(r.x - camState.dir.x * camState.dist, r.y + camState.height, r.z - camState.dir.z * camState.dist);
  const gy = G.world.heightAt(_p.x, _p.z) + 1.6; if (_p.y < gy) _p.y = gy;
  const ahead = 26 + sp * 16, lift = won ? 13 : 3 + near * 12 + (hooked ? 4 : 0); // (2.42: 7 until 2.41: tilted up as you close, to keep its face in the picture)
  _l.set(r.x + camState.dir.x * ahead, r.y + lift, r.z + camState.dir.z * ahead);
  if (!camState.init) { camState.pos.copy(_p); camState.look.copy(_l); camState.init = true; }
  camState.pos.lerp(_p, Math.min(1, dt * 11)); camState.look.lerp(_l, Math.min(1, dt * 7));
  camera.position.copy(camState.pos);
  // road rumble at speed plus whatever just exploded (off in calm mode)
  const sh = G.fx.shakeAmt * 0.035 + (G.fx.calm ? 0 : Math.max(0, sp - 0.7) * 0.05 + boost * 0.05); if (sh > 0) { camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh; camera.position.z += (Math.random() - 0.5) * sh; }
  camera.lookAt(camState.look); if (camState.air > 0.01 && !G.fx.calm) camera.rotateZ(camState.air * 0.09 * (r.lean < 0 ? -1 : 1)); camera.updateMatrixWorld();
  G.fovKick = Math.max(0, G.fovKick - dt * 16); const fov = Math.min(112, G.baseFov + G.fovKick + Math.min(1.1, sp) * FEEL.camFovSpeed + boost * 7);
  if (Math.abs(fov - camera.fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 7); camera.updateProjectionMatrix(); }
}
// on the gun: the camera is the gunner's eye (src/gunner.js places it). Driving to gun and back is one quick swing
// measured from the truck, so the world never stops moving and nothing jumps.
const view = { name: 'drive', t: 1, pos: new THREE.Vector3(), quat: new THREE.Quaternion() }, _q = new THREE.Quaternion();
function gunCamera(dt, m) {
  m.gn.camera(dt, camera, G.fx.calm);
  G.fovKick = Math.max(0, G.fovKick - dt * 16); const fov = G.baseFov - FEEL.gunFovTighten;
  if (Math.abs(fov - camera.fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 9); camera.updateProjectionMatrix(); }
  camState.pos.copy(camera.position);
}
function viewCamera(dt, m) {
  const death = m.phase === 'won' && m.phaseT < FEEL.deathShot && !!m.impact;
  const gun = m.view === 'gun' && !m.cine, now = m.cine ? 'cine' : death ? 'death' : gun ? 'gun:' + m.gn.seatId : 'drive:' + m.role, r = m.rig; // (2.49: each vehicle you drive is a view of its own, so jumping between them is a swing too)
  if (now !== view.name) { // cuts to and from the cinematics stay cuts; wheel to gun, and one crew vehicle to the next, is a swing
    const was = view.name; view.dur = now === 'gun:rig' || (now === 'drive:rig' && was === 'gun:rig') ? FEEL.gunBlend : FEEL.seatBlend;
    if (now !== 'cine' && was !== 'cine' && now !== 'death' && was !== 'death') { view.t = 0; view.pos.copy(camera.position).sub(_p.set(r.x, r.y, r.z)); view.quat.copy(camera.quaternion); } else view.t = 1;
    if (now.startsWith('drive') && was !== 'cine') camState.init = false; // (after the death shot too: a cut to the truck under the clearing sky)
    if (now === 'death') deathCam.init = false;
    view.name = now;
  }
  G.fx.fp = gun; if (!gun) m.gn.root.visible = false;
  if (now === 'cine') cineCamera(dt, m); else if (now === 'death') deathCamera(dt, m); else if (gun) gunCamera(dt, m); else if (duel.on) duelCamera(dt, m); else missionCamera(dt, m);
  if (view.t < 1) {
    view.t = Math.min(1, view.t + dt / (G.fx.calm ? 0.1 : view.dur || FEEL.gunBlend)); const k = view.t * view.t * (3 - 2 * view.t);
    _l.set(r.x, r.y, r.z).add(view.pos); camera.position.lerpVectors(_l, camera.position, k); _q.copy(camera.quaternion); camera.quaternion.slerpQuaternions(view.quat, _q, k); camera.updateMatrixWorld();
  }
}
// phase 4 and the kill shot: the camera leaves the truck and rides with the sensors, or the rocket
const _t = new THREE.Vector3(), deathCam = { init: false, pos: new THREE.Vector3(), at: new THREE.Vector3(), out: new THREE.Vector3() };
function cineCamera(dt, m) {
  const s = m.storm, p = m.cine.pos, rocket = m.cine.kind === 'rocket';
  if (rocket) { // 2.24: over the rocket's shoulder with the heart it is flying at in the frame; it stops short and watches it go in
    m.aimPoint(_t); _d.subVectors(_t, p); const d = _d.length() || 1; _d.multiplyScalar(1 / d); const hx = _d.x, hz = _d.z, hl = Math.hypot(hx, hz) || 1;
    _p.set(p.x - _d.x * 10 - hz / hl * 3.5, p.y - _d.y * 10 + 2.6, p.z - _d.z * 10 + hx / hl * 3.5);
    const far = _p.distanceTo(_t); if (far < FEEL.deathStandOff) _p.copy(camera.position); // close enough: hold, and watch it hit
    _l.lerpVectors(p, _t, 0.6);
  } else { // stand well outside the funnel, off the cable's line, and watch the sensors go round and up (2.24: 22 m to the side was on the cable)
    _d.set(s.x - p.x, 0, s.z - p.z);
    const r = m.rig, ox = r.x - s.x, oz = r.z - s.z, od = Math.hypot(ox, oz) || 1, out = s.radiusAt(0.2) * 1.4 + 58, side = out * 0.62;
    _p.set(s.x + ox / od * out - oz / od * side, s.groundY + 22 + (p.y - s.groundY) * 0.5, s.z + oz / od * out + ox / od * side);
  }
  const gy = G.world.heightAt(_p.x, _p.z) + 2; if (_p.y < gy) _p.y = gy;
  if (!rocket) _l.set(p.x * 0.75 + s.x * 0.25, p.y + 2, p.z * 0.75 + s.z * 0.25);
  if (!m.cine.cut) { m.cine.cut = true; camera.position.copy(_p); camState.look.copy(_l); } // a hard cut to the new subject, then follow it
  camera.position.lerp(_p, Math.min(1, dt * 7)); camState.look.lerp(_l, Math.min(1, dt * 9)); camera.lookAt(camState.look); camera.updateMatrixWorld();
  const fov = G.baseFov + (rocket ? 14 : -8); if (Math.abs(fov - camera.fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
  camState.pos.copy(camera.position);
}
// 2.24: the storm dies on screen. From where the rocket camera stood, the shot holds on the wound as the funnel tears through and
// fades, drifting back and up, then cuts to the truck under the clearing sky (missionCamera's won orbit)
function deathCamera(dt, m) {
  const s = m.storm, k = m.phaseT / FEEL.deathShot;
  if (!deathCam.init) {
    deathCam.init = true; deathCam.at.copy(m.impact); deathCam.pos.copy(camera.position);
    deathCam.out.subVectors(camera.position, m.impact); deathCam.out.y = 0; if (deathCam.out.lengthSq() < 1) deathCam.out.set(m.rig.x - s.x, 0, m.rig.z - s.z); deathCam.out.normalize();
    const d = deathCam.pos.distanceTo(deathCam.at); if (d < FEEL.deathStandOff || d > FEEL.deathStandOff * 2.5) deathCam.pos.copy(deathCam.at).addScaledVector(deathCam.out, FEEL.deathStandOff * 1.3).setY(Math.max(deathCam.at.y - 6, G.world.heightAt(deathCam.at.x, deathCam.at.z) + 8));
  }
  const e = 1 - (1 - k) * (1 - k); _p.copy(deathCam.pos).addScaledVector(deathCam.out, e * 26); _p.y += e * 9;
  const gy = G.world.heightAt(_p.x, _p.z) + 2; if (_p.y < gy) _p.y = gy;
  _l.set(deathCam.at.x * 0.7 + s.x * 0.3, deathCam.at.y * 0.8 + (s.groundY + s.height * 0.3) * 0.2, deathCam.at.z * 0.7 + s.z * 0.3);
  camera.position.copy(_p); const sh = G.fx.shakeAmt * 0.05; if (sh > 0) { camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh; }
  camera.lookAt(_l); camera.updateMatrixWorld();
  const fov = G.baseFov + 4; if (Math.abs(fov - camera.fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  camState.pos.copy(camera.position);
}
function attractCamera(dt, t) {
  const s = G.attract, a = t * 0.045 + 2.4, d = 330;
  camera.position.set(s.x + Math.cos(a) * d, s.groundY + 26, s.z + Math.sin(a) * d);
  const side = camera.aspect >= 1 ? -112 : 0; /* (2.47: the storm stands to the right of the title, not behind it) */ _l.set(s.x - Math.sin(a) * -side, s.groundY + 78, s.z + Math.cos(a) * -side); camera.lookAt(_l);
  if (Math.abs(camera.fov - G.baseFov) > 0.05) { camera.fov = G.baseFov; camera.updateProjectionMatrix(); }
}

// ---- frame ----
const clock = makeClock(performance.now()); let simT = 0; // (src/clock.js: the real clock in play, a fixed one under G.fast)
const QS = new URLSearchParams(location.search), PERF = QS.has('perf'), BENCH = QS.has('bench'); let perf = null; // 2.33: ?perf, a readout for measuring a real device (src/perf.js); 2.34: ?bench plays fixed scenes with it (src/bench.js). Without them neither module is loaded
function frame(now) {
  requestAnimationFrame(frame); if (perf) perf.begin();
  const m = G.mission, { raw, fixed, restart, inT } = tickClock(clock, now, G.fast, m); if (restart) simT = 0; if (!fixed) govern(raw); // (the governor holds under the fixed clock)
  const dtBase = Math.min(0.05, raw), fx = G.fx;
  input.tick(inT);
  if (input.take('pause', 0.3)) { if (G.state === 'playing') G.setPaused(!G.paused); else if (G.paused) G.setPaused(false); }
  let dt = dtBase;
  if (G.paused) dt = 0; else if (fx.stopT > 0) { fx.stopT -= raw; dt = 0; } else if (fx.slowT > 0) { fx.slowT -= raw; dt *= 0.3; }
  if (G.fast && m && dt > 0) dt = 1 / 60; // (tests only) every clock takes the same fixed step: until 2.11 the effects ran on the real frame time, so thrown wreckage outran the truck and landed ahead of it
  simT += dt; G.time = simT;
  let storm = null, stormLevel = 1, prox = 0;
  if (m) {
    // G.fast (tests only) runs extra fixed steps a frame so whole encounters can be simulated quickly
    const steps = dt > 0 ? (G.fast || 1) : 0, sdt = dt;
    for (let i = 0; i < steps; i++) { if (i) { simT += sdt; fx.update(sdt, simT); if (fx.stopT > 0) fx.stopT = 0; } duel.on = duelling(m); input.frame = duel.on ? duelFrame(m) : null; m.update(sdt, simT, input.axes(), input); }
    storm = m.storm; prox = THREE.MathUtils.clamp(1 - (m.dist - 40) / 500, 0, 1); stormLevel = m.phase === 'won' && m.phaseT > FEEL.deathShot * 0.6 ? 0 : 1; // 2.24: it dies under its own weather, then the sky breaks
    if (m.phase === 'won' && !stormLevel && !m.skyBroke) { m.skyBroke = true; audio.skyBreak(); } // and it is heard to (2.25)
    if (perf) perf.mark('sim'); viewCamera(dtBase, m);
    if (!G.paused) G.hud.update(dtBase, m, camera, input.usingTouch, fx.calm);
    audio.beds({ prox: prox * (storm.alive ? 1 : storm.fade * storm.fade), /* (2.25: the roar dies with the funnel, not the moment it is hit) */ storm: G.sky.storm, speed: Math.min(1.4, m.rig.speedFrac), throttle: Math.abs(m.rig.throttle), tension: m.line ? 0.6 : null, playing: !G.paused && !m.result, drift: m.rig.drifting ? 1 : Math.min(1, Math.abs(m.rig.slip || 0) / 14), boost: m.rig.boostT > 0, hail: G.weather.hail, hull: m.rig.hull / m.rig.hullMax });
    audio.score(scoreState(m));
    if (m.result && !G.banked) { G.banked = true; G.unlockText = bank(m.result); input.setEnabled(false); document.body.classList.remove('playing'); }
    if (m.result && !G.resultShown && m.phaseT > (m.result.won ? 4.8 : 1.8)) { G.resultShown = true; G.hud.show(false); G.ui.results(m.result, G.unlockText); }
    const g = window.__game; g.state = m.result ? 'over' : 'playing'; g.score = Math.round(m.data); g.data = g.score; g.time = +m.time.toFixed(2); g.phase = m.phase; g.hull = Math.round(m.rig.hull); g.stability = +m.stability.toFixed(3); g.stage = m.stage; g.bands = storm.bandsLeft; g.dist = Math.round(m.dist); g.speed = +Math.hypot(m.rig.vx, m.rig.vz).toFixed(1); g.mph = m.rig.mph; g.stormMph = m.stormMph; g.inZone = !!m.inZone; g.cine = !!m.cine; g.boost = +m.rig.boostCharge.toFixed(2); g.shot = m.stats.shot; g.close = m.stats.close; g.view = m.view; g.seat = m.gn.seatId; g.weapon = m.gn.weapon; g.rockets = m.gn.rockets; g.crits = m.stats.crits; g.locked = m.gn.locked; g.aim = m.gn.aim.kind; g.hail = +G.weather.hail.toFixed(2); g.x = Math.round(m.rig.x); g.z = Math.round(m.rig.z);
    G.rigVel = m.rig;
  } else if (G.attract) {
    const s = G.attract, t = TOWNS.pete, a = simT * 0.05; s.moveX = Math.cos(a); s.moveZ = Math.sin(a); s.moveSpeed = 9; if (dt > 0) { s.setHeart(camera.position.x, camera.position.z, s.bands[0].v, 0.85, 14); s.wound = 0.35 + 0.25 * Math.sin(simT * 0.4); attractActs(s, simT); s.update(dt, simT); G.world.update(dt, s); G.world.events.length = 0; }
    if (Math.hypot(s.x - t.x, s.z - t.z) > 700) s.place(t.x + 420, t.z + 360);
    storm = s; prox = 0.35; attractCamera(dtBase, simT); if (G.camHook) G.camHook(camera, s); /* (tests: a close look) */ audio.beds({ prox: 0.12, storm: 1 }); audio.score({ scene: 'title', run: 0 });
    const g = window.__game; g.state = G.state === 'over' ? 'over' : 'title'; g.phase = G.state;
  }
  if (dt > 0) fx.update(dt, simT);
  G.weather.update(dt, simT, m, storm, camera);
  G.world.seeThrough(camera, m && duel.on ? m.rig : null, dtBase); G.world.cull(camera, quality.detail); G.crops && G.crops.update(camera, m && !m.result ? m.rig : null, storm, G.fx.tele); if (m) { const r = m.rig, hx = Math.sin(r.heading), hz = Math.cos(r.heading); G.sky.uniforms.uHead.value.set(r.x + hx * 1.5, r.z + hz * 1.5, hx, hz); G.sky.uniforms.uHeadK.value = G.sky.uniforms.uNight.value * (r.dead ? 0.2 : 1); } else G.sky.uniforms.uHeadK.value = 0; // the headlights at night (2.26)
  if (perf) perf.mark('world'); // (2.38: the game's work in parts, for ?bench's account of its slow frames)
  G.sky.update(dtBase, simT, stormLevel, storm, prox, m && !m.result ? m.rig : null); if (perf) perf.mark('sky'); G.sky.capture(renderer, dtBase); if (perf) perf.mark('capture');
  G.sky.drawShadows(renderer, quality.detail); if (!G.low) G.world.shadowsNear(G.sky.sun.target.position.x, G.sky.sun.target.position.z, SHADOW_REACH * 2.2);
  if (G.film) { G.film.calm = fx.calm; G.film.render(scene, camera, simT); } else renderer.render(scene, camera); // 2.29: through the film grade (src/film.js)
  if (perf) perf.end(now);
}

async function boot() {
  save.load(); resize();
  // the identity's palette is the source of the interface colours
  fetch('assets/brand/palette.json').then((r) => r.json()).then((p) => { const st = document.documentElement.style; for (const [k, v] of Object.entries({ bg: p.background, surface: p.surface, primary: p.primary, accent: p.accent, text: p.text, signal: p.signal, wheat: p.wheat })) if (v) st.setProperty('--' + k, v); }).catch(() => {});
  const fill = $('load-fill'), prog = (v) => { fill.style.transform = `scaleX(${v})`; };
  G.sky = new Sky(scene, camera, !!G.low); G.sky.low = !!G.low; G.world = new World(scene, G.sky); G.fx = new Fx(scene, camera, G.world, G.sky.uniforms, !!G.low);
  await Promise.all([G.sky.load(), loadModels()]); prog(0.2); // (2.30 to 2.32: the modelled vehicles, their turret and the convoy, src/rig.js)
  await G.world.load((v) => prog(0.2 + v * 0.6));
  await G.fx.load(); prog(0.95);
  G.crops = G.low ? null : new Crops(scene, G.world, G.sky.uniforms, false); // the near field stands up (src/crops.js); not on the low tier, which keeps its frame rate
  G.weather = new Weather(G);
  G.film = new Film(renderer, !!G.low, G.sky.uniforms.uNight);
  G.hud = new Hud(); G.fx.flashCb = (s, c) => G.hud.flash(s, c); G.fx.calm = save.s.settings.calm || window.matchMedia('(prefers-reduced-motion: reduce)').matches; document.body.classList.toggle('calm', G.fx.calm);
  G.hud.onReady = () => audio.ready_();
  input.init({ view: canvas, zone: $('stick-zone'), aim: $('aim-zone'), base: $('stick-base'), nub: $('stick-nub'), action: $('btn-action'), boost: $('btn-boost'), fire: $('btn-fire'), swap: $('btn-swap'), drive: $('btn-drive'), od: $('btn-od'), turret: $('btn-turret'), crew: Object.fromEntries(ROLES.map((r) => [r, $('crew-' + r)])) });
  audio.setMuted(save.s.settings.mute); audio.setMusic(save.s.settings.music);
  G.ui = new UI(G); spawnAttract(); G.ui.show('title');
  window.addEventListener('pointerdown', () => audio.unlock(), { once: false, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'playing' && !G.paused && !G.mission.result) G.setPaused(true); else if (!G.paused) audio.suspend(document.hidden); }); // nothing plays to a hidden tab: a fight pauses, a menu goes quiet
  try { await document.fonts.ready; } catch { /* fonts are a nicety */ }
  if (PERF || BENCH) perf = G.perf = await import('./perf.js').then((P) => P.perfOverlay(renderer, quality, G)).catch((e) => { console.warn('perf overlay', e); return null; });
  prog(1); $('loading').hidden = true;
  clock.last = performance.now(); requestAnimationFrame(frame);
  setTimeout(() => G.world.finishGround(), 250); // 2.35: the ground's close detail, made while the title is up (src/world.js)
  if (BENCH && perf) import('./bench.js').then((B) => B.runBench(G, quality)).catch((e) => console.warn('bench', e)); // 2.34: ?bench, the fixed scenes for measuring a device
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot().catch((e) => { console.error(e); const p = $('loading').querySelector('p'); if (p) p.textContent = 'Could not load the storm. Reload to try again.'; });
G.quality = quality; G.playtest = QS.has('playtest'); /* 2.46: ?playtest, the fight record on the results screen (src/playtest.js) */ G.debug = debugApi(G); window.__G = G;
