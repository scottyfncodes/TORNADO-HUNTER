// Visual regression (developer tool, not in CI): the same moments of play, drawn the same way, compared pixel by pixel.
//   OUT=dir node tests/playtest/shots.mjs                  draws the moments, saves each as a PNG to look at and as raw pixels
//   OUT=dir REF=refdir node tests/playtest/shots.mjs       and compares each with the same moment in refdir (another build's)
//   ROOT=path serves another checkout (a worktree of the baseline build), so both builds are drawn by the same tool.
// Deterministic: every animation frame is given a timestamp exactly 1/60 s after the last (so the camera, the sky and every
// clock step alike), Math.random is a seeded stream, reseeded before each fight (three.js's uuids draw from a stream of their
// own, so making more or fewer objects does not shift it), and the picture is held at one scale. Run it twice
// on one build to see it is exact (every pixel equal) before reading a difference between two builds as a change.
// Moments: the title (the storm behind the menu); each storm a few seconds into a fight (the truck, the convoy, the storm, the
// forecast); Old Midnight at night; the Sisters' small vortices; Big Agnes on the gun; and Skinny Pete again, in a later fight (it
// is compared with the same moment of the other build: what the fights before it leave behind shows there).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = process.env.ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = process.env.OUT || 'shots', REF = process.env.REF || null;
const PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
const MOMENTS = [
  { id: 'title', at: 3 },
  { id: 'pete', storm: 'pete', at: 3 }, { id: 'agnes', storm: 'agnes', at: 6 }, { id: 'sisters', storm: 'sisters', at: 6 },
  { id: 'midnight', storm: 'midnight', at: 4 }, { id: 'agnes-gun', storm: 'agnes', at: 6, gun: true },
  { id: 'pete-again', storm: 'pete', at: 3 },
];
{ let t = 12; for (const mo of MOMENTS) { mo.start = t; t += mo.at + 4; } } // the schedule, in seconds of game clock
let failed = false;
try {
  await new Promise((r) => setTimeout(r, 700)); mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 402, height: 666 }, deviceScaleFactor: 1 }); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const g = C.prototype.getParameter; C.prototype.getParameter = function (p) { const v = g.call(this, p); return typeof v === 'string' && /swiftshader|llvmpipe|software/i.test(v) ? 'x' : v; }; }
    let u = 99; window.__uuidRandom = () => { u = (u * 1103515245 + 12345) >>> 0; return u / 4294967296; }; // uuids: a stream of their own (below)
    let x = 1; window.__seed = (s) => { x = s >>> 0; }; Math.random = () => { x = (x + 0x6d2b79f5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    // one timestamp a frame: every callback of a frame (the game's and this tool's own) gets the same one, 1/60 s after the last
    const raf = window.requestAnimationFrame.bind(window); let T = 1000, real = -1; window.requestAnimationFrame = (cb) => raf((ts) => { if (ts !== real) { real = ts; T += 1000 / 60; } cb(T); });
    const now = performance.now.bind(performance); window.__realNow = now; performance.now = () => T; // the game's clock is the frame clock
  });
  // three.js draws four Math.random numbers for every object's uuid. A change that makes fewer objects (sharing a material, say)
  // would shift the seeded stream and with it every cosmetic random draw after (camera shake, dust, sparks), which is not a change
  // in what is drawn or played. So the served three.js takes its uuids from a stream of their own; the game's files are untouched
  await page.route('**/vendor/three.module.min.js', async (route) => { const r = await route.fetch(), body = await r.text(), at = body.indexOf('function Gn(){const t=4294967295*Math.random()');
    if (at < 0) throw new Error('three.js uuid function not found: update tests/playtest/shots.mjs for this three.js'); const end = body.indexOf('}', body.indexOf('return(', at));
    await route.fulfill({ response: r, body: body.slice(0, at) + body.slice(at, end).replaceAll('Math.random()', 'window.__uuidRandom()') + body.slice(end) }); });
  await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden, null, { timeout: 120000 });
  await page.evaluate(async () => { const G = window.__G, frame = () => new Promise((r) => requestAnimationFrame(r)); let n = 0; while (G.world.detail.image.width < 512 && n++ < 2000) await frame();
    Object.assign(G.quality, { scale: 1, min: 1, max: 1, detail: 1, hold: true }); G.renderer.setPixelRatio(1); G.renderer.setSize(innerWidth, innerHeight, false); });
  const results = [];
  for (const mo of MOMENTS) {
    const px = await page.evaluate(async (mo) => {
      const G = window.__G, frame = () => new Promise((r) => requestAnimationFrame(r)), { STORMS } = await import('/src/config.js');
      if (G.mission) { window.__seed(7); G.toHQ(); }
      // every moment starts at a fixed point on the game's own clock (the clouds, the sky and the shaders run on it), whatever the
      // load took: with every frame 1/60 s, the state there depends only on how many frames have passed
      if (G.time > mo.start) throw new Error(`the game clock is already at ${G.time.toFixed(2)} s, past ${mo.start} s: the load took too long for this schedule`);
      while (G.time < mo.start) await frame();
      if (mo.storm) { window.__seed(11); G.setpiece = 'never'; G.startMission(STORMS.find((s) => s.id === mo.storm)); G.fast = 1; const m = G.mission; m.autoHold = 1e9; G.input.axes = () => ({ steer: 0.15, throttle: 0.8 });
        if (mo.gun) { while (m.time < 1) await frame(); m.enterGun('manual'); G.bot = 'storm'; }
        while (m.time < mo.at) await frame(); }
      else { window.__seed(5); while (G.time < mo.start + mo.at) await frame(); }
      // the frame after this one is drawn, then read back before it is shown
      await frame(); const gl = G.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const m = G.mission, s = m ? m.storm : G.attract, c = G.camera.position, f = (v) => +v.toFixed(4);
      const state = { t: f(G.time), rig: m ? [f(m.rig.x), f(m.rig.z), f(m.rig.heading)] : null, storm: s ? [f(s.x), f(s.z)] : null, camera: [f(c.x), f(c.y), f(c.z)], phase: m ? m.phase : 'title', view: m ? m.view : null };
      return await new Promise((r) => requestAnimationFrame(() => { const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); G.bot = null; r({ w, h, data: btoa(s), state }); }));
    }, mo);
    const raw = Buffer.from(px.data, 'base64'); writeFileSync(path.join(OUT, `${mo.id}.rgba`), raw); await page.screenshot({ path: path.join(OUT, `${mo.id}.png`) });
    const diff = (a, b) => { let n = 0, max = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d) n++; if (d > max) max = d; } return { pixels: n, share: n / (a.length / 4), max }; };
    const row = { id: mo.id, size: `${px.w}x${px.h}`, state: px.state };
    // the game's state at the moment, against the reference build's: if it differs, what was played differed, not only the drawing
    if (REF && existsSync(path.join(REF, 'results.json'))) { const ref = JSON.parse(readFileSync(path.join(REF, 'results.json'), 'utf8')).find((x) => x.id === mo.id); row.sameState = !!ref && JSON.stringify(ref.state) === JSON.stringify(px.state); if (!row.sameState) row.refState = ref && ref.state; }
    if (REF) { const f = path.join(REF, `${mo.id}.rgba`); if (existsSync(f)) { const d = diff(raw, readFileSync(f)); row.vsRef = d; if (d.pixels) failed = true; } else row.vsRef = 'no reference'; }
    results.push(row);
    console.log(`${mo.id.padEnd(11)} ${row.size}${row.vsRef ? ` · against ${REF}: ${typeof row.vsRef === 'string' ? row.vsRef : `${row.vsRef.pixels} pixels differ (${(row.vsRef.share * 100).toFixed(3)}%, max ${row.vsRef.max} of 255)`}` : ''}${row.sameState === false ? ` · STATE DIFFERS: ${JSON.stringify(px.state)} against ${JSON.stringify(row.refState)}` : row.sameState ? ' · same game state' : ''}`);
  }
  writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));
  console.log(errors.length ? `page errors: ${errors.join(' | ')}` : 'no page errors'); failed = failed || errors.length > 0;
  console.log(failed ? 'DIFFERENT (or errors): look at the PNGs' : 'identical');
  await browser.close();
} finally { server.kill(); }
process.exit(failed ? 1 : 0);
