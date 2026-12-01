// Reads tests/playtest/play.mjs output (developer tool, not in CI).
//   node tests/playtest/analyse.mjs run.json [run2.json ...]        the report: pacing, the game's own work, what precedes hitches
//   node tests/playtest/analyse.mjs --summary run.json               the summary as JSON (what baseline files keep)
//   node tests/playtest/analyse.mjs --compare before.json after.json  before and after, side by side (raw runs or summaries)
//   node tests/playtest/analyse.mjs --baseline lifecycle.json play-a.json [play-b.json]   a baseline file (stdout)
// Two kinds of hitch, each against the median of the 60 frames around it:
//   work:     the game's own work on the main thread over 2x it and at least 4 ms over: the game's code, on any device
//   interval: the frame interval over 1.5x it (what a player sees; here mostly the software GPU, so read it with care)
// A work spike is laid to its own frame; an interval hitch to the frame before it (that frame's work shows in the interval that
// ends at the next timestamp). Lift: how much likelier an event is with a hitch than on any frame (x1: unrelated).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const COLS = ['ms', 'cpu', 'sim', 'world', 'sky', 'capture', 'render', 'calls', 'ktris', 'cap', 'shader', 'alloc', 'upKB', 'ring', 'thrown', 'bolt', 'gcMB', 'heapMB', 't', 'phase', 'view', 'cine', 'hail', 'sp', 'fly', 'layout', 'callers'];
const I = Object.fromEntries(COLS.map((c, i) => [c, i]));
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1] || 0; };
const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))] || 0; };
const rolling = (v, W = 60) => v.map((_, i) => med(v.slice(Math.max(0, i - W / 2), i + W / 2)));
const r1 = (v) => +v.toFixed(1), r2 = (v) => +v.toFixed(2);

function events(r, codes) {
  const e = [];
  if (r[I.cap]) e.push('reflection capture'); if (r[I.shader]) e.push('shader linked'); if (r[I.alloc]) e.push('mesh/texture created'); if (r[I.upKB] >= 64) e.push('upload >= 64 KB');
  if (r[I.ring]) e.push('near trees rebuilt'); if (r[I.thrown]) e.push('prop thrown'); if (r[I.bolt]) e.push('lightning strike'); if (r[I.gcMB]) e.push('GC (heap fell)');
  if (r[I.cine]) e.push('cinematic'); if (r[I.hail]) e.push('hail'); const sp = codes[r[I.sp]]; if (sp && /creak|fall/.test(sp)) e.push('set piece falling');
  e.push('seat ' + (codes[r[I.view]] || '').replace('v:', '')); e.push('phase ' + codes[r[I.phase]]);
  return e;
}

export function summarise(all) {
  const meta = all.find((x) => x.env) || {}, fights = all.filter((x) => x.rows);
  const tally = { interval: {}, work: {} }, base = {}, n = { frames: 0, interval: 0, work: 0 }, worst = [], parts = { cpu: [], sim: [], world: [], sky: [], capture: [], render: [] }, callers = {};
  const perFight = []; let gameTime = 0, gcs = 0, layoutMax = 0; const up = [];
  for (const f of fights) {
    const R = f.rows, ms = R.map((r) => r[I.ms]), cpu = R.map((r) => r[I.cpu]), mMs = rolling(ms), mCpu = rolling(cpu); let iv = 0, wk = 0;
    for (let i = 1; i < R.length; i++) {
      const prevE = events(R[i - 1], f.codes), ownE = events(R[i], f.codes); n.frames++;
      if (R[i][I.phase] !== R[i - 1][I.phase] || R[i][I.view] !== R[i - 1][I.view]) ownE.push('phase/seat change');
      for (const e of ownE) base[e] = (base[e] || 0) + 1;
      if (ms[i] > mMs[i] * 1.5) { iv++; for (const e of prevE) tally.interval[e] = (tally.interval[e] || 0) + 1; }
      if (cpu[i] > mCpu[i] * 2 && cpu[i] > mCpu[i] + 4) { wk++; for (const e of ownE) tally.work[e] = (tally.work[e] || 0) + 1;
        worst.push({ fight: `${f.id}${f.sp ? '+' + f.sp : ''}#${f.seed}`, t: R[i][I.t], ms: cpu[i], usual: r1(mCpu[i]), parts: { sim: R[i][I.sim], world: R[i][I.world], sky: R[i][I.sky], capture: R[i][I.capture], render: R[i][I.render] }, callers: R[i][I.callers] || null, ev: ownE.filter((e) => !/^seat|^phase /.test(e)), phase: f.codes[R[i][I.phase]], seat: (f.codes[R[i][I.view]] || '').replace('v:', '') }); }
      for (const k of Object.keys(parts)) parts[k].push(R[i][I[k]]);
      if (R[i][I.gcMB]) gcs++; up.push(R[i][I.upKB]); if (R[i][I.layout] > layoutMax) layoutMax = R[i][I.layout];
      const c = R[i][I.callers]; if (c) for (const k in c) (callers[k] = callers[k] || []).push(c[k]);
    }
    n.interval += iv; n.work += wk; gameTime += f.time;
    const heap = R.map((r) => r[I.heapMB]);
    perFight.push({ fight: `${f.id}${f.sp ? '+' + f.sp : ''}#${f.seed}`, won: f.won, time: f.time, frames: R.length, workP50: r1(med(cpu)), workP99: r1(q(cpu, 0.99)), workMax: r1(Math.max(...cpu)), spikes: wk, hitches: iv, heapLow: Math.min(...heap), heapHigh: Math.max(...heap), shadersInPlay: f.progs.length, meshesAfter: f.after.geo - f.before.geo });
  }
  const lift = (kind) => Object.entries(tally[kind]).map(([e, c]) => ({ event: e, ofHitches: r2(c / Math.max(1, n[kind])), ofFrames: r2((base[e] || 0) / n.frames), lift: r1((c / Math.max(1, n[kind])) / Math.max(1e-4, (base[e] || 0) / n.frames)) })).filter((x) => x.ofHitches >= 0.03).sort((a, b) => b.lift - a.lift);
  const pct = (a) => ({ p50: r2(med(a)), p95: r2(q(a, 0.95)), p99: r2(q(a, 0.99)), max: r1(Math.max(0, ...a)) });
  const later = perFight.slice(1).filter((f) => !/\+/.test(f.fight));
  return {
    commit: meta.commit || 'unknown', date: meta.date || null, env: meta.env || null, throttle: meta.throttle || 1, scale: meta.scale || null, errors: (meta.errors || []).length,
    fights: fights.length, frames: n.frames, gameMinutes: r1(gameTime / 60),
    work: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, pct(v)])),
    workCallers: Object.fromEntries(Object.entries(callers).map(([k, v]) => [k, pct(v)])),
    spikesPct: r2(n.work / n.frames * 100), intervalHitchesPct: r2(n.interval / n.frames * 100),
    gcPerMinuteOfFrames: r1(gcs / n.frames * 3600), uploadKBp50: med(up), layoutMaxMs: layoutMax,
    shadersInPlayPerFight: r2(fights.reduce((a, f) => a + f.progs.length, 0) / Math.max(1, fights.length)),
    meshesLeftPerLaterFight: later.length ? r1(med(later.map((f) => f.meshesAfter))) : null,
    heapLowPerFightMB: perFight.length > 2 ? r2((perFight[perFight.length - 1].heapLow - perFight[0].heapLow) / (perFight.length - 1)) : null,
    liftWork: lift('work'), liftInterval: lift('interval'), perFight, worst: worst.sort((a, b) => b.ms - a.ms).slice(0, 15),
  };
}

function report(S, file) {
  console.log(`\n##### ${file}: build ${S.commit}, ${S.env ? `${S.env.px.join('x')} px` : ''}, CPU throttle x${S.throttle}, ${S.fights} fights, ${S.gameMinutes} min of game time, ${S.frames} frames, page errors ${S.errors}`);
  for (const f of S.perFight) console.log(`  ${f.fight.padEnd(15)} ${f.won ? 'won ' : 'lost'} ${String(f.time).padStart(5)} s · work p50 ${f.workP50} p99 ${f.workP99} max ${f.workMax} ms, ${f.spikes} spikes, ${f.hitches} interval hitches · heap ${f.heapLow}-${f.heapHigh} MB · shaders in play ${f.shadersInPlay} · meshes left ${f.meshesAfter >= 0 ? '+' : ''}${f.meshesAfter}`);
  const P = (o) => Object.entries(o).map(([k, v]) => `${k} p50 ${v.p50} p95 ${v.p95} p99 ${v.p99} max ${v.max}`).join('\n    ');
  console.log(`\n  the game's own work a frame, ms:\n    ${P(S.work)}`); if (Object.keys(S.workCallers).length) console.log(`  inside 'world':\n    ${P(S.workCallers)}`);
  console.log(`\n  work spikes ${S.spikesPct}% of frames, interval hitches ${S.intervalHitchesPct}% · GC frames ${S.gcPerMinuteOfFrames} a minute of frames · upload p50 ${S.uploadKBp50} KB · layout reads at most ${S.layoutMaxMs} ms · shaders linked in play ${S.shadersInPlayPerFight} a fight · meshes left ${S.meshesLeftPerLaterFight} a later fight · heap floor ${S.heapLowPerFightMB} MB a fight`);
  for (const [k, L] of [['work spikes', S.liftWork], ['interval hitches', S.liftInterval]]) { console.log(`\n  ${k}, with or before them (share of them, share of all frames, lift):`); for (const x of L) console.log(`    ${x.event.padEnd(24)} ${String(Math.round(x.ofHitches * 100)).padStart(3)}%  ${String(Math.round(x.ofFrames * 100)).padStart(3)}%  x${x.lift}`); }
  console.log('\n  the worst frames of the game\'s own work:'); for (const w of S.worst) console.log(`    ${w.fight.padEnd(14)} t=${String(w.t).padStart(6)} ${w.ms.toFixed(1).padStart(6)} ms (usual ${w.usual}) ${JSON.stringify(w.parts)}${w.callers ? ' ' + JSON.stringify(w.callers) : ''} ${w.phase}/${w.seat} · ${w.ev.join(', ')}`);
}

// noise: when the before side is a baseline file with two runs, how far its own runs differ on each number; a difference no larger
// than that (plus a hair) is called noise, not better or worse
function compare(A, B, A2 = null) {
  const get = (S, name) => S && S.__vals ? S.__vals[name] : undefined; const vals = {};
  const row = (name, a, b, better = 'lower') => { const d = typeof a === 'number' && typeof b === 'number' ? b - a : null, a2 = A2 ? vals[name] : undefined, band = typeof a2 === 'number' ? Math.abs(a2 - a) : null;
    const verdict = d === null || Math.abs(d) < 1e-9 ? '' : band !== null && Math.abs(d) <= band + 0.05 ? '  noise (2.38 varied by ' + r2(band) + ')' : (d < 0) === (better === 'lower') ? '  better' : '  worse';
    console.log(`  ${name.padEnd(34)} ${String(a).padStart(9)} ${String(b).padStart(9)}  ${d === null ? '' : (d > 0 ? '+' : '') + r2(d)}${verdict}`); };
  if (A2) { const keep = (name, v) => { vals[name] = v; }; const R = (name, a) => keep(name, a); for (const k of ['cpu', 'sim', 'world', 'capture', 'render']) for (const p of ['p50', 'p95', 'p99']) R(`work ${k} ${p} (ms)`, A2.work[k][p]);
    R('work spikes (% of frames)', A2.spikesPct); R('interval hitches (% of frames)', A2.intervalHitchesPct); R('GC frames a minute of frames', A2.gcPerMinuteOfFrames); R('shaders linked in play, a fight', A2.shadersInPlayPerFight); R('meshes left after a later fight', A2.meshesLeftPerLaterFight); R('heap floor, MB a fight', A2.heapLowPerFightMB); R('upload p50 (KB a frame)', A2.uploadKBp50); }
  console.log(`\nbefore: build ${A.commit}, ${A.fights} fights, ${A.frames} frames, throttle x${A.throttle}\nafter:  build ${B.commit}, ${B.fights} fights, ${B.frames} frames, throttle x${B.throttle}\n  ${''.padEnd(34)} ${'before'.padStart(9)} ${'after'.padStart(9)}`);
  for (const k of ['cpu', 'sim', 'world', 'capture', 'render']) for (const p of ['p50', 'p95', 'p99']) row(`work ${k} ${p} (ms)`, A.work[k][p], B.work[k][p]);
  row('work spikes (% of frames)', A.spikesPct, B.spikesPct); row('interval hitches (% of frames)', A.intervalHitchesPct, B.intervalHitchesPct);
  row('GC frames a minute of frames', A.gcPerMinuteOfFrames, B.gcPerMinuteOfFrames); row('shaders linked in play, a fight', A.shadersInPlayPerFight, B.shadersInPlayPerFight);
  row('meshes left after a later fight', A.meshesLeftPerLaterFight, B.meshesLeftPerLaterFight); row('heap floor, MB a fight', A.heapLowPerFightMB, B.heapLowPerFightMB); row('upload p50 (KB a frame)', A.uploadKBp50, B.uploadKBp50);
  console.log(`\n  Timing varies from run to run; counts and memory do not.${A2 ? ' "noise": within how far the baseline\'s own two runs differed.' : ' Compare against the baseline file to have noise marked.'}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), load = (f) => { const j = JSON.parse(readFileSync(f, 'utf8')); return Array.isArray(j) ? summarise(j) : j.playtest ? j.playtest.runs[0] : j.summary || j; }; // a baseline file: its first run
  // a baseline file: the lifecycle run's summary and the playtest runs' summaries, for lifecycle.mjs BASELINE= and --compare
  if (args[0] === '--baseline') { const L = JSON.parse(readFileSync(args[1], 'utf8')); console.log(JSON.stringify({ note: 'Made by: node tests/playtest/analyse.mjs --baseline lifecycle.json play-a.json play-b.json. Lifecycle counts are exact; playtest timing varies from run to run (two runs, to show by how much). Chromium with a software GPU: see tests/playtest/README.md for what carries to a phone.', lifecycle: { summary: L.summary, start: L.start, fights: L.fights.map((f) => ({ id: f.id, after: f.after, leaked: f.leaked, linked: f.linked.length })) }, playtest: { runs: args.slice(2).map((f) => { const S = load(f); delete S.worst; return S; }) } }, null, 1)); }
  else if (args[0] === '--summary') console.log(JSON.stringify(load(args[1]), null, 1));
  else if (args[0] === '--compare') { const j = JSON.parse(readFileSync(args[1], 'utf8')), second = !Array.isArray(j) && j.playtest && j.playtest.runs[1]; compare(load(args[1]), load(args[2]), second || null); }
  else for (const f of args) report(load(f), f);
}
