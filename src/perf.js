// 2.33: ?perf. A readout for measuring the game on a real phone: frames a second, frame time (the mean, and the worst frame,
// which is the hitch you feel), the render scale and distant detail the governor has settled on (src/governor.js), the height
// of the picture in device pixels, and what each frame asks of the GPU: draw calls and triangles. ?bench (src/bench.js) uses it
// to play a fixed set of scenes and report them. Off unless the address carries ?perf; then src/main.js loads this module, and without
// it nothing here is loaded, drawn or counted. With it on, the cost is one counter reset and a few timestamps a frame (2.38) and six numbers written twice
// a second, into a plate that never takes a touch (ui/styles.css #perf).

import { clarityFloor } from './governor.js';

// the arithmetic, apart from the page: frames go in, and when a window closes its summary comes out (tests/overlay.test.mjs)
export class Meter {
  constructor(every = 0.5) { this.every = every; this.clear(); }
  clear() { this.t = 0; this.n = 0; this.worst = 0; this.calls = 0; this.tris = 0; }
  // one frame: the time since the last (s), and what it drew. Returns the window's summary when it closes, else null
  add(dt, calls, tris) {
    if (!(dt > 0)) return null;
    this.t += dt; this.n++; this.worst = Math.max(this.worst, dt); this.calls += calls; this.tris += tris;
    if (this.t < this.every) return null;
    const n = this.n, out = { fps: n / this.t, ms: this.t / n * 1000, worst: this.worst * 1000, calls: this.calls / n, tris: this.tris / n };
    this.clear(); return out;
  }
}
// what the plate says, cell by cell: [value, unit, state] (state: '' fine; 'warn' under 50 fps or a 50 ms hitch; 'bad' under 30
// fps or a 100 ms hitch; a scale under the clarity floor is 'warn'). g: { scale, detail, px (picture height), floor }
// compact (2.35: a small screen): the same eight numbers under shorter names, so the plate covers less of the picture
export function rows(s, g, low, compact = false) {
  const k = (v) => (v >= 10000 ? `${Math.round(v / 1000)}k` : `${Math.round(v)}`);
  return [
    [`${Math.round(s.fps)}`, 'fps', s.fps < 30 ? 'bad' : s.fps < 50 ? 'warn' : ''],
    [s.ms.toFixed(1), 'ms', ''],
    [`${Math.round(s.worst)}`, compact ? 'max' : 'ms max', s.worst >= 100 ? 'bad' : s.worst >= 50 ? 'warn' : ''],
    [`×${g.scale.toFixed(2)}`, compact ? (low ? 'low' : 'res') : low ? 'scale low' : 'scale', g.scale < (g.floor || 0) - 1e-6 ? 'warn' : ''],
    [g.detail.toFixed(2), compact ? 'det' : 'detail', g.detail < 1 ? 'warn' : ''],
    [`${Math.round(g.px)}`, compact ? 'px' : 'px high', ''],
    [k(s.calls), 'calls', ''],
    [k(s.tris), 'tris', ''],
  ];
}

export function perfOverlay(renderer, quality, G) {
  const info = renderer.info; info.autoReset = false; // count the whole frame (the storm's reflection, the scene, the film pass), not only its last draw
  const el = document.createElement('div'); el.id = 'perf'; el.setAttribute('aria-hidden', 'true');
  const state = () => ({ scale: quality.scale, detail: quality.detail, px: renderer.domElement.height, floor: clarityFloor(quality) });
  const cells = rows({ fps: 0, ms: 0, worst: 0, calls: 0, tris: 0 }, state(), false).map(([, unit]) => { const b = document.createElement('b'), span = document.createElement('span'); b.textContent = '–'; span.textContent = unit; el.append(b, span); return [b, span]; });
  document.body.appendChild(el);
  const meter = new Meter(); let last = 0, t0 = 0, lap = 0; const small = matchMedia('(max-width: 620px), (max-height: 430px)'); // as ui/styles.css #perf
  const api = {
    onFrame: null, last: null, // onFrame(dt, calls, tris, cpu, laps): every frame (src/bench.js); last: the latest half second's summary
    laps: {}, // (2.38) ms of the game's own work this frame, by part (src/main.js marks them): sim, world, sky, capture, render
    begin() { info.reset(); t0 = lap = performance.now(); for (const k in api.laps) api.laps[k] = 0; },
    mark(name) { const t = performance.now(); api.laps[name] = (api.laps[name] || 0) + t - lap; lap = t; },
    // after the frame is drawn; `now` is the frame's own timestamp (the interval between them is what a player sees)
    end(now) {
      const dt = last ? (now - last) / 1000 : 0; last = now;
      api.mark('render'); const cpu = performance.now() - t0;
      if (api.onFrame && dt > 0) api.onFrame(dt, info.render.calls, info.render.triangles, cpu, api.laps);
      const s = meter.add(dt, info.render.calls, info.render.triangles); if (!s) return;
      const g = state(); api.last = { ...s, ...g };
      rows(s, g, !!G.low, small.matches).forEach(([v, unit, state], i) => { const [b, span] = cells[i]; b.textContent = v; b.className = state; span.textContent = unit; });
    },
  };
  return api;
}

// ---- 2.38 (Phase 5, step 0): frame-time consistency, and what the long frames had in common ----
// A median and a 5th percentile say how fast; they do not say how even. These say that, and are what ?bench reports per scene.
const quant = (s, q) => s[Math.min(s.length - 1, Math.floor(q * s.length))] || 0;
// ms: every frame interval in a window, in ms. slow: frames more than 1.2 times the median (a frame a player can feel at 60 Hz:
// 20 ms against 16.7); dropped: more than 1.7 times (at least one refresh missed); jitter: the mean change from one frame to the
// next, which is what uneven pacing feels like when the mean is fine
export function frameStats(ms) {
  const n = ms.length; if (!n) return { frames: 0, p50: 0, p95: 0, p99: 0, sd: 0, jitter: 0, slow: 0, dropped: 0, worstRun: 0 };
  const s = ms.slice().sort((a, b) => a - b), p50 = quant(s, 0.5), mean = ms.reduce((a, b) => a + b, 0) / n;
  let sd = 0, jit = 0, slow = 0, dropped = 0, run = 0, worstRun = 0;
  for (let i = 0; i < n; i++) {
    sd += (ms[i] - mean) ** 2; if (i) jit += Math.abs(ms[i] - ms[i - 1]);
    const isSlow = ms[i] > p50 * 1.2; if (isSlow) slow++; if (ms[i] > p50 * 1.7) dropped++;
    run = isSlow ? run + 1 : 0; worstRun = Math.max(worstRun, run);
  }
  return { frames: n, p50, p95: quant(s, 0.95), p99: quant(s, 0.99), sd: Math.sqrt(sd / n), jitter: n > 1 ? jit / (n - 1) : 0, slow, dropped, worstRun };
}
// frames: [{ ms, cpu, ev: { name: count } }], each the interval ending at that frame and what the game did in it. The work done in
// frame i shows in the interval that ends at frame i + 1 (its own rAF timestamp is taken before it runs), so a slow interval is
// laid to the frame before it. For each event: how many slow intervals followed it, against how often it happens at all; a
// cause shows as a share of slow frames far above its share of all frames. cpu: the game's own work on the frame, so a slow
// interval with little CPU behind it points to the GPU or the compositor: evidence to follow up, not proof of either
export function attribute(frames) {
  const st = frameStats(frames.map((f) => f.ms)), lim = st.p50 * 1.2, out = { slow: 0, cpuAll: 0, cpuSlow: 0, events: {} }; let n = 0;
  for (let i = 1; i < frames.length; i++) {
    const prev = frames[i - 1], slow = frames[i].ms > lim; n++; out.cpuAll += prev.cpu || 0; if (slow) { out.slow++; out.cpuSlow += prev.cpu || 0; }
    for (const k in prev.ev || {}) if (prev.ev[k]) { const e = out.events[k] || (out.events[k] = { all: 0, slow: 0 }); e.all++; if (slow) e.slow++; }
  }
  out.cpuAll = n ? out.cpuAll / n : 0; out.cpuSlow = out.slow ? out.cpuSlow / out.slow : 0; out.frames = n;
  return out;
}
// one line of it for the bench's text: the events that came before slow frames, most telling first
export function attributionLine(a) {
  const ev = Object.entries(a.events).filter(([, e]) => e.slow).sort((x, y) => y[1].slow / Math.max(1, y[1].all) - x[1].slow / Math.max(1, x[1].all));
  const pct = (v) => `${Math.round(v * 100)}%`;
  const parts = ev.map(([k, e]) => `${k} ${e.slow}/${a.slow} (in ${pct(e.all / Math.max(1, a.frames))} of frames)`);
  return `${a.slow} slow frames; cpu ${a.cpuAll.toFixed(1)} ms a frame, ${a.cpuSlow.toFixed(1)} before a slow one${parts.length ? '; before them: ' + parts.join(', ') : ''}`;
}
