// 2.34: ?bench. Plays the same five scenes on any device and reports what each cost, for measuring real phones against the
// budgets in src/config.js (BUDGET). Open the game with ?bench, put the phone down, and read or copy the table at the end (about
// a minute). Each scene is set up the same way every time, then plays for real, with the governor (src/governor.js) doing what it
// does for a player: the scale and detail it settles on are part of the result. Nothing is saved; the truck cannot be hurt.
// Loaded only with ?bench (src/main.js); tests/perf.mjs uses the same scenes.
import { STORMS } from './config.js';
import { TOWNS } from './world.js';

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
  r.damage = () => false; m.autoHold = 1e9; // (not by immunity: an immune truck blinks) G.input.axes = () => ({ steer: 0, throttle: 0.7 });
  if (sc.gun) { m.enterGun('manual'); G.bot = 'storm'; } else G.bot = null;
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
    const low = { scale: quality.scale, detail: quality.detail }, dts = [], calls = [], tris = []; let measuring = false;
    G.perf.onFrame = (dt, c, t) => { low.scale = Math.min(low.scale, quality.scale); low.detail = Math.min(low.detail, quality.detail); if (measuring) { dts.push(dt); calls.push(c); tris.push(t); } };
    await setScene(G, sc); await waitGame(G, SETTLE); measuring = true;
    await waitGame(G, MEASURE); G.perf.onFrame = null;
    out.push({ ...sc, ...summarise(dts, calls, tris), scale: quality.scale, detail: quality.detail, minScale: low.scale, minDetail: low.detail, px: G.renderer.domElement.height });
  }
  G.input.axes = axes0; G.bot = null; G.setpiece = undefined; G.toHQ(); G.ui.show('title');
  const head = `Tornado Hunter bench · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · ${innerWidth}×${innerHeight} css px at ×${devicePixelRatio} · GPU: ${gpu}${G.low ? ' · software tier' : ''}`;
  const lines = out.map((r) => `${r.id.padEnd(6)} ${r.fps.toFixed(0).padStart(3)} fps median, ${r.fps5.toFixed(0).padStart(3)} at the 5th percentile, worst ${r.worst.toFixed(0)} ms · ${r.calls.toFixed(0)} calls, ${(r.tris / 1000).toFixed(0)}k tris · scale ×${r.scale.toFixed(2)} (least ×${r.minScale.toFixed(2)}), detail ${r.detail.toFixed(2)} (least ${r.minDetail.toFixed(2)}), ${r.px} px high`);
  ui.results(head, out, [head, ...lines].join('\n'));
  window.__bench = { head, results: out };
  return out;
}

function panel() {
  const st = document.createElement('div'); st.id = 'bench-status'; st.setAttribute('role', 'status'); document.body.appendChild(st);
  return {
    status(t) { st.textContent = t; },
    results(head, rows, text) {
      st.remove(); const el = document.createElement('section'); el.id = 'bench'; el.setAttribute('aria-label', 'Bench results');
      el.innerHTML = `<h2>Bench results</h2><p class="bench-head"></p><div class="bench-scroll"><table><thead><tr><th>Scene</th><th>fps</th><th>5th pct</th><th>worst ms</th><th>calls</th><th>tris</th><th>least scale</th><th>least detail</th></tr></thead><tbody></tbody></table></div>
        <textarea readonly aria-label="Results as text" rows="4"></textarea><div class="bench-row"><button class="slab slab-primary" id="bench-copy">Copy results</button><button class="slab slab-quiet" id="bench-again">Run again</button><button class="slab slab-quiet" id="bench-close">Close</button></div>`;
      el.querySelector('.bench-head').textContent = head; el.querySelector('textarea').value = text;
      const tb = el.querySelector('tbody');
      // the governor's columns give the least it reached in the scene, and under it, only where it differs, where it ended
      const both = (least, end) => [least, Math.abs(least - end) > 0.005 ? `end ${end.toFixed(2)}` : ''];
      for (const r of rows) {
        const tr = document.createElement('tr');
        for (const v of [r.name, r.fps.toFixed(0), r.fps5.toFixed(0), r.worst.toFixed(0), r.calls.toFixed(0), `${(r.tris / 1000).toFixed(0)}k`, both(r.minScale, r.scale), both(r.minDetail, r.detail)]) {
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
