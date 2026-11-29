// 2.29: Storm Footage. The world is drawn through one full-screen pass that grades it like 16 mm chase film from 1996:
// greens pulled to olive and the whole frame toward the supercell's green-grey, saturation down, contrast up with the blacks
// lifted, a vignette, grain, and halation (a warm bloom) round the lights. What the player reads stays as it was: the storm's
// magenta heart and the telegraphs keep their full colour, because they are gameplay.
// The low tier skips the halation taps; calm mode (and reduced motion) holds the grain still.
import * as THREE from '../vendor/three.module.min.js';

const VERT = `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
uniform sampler2D tFrame; uniform vec2 uPx; uniform float uTime, uGrain, uVig, uAmt; varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 srgb(vec3 l) { return pow(max(l, 0.0), vec3(1.0 / 2.2)); }
void main() {
  vec3 c = srgb(texture2D(tFrame, vUv).rgb);
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  float mag = clamp((c.r - c.g) * 2.2 + (c.b - c.g) * 1.1 - 0.45, 0.0, 1.0); // the heart, the telegraphs: keep them
  vec3 g = mix(vec3(l), c, mix(0.48, 1.0, mag));
  float gr = clamp((c.g - max(c.r, c.b)) * 3.0, 0.0, 1.0) * (1.0 - mag);
  g.r += gr * 0.16; g.g -= gr * 0.03; g.b -= gr * 0.09;               // toy greens to olive
  g *= mix(vec3(1.0), vec3(0.96, 1.0, 0.9), 1.0 - mag);               // a green-amber cast over the rest
  g = (g - 0.5) * 1.14 + 0.475;                                        // contrast, lifted blacks
#ifdef HALATION
  vec3 h = vec3(0.0);
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; vec2 o = vec2(cos(a), sin(a)) * uPx * 7.0; vec3 s = srgb(texture2D(tFrame, vUv + o).rgb); h += max(s - 0.72, 0.0); }
  g += h * 0.16 * vec3(1.0, 0.6, 0.32);                                // warm bloom off the lights
#endif
  vec2 q = vUv - 0.5; g *= 1.0 - uVig * dot(q * vec2(1.1, 1.25), q * vec2(1.1, 1.25)) * 1.6;
  float n = hash(vUv * vec2(1931.0, 1373.0) + uTime) - 0.5;
  g += n * uGrain * (1.15 - l);                                        // grain, heavier in the shadows
  gl_FragColor = vec4(clamp(mix(c, g, uAmt), 0.0, 1.0), 1.0);
}`;

export class Film {
  constructor(renderer, low) {
    this.renderer = renderer; this.low = low; this.size = new THREE.Vector2();
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, stencilBuffer: false });
    this.rt.texture.colorSpace = THREE.SRGBColorSpace; // 8-bit sRGB: the scene's output, decoded to linear when sampled
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, defines: low ? {} : { HALATION: 1 }, depthTest: false, depthWrite: false,
      uniforms: { tFrame: { value: this.rt.texture }, uPx: { value: new THREE.Vector2() }, uTime: { value: 0 }, uGrain: { value: 0.05 }, uVig: { value: 0.55 }, uAmt: { value: 1 } },
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); // one triangle over the screen
    this.quad = new THREE.Mesh(g, this.mat); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
    this.calm = false;
  }
  render(scene, camera, t) {
    const r = this.renderer; r.getDrawingBufferSize(this.size);
    if (this.rt.width !== this.size.x || this.rt.height !== this.size.y) { this.rt.setSize(this.size.x, this.size.y); this.mat.uniforms.uPx.value.set(1 / this.size.x, 1 / this.size.y); }
    this.mat.uniforms.uTime.value = this.calm ? 0 : (t % 61) * 0.37; // grain moves at the frame, not the clock (held still when calm)
    r.setRenderTarget(this.rt); r.render(scene, camera); r.setRenderTarget(null); r.render(this.scene, this.cam);
  }
  dispose() { this.rt.dispose(); this.mat.dispose(); this.quad.geometry.dispose(); }
}
