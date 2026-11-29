// 2.33: ?perf. A readout for measuring the game on a real phone: frames a second, frame time (the mean, and the worst frame,
// which is the hitch you feel), the render scale the resolution governor has settled on (src/main.js), and what each frame asks
// of the GPU: draw calls and triangles. Off unless the address carries ?perf; then src/main.js loads this module, and without
// it nothing here is loaded, drawn or counted. With it on, the cost is one counter reset a frame and six numbers written twice
// a second, into a plate that never takes a touch (ui/styles.css #perf).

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
// what the plate says, row by row: [value, unit, state] (state: '' fine; 'warn' under 50 fps or a 50 ms hitch; 'bad' under 30 fps or a 100 ms hitch)
export function rows(s, scale, low) {
  const k = (v) => (v >= 10000 ? `${Math.round(v / 1000)}k` : `${Math.round(v)}`);
  return [
    [`${Math.round(s.fps)}`, 'fps', s.fps < 30 ? 'bad' : s.fps < 50 ? 'warn' : ''],
    [s.ms.toFixed(1), 'ms', ''],
    [`${Math.round(s.worst)}`, 'ms max', s.worst >= 100 ? 'bad' : s.worst >= 50 ? 'warn' : ''],
    [`×${scale.toFixed(2)}`, low ? 'scale low' : 'scale', ''],
    [k(s.calls), 'calls', ''],
    [k(s.tris), 'tris', ''],
  ];
}

export function perfOverlay(renderer, quality, G) {
  const info = renderer.info; info.autoReset = false; // count the whole frame (the storm's reflection, the scene, the film pass), not only its last draw
  const el = document.createElement('div'); el.id = 'perf'; el.setAttribute('aria-hidden', 'true');
  const cells = rows({ fps: 0, ms: 0, worst: 0, calls: 0, tris: 0 }, quality.scale, false).map(([, unit]) => { const b = document.createElement('b'), span = document.createElement('span'); b.textContent = '–'; span.textContent = unit; el.append(b, span); return [b, span]; });
  document.body.appendChild(el);
  const meter = new Meter(); let last = 0;
  return {
    begin() { info.reset(); },
    // after the frame is drawn; `now` is the frame's own timestamp (the interval between them is what a player sees)
    end(now) {
      const dt = last ? (now - last) / 1000 : 0; last = now;
      const s = meter.add(dt, info.render.calls, info.render.triangles); if (!s) return;
      rows(s, quality.scale, !!G.low).forEach(([v, unit, state], i) => { const [b, span] = cells[i]; b.textContent = v; b.className = state; span.textContent = unit; });
    },
  };
}
