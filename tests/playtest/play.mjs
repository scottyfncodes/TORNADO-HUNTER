// The automated playtest (developer tool, not in CI): whole fights at real speed by the scripted player of tests/fullfight.mjs,
// every frame logged with its timing and what the game was doing, for tests/playtest/analyse.mjs.
//   node tests/playtest/play.mjs   [ONLY=pete,agnes,sisters,midnight] [RUNS=2] [SP=force,lines|none] [THROTTLE=4] [SCALE=0.5] [OUT=file.json]
// Each frame: the interval, the game's own work by part (?perf's marks: sim, world, sky, capture, render), and within 'world'
// the effects, HUD, culling, crops, weather and audio; synchronous layout reads; draw calls and triangles; and what happened:
// reflection captures, shaders linked (and what uses them), meshes and textures created, KB sent to the GPU, the near trees
// rebuilt, props thrown and in the air, lightning, the heap falling (a GC), the phase, seat, cinematic, hail and set piece.
// Mobile emulation: 402x666 CSS px, touch, isMobile, an iPhone user agent; Chromium with a software GPU, on the full tier at full
// detail (GPU name masked, as tests/perf.mjs). What carries to a phone: what happens on which frame, the game's own work relative
// to itself, memory. What does not: frame intervals (the software GPU sets them), GPU cost, JavaScriptCore's GC, Safari's compiles.
// THROTTLE slows this machine's CPU (Chrome's CPU throttling) for a pessimistic stand-in for a slower phone.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/?perf`;
const ONLY = (process.env.ONLY || 'pete,agnes,sisters,midnight').split(','), RUNS = +(process.env.RUNS || 2), THROTTLE = +(process.env.THROTTLE || 1), SCALE = +(process.env.SCALE || 0.5);
const SP = (process.env.SP || 'force,lines').split(',').filter((v) => v && v !== 'none');
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
const OUT = [];
try {
  await new Promise((r) => setTimeout(r, 700));
  const browser = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const ctx = await browser.newContext({ viewport: { width: 402, height: 666 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => { errors.push(String(e)); if (errors.length === 1) console.log('page error:', String(e).slice(0, 300)); });
  if (THROTTLE > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); }
  await page.addInitScript(() => { for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const g = C.prototype.getParameter; C.prototype.getParameter = function (p) { const v = g.call(this, p); return typeof v === 'string' && /swiftshader|llvmpipe|software/i.test(v) ? 'x' : v; }; } });
  await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden && window.__G.perf, null, { timeout: 120000 });
  const env = await page.evaluate(async (SCALE) => {
    const G = window.__G, frame = () => new Promise((r) => requestAnimationFrame(r)), t0 = performance.now();
    while (G.world.detail.image.width < 512 && performance.now() - t0 < 20000) await frame();
    Object.assign(G.quality, { scale: SCALE, min: SCALE, max: SCALE, detail: 1, hold: true }); G.renderer.setPixelRatio(SCALE); G.renderer.setSize(innerWidth, innerHeight, false);
    // bytes to the GPU: every buffer and texture upload, counted
    const gl = G.renderer.getContext(); window.__up = 0;
    const size = (a) => (a && a.byteLength) || 0;
    for (const f of ['bufferData', 'bufferSubData']) { const o = gl[f]; gl[f] = function (...a) { window.__up += size(a[1]) || size(a[2]); return o.apply(this, a); }; }
    for (const f of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D']) { const o = gl[f]; gl[f] = function (...a) { const d = a.find((x) => x && x.byteLength); window.__up += d ? d.byteLength : (a.find((x) => x && x.width) ? a.find((x) => x.width).width * a.find((x) => x.width).height * 4 : 0); return o.apply(this, a); }; }
    // synchronous layout reads, timed (getBoundingClientRect, offsetWidth), and the callers inside the frame's 'world' part
    window.__lay = 0; const gb = Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect = function () { const t = performance.now(), r = gb.call(this); window.__lay += performance.now() - t; return r; };
    const ow = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'); Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { get() { const t = performance.now(), r = ow.get.call(this); window.__lay += performance.now() - t; return r; } });
    window.__pt = {}; const wrap = (obj, k, name) => { if (!obj || !obj[k]) return; const f = obj[k].bind(obj); obj[k] = (...a) => { const t = performance.now(), r = f(...a); window.__pt[name] = (window.__pt[name] || 0) + performance.now() - t; return r; }; };
    wrap(G.crops, 'update', 'crops'); wrap(G.world, 'cull', 'cull'); wrap(G.hud, 'update', 'hud'); wrap(G.fx, 'update', 'fx'); wrap(G.weather, 'update', 'weather'); wrap(G.audio, 'beds', 'audio');
    return { px: [G.renderer.domElement.width, G.renderer.domElement.height], dpr: devicePixelRatio, low: !!G.low };
  }, SCALE);
  console.log(`env: ${JSON.stringify(env)} throttle x${THROTTLE}`);

  const plan = [];
  for (let seed = 1; seed <= RUNS; seed++) for (const id of ONLY) plan.push({ id, seed, sp: undefined });
  for (const sp of SP) plan.push({ id: 'agnes', seed: 9, sp });
  for (const p of plan) {
    const t0 = Date.now();
    const F = await page.evaluate(async ({ id, seed, sp }) => {
      const { STORMS, SETPIECE } = await import('/src/config.js'); const G = window.__G, frame = () => new Promise((r) => requestAnimationFrame(() => r()));
      let x = seed >>> 0; const R = Math.random; Math.random = () => { x = (x + 0x6d2b79f5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      G.bot = true; G.botLag = 0; G.botAim = { deg: 3.5, delay: 0.4, rest: -0.7 }; G.botGunOnly = false; G.setpiece = sp; // a thumb's aim (tests/fullfight.mjs)
      G.startMission(STORMS.find((s) => s.id === id)); const m = G.mission, s = m.storm;
      if (sp) m.time = SETPIECE.after + 0.5; // a set piece forced: as tests/perf.mjs, brought on straight away
      const axes0 = G.input.axes, steer = (r, tx, tz) => { const dx = tx - r.x, dz = tz - r.z, l = Math.hypot(dx, dz) || 1, hx = Math.sin(r.heading), hz = Math.cos(r.heading); return Math.max(-1, Math.min(1, (hx * dz / l - hz * dx / l) * 3)); };
      G.input.axes = () => { const r = m.rig; if (m.view !== 'drive') return { steer: 0, throttle: 0 };
        if (m.phase === 'rip' && m.home) { const d = m.ringDist - m.dropR; return { steer: steer(r, s.ax, s.az), throttle: d > 30 ? 1 : 0.55 }; }
        if (m.surge) return { steer: steer(r, r.x + (r.x - m.surge.x), r.z + (r.z - m.surge.z)), throttle: 1 };
        if (m.sp && m.sp.O && (m.sp.state === 'armed' || m.sp.state === 'creak' || m.sp.state === 'fall')) { const sp = m.sp, P = sp.frame(r), want = (sp.tip + sp.half) / 2; return { steer: steer(r, r.x + sp.F.x * 40 + sp.N.x * (want - P.u), r.z + sp.F.z * 40 + sp.N.z * (want - P.u)), throttle: 1 }; }
        return { steer: steer(r, s.x + s.vx * 1.2, s.z + s.vz * 1.2), throttle: 1 }; };
      const info = G.renderer.info, w = G.world, rows = [], progs = [];
      let last = null; const snap = () => ({ cap: G.sky.captures || 0, prog: info.programs.length, geo: info.memory.geometries, tex: info.memory.textures, up: window.__up, ring: w.nearAt, fly: w.flying.length, bolt: G.weather.bolts, heap: performance.memory ? performance.memory.usedJSHeapSize : 0 });
      const phaseCode = {}; let pc = 0; const code = (v) => (v in phaseCode ? phaseCode[v] : (phaseCode[v] = pc++));
      G.perf.onFrame = (dt, calls, tris, cpu, L) => {
        const n = snap(), p = last || n; last = n;
        if (n.prog > p.prog) { // which materials the new programs belong to: whatever in the scene now uses them
          const fresh = new Set(info.programs.slice(p.prog)), who = [];
          G.scene.traverse((o) => { const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const mt of mats) { const pr = G.renderer.properties.get(mt); if (pr && fresh.has(pr.currentProgram)) who.push(`${o.isSprite ? 'Sprite' : o.isInstancedMesh ? 'Instanced' : o.isPoints ? 'Points' : o.isLine ? 'Line' : 'Mesh'}:${mt.type}${mt.map ? '+map' : ''}${mt.blending === 2 ? '+add' : ''}${o.name ? ' ' + o.name : ''}${mt.vertexShader ? ' [' + mt.vertexShader.replace(/\s+/g, ' ').slice(0, 70) + ']' : ''}`); } });
          progs.push({ t: +m.time.toFixed(2), n: n.prog - p.prog, who: [...new Set(who)].slice(0, 4), phase: m.phase, view: m.view, cpu: +cpu.toFixed(1) }); }
        rows.push([+(dt * 1000).toFixed(2), +cpu.toFixed(2), +(L.sim || 0).toFixed(2), +(L.world || 0).toFixed(2), +(L.sky || 0).toFixed(2), +(L.capture || 0).toFixed(2), +(L.render || 0).toFixed(2), calls, Math.round(tris / 1000),
          n.cap - p.cap, n.prog - p.prog, Math.max(0, n.geo - p.geo) + Math.max(0, n.tex - p.tex), Math.round((n.up - p.up) / 1024), n.ring !== p.ring ? 1 : 0, Math.max(0, n.fly - p.fly), n.bolt - p.bolt,
          p.heap - n.heap > 1e6 ? Math.round((p.heap - n.heap) / 1e6) : 0, Math.round(n.heap / 1e6), +m.time.toFixed(2), code(m.phase), code('v:' + m.view), m.cine ? 1 : 0, G.weather.hail > 0.05 ? 1 : 0, m.sp ? code('sp:' + m.sp.state) : -1, n.fly, +window.__lay.toFixed(2), Object.fromEntries(Object.entries(window.__pt).map(([k, v]) => [k, +v.toFixed(2)]))]); window.__lay = 0; window.__pt = {};
      };
      const before = { geo: info.memory.geometries, tex: info.memory.textures, progs: info.programs.length, heap: performance.memory.usedJSHeapSize };
      try {
        while (!m.result && m.time < 300) {
          if (m.view === 'drive' && /BOOST/.test(m.coachLine()) && m.rig.boostCharge >= 1 && m.rig.boost()) G.audio.boost();
          if (m.phase === 'rip' && m.dropped && m.deploySweet()) m.act();
          await frame();
        }
        const tEnd = m.time; while (m.time - tEnd < 6) await frame(); // the death and the results coming up
      } finally { G.perf.onFrame = null; G.input.axes = axes0; G.bot = false; G.botAim = null; G.setpiece = undefined; Math.random = R; }
      const res = m.result; G.toHQ(); for (let i = 0; i < 30; i++) await frame();
      const after = { geo: info.memory.geometries, tex: info.memory.textures, progs: info.programs.length, heap: performance.memory.usedJSHeapSize };
      return { id, seed, sp: sp || null, won: res ? res.won : null, time: res ? +res.time.toFixed(1) : m.time, rows, progs, codes: Object.fromEntries(Object.entries(phaseCode).map(([k, v]) => [v, k])), before, after };
    }, p);
    F.wall = Math.round((Date.now() - t0) / 1000); OUT.push(F);
    console.log(`${F.id}${F.sp ? ' +' + F.sp : ''} seed ${F.seed}: ${F.won === null ? 'no result' : F.won ? 'won' : 'lost'} in ${F.time} s game time, ${F.wall} s wall, ${F.rows.length} frames, ${F.progs.length} shaders compiled in play; after: geo ${F.after.geo - F.before.geo >= 0 ? '+' : ''}${F.after.geo - F.before.geo}, tex ${F.after.tex - F.before.tex}, heap ${Math.round((F.after.heap - F.before.heap) / 1e6)} MB`);
  }
  console.log('errors:', errors.length ? errors.join(' | ') : 'none');
  let commit = 'unknown'; try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim() + (execSync('git status --porcelain src', { cwd: ROOT }).toString().trim() ? '+changes' : ''); } catch { /* not a checkout */ }
  OUT.push({ env, throttle: THROTTLE, scale: SCALE, errors, commit, date: new Date().toISOString() });
  await browser.close();
} finally { server.kill(); if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(OUT)); }
