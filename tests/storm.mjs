// Phase 5, step 0 (2.38): what the storm costs today, part by part, and how well what must stay readable reads.
//   node tests/storm.mjs            (Playwright + Chromium; serves the repo itself; about five minutes)   OUT=file.json keeps the numbers
// The baseline each step of Phase 5 is measured against before the next is begun. It fails if a measurement on the gun was not
// taken from the turret (2.45), or if a readability measure's mean is under its step 0 floor (2.45: FLOORS below); the rest is numbers.
// READ=1 measures readability alone (about fifteen minutes here). Readability is repeatable (2.45): each scene a fresh fight on the
// fixed clock (src/clock.js) with Math.random seeded, the heart over half a second of one named state, the ring over a whole pulse.
// On the full tier (the GPU's name masked, as tests/perf.mjs does), at the iPhone's own picture: 402x666 CSS px at a render scale
// of 2, as the governor held it on the phone (804x1332 pixels), and once in landscape (844x390).
//   1. Translucent layers (src/overdraw.js) over the screen, the storm's base and the whole storm, all parts and each part, for
//      every storm at the bench's storm-edge placement and on the gun; and across the five ?bench scenes as they play.
//   2. Each part's own cost in this machine's software renderer: the part drawn alone over the opaque world's depth, a few times,
//      less an empty pass; against the whole frame (through the film grade). Software rasterises on the CPU, so a part's share of the frame is roughly its share of the pixel work; the
//      milliseconds themselves mean nothing for a phone. Its draw calls and triangles too.
//   3. Readability: the heart against the funnel round it, on the gun, in every storm (Old Midnight is the night); a telegraph
//      against the ground round it from the chase camera, by day and at night. Measured in the finished picture (after the film grade).
//   4. Frame pacing in the storm scene here, with ?bench's account of the slow frames (here the CPU is the GPU, so only what the
//      game's own work does to pacing is meaningful).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
// The readability floors from step 0 (2.38, docs/GAME_DESIGN.md), unchanged: each measured mean must be at least its floor (2.45:
// until then nothing checked them). A mean, because each floor is one frame of 2.38 taken at a moment nobody chose, and what that
// frame could show is spread over the ring's pulse and the heart's half second; the mean is what one such frame shows on average
// The two ring floors re-baselined in 2.45 (approved 2026-12-10): 2.38 measured by this same method (its fixed clock backported,
// the truck stopped, the storm held 440 m ahead, the whole pulse), the same in every run. 1.26 and 4.07 until then: one frame of
// a ring under the truck's wheels, through its dust, at a point on the pulse nobody chose. The hearts and discs are as step 0 set them
const FLOORS = { pete: 1.98, agnes: 2.86, sisters: 2.88, midnight: 3.56, 'telegraph, day': { ring: 1.03, disc: 1.16 }, 'telegraph, night': { ring: 3.77, disc: 1.9 } }, UNDER = [];
const RESULT = {}, GUNFAIL = [], READ = !!process.env.READ; // READ=1: the readability measurement (3) alone

async function open(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  page.on('console', (m) => { if (m.type() === 'error') console.log('page:', m.text().slice(0, 300)); });
  await page.addInitScript(() => { for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const g = C.prototype.getParameter; C.prototype.getParameter = function (p) { const v = g.call(this, p); return typeof v === 'string' && /swiftshader|llvmpipe|software/i.test(v) ? 'x' : v; }; } });
  await page.goto(URL + '?perf'); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden && window.__G.perf, null, { timeout: 120000 });
  await page.evaluate(async () => {
    const G = window.__G, frame = () => new Promise((r) => requestAnimationFrame(r)), t0 = performance.now();
    while (G.world.detail.image.width < 512 && performance.now() - t0 < 20000) await frame();
    Object.assign(G.quality, { scale: 2, min: 2, max: 2, detail: 1, hold: true }); G.renderer.setPixelRatio(2); G.renderer.setSize(innerWidth, innerHeight, false);
    // the helpers every step below uses, on the page
    const OD = await import('/src/overdraw.js'), B = await import('/src/bench.js'), P = await import('/src/perf.js'), THREE = await import('/vendor/three.module.min.js');
    const gl = G.renderer.getContext(), px = new Uint8Array(4);
    const H = window.__H = { OD, B, P, THREE, frame,
      // (2.49) game time gone by with nothing measured: stepped as ever, not drawn (0.6 s a frame here). The last tenth of a second is drawn
      async pass(until) { const m = G.mission, draw = G.film.render; try { while (m.time < until) { G.film.render = m.time < until - 0.1 ? (sc, cam) => { sc.updateMatrixWorld(); cam.updateMatrixWorld(); } : draw; await frame(); } } finally { G.film.render = draw; } },
      async scene(id, storm, gun, parked) { const sc = { ...B.SCENES.find((s) => s.id === id) }; if (storm) sc.storm = storm; if (gun !== undefined) sc.gun = gun; G.paused = false; await B.setScene(G, sc); const m = G.mission; if (parked) G.input.axes = () => ({ steer: 0, throttle: 0 }); /* 2.48: the bench's truck drives now (its throttle had been behind a comment); the telegraphs' floors were set where it stood */ await H.pass(3); return m; },
      freeze() { G.paused = true; },
      // (2.45) on the gun, really: src/bench.js gunView (the camera at the gunner's eye, down the gun's line, the weapon drawn), and
      // the weapon's own pixels in the finished picture, the frame drawn with it and without it. Until 2.45 the gun scene had been
      // measured from the wheel since 2.42 (the turret waits for the run-down), and nothing said so
      onGun() { const v = H.B.gunView(G), root = G.mission.gn.root, was = root.visible, W = gl.drawingBufferWidth, Hh = gl.drawingBufferHeight, a = new Uint8Array(W * Hh * 4), b = new Uint8Array(W * Hh * 4);
        H.draw(); gl.readPixels(0, 0, W, Hh, gl.RGBA, gl.UNSIGNED_BYTE, a); root.visible = false; H.draw(); gl.readPixels(0, 0, W, Hh, gl.RGBA, gl.UNSIGNED_BYTE, b); root.visible = was;
        let n = 0, low = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) { n++; if ((i >> 2) < W * Hh / 2) low++; }
        v.weaponPx = +(n / (W * Hh)).toFixed(4); v.weaponLow = n ? +(low / n).toFixed(2) : 0; v.ok = v.ok && v.weaponPx > 0.01 && v.weaponLow > 0.6; return v; },
      // the parts, as objects to hide: the storm's own, the sky's and the effects'
      parts() { const m = G.mission, s = m.storm, o = { funnel: [s.funnel], skirt: s.skirt ? [s.skirt] : [], debris: [s.debris], 'flying cows': s.cows ? [s.cows] : [], 'wall cloud': [G.sky.wall], rain: [G.sky.rain], dust: [G.fx.dustBatch.mesh] };
        if (m.sats && m.sats.length) o.satellites = m.sats.flatMap((q) => [q.storm.group, q.mark]); return o; },
      tally(list) { let calls = 0, tris = 0; for (const root of list) root.traverseVisible((q) => { if (!(q.isMesh || q.isPoints || q.isLine)) return; const g = q.geometry, n = g.index ? g.index.count : g.attributes.position.count; calls++; tris += q.isMesh ? n / 3 * (q.isInstancedMesh ? q.count : g.isInstancedBufferGeometry ? g.instanceCount : 1) : 0; }); return { calls, tris: Math.round(tris) }; },
      // the frame drawn as the game draws it (through the film grade), waited for: what it took
      draw() { const t = performance.now(); G.film.render(G.scene, G.camera, G.time); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; },
      // a part drawn alone, over the opaque world's depth, in its own materials, a few times over: what its pixels cost. Timing the
      // frame with and without it is lost in the noise of a 400 ms software frame; this is not
      alone(list, reps = 7) { const R = G.renderer, rt = new THREE.WebGLRenderTarget(gl.drawingBufferWidth, gl.drawingBufferHeight, { depthBuffer: true }), cam = G.camera, mask = cam.layers.mask, saved = [];
        list.forEach((o) => o.traverse((q) => saved.push([q, q.layers.mask])));
        const prevT = R.getRenderTarget(), prevA = R.autoClear, t = [];
        try { R.setRenderTarget(rt); R.autoClear = false; R.clear(); for (const [q] of saved) q.layers.set(31); R.render(G.scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          cam.layers.set(31); for (const [q] of saved) q.layers.set(31); R.clear(true, false, false); R.render(G.scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          for (let i = 0; i < reps; i++) { const t0 = performance.now(); R.clear(true, false, false); R.render(G.scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - t0); }
          // and the same with nothing drawn: the fixed cost of a pass, taken off
          const empty = []; for (const [q] of saved) q.layers.set(30); for (let i = 0; i < reps; i++) { const t0 = performance.now(); R.clear(true, false, false); R.render(G.scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); empty.push(performance.now() - t0); }
          const med = (v) => v.sort((a, b) => a - b)[v.length >> 1]; return Math.max(0, med(t) - med(empty));
        } finally { for (const [q, m] of saved) q.layers.mask = m; cam.layers.mask = mask; R.setRenderTarget(prevT); R.autoClear = prevA; rt.dispose(); } },
      cost(list, n = 5) { const vis = list.map((o) => o.visible), a = [], b = []; H.draw(); H.draw();
        for (let i = 0; i < n; i++) { list.forEach((o) => { o.visible = false; }); a.push(H.draw()); list.forEach((o, k) => { o.visible = vis[k]; }); b.push(H.draw()); }
        const med = (v) => v.sort((x, y) => x - y)[v.length >> 1]; return { without: med(a), with: med(b) }; },
      // the finished picture's pixels at world points (after the film grade): drawn, then read straight back from the canvas
      sample(points) { H.draw(); const W = gl.drawingBufferWidth, Hh = gl.drawingBufferHeight, v = new THREE.Vector3(), out = [];
        for (const p of points) { v.copy(p).project(G.camera); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue; gl.readPixels(Math.round((v.x * 0.5 + 0.5) * (W - 1)), Math.round((v.y * 0.5 + 0.5) * (Hh - 1)), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out.push([px[0], px[1], px[2]]); }
        return out; },
      // two sets of pixels compared: luminance (relative, from sRGB), the contrast ratio as WCAG counts it, and how far apart in colour
      compare(a, b) { const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }, L = (p) => 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]);
        const mean = (s) => [0, 1, 2].map((k) => s.reduce((t, p) => t + p[k], 0) / Math.max(1, s.length)), A = mean(a), Bm = mean(b), la = L(A), lb = L(Bm);
        return { n: [a.length, b.length], lum: [+la.toFixed(4), +lb.toFixed(4)], ratio: +((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(2), rgb: [A.map(Math.round), Bm.map(Math.round)], dist: Math.round(Math.hypot(A[0] - Bm[0], A[1] - Bm[1], A[2] - Bm[2])) }; },
    };
  });
  return page;
}

const fmt = (s) => s ? `${s.shaded.toFixed(2)} shaded, ${s.seen.toFixed(2)} seen, ${Math.round(s.covered * 100)}% covered, p95 ${s.p95}, max ${s.max}` : 'off screen';
try {
  await new Promise((r) => setTimeout(r, 600));
  const browser = await chromium.launch();
  for (const [label, w, h] of READ ? [['portrait', 402, 666]] : [['portrait', 402, 666], ['landscape', 844, 390]]) {
    const page = await open(browser, w, h); RESULT[label] = {};
    console.log(`\n=== ${label}, ${w}x${h} at x2 ===`);
    // 1 and 2: every storm at the bench's storm-edge placement, frozen; Agnes on the gun as well
    for (const [storm, gun] of [['agnes', false], ['pete', false], ['sisters', false], ['midnight', false], ['agnes', true]]) {
      if (label === 'landscape' && storm !== 'agnes') continue; // one orientation is enough for the rest
      if (READ) continue;
      const R = await page.evaluate(async ([storm, gun]) => {
        const G = window.__G, H = window.__H; await H.scene('storm', storm, gun); for (let i = 0; i < 10; i++) await H.frame(); H.freeze(); for (let i = 0; i < 4; i++) await H.frame();
        const m = G.mission, reg = H.OD.stormRegions(G.renderer, G.camera, m.storm), od = H.OD.measure(G.renderer, G.scene, G.camera, G, reg);
        const parts = H.parts(), cost = {}, all = Object.values(parts).flat();
        const frame = H.cost([]); cost.frame = { ms: +frame.with.toFixed(1) };
        const vis = all.filter((o) => o.visible); cost['whole storm'] = { ms: +H.alone(vis).toFixed(1), ...H.tally(vis) };
        for (const [k, list] of Object.entries(parts)) { const v = list.filter((o) => o.visible); if (!v.length) continue; cost[k] = { ms: +H.alone(v).toFixed(1), ...H.tally(v) }; }
        return { regions: reg, od, cost, frameMs: frame.with, view: gun ? H.onGun() : null };
      }, [storm, gun]);
      const key = gun ? `${storm} on the gun` : storm; RESULT[label][key] = R;
      console.log(`\n${key}: frame ${R.frameMs.toFixed(0)} ms in software`);
      if (R.view) { console.log(`  view: ${JSON.stringify(R.view)}`); if (!R.view.ok) GUNFAIL.push(`${label} ${key}`); }
      for (const r of ['screen', 'base', 'storm']) console.log(`  layers, all, ${r.padEnd(6)} ${fmt(R.od.all[r])}`);
      for (const [k, v] of Object.entries(R.od.byPart)) console.log(`  layers, ${k.padEnd(11)} screen ${v.screen.shaded.toFixed(2)}, base ${v.base ? v.base.shaded.toFixed(2) : '-'}, storm ${v.storm ? v.storm.shaded.toFixed(2) : '-'} (max ${Math.max(v.screen.max)})`);
      for (const [k, v] of Object.entries(R.cost)) if (k !== 'frame') console.log(`  cost, ${k.padEnd(12)} ${String(v.ms).padStart(6)} ms (${Math.round(v.ms / R.frameMs * 100)}% of the frame) · ${v.calls} calls, ${v.tris} tris`);
    }
    if (label === 'landscape') { await page.close(); continue; }
    // 3. readability. The heart, on the gun, against the funnel round it; a telegraph, from the chase, against the ground round it
    const read = await page.evaluate(async () => {
      const G = window.__G, H = window.__H, THREE = H.THREE, out = {}, R0 = Math.random;
      // (2.45) repeatable: each scene from a fresh fight on the fixed clock (src/clock.js, G.fast), with Math.random seeded the same
      // way every run. Until 2.45 these were single frames of a live scene on the real clock, unseeded, and no two runs agreed
      const seed = (k) => { let x = k >>> 0; Math.random = () => { x = (x + 0x6d2b79f5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
      G.fast = 1;
      try {
      for (const storm of ['pete', 'agnes', 'sisters', 'midnight']) {
        seed(7); const m = await H.scene('gun', storm); await H.pass(m.time + 2.5);
        // (2.45) one state, named: on the gun, inside its zone, its guard up (not open), the glow settled. The heart's glow is the game
        // telling you where you are (dimmer out of range since 2.11, brighter when it opens since 2.42), so a frame in another state
        // measures another picture: until 2.45 whichever state the moment caught was measured, and nothing said which
        // ... and turned to you: it sweeps 45 degrees and more to each side as it goes (src/gunner.js placeSeam), and at the end of a sweep it is on the funnel's edge (2.49)
        const off = () => { const s = m.storm, u = m.seatAt, d = Math.atan2(s.heart.z - s.z, s.heart.x - s.x) - Math.atan2(u.z - s.z, u.x - s.x); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 180 / Math.PI; };
        const settled = () => off() < 15 && m.inZone && m.zoneT >= 1 && !(m.openT > 0) && Math.abs(m.storm.mat.uniforms.uHeartK.value - m.storm.heartK) < 0.02;
        const t1 = m.time; while (!settled() && m.time - t1 < 30) await H.frame();
        // ... and measured over half a second of it (30 frames of the fixed clock), not one: the gun is firing, and a hit flashes the
        // veins and throws sparks over the heart for a frame or two. Each frame's heart against the funnel round it in that frame
        const cyc = [], state = { inZone: m.inZone, open: m.openT > 0, glow: +m.storm.mat.uniforms.uHeartK.value.toFixed(2), off: Math.round(off()), at: +m.time.toFixed(2), settled: settled() };
        for (let i = 0; i < 30; i++) {
          await H.frame(); const s = m.storm, c = G.camera.position, hp = s.heart.clone(), toCam = c.clone().sub(hp).normalize(), side = new THREE.Vector3().crossVectors(toCam, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, toCam).normalize();
          const ring = (r, n = 32) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return hp.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).addScaledVector(toCam, 1); });
          const R = s.heartR; cyc.push(H.compare(H.sample([hp, ...ring(R * 0.25, 8), ...ring(R * 0.45, 12)]), H.sample(ring(R * 2.2, 32))));
        }
        H.freeze(); for (let i = 0; i < 2; i++) await H.frame();
        const v = cyc.map((c) => c.ratio), d = cyc.map((c) => c.dist), mid = cyc.slice().sort((a, b) => a.ratio - b.ratio)[cyc.length >> 1], s = m.storm;
        out[storm] = { view: H.onGun(), heartR: +s.heartR.toFixed(1), heartK: +s.heartK.toFixed(2), state, night: +G.sky.uniforms.uNight.value.toFixed(2), ...mid,
          min: Math.min(...v), mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2), max: Math.max(...v), distMean: Math.round(d.reduce((a, b) => a + b, 0) / d.length) };
      }
      // telegraphs: one 26 m ahead of the truck, half closed, by day (Agnes) and at night (Old Midnight)
      for (const storm of ['agnes', 'midnight']) {
        seed(11); const m = await H.scene('open', storm, false, true); const r = m.rig; const hx = Math.sin(r.heading), hz = Math.cos(r.heading), x = r.x + hx * 26, z = r.z + hz * 26, rad = 7;
        // (2.45) the truck stopped first, so the telegraph is still 26 m ahead when it is measured. Until 2.45 the scene's truck drove
        // on at about 12 m/s and was 2 m short of it by then: the ring and disc were measured under its front wheels, through its
        // wheel dust (drawn where Math.random put each puff), and the dust, not the telegraph, was most of what moved run to run
        const axes0 = G.input.axes; r.vx = r.vz = r.speed = 0; G.input.axes = () => ({ steer: 0, throttle: 0 });
        // ... and the storm held 440 m dead ahead, so the scene is the same whatever the storm's mind does with its first seconds (it
        // darkens the ground round it: 2.40's living tornado stood 465 m off here where 2.38's stood 418, and the ground at night
        // read a shade lighter for it). Put back before every frame; a frame's own step moves it a fraction of a metre
        const sx = r.x + hx * 440, sz = r.z + hz * 440, pin = () => { m.storm.x = sx; m.storm.z = sz; };
        G.fx.clearTelegraphs(); const t = G.fx.telegraph(x, z, rad, 4, null); const t0 = m.time; while (m.time - t0 < 1.8) { pin(); await H.frame(); }
        // (2.45) the ring pulses (src/fx.js: its opacity 0.4 to 1, 3.5 times a second, until it locks and stays at 1), so one frame is
        // one point on that pulse: until 2.45 a different one each run. Measured on every frame of one whole pulse (17 frames of the
        // fixed clock), each frame's ring and disc against the ground round it in that same frame
        const y = G.fx.ground(t.x, t.z) + 0.5, at = (k, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return new THREE.Vector3(t.x + Math.cos(a) * rad * k, y, t.z + Math.sin(a) * rad * k); });
        const cyc = [];
        for (let i = 0; i < 17; i++) { pin(); await H.frame(); const ground = H.sample(at(1.35, 48)).concat(H.sample(at(1.6, 48))); cyc.push({ op: +t.ring.material.opacity.toFixed(3), ring: H.compare(H.sample(at(0.95, 48)), ground), disc: H.compare(H.sample(at(0.4, 24)), ground) }); }
        H.freeze();
        const st = (k) => { const v = cyc.map((c) => c[k].ratio); return { min: Math.min(...v), mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2), max: Math.max(...v) }; };
        const full = cyc.reduce((a, c) => (c.op > a.op ? c : a));
        out[`telegraph, ${storm === 'midnight' ? 'night' : 'day'}`] = { ring: { ...full.ring, ...st('ring'), op: full.op }, disc: { ...full.disc, ...st('disc') }, opacity: [Math.min(...cyc.map((c) => c.op)), Math.max(...cyc.map((c) => c.op))] };
        G.fx.clearTelegraphs(); G.input.axes = axes0; out[`telegraph, ${storm === 'midnight' ? 'night' : 'day'}`].ahead = +Math.hypot(t.x - r.x, t.z - r.z).toFixed(1); out[`telegraph, ${storm === 'midnight' ? 'night' : 'day'}`].storm = +Math.hypot(m.storm.x - r.x, m.storm.z - r.z).toFixed(1);
      }
      } finally { G.fast = 0; Math.random = R0; }
      return out;
    });
    RESULT.readability = read; console.log('\nreadability (finished picture)');
    for (const [k, f] of Object.entries(FLOORS)) { const v = read[k]; if (typeof f === 'number') { if (!(v.mean >= f)) UNDER.push(`heart, ${k}: ${v.mean} under ${f}`); } else for (const p of ['ring', 'disc']) if (!(v[p].mean >= f[p])) UNDER.push(`${k} ${p}: ${v[p].mean} under ${f[p]}`); }
    for (const [k, v] of Object.entries(read)) if (v.ring) { console.log(`  ${k} (${v.ahead} m ahead of the truck, the storm ${v.storm} m): ring over its pulse (opacity ${v.opacity[0]} to ${v.opacity[1]}) ${v.ring.min} to ${v.ring.max}:1, mean ${v.ring.mean}; at full strength ${v.ring.ratio}:1, colour distance ${v.ring.dist} (${v.ring.rgb[0]} on ${v.ring.rgb[1]}); disc ${v.disc.min} to ${v.disc.max}:1, mean ${v.disc.mean}, colour distance ${v.disc.dist}`); }
      else { console.log(`  heart, ${k}${v.night ? ' (night)' : ''}: over half a second ${v.min} to ${v.max}:1, mean ${v.mean}, against the funnel round it; colour distance mean ${v.distMean} (the median frame ${v.rgb[0]} on ${v.rgb[1]}), heart radius ${v.heartR} m, ${JSON.stringify(v.state)}`); console.log(`    view: ${JSON.stringify(v.view)}`); if (!v.view.ok) GUNFAIL.push(`heart, ${k}`); }
    if (READ) { await page.close(); continue; }
    // 1, as played: the translucent layers in the five ?bench scenes, a frame a second for six seconds of each
    const live = await page.evaluate(async () => {
      const G = window.__G, H = window.__H, out = {};
      for (const sc of H.B.SCENES) { G.paused = false; await H.B.setScene(G, sc); const m = G.mission; await H.pass(2.5); const v = [];
        for (let i = 0; i < 6; i++) { await H.pass(m.time + 1); const reg = H.OD.stormRegions(G.renderer, G.camera, m.storm), r = H.OD.measure(G.renderer, G.scene, G.camera, G, { base: reg.base }, { parts: false }); v.push({ screen: r.all.screen.shaded, base: r.all.base ? r.all.base.shaded : null, max: r.all.screen.max, ...(sc.gun ? { view: H.B.gunView(G) } : {}) }); }
        out[sc.id] = v; }
      return out;
    });
    RESULT.live = live; console.log('\ntranslucent layers as the bench scenes play (a frame a second, six seconds)');
    for (const [k, v] of Object.entries(live)) { const g = v.filter((q) => q.view); if (!g.length) continue; const bad = g.filter((q) => !q.view.ok); console.log(`  ${k} scene, as played: on the turret at ${g.length - bad.length} of ${g.length} samples${bad.length ? ': ' + JSON.stringify(bad[0].view) : ''}`); if (bad.length) GUNFAIL.push(`${k} scene, as played`); }
    for (const [k, v] of Object.entries(live)) { const s = v.map((q) => q.screen), b = v.map((q) => q.base).filter((q) => q !== null); console.log(`  ${k.padEnd(6)} screen ${Math.min(...s).toFixed(2)} to ${Math.max(...s).toFixed(2)}${b.length ? `, storm's base ${Math.min(...b).toFixed(2)} to ${Math.max(...b).toFixed(2)} (${b.length} of 6 in view)` : ''}, deepest ${Math.max(...v.map((q) => q.max))}`); }
    // 4. pacing in the storm scene and, for comparison, open country: ?bench's own measurement and account
    const pace = await page.evaluate(async () => {
      const G = window.__G, H = window.__H, out = {}; G.quality.scale = G.quality.min = G.quality.max = 1; G.renderer.setPixelRatio(1); G.renderer.setSize(innerWidth, innerHeight, false);
      for (const id of ['open', 'storm']) { const frames = []; let last = null;
        const watch = () => { const n = { cap: G.sky.captures || 0, ring: G.world.nearAt, fly: G.world.flying.length, prog: G.renderer.info.programs.length }, p = last || n; last = n; return { capture: n.cap - p.cap, ring: n.ring !== p.ring ? 1 : 0, thrown: Math.max(0, n.fly - p.fly), 'in the air': n.fly ? 1 : 0, shader: Math.max(0, n.prog - p.prog) }; };
        G.paused = false; await H.B.setScene(G, H.B.SCENES.find((s) => s.id === id)); const m = G.mission; await H.pass(2.5);
        const laps = {}; G.perf.onFrame = (dt, c, t, cpu, L) => { frames.push({ ms: dt * 1000, cpu, ev: watch() }); for (const k in L) laps[k] = (laps[k] || 0) + L[k]; };
        const t0 = performance.now(); while (performance.now() - t0 < 10000) await H.frame(); G.perf.onFrame = null;
        for (const k in laps) laps[k] = +(laps[k] / frames.length).toFixed(2);
        out[id] = { even: H.P.frameStats(frames.map((f) => f.ms)), why: H.P.attribute(frames), line: H.P.attributionLine(H.P.attribute(frames)), laps }; }
      G.toHQ(); return out;
    });
    RESULT.pacing = pace; console.log('\npacing here (software: CPU and GPU are the same processor), at x1');
    for (const [k, v] of Object.entries(pace)) console.log(`  ${k.padEnd(6)} p50 ${v.even.p50.toFixed(1)} ms, p95 ${v.even.p95.toFixed(1)}, p99 ${v.even.p99.toFixed(1)}, sd ${v.even.sd.toFixed(1)} · cpu by part ${JSON.stringify(v.laps)} · ${v.line}`);
    await page.close();
  }
  await browser.close();
  if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(RESULT, null, 1));
  console.log(GUNFAIL.length ? `\nFAIL: not measured from the turret: ${GUNFAIL.join(', ')}` : '\nevery measurement on the gun was taken from the turret (src/bench.js gunView, and the weapon in the picture)');
  if (RESULT.readability) console.log(UNDER.length ? `FAIL: under the step 0 readability floors: ${UNDER.join('; ')}` : 'every readability measure is at or above its step 0 floor');
  if (GUNFAIL.length || UNDER.length) process.exitCode = 1;
} finally { server.kill(); }
