// 2.29: Storm Footage. The world is drawn through one full-screen pass that grades it like 16 mm chase film from 1996:
// greens pulled to olive and the whole frame toward the supercell's green-grey, saturation down, contrast up with the blacks
// lifted, a vignette, grain, and halation (a warm bloom) round the lights. What the player reads stays as it was: the storm's
// magenta heart and the telegraphs keep their full colour, because they are gameplay.
// The low tier skips the halation taps; calm mode (and reduced motion) holds the grain still.
import * as THREE from '../vendor/three.module.min.js';

// 2.48.1: with four samples a pixel (below), a colour carried by a model's corners is read at the edge of a triangle from a point that
// can lie outside it: on one seen edge on, thousands of times too bright (tests/strict.mjs). Three.js's own materials are told what the
// game's shaders are (src/world.js HEAD): read it inside
for (const k of ['color_pars_vertex', 'color_pars_fragment', 'normal_pars_vertex', 'normal_pars_fragment']) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace(/(centroid )?varying/g, 'centroid varying');
THREE.ShaderChunk.color_fragment = THREE.ShaderChunk.color_fragment.replace(/\*= vColor;/g, '*= clamp( vColor, 0.0, 4.0 );'); // (and on a sliver too thin for that to hold, no brighter than a colour can be)
THREE.ShaderChunk.opaque_fragment = 'outgoingLight = min( outgoingLight, vec3( 32.0 ) );\n' + THREE.ShaderChunk.opaque_fragment; // (nothing in the game is near this bright; the bright pass stops at 6)

const VERT = `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// 2.47: graded for depth instead of drained. The scene is drawn into a half-float target with four samples a pixel (edges are clean;
// a phone's tiled GPU resolves them on the way out), what is brighter than the film can hold spills over as real halation (a quarter-size
// bright pass, blurred wide, twice), then exposure through a filmic curve, cool shadows against warm highlights, and only a breath of grain.
const FRAG = `
uniform sampler2D tFrame, tBloom; uniform float uTime, uGrain, uVig, uAmt, uNight; varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 srgb(vec3 l) { return pow(max(l, 0.0), vec3(1.0 / 2.2)); }
void main() {
  vec3 lin = texture2D(tFrame, vUv).rgb;
#ifdef HALATION
  lin += texture2D(tBloom, vUv).rgb * vec3(1.0, 0.86, 0.72);           // light spilling in the film, warm
#endif
  vec3 s = lin * 1.12; vec3 c = srgb(s / (1.0 + max(s - 0.72, 0.0) * 0.55));   // the highlights roll off, they do not clip
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  float mag = clamp((c.r - c.g) * 2.2 + (c.b - c.g) * 1.1 - 0.45, 0.0, 1.0); // the heart, the telegraphs: keep them
  vec3 g = mix(vec3(l), c, mix(0.86, 1.04, mag));
  float gr = clamp((c.g - max(c.r, c.b)) * 3.0, 0.0, 1.0) * (1.0 - mag);
  g.r += gr * 0.07; g.b -= gr * 0.03;                                  // toy greens toward olive
  g += (1.0 - mag) * mix(vec3(-0.018, 0.004, 0.02), vec3(0.026, 0.008, -0.03), smoothstep(0.12, 0.72, l)); // teal shadows, amber light
  g = mix(g, g * g * (3.0 - 2.0 * g), 0.42);                           // contrast, a curve
  g = g * 0.975 + 0.012;
  g -= uNight * 0.06 * (1.0 - smoothstep(0.08, 0.4, l)) * (1.0 - mag);  // at night the blacks go down, so a warning on the ground stands off it (tests/storm.mjs)
  vec2 q = vUv - 0.5; g *= 1.0 - uVig * dot(q * vec2(1.05, 1.2), q * vec2(1.05, 1.2));
  float n = hash(vUv * vec2(1931.0, 1373.0) + uTime) - 0.5;
  g += n * uGrain * (1.1 - l);                                         // grain, heavier in the shadows
  gl_FragColor = vec4(clamp(mix(c, g, uAmt), 0.0, 1.0), 1.0);
}`;
// the bright pass: what is over the film's shoulder, gathered from sixteen pixels so a one-pixel lamp does not flicker as it moves
const BRIGHT = `uniform sampler2D tFrame; uniform vec2 uPx; varying vec2 vUv;
vec3 b(vec2 o) { vec3 c = texture2D(tFrame, vUv + o * uPx).rgb; float l = max(c.r, max(c.g, c.b)); if (!(l < 1e4)) return vec3(0.0); /* (2.48.1: not a number, or past the end of them: it is not a light, and must not glow) */ c = min(c, vec3(6.0)); return c * smoothstep(0.62, 1.5, min(l, 6.0)); }
void main() { gl_FragColor = vec4((b(vec2(-1.0, -1.0)) + b(vec2(1.0, -1.0)) + b(vec2(-1.0, 1.0)) + b(vec2(1.0, 1.0))) * 0.25, 1.0); }`;
const BLUR = `uniform sampler2D tFrame; uniform vec2 uDir; varying vec2 vUv;
void main() { vec3 c = texture2D(tFrame, vUv).rgb * 0.227; c += (texture2D(tFrame, vUv + uDir * 1.385).rgb + texture2D(tFrame, vUv - uDir * 1.385).rgb) * 0.316; c += (texture2D(tFrame, vUv + uDir * 3.231).rgb + texture2D(tFrame, vUv - uDir * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`;
const MIXB = `uniform sampler2D tA, tB; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tA, vUv).rgb * 0.42 + texture2D(tB, vUv).rgb * 0.34, 1.0); }`;

export class Film {
  constructor(renderer, low, night = { value: 0 }) {
    this.renderer = renderer; this.low = low; this.size = new THREE.Vector2();
    if (!low) { const x = renderer.extensions; if (!x.has('EXT_color_buffer_float') && !x.has('EXT_color_buffer_half_float')) low = true; } // (no half-float targets: the plain grade)
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, stencilBuffer: false, ...(low ? {} : { type: THREE.HalfFloatType, samples: 4 }) });
    if (low) this.rt.texture.colorSpace = THREE.SRGBColorSpace; // 8-bit sRGB: the scene's output, decoded to linear when sampled
    const pass = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false });
    this.mat = pass(FRAG, { tFrame: { value: this.rt.texture }, tBloom: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.026 }, uVig: { value: 0.62 }, uAmt: { value: 1 }, uNight: night }, low ? {} : { HALATION: 1 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); // one triangle over the screen
    this.quad = new THREE.Mesh(g, this.mat); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
    if (!low) {
      const half = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType });
      this.b = [half(), half(), half(), half(), half()]; // a quarter size and its scratch, a sixteenth and its scratch, and the two mixed
      this.bright = pass(BRIGHT, { tFrame: { value: null }, uPx: { value: new THREE.Vector2() } }); this.blur = pass(BLUR, { tFrame: { value: null }, uDir: { value: new THREE.Vector2() } }); this.mixB = pass(MIXB, { tA: { value: this.b[0].texture }, tB: { value: this.b[3].texture } });
      this.mat.uniforms.tBloom.value = this.b[4].texture;
    }
    this.calm = false;
  }
  pass(mat, to) { this.quad.material = mat; this.renderer.setRenderTarget(to); this.renderer.render(this.scene, this.cam); }
  bloom() {
    const [a, a2, c, c2, out] = this.b, B = this.blur.uniforms, go = (from, to, x, y) => { B.tFrame.value = from.texture; B.uDir.value.set(x / to.width, y / to.height); this.pass(this.blur, to); };
    this.bright.uniforms.tFrame.value = this.rt.texture; this.bright.uniforms.uPx.value.set(1 / this.rt.width, 1 / this.rt.height); this.pass(this.bright, a);
    go(a, a2, 1, 0); go(a2, a, 0, 1); go(a, c, 1, 0); go(c, c2, 0, 1); go(c2, c, 1.6, 0); go(c, c2, 0, 1.6); this.pass(this.mixB, out);
  }
  render(scene, camera, t) {
    const r = this.renderer; r.getDrawingBufferSize(this.size);
    if (this.rt.width !== this.size.x || this.rt.height !== this.size.y) { this.rt.setSize(this.size.x, this.size.y); if (this.b) for (const [i, k] of [[0, 4], [1, 4], [2, 14], [3, 14], [4, 4]]) this.b[i].setSize(Math.max(8, Math.ceil(this.size.x / k)), Math.max(8, Math.ceil(this.size.y / k))); }
    this.mat.uniforms.uTime.value = this.calm ? 0 : (t % 61) * 0.37; // grain moves at the frame, not the clock (held still when calm)
    r.setRenderTarget(this.rt); r.render(scene, camera); if (this.b) this.bloom(); this.pass(this.mat, null);
  }
  dispose() { this.rt.dispose(); if (this.b) { for (const t of this.b) t.dispose(); this.bright.dispose(); this.blur.dispose(); this.mixB.dispose(); } this.mat.dispose(); this.quad.geometry.dispose(); }
}
