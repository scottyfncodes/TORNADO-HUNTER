// What a fight leaves behind, fight after fight: the regression test for resource lifecycles (developer tool, not in CI).
//   node tests/playtest/lifecycle.mjs            plays N fights (default: Skinny Pete x4, then Big Agnes, the Sisters, Old Midnight)
//   FIGHTS=pete,pete,agnes  FAST=6  OUT=file.json  BASELINE=tests/playtest/baseline-2.38.json (compare, and fail on a regression)
// Fights are fast-forwarded (G.fast) by the scripted player of tests/fullfight.mjs: lifecycles do not depend on frame timing.
// After each fight: headquarters, a forced garbage collection, then
//   meshes and textures the renderer still holds, shader programs alive, JS heap, objects in the scene;
//   every geometry that was drawn in the fight, is no longer in the scene and was never disposed, named by what owned it;
//   every shader program linked during the fight, and which of them had been linked before (a recompile: its program was
//   released when its last material was disposed, and built again).
// Chromium (V8, software GPU): the counts carry to any device; heap sizes in MB are V8's, not Safari's.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = process.env.ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); // ROOT: serve another checkout
const PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`;
const FIGHTS = (process.env.FIGHTS || 'pete,pete,pete,pete,agnes,sisters,midnight').split(','), FAST = +(process.env.FAST || 6);
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
let failed = false;
try {
  await new Promise((r) => setTimeout(r, 700));
  const browser = await chromium.launch({ args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] });
  const page = await browser.newPage({ viewport: { width: 402, height: 666 } }); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => { for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const g = C.prototype.getParameter; C.prototype.getParameter = function (p) { const v = g.call(this, p); return typeof v === 'string' && /swiftshader|llvmpipe|software/i.test(v) ? 'x' : v; }; } });
  await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden, null, { timeout: 120000 });
  const R = await page.evaluate(async ({ FIGHTS, FAST }) => {
    const G = window.__G, THREE = await import('/vendor/three.module.min.js'), { STORMS } = await import('/src/config.js'), info = G.renderer.info, frame = () => new Promise((r) => requestAnimationFrame(r));
    Object.assign(G.quality, { scale: 0.5, min: 0.5, max: 0.5, detail: 1, hold: true });
    const t0 = performance.now(); while (G.world.detail.image.width < 512 && performance.now() - t0 < 20000) await frame();
    const disposed = new WeakSet(), dg = THREE.BufferGeometry.prototype.dispose; THREE.BufferGeometry.prototype.dispose = function () { disposed.add(this); return dg.call(this); };
    const progKey = (p) => `${p.name || '?'}|${p.cacheKey}`, everLinked = new Set(info.programs.map(progKey)), label = (p) => { const k = p.cacheKey || ''; const src = k.match(/(void main\s*\(\s*\)\s*\{[^]{0,0})|uniform[^;]*;/); return `${p.name || 'program'}${src ? ' [' + src[0].slice(0, 60) + ']' : ''}`; };
    const measure = async () => { for (let i = 0; i < 3; i++) { window.gc(); await frame(); } let objs = 0; G.scene.traverse(() => objs++);
      return { meshes: info.memory.geometries, textures: info.memory.textures, programs: info.programs.length, heapMB: +(performance.memory.usedJSHeapSize / 1e6).toFixed(1), sceneObjects: objs }; };
    // who owns a geometry: the mission's parts, by name
    const owners = (m) => { const o = [['the truck', m.rig && m.rig.model], ['the truck\'s shadow', m.rig && m.rig.shadow], ['the storm', m.storm && m.storm.group], ['the gunner (on the camera)', m.gn && m.gn.root], ['the set piece', m.sp && m.sp.root], ['DOROTHY', m.dorothy]];
      if (m.convoy) m.convoy.units.forEach((u, i) => { o.push([`convoy vehicle ${i + 1}`, u.g]); o.push([`convoy shadow ${i + 1}`, u.sh]); }); if (m.sats) m.sats.forEach((s) => { o.push(['the Sisters\' small vortices', s.storm.group]); o.push(['their rings', s.mark]); });
      if (m.home) o.push(['the bus (as driven)', m.rig && m.rig.model]); return o; };
    const play = async (id) => {
      const seen = new Map(), before = new Set(); G.scene.traverse((o) => { if (o.geometry) before.add(o.geometry); });
      const linkedBefore = new Set(info.programs);
      G.bot = true; G.botAim = { deg: 3.5, delay: 0.4, rest: -0.7 }; G.setpiece = 'never'; G.startMission(STORMS.find((s) => s.id === id)); G.fast = FAST; const m = G.mission, s = m.storm;
      const steer = (r, tx, tz) => { const dx = tx - r.x, dz = tz - r.z, l = Math.hypot(dx, dz) || 1, hx = Math.sin(r.heading), hz = Math.cos(r.heading); return Math.max(-1, Math.min(1, (hx * dz / l - hz * dx / l) * 3)); }, axes0 = G.input.axes;
      G.input.axes = () => { const r = m.rig; if (m.view !== 'drive') return { steer: 0, throttle: 0 }; if (m.phase === 'rip' && m.home) return { steer: steer(r, s.ax, s.az), throttle: m.ringDist - m.dropR > 30 ? 1 : 0.55 }; if (m.surge) return { steer: steer(r, r.x + (r.x - m.surge.x), r.z + (r.z - m.surge.z)), throttle: 1 }; return { steer: steer(r, s.x + s.vx * 1.2, s.z + s.vz * 1.2), throttle: 1 }; };
      const progsSeen = []; const allProgs = new Set(info.programs);
      let n = 0; while (!m.result && m.time < 300) { if (m.view === 'drive' && /BOOST/.test(m.coachLine()) && m.rig.boostCharge >= 1) m.rig.boost(); if (m.phase === 'rip' && m.dropped && m.deploySweet()) m.act(); await frame();
        const fresh = info.programs.filter((p) => !allProgs.has(p));
        if (fresh.length) { // name each new program by the materials now using it, and what owns them
          const own = owners(m), map = new Map(); for (const [k, root] of own) if (root) root.traverse((o) => { if (!map.has(o)) map.set(o, k); });
          const users = new Map(); G.scene.traverse((o) => { const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const mt of mats) { const pr = G.renderer.properties.get(mt); if (pr && fresh.includes(pr.currentProgram)) { const u = users.get(pr.currentProgram) || new Set(); u.add(`${map.get(o) || 'other'}: ${mt.type}${mt.defines && Object.keys(mt.defines).length ? ' ' + JSON.stringify(mt.defines) : ''}${mt.vertexShader && mt.isShaderMaterial ? ' [' + mt.vertexShader.replace(/\s+/g, ' ').slice(0, 48) + ']' : ''}`); users.set(pr.currentProgram, u); } } });
          for (const p of fresh) { allProgs.add(p); progsSeen.push({ p, t: +m.time.toFixed(1), phase: m.phase, users: [...(users.get(p) || [])].slice(0, 3) }); } }
        if (n++ % 10 === 0) { const own = owners(m), map = new Map(); for (const [k, root] of own) if (root) root.traverse((o) => { if (o.geometry && !map.has(o.geometry)) map.set(o.geometry, k); });
          G.scene.traverse((o) => { if (o.geometry && !before.has(o.geometry) && !seen.has(o.geometry) && !o.isSprite) seen.set(o.geometry, map.get(o.geometry) || `other: ${o.type}${o.name ? ' ' + o.name : ''}${o.parent && o.parent !== G.scene ? ' in ' + (o.parent.name || o.parent.type) : ''}`); }); } }
      const tEnd = m.time; while (m.result && m.time - tEnd < 6) await frame();
      G.input.axes = axes0; G.bot = false; G.botAim = null; G.fast = 1; G.setpiece = undefined; const won = m.result && m.result.won; G.toHQ(); for (let i = 0; i < 10; i++) await frame();
      const now = new Set(); G.scene.traverse((o) => { if (o.geometry) now.add(o.geometry); });
      const leaked = {}; for (const [g, k] of seen) if (!now.has(g) && !disposed.has(g)) leaked[k] = (leaked[k] || 0) + 1;
      const linked = progsSeen.map(({ p, t, phase, users }) => { const k = progKey(p), again = everLinked.has(k); everLinked.add(k); return { what: users && users.length ? users.join(' | ') : `${label(p)} (not drawn in the scene: an off-screen pass)`, t, phase, again }; });
      return { won, leaked, linked };
    };
    const out = { start: await measure(), fights: [] };
    for (const id of FIGHTS) { const f = await play(id); out.fights.push({ id, ...f, after: await measure() }); }
    return out;
  }, { FIGHTS, FAST });
  R.errors = errors;
  const L = (x) => `meshes ${x.meshes}, textures ${x.textures}, programs ${x.programs}, heap ${x.heapMB} MB, scene objects ${x.sceneObjects}`;
  console.log(`before any fight: ${L(R.start)}`);
  let prev = R.start;
  for (const f of R.fights) {
    const lk = Object.entries(f.leaked), re = f.linked.filter((l) => l.again), nw = f.linked.filter((l) => !l.again);
    console.log(`\n${f.id} (${f.won ? 'won' : 'lost'}): ${L(f.after)}  [meshes ${f.after.meshes - prev.meshes >= 0 ? '+' : ''}${f.after.meshes - prev.meshes}, heap ${(f.after.heapMB - prev.heapMB).toFixed(1)} MB]`);
    console.log(`  left undisposed: ${lk.length ? lk.map(([k, n]) => `${k} ${n}`).join(', ') : 'nothing'}`);
    console.log(`  shaders linked: ${f.linked.length} (${re.length} compiled before, ${nw.length} new)`);
    for (const l of [...re, ...nw]) console.log(`    ${l.again ? 'again' : 'new  '} t=${l.t}s ${l.phase}: ${l.what}`);
    prev = f.after;
  }
  // the numbers a regression is judged on (the later fights of the same storm, once everything has been seen once): meshes the
  // renderer still holds (the truth about GPU memory), shader programs linked (a program released and built again is linked again,
  // under a new key when three.js has dropped its shader stages: either way it is a compile), and the heap after a forced GC.
  // leakedGeometries counts what the probe saw drawn and never disposed, which includes geometries kept on purpose and reused by
  // the next fight (DOROTHY's, the Sisters' rings): read it by owner, not as a total
  const same = R.fights.filter((f, i) => i > 0 && f.id === R.fights[0].id), idx = R.fights.indexOf(same[0]);
  const perFight = same.length ? { meshes: (same[same.length - 1].after.meshes - R.fights[idx - 1].after.meshes) / same.length, heapMB: +((same[same.length - 1].after.heapMB - R.fights[idx - 1].after.heapMB) / same.length).toFixed(2), linked: same.reduce((a, f) => a + f.linked.length, 0) / same.length, recompiles: same.reduce((a, f) => a + f.linked.filter((l) => l.again).length, 0) / same.length, leakedGeometries: same.reduce((a, f) => a + Object.values(f.leaked).reduce((x, y) => x + y, 0), 0) / same.length } : null;
  R.summary = { fights: FIGHTS, perRepeatFight: perFight, errors: errors.length };
  console.log(`\nper repeat ${R.fights[0].id} fight (after the first): ${JSON.stringify(perFight)}${errors.length ? `\npage errors: ${errors.join(' | ')}` : ''}`);
  if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(R, null, 1));
  if (process.env.BASELINE) {
    const B = JSON.parse(readFileSync(process.env.BASELINE, 'utf8')).lifecycle.summary.perRepeatFight, worse = [];
    for (const k of ['meshes', 'linked']) if (perFight[k] > B[k] + 0.5) worse.push(`${k} ${perFight[k]} a fight (baseline ${B[k]})`);
    if (perFight.heapMB > B.heapMB + 1) worse.push(`heap +${perFight.heapMB} MB a fight (baseline +${B.heapMB})`);
    console.log(worse.length ? `REGRESSION against ${process.env.BASELINE}: ${worse.join('; ')}` : `no regression against ${process.env.BASELINE} (baseline per fight: ${JSON.stringify(B)})`);
    failed = worse.length > 0;
  }
  failed = failed || errors.length > 0;
  await browser.close();
} finally { server.kill(); }
process.exit(failed ? 1 : 0);
