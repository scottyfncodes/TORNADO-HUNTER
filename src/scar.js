// The track it leaves (2.48). Until now the storm crossed a field and the field did not remember. Wherever its foot has been the
// ground is torn to bare soil, the crop beside it laid flat, from the first contact to the kill: one 512 x 512 mask over the whole
// country (6 m a texel), painted as it goes and sent to the GPU a few times a second. The ground, the roads and the standing crop
// (src/world.js, src/crops.js) each read it once; their shaders break its edge up, so nothing is drawn over anything
import * as THREE from '../vendor/three.module.min.js';
import { WORLD } from './config.js';

const N = 512, HALF = WORLD.size / 2, TEXEL = WORLD.size / N, EVERY = 0.2; // s between uploads
export class Scar {
  constructor() {
    this.data = new Uint8Array(N * N); this.dirty = false; this.t = 0;
    const t = this.tex = new THREE.DataTexture(this.data, N, N, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  }
  // a pass of the foot: whole within r, gone by 1.5 r. Never lighter than it was
  paint(x, z, r) {
    const R = r * 1.5, i0 = Math.max(0, Math.floor((x - R + HALF) / TEXEL)), i1 = Math.min(N - 1, Math.ceil((x + R + HALF) / TEXEL)), j0 = Math.max(0, Math.floor((z - R + HALF) / TEXEL)), j1 = Math.min(N - 1, Math.ceil((z + R + HALF) / TEXEL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot((i + 0.5) * TEXEL - HALF - x, (j + 0.5) * TEXEL - HALF - z), k = Math.min(1, Math.max(0, (R - d) / (R - r))), v = Math.round(255 * k * k * (3 - 2 * k)), o = j * N + i;
      if (v > this.data[o]) { this.data[o] = v; this.dirty = true; }
    }
  }
  at(x, z) { const i = Math.floor((x + HALF) / TEXEL), j = Math.floor((z + HALF) / TEXEL); return i < 0 || j < 0 || i >= N || j >= N ? 0 : this.data[j * N + i] / 255; }
  update(dt) { this.t -= dt; if (this.dirty && this.t <= 0) { this.t = EVERY; this.dirty = false; this.tex.needsUpdate = true; } }
  reset() { this.data.fill(0); this.dirty = false; this.t = 0; this.tex.needsUpdate = true; }
}
const UV = `(vW.xz+${HALF.toFixed(1)})/${WORLD.size.toFixed(1)}`;
// torn(): 0 untouched .. 1 bare; g: something rough to break the edge with. The soil: dark, wet-turned, clods and drag marks in it
export const SCAR = `uniform sampler2D uScar;
  float torn(float g){ float s=texture2D(uScar,${UV}).r; if(s<0.004) return 0.0; float n=texture2D(uNoise,vW.xz*0.023).r*0.6+texture2D(uNoise,vW.zx*0.071).r*0.4; return smoothstep(0.42,0.62,s+(n-0.5)*0.85*(1.0-s*0.45)+g*0.12); }
  vec3 soil(vec3 c,float k,float g){ float n=texture2D(uNoise,vW.xz*vec2(0.19,0.05)).r, m=texture2D(uNoise,vW.xz*0.012).r; vec3 e=mix(vec3(0.085,0.052,0.03),vec3(0.21,0.135,0.075),clamp(n*0.7+m*0.5+g*0.9,0.0,1.0)); return mix(c,e,k); }`;
