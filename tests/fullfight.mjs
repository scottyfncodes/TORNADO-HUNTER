// Whole fights, start to finish, in a browser: node tests/fullfight.mjs   (Playwright + Chromium; serves the repo itself)
// A scripted player drives the chase (steers at the storm, boosts when told), the test aimer (gunner.js bot) works the
// turret at two skills, the bus is driven to the ring and DOROTHY deployed, the harpoon and the kill shot fired on a lock.
// Gunners: sharp (never off the seam); thumb (fitted to fights played through real touch input on the live 2.10 build:
// sights 3.5 degrees off what they track, 0.4 s to swing onto a new target, off the trigger some of the time, rockets for
// armour: Pete in about 70 s at 70% accuracy, as those fights were); novice (rougher: 5 degrees, 0.5 s, and never touches
// the rockets; it shoots almost no wreckage down, so it measures what the storm does to a player who only works the seam);
// sloppy (the 2.7 model: sights wander 12 m; kept for comparison). AIM=deg,delay,rest overrides thumb and novice;
// TUNE=name:value,... overrides FEEL numbers for the run.
// The driver follows the coach line, runs from the debris wall and (2.41) steers off anything marked to land on it; (2.44) circles
// outside its reach with FIRE held when it is run down, drives into each anchor post in RESTRAIN and harpoons on the opening, and
// backs out of anything it is nosed into. (2.44) Each fight ends won, wrecked, slow (still getting somewhere at BUDGET s, default 480:
// reported, not failed) or stuck (a watchdog: nothing changes for 60 s, or the truck stands still for 15 s of a minute in the
// chase: failed). STALL=1 lifts the driver's foot, to see the watchdog catch it. AUDIT=1 prints a line every 5 s of each fight (and where the truck was if it crawled). SKILLS=sharp,novice ONLY=pete pick.
// DRIVERS=chase,herd (2.40) plays each fight twice, once at the storm and once herding it off the town it is going for, and checks
// the herder prevents more of its damage.
// It prints what the results screen would: time, hull, accuracy, crits, near misses, the grade and its hint, and the share
// rows. GRADE in config.js is calibrated from this; the checks keep the grades in order (sharp above sloppy).
// RIGS=mule,bulldog,whippet plays each fight on each rig, same seeds (default the Mule alone), and checks the crit share the grade
// reads does not depend on the gun's rate of fire. RUNS=n seeds per storm and skill (default 8 since 2.44; 2 until then). DAILY=YYYY-MM-DD plays that day's Daily Storm twice and compares.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`;
const DRIVERS = (process.env.DRIVERS || 'chase').split(','); // 2.40: chase (at the storm, as ever), herd (between it and its town at the wheel), herd+ (and off the turret to do it)
const RIGS = (process.env.RIGS || 'mule').split(','), RUNS = +(process.env.RUNS || 8), BUDGET = +(process.env.BUDGET || 480), SKILLS = (process.env.SKILLS || 'sharp,thumb,novice').split(','), FAST = +(process.env.FAST || 6);
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
const AIM = { thumb: { deg: 3.5, delay: 0.4, rest: -0.7 }, novice: { deg: 5, delay: 0.5, rest: -0.6 } }; // degrees off, seconds to swing onto a new target, how often it is off the trigger (-1 never, 1 always)
if (process.env.AIM) { const [deg, delay, rest] = process.env.AIM.split(',').map(Number); AIM.thumb = AIM.novice = { deg, delay, rest }; }
const TUNE = Object.fromEntries((process.env.TUNE || '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split(':'); return [k, +v]; })); // TUNE=gunnerMercy:4,wreckHpBig:110 tries FEEL numbers without editing config.js
const CRIT_SPREAD = 1.5; // the most one rig's mean crit share may be over another's, the same gunner on the same seeds (measured up to 1.4 on two seeds: the guns spray differently, the Bulldog most; the count it replaced ran 2.5 to 3 times)
const fails = []; let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails.push(msg); console.log('  FAIL', msg); } };

export async function fight(page, { id, skill, seed, daily, rig = 'mule', fast = FAST, driver = 'chase', budget = BUDGET }) {
  return page.evaluate(async ({ id, skill, seed, daily, rig, fast, AIM, TUNE, driver, budget, STALL }) => {
    const { STORMS, FEEL } = await import('/src/config.js'); const { grade } = await import('/src/grade.js'); Object.assign(FEEL, TUNE); window.__G.save.s.loadout.rig = rig;
    let x = seed >>> 0; const R = Math.random; Math.random = () => { x = (x + 0x6d2b79f5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const G = window.__G, frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    G.bot = true; G.botLag = skill === 'sloppy' ? 0.55 : 0; G.botAim = AIM[skill] || null; G.botGunOnly = skill === 'novice'; G.tetherSeed = undefined; G.setpiece = 'never'; // (set pieces are their own test)
    if (daily) G.startDaily('practice', daily); else G.startMission(STORMS.find((s) => s.id === id));
    G.fast = fast; const m = G.mission, s = m.storm, trail = { jukes: [], attacks: [] };
    const jr = m.rj, ra = m.ra; m.rj = () => { const v = jr(); trail.jukes.push(+v.toFixed(6)); return v; }; m.ra = () => { const v = ra(); trail.attacks.push(+v.toFixed(6)); return v; };
    // 2.40, DRIVERS=herd: the herder reads the storm plate's path, and whenever it has the wheel (the approach, between bands) and a
    // town is next, it drives to a point 150 m out from the storm toward that town. herd+ also leaves the turret when the coach line
    // says a town is next, to head it off, and takes the turret back once it is between them (position bought with time on the gun)
    const herdPoint = () => { const f = m.ai.focus; if (!f || f.kind !== 'town' || (m.phase !== 'chase' && m.phase !== 'surge')) return null; const l = Math.hypot(f.x - s.x, f.z - s.z) || 1; return l > 900 ? null : [s.x + (f.x - s.x) / l * 150, s.z + (f.z - s.z) / l * 150]; };
    const dodge = (r) => { const z = m.hz.find((q) => q && q.state === 'fly' && m.willHit(q)); if (!z) return null; const hx = Math.sin(r.heading), hz = Math.cos(r.heading), side = hx * (z.h.tz - r.z) - hz * (z.h.tx - r.x); return { steer: side > 0 ? -1 : 1, throttle: 1 }; }; // 2.41: it dodges what is marked to land on it, as a player does
    const axes0 = G.input.axes, steer = (r, tx, tz) => { const dx = tx - r.x, dz = tz - r.z, l = Math.hypot(dx, dz) || 1, hx = Math.sin(r.heading), hz = Math.cos(r.heading); return Math.max(-1, Math.min(1, (hx * dz / l - hz * dx / l) * 3)); };
    // 2.44: nosed into something it cannot slide off (a notch between two buildings: the throttle holds it there and the wheel
    // does nothing without speed), it backs out with the wheel the other way, as a player does (pull back on the stick, S)
    let pinT = 0, backT = 0, lastAx = 0;
    const unpin = (r, a) => {
      const dt = Math.max(0, m.time - lastAx); lastAx = m.time;
      if (backT > 0) { backT -= dt; return { steer: -Math.sign(a.steer || 1), throttle: -1 }; }
      pinT = a.throttle > 0 && Math.abs(r.speed) < 3 && Math.hypot(r.vx, r.vz) < 12 ? pinT + dt : 0;
      if (pinT > 1.2) { pinT = 0; backT = 1.1; } return a;
    };
    G.input.axes = () => { const a = drive(); if (STALL) return { steer: 0, throttle: 0 }; return m.view === 'drive' && !(m.phase === 'rip' && m.home) ? unpin(m.rig, a) : a; };
    const drive = () => {
      const r = m.rig; if (m.view !== 'drive') return { steer: 0, throttle: 0 };
      if (m.phase === 'rip' && m.home) { const d = m.ringDist - m.dropR; return { steer: steer(r, s.ax, s.az), throttle: d > 30 ? 1 : 0.55 }; }
      if (m.surge) return { steer: steer(r, r.x + (r.x - m.surge.x), r.z + (r.z - m.surge.z)), throttle: 1 }; // OUTRUN THE WALL
      const dg = dodge(r); if (dg) return dg;
      const h = driver.startsWith('herd') && herdPoint(); if (h) return { steer: steer(r, h[0], h[1]), throttle: 1 }; // 2.40: between it and the town it is going for
      // 2.44, RESTRAIN (2.42): to the nearest post, as the coach line says, and stop in it (until 2.44 this harness drove at the storm and the window ran out)
      if (m.phase === 'stagger') { const np = m.nearestPost(); if (np) return { steer: steer(r, np.p.x, np.p.z), throttle: np.d < FEEL.anchorR * 0.5 ? -0.4 : np.d < 60 ? 0.45 : 1 }; }
      const d = Math.hypot(r.x - s.x, r.z - s.z) || 1;
      // 2.43: run down, it circles just outside the ring (the storm's reach), as the line says: there it can only throw
      if (m.runDown && m.phase === 'chase') { const R = m.reach + 40, ux = (r.x - s.x) / d, uz = (r.z - s.z) / d; return { steer: steer(r, s.x + (ux * Math.cos(0.5) - uz * Math.sin(0.5)) * R, s.z + (uz * Math.cos(0.5) + ux * Math.sin(0.5)) * R), throttle: 1 }; }
      if (m.pursuit && d < 200) return { steer: steer(r, s.x + (r.x - s.x) / d * 150, s.z + (r.z - s.z) / d * 150), throttle: 1 }; // 2.41: on it in the pursuit, 150 m off, not into the funnel
      return { steer: steer(r, s.x + s.vx * 1.2, s.z + s.vz * 1.2), throttle: 1 };
    };
    let openFor = 0, lastT = m.time, nextLog = 0, slowT = 0, slowAt = m.time, dumped = false; const log = [];
    // 2.44: the watchdog. A fight that is getting somewhere is given the budget; one that is not is stopped as stuck, whatever the
    // clock says: the storm's state (phase, band, its strength, posts held, its wind) unchanged for 60 s, or the truck stood still
    // (under 3 m/s) for more than 15 s of the last 60 in the chase (not in RESTRAIN, where it stops in each post on purpose)
    const sig = () => `${m.phase}|${m.stage}|${Math.round(m.hp)}|${s.bandsLeft}|${m.posts.filter((p) => p.done).length}|${m.runDown}|${Math.round(m.ai.wind * 20)}`;
    let lastSig = sig(), sigAt = m.time, stuck = null, wdAt = m.time; const still = [];
    try {
      while (!m.result && !stuck && m.time < budget) {
        { const now = m.time, dt = Math.max(0, now - wdAt), r = m.rig; wdAt = now; const k = sig(); if (k !== lastSig) { lastSig = k; sigAt = now; }
          if (m.phase === 'chase' && Math.hypot(r.vx, r.vz) < 3) still.push([now, dt]); while (still.length && still[0][0] < now - 60) still.shift();
          const stood = still.reduce((a, q) => a + q[1], 0);
          if (now - sigAt > 60) stuck = `no progress for 60 s (${lastSig})`; else if (stood > 15) stuck = `stood still ${stood.toFixed(1)} s of the last 60 in the chase at ${Math.round(r.x)},${Math.round(r.z)}`; }
        if (m.view === 'drive' && /BOOST/.test(m.coachLine()) && m.rig.boostCharge >= 1 && m.rig.boost()) G.audio.boost();
        if (m.phase === 'rip' && m.dropped && m.deploySweet()) m.act(); // 2.29: DEPLOY on the needle's green
        // 2.44, RESTRAIN: in a post, HARPOON when its arm comes down (sharp at once, the others after their swing time)
        openFor = m.phase === 'stagger' && m.guard === 'open' && m.atPost() ? openFor + (m.time - lastT) : 0; lastT = m.time;
        if (m.phase === 'stagger' && !m.harpoonFly && openFor > (AIM[skill] ? AIM[skill].delay : 0.05)) m.act();
        // 2.42: run down, FIRE at the wheel (the turret seat is optional): sharp holds it throughout, the others are off it some of the time
        G.botWheel = m.runDown && m.phase === 'chase' && m.view === 'drive' && (skill === 'sharp' || Math.sin(m.time * 2.3) > (skill === 'novice' ? 0 : -0.5));
        if (driver === 'herd+' && m.phase === 'chase' && !m.result) {
          if (m.view === 'gun' && !m.gn.mount && m.threatened() && m.time - m.seatT > 3) m.leaveGun(true);
          else if (m.view === 'drive' && m.inZone && !m.threatened() && m.autoHold <= 0 && m.time - m.seatT > 1.5) m.act();
        }
        { const r = m.rig, v = Math.hypot(r.vx, r.vz); slowT = v < 12 && m.view === 'drive' && m.phase === 'chase' ? slowT + (m.time - slowAt) : 0; slowAt = m.time;
          if (slowT > 5 && !dumped) { dumped = true; const near = []; G.world.near(r.x, r.z, 30, (o) => { near.push(`${o.type || o.kind || '?'}@${Math.round(Math.hypot(o.x - r.x, o.z - r.z))}m r${o.r} st${o.state}`); });
            log.push(`  STUCK ${m.time.toFixed(1)}: v ${v.toFixed(1)} forward ${r.speed.toFixed(1)} heading ${r.heading.toFixed(2)} surf ${r.surface} thr ${r.throttle} steer ${r.steerIn} grab ${!!m.grab} stun ${r.stun.toFixed(1)} near ${near.join(' ') || '-'}`); } }
        if (m.time >= nextLog) { nextLog += 5; const r = m.rig; log.push(`${m.time.toFixed(0).padStart(4)} ${m.phase.padEnd(7)} stage ${m.stage} hp ${Math.round(m.hp)} wind ${m.ai.wind.toFixed(2)}${m.runDown ? ' RUNDOWN' : ''}${m.pursuit ? ' pursuit' : ''} d ${Math.round(m.dist)} hull ${Math.round(m.rig.hull)} v ${Math.round(Math.hypot(r.vx, r.vz))} at ${Math.round(r.x)},${Math.round(r.z)} surf ${r.surface} air ${r.air > 0 ? 1 : 0} stun ${r.stun > 0 ? r.stun.toFixed(1) : 0} axes ${(() => { const a = G.input.axes(); return a.steer.toFixed(1) + '/' + a.throttle.toFixed(1); })()} ${m.view}${m.phase === 'stagger' ? ` posts ${m.anchors.length}/${m.posts.length} guard ${m.guard} left ${m.staggerT.toFixed(0)}` : ''}`); }
        await frame();
      }
      for (let i = 0; i < 4; i++) await frame();
    } finally { G.input.axes = axes0; G.bot = false; G.botWheel = false; G.botLag = 0; G.botAim = null; G.botGunOnly = false; G.setpiece = undefined; G.fast = 1; Math.random = R; }
    const res = m.result; if (!res) return { outcome: stuck ? 'stuck' : 'slow', why: stuck || `still going at the ${budget} s budget`, phase: m.phase, stage: m.stage, hp: Math.round(m.hp), time: +m.time.toFixed(1), log };
    const g = grade(res), st = res.stats;
    return { outcome: res.won ? 'won' : 'wrecked', log, driver, saved: res.hunt ? +res.hunt.share.toFixed(3) : null, potential: res.hunt && Math.round(res.hunt.potential), actual: res.hunt && Math.round(res.hunt.actual), turned: st.turned || 0, won: res.won, data: res.data, hits: st.hits, shot: st.shot, time: +res.time.toFixed(1), hull: Math.round(res.hull), hullMax: res.hullMax, acc: st.rounds ? +(st.fired / st.rounds).toFixed(2) : 0, rounds: st.rounds, crits: st.crits, crit: st.rounds ? +(st.crits / st.rounds).toFixed(3) : 0, close: st.close, letter: g.letter, score: g.score, hint: g.hint, rows: res.rows, storm: res.storm.id, trail: { jukes: trail.jukes.slice(0, 12), attacks: trail.attacks.slice(0, 24) } };
  }, { id, skill, seed, daily, rig, fast, AIM, TUNE, driver, budget, STALL: !!process.env.STALL });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await new Promise((r) => setTimeout(r, 600));
    const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden && window.__G.world.groundReady, null, { timeout: 60000 });
    const rows = [];
    for (const id of (process.env.ONLY || 'pete,agnes,sisters,midnight').split(',')) for (const skill of SKILLS) for (const rig of RIGS) for (let seed = 1; seed <= RUNS; seed++) for (const driver of DRIVERS) {
      const F = await fight(page, { id, skill, seed, rig, driver }); rows.push({ id, skill, rig, seed, ...F });
      if (F.outcome === 'stuck' || F.outcome === 'slow') { console.log(`${id.padEnd(8)} ${skill.padEnd(6)} ${RIGS.length > 1 ? rig.padEnd(8) : ''}${DRIVERS.length > 1 ? driver.padEnd(6) : ''}${seed}: ${F.outcome === 'stuck' ? 'STUCK' : 'SLOW (unfinished)'} at ${F.time} s in ${F.phase}, band ${F.stage + 1}, strength ${F.hp}: ${F.why}`); if (process.env.AUDIT && F.log) console.log(F.log.map((l) => '    ' + l).join('\n')); ok(F.outcome !== 'stuck', `${id}/${skill}/${seed}: stuck (${F.why})`); continue; }
      const r = F.rows ? Object.entries(F.rows).map(([k, v]) => `${k} ${v.join('')}`).join(' ') : '';
      console.log(`${id.padEnd(8)} ${skill.padEnd(6)} ${RIGS.length > 1 ? rig.padEnd(8) : ''}${DRIVERS.length > 1 ? driver.padEnd(6) : ''}${seed}: ${F.won ? 'won  ' : 'WRECK'} saved ${F.saved === null ? '-' : Math.round(F.saved * 100) + '%'} (${F.turned} turned) ${String(F.time).padStart(6)} s  hull ${String(F.hull).padStart(3)}/${F.hullMax}  acc ${F.acc}  crits ${String(F.crits).padStart(4)} (${Math.round(F.crit * 100)}%)  close ${F.close}  hits ${F.hits} shot ${F.shot}  data ${F.data}  -> ${F.letter || '-'} (${F.score})  "${F.hint}"  ${r}`);
      if (process.env.AUDIT && F.log) console.log(F.log.map((l) => '    ' + l).join('\n'));
    }
    // the table the tuning is read from: wins, and the median hull left in a win, per storm and gunner
    console.log('');
    for (const id of ['pete', 'agnes', 'sisters', 'midnight']) for (const k of SKILLS) { const R = rows.filter((r) => r.id === id && r.skill === k); if (!R.length) continue; const W = R.filter((r) => r.won), h = W.map((r) => r.hull).sort((a, b) => a - b), t = W.map((r) => r.time).sort((a, b) => a - b); const n = (o) => R.filter((r) => r.outcome === o).length; console.log(`  ${id.padEnd(8)} ${k.padEnd(6)} won ${W.length}/${R.length} (wrecked ${n('wrecked')}, slow ${n('slow')}, stuck ${n('stuck')})  median hull ${h.length ? h[h.length >> 1] : '-'}  median time ${t.length ? t[t.length >> 1] : '-'}  grades ${R.map((r) => r.letter || 'x').join('')}  hits ${R.map((r) => r.hits).join(',')}`); }
    // 2.44: what a better gunner does, checked where it shows. The same seeds for both, both won: a pair. A sharp gunner kills
    // faster than a thumb, storm by storm (30 of 33 pairs over the 2.44 runs, by 41 s on average). Its grade is higher across the
    // four storms together, but not storm by storm: on Agnes and the Sisters damage prevented (0.4 of the grade) swings 25 points a
    // pair with the route the storm takes past a town, and the gap is 4 points, so a storm's own order is right in 2 of 3 two-seed
    // runs and 9 of 10 at 24. Each storm's order is printed, and flagged when sharp is ahead in a quarter of its pairs or fewer.
    // (Until 2.44: each storm's mean grade, two seeds, sharp above thumb, as a check.)
    const low = SKILLS.find((k) => k !== 'sharp'), mean = (a) => a.reduce((p, q) => p + q, 0) / (a.length || 1);
    if (low && SKILLS.includes('sharp')) {
      const pairs = (id) => rows.filter((r) => r.id === id && r.skill === 'sharp' && r.won).map((a) => [a, rows.find((b) => b.id === id && b.skill === low && b.seed === a.seed && b.rig === a.rig && b.driver === a.driver && b.won)]).filter(([, b]) => b);
      const all = [];
      for (const id of ['pete', 'agnes', 'sisters', 'midnight']) {
        const P = pairs(id); if (!P.length) continue; all.push(...P);
        const dt = P.map(([a, b]) => a.time - b.time), ds = P.map(([a, b]) => a.score - b.score), ahead = ds.filter((d) => d > 0).length, flag = ahead <= Math.floor(P.length / 4);
        console.log(`  ${id.padEnd(8)} sharp vs ${low}, ${P.length} pairs: kill time ${mean(dt) >= 0 ? '+' : ''}${mean(dt).toFixed(1)} s (faster in ${dt.filter((d) => d < 0).length})  grade ${mean(ds) >= 0 ? '+' : ''}${mean(ds).toFixed(1)} (ahead in ${ahead}: ${ds.map((d) => (d > 0 ? '+' : '') + d).join(' ')})${flag ? '  FLAG: ahead in a quarter of its pairs or fewer' : ''}`);
        if (P.length >= 2) ok(mean(dt) < 0, `${id}: a sharp gunner does not kill faster than a ${low} one (mean ${mean(dt).toFixed(1)} s over ${P.length} pairs)`);
      }
      const d = all.map(([a, b]) => a.score - b.score);
      if (all.length >= 2) { console.log(`  all four  sharp vs ${low}, ${all.length} pairs: grade ${mean(d) >= 0 ? '+' : ''}${mean(d).toFixed(1)} (ahead in ${d.filter((x) => x > 0).length})`); ok(mean(d) > 0, `a sharp gunner does not grade above a ${low} one across the storms (${mean(d).toFixed(1)} over ${all.length} pairs)`); }
    }
    // 2.40: the same fights, chased and herded: getting between the storm and the town it is going for prevents more of its damage
    if (DRIVERS.length > 1) {
      const share = (d, id) => { const R = rows.filter((r) => r.driver === d && r.saved !== null && (!id || r.id === id)); return R.reduce((a, r) => a + r.saved, 0) / (R.length || 1); };
      for (const id of [...new Set(rows.map((r) => r.id)), null]) console.log(`  damage prevented, mean share${id ? ' ' + id.padEnd(8) : ' all     '}: ${DRIVERS.map((d) => `${d} ${(share(d, id) * 100).toFixed(0)}%`).join('  ')}`);
      if (DRIVERS.includes('herd') && DRIVERS.includes('chase')) ok(share('herd') > share('chase'), `herding at the wheel prevented no more than chasing (${(share('herd') * 100).toFixed(0)}% against ${(share('chase') * 100).toFixed(0)}%)`);
    }
    // the same gunner on every rig: the crit share the grade reads comes out about the same, where the count it read until 2.13
    // ran about 1.4 times the Mule's on the Bulldog and half of it on the Whippet
    if (RIGS.length > 1) for (const id of ['pete', 'agnes', 'sisters', 'midnight']) for (const k of SKILLS) {
      const mean = (rig, f) => { const R = rows.filter((r) => r.id === id && r.skill === k && r.rig === rig && r.rounds); return R.length ? R.reduce((p, r) => p + f(r), 0) / R.length : null; };
      const share = RIGS.map((g) => mean(g, (r) => r.crit)), count = RIGS.map((g) => mean(g, (r) => r.crits)); if (share.some((v) => v === null)) continue;
      console.log(`${id.padEnd(8)} ${k.padEnd(6)} crit share ${RIGS.map((g, i) => `${g} ${(share[i] * 100).toFixed(1)}%`).join('  ')}   (count ${RIGS.map((g, i) => `${g} ${Math.round(count[i])}`).join('  ')})`);
      ok(Math.max(...share) / Math.max(1e-6, Math.min(...share)) < CRIT_SPREAD, `${id}/${k}: the crit share depends on the rig (${share.map((v) => (v * 100).toFixed(1) + '%').join(' / ')})`);
    }
    if (process.env.DAILY) { // the same day, twice, with different frame-rate noise in between: the same storm, the same decisions
      const a = await fight(page, { daily: process.env.DAILY, seed: 1, skill: 'sharp' }), b = await fight(page, { daily: process.env.DAILY, seed: 2, skill: 'sloppy' });
      console.log('daily', process.env.DAILY, a.storm, b.storm, JSON.stringify(a.trail.jukes.slice(0, 5)), JSON.stringify(b.trail.jukes.slice(0, 5)));
    }
    ok(errors.length === 0, `page errors: ${errors.join(' | ')}`);
    await browser.close();
  } finally { server.kill(); }
  console.log(`\n${checks - fails.length}/${checks} checks passed`);
  process.exit(fails.length ? 1 : 0);
}
