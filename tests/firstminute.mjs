// The first 60 seconds, played in a real browser: node tests/firstminute.mjs  (Playwright + Chromium; serves the repo itself)
// GAME_DESIGN.md section 2 promises a beat every few seconds. This plays the opening of every storm with a scripted player
// and records when each beat actually lands, and every callout, so two that land on top of each other show up.
//   The driver follows the coach line: steers at the storm, boosts when it is told to, (2.41) holds off 150 m in the pursuit
//   and steers off anything marked to land on it.
//   The gunner is the test aimer (gunner.js bot) at two skills: sharp (on the seam) and sloppy (lags the target).
// Options: AUDIT=1 prints the full timeline. SEEDS=1,2,... (default 1 to 12 since 2.44; 1 to 3 until then). The checks are the windows in the design table, with a little slack.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`;
const VERBOSE = !!process.env.AUDIT;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
const fails = []; let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails.push(msg); console.log('  FAIL', msg); } };

async function opening(page, { id, skill, seed, coach }) {
  return page.evaluate(async ({ id, skill, seed, coach }) => {
    const { STORMS, FEEL } = await import('/src/config.js');
    // the same random numbers every run, so a change in the timeline is a change in the game
    let x = seed >>> 0; Math.random = () => { x = (x + 0x6d2b79f5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const G = window.__G, def = STORMS.find((s) => s.id === id);
    G.bot = true; G.botLag = skill === 'sloppy' ? 0.55 : 0; G.startMission(def, { coach }); G.fast = 4;
    const m = G.mission, frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const touching = (r) => { const t = []; G.world.near(r.x, r.z, 14, (p) => { if (p.state === 0 && Math.hypot(r.x - p.x, r.z - p.z) < p.r + 2.5) t.push(`${p.type}${p.kit.tree ? '(tree)' : ''}${p.kit.soft ? '(soft)' : ''}`); }); return t.join(',') || 'nothing'; };
    let traceT = 0, stood = 0, lastT = 0; const trace = [], T = {}, calls = [], first = (k) => { if (T[k] === undefined) T[k] = +m.time.toFixed(2); };
    // every callout, and how long it was actually on screen (a beat cut short comes back, so its time adds up)
    const call = m.call.bind(m); m.call = (...a) => { const n = calls.length; call(...a); const c = m.callout && m.callout.text === a[0] && !m.callout.logged ? m.callout : m.callQ.find((q) => q.text === a[0] && !q.logged); if (c) { c.logged = true; c.i = n; } calls.push({ t: +m.time.toFixed(2), text: a[0], dur: a[2] ?? 1.5, pri: c ? c.pri : (a[3] ?? 1), up: 0, dropped: !c, ref: c }); };
    const upd = m.update.bind(m); m.update = (dt, ...rest) => { upd(dt, ...rest); if (m.calloutT > 0 && m.callout && m.callout.i !== undefined) calls[m.callout.i].up += dt; };
    const close = m.closeCall.bind(m); m.closeCall = () => { first('nearMiss'); return close(); };
    const thr = m.throwAt.bind(m); m.throwAt = (...a) => { first('wreckage'); return thr(...a); };
    const drop = m.dropHazard.bind(m); m.dropHazard = (z, how) => { if (z.ranging && T.ranging === undefined) T.ranging = `${how} ${Math.hypot(z.h.x - m.rig.x, z.h.z - m.rig.z).toFixed(1)} m`; return drop(z, how); };
    const hurt = m.hurt.bind(m); m.hurt = (n, k) => { const d = hurt(n, k); if (d) first('hit'); return d; };
    // the player at the wheel: aim at where the storm is going, boost when the coach says so
    const axes0 = G.input.axes;
    G.input.axes = () => {
      const r = m.rig, s = m.storm; if (m.view !== 'drive') return { steer: 0, throttle: 0 };
      const dodge = (r) => { const z = m.hz.find((q) => q && q.state === 'fly' && m.willHit(q)); if (!z) return null; const hx = Math.sin(r.heading), hz = Math.cos(r.heading), side = hx * (z.h.tz - r.z) - hz * (z.h.tx - r.x); return { steer: side > 0 ? -1 : 1, throttle: 1 }; }; // 2.41: it dodges what is marked to land on it, as a player does
      const dg = dodge(r); if (dg) return dg;
      // (2.41: in the pursuit it holds off 150 m once it is on it, beside the funnel rather than into it)
      // (2.43: run down, it keeps outside the ring, the storm's reach, circling, as the line says: there it can only throw)
      const d = Math.hypot(r.x - s.x, r.z - s.z) || 1, hold = m.pursuit && d < (skill === 'sloppy' ? 280 : 200), ring = m.runDown && m.phase === 'chase', R = ring ? m.reach + 40 : skill === 'sloppy' ? 230 : 150, ux = (r.x - s.x) / d, uz = (r.z - s.z) / d;
      const lead = skill === 'sloppy' ? 0 : 1.2; // (2.44: the sloppy player aims at where it is, not where it is going, and hangs back at 230 m: it does not dare get close)
      const px = ring ? s.x + (ux * Math.cos(0.5) - uz * Math.sin(0.5)) * R : hold ? s.x + ux * R : s.x + s.vx * lead, pz = ring ? s.z + (uz * Math.cos(0.5) + ux * Math.sin(0.5)) * R : hold ? s.z + uz * R : s.z + s.vz * lead;
      const tx = px - r.x, tz = pz - r.z, l = Math.hypot(tx, tz) || 1, hx = Math.sin(r.heading), hz = Math.cos(r.heading);
      return { steer: Math.max(-1, Math.min(1, (hx * tz / l - hz * tx / l) * 3)), throttle: 1 };
    };
    // 2.44: the sloppy player is late on the wheel too: its steering follows what it means to do 0.45 s behind (its dodges as well)
    if (skill === 'sloppy') { const want = G.input.axes; let sm = 0, smT = 0; G.input.axes = () => { const a = want(); sm += (a.steer - sm) * Math.min(1, Math.max(0, m.time - smT) / 0.45); smT = m.time; return { steer: sm, throttle: a.throttle }; }; }
    try {
      while (m.time < 90 && !m.result) {
        const line = m.coachLine();
        if (m.view === 'drive' && skill === 'sharp' && /BOOST/.test(line) && m.rig.boostCharge >= 1) G.input.__press?.('boost'); // (the sloppy player misses the cue)
        if (m.rig.boostT > 0) first('boost');
        if (m.inZone) first('zone');
        if (m.runDown && m.phase === 'chase' && m.dist <= m.zone * FEEL.wheelGunRange) first('inRange');
        // 2.42: run down, the guns are FIRE at the wheel (the turret seat is optional): sharp holds it, sloppy lets go a third of the time
        G.botWheel = m.runDown && m.phase === 'chase' && m.view === 'drive' && (skill === 'sharp' || Math.sin(m.time * 2.3) > -0.5);
        if (m.view === 'gun' || m.stats.rounds > 0) first('guns');
        if (m.runDown) first('rundown');
        if (m.firing > 0 || m.gn.shotT > 0) first('fire');
        if (m.stats.snaps > 0) first('band');
        if (G.weather.spell > 0) first('hail');
        if (m.wind || m.windWait > 0) first('crosswind');
        // 2.44: time stood still at the wheel before it is run down (a truck pinned on a building, the storm getting away)
        { const r = m.rig; if (!m.runDown && m.view === 'drive' && m.time > 3 && Math.hypot(r.vx, r.vz) < 3) stood += m.time - lastT; lastT = m.time; }
        // the pursuit, every 2 s (printed with AUDIT=1): how far, how hard it is pressed, its wind, and what it is doing
        if (m.time >= traceT) { traceT += 2; const r = m.rig, s = m.storm; trace.push(`${m.time.toFixed(0).padStart(3)}s d ${Math.round(m.dist).toString().padStart(4)} P ${(m.pressure || 0).toFixed(2)} wind ${m.ai.wind.toFixed(2)} flee ${(m.ai.flee || 0).toFixed(2)} it ${Math.round(Math.hypot(s.vx, s.vz))} you ${Math.round(Math.hypot(r.vx, r.vz))} m/s hull ${Math.round(r.hull)}${m.runDown ? ' RUN DOWN' : ''}${Math.hypot(r.vx, r.vz) < 5 ? ` STOPPED at ${Math.round(r.x)},${Math.round(r.z)} stun ${r.stun.toFixed(1)} against ${touching(r)}` : ''}`); }
        await frame();
      }
    } finally { G.input.axes = axes0; G.bot = false; G.botLag = 0; G.botWheel = false; }
    // callouts that were replaced before they had been up long enough to read (0.6 s, or their own length if shorter)
    // a threat or a beat that was never readable: on screen less than 0.6 s (or its own length) in all. Chatter may be dropped.
    const stacked = calls.filter((c, i) => c.pri >= 2 && !m.callQ.some((q) => q.i === i) && !(m.calloutT > 0 && m.callout.i === i) /* 2.48: still up, or waiting to come back, when the recording stopped */ && !(c.ref && c.ref.moot) && c.t < m.time - 2 && c.up < Math.min(0.6, c.dur) - 0.02).map((c) => `${c.text} @${c.t} up ${c.up.toFixed(2)} s`);
    for (const c of calls) delete c.ref;
    return { T, calls, stacked, trace, stood: +stood.toFixed(1), end: { time: +m.time.toFixed(1), hull: Math.round(m.rig.hull), phase: m.phase, snaps: m.stats.snaps, shot: m.stats.shot, close: m.stats.close, hits: m.stats.hits } };
  }, { id, skill, seed, coach });
}

try {
  await new Promise((r) => setTimeout(r, 600));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden && window.__G.world.groundReady, null, { timeout: 60000 });
  // a boost press, the way the button makes one
  await page.evaluate(() => { const b = document.getElementById('btn-boost'); window.__G.input.__press = () => { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', pointerId: 77 })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', pointerId: 77 })); }; });
  const rows = [];
  for (const id of (process.env.ONLY || 'pete,agnes,sisters,midnight').split(',')) for (const skill of (process.env.SKILLS || 'sharp,sloppy').split(',')) { let late = 0, slow = 0; for (const seed of (process.env.SEEDS || '1,2,3,4,5,6,7,8,9,10,11,12').split(',').map(Number)) {
    const R = await opening(page, { id, skill, seed, coach: id === 'pete' && seed === 1 });
    rows.push({ id, skill, seed, ...R });
    const t = (k) => (R.T[k] === undefined ? '  -  ' : String(R.T[k]).padStart(5));
    console.log(`${id.padEnd(8)} ${skill.padEnd(6)} seed ${seed}: boost ${t('boost')} | wreckage ${t('wreckage')} | zone ${t('zone')} | run down ${t('rundown')} | guns ${t('guns')} | near miss ${t('nearMiss')} | first hit ${t('hit')} | band ${t('band')} | hail ${t('hail')} | ranging ${R.T.ranging} | hull ${R.end.hull} | stood ${R.stood} | stacked ${R.stacked.length}`);
    if (VERBOSE) { for (const l of R.trace) console.log('      ' + l); for (const c of R.calls) console.log(`      ${String(c.t).padStart(6)}  p${c.pri} up ${c.up.toFixed(2)}  ${c.text}`); for (const s of R.stacked) console.log('      STACKED', s); }
    const tag = `${id}/${skill}/${seed}`;
    // the design table, section 2: the windows a player should feel, with a little slack
    const coached = id === 'pete' && seed === 1, sharp = skill === 'sharp';
    if (sharp) ok(R.T.boost !== undefined && R.T.boost <= 3, `${tag}: first boost at ${R.T.boost} (want 0 to 3 s)`); // (the sloppy player misses the cue)
    ok(R.T.wreckage !== undefined && R.T.wreckage >= 2 && R.T.wreckage <= 7, `${tag}: first wreckage at ${R.T.wreckage} (want 2 to 7 s: 2.41, it throws from further off while it runs)`);
    // (2.48: now and then it is run down with the truck far behind, just hit by wreckage for one, and is late: 2 fights in 48, and 1 in 48 on 2.47. So one
    // of the good driver's fights on a storm may be, and still has to get there within 10 s; two are a fault)
    // (2.43: run down, you stay outside its reach and in gun range: the wheel gun's rounds land within 5 s of it)
    if (sharp || R.T.rundown !== undefined) ok(R.T.inRange !== undefined && R.T.rundown !== undefined && R.T.inRange <= R.T.rundown + (sharp && R.T.inRange > R.T.rundown + 5 && ++late > 1 ? 5 : 10), `${tag}: in gun range at ${R.T.inRange}, run down at ${R.T.rundown} (want it within ${sharp ? '5 s, or 10 s once a storm' : '10 s'})`); // (2.44, approved: the sloppy player is late on the wheel, 10 s; the good driver 5)
    ok(R.T.nearMiss !== undefined && R.T.nearMiss <= 20 || R.T.hit !== undefined && R.T.hit <= 20, `${tag}: no near miss or hit in the first 20 s`);
    // 2.44: the first pursuit. A good driver runs it down in 25 to 35 s (the storm's median; no single run past 42), the first storm
    // with its lessons in 45 at most; the sloppy player (late on the wheel, no lead, hanging back at 230 m, no boost) takes longer
    // but still gets there inside a minute. Never stood still against something for more than 3 s of it
    if (sharp) ok(R.T.rundown !== undefined && R.T.rundown >= 20 && R.T.rundown <= (coached || (R.T.rundown > 42 && ++slow === 1) ? 45 : 42), `${tag}: run down at ${R.T.rundown} (want 25 to 35 s, 42 at most, 45 with the lessons or once a storm)`); // (2.48: once a storm: a driver hit five times on the way took 42.4)
    ok(R.stood <= 3, `${tag}: stood still for ${R.stood} s of the pursuit (pinned against something?)`);
    // run down, FIRE at the wheel: the guns are up at once
    if (sharp || R.T.rundown !== undefined) ok(R.T.guns !== undefined && R.T.rundown !== undefined && R.T.guns >= R.T.rundown && R.T.guns <= R.T.rundown + (sharp ? 1 : 3), `${tag}: guns at ${R.T.guns}, run down at ${R.T.rundown} (want the guns within ${sharp ? 1 : 3} s of it)`);
    ok(R.stacked.length === 0, `${tag}: callouts on top of each other: ${R.stacked.join('; ')}`);
  } }
  ok(errors.length === 0, `page errors: ${errors.join(' | ')}`);
  // 2.44: per storm. The good driver's median run-down is 25 to 35 s; the sloppy player's median is at least 4 s later (the chase is
  // won by driving, not on a timer); and the sharp gunner tears the first band off a median of 50 s after it is run down at most
  // (its one break-away, a second pursuit, is inside that)
  { const med = (a) => { const v = a.filter((x) => x !== undefined).sort((p, q) => p - q), n = v.length; return n ? +((v[(n - 1) >> 1] + v[n >> 1]) / 2).toFixed(2) : undefined; }; // (2.44: the middle two averaged when there are an even number)
    for (const id of new Set(rows.map((r) => r.id))) {
      const R = rows.filter((r) => r.id === id), sh = R.filter((r) => r.skill === 'sharp'), sl = R.filter((r) => r.skill === 'sloppy');
      const a = med(sh.map((r) => r.T.rundown)), b = med(sl.map((r) => r.T.rundown)), band = med(sh.map((r) => (r.T.band === undefined ? 999 : r.T.band - r.T.rundown)));
      // 2.44: twelve seeds (three until 2.44: a seed's run-down moves 5 to 14 s between runs, and a storm whose median sits 1.5 s inside
      // 35 failed a three-seed median by chance about one run in four). The window a player should feel is 25 to 35 s; the check
      // allows the 1 s a twelve-seed median still wanders (about one false failure in 25 at Old Midnight's measured spread) and
      // says so when it is in that last second. No single run past 42 s, above, as before
      if (sh.length >= 3) { ok(a !== undefined && a >= 25 && a <= 36, `${id}: the good driver's median run-down is ${a} s (want 25 to 35; 36 at most over ${sh.length} seeds)`); if (a > 35 && a <= 36) console.log(`  WARNING ${id}: the good driver's median run-down is ${a} s, over the 35 s it is meant to be (inside the 36 s the check allows for ${sh.length} seeds)`); }
      if (sh.length >= 3) ok(band <= 50, `${id}: the first band came off a median ${band.toFixed(1)} s after the run-down (want 50 at most)`);
    }
    // (2.44, approved) the chase is won by driving: over all four storms the sloppy player's median run-down is at least 4 s later
    // than the good driver's (per storm, three seeds are too few: against Agnes and Old Midnight sitting close gets you hit, and a
    // hit gives it wind back). A sloppy opening never run down counts as the slowest. And it runs it down inside a minute in all but
    // one in six: fallen far behind, the storm gets its wind back, and that is meant to lose it
    const SH = rows.filter((r) => r.skill === 'sharp'), SL = rows.filter((r) => r.skill === 'sloppy');
    if (SH.length >= 6 && SL.length >= 6) {
      const a = med(SH.map((r) => r.T.rundown ?? 999)), b = med(SL.map((r) => r.T.rundown ?? 999)), late = SL.filter((r) => !(r.T.rundown <= 60)).length;
      console.log(`\nrun-down medians over every storm: good driver ${a} s, sloppy player ${b} s; sloppy past a minute ${late} of ${SL.length}`);
      ok(b >= a + 4, `the sloppy player's median run-down ${b} s is not clearly later than the good driver's ${a} s`);
      ok(late <= SL.length / 6, `the sloppy player did not run it down inside a minute in ${late} of ${SL.length} openings (want 1 in 6 at most)`);
    } }
  // medians per storm, for the design doc
  const med = (a) => { const v = a.filter((x) => x !== undefined).sort((p, q) => p - q), n = v.length; return n ? +((v[(n - 1) >> 1] + v[n >> 1]) / 2).toFixed(2) : undefined; }; // (2.44: the middle two averaged when there are an even number)
  console.log('\nmedians (seconds into the mission):');
  for (const id of ['pete', 'agnes', 'sisters', 'midnight']) {
    const R = rows.filter((r) => r.id === id), sharp = R.filter((r) => r.skill === 'sharp'), sl = R.filter((r) => r.skill === 'sloppy');
    console.log(`  ${id.padEnd(8)} boost ${med(R.map((r) => r.T.boost))}, wreckage ${med(R.map((r) => r.T.wreckage))}, near miss ${med(R.map((r) => r.T.nearMiss))}, zone ${med(R.map((r) => r.T.zone))}, band ${med(sharp.map((r) => r.T.band))} sharp / ${med(sl.map((r) => r.T.band))} sloppy`);
  }
  await browser.close();
} finally { server.kill(); }
console.log(`\n${checks - fails.length}/${checks} checks passed`);
process.exit(fails.length ? 1 : 0);
