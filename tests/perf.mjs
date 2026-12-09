// The low-detail tier holds its frame rate: node tests/perf.mjs   (Playwright + Chromium; serves the repo itself)
// Headless Chromium renders in software, which the game detects and puts on its low tier (G.low): a fair worst case.
// It measures the frame rate the game itself reports (window.__game.fps) through an ordinary chase, and through the
// grain elevator and the power lines coming down, at real speed (no fast-forward). The check: neither costs more than 15% of it.
// And (2.32) with the rig and all three convoy vehicles in the frame at once: no more than 15% either, inside a triangle and draw-call budget.
// Then (2.34) the full tier, which every real device gets: in the five scenes of src/bench.js, at full distant detail, what each
// frame asks of the GPU (draw calls and triangles, which do not depend on the hardware) is held to src/config.js BUDGET; the cattle
// in view to theirs; and a fight's worth of dust is one draw. (2.38) The translucent layers over the storm's base, to theirs. Its frame rate is not checked here: this machine draws in software.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
let failed = false;
try {
  await new Promise((r) => setTimeout(r, 600));
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden, null, { timeout: 60000 });
  const R = await page.evaluate(async () => {
    const { STORMS, SETPIECE } = await import('/src/config.js'); const G = window.__G, frame = () => new Promise((r) => requestAnimationFrame(r)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const sample = async (secs, cond = () => true) => { const v = []; const t0 = performance.now(); let last = -1; while (performance.now() - t0 < secs * 1000 && cond()) { await frame(); const f = window.__game.fps; if (f !== last) { v.push(f); last = f; } } v.sort((a, b) => a - b); return { median: v[v.length >> 1] || 0, low: v[0] || 0, n: v.length }; };
    const drive = (m) => () => { const r = m.rig, sp = m.sp; if (!sp || !sp.O) return { steer: 0, throttle: 1 }; const P = sp.frame(r), want = (sp.tip + sp.half) / 2, tx = r.x + sp.F.x * 40 + sp.N.x * (want - P.u), tz = r.z + sp.F.z * 40 + sp.N.z * (want - P.u), dx = tx - r.x, dz = tz - r.z, l = Math.hypot(dx, dz), hx = Math.sin(r.heading), hz = Math.cos(r.heading); return { steer: Math.max(-1, Math.min(1, (hx * dz / l - hz * dx / l) * 3)), throttle: 1 }; };
    const axes0 = G.input.axes;
    G.setpiece = 'never'; G.startMission(STORMS[0]); G.input.axes = drive(G.mission); await wait(1500); const plain = await sample(6);
    // 2.32: every vehicle is modelled, so: what the rig and the convoy cost to draw, and the frame rate with all four of them in the
    // frame at once (the convoy pulled in close ahead of the camera, which a chase only does at its start)
    const veh = { tris: 0, calls: 0 }; for (const o of [G.mission.rig.model, ...G.mission.convoy.units.map((u) => u.g)]) o.traverse((q) => { if (q.isMesh) { veh.calls++; veh.tris += q.geometry.attributes.position.count / 3; } });
    const slots = G.mission.convoy.units.map((u) => [u, u.side, u.back]); for (const [u, side, back] of [[slots[0][0], -7, 7], [slots[1][0], 7.5, 5], [slots[2][0], -3.5, 15]]) { u.side = side; u.back = back; }
    await wait(2500); const crowd = await sample(6); for (const [u, side, back] of slots) { u.side = side; u.back = back; }
    const through = async (kind) => { G.setpiece = kind; G.startMission(STORMS[0]); const m = G.mission; G.input.axes = drive(m); m.time = SETPIECE.after + 0.5; await wait(500);
      while (m.sp.state === 'armed' || m.sp.state === 'idle') await frame();
      return sample(8, () => m.sp.state === 'creak' || m.sp.state === 'fall' || (m.sp.state === 'done' && m.sp.doneT < 3)); };
    const piece = await through('force'), lines = await through('lines');
    G.input.axes = axes0; G.setpiece = undefined; return { low: !!G.low, detail: G.quality.detail, scale: G.quality.scale, veh, plain, crowd, piece, lines };
  });
  console.log(JSON.stringify(R));
  const ok = R.low && R.piece.median >= R.plain.median * 0.85 && R.lines.median >= R.plain.median * 0.85, crowd = R.crowd.median >= R.plain.median * 0.85 && R.veh.tris <= 75000 && R.veh.calls <= 48;
  console.log(ok ? 'the low tier holds its frame rate through the elevator and the power lines' : 'FAIL: a set piece costs more than 15% of the frame rate');
  console.log(crowd ? `and with the rig and the whole convoy in the frame (${Math.round(R.veh.tris)} triangles, ${R.veh.calls} draw calls between them)` : `FAIL: the vehicles cost too much: ${Math.round(R.veh.tris)} triangles (75,000 at most), ${R.veh.calls} draw calls (48 at most), ${R.crowd.median} fps with all four in the frame against ${R.plain.median}`); failed = !ok || !crowd;

  // the full tier: the GPU's name masked, so the game takes this machine for real hardware
  const full = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }), glWarn = [];
  full.on('console', (m) => { if (/GL_INVALID|INVALID_OPERATION|INVALID_VALUE|WebGL: |Shader Error/.test(m.text())) glWarn.push(m.text().slice(0, 300)); });
  await full.addInitScript(() => { for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const g = C.prototype.getParameter; C.prototype.getParameter = function (p) { const v = g.call(this, p); return typeof v === 'string' && /swiftshader|llvmpipe|software/i.test(v) ? 'x' : v; }; } });
  await full.goto(URL + '?perf'); await full.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden && window.__G.perf, null, { timeout: 90000 });
  const F = await full.evaluate(async () => {
    const G = window.__G, THREE = await import('/vendor/three.module.min.js'), { SCENES, setScene, gunView } = await import('/src/bench.js'), { BUDGET } = await import('/src/config.js'), frame = () => new Promise((r) => requestAnimationFrame(r));
    Object.assign(G.quality, { scale: 0.5, min: 0.5, max: 0.5, detail: 1, hold: true }); // counts do not depend on resolution; detail held at full, the worst case
    const cows = () => { const c = G.camera, fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)), s = new THREE.Sphere(); let n = 0;
      for (const k of G.world.chunks) if (k.type === 'cow' && k.mesh.visible) { s.copy(k.mesh.boundingSphere).applyMatrix4(k.mesh.matrixWorld); if (fr.intersectsSphere(s)) { const g = k.mesh.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3 * k.mesh.count; } } return Math.round(n); };
    // the trees in view (2.36): every chunk of trees and the near ring, as drawn
    const trees = () => { const c = G.camera, fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)), s = new THREE.Sphere(); let n = 0, ring = 0;
      const tri = (m) => m.geometry.attributes.position.count / 3 * m.count, seen = (m) => { s.copy(m.boundingSphere).applyMatrix4(m.matrixWorld); return m.visible && m.count && fr.intersectsSphere(s); };
      for (const k of G.world.chunks) if (['oak', 'pine', 'bush'].includes(k.type) && seen(k.mesh)) n += tri(k.mesh);
      for (const t in G.world.nearT || {}) { const m = G.world.nearT[t]; if (seen(m)) { n += tri(m); ring += m.count; } }
      return { trees: Math.round(n), ring }; };
    const out = {};
    for (const sc of SCENES) { await setScene(G, sc); const m = G.mission; while (m.time < 1.6) await frame(); const t0 = performance.now(); let last = G.perf.last; while (G.perf.last === last && performance.now() - t0 < 20000) await frame(); last = G.perf.last; while (G.perf.last === last && performance.now() - t0 < 40000) await frame();
      out[sc.id] = { calls: Math.round(G.perf.last.calls), tris: Math.round(G.perf.last.tris), cows: cows(), ...trees(), ...(sc.gun ? { gunView: gunView(G) } : {}) }; }
    // (2.38) the translucent layers over the storm's base, in the storm scene held still (src/overdraw.js)
    const OD = await import('/src/overdraw.js'); await setScene(G, SCENES.find((s) => s.id === 'storm')); { const m = G.mission; while (m.time < 3) await frame(); G.paused = true; await frame(); await frame();
      const reg = OD.stormRegions(G.renderer, G.camera, m.storm), r = OD.measure(G.renderer, G.scene, G.camera, G, { base: reg.base }, { parts: false }); G.paused = false;
      var layers = r.all.base ? { base: +r.all.base.shaded.toFixed(2), p95: r.all.base.p95, screen: +r.all.screen.shaded.toFixed(2) } : null; }
    // a fight's worth of dust: every puff the pool holds, and still one draw
    for (let i = 0; i < 160; i++) G.fx.puff(G.mission.rig.x + i % 9, G.mission.rig.y + 1, G.mission.rig.z + i / 9, 4); await frame(); await frame();
    let sprites = 0; G.scene.traverse((o) => { if (o.isSprite && o.visible && o.material.map === G.fx.dustTex && o.material.color.getHexString() === 'cdb27a') sprites++; });
    const dust = { instances: G.fx.dustBatch.mesh.geometry.instanceCount, sprites };
    // the ground's close detail (2.35) is made after the title and swapped in: it must be the real 512 texture, and on the GPU
    const t0 = performance.now(); while (G.world.detail.image.width < 512 && performance.now() - t0 < 20000) await frame(); await frame(); await frame();
    const gl = G.renderer.getContext(), ground = { size: G.world.detail.image.width, shared: G.world.ground.material.uniforms.uDetail === G.world.roads.material.uniforms.uDetail && G.world.roads.material.uniforms.uDetail.value === G.world.detail, glError: gl.getError() };
    // the near ring (2.36) never draws a tree twice: a tree in it is hidden in its chunk, one thrown leaves it at once (its
    // chunk copy flies), and after a reset every standing tree is drawn by exactly one of the two
    const w = G.world, m4 = new THREE.Matrix4(), hidden = (p) => { p.mesh.getMatrixAt(p.i, m4); return m4.elements[0] === 0 && m4.elements[5] === 0; };
    const ringOk = () => [...w.nearSet].every(hidden) && w.props.filter((p) => w.nearT[p.type] && p.state === 0 && !w.nearSet.has(p)).every((p) => !hidden(p));
    const thrown = [...w.nearSet][0], ring = { before: ringOk(), size: w.nearSet.size };
    if (thrown) { w.launch(thrown, 0, 6, 0); w.update(0.016, null); /* as in play: the flight moves it in the same update */ w.cull(G.camera, 1); ring.left = !w.nearSet.has(thrown) && !hidden(thrown); w.reset(); w.cull(G.camera, 1); ring.after = ringOk(); }
    G.toHQ(); return { out, dust, ground, ring, layers, BUDGET };
  });
  const B = F.BUDGET, scenes = Object.entries(F.out), mean = (k) => scenes.reduce((a, [, v]) => a + v[k], 0) / scenes.length;
  for (const [id, v] of scenes) console.log(`full tier, ${id.padEnd(6)} ${String(v.calls).padStart(4)} calls, ${String(v.tris).padStart(7)} triangles, cattle ${v.cows}, trees ${v.trees} (${v.ring} near)`);
  const fails = [];
  for (const [id, v] of scenes) { if (v.calls > B.calls.peak) fails.push(`${id}: ${v.calls} draw calls (${B.calls.peak} at most)`); if (v.tris > B.tris.peak) fails.push(`${id}: ${v.tris} triangles (${B.tris.peak} at most)`); if (v.cows > B.cowTris) fails.push(`${id}: ${v.cows} triangles of cattle (${B.cowTris} at most)`); }
  for (const [id, v] of scenes) if (v.trees > B.treeTris) fails.push(`${id}: ${v.trees} triangles of trees (${B.treeTris} at most)`);
  // (2.45) the gun scene is measured from the turret: the camera at the gunner's eye, down the gun's line, the weapon drawn (src/bench.js gunView)
  for (const [id, v] of scenes) if (v.gunView) { console.log(`full tier, ${id} scene's view: ${JSON.stringify(v.gunView)}`); if (!v.gunView.ok) fails.push(`${id}: not measured from the turret (${JSON.stringify(v.gunView)})`); }
  if (!scenes.some(([, v]) => v.ring > 0)) fails.push('no tree was drawn whole near the camera (World.nearTrees)');
  if (!F.ring.size || !F.ring.before || !F.ring.left || !F.ring.after) fails.push(`the near trees and their chunks disagree (${JSON.stringify(F.ring)})`);
  if (mean('calls') > B.calls.typical) fails.push(`a mean of ${Math.round(mean('calls'))} draw calls (${B.calls.typical} at most)`); if (mean('tris') > B.tris.typical) fails.push(`a mean of ${Math.round(mean('tris'))} triangles (${B.tris.typical} at most)`);
  if (!F.layers) fails.push('the storm\'s base was not in view to count its translucent layers');
  else if (F.layers.base > B.layers.stormBase || F.layers.p95 > B.layers.stormBaseP95) fails.push(`${F.layers.base} translucent layers over the storm's base, p95 ${F.layers.p95} (${B.layers.stormBase} and ${B.layers.stormBaseP95} at most)`);
  if (F.dust.sprites || F.dust.instances < 100) fails.push(`dust is not one draw (${F.dust.instances} instances, ${F.dust.sprites} sprites)`);
  if (F.ground.size !== 512 || !F.ground.shared || F.ground.glError || glWarn.length) fails.push(`the ground's detail did not reach the GPU (${JSON.stringify(F.ground)}; ${glWarn.join(' | ')})`);
  console.log(fails.length ? 'FAIL: ' + fails.join('; ') : `the full tier is inside its budget: a mean of ${Math.round(mean('calls'))} draw calls and ${Math.round(mean('tris') / 1000)}k triangles (provisional: ${B.calls.typical} and ${B.tris.typical / 1000}k), and the ground's detail is on the GPU; a fight's dust is one draw (${F.dust.instances} puffs); ${F.layers.base} translucent layers over the storm's base, p95 ${F.layers.p95} (at most ${B.layers.stormBase} and ${B.layers.stormBaseP95})`);
  failed = failed || fails.length > 0;
  await browser.close();
} finally { server.kill(); }
process.exit(failed ? 1 : 0);
