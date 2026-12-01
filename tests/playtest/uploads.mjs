// Which objects send data to the GPU every frame, in each ?bench scene (developer tool, not in CI): node tests/playtest/uploads.mjs
// Each frame, every attribute whose version moved is counted at its full size (three.js sends the whole buffer unless an update
// range is set). Objects are named by their place in the scene graph; a 196 KB instanceMatrix directly under the scene is the
// crop field (src/crops.js).
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const PORT = 8000 + Math.floor(Math.random() * 900); const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), stdio: 'ignore' });
try { await new Promise((r) => setTimeout(r, 700));
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 402, height: 666 } });
  await page.addInitScript(() => { for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const g = C.prototype.getParameter; C.prototype.getParameter = function (p) { const v = g.call(this, p); return typeof v === 'string' && /swiftshader|llvmpipe|software/i.test(v) ? 'x' : v; }; } });
  await page.goto(`http://127.0.0.1:${PORT}/?perf`); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden && window.__G.perf, null, { timeout: 120000 });
  const R = await page.evaluate(async () => {
    const G = window.__G, frame = () => new Promise((r) => requestAnimationFrame(r)), { SCENES, setScene } = await import('/src/bench.js'); const out = {};
    Object.assign(G.quality, { scale: 0.5, min: 0.5, max: 0.5, detail: 1, hold: true });
    const label = (o) => { const chain = []; for (let q = o; q && chain.length < 3; q = q.parent) chain.push(q.name || q.type); return chain.join('<'); };
    for (const sc of SCENES) { await setScene(G, sc); const m = G.mission; while (m.time < 2.5) await frame();
      const seen = new Map(), tot = {}; let frames = 0;
      const t0 = performance.now(); while (performance.now() - t0 < 8000) { await frame(); frames++;
        G.scene.traverse((o) => { const g = o.geometry; if (!g) return; const atts = { ...g.attributes }; if (o.instanceMatrix) atts.instanceMatrix = o.instanceMatrix; if (o.instanceColor) atts.instanceColor = o.instanceColor;
          for (const [k, a] of Object.entries(atts)) { const id = a; const v = a.version; const was = seen.get(id); seen.set(id, v); if (was !== undefined && v !== was) { const key = `${label(o)} .${k} (${(a.array.byteLength / 1024).toFixed(0)} KB)`; tot[key] = (tot[key] || 0) + a.array.byteLength; } } }); }
      out[sc.id] = Object.entries(tot).map(([k, b]) => [k, Math.round(b / frames / 1024)]).sort((a, b) => b[1] - a[1]).slice(0, 6); }
    return out; });
  for (const [k, v] of Object.entries(R)) { console.log(`${k}: ${v.map(([n, kb]) => `${kb} KB/frame ${n}`).join('\n        ')}`); }
  await browser.close(); } finally { server.kill(); }
