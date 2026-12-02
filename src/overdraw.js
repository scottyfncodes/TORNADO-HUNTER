// 2.38 (Phase 5, step 0): translucent overdraw, measured. Draw calls and triangles do not say what the storm costs: it is a few
// dozen triangles of soft, layered, see-through cloud, and what a phone pays for is every translucent pixel shaded on top of
// another. This draws the current frame once more, off screen, with every translucent surface counting itself into the picture
// instead of colouring it: behind the opaque world's depth, as the real frame is, so what the hills and the truck hide is not
// counted. Each pixel then holds how many translucent fragments were shaded there (the cost) and how many of them could be seen
// (alpha above 2%: the layers that read). Each part of the storm is counted on its own as well, so each step of Phase 5 can be
// measured against the part it replaces. Nothing here runs unless asked (?bench, tests/storm.mjs); the game never loads it.
import * as THREE from '../vendor/three.module.min.js';

// every fragment that survives its own shader writes 1/255 to red, and 1/255 to green if it can be seen; added up
const TAIL = '\nvoid main() { _odMain(); gl_FragColor = vec4(1.0 / 255.0, step(0.02, gl_FragColor.a) / 255.0, 0.0, 1.0); }\n';
const patch = (src) => src.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void _odMain()') + TAIL;
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, transparent: true };

// the counting twin of a material: its own vertex shader (the funnel bends, the dust faces you, the rain wraps round you), its own
// fragment shader up to the end (so what it discards is not counted), then the count
function counter(m) {
  let c;
  if (m.isShaderMaterial) {
    c = new THREE.ShaderMaterial({ uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: patch(m.fragmentShader), defines: { ...(m.defines || {}) }, side: m.side, depthTest: m.depthTest, fog: m.fog, lights: m.lights, extensions: m.extensions });
  } else {
    c = m.clone(); c.onBeforeCompile = (sh) => { sh.fragmentShader = patch(sh.fragmentShader); }; c.customProgramCacheKey = () => 'overdraw';
  }
  return Object.assign(c, ADD, { depthTest: m.depthTest, side: m.side });
}

// what each translucent thing is, for counting the storm's parts apart (G: the game, src/main.js)
export function parts(G) {
  const map = new Map(), m = G.mission, storm = m ? m.storm : G.attract, put = (o, k) => o && o.traverse((q) => map.set(q, k));
  put(G.sky && G.sky.wall, 'wall cloud'); put(G.sky && G.sky.rain, 'rain');
  if (storm) { put(storm.funnel, 'funnel'); put(storm.skirt, 'skirt'); if (storm.creature) put(storm.creature.face, 'face'); } // (2.42: its face; its arms are opaque)
  if (m && m.sats) for (const s of m.sats) { put(s.storm.funnel, 'satellites'); put(s.mark, 'satellites'); } // the Sisters' small vortices and their rings
  put(G.weather && G.weather.stones, 'hail'); put(G.fx && G.fx.dustBatch && G.fx.dustBatch.mesh, 'dust');
  if (G.fx) for (const t of G.fx.tele) put(t.g, 'telegraphs');
  return map;
}

// the translucent things that would be drawn this frame (visible all the way up)
function translucent(scene) {
  const out = [];
  scene.traverseVisible((o) => { const mat = o.material; if (mat && !Array.isArray(mat) && mat.transparent && mat.visible !== false && (o.isMesh || o.isSprite || o.isPoints || o.isLine)) out.push(o); });
  return out;
}

const LAYER = 31;
// count the frame. regions: { name: [x0, y0, x1, y1] } in drawing-buffer pixels (from the bottom left, as GL reads them).
// Returns { w, h, all: stats, byPart: { part: stats } }, each stats { screen, ...regions } from layerStats (opts.parts false: all only)
export function measure(renderer, scene, camera, G, regions = {}, opts = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2()), w = size.x, h = size.y;
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: false, type: THREE.UnsignedByteType });
  const objs = translucent(scene), names = parts(G), saved = objs.map((o) => [o, o.material, o.layers.mask]), camMask = camera.layers.mask;
  const prev = { target: renderer.getRenderTarget(), auto: renderer.autoClear, color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() };
  const made = new Map(), buf = new Uint8Array(w * h * 4), out = { w, h, all: null, byPart: {} };
  try {
    // the opaque world first, for its depth: the translucent things moved to a layer the camera is not looking at
    for (const o of objs) o.layers.set(LAYER);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = false; renderer.clear(true, true, true);
    renderer.render(scene, camera);
    // then only them, each with its counting twin, into the cleared colour over that depth: all of them, then part by part
    camera.layers.set(LAYER);
    for (const o of objs) { if (!made.has(o.material)) made.set(o.material, counter(o.material)); o.material = made.get(o.material); }
    const groups = { all: objs }; if (opts.parts !== false) for (const o of objs) { const k = names.get(o) || 'other'; (groups[k] = groups[k] || []).push(o); }
    for (const [k, list] of Object.entries(groups)) {
      for (const o of objs) o.layers.disableAll(); for (const o of list) o.layers.set(LAYER);
      renderer.clear(true, false, false); renderer.render(scene, camera);
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
      const st = { screen: layerStats(buf, w, h) }; for (const [r, rect] of Object.entries(regions)) if (rect) st[r] = layerStats(buf, w, h, rect);
      if (k === 'all') out.all = st; else out.byPart[k] = st;
    }
  } finally {
    for (const [o, mat, mask] of saved) { o.material = mat; o.layers.mask = mask; }
    camera.layers.mask = camMask; for (const c of made.values()) c.dispose(); rt.dispose();
    renderer.setRenderTarget(prev.target); renderer.autoClear = prev.auto; renderer.setClearColor(prev.color, prev.alpha);
  }
  return out;
}

// the arithmetic, apart from the GPU (tests/overdraw.test.mjs): RGBA bytes, red the fragments shaded at each pixel, green those
// that could be seen. shaded/seen: the mean per pixel over the area (1.0: one full screen's worth of translucent pixels);
// covered: the share of the area with any; p95 and max: the deepest stacks of layers that read; hist: pixels by layers seen, 0 to 8+
export function layerStats(buf, w, h, rect = null) {
  const [x0, y0, x1, y1] = rect ? [Math.max(0, rect[0] | 0), Math.max(0, rect[1] | 0), Math.min(w, Math.ceil(rect[2])), Math.min(h, Math.ceil(rect[3]))] : [0, 0, w, h];
  const hist = new Array(9).fill(0); let n = 0, shaded = 0, seen = 0, covered = 0, max = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * w + x) * 4, r = buf[i], g = buf[i + 1]; n++; shaded += r; seen += g; if (r) covered++; if (g > max) max = g; hist[Math.min(8, g)]++;
  }
  let p95 = 0; for (let c = 0, k = 0; k < 9; k++) { c += hist[k]; if (c >= n * 0.95) { p95 = k; break; } }
  return { px: n, shaded: n ? shaded / n : 0, seen: n ? seen / n : 0, covered: n ? covered / n : 0, p95, max, hist };
}

// where the storm's base and the storm are on screen, as drawing-buffer rectangles (null when it is not in front of the camera).
// The base: from the ground to the skirt's top (or a sixth of the funnel), out to the skirt's edge. The whole: to the wall cloud
export function stormRegions(renderer, camera, storm) {
  if (!storm || !storm.visible) return {};
  const size = renderer.getDrawingBufferSize(new THREE.Vector2()), v = new THREE.Vector3(), def = storm.def;
  const rect = (rad, top) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, any = false;
    for (let i = 0; i < 16; i++) for (const y of [0, top]) { const a = i / 16 * Math.PI * 2; v.set(storm.x + Math.cos(a) * rad, storm.groundY + y, storm.z + Math.sin(a) * rad).project(camera);
      if (v.z > 1 || v.z < -1) continue; any = true; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    if (!any || x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1) return null;
    const px = (u) => (Math.max(-1, Math.min(1, u)) * 0.5 + 0.5); return [px(x0) * size.x, px(y0) * size.y, px(x1) * size.x, px(y1) * size.y]; };
  return { base: rect(def.r0 * 3 + 22, storm.skirt ? 44 + def.r0 : storm.height / 6), storm: rect(def.r1 * 3.4, storm.height + 6) };
}
