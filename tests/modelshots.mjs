// The vehicles, looked at: node tests/modelshots.mjs   (Playwright + Chromium; serves the repo itself)
// Every modelled vehicle is judged in the game's own renderer, never in Blender's: the real materials, the storm's light and
// reflections, the mud and occlusion src/rig.js adds, and the film grade. This boots the game on its high tier (headless
// Chromium renders in software, which the game would put on its low tier, so the GPU's name is masked), starts a chase,
// freezes it, and shoots each rig from the standard angles: a walk-round on a long lens, the turret trained four ways, and
// the chase camera itself, landscape and portrait, at the size it is on a phone. It checks nothing: the pictures are the result.
//   OUT=dir            where the PNGs go (default gitcraft-out/modelshots)
//   RIGS=mule,bulldog  which rigs (default all three)
//   UPS=0,5            workshop levels to shoot (default 0 and 5: bare, and everything bolted on)
//   TAG=before         a suffix on every file name, for before/after pairs
//   LOW=1              the low tier instead (one Lambert material)
//   AIM=1.9            train the turret this far round (radians) in every walk-round view
//   VIEWS=side,rear    only these walk-round views; PHONE=0 skips the chase camera
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(process.env.OUT || path.join(ROOT, 'gitcraft-out/modelshots')), TAG = process.env.TAG ? '-' + process.env.TAG : '';
const RIGS = (process.env.RIGS || 'mule,bulldog,whippet').split(','), UPS = (process.env.UPS || '0,5').split(',').map(Number), LOW = !!process.env.LOW;
const VIEWS = process.env.VIEWS ? process.env.VIEWS.split(',') : null, PHONE = process.env.PHONE !== '0';
const PORT = 8000 + Math.floor(Math.random() * 900), URL = `http://127.0.0.1:${PORT}/`;
fs.mkdirSync(OUT, { recursive: true });
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });

// the walk-round: [name, bearing of the camera from the nose (degrees, clockwise from above), height, distance, lens, turret bearing]
const STUDIO = [
  ['front34', 35, 2.6, 17, 24, 0], ['side', 90, 1.9, 19, 22, 0], ['rear34', 145, 3.0, 17, 24, 0.5], ['rear', 180, 2.4, 16, 24, 0],
  ['front', 0, 2.0, 16, 24, 0], ['high', 150, 9.5, 14, 28, -0.9], ['turret', 120, 4.6, 7.5, 30, 0.35], ['turret-side', 270, 3.4, 7.5, 30, 1.2], ['face', 22, 1.7, 8.5, 30, 0], ['wheel', 62, 1.0, 5.2, 30, 0],
];
try {
  await new Promise((r) => setTimeout(r, 600));
  const browser = await chromium.launch();
  const shoot = async (W, H, scale, fn) => {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale });
    page.on('pageerror', (e) => console.log('page error:', e.message));
    if (!LOW) await page.addInitScript(() => { for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const g = C.prototype.getParameter; C.prototype.getParameter = function (p) { const v = g.call(this, p); return typeof v === 'string' && /swiftshader|llvmpipe|software/i.test(v) ? 'modelshots' : v; }; } });
    await page.goto(URL); await page.waitForFunction(() => window.__G && window.__G.ui && document.getElementById('loading').hidden, null, { timeout: 90000 });
    // a chase, a couple of seconds in, then stopped dead: the frame loop is cut, and each picture is rendered by hand
    await page.evaluate(async (scale) => {
      const G = window.__G, { STORMS } = await import('/src/config.js'); G.quality.min = G.quality.max = G.quality.scale = scale; G.save.s.settings.calm = true;
      G.setpiece = 'never'; G.startMission(STORMS[0]); const m = G.mission; G.input.axes = () => ({ steer: 0, throttle: 0.6 });
      await new Promise((r) => { const t = () => (m.time > 2.2 ? r() : setTimeout(t, 50)); t(); });
      window.requestAnimationFrame = () => 0; await new Promise((r) => setTimeout(r, 120));
      G.renderer.setPixelRatio(scale); G.renderer.setSize(innerWidth, innerHeight, false);
      for (const u of m.convoy.units) { u.g.visible = false; u.sh.visible = false; } m.rig.model.visible = false; m.rig.shadow.visible = false; if (G.crops) G.crops.mesh && (G.crops.mesh.visible = false);
      const st = document.createElement('style'); st.textContent = 'body > *:not(#stage) { display: none !important; }'; document.head.appendChild(st); window.__chrome = st;
      const { Rig } = await import('/src/rig.js'), THREE = await import('/vendor/three.module.min.js'); let rig = null;
      window.__shot = {
        rig(id, lvl) { if (rig) rig.dispose(); const { RIGS } = window.__cfg; const def = RIGS.find((r) => r.id === id), r0 = m.rig;
          rig = new Rig(G.scene, def, G.sky.stormEnv || G.sky.envMap, { low: !!G.low, hull: 1, boost: 1, recharge: 1, glow: G.fx.dustTex, ups: { winch: lvl, cable: lvl, plating: lvl, turbo: lvl } });
          rig.place(r0.x, r0.z, r0.heading, G.world); return true; },
        // a still from a bearing round the rig: the camera `dist` out and `h` up, looking at the middle of the truck
        studio(bearing, h, dist, lens, aim) { const c = G.camera, a = rig.heading + bearing * Math.PI / 180; rig.aim = rig.heading + aim; rig.sync(G.world, 0);
          c.position.set(rig.x + Math.sin(a) * dist, rig.y + h, rig.z + Math.cos(a) * dist); c.fov = lens; c.updateProjectionMatrix(); c.lookAt(rig.x, rig.y + 1.7, rig.z); c.updateMatrixWorld(); G.film.render(G.scene, c, 0); },
        // the chase camera as src/main.js frames it at rest: FEEL.camDistance behind, FEEL.camHeight up, looking 26 m ahead
        chase(aim, speed = 0) { const c = G.camera, F = window.__cfg.FEEL, port = c.aspect < 1, hx = Math.sin(rig.heading), hz = Math.cos(rig.heading), d = F.camDistance - speed * 2.2 + (port ? 7 : 0), h = F.camHeight - speed * 1.3 + (port ? 3 : 0);
          rig.aim = rig.heading + aim; rig.sync(G.world, 0); c.position.set(rig.x - hx * d, rig.y + h, rig.z - hz * d); c.fov = G.baseFov + Math.min(1.1, speed) * F.camFovSpeed; c.updateProjectionMatrix();
          c.lookAt(rig.x + hx * (26 + speed * 16), rig.y + 3, rig.z + hz * (26 + speed * 16)); c.updateMatrixWorld(); G.film.render(G.scene, c, 0); },
      };
      window.__cfg = await import('/src/config.js'); void THREE;
    }, scale);
    await fn(page); await page.close();
  };
  const snap = async (page, name) => { const f = path.join(OUT, name + TAG + '.png'); await page.screenshot({ path: f }); return f; };
  // the walk-round, 1200 x 800
  await shoot(1200, 800, 1, async (page) => {
    for (const id of RIGS) for (const lvl of UPS) {
      await page.evaluate(([id, lvl]) => window.__shot.rig(id, lvl), [id, lvl]);
      for (const [name, b, h, d, lens, aim] of STUDIO) { if (VIEWS && !VIEWS.includes(name)) continue; await page.evaluate((a) => window.__shot.studio(...a), [b, h, d, lens, process.env.AIM ? +process.env.AIM : aim]); await snap(page, `${id}-${lvl}-${name}`); }
    }
  });
  // the chase camera at phone size (844 x 390 and 390 x 844, two device pixels to one), the turret forward and trained off to the side
  for (const [W, H, tag] of PHONE ? [[844, 390, 'land'], [390, 844, 'port']] : []) await shoot(W, H, 2, async (page) => {
    for (const id of RIGS) { await page.evaluate(([id, lvl]) => window.__shot.rig(id, lvl), [id, UPS[0]]);
      for (const [name, aim, sp] of [['chase', 0.25, 0], ['chase-side', 1.9, 0], ['chase-fast', -0.5, 1]]) { await page.evaluate((a) => window.__shot.chase(...a), [aim, sp]); await snap(page, `${id}-${name}-${tag}`); } }
  });
  await browser.close(); console.log('pictures in', OUT);
} finally { server.kill(); }
