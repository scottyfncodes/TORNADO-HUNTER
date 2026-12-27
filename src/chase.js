// 2.29: the chase pays for driving.
//   The forecast: the storm decides each turn FEEL.forecastLead s before it makes it, and the turn is painted on the ground
//   from the funnel to where it will be, an arrow at the end. Read it and cut across: crossing into the danger zone across its
//   path (FEEL.interceptAngle or more between your heading and the storm's) is an INTERCEPT: boost, a rocket, and the guns
//   hit harder for the first seconds (the ambush). Following it in is not.
//   Ramps: embankments placed on your line ahead of you while you have the wheel. Hit one fast and the truck leaves the
//   ground: AIRTIME pays boost while you are up, a clean landing (the nose where you are going) pays more, a crooked one
//   costs speed. The autodrive never goes looking for them; it does not dodge them either.
import * as THREE from '../vendor/three.module.min.js';
import { FEEL, PALETTE, INSTINCT } from './config.js';
import { box, merge } from './geo.js';
import { KIT, ovalAt } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const DASHES = 16;
// a ramp is laid 9 m clear of any building, and World.near() hands back the buildings by the 96 m cell their middle is in: so it
// looks as far as any building reaches, the grain elevator's oval to the end of its annex (18.6 m from its middle), and 9 m more
const RAMP_LOOK = Math.max(...Object.values(KIT).map((k) => (k.oval ? k.oval[0] + k.oval[1] : k.r || 3))) + 9;

// an earth ramp: a wedge of packed dirt with plank runners up it and a hazard post either side of the lip
function rampGeo() {
  const L = FEEL.rampLen, W = FEEL.rampWid, H = FEEL.rampHigh, g = new THREE.BufferGeometry(), dirt = new THREE.Color('#8a6e45'), side = new THREE.Color('#6b5434');
  // wedge along +z: the low edge at z = -L/2, the lip (H high) at z = +L/2
  const p = [[-W / 2, 0, -L / 2], [W / 2, 0, -L / 2], [W / 2, H, L / 2], [-W / 2, H, L / 2], [-W / 2, 0, L / 2], [W / 2, 0, L / 2]];
  const tri = [[0, 2, 1], [0, 3, 2], [0, 4, 3], [1, 2, 5], [3, 4, 5], [3, 5, 2]], pos = [], col = [];
  tri.forEach((t, i) => { const c = i < 2 ? dirt : side; for (const k of t) { pos.push(...p[k]); col.push(c.r, c.g, c.b); } });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const slope = Math.atan2(H, L), len = Math.hypot(H, L), parts = [g];
  for (const x of [-1.6, 1.6]) parts.push(box(1.1, 0.12, len, '#b69462', x, H / 2 + 0.07, 0, 0, -slope)); // plank runners, laid up the slope
  for (const x of [-W / 2 - 0.4, W / 2 + 0.4]) { parts.push(box(0.22, 2.4, 0.22, '#1b2224', x, 1.2, L / 2), box(0.26, 0.5, 0.26, '#f2c230', x, 2.1, L / 2), box(0.26, 0.5, 0.26, '#1b2224', x, 1.6, L / 2)); }
  return merge(parts);
}

// 2.39: the forecast's two materials (the dashes and arrow, and the beam) are made once and kept for the session. Made and freed
// with each fight, their shader programs were released at its end and built again when the next fight's forecast first showed
// (tests/playtest/lifecycle.mjs). Only one chase exists at a time. What a chase changes on them (their opacity, as the forecast
// fades) is put back, with everything else they were made with, when the next one takes them
const FORECAST = { dash: { color: PALETTE.accent, transparent: true, opacity: 0.8, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending },
  beam: { color: PALETTE.accent, transparent: true, opacity: 0.5, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending } };
const forecastMats = {};
function forecastMaterial(kind) { const m = forecastMats[kind] || (forecastMats[kind] = new THREE.MeshBasicMaterial()); m.setValues(FORECAST[kind]); return m; }

export class Chase {
  constructor(m) {
    this.m = m; const G = m.G; this.G = G;
    this.ramps = []; this.rampT = 1.2; this.firstRamp = false; this.onRamp = null; this.airMax = 0; this.burstAir = false;
    this.intercepts = 0; this.airtime = 0; this.cleans = 0; this.band = -1; this.wasIn = false;
    this.geo = rampGeo(); this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    // the forecast: a run of dashes on the ground and an arrowhead, in the storm's magenta
    // each dash is a flat stripe and a fin standing on it: from the wheel the storm is hundreds of metres off and a flat stripe
    // alone goes edge-on and vanishes; the fins read as a dashed fence along the horizon
    const flat = new THREE.PlaneGeometry(6, 14); flat.rotateX(-Math.PI / 2);
    const fin = new THREE.PlaneGeometry(14, 4.5); fin.rotateY(Math.PI / 2); fin.translate(0, 2.25, 0);
    const dash = new THREE.BufferGeometry(), pa = flat.attributes.position.array, pb = fin.attributes.position.array, ia = flat.index.array, ib = fin.index.array;
    dash.setAttribute('position', new THREE.Float32BufferAttribute([...pa, ...pb], 3)); dash.setIndex([...ia, ...Array.from(ib, (i) => i + pa.length / 3)]); flat.dispose(); fin.dispose();
    this.fmat = forecastMaterial('dash');
    this.dashes = new THREE.InstancedMesh(dash, this.fmat, DASHES); this.dashes.frustumCulled = false; this.dashes.renderOrder = 3; G.scene.add(this.dashes);
    const head = new THREE.BufferGeometry(); head.setAttribute('position', new THREE.Float32BufferAttribute([-14, 0, 0, 14, 0, 0, 0, 0, 24, -14, 0, 0, 0, 12, 0, 0, 0, 24, 14, 0, 0, 0, 12, 0, 0, 0, 24], 3)); // a flat head and a standing one
    this.arrow = new THREE.Mesh(head, this.fmat); this.arrow.renderOrder = 3; G.scene.add(this.arrow);
    // and where to meet it: a column of light where it will be a few seconds after the turn. Seen from the wheel the line runs
    // away from you and packs into a sliver at the horizon; a beam reads at any range
    const beam = new THREE.CylinderGeometry(8, 14, 160, 16, 1, true); beam.translate(0, 80, 0);
    this.bmat = forecastMaterial('beam');
    this.beam = new THREE.Mesh(beam, this.bmat); this.beam.renderOrder = 3; this.beam.frustumCulled = false; G.scene.add(this.beam);
    this.forecast = { on: false, t: 0, pts: [], ang: 0 }; this.hideForecast();
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._y = new THREE.Vector3(0, 1, 0);
  }
  dispose() {
    for (const r of this.ramps) this.G.scene.remove(r.mesh);
    this.G.scene.remove(this.dashes, this.arrow, this.beam); this.beam.geometry.dispose(); this.geo.dispose(); this.mat.dispose(); this.dashes.geometry.dispose(); /* (2.39: not the forecast's materials: kept, see forecastMaterial) */ this.arrow.geometry.dispose();
  }

  // ---- the forecast: called by Mission.drive when the storm decides a turn ----
  decided(ang, lead) {
    const m = this.m, s = m.storm; if (m.dist > FEEL.forecastRange || m.phase !== 'chase') return;
    const sp = Math.max(18, Math.hypot(s.vx, s.vz)), cur = m.ai.h;
    // it runs on as it is, then swings round at its own rate (2.40: the arc it will really make, src/instinct.js Mind.path)
    const pts = m.ai.path(s.x, s.z, ang, lead, lead + 3.2, sp, 20);
    this.forecast = { on: true, t: lead + 0.6, pts, ang, side: Math.sign(wrap(ang - cur)) || 1 };
    const r = m.rig, toR = Math.atan2(r.z - s.z, r.x - s.x), across = Math.abs(wrap(ang - toR)) < 1.3; // turning toward the side you are on: cut it off
    if (m.view === 'drive') m.call(across ? `IT TURNS ${this.turnWord()}: CUT ACROSS` : `IT TURNS ${this.turnWord()}`, 'warn', 1.3, 1);
    this.G.audio.whistle && this.G.audio.whistle(0.8);
  }
  // left or right as you see it from the wheel
  turnWord() { const r = this.m.rig, f = this.forecast, a = f.pts[f.pts.length - 1], b = f.pts[10], hx = Math.sin(r.heading), hz = Math.cos(r.heading), cx = a[0] - b[0], cz = a[1] - b[1]; return hx * cz - hz * cx > 0 ? 'LEFT' : 'RIGHT'; }
  hideForecast() { this.forecast.on = false; this.dashes.visible = false; this.arrow.visible = false; if (this.beam) this.beam.visible = false; }
  drawForecast(dt, t) {
    const f = this.forecast, m = this.m, w = this.G.world; if (!f.on) return;
    f.t -= dt; if (f.t <= 0 || m.phase !== 'chase' || m.view !== 'drive') { this.hideForecast(); return; }
    const P = f.pts, n = P.length - 1, alpha = Math.min(1, f.t / 0.5) * (0.55 + 0.3 * Math.sin(t * 9));
    this.dashes.visible = true; this.arrow.visible = true;
    // 2.48: it never fills the glass. Added light, and big: driving in to cut it off, the arrow and the beam lay over half the screen and
    // the storm behind them. Each piece lies down and thins out as the camera nears it; the flat stripe on the ground stays
    const cp = this.G.camera.position, clear = (x, z, lo, hi) => { const k = clamp((Math.hypot(x - cp.x, z - cp.z) - lo) / (hi - lo), 0, 1); return k * k * (3 - 2 * k); };
    this.fmat.opacity = alpha;
    const q = P[15]; const bk = clear(q[0], q[1], 50, 190); this.beam.visible = bk > 0.02; this.bmat.opacity = alpha * 0.55 * bk; this.beam.position.set(q[0], w.heightAt(q[0], q[1]), q[1]); this.beam.rotation.y = t * 1.5;
    for (let i = 0; i < DASHES; i++) {
      const u = (i + 0.5) / DASHES * n, k = Math.floor(u), a = P[k], b = P[Math.min(n, k + 1)], e = u - k, x = a[0] + (b[0] - a[0]) * e, z = a[1] + (b[1] - a[1]) * e;
      this._q.setFromAxisAngle(this._y, Math.atan2(b[0] - a[0], b[1] - a[1])); this._v.set(x, w.heightAt(x, z) + 0.4, z); const near = clear(x, z, 25, 150); this._s.set(0.35 + 0.65 * near, Math.max(0.02, near), 1); this._m.compose(this._v, this._q, this._s); this.dashes.setMatrixAt(i, this._m);
    }
    this.dashes.instanceMatrix.needsUpdate = true;
    const a = P[n - 1], b = P[n]; this.arrow.position.set(b[0], w.heightAt(b[0], b[1]) + 0.8, b[1]); this.arrow.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0); const ak = clear(b[0], b[1], 35, 160); this.arrow.scale.set(0.3 + 0.7 * ak, Math.max(0.02, ak), 0.3 + 0.7 * ak);
  }

  // ---- crossing into the zone: an intercept or not ----
  zoneEntry() {
    const m = this.m, G = this.G, r = m.rig, s = m.storm; if (m.phase !== 'chase' || m.view !== 'drive' || this.band === m.stage || m.result) return;
    const ss = Math.hypot(s.vx, s.vz), rs = Math.hypot(r.vx, r.vz); if (ss < FEEL.interceptMinStorm || rs < 10) return;
    const cos = (r.vx * s.vx + r.vz * s.vz) / (ss * rs), deg = Math.acos(clamp(cos, -1, 1)) * 180 / Math.PI;
    this.lastAngle = deg; if (deg < FEEL.interceptAngle) return;
    this.band = m.stage; this.intercepts++; m.stats.intercepts = this.intercepts; m.ambushT = FEEL.ambushSeconds;
    r.boostCharge = Math.min(1, r.boostCharge + FEEL.interceptBoost); const gn = m.gn; gn.rockets = Math.min(gn.rocketMax, gn.rockets + FEEL.interceptRockets); m.earn(FEEL.interceptData);
    G.hud.burst('intercept', 'INTERCEPT!', `+BOOST  +1 ROCKET  AMBUSH ${FEEL.ambushSeconds}s`); G.audio.ping && G.audio.ping(); G.fx.shake(5); G.kickFov();
    if (m.pursuit) { m.ai.blow(INSTINCT.interceptWind); m.call('CUT OFF: IT IS BLOWN', 'good', 1.2, 2); } // 2.41: cutting it off knocks the wind out of it
    else m.call('INTERCEPT: AMBUSH', 'good', 1.2, 2);
  }

  // ---- ramps ----
  place(x, z, heading) {
    const G = this.G, w = G.world, m = this.m;
    if (Math.hypot(x - m.storm.x, z - m.storm.z) < 90 || Math.abs(x) > 1400 || Math.abs(z) > 1400) return false;
    // (2.44: the grain elevator's collider is an oval reaching 18.6 m from its middle along its annex (World.collideRig): the clearance
    // is to the circle of it nearest the ramp, as the truck meets it, not to its old 8 m circle, which let a ramp sit inside the annex)
    let blocked = false; w.near(x, z, RAMP_LOOK, (p) => { if (p.state !== 0 || p.kit.soft) return; const q = p.kit.oval ? ovalAt(p, x, z) : p; if (Math.hypot(q.x - x, q.z - z) < (q.r || 3) + 9) blocked = true; }); if (blocked) return false; // (near() hands back whole cells: measure)
    for (const q of this.ramps) if (Math.hypot(q.x - x, q.z - z) < 60) return false;
    const mesh = new THREE.Mesh(this.geo, this.mat); mesh.position.set(x, w.heightAt(x, z), z); mesh.rotation.y = heading; G.scene.add(mesh);
    this.ramps.push({ x, z, dx: Math.sin(heading), dz: Math.cos(heading), mesh, used: false });
    if (this.ramps.length > 6) { const old = this.ramps.shift(); G.scene.remove(old.mesh); }
    return true;
  }
  spawn(dt) {
    const m = this.m, r = m.rig; if (m.view !== 'drive' || m.home || (m.phase !== 'chase' && m.phase !== 'surge') || m.cine) return;
    const sp = Math.hypot(r.vx, r.vz); if (sp < 20) return;
    this.rampT -= dt; if (this.rampT > 0) return;
    const u = sp > 4 ? Math.atan2(r.vx, r.vz) : r.heading, d = FEEL.rampAhead[0] + Math.random() * (FEEL.rampAhead[1] - FEEL.rampAhead[0]);
    const ok = this.place(r.x + Math.sin(u) * d, r.z + Math.cos(u) * d, u);
    this.rampT = ok ? FEEL.rampEvery[0] + Math.random() * (FEEL.rampEvery[1] - FEEL.rampEvery[0]) : 0.6;
  }
  // where the truck is on a ramp: along (-L/2 at the foot, +L/2 at the lip) and across
  on(q, r) { const ox = r.x - q.x, oz = r.z - q.z; return { a: ox * q.dx + oz * q.dz, l: ox * q.dz - oz * q.dx }; }
  ramp(dt) {
    const m = this.m, G = this.G, r = m.rig, w = G.world, L = FEEL.rampLen, H = FEEL.rampHigh;
    if (r.air > 0) {
      this.airMax = Math.max(this.airMax, r.air);
      if (m.view === 'drive' && !m.home) { r.addBoost(FEEL.airBoost * dt); this.airtime += dt; m.stats.airtime = +this.airtime.toFixed(1); }
      if (!this.burstAir && r.air > FEEL.airBurst && m.view === 'drive') { this.burstAir = true; G.hud.burst('airtime', 'AIRTIME!', '+BOOST'); G.audio.whoosh ? G.audio.whoosh() : G.audio.gust(); }
      if (r.jump) r.pitchX = Math.min(0.22, (r.pitchX || 0) + dt * 0.36); // off a ramp the nose drops as it flies
      return;
    }
    if (this.airMax > 0) { // it has just landed
      const sp = Math.hypot(r.vx, r.vz), slip = sp > 4 ? Math.abs(wrap(Math.atan2(r.vx, r.vz) - r.heading)) * 180 / Math.PI : 0, big = this.airMax > FEEL.airBurst;
      if (big && slip <= FEEL.cleanLanding) { this.cleans++; r.addBoost(FEEL.cleanBoost); m.earn(4); G.hud.burst('landing', 'CLEAN!', '+BOOST  +4 DATA'); G.fx.ringAt(r.x, r.y + 0.4, r.z, 16, '#cdb27a', 0.5); }
      else if (big) { r.vx *= FEEL.rough; r.vz *= FEEL.rough; r.speed *= FEEL.rough; r.stun = Math.max(r.stun, 0.25); m.call('ROUGH LANDING', 'warn', 0.8, 1); G.fx.ringAt(r.x, r.y + 0.4, r.z, 10, '#cdb27a', 0.35); }
      if (big) { G.fx.shake(7); G.fx.puff(r.x, r.y + 0.5, r.z, 18, '#cdb27a', 1.0, 2); }
      this.airMax = 0; this.burstAir = false; r.jump = false;
    }
    r.pitchX = (r.pitchX || 0) * Math.exp(-dt * 10);
    // over the lip: on the slope last step and past its top now, however far past (at 60 m/s a step is a metre at 60 fps and
    // three at 20; a window just beyond the lip let a fast truck step over it and never leave the ground)
    const prev = this.onRamp;
    if (prev) {
      const p = this.on(prev, r), along = r.vx * prev.dx + r.vz * prev.dz;
      if (p.a >= L / 2 && Math.abs(p.l) < FEEL.rampWid / 2 + 1) {
        this.onRamp = null; prev.used = true;
        if (along >= FEEL.rampMinSpeed) { r.y = w.heightAt(r.x, r.z) + H; r.vy = along * FEEL.rampVy; r.air = 0.01; r.jump = true; G.fx.puff(r.x, r.y, r.z, 8, '#cdb27a', 0.6, 2); G.kickFov(); if (m.stats) m.stats.jumps = (m.stats.jumps || 0) + 1; }
        return;
      }
    }
    let q = null, o = null;
    for (const c of this.ramps) { const p = this.on(c, r); if (Math.abs(p.l) < FEEL.rampWid / 2 + 0.4 && p.a > -L / 2 - 0.5 && p.a < L / 2) { q = c; o = p; break; } }
    if (!q) { this.onRamp = null; return; }
    const along = r.vx * q.dx + r.vz * q.dz;
    if (along <= 0) { this.onRamp = null; return; } // driving down the back of one: it is just earth
    // up the slope: ride its surface, nose up
    const k = clamp((o.a + L / 2) / L, 0, 1); r.y = w.heightAt(r.x, r.z) + H * k; r.pitchX = -Math.atan2(H, L); r.sync(w, 0); this.onRamp = q;
  }

  update(dt, t) {
    const m = this.m;
    // the first ramp of the fight sits on the road ahead: the first thing a new player meets after the boost
    if (!this.firstRamp && m.time > 0.4) { const r = m.rig, u = Math.atan2(r.vx, r.vz) || r.heading; this.firstRamp = this.place(r.x + Math.sin(u) * 210, r.z + Math.cos(u) * 210, u) || m.time > 3; }
    this.spawn(dt); this.drawForecast(dt, t); // (ramp() runs straight after the truck moves: Mission.update)
    if (m.inZone && !this.wasIn) this.zoneEntry(); this.wasIn = m.inZone;
    if (m.ambushT > 0) m.ambushT -= dt;
  }
}
