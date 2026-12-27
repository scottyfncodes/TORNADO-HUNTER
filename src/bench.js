// 2.34: ?bench. Plays the same five scenes on any device and reports what each cost, for measuring real phones against the
// budgets in src/config.js (BUDGET). Open the game with ?bench, put the phone down, and read or copy the table at the end (about
// a minute). Each scene is set up the same way every time, then plays for real, with the governor (src/governor.js) doing what it
// does for a player: the scale and detail it settles on are part of the result. Nothing is saved; the truck cannot be hurt.
// Loaded only with ?bench (src/main.js); tests/perf.mjs uses the same scenes.
import { STORMS, INSTINCT } from './config.js';
import { TOWNS } from './world.js';
import { frameStats, attribute, attributionLine } from './perf.js';

const SETTLE = 2.5, MEASURE = 8; // s: let the scene load in and the governor react, then measure
const frame = () => new Promise((r) => requestAnimationFrame(r));
async function waitGame(G, s) { const m = G.mission, t0 = m.time; while (G.mission === m && m.time - t0 < s) await frame(); }

// each: what it is, the storm, and where the truck is put (a placement the game would allow: on the ground, a heading, moving)
export const SCENES = [
  { id: 'open', name: 'Open country', storm: 'pete', place: () => null },
  { id: 'town', name: 'Into Hadley', storm: 'pete', place: (G) => { const t = TOWNS.pete; return [t.x - 150, t.z, Math.PI / 2]; } },
  // (2.37: from the farm's gate side, between its road and its windbreak, driving east past both; until 2.36 it drove at the farm
  // from the north-west, where its windbreak now stands. A new baseline for this scene; the other four are as they were)
  { id: 'farm', name: 'Past a farm', storm: 'pete', place: (G) => { const f = G.world.farms[3], fz = G.world.nearestRoadLine(f.z), side = f.z > fz ? 1 : -1; return [f.x - 110, fz + side * 22, Math.PI / 2]; } },
  { id: 'storm', name: "At Agnes's edge", storm: 'agnes', place: (G) => { const s = G.mission.storm, r = G.mission.rig, a = Math.atan2(r.x - s.x, r.z - s.z); return [s.x + Math.sin(a) * 260, s.z + Math.cos(a) * 260, a + Math.PI + 0.3]; } },
  { id: 'gun', name: 'On the gun', storm: 'agnes', place: () => null, gun: true },
];

// put the game into a scene: a fresh fight, the truck placed and driving, nothing able to end it
export async function setScene(G, sc) {
  if (G.mission) G.toHQ();
  G.setpiece = 'never'; G.startMission(STORMS.find((s) => s.id === sc.storm)); const m = G.mission; while (m.time < 0.5) await frame();
  const r = m.rig, p = sc.place(G); if (p) { r.place(p[0], p[1], p[2], G.world); m.convoy.place(r); }
  r.damage = () => false; m.autoHold = 1e9; // (not by immunity: an immune truck blinks)
  G.input.axes = () => ({ steer: 0, throttle: 0.7 });
  // the gun scene: run the storm down first, as a fight does (its wind spent, then the run-down step itself), then take the turret.
  // (2.45: since 2.42 the turret waits for the run-down, so asking for it at the start of the chase was refused and this scene
  // measured the view from the wheel; tests/perf.mjs and tests/storm.mjs now fail if it is not on the gun)
  if (sc.gun) { m.ai.blow(m.ai.wind - INSTINCT.winded); m.runItDown(); m.enterGun('manual'); G.bot = 'storm'; } else G.bot = null;
  return m;
}

const pct = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))] || 0; };
export function summarise(dts, calls, tris) {
  const ms = dts.map((d) => d * 1000), mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  return { frames: ms.length, fps: 1000 / pct(ms, 0.5), fps5: 1000 / pct(ms, 0.95), worst: Math.max(0, ...ms), calls: mean(calls), tris: mean(tris) };
}

export async function runBench(G, quality) {
  const ui = panel(), out = [], axes0 = G.input.axes, gl = G.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown';
  // (2.36) the one-off work after boot (the ground's detail, made once the title is up) finishes before the first scene, so the
  // first scene measures the game and not the load: in 2.35 it overlapped "open", whose detail dipped to 0.65 on an iPhone
  ui.status('Bench: getting ready'); const t0 = performance.now();
  while (G.world.detail && G.world.detail.image.width < 512 && performance.now() - t0 < 15000) await frame();
  for (let i = 0; i < 30; i++) await frame();
  for (const [i, sc] of SCENES.entries()) {
    ui.status(`Bench ${i + 1} of ${SCENES.length}: ${sc.name}`);
    // the least the governor reached at any point in the scene (settling included), as well as where it ended: a scene can dip
    // and recover inside the window, and the ending alone would hide it (2.35)
    const low = { scale: quality.scale, detail: quality.detail }, dts = [], calls = [], tris = [], frames = [], watch = watcher(G); let measuring = false;
    G.perf.onFrame = (dt, c, t, cpu) => { low.scale = Math.min(low.scale, quality.scale); low.detail = Math.min(low.detail, quality.detail); const ev = watch(); if (measuring) { dts.push(dt); calls.push(c); tris.push(t); frames.push({ ms: dt * 1000, cpu, ev }); } };
    await setScene(G, sc); await waitGame(G, SETTLE); measuring = true;
    await waitGame(G, MEASURE); G.perf.onFrame = null;
    // (2.38) how even the frames were, and what came before the slow ones; then, outside the measured window, the translucent
    // layers of three frames of the scene (src/overdraw.js)
    const od = await layers(G);
    out.push({ ...sc, ...summarise(dts, calls, tris), scale: quality.scale, detail: quality.detail, minScale: low.scale, minDetail: low.detail, px: G.renderer.domElement.height, even: frameStats(frames.map((f) => f.ms)), why: attribute(frames), od });
  }
  G.input.axes = axes0; G.bot = null; G.setpiece = undefined; G.toHQ(); G.ui.show('title');
  const head = `Tornado Hunter bench · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · ${innerWidth}×${innerHeight} css px at ×${devicePixelRatio} · GPU: ${gpu}${G.low ? ' · software tier' : ''}`;
  const lines = out.map((r) => `${r.id.padEnd(6)} ${r.fps.toFixed(0).padStart(3)} fps median, ${r.fps5.toFixed(0).padStart(3)} at the 5th percentile, worst ${r.worst.toFixed(0)} ms · ${r.calls.toFixed(0)} calls, ${(r.tris / 1000).toFixed(0)}k tris · scale ×${r.scale.toFixed(2)} (least ×${r.minScale.toFixed(2)}), detail ${r.detail.toFixed(2)} (least ${r.minDetail.toFixed(2)}), ${r.px} px high`);
  // (2.38) frame-time consistency and what preceded the slow frames, one line a scene, under the lines above (unchanged, so runs
  // compare with every earlier one); then the translucent layers
  const even = out.map((r) => `${r.id.padEnd(6)} frame ms p50 ${r.even.p50.toFixed(1)}, p95 ${r.even.p95.toFixed(1)}, p99 ${r.even.p99.toFixed(1)}, sd ${r.even.sd.toFixed(1)}, jitter ${r.even.jitter.toFixed(1)} · ${r.even.dropped} dropped, longest slow run ${r.even.worstRun} · ${attributionLine(r.why)}`);
  const od = out.map((r) => `${r.id.padEnd(6)} translucent layers ${r.od ? `${r.od.screen.shaded.toFixed(2)} a pixel on screen${r.od.base ? `, ${r.od.base.shaded.toFixed(2)} over the storm's base (p95 ${r.od.base.p95}, max ${r.od.base.max})` : ''}, deepest ${r.od.screen.max}` : 'not measured'}`);
  ui.results(head, out, [head, ...lines, '', ...even, '', ...od].join('\n'));
  window.__bench = { head, results: out };
  return out;
}

// what the game did on a frame that could cost it one: a reflection captured (src/sky.js, twice a second), a shader compiled or
// a mesh or texture uploaded for the first time, the near trees rebuilt (src/world.js), a prop thrown, a lightning strike, the
// governor changing the scale or detail (a scale change resizes the canvas). (Props merely in the air are not counted: in a
// storm some always are, so they say nothing about one frame against another)
function watcher(G) {
  const info = G.renderer.info, w = G.world, q = G.quality; let last = null;
  const now = () => ({ cap: G.sky.captures || 0, prog: info.programs ? info.programs.length : 0, up: info.memory.geometries + info.memory.textures, ring: w.nearAt, fly: w.flying.length, bolt: G.weather.bolts, scale: q.scale, detail: q.detail });
  return () => {
    const n = now(), p = last || n; last = n;
    return { capture: n.cap - p.cap, shader: Math.max(0, n.prog - p.prog), upload: Math.max(0, n.up - p.up), ring: n.ring !== p.ring ? 1 : 0, thrown: Math.max(0, n.fly - p.fly), bolt: n.bolt - p.bolt, governor: n.scale !== p.scale || n.detail !== p.detail ? 1 : 0 };
  };
}
// the translucent layers of three frames a quarter of a second apart (one alone can catch a muzzle flash), all parts together,
// on screen and over the storm's base: the mean of each, and the deepest stack seen. Never allowed to stop the bench
async function layers(G) {
  try {
    const OD = await import('./overdraw.js'), m = G.mission, got = [];
    for (let i = 0; i < 3; i++) { if (i) await waitGame(G, 0.25); const reg = OD.stormRegions(G.renderer, G.camera, m && m.storm); got.push(OD.measure(G.renderer, G.scene, G.camera, G, { base: reg.base }, { parts: false }).all); }
    const avg = (k) => { const v = got.map((g) => g[k]).filter(Boolean); return v.length ? { shaded: v.reduce((a, s) => a + s.shaded, 0) / v.length, p95: Math.max(...v.map((s) => s.p95)), max: Math.max(...v.map((s) => s.max)) } : null; };
    return { screen: avg('screen'), base: avg('base') };
  } catch (e) { console.warn('overdraw', e); return null; }
}

function panel() {
  const st = document.createElement('div'); st.id = 'bench-status'; st.setAttribute('role', 'status'); document.body.appendChild(st);
  return {
    status(t) { st.textContent = t; },
    results(head, rows, text) {
      st.remove(); const el = document.createElement('section'); el.id = 'bench'; el.setAttribute('aria-label', 'Bench results');
      el.innerHTML = `<h2>Bench results</h2><p class="bench-head"></p><div class="bench-scroll"><table><thead><tr><th>Scene</th><th>fps</th><th>5th pct</th><th>worst ms</th><th>calls</th><th>tris</th><th>least scale</th><th>least detail</th><th>p99 ms</th><th>slow</th><th>layers at base</th></tr></thead><tbody></tbody></table></div>
        <textarea readonly aria-label="Results as text" rows="4"></textarea><div class="bench-row"><button class="slab slab-primary" id="bench-copy">Copy results</button><button class="slab slab-quiet" id="bench-again">Run again</button><button class="slab slab-quiet" id="bench-close">Close</button></div>`;
      el.querySelector('.bench-head').textContent = head; el.querySelector('textarea').value = text;
      const tb = el.querySelector('tbody');
      // the governor's columns give the least it reached in the scene, and under it, only where it differs, where it ended
      const both = (least, end) => [least, Math.abs(least - end) > 0.005 ? `end ${end.toFixed(2)}` : ''];
      for (const r of rows) {
        const tr = document.createElement('tr');
        for (const v of [r.name, r.fps.toFixed(0), r.fps5.toFixed(0), r.worst.toFixed(0), r.calls.toFixed(0), `${(r.tris / 1000).toFixed(0)}k`, both(r.minScale, r.scale), both(r.minDetail, r.detail), r.even.p99.toFixed(0), String(r.why.slow), r.od && r.od.base ? r.od.base.shaded.toFixed(2) : '–']) {
          const td = document.createElement('td');
          if (Array.isArray(v)) { td.textContent = v[0].toFixed(2); if (v[1]) { const e = document.createElement('small'); e.textContent = v[1]; td.append(e); } } else td.textContent = v;
          tr.appendChild(td);
        }
        tb.appendChild(tr);
      }
      document.body.appendChild(el);
      const copy = el.querySelector('#bench-copy');
      copy.onclick = async () => { const ta = el.querySelector('textarea'); try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { ta.focus(); ta.select(); copy.textContent = 'Selected: copy it'; } };
      el.querySelector('#bench-again').onclick = () => location.reload();
      el.querySelector('#bench-close').onclick = () => el.remove();
    },
  };
}

// 2.45: is the picture really the turret's? Not the turret's flag alone: the camera stands at the gunner's eye (not behind the truck,
// where the chase camera is), looks down the gun's own line, and the weapon is drawn in front of it. The tests that measure the gun
// scene (tests/perf.mjs, tests/storm.mjs) fail on anything else; tests/storm.mjs also counts the weapon's pixels in the picture
export function gunView(G) {
  const m = G.mission, gn = m.gn, cam = G.camera, e = cam.position.clone(), d = cam.position.clone(), f = cam.position.clone();
  gn.eye(e); gn.dir(d); cam.getWorldDirection(f);
  const eyeOff = Math.hypot(cam.position.x - e.x, cam.position.z - e.z), eyeDy = Math.abs(cam.position.y - e.y);
  const aimDeg = Math.acos(Math.max(-1, Math.min(1, d.normalize().dot(f.normalize())))) * 180 / Math.PI;
  const weapon = gn.models[gn.weapon], weaponDrawn = !!(gn.root.visible && weapon && weapon.visible);
  const r = { view: m.view, turret: gn.on, seat: gn.seatId, weapon: gn.weapon, runDown: m.runDown, phase: m.phase, eyeOff: +eyeOff.toFixed(3), eyeDy: +eyeDy.toFixed(3), aimDeg: +aimDeg.toFixed(2), weaponDrawn };
  r.ok = r.view === 'gun' && r.turret && eyeOff < 0.5 && eyeDy < 0.6 && aimDeg < 3 && weaponDrawn;
  return r;
}
