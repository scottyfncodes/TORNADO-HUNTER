// The browser simulations are repeatable: node tests/repeat.mjs  (Playwright + Chromium; serves the repo itself)
// firstminute.mjs and fullfight.mjs judge every gameplay change, so a seeded fight under G.fast must play the same however fast the
// machine is. Until 2.45 it did not: the same seed ran Skinny Pete down in 26.1 s in one fresh browser and 32.6 s in the next,
// because the frame's camera shake, hit-stop, input clock and title-screen clock still ran on the real time (src/main.js, frame).
// This plays the same seeded openings in two fresh browsers, one with its CPU slowed four times and left on the title, and between fights, longer (they play on into the hail, so the weather is left running between fights), and requires their sampled timelines (a sample every 0.5 s of game time, not every step) to be identical, down to how many random numbers each has drawn. About ten minutes; run it whenever the frame loop or a reset between fights changes.
// Options: ONLY=pete,midnight  SEEDS=2,10  SECS=45 (game seconds an opening is played for)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`;
const ONLY = (process.env.ONLY || 'pete,midnight').split(','), SEEDS = (process.env.SEEDS || '2,10').split(',').map(Number), SECS = +(process.env.SECS || 45);
const fails = []; let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails.push(msg); console.log('  FAIL', msg); } };

// runs in the page: one seeded opening at the wheel, run down and on the guns, and its timeline (every 0.5 s of game time), with
// how many random numbers it has drawn: anything that draws one more or one less shows at once, before it has moved anything
async function opening(page, { id, seed, secs }) {
  return page.evaluate(async ({ id, seed, secs }) => {
    const { STORMS } = await import('/src/config.js');
    let x = seed >>> 0, n = 0; const R = Math.random; Math.random = () => { n++; x = (x + 0x6d2b79f5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const G = window.__G, def = STORMS.find((s) => s.id === id);
    G.bot = true; G.startMission(def); G.fast = 4;
    const m = G.mission, frame = () => new Promise((r) => requestAnimationFrame(() => r())), axes0 = G.input.axes, line = [];
    let stops = 0; const hit = m.hurt.bind(m); m.hurt = (...a) => { const d = hit(...a); if (G.fx.stopT > 0) stops++; return d; };
    G.input.axes = () => { // at the storm, then circling outside its reach once it is run down (firstminute's good driver, without the boost)
      const r = m.rig, s = m.storm; if (m.view !== 'drive') return { steer: 0, throttle: 0 };
      const d = Math.hypot(r.x - s.x, r.z - s.z) || 1, ring = m.runDown && m.phase === 'chase', ux = (r.x - s.x) / d, uz = (r.z - s.z) / d, Rr = m.reach + 40;
      const px = ring ? s.x + (ux * Math.cos(0.5) - uz * Math.sin(0.5)) * Rr : s.x + s.vx * 1.2, pz = ring ? s.z + (uz * Math.cos(0.5) + ux * Math.sin(0.5)) * Rr : s.z + s.vz * 1.2;
      const tx = px - r.x, tz = pz - r.z, l = Math.hypot(tx, tz) || 1, hx = Math.sin(r.heading), hz = Math.cos(r.heading);
      return { steer: Math.max(-1, Math.min(1, (hx * tz / l - hz * tx / l) * 3)), throttle: 1 };
    };
    let next = 0;
    try {
      // (past `secs` it plays on until hail is falling, 120 s more at most: a fight that ends in hail leaves the weather running on the
      // title. Under G.fast the weather takes one step a frame, so its first hail comes 80 to 120 s into a fight at G.fast 4)
      while (!m.result && (m.time < secs || (G.weather.hail < 0.5 && m.time < secs + 120))) {
        G.botWheel = m.runDown && m.phase === 'chase' && m.view === 'drive';
        if (m.time >= next) { next += 0.5; const r = m.rig, s = m.storm; line.push([m.time, r.x, r.z, r.hull, s.x, s.z, m.phase, m.runDown ? 1 : 0, m.stats.rounds, m.stats.hits, n].map((v) => (typeof v === 'number' ? +v.toFixed(3) : v)).join(' ')); }
        await frame();
      }
    } finally { G.input.axes = axes0; G.bot = false; G.botWheel = false; Math.random = R; }
    return { line, rundown: m.runDownAt ?? null, stops, end: +m.time.toFixed(3), hail: G.weather.hail >= 0.5 };
  }, { id, seed, secs });
}

async function run(browser, { slow, title, gap }) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  if (slow > 1) { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow }); }
  await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden && window.__G.world.groundReady, null, { timeout: 120000 });
  await page.waitForTimeout(title); // on the title, the real clock runs: a different time in each browser
  const out = {};
  for (const id of ONLY) for (const seed of SEEDS) { await page.waitForTimeout(gap); out[`${id}/${seed}`] = await opening(page, { id, seed, secs: SECS }); } // (between fights the last one runs on: a different time in each)
  await page.close();
  return { out, errors };
}

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
try {
  await new Promise((r) => setTimeout(r, 600));
  const browser = await chromium.launch();
  const A = await run(browser, { slow: 1, title: 1000, gap: 0 }), B = await run(browser, { slow: 4, title: 3000, gap: 2500 });
  await browser.close();
  for (const k of Object.keys(A.out)) {
    const a = A.out[k], b = B.out[k];
    console.log(`${k.padEnd(12)} run down ${a.rundown?.toFixed(2) ?? '-'} / ${b.rundown?.toFixed(2) ?? '-'} s, hit-stops ${a.stops} / ${b.stops}, ${a.line.length} samples, ended at ${a.end} s${a.hail ? ' in hail' : ''}`);
    const at = a.line.findIndex((l, i) => l !== b.line[i]);
    ok(at < 0 && a.line.length === b.line.length, `${k}: the two browsers part at sample ${at}: "${a.line[at]}" vs "${b.line[at]}"`);
    ok(a.rundown !== null, `${k}: not run down in ${SECS} s, so the guns and hit-stop were not exercised`);
  }
  ok(Object.keys(A.out).slice(0, -1).some((k) => A.out[k].hail && B.out[k].hail), 'no fight but the last ended in hail, so the weather was never left running between fights');
  ok(A.errors.length + B.errors.length === 0, `page errors: ${[...A.errors, ...B.errors].join(' | ')}`);
} finally { server.kill(); }
console.log(`\n${checks - fails.length}/${checks} checks passed`);
process.exit(fails.length ? 1 : 0);
