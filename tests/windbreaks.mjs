// The windbreaks in play, in a real browser: node tests/windbreaks.mjs  (needs Playwright with Chromium; serves the repo itself)
// Your truck against a belt (solid below 13 m/s, smashed above it at 22% of your speed, a lane taken at speed untouched); the
// convoy following you through a lane and round a belt you smashed through, sliding along the trees and never felling one,
// never left behind; the autodrive taking you past a belt to the storm without wedging; and the storm sitting on a belt,
// with the things in the air kept to their cap. The storm is held far off except where it is the point.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
const fails = []; let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails.push(msg); console.log('  FAIL', msg); } };

// in the page: a fresh fight with the storm parked `far` away (or left alone), and helpers for the belt of farm `k`
const SETUP = `async (k, park) => {
  const G = window.__G, { STORMS } = await import('/src/config.js'), frame = () => new Promise((r) => requestAnimationFrame(r));
  if (G.mission) G.toHQ(); G.setpiece = 'never'; G.startMission(STORMS[0]); const m = G.mission; while (m.time < 0.3) await frame();
  m.rig.damage = () => false; m.autoHold = 1e9; const s = m.storm, w = G.world, b = w.belts.find((x) => x.farm === k), f = w.farms[k];
  if (park) { const orig = m.update.bind(m); m.update = (...a) => { orig(...a); s.x = f.x + 1800; s.z = f.z + 1800; s.vx = s.vz = 0; s.moveSpeed = 0; }; }
  const trees = b.comps.flatMap((c) => c.trees.map((t) => t.rec)), standing = () => trees.filter((t) => t.state === 0).length;
  const lane = b.comps.flatMap((c) => c.ends).filter((e) => e.lane);
  return { G, m, s, w, b, f, trees, standing, lane, frame };
}`;

try {
  await new Promise((r) => setTimeout(r, 600));
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 844, height: 390 } });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden, null, { timeout: 120000 });
  await page.evaluate(`window.__setup = ${SETUP}`);

  // ---- your truck against a belt tree: slow it is a wall, fast it goes, and a lane is clear ----
  const A = await page.evaluate(async () => {
    const { w, trees, lane } = await window.__setup(3, true), t = trees.find((q) => q.type === 'pine'), out = {};
    const hit = (sp) => { const r = { x: t.x, z: t.z + 2, vx: 0, vz: -sp, speed: sp }; const ev = w.collideRig(r); return { ev: ev.map((e) => e.kind), state: t.state, kept: Math.hypot(r.vx, r.vz) / sp, dist: Math.hypot(r.x - t.x, r.z - t.z) }; };
    out.slow = hit(8); out.fast = hit(25); w.reset();
    // a lane, at speed, straight through its middle: nothing touched
    const L = lane[0]; let touched = 0; for (let d = -30; d <= 30; d += 0.5) { const along = Math.abs(L.x - (w.farms[3].x)) < 30; const r = { x: along ? L.x : L.x + d, z: along ? L.z + d : L.z, vx: along ? 0 : 25, vz: along ? 25 : 0, speed: 25 }; touched += w.collideRig(r).length; }
    out.lane = { touched }; w.reset(); return out;
  });
  console.log('truck:', JSON.stringify(A));
  ok(A.slow.state === 0 && A.slow.ev.length === 0 ? A.slow.dist > 2 : A.slow.state === 0, `a belt tree at 8 m/s was not a wall (${JSON.stringify(A.slow)})`);
  ok(A.fast.state === 3 && A.fast.ev.includes('smash') && Math.abs(A.fast.kept - 0.78) < 0.01, `a belt tree at 25 m/s did not go, at 22% of your speed (${JSON.stringify(A.fast)})`);
  ok(A.lane.touched === 0, `driving the lane touched ${A.lane.touched} trees`);

  // ---- the convoy: you take the north lane into the yard, and then you smash out through the west arm ----
  const C = await page.evaluate(async () => {
    const { G, m, w, b, f, trees, standing, frame } = await window.__setup(3, true); G.fast = 3; const r = m.rig, cv = m.convoy;
    const n0 = standing(), north = b.comps.flatMap((c) => c.ends).filter((e) => e.lane).sort((a, c) => a.z - c.z)[0]; // the lane in the north arm
    r.place(north.x, north.z - 70, 0, w); cv.place(r); // 70 m out, facing south (+z) at the lane
    let worst = 0, inTrunk = 0; const watch = () => { for (const u of cv.units) { for (const t of trees) if (t.state === 0 && Math.hypot(u.x - t.x, u.z - t.z) < t.r + 0.5) inTrunk++; } };
    G.input.axes = () => ({ steer: 0, throttle: r.z < north.z + 22 ? 0.55 : 0 }); // through the lane, then stop in the yard
    let t0 = m.time; while (m.time - t0 < 22) { await frame(); watch(); }
    const gap1 = Math.max(...cv.units.map((u) => { const p = cv.slot(u, r); return Math.hypot(u.x - p.x, u.z - p.z); })), felled1 = n0 - standing();
    // out again to the west, straight through the trees at speed
    r.place(r.x, r.z, -Math.PI / 2, w); G.input.axes = () => ({ steer: 0, throttle: 1 }); t0 = m.time;
    while (m.time - t0 < 6) { await frame(); watch(); }
    G.input.axes = () => ({ steer: 0, throttle: 0 }); t0 = m.time; const track = [];
    while (m.time - t0 < 24) { await frame(); watch(); track.push(Math.max(...cv.units.map((u) => { const p = cv.slot(u, r); return Math.hypot(u.x - p.x, u.z - p.z); }))); }
    worst = Math.max(...track.slice(-20)); const yourFelled = trees.filter((t) => t.state !== 0).length - felled1;
    G.input.axes = () => ({ steer: 0, throttle: 0 }); return { n0, felled1, gap1: Math.round(gap1), out: Math.round(r.x - (f.x - 56)), worst: Math.round(worst), inTrunk, yourFelled, units: cv.units.length };
  });
  console.log('convoy:', JSON.stringify(C));
  ok(C.felled1 === 0, `the convoy felled ${C.felled1} belt trees following you through a lane`);
  ok(C.gap1 < 30, `the convoy was ${C.gap1} m from its places after the lane`);
  ok(C.out < -10, `you did not smash out through the west arm (${C.out} m)`);
  ok(C.worst < 35, `the convoy was left ${C.worst} m behind, stuck on the other side of the belt`);
  ok(C.inTrunk === 0, `a convoy vehicle stood inside a tree ${C.inTrunk} times`);

  // ---- the autodrive: the storm beyond the north arm, you inside it, on the gun ----
  const D = await page.evaluate(async () => {
    const { G, m, s, w, b, f, trees, frame } = await window.__setup(3, false); G.fast = 3; const r = m.rig;
    const lineZ = f.z - 53; r.place(f.x + 30, f.z - 25, Math.PI, w); m.convoy.place(r); // in the yard, facing north (-z)
    s.x = f.x + 40; s.z = f.z - 520; s.vx = s.vz = 0; m.enterGun('auto'); G.bot = 'storm'; const n0 = trees.filter((t) => t.state === 0).length;
    G.input.axes = () => ({ steer: 0, throttle: 0 }); let slow = 0, seat = null; const t0 = m.time; let crossed = null; // (your own hands off the wheel: only the autodrive can take it there)
    while (m.time - t0 < 30) { await frame(); s.moveSpeed = 0; s.vx = s.vz = 0; if (Math.hypot(r.vx, r.vz) < 2.5) slow += 1 / 60; if (crossed === null && r.z < lineZ - 12) { crossed = +(m.time - t0).toFixed(1); seat = m.view; } }
    G.bot = null; return { crossed, seat, slowFor: +slow.toFixed(1), felled: n0 - trees.filter((t) => t.state === 0).length };
  });
  console.log('autodrive:', JSON.stringify(D));
  ok(D.crossed !== null && D.crossed < 20, `the autodrive did not get past the windbreak to the storm (${JSON.stringify(D)})`);
  ok(D.seat === 'gun', `the truck crossed with nobody's autodrive driving it (${D.seat})`);
  ok(D.felled <= 2, `the autodrive went through the trees (${D.felled} felled) instead of the lane`);

  // ---- and from a standstill with its nose in the trees: it backs out and finds the way ----
  const D2 = await page.evaluate(async () => {
    const { G, m, s, w, b, f, trees, frame } = await window.__setup(3, false); G.fast = 3; const r = m.rig, run = b.comps.reduce((a, c) => (c.trees.length > a.trees.length ? c : a));
    const inner = run.trees.filter((q) => q.type === 'oak'), t = inner[Math.floor(inner.length / 2)].rec, north = t.z < f.z - 40; // a tree of the inner row (the farm side), in the middle of the longest run
    r.place(north ? t.x : t.x + 3, north ? t.z + 3 : t.z, north ? Math.PI : -Math.PI / 2, w); m.convoy.place(r); // nose against it, from the farm side
    s.x = north ? t.x : t.x - 520; s.z = north ? t.z - 520 : t.z; s.vx = s.vz = 0; m.enterGun('auto'); G.bot = 'storm'; G.input.axes = () => ({ steer: 0, throttle: 0 });
    const n0 = trees.filter((q) => q.state === 0).length, t0 = m.time; let crossed = null;
    while (m.time - t0 < 30) { await frame(); s.moveSpeed = 0; s.vx = s.vz = 0; const past = north ? r.z < t.z - 18 : r.x < t.x - 18; /* beyond the outer row */ if (crossed === null && past) crossed = +(m.time - t0).toFixed(1); }
    G.bot = null; return { crossed, felled: n0 - trees.filter((q) => q.state === 0).length };
  });
  console.log('autodrive from the trees:', JSON.stringify(D2));
  ok(D2.crossed !== null && D2.crossed < 25, `nose in the windbreak, the autodrive never got past it (${JSON.stringify(D2)})`);
  ok(D2.felled <= 3, `nose in the windbreak, the autodrive felled ${D2.felled} trees getting out`);

  // ---- the storm on a belt: torn up, the air full but within its cap ----
  const S = await page.evaluate(async () => {
    const { G, m, s, w, b, trees, standing, frame } = await window.__setup(9, false); G.fast = 2; const r = m.rig;
    const mid = b.comps.reduce((a, c) => (c.trees.length > a.trees.length ? c : a)), first = mid.trees[0].rec, lastT = mid.trees[mid.trees.length - 1].rec;
    r.place(first.x + 300, first.z + 300, 0, w); m.convoy.place(r); const n0 = standing(); let air = 0, gone = 0; const t0 = m.time;
    while (m.time - t0 < 10) { const k = Math.min(1, (m.time - t0) / 9); s.x = first.x + (lastT.x - first.x) * k; s.z = first.z + (lastT.z - first.z) * k; s.vx = s.vz = 0; s.moveSpeed = 0; await frame(); air = Math.max(air, w.flying.length); }
    gone = trees.filter((t) => t.state === 2).length; return { n0, torn: n0 - standing(), air, gone, cap: 64 + 16 };
  });
  console.log('storm:', JSON.stringify(S));
  ok(S.torn > 10, `the storm crossing a windbreak tore up only ${S.torn} trees`);
  ok(S.air <= S.cap + 24, `${S.air} things in the air at once (cap ${S.cap}, cattle aside)`);

  ok(errors.length === 0, `page errors: ${errors.join(' | ')}`);
  await browser.close();
} finally { server.kill(); }
console.log(`\n${checks - fails.length}/${checks} checks passed`);
process.exit(fails.length ? 1 : 0);
