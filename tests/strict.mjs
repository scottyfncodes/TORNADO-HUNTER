// Pixels that are not numbers (2.48.1). GLSL leaves pow() of a negative, sqrt() of a negative, log() of nothing and normalize() of
// nothing undefined. The renderer these tests run on answers with a number; an iPhone's GPU answers NaN, which is drawn black, and
// the film's bloom makes a white glare round it: from 2.47 the bottom row of every funnel's dirt was a black wall across the screen
// on a phone, and nothing here saw it. So this makes the machine as strict as that: each of those calls gives NaN where the language
// does not say what it is, in every shader. Then it looks at the picture before the film pass: no pixel may be NaN or infinite,
// and none brighter than anything in the game is (a varying read outside its triangle at an edge, under four samples a pixel).
//   node tests/strict.mjs            every storm, at the wheel beside it, on the gun, over the roads; and the title
//   SHOTS=folder node tests/strict.mjs   also keeps a picture of each
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = process.env.ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`, LIMIT = 64;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 700));
const strict = () => {
  const T = ['float', 'vec2', 'vec3', 'vec4'], C = { float: [''], vec2: ['.x', '.y'], vec3: ['.x', '.y', '.z'], vec4: ['.x', '.y', '.z', '.w'] }, NAN = 'uintBitsToFloat(0x7fc00000u)';
  const f1 = (n, bad) => T.map((t) => `${t} s_${n}(${t} a){ ${t} r=${n}(a); ${C[t].map((c) => `if(a${c}${bad}) r${c}=${NAN};`).join('')} return r; }`).join('\n');
  const LIB = [T.map((t) => `${t} s_pow(${t} a,${t} b){ ${t} r=pow(a,b); ${C[t].map((c) => `if(a${c}<0.0||(a${c}==0.0&&b${c}<=0.0)) r${c}=${NAN};`).join('')} return r; }`).join('\n'), f1('sqrt', '<0.0'), f1('log', '<=0.0'), f1('log2', '<=0.0'), T.slice(1).map((t) => `${t} s_normalize(${t} a){ return dot(a,a)>0.0?normalize(a):${t}(${NAN}); }`).join('\n')].join('\n') + '\n' + ['pow', 'sqrt', 'log', 'log2', 'normalize'].map((n) => `#define ${n} s_${n}`).join('\n') + '\n';
  const P = WebGL2RenderingContext.prototype, src = P.shaderSource, get = P.getParameter; window.__strict = 0;
  P.shaderSource = function (s, t) { const k = t.indexOf('precision highp int;'); if (k >= 0 && t.startsWith('#version 300 es')) { const e = k + 'precision highp int;'.length; t = t.slice(0, e) + '\n' + LIB + t.slice(e); window.__strict++; } return src.call(this, s, t); };
  P.getParameter = function (k) { const v = get.call(this, k); return typeof v === 'string' && /swiftshader|llvmpipe|software/i.test(v) ? 'x' : v; }; // (the full tier: tests/perf.mjs)
};
const run = async (browser, id) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 728 } }), errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (/Shader Error|GL_INVALID/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await page.addInitScript(strict); await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden, null, { timeout: 90000 });
  const out = [], look = async (name, setup) => {
    const r = await page.evaluate(async ({ id, setup, LIMIT }) => {
      const G = window.__G, R = G.renderer, F = G.film, frame = () => new Promise((q) => requestAnimationFrame(q)); if (G.low) return { low: true };
      if (!window.__look) { const render = F.render.bind(F); window.__look = (n) => n; F.render = (sc, cam, t) => { render(sc, cam, t); const S = window.__scan; if (!S || !S.on) return; const w = F.rt.width, h = F.rt.height; if (!S.buf || S.buf.length !== w * h * 4) S.buf = new Uint16Array(w * h * 4); R.readRenderTargetPixels(F.rt, 0, 0, w, h, S.buf);
        const at = () => { let bad = 0, hot = 0, top = 0; for (let i = 0; i < S.buf.length; i++) { if ((i & 3) === 3) continue; const v = S.buf[i] & 0x7fff; if (v >= 0x7c00) bad++; else { const x = v < 0x400 ? 0 : 2 ** ((v >> 10) - 15) * (1 + (v & 1023) / 1024); if (x > top) top = x; if (x > LIMIT) hot++; } } return { bad, hot, top }; };
        const a = at(); S.frames++; S.bad += a.bad; S.hot += a.hot; S.top = Math.max(S.top, a.top);
        if ((a.bad || a.hot) && !S.who) { S.who = []; const by = new Map(), t1 = performance.now(); sc.traverseVisible((o) => { if (o.isMesh || o.isPoints) by.set(o.material, [...(by.get(o.material) || []), o]); }); /* whose it is: each material taken away in turn, the game's own shaders first */ for (const [mt, os] of [...by].sort((p, q) => !!q[0].isShaderMaterial - !!p[0].isShaderMaterial)) { if (performance.now() - t1 > 6000) break; for (const o of os) o.visible = false; R.setRenderTarget(F.rt); R.render(sc, cam); R.readRenderTargetPixels(F.rt, 0, 0, w, h, S.buf); for (const o of os) o.visible = true; const c = at(); if (c.bad < a.bad || c.hot < a.hot) S.who.push(`${mt.type} on ${os[0].geometry.attributes.position.count} vertices`); } R.setRenderTarget(null); } }; }
      const { STORMS } = await import('/src/config.js'), S = window.__scan = { on: false, frames: 0, bad: 0, hot: 0, top: 0, who: null }; R.setPixelRatio(0.75); R.setSize(390, 728, false);
      if (setup === 'title') { if (G.mission) G.toHQ(); } else {
        const { setScene } = await import('/src/bench.js'); await setScene(G, { id, storm: id, gun: setup === 'gun', place: (g) => { const s = g.mission.storm, w = g.world; if (setup === 'beside') return [s.x + s.def.r0 * 2 + 45, s.z + 10, -Math.PI / 2]; if (setup === 'road') { const L = w.nearestRoadLine(s.z + 300); return [s.x + 90, L - 60, 0]; } return null; } }); }
      for (let i = 0; i < 6; i++) await frame(); S.on = true; const t0 = performance.now(); while (S.frames < 16 && performance.now() - t0 < 7000) await frame(); S.on = false; if (window.__shots) { G.paused = true; await frame(); }
      return { frames: S.frames, bad: S.bad, hot: S.hot, top: +S.top.toFixed(1), who: S.who };
    }, { id, setup, LIMIT });
    if (process.env.SHOTS) { await page.addStyleTag({ content: '#shotcss, body *{visibility:hidden!important} canvas{visibility:visible!important}' }); await page.screenshot({ path: path.join(process.env.SHOTS, `strict_${id}_${setup}.png`) }); }
    const ok = !r.low && r.frames >= 5 && r.bad === 0 && r.hot === 0; out.push(`${ok ? '  ok  ' : '  FAIL'} ${name}: ${r.low ? 'the low tier' : `${r.frames} frames, ${r.bad} not a number, ${r.hot} over ${LIMIT}, brightest ${r.top}${r.who && r.who.length ? `, from ${r.who.join('; ')}` : ''}`}`); return ok;
  };
  let ok = true; if (id === 'pete') ok = await look('the title', 'title') && ok;
  for (const [n, s] of [['beside it', 'beside'], ['over a road', 'road'], ['on the gun', 'gun']]) ok = await look(`${id}, ${n}`, s) && ok;
  const n = await page.evaluate(() => window.__strict); if (!(n > 40)) { ok = false; out.push(`  FAIL only ${n} shaders were made strict`); } if (errs.length) { ok = false; out.push('  FAIL ' + errs[0]); }
  await page.close(); console.log(out.join('\n')); return ok;
};
let all = false; const browser = await chromium.launch();
try { const ids = (process.env.STORMS || 'pete,agnes,sisters,midnight').split(','); all = true; for (let i = 0; i < ids.length; i += 2) all = (await Promise.all(ids.slice(i, i + 2).map((id) => run(browser, id)))).every(Boolean) && all; } finally { await browser.close(); server.kill(); }
console.log(all ? 'every pixel is a number, with the GPU as strict as a phone\'s' : 'FAIL: pixels that would be black on a phone'); process.exit(all ? 0 : 1);
