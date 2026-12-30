// The plains: terrain mesh, one baked ground texture (fields, roads, towns), instanced props the storm can eat.
import * as THREE from '../vendor/three.module.min.js';
import { WORLD, FEEL } from './config.js';
import { box, cyl, cone, blob, octa, open, dome, prism, merge, rng, cowGeo } from './geo.js';
import { HERO } from './props.js';
import { detailPattern, pack, CROP_GROUND } from './ground.js';
import { TREES } from './trees.js';
import { planBelts, beltDetour, beltBand } from './windbreaks.js';
import { AIR, SHADE, SHADOW_SIZE } from './sky.js';
import { MODELS } from './rig.js';
import { Wreck, PLAN } from './wreck.js';
import { Scar, SCAR } from './scar.js';

const HALF = WORLD.size / 2, N = 129, CELL = WORLD.size / (N - 1);
const HW0 = { x: -HALF, z: -1180 }, HW1 = { x: HALF, z: 1020 };
const HWL = Math.hypot(HW1.x - HW0.x, HW1.z - HW0.z), HWD = { x: (HW1.x - HW0.x) / HWL, z: (HW1.z - HW0.z) / HWL };

export const TOWNS = {
  pete: { name: 'Hadley', x: -256, z: -256, from: [0.72, 0.69] },
  agnes: { name: 'Coldwater', x: 256, z: -768, from: [-0.45, 0.89] },
  sisters: { name: 'Marrow Creek', x: -768, z: 256, from: [0.93, -0.37] },
};

const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const gridDist = (v) => { const m = (((v - WORLD.roadOffset) % WORLD.roadSpacing) + WORLD.roadSpacing) % WORLD.roadSpacing; return Math.min(m, WORLD.roadSpacing - m); };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hwDist = (x, z) => Math.abs((x - HW0.x) * HWD.z - (z - HW0.z) * HWD.x);

async function loadImageData(url) {
  const img = new Image(); img.src = url; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  return x.getImageData(0, 0, c.width, c.height);
}
async function loadGLB(url) {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf);
  const jsonLen = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const bin = 20 + jsonLen + 8, prim = json.meshes[0].primitives[0];
  const view = (i, Type, n) => { const a = json.accessors[i], bv = json.bufferViews[a.bufferView]; return new Type(buf.slice(bin + (bv.byteOffset || 0), bin + (bv.byteOffset || 0) + a.count * n * Type.BYTES_PER_ELEMENT)); };
  return { position: view(prim.attributes.POSITION, Float32Array, 3), uv: view(prim.attributes.TEXCOORD_0, Float32Array, 2), index: view(prim.indices, json.accessors[prim.indices].componentType === 5125 ? Uint32Array : Uint16Array, 1) };
}

// ---- object kit: one chunky silhouette each -------------------------------------------------
const C = { red: '#a3352b', roof: '#33393b', cream: '#e9dfc4', white: '#f1eee2', tin: '#aab3b4', wood: '#7a5a3a', dark: '#2a2f30', wheat: '#d9b45a', leaf: '#5f8f3c', leaf2: '#7aa846', pine: '#417548', trunk: '#5a4330', brick: '#9a5a44', teal: '#3f7f86', mustard: '#c99a2e', hide: '#f1eee2' };
const ROOM = 4; // 2.44: m between building footprints, at the least: more than a truck is wide, so no pocket between them holds one
const KIT = {
  barn: { r: 9, solid: 1, g: () => merge([box(12, 6, 16, C.red, 0, 3, 0), prism(13.5, 5, 17, C.roof, 0, 6, 0), box(4, 4.4, 0.4, C.white, 0, 2.2, 8.1), box(1.6, 1.6, 0.4, C.white, 0, 7.6, 8.4)]) },
  silo: { r: 3.6, solid: 1, g: () => merge([cyl(3, 3, 14, C.tin, 0, 7, 0, 10), dome(3.1, C.white, 0, 14, 0)]) },
  house: { r: 6.5, solid: 1, g: () => merge([box(9, 5, 8, C.cream, 0, 2.5, 0), prism(10, 3.4, 9, C.brick, 0, 5, 0), box(1.4, 3, 1.4, C.brick, 2.4, 6.6, 1.5), box(1.6, 2.6, 0.3, C.teal, 0, 1.3, 4.1)]) },
  windmill: { r: 1.4, solid: 1, g: () => merge([cyl(0.25, 1.2, 12, C.dark, 0, 6, 0, 4), cyl(2.6, 2.6, 0.25, C.tin, 0, 12.2, 0.7, 10, Math.PI / 2), box(0.2, 1.6, 3, C.red, 0, 12.2, -1.6)]) },
  tower: { r: 4.5, solid: 1, g: () => merge([cyl(0.3, 0.5, 16, C.dark, 3, 8, 3, 4), cyl(0.3, 0.5, 16, C.dark, -3, 8, 3, 4), cyl(0.3, 0.5, 16, C.dark, 3, 8, -3, 4), cyl(0.3, 0.5, 16, C.dark, -3, 8, -3, 4), cyl(5, 5, 6, C.white, 0, 19, 0, 10), cone(5.4, 3, C.red, 0, 23.5, 0, 10), cyl(5.1, 5.1, 1.2, C.mustard, 0, 19, 0, 10)]) },
  elevator: { r: 8, oval: [11.5, 7.1, 30], solid: 1, g: () => merge([box(10, 24, 10, C.white, 0, 12, 0), box(6, 7, 6, C.tin, 0, 27.5, 0), prism(7, 2.5, 7, C.roof, 0, 31, 0), box(14, 9, 8, C.tin, 10, 4.5, 0), box(10.2, 2, 10.2, C.red, 0, 20, 0)]) },
  shop: { r: 7.5, solid: 1, g: () => merge([box(12, 6, 10, C.brick, 0, 3, 0), box(12.6, 1.4, 10.6, C.cream, 0, 6.7, 0), box(8, 2.6, 0.4, C.teal, 0, 1.6, 5.1), box(13, 0.5, 2.5, C.mustard, 0, 3.6, 6)]) },
  church: { r: 6.5, solid: 1, g: () => merge([box(8, 7, 14, C.white, 0, 3.5, 0), prism(9, 4, 15, C.roof, 0, 7, 0), box(3.4, 14, 3.4, C.white, 0, 7, 6), cone(2.8, 7, C.roof, 0, 17.5, 6, 4)]) },
  pole: { r: 0.5, solid: 1, g: () => merge([cyl(0.22, 0.28, 10, C.trunk, 0, 5, 0, 5), box(3.2, 0.25, 0.25, C.trunk, 0, 9.2, 0)]) },
  fence: { r: 2.6, soft: 1, drag: 0.94, g: () => merge([box(0.3, 1.5, 0.3, C.cream, -2.8, 0.75, 0), box(0.3, 1.5, 0.3, C.cream, 0, 0.75, 0), box(0.3, 1.5, 0.3, C.cream, 2.8, 0.75, 0), box(6, 0.2, 0.14, C.cream, 0, 1.25, 0), box(6, 0.2, 0.14, C.cream, 0, 0.7, 0)]) },
  bale: { r: 1.5, soft: 1, drag: 0.86, g: () => merge([cyl(1.25, 1.25, 1.7, C.wheat, 0, 1.25, 0, 10, 0, Math.PI / 2)]) },
  cow: { r: 1.4, soft: 1, drag: 0.9, g: () => cowGeo(), far: () => merge([box(1.2, 1.1, 2.4, C.hide, 0, 1.4, 0), box(1.22, 0.6, 0.9, '#22292a', 0, 1.55, 0.45), box(0.72, 0.72, 0.85, C.hide, 0, 1.85, 1.5), box(1.0, 0.95, 2.0, '#cfcabd', 0, 0.47, 0)]), cull: 700 }, // 2.34: four boxes past FAR_NEAR (48 triangles to 156), none past `cull`
  sign: { r: 1.2, soft: 1, drag: 0.96, g: () => merge([box(0.2, 2.6, 0.2, C.tin, 0, 1.3, 0), box(1.8, 1.2, 0.12, C.mustard, 0, 2.6, 0)]) },
  car: { r: 2.3, soft: 1, drag: 0.7, g: () => merge([box(1.9, 0.8, 4.2, C.teal, 0, 0.8, 0), box(1.7, 0.7, 2.1, C.cream, 0, 1.5, -0.2)]) },
  // the trees (2.36, src/trees.js): the near model is the hero prop (src/props.js), this the middle distance, `far` beyond farAt
  oak: { r: 1.0, tree: 1, veg: 1, g: TREES.oak.mid, far: TREES.oak.far, farAt: 1150, tall: 1, warp: 1 },
  pine: { r: 0.8, tree: 1, veg: 1, g: TREES.pine.mid, far: TREES.pine.far, farAt: 1150, tall: 0, warp: 0.6 },
  bush: { r: 1.0, soft: 1, drag: 0.985, veg: 1, g: TREES.bush.mid, far: TREES.bush.far, farAt: 900, tall: 0, warp: 0.5 },
  // roadside (2.20): scenery only (deco: never collided with, never eaten), drawn near the camera like the vegetation.
  // A span of power line is one instance: its pole, crossarm and insulators, and three wires sagging to the next pole 40 m on (+z)
  span: { deco: 1, veg: 1, range: 900, g: () => { const P = [cyl(0.17, 0.24, 9.5, '#6b5640', 0, 4.75, 0, 6), box(2.8, 0.18, 0.18, '#5a4836', 0, 9.0, 0), box(1.4, 0.12, 0.12, '#5a4836', 0, 8.3, 0, 0, 0, 0.6)];
    for (const x of [-1.2, 0, 1.2]) { P.push(cyl(0.07, 0.07, 0.32, '#cfd6d4', x, 9.25, 0, 5)); for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, sag = (t) => 9.35 - 1.6 * 4 * t * (1 - t); P.push(box(0.035, 0.035, 40 / 6 + 0.05, '#20262a', x, (sag(a) + sag(b)) / 2, (a + b) / 2 * 40, 0, Math.atan2(sag(a) - sag(b), 40 / 6))); } }
    return merge(P); } },
  rail: { deco: 1, veg: 1, range: 520, g: () => merge([box(0.22, 1.3, 0.22, '#7c6e5a', -3, 0.65, 0), box(0.22, 1.3, 0.22, '#7c6e5a', 3, 0.65, 0), box(6.2, 0.16, 0.1, '#a39780', 0, 1.1, 0), box(6.2, 0.16, 0.1, '#958a74', 0, 0.62, 0), box(0.18, 1.0, 0.1, '#958a74', 0, 0.75, 0, 0, 0, 0.9)]) },
  tuft: { deco: 1, veg: 1, range: 300, g: () => merge([cone(0.3, 1.3, C.wheat, 0, 0.65, 0, 3), cone(0.24, 1.0, '#e2c06a', 0.35, 0.5, 0.2, 3)]) },
};
// Issue #55: the grain elevator, longer than it is wide (its annex), is an oval (kit.oval: [the length between its end circles
// along its own +x, their radius, the radius of its sides]): two end circles joined by two wide arcs that meet them edge to
// edge, so it is round everywhere and has no flat side. (A capsule, flat-sided, held a truck pressed square into its side:
// the slide the way the nose points went back and forth along it.) ovalArc: the circle of the oval nearest (px, pz), which is
// the oval there: [its centre x, z, its radius] in the world
const ovalArc = (kit, x, z, rot, scale, px, pz) => {
  const [L0, r0, R0] = kit.oval, L = L0 * scale, r = r0 * scale, R = R0 * scale, h = L / 2, k = Math.sqrt((R - r) * (R - r) - h * h), c = Math.cos(rot), s = Math.sin(rot);
  const dx = px - x, dz = pz - z, lx = dx * c - dz * s, lz = dx * s + dz * c, sg = lz >= 0 ? 1 : -1, cz = -sg * k; // (local: +x along the annex)
  const [ax, az, ar] = Math.abs(lx - h) * k <= h * sg * (lz - cz) ? [h, cz, R] : lx < h ? [0, 0, r] : [L, 0, r]; // (its side, between the lines from that side's centre through the end circles' centres, or the end it is past)
  return [x + ax * c + az * s, z - ax * s + az * c, ar];
};
// the oval as collideRig meets it from (px, pz): that circle, carrying what the contact events read (the prop's own record as rec)
const ovalAt = (p, px, pz) => { const [x, z, r] = ovalArc(p.kit, p.x, p.z, p.rot, p.scale, px, pz); return { x, z, r, y: p.y, type: p.type, kit: p.kit, state: p.state, rec: p }; };

// the ground's light, shared with the crops (src/crops.js): storm shadow, warm haze, fog
// the light (2.15): the storm's shadow reaches across the ground toward you (it is lit from behind, as you see it), cool in the
// shadow and faintly warm where the light still reaches; the haze toward the gold horizon behind the storm warms with it
// 2.47: under that, the sun itself: it comes through gaps in the shelf in broad patches that drift over the country, warm where it
// lands, and whatever stands in it throws a shadow (src/sky.js, the sun's shadow map); out of it the ground is cool
export const LIT = `float grn=clamp((c.g-max(c.r,c.b))*5.0,0.0,1.0); c=mix(c,vec3(c.g*0.98,c.g*0.9,c.b*0.9+c.g*0.04),grn*0.5); // dry-country greens: grass that has had a summer
      vec3 alb=c; c*=uTint*(1.0+uFlash);
      float gap=smoothstep(0.42,0.68,texture2D(uNoise,vW.xz*0.00062+vec2(uTime*0.0035,uTime*0.002)).r), sunK=(0.3+0.7*gap)*uGoldK, shd=sunShade(vW);
      c*=mix(vec3(1.0),mix(vec3(0.66,0.76,0.84),vec3(0.8,0.8,0.78)+uGold*0.72,shd*sunK),uGoldK); c*=1.0-(1.0-shd)*0.3*(1.0-uGoldK);
      vec2 rel=vW.xz-uTor.xy; float sa=-dot(rel,uTorDir), sc=dot(rel,vec2(-uTorDir.y,uTorDir.x)), td=length(vec2(sc,(sa-uTor.z*1.4)*0.62));
      float sh=(0.46+0.54*smoothstep(uTor.z*0.6,uTor.z*4.5,td))*(0.8+0.2*smoothstep(uTor.z*2.0,uTor.z*9.0,td)); sh=mix(1.0,sh,uGoldK);
      c*=sh*mix(vec3(0.78,0.87,0.97),vec3(1.0),smoothstep(0.46,1.0,sh))*mix(vec3(1.0),vec3(1.05,1.0,0.92),uGoldK*0.6*smoothstep(0.85,1.0,sh));
      vec2 hr=vW.xz-uHead.xy; float ha=dot(hr,uHead.zw), hs=abs(dot(hr,vec2(-uHead.w,uHead.z)));
      c+=alb*vec3(1.0,0.9,0.72)*uHeadK*0.46*smoothstep(-1.0,4.0,ha)*(1.0-smoothstep(16.0,48.0,ha))*(1.0-smoothstep(ha*0.15+1.2,ha*0.17+4.0,hs))*(1.0-ha*0.012); // the headlights (2.26)
      float dd=distance(vW,cameraPosition), f=smoothstep(uFogNear,uFogFar,dd);
      c=mix(c,airCol(normalize(vW.xz-cameraPosition.xz+vec2(1e-4))),1.0-(1.0-f)*(1.0-f*0.5)); gl_FragColor=vec4(c,1.0);
      #include <colorspace_fragment>`;
// 2.48.1: centroid, here and in what the roads and the crops pass on. The picture has four samples a pixel (2.47), and at the edge of a
// triangle the pixel's middle can lie outside it: read there, a road seen edge on was thousands of times too bright (tests/strict.mjs)
export const HEAD = `uniform sampler2D uNoise; uniform vec3 uTint,uTor,uGold; uniform vec2 uTorDir; uniform float uFogNear,uFogFar,uFlash,uHeadK,uTime; uniform vec4 uHead; centroid varying vec3 vW;
  ${AIR} ${SHADE}`;
export const lightUniforms = (u) => ({ uNoise: u.uNoise, uTint: u.uTint, uFog: u.uFog, uFogNear: u.uFogNear, uFogFar: u.uFogFar, uFlash: u.uFlash, uTor: u.uTor, uTorDir: u.uTorDir, uGoldHaze: u.uGoldHaze, uGoldK: u.uGoldK, uHead: u.uHead, uHeadK: u.uHeadK, uGold: u.uGold, uTime: u.uTime, uSunDir: u.uSunDir, uShMap: u.uShMap, uShMat: u.uShMat, uShK: u.uShK }); // everything HEAD and LIT read
export const shadowDefines = (low) => (low ? {} : { SHADOWS: SHADOW_SIZE.toFixed(1) });

const CASTS = new Set(['barn', 'silo', 'house', 'windmill', 'tower', 'elevator', 'shop', 'church', 'pole', 'bale', 'cow', 'sign', 'car']); // what throws a shadow besides the trees near you and the vehicles
const FLY_MAX = 64;
const BELT_SEED = 20261130, BELT_FAR = 450; // m (2.37): from a windbreak's middle, past which its trees are drawn with the far model
const LOD_NEAR = 620; // m from a 512 m chunk's middle: chunks nearer than this draw the hero props (src/props.js), the rest the plain kit
const TREE_NEAR = 190; // m (2.36): trees nearer than this are drawn whole, one by one (World.nearTrees)
const NEAR_MAX = 256, HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
const FAR_NEAR = 560; // m (2.34): chunks further than this draw a kit's far model where it has one (the cattle: the nearest of them is 200 m off)
const dummy = new THREE.Object3D(), tmp = new THREE.Vector3();

export class World {
  constructor(scene, env) {
    this.scene = scene; this.env = env; this.group = new THREE.Group(); scene.add(this.group);
    this.heights = new Float32Array(N * N); this.events = []; this.flying = []; this.ripples = []; this.scar = new Scar(); // (2.48, src/scar.js)
  }

  async load(progress = () => {}) {
    const A = 'assets/models/';
    const names = ['terrain_height16.png', 'terrain_normal.png', 'terrain_splat.png', 'terrain_biomes.png', 'terrain_water.png', 'terrain_cliff.png', 'terrain_beach.png', 'terrain_forest.png', 'terrain_moisture.png', 'terrain_slope.png'];
    const [glb, scatter, coast, ...imgs] = await Promise.all([
      loadGLB(A + 'terrain.glb'),
      fetch(A + 'terrain_scatter.json').then((r) => r.json()),
      fetch(A + 'terrain_coastline.json').then((r) => r.json()),
      ...names.map((n) => loadImageData(A + n)),
    ]);
    progress(0.35);
    const masks = {}; names.forEach((n, i) => { masks[n.replace('terrain_', '').replace('.png', '')] = imgs[i]; });
    // heights + mesh
    const pos = glb.position;
    for (let i = 0; i < N * N; i++) { pos[i * 3] *= WORLD.scale; pos[i * 3 + 2] *= WORLD.scale; pos[i * 3 + 1] *= WORLD.yScale; this.heights[i] = pos[i * 3 + 1]; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(glb.uv, 2)); g.setIndex(new THREE.BufferAttribute(glb.index, 1));
    g.computeBoundingSphere();
    this.layout(scatter);
    const canvas = this.bake(masks, coast);
    progress(0.7);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.flipY = false;
    const u = this.env.uniforms;
    const shared = lightUniforms(u), defines = shadowDefines(this.env.low);
    // 2.35: the ground up close (src/ground.js): four detail patterns in one texture, mixed by the material mask, read at two
    // scales and angles so the repeat does not show, and faded out by 160 m. Four reads a pixel: the map, the mask, the detail
    // twice. The patterns take a fifth of a second to make, so until the title is up the texture is a 1x1 mid-grey (no change to
    // the ground). A texture's size is fixed once it is on the GPU, so the patterns then go in a new one that replaces it; the
    // ground and the roads share the uniform, so swapping its value swaps both (tests/perf.mjs checks it lands)
    const tex = (data, n) => { const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (n > 1) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; } t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    const detail = tex(new Uint8Array([128, 128, 128, 128]), 1), uDetail = { value: detail };
    // (src/main.js calls this once the title is up: one pattern at a time, a few frames apart, so no frame is held long)
    this.finishGround = () => { if (this.detailData) return; const out = this.detailData = new Uint8Array(512 * 512 * 4); let i = 0;
      const next = () => { pack(out, i, detailPattern(i, 512)); if (++i < 4) return setTimeout(next, 30); const old = uDetail.value; uDetail.value = this.detail = tex(out, 512); old.dispose(); this.groundReady = true; }; next(); }; // (groundReady: tests wait for it before a seeded fight, src/main.js frame)
    const mat = new THREE.DataTexture(this.matMask, 512, 512); mat.generateMipmaps = true; mat.minFilter = THREE.LinearMipmapLinearFilter; mat.magFilter = THREE.LinearFilter; mat.needsUpdate = true;
    this.detail = detail;
    this.ground = new THREE.Mesh(g, new THREE.ShaderMaterial({
      defines, uniforms: { uMap: { value: map }, uMat: { value: mat }, uDetail, uScar: { value: this.scar.tex }, ...shared },
      vertexShader: `centroid varying vec2 vUv; centroid varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${HEAD} ${SCAR} uniform sampler2D uMap, uMat, uDetail; centroid varying vec2 vUv;
        void main(){ vec3 c=texture2D(uMap,vUv).rgb;
          vec4 m=texture2D(uMat,(vW.xz+${HALF.toFixed(1)})/${WORLD.size.toFixed(1)}); m/=max(dot(m,vec4(1.0)),1e-3);
          vec4 t=mix(texture2D(uDetail,vW.xz*0.19),texture2D(uDetail,mat2(0.8,0.6,-0.6,0.8)*vW.xz*0.47),0.42);
          float fade=1.0-smoothstep(25.0,160.0,distance(vW,cameraPosition)), det=dot(m,t)-0.5;
          c*=1.0+det*1.5*fade; c+=det*fade*m.x*vec3(0.05,0.035,0.0); // the straw catches a little warmth
          float g=(t.b-0.5)*fade, k=torn(g); if(k>0.0) c=soil(c,k*0.93,g+(t.a-0.5)*fade); // where the storm has been (src/scar.js)
          ${LIT} }`,
    }));
    if (this.env.low) { // weak GPU: one texture read a pixel (the mottling is in the map since 2.35)
      this.ground.material.fragmentShader = `${HEAD} uniform sampler2D uMap; centroid varying vec2 vUv; void main(){ vec3 c=texture2D(uMap,vUv).rgb; ${LIT} }`;
    }
    // roads as their own draped strips: the ground texture is 1.5 m a texel, a road edge has to be sharper than that
    // 2.35: each strip vertex also says where across the road it is (-1 to 1) and what kind of road: 0 gravel, 1 the highway,
    // 2 a town street, 3 paint. The shader makes the crown, the wheel tracks, the loose gravel and the edge lines from them
    const rp = [], rc = [], ri = [], rs = [], col = (h) => { const k = new THREE.Color(h); return [k.r, k.g, k.b]; };
    const strip = (x0, z0, x1, z1, half, mid, edge, lift, kind = 0) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / (this.env.low ? 48 : 20)), dx = (x1 - x0) / len, dz = (z1 - z0) / len, px = -dz, pz = dx, cm = col(mid), ce = col(edge), base = rp.length / 3;
      for (let i = 0; i <= n; i++) { const t = i / n * len, cx = x0 + dx * t, cz = z0 + dz * t; for (const [o, cc] of [[-half, ce], [-half * 0.72, cm], [half * 0.72, cm], [half, ce]]) { const x = cx + px * o, z = cz + pz * o; rp.push(x, this.heightAt(x, z) + lift, z); rc.push(cc[0], cc[1], cc[2]); rs.push(o / half, kind); } }
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = base + i * 4 + k; ri.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
    };
    for (let v = WORLD.roadOffset - WORLD.roadSpacing * 3; v < HALF; v += WORLD.roadSpacing) { strip(v, -HALF, v, HALF, WORLD.roadHalf, '#d2c29a', '#a8946a', 0.16); strip(-HALF, v, HALF, v, WORLD.roadHalf, '#d2c29a', '#a8946a', 0.17); }
    strip(HW0.x, HW0.z, HW1.x, HW1.z, WORLD.highwayHalf, '#474d4e', '#3a3f40', 0.22, 1);
    for (const t of Object.values(TOWNS)) strip(t.x - 125, t.z, t.x + 125, t.z, 8, '#50575a', '#454b4d', 0.24, 2);
    for (let sd = 10; sd < HWL - 10; sd += 22) { const x = HW0.x + HWD.x * sd, z = HW0.z + HWD.z * sd; strip(x, z, x + HWD.x * 10, z + HWD.z * 10, 0.4, '#e8b93a', '#e8b93a', 0.3, 3); }
    const rgeo = new THREE.BufferGeometry(); rgeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rgeo.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rgeo.setAttribute('aS', new THREE.Float32BufferAttribute(rs, 2)); rgeo.setIndex(ri);
    this.roads = new THREE.Mesh(rgeo, new THREE.ShaderMaterial({
      defines: { ...defines }, uniforms: { ...shared, uDetail, uScar: { value: this.scar.tex } }, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: `attribute vec2 aS; centroid varying vec3 vC; centroid varying vec3 vW; centroid varying vec2 vS; void main(){ vC=color; vS=aS; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: this.env.low ? `${HEAD} centroid varying vec3 vC; void main(){ vec3 c=clamp(vC,0.0,1.0); ${LIT} }` : `${HEAD} ${SCAR} uniform sampler2D uDetail; centroid varying vec3 vC; centroid varying vec2 vS;
        void main(){ vec3 c=clamp(vC,0.0,1.0)*(0.86+0.28*texture2D(uNoise,vW.xz*0.33).r);
          float s=abs(vS.x), kind=floor(vS.y+0.5), near=1.0-smoothstep(25.0,170.0,distance(vW,cameraPosition)), gv=texture2D(uDetail,vW.xz*0.43).a-0.5;
          float wander=0.035*sin((vW.x+vW.z)*0.043)+0.02*sin((vW.x-vW.z)*0.11);
          if(kind<0.5){ // gravel: a crown, two packed wheel tracks, loose stone between and at the edges
            float tr=smoothstep(0.13,0.2,abs(s+wander))*(1.0-smoothstep(0.42,0.5,abs(s+wander)));
            c*=(1.0+0.07*(1.0-s*s))*mix(1.07,0.8,tr); c*=1.0+gv*mix(1.25,0.3,tr)*near;
          } else if(kind<2.5){ // asphalt: darker where the tyres run, chips of stone in it, and on the highway its edge lines
            float u=s/(kind<1.5?0.86:1.0), path=(1.0-smoothstep(0.05,0.11,min(abs(u-0.28),abs(u-0.72))))*step(u,1.0); // two tyre paths in each lane
            c*=mix(1.0,0.9,path)*(1.0+gv*0.28*near);
            if(kind<1.5) c=mix(c,vec3(0.62,0.6,0.55)*(0.9+0.2*gv),(smoothstep(0.855,0.87,s)-smoothstep(0.895,0.91,s))*0.85);
          }
          float k=torn(gv); if(k>0.0) c=soil(c,k*(kind<0.5?0.85:0.55+0.4*smoothstep(0.35,0.75,texture2D(uNoise,vW.xz*0.11).r)),gv); // (dirt thrown over the tarmac, not dug out of it)
          ${LIT} }`,
    }));
    this.roads.frustumCulled = false; this.group.add(this.roads);
    this.ground.frustumCulled = false; this.group.add(this.ground);
    // a skirt so the edge of the world is never a hole
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), new THREE.MeshBasicMaterial({ color: '#8a7a45' }));
    skirt.rotation.x = -Math.PI / 2; skirt.position.y = -2; this.group.add(skirt); this.skirt = skirt;
    this.buildProps();
    progress(1);
    return this;
  }

  // 2.47: only what stands near enough to throw a shadow into the lit square is drawn into it: a chunk is far wider than the square, and each costs a draw call
  shadowsNear(x, z, reach) {
    if (!this.casters || (this.castAt && Math.hypot(x - this.castAt.x, z - this.castAt.z) < 12)) return; this.castAt = { x, z };
    for (const { mesh, spots } of this.casters) mesh.castShadow = spots.some((p) => Math.abs(p.x - x) < reach && Math.abs(p.z - z) < reach);
  }
  heightAt(x, z) {
    const fx = Math.max(0, Math.min(N - 1.001, (x + HALF) / CELL)), fz = Math.max(0, Math.min(N - 1.001, (z + HALF) / CELL));
    const ix = fx | 0, iz = fz | 0, tx = fx - ix, tz = fz - iz, h = this.heights, i = iz * N + ix;
    return (h[i] * (1 - tx) + h[i + 1] * tx) * (1 - tz) + (h[i + N] * (1 - tx) + h[i + N + 1] * tx) * tz;
  }
  normalAt(x, z, out) { const e = 6; out.set(this.heightAt(x - e, z) - this.heightAt(x + e, z), 2 * e, this.heightAt(x, z - e) - this.heightAt(x, z + e)).normalize(); return out; }
  // 0 field, 1 gravel, 2 highway
  surfaceAt(x, z) { if (hwDist(x, z) < WORLD.highwayHalf) return 2; if (gridDist(x) < WORLD.roadHalf || gridDist(z) < WORLD.roadHalf) return 1; for (const k in TOWNS) { const t = TOWNS[k]; if (Math.abs(x - t.x) < 120 && Math.abs(z - t.z) < 70) return 1; } return 0; }
  nearestRoadLine(v) { return Math.round((v - WORLD.roadOffset) / WORLD.roadSpacing) * WORLD.roadSpacing + WORLD.roadOffset; }

  // ---- where things go (deterministic) ----
  layout(scatter) {
    const R = rng(20261111), P = []; this.placements = P; this.farms = [];
    const put = (type, x, z, rot = 0, scale = 1) => { if (Math.abs(x) < HALF - 20 && Math.abs(z) < HALF - 20) P.push({ type, x, z, rot, scale }); };
    const towns = Object.values(TOWNS), nearTown = (x, z, d) => towns.some((t) => Math.hypot(x - t.x, z - t.z) < d);
    // 2.44: room between buildings. Two buildings with less than a truck's width and a margin between their footprints make a
    // pocket a truck can drive into and not out of (a house overlapping the grain elevator held a truck for two minutes). The
    // footprints are the colliders: a circle, or for the grain elevator (Issue #55) the oval over its tower and annex. Its
    // model, the annex 17 m out to one side, keeps the room it had before the oval too (a circle over the tower, one over the
    // annex), so no building moved for it. What is measured is the room a new building (a circle) would have to the nearest
    const room = (type, x, z) => { const br = KIT[type].r; let m = Infinity; for (const q of P) { const k = KIT[q.type]; if (!k.solid) continue; const ar = k.r * q.scale;
      m = Math.min(m, Math.hypot(q.x - x, q.z - z) - ar - br);
      if (k.oval) { const [ox, oz, or] = ovalArc(k, q.x, q.z, q.rot, q.scale, x, z); m = Math.min(m, Math.hypot(q.x + Math.cos(q.rot) * 10 - x, q.z - Math.sin(q.rot) * 10 - z) - ar - br, Math.hypot(ox - x, oz - z) - or - br); } }
      return m; };
    for (const t of towns) {
      for (let i = -4; i <= 4; i++) { if (i === 0) continue; put('shop', t.x + i * 24, t.z + 19, 0); put(i % 2 ? 'shop' : 'house', t.x + i * 24, t.z - 19, Math.PI); }
      put('tower', t.x + 78, t.z + 58); put('elevator', t.x - 92, t.z - 56); put('church', t.x + 46, t.z - 62, Math.PI);
      for (let i = 0; i < 12; i++) {
        const a = R() * 6.283, d = 70 + R() * 55, ok = (x, z) => gridDist(x) > 12 && gridDist(z) > 12 && hwDist(x, z) > 16;
        if (!ok(t.x + Math.cos(a) * d * 1.3, t.z + Math.sin(a) * d)) continue; const rot = Math.floor(R() * 4) * 1.5708; // (the same draws as before 2.44: the rest of the world is where it was)
        // 2.44: one that would stand within ROOM of a building already there moves along its own line out from the middle of the
        // town, the least it has to (out first, then in), to where it has the room and the roads their clearance
        let dd = d; for (let k = 1; room('house', t.x + Math.cos(a) * dd * 1.3, t.z + Math.sin(a) * dd) < ROOM && k <= 60; k++) { const c = d + (k % 2 ? 1 : -1) * Math.ceil(k / 2); if (ok(t.x + Math.cos(a) * c * 1.3, t.z + Math.sin(a) * c)) dd = c; }
        const x = t.x + Math.cos(a) * dd * 1.3, z = t.z + Math.sin(a) * dd; if (room('house', x, z) >= ROOM) put('house', x, z, rot);
      }
      for (let i = 0; i < 6; i++) put('car', t.x - 90 + i * 34 + R() * 6, t.z + (i % 2 ? 9.5 : -9.5), Math.PI / 2 + (R() - 0.5) * 0.2);
      put('sign', t.x - 135, t.z + 10, Math.PI / 2); put('sign', t.x + 135, t.z - 10, -Math.PI / 2);
    }
    let tries = 0;
    while (this.farms.length < 16 && tries++ < 300) {
      const cx = this.nearestRoadLine((R() - 0.5) * (WORLD.size - 700)), cz = this.nearestRoadLine((R() - 0.5) * (WORLD.size - 700));
      const x = cx + (R() < 0.5 ? -1 : 1) * (70 + R() * 90), z = cz + (R() < 0.5 ? -1 : 1) * (60 + R() * 90);
      if (nearTown(x, z, 330) || hwDist(x, z) < 60 || this.farms.some((f) => Math.hypot(f.x - x, f.z - z) < 260)) continue;
      const rot = Math.floor(R() * 4) * 1.5708; this.farms.push({ x, z });
      // (2.44: the silos half a metre to two metres further out: the two stood 2.5 m apart and 3.4 m from the barn, a pocket a truck went into and not out of)
      put('barn', x, z, rot); put('silo', x + 15.5, z + 6.5); if (R() < 0.6) put('silo', x + 16, z - 5.5, 0, 0.8);
      put('house', x - 22, z + 16, rot + 1.5708); put('windmill', x - 8, z - 24, R() * 6.28);
      for (let i = 0; i < 6; i++) put('bale', x + 24 + (i % 3) * 3.2, z - 18 - Math.floor(i / 3) * 3.4, R() * 0.4);
      for (let i = 0; i < 11; i++) { const a = R() * 6.283, d = 42 + R() * 60; put('cow', x + Math.cos(a) * d, z + Math.sin(a) * d, R() * 6.28); }
      const fz = this.nearestRoadLine(z), side = z > fz ? 1 : -1;
      for (let i = -7; i <= 7; i++) if (Math.abs(i) > 1) put('fence', x + i * 6, fz + side * 10.5, 0);
      put('sign', x + 6, fz + side * 9, 0);
    }
    // the roads: power lines down some of them, fence runs along stretches of most (scenery only: deco kits)
    const ROADS = []; for (let v = WORLD.roadOffset - WORLD.roadSpacing * 3; v < HALF; v += WORLD.roadSpacing) ROADS.push(v);
    const open = (x, z, d) => Math.abs(x) < HALF - 60 && Math.abs(z) < HALF - 60 && !nearTown(x, z, 190) && hwDist(x, z) > d && !this.farms.some((f) => Math.hypot(f.x - x, f.z - z) < 150) && ROADS.every((r) => Math.abs(x - r) > 24 || Math.abs(z - r) > 24);
    ROADS.forEach((v, k) => { for (const along of [0, 1]) { // along 0: the road runs along z at x = v; 1: along x at z = v
      const at = (t, o) => (along ? [t, v + o] : [v + o, t]), rot = along ? Math.PI / 2 : 0;
      if ((k + along) % 2 === 0) { const side = R() < 0.5 ? 1 : -1; for (let t = -HALF + 80; t < HALF - 120; t += 40) { const [x, z] = at(t, side * 16), [x2, z2] = at(t + 40, side * 16); if (open(x, z, 30) && open(x2, z2, 30)) put('span', x, z, rot); } }
      if (!this.env.low) for (const side of [1, -1]) { let run = 0; /* fence runs: not on the low tier, where they cost the most for the least (tests/perf.mjs) */ for (let t = -HALF + 80; t < HALF - 80; t += 6.2) { if (run <= 0 && R() < 0.035) run = 10 + Math.floor(R() * 26); if (run > 0) { run--; const [x, z] = at(t, side * 12.5); if (open(x, z, 22)) put('rail', x, z, rot); } } }
    } });
    for (let s = 40; s < HWL - 40; s += 70) { const x = HW0.x + HWD.x * s - HWD.z * 14, z = HW0.z + HWD.z * s + HWD.x * 14; if (gridDist(x) > 10 && gridDist(z) > 10 && !nearTown(x, z, 60)) put('pole', x, z, Math.atan2(HWD.x, HWD.z)); }
    for (let i = 0; i < 46; i++) { const x = (R() - 0.5) * (WORLD.size - 200), z = (R() - 0.5) * (WORLD.size - 200); if (this.clear(x, z, 30) && !nearTown(x, z, 170)) for (let k = 0, n = 3 + Math.floor(R() * 3); k < n; k++) put('bale', x + (R() - 0.5) * 30, z + (R() - 0.5) * 30, R() * 3.14); }
    // herds out in the open: the plains are full of cattle, and the storm knows it
    for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * (WORLD.size - 300), z = (R() - 0.5) * (WORLD.size - 300); if (this.clear(x, z, 24) && !nearTown(x, z, 170)) for (let k = 0, n = 6 + Math.floor(R() * 6); k < n; k++) put('cow', x + (R() - 0.5) * 46, z + (R() - 0.5) * 46, R() * 6.28, 0.9 + R() * 0.25); }
    let i = 0;
    for (const v of scatter.vegetation) {
      i++; const sp = v.species, x = v.position[0] * WORLD.scale, z = v.position[2] * WORLD.scale;
      let type = null;
      if (sp === 'oak' && i % 3 === 0) type = 'oak'; else if (sp === 'pine' && i % 2 === 0) type = 'pine'; else if ((sp === 'bush' || sp === 'dry_bush') && i % 4 === 0) type = 'bush'; else if (sp === 'grass_tuft' && i % 2 === 0) type = 'tuft';
      if (!type || !this.clear(x, z, type === 'tuft' ? 8 : 14) || nearTown(x, z, 165) || this.farms.some((f) => Math.hypot(f.x - x, f.z - z) < 50)) continue;
      put(type, x, z, (v.rotation_y || 0) * 0.01745, 0.8 + (v.scale || 1) * 0.35);
    }
    this.plantBelts(P, nearTown);
  }
  // the windbreaks (2.37, src/windbreaks.js): planted last, from their own seed, so the rest of the world is as it was; they
  // stand clear of buildings, and whatever else stood where a belt tree goes (a scatter tree, a cow, a bale) is moved off
  plantBelts(P, nearTown) {
    const solids = P.filter((p) => KIT[p.type].solid).map((p) => ({ x: p.x, z: p.z, r: (KIT[p.type].r || 1) * p.scale }));
    const plan = planBelts(this.farms, { north: WORLD.north, rng: rng(BELT_SEED), gridDist, hwDist, nearTown, inWorld: (x, z) => Math.abs(x) < HALF - 40 && Math.abs(z) < HALF - 40, solids });
    const cell = new Map(), key = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8);
    for (const t of plan.trees) { const k = key(t.x, t.z); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(t); }
    const blocked = (p) => { const r = (KIT[p.type].r || 0.5) * p.scale + 2.5; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of cell.get((Math.floor(p.x / 8) + i) + ',' + (Math.floor(p.z / 8) + j)) || []) if (Math.hypot(t.x - p.x, t.z - p.z) < r + 1) return true; return false; };
    for (let i = P.length - 1; i >= 0; i--) if (!KIT[P[i].type].solid && blocked(P[i])) P.splice(i, 1);
    for (const t of plan.trees) P.push(t);
    this.belts = plan.belts;
  }
  // the opening to make for when a belt stands between (x, z) and (tx, tz), or null (src/windbreaks.js): for the convoy and the
  // autodrive. A run the storm has torn more than half away is no longer a wall
  beltDetour(x, z, tx, tz, prev = null) { return beltDetour(this.belts, x, z, tx, tz, (cp) => { let up = 0; for (const t of cp.trees) if (!t.rec || t.rec.state === 0) up++; return up > cp.trees.length * 0.5; }, prev); }
  clear(x, z, d) { return gridDist(x) > d && gridDist(z) > d && hwDist(x, z) > d + 4; }
  // 2.40: what the storm's damage is counted on (src/hunt.js): every building and pole, where it stands and how far it reaches
  structures() { return this.placements.filter((p) => KIT[p.type] && KIT[p.type].solid).map((p) => ({ type: p.type, x: p.x, z: p.z, r: (KIT[p.type].r || 1) * p.scale })); }

  // ---- one ground texture: fields from the terrain masks, then roads and yards drawn on top ----
  bake(m, coast) {
    const S = 1024, base = document.createElement('canvas'); base.width = base.height = S;
    const bx = base.getContext('2d'), img = bx.createImageData(S, S), d = img.data;
    const CROPS = [[214, 174, 70, 1.0, 12], [228, 190, 92, 0.9, 10], [205, 163, 62, 1.1, 14], [196, 176, 118, 1.3, 8], [108, 134, 70, 0, 0], [138, 156, 82, 0.8, 14], [150, 108, 72, 1.2, 16], [236, 200, 104, 1.0, 9], [120, 142, 76, 0, 0], [221, 182, 80, 1.0, 12]]; // (2.35: the three greens pulled from lime toward the graded palette: sage, olive)
    // 2.35: what each field stands on (src/ground.js) and how tall its crop grows: a mask of four ground materials and a height, each at 6 m
    const MAT = this.matMask = new Uint8Array(512 * 512 * 4), CH = this.cropHeight = new Uint8Array(512 * 512), towns = Object.values(TOWNS);
    const M = 257, at = (im, ix, iz, c = 0) => im.data[(iz * M + ix) * 4 + c];
    // 2.35: the two broad layers of mottling the ground shader used to read every pixel (22 m and 170 m across) are baked in here
    // instead, which frees those reads for the detail up close; the same function as the shader's, applied to sRGB values as the
    // shader applied it to linear ones (a factor f in linear light is f^(1/2.2) here)
    const nc = this.env.uniforms.uNoise.value.image, N0 = nc.width, nd = nc.getContext('2d').getImageData(0, 0, N0, N0).data;
    const noise = (u, v) => { u = ((u % N0) + N0) % N0; v = ((v % N0) + N0) % N0; const x0 = u | 0, y0 = v | 0, x1 = (x0 + 1) % N0, y1 = (y0 + 1) % N0, tx = u - x0, ty = v - y0;
      return ((nd[(y0 * N0 + x0) * 4] * (1 - tx) + nd[(y0 * N0 + x1) * 4] * tx) * (1 - ty) + (nd[(y1 * N0 + x0) * 4] * (1 - tx) + nd[(y1 * N0 + x1) * 4] * tx) * ty) / 255; };
    const MG = 513, mot = new Float32Array(MG * MG); // worked out on a 6 m grid and interpolated: the layers are 22 m and 170 m across
    for (let j = 0; j < MG; j++) for (let i = 0; i < MG; i++) { const wx = i / (MG - 1) * WORLD.size - HALF, wz = j / (MG - 1) * WORLD.size - HALF; mot[j * MG + i] = Math.pow(0.88 + 0.2 * noise(wx * 0.045 * N0, wz * 0.045 * N0) + 0.12 * noise(wx * 0.006 * N0, wz * 0.006 * N0), 1 / 2.2); }
    const H = this.heights, q = 256, CM = this.cropMap = new Uint8ClampedArray(512 * 512 * 4); // the crop map (2.20): each field's colour, and how much stands in it (src/crops.js)
    for (let py = 0; py < S; py++) {
      const wz = (py + 0.5) / S * WORLD.size - HALF, iz = Math.min(M - 1, (py / S * (M - 1)) | 0), hz = Math.min(N - 2, Math.max(1, (py / S * (N - 1)) | 0));
      for (let px = 0; px < S; px++) {
        const wx = (px + 0.5) / S * WORLD.size - HALF, ix = Math.min(M - 1, (px / S * (M - 1)) | 0), hx = Math.min(N - 2, Math.max(1, (px / S * (N - 1)) | 0));
        const cx = Math.floor((wx + HALF) / q), cz = Math.floor((wz + HALF) / q);
        let h = hash2(cx, cz), sub = 0;
        if (h < 0.5) { const along = hash2(cx + 91, cz + 17) < 0.5, f = along ? ((wx + HALF) / q) % 1 : ((wz + HALF) / q) % 1; sub = f < 0.5 ? 1 : 2; h = hash2(cx * 3 + sub, cz * 7 + sub * 5); }
        const ci = (h * CROPS.length) | 0, crop = CROPS[ci], dir = hash2(cx + 5 + sub, cz + 9) < 0.5;
        const row = crop[4] * Math.sin((dir ? wx : wz) * crop[3]);
        let r = crop[0] + row, g = crop[1] + row, b = crop[2] + row * 0.6;
        const ex = ((wx + HALF) % q), ez = ((wz + HALF) % q); if (ex < 4 || ez < 4) { r *= 0.72; g *= 0.78; b *= 0.72; } // field tracks
        const moist = (at(m.moisture, ix, iz) / 255 - 0.5) * 0.3; r *= 1 - moist * 0.5; b *= 1 - moist * 0.4;
        const forest = at(m.forest, ix, iz) / 255 * 0.3; r += (84 - r) * forest; g += (112 - g) * forest; b += (58 - b) * forest;
        const dirt = at(m.splat, ix, iz, 0) / 255 * 0.7; r += (128 - r) * dirt; g += (100 - g) * dirt; b += (70 - b) * dirt;
        const bio = 0.07; r += (at(m.biomes, ix, iz, 0) - r) * bio; g += (at(m.biomes, ix, iz, 1) - g) * bio; b += (at(m.biomes, ix, iz, 2) - b) * bio;
        const cliff = at(m.cliff, ix, iz) / 255; r += (120 - r) * cliff; g += (118 - g) * cliff; b += (112 - b) * cliff;
        const beach = at(m.beach, ix, iz) / 255 * 0.5; r += (214 - r) * beach; g += (196 - g) * beach; b += (150 - b) * beach;
        const water = at(m.water, ix, iz) / 255; r += (70 - r) * water; g += (104 - g) * water; b += (110 - b) * water;
        if (!(px & 1) && !(py & 1)) { const o = ((py >> 1) * 512 + (px >> 1)) * 4, track = ex < 4 || ez < 4, [gw, ch] = CROP_GROUND[ci];
          CM[o] = r; CM[o + 1] = g; CM[o + 2] = b; CM[o + 3] = track || !ch ? 0 : 255 * Math.max(0, (1 - water * 3) * (1 - beach * 3) * (1 - cliff * 2) * (1 - forest * 1.5) * (1 - dirt * 0.5)); // water, sand and rock: none; trees and bare earth only thin it; a ploughed field is bare (2.35)
          CH[o >> 2] = Math.min(255, ch * (0.85 + 0.3 * hash2(cx + 31 + sub, cz + 57)) * 200); // the crop's height in this field (src/crops.js): 200 is a metre
          // the ground under it: the field's own, then what the masks say is there instead, then tracks, roads, yards and towns
          let w0 = track ? 0 : gw[0], w1 = track ? 0.3 : gw[1], w2 = track ? 0.7 : gw[2], w3 = track ? 0 : gw[3]; // stubble, grass, soil, gravel
          const toward = (a, b, cc, dd, t) => { if (t <= 0) return; t = Math.min(1, t); w0 += (a - w0) * t; w1 += (b - w1) * t; w2 += (cc - w2) * t; w3 += (dd - w3) * t; };
          toward(0, 1, 0, 0, forest * 2); toward(0, 0, 1, 0, dirt + beach * 2 + water); toward(0, 0, 0, 1, cliff);
          toward(0, 0, 0, 1, Math.max(1 - smooth(6, 12, gridDist(wx)), 1 - smooth(6, 12, gridDist(wz)), 1 - smooth(10, 15, hwDist(wx, wz))));
          for (const f of this.farms) { const ax = (wx - f.x) / 44, az = (wz - f.z) / 36; if (ax * ax + az * az < 1) toward(0, 0.1, 0.5, 0.4, 1); }
          for (const t of towns) if (Math.abs(wx - t.x) < 125 && Math.abs(wz - t.z) < 75) { if (wx > t.x + 20 && wx < t.x + 70 && wz < t.z - 46) toward(0, 1, 0, 0, 1); else toward(0, 0.1, 0.2, 0.7, 1); }
          if (this.belts && this.belts.length) { const bb = beltBand(this.belts, wx, wz); if (bb.d < 10) { const k = 1 - smooth(5, 10, bb.d); // under a windbreak (2.37): grass and no crop; in its lane, a farm track
            if (bb.lane) toward(0, 0.3, 0.7, 0, k); else toward(0, 1, 0, 0, k); CM[o + 3] *= smooth(6, 10, bb.d); } }
          MAT[o] = w0 * 255; MAT[o + 1] = w1 * 255; MAT[o + 2] = w2 * 255; MAT[o + 3] = w3 * 255; }
        // light: hillshade from the height grid, micro-relief from the normal map, altitude from the heightmap
        const hi = hz * N + hx, shade = 1 + ((H[hi - 1] - H[hi + 1]) * 0.75 + (H[hi - N] - H[hi + N]) * 0.25) * 0.06;
        const micro = 0.94 + at(m.normal, ix, iz, 2) / 255 * 0.08, alt = 0.93 + at(m.height16, ix, iz) / 255 * 0.12, slope = 1 - at(m.slope, ix, iz) / 255 * 0.3;
        const gx = (px + 0.5) / S * (MG - 1), gz = (py + 0.5) / S * (MG - 1), gi = Math.min(MG - 2, gx | 0), gj = Math.min(MG - 2, gz | 0), ux = gx - gi, uz = gz - gj, q0 = gj * MG + gi;
        const mottle = (mot[q0] * (1 - ux) + mot[q0 + 1] * ux) * (1 - uz) + (mot[q0 + MG] * (1 - ux) + mot[q0 + MG + 1] * ux) * uz;
        const l = Math.max(0.6, Math.min(1.35, shade)) * micro * alt * slope * mottle, o = (py * S + px) * 4;
        d[o] = r * l; d[o + 1] = g * l; d[o + 2] = b * l; d[o + 3] = 255;
      }
    }
    bx.putImageData(img, 0, 0);
    const T = 2048, cv = document.createElement('canvas'); cv.width = cv.height = T;
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(base, 0, 0, T, T);
    const k = T / WORLD.size, X = (w) => (w + HALF) * k;
    c.lineCap = 'butt';
    for (const f of this.farms) { c.fillStyle = 'rgba(140,112,78,0.85)'; c.beginPath(); c.ellipse(X(f.x), X(f.z), 44 * k, 36 * k, 0, 0, 6.283); c.fill(); }
    for (const t of Object.values(TOWNS)) { c.fillStyle = 'rgba(150,140,118,0.9)'; c.fillRect(X(t.x - 125), X(t.z - 75), 250 * k, 150 * k); c.fillStyle = 'rgba(108,128,70,0.8)'; c.fillRect(X(t.x + 20), X(t.z - 72), 50 * k, 26 * k); }
    const line = (x0, z0, x1, z1, w, style, dash) => { c.strokeStyle = style; c.lineWidth = w * k; c.setLineDash(dash || []); c.beginPath(); c.moveTo(X(x0), X(z0)); c.lineTo(X(x1), X(z1)); c.stroke(); };
    for (let v = WORLD.roadOffset - WORLD.roadSpacing * 3; v < HALF; v += WORLD.roadSpacing) { line(v, -HALF, v, HALF, 17, 'rgba(120,104,70,0.55)'); line(-HALF, v, HALF, v, 17, 'rgba(120,104,70,0.55)'); }
    for (let v = WORLD.roadOffset - WORLD.roadSpacing * 3; v < HALF; v += WORLD.roadSpacing) { line(v, -HALF, v, HALF, 12, '#cdbd96'); line(-HALF, v, HALF, v, 12, '#cdbd96'); line(v - 2.2, -HALF, v - 2.2, HALF, 1.6, 'rgba(160,140,100,0.6)'); line(-HALF, v + 2.2, HALF, v + 2.2, 1.6, 'rgba(160,140,100,0.6)'); }
    line(HW0.x, HW0.z, HW1.x, HW1.z, 24, 'rgba(120,104,70,0.6)'); line(HW0.x, HW0.z, HW1.x, HW1.z, 17, '#43494a'); line(HW0.x, HW0.z, HW1.x, HW1.z, 1.6, '#e8b93a', [9 * k, 9 * k]);
    for (const t of Object.values(TOWNS)) line(t.x - 125, t.z, t.x + 125, t.z, 14, '#50575a');
    c.setLineDash([]);
    for (const pl of coast.polylines || []) { c.strokeStyle = '#d6c496'; c.lineWidth = 4; c.beginPath(); pl.forEach((p, i) => (i ? c.lineTo(X(p[0] * WORLD.scale), X(p[1] * WORLD.scale)) : c.moveTo(X(p[0] * WORLD.scale), X(p[1] * WORLD.scale)))); c.stroke(); }
    const mapC = document.createElement('canvas'); mapC.width = mapC.height = 384; mapC.getContext('2d').drawImage(cv, 0, 0, 384, 384); this.mapCanvas = mapC;
    this.bakeContact(c, k, X);
    return cv;
  }
  // 2.35: everything that stands on the ground darkens it where it meets it: buildings along their footprint, trees under the
  // crown, bales, cars, signs and fence lines in a soft ring. Baked into the ground texture, so it costs nothing to draw. (Not
  // cattle: they are smaller than a texel.) A prop the storm takes leaves its mark behind, as a building would.
  bakeContact(c, k, X) {
    const fp = {}; // each kit's footprint: half its width and depth, from its model
    const foot = (type) => fp[type] || (fp[type] = (() => { const g = this.kitGeo(type); g.computeBoundingBox(); const b = g.boundingBox; return [Math.max(0.4, (b.max.x - b.min.x) / 2), Math.max(0.4, (b.max.z - b.min.z) / 2), (b.max.x + b.min.x) / 2, (b.max.z + b.min.z) / 2]; })());
    // [darkness at the foot, how far it reaches out (m), a round footprint's radius where the model's box is the wrong shape]
    const STYLE = { barn: [0.42, 4.5], silo: [0.4, 2.6], house: [0.4, 3.8], tower: [0.3, 3.2], elevator: [0.45, 5], shop: [0.4, 3.6], church: [0.4, 4], windmill: [0.32, 1.6, 1.2],
      oak: [0.34, 1.8], pine: [0.3, 1.4], bush: [0.3, 1.2], bale: [0.36, 1.3], car: [0.36, 1.3], sign: [0.25, 0.9, 0.6], fence: [0.2, 0.8], pole: [0.25, 0.9, 0.5] }; // (not the roadside rails and line poles: thousands of them, each under a texel)
    const BOXY = new Set(['barn', 'house', 'shop', 'church', 'elevator', 'car', 'fence', 'rail']);
    c.save();
    for (const p of this.placements) {
      const st = STYLE[p.type]; if (!st) continue;
      const [a0, spread, round] = st, [hx0, hz0, ox, oz] = foot(p.type), hx = (round || hx0) * p.scale, hz = (round || hz0) * p.scale;
      c.setTransform(1, 0, 0, 1, X(p.x), X(p.z)); c.rotate(-p.rot); c.translate(ox * p.scale * k, oz * p.scale * k);
      // rings from the edge outward, each fainter: dark at the foot, nothing a few metres off
      const box = BOXY.has(p.type);
      // eight rings, each as faint as the others: the nearer the foot the more of them overlap, so it is darkest at the wall and
      // fades evenly to nothing `spread` metres out
      for (let i = 0, n = spread > 2 ? 8 : 4, a = 1 - (1 - a0) ** (1 / n); i < n; i++) { const g = spread * (1 - i / (n - 1)); c.fillStyle = `rgba(32,28,22,${a.toFixed(4)})`;
        if (box) c.fillRect(-(hx + g) * k, -(hz + g) * k, 2 * (hx + g) * k, 2 * (hz + g) * k); else { c.beginPath(); c.ellipse(0, 0, (hx + g) * k, (hz + g) * k, 0, 0, 6.283); c.fill(); } }
    }
    c.restore();
  }

  kitGeo(type) { const g = this.geoCache || (this.geoCache = {}); return g[type] || (g[type] = KIT[type].g()); } // a kit's plain model, made once
  buildProps() {
    const CH = 512, groups = new Map(), geos = {};
    for (const p of this.placements) { const k = p.belt !== undefined ? p.type + '|belt|' + p.belt : p.type + '|' + Math.floor(p.x / CH) + '|' + Math.floor(p.z / CH); /* 2.37: a windbreak's rows are their own meshes, culled together */ if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
    this.seenU = { value: new THREE.Vector4(0, 0, -1, 0) };
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    // things right in front of the lens dissolve instead of filling the screen
    // (2.50: and in the duel, what stands between the camera and your truck: uSeen is the truck as the camera has it, and how much)
    mat.onBeforeCompile = (sh) => { sh.uniforms.uSeen = this.seenU; sh.fragmentShader = 'uniform vec4 uSeen;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if (uSeen.w > 0.0) { float al = dot(-vViewPosition, uSeen.xyz) / dot(uSeen.xyz, uSeen.xyz), off = length(vViewPosition + uSeen.xyz * al) / (8.5 * max(al, 0.02));
        if (al < 0.95 && off < 1.0 && fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > max(0.07, smoothstep(0.6, 1.0, off)) + 1.0 - uSeen.w) discard; }
      float camD = length(vViewPosition); if (camD < 11.0 && fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > camD / 11.0 - 0.12) discard;`); };
    // 2.36: the trees' own material: the same light and the same dissolve in front of the lens, and in the vertex shader each
    // tree made its own (src/trees.js): turned, stretched, its crown's lumps pushed about and its green shifted, from a hash of
    // where it stands; about a third of the oaks grow up as cottonwoods (taller, narrower, yellower). And the wind: every tree
    // leans and sways toward the storm, harder the nearer it is, the tops furthest
    const u = this.env.uniforms; this.treeU = { uStorm: { value: new THREE.Vector4(0, 0, 1, 0) } };
    const treeMat = (kit) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.customProgramCacheKey = () => 'tree';
      m.onBeforeCompile = (sh) => { mat.onBeforeCompile(sh);
        // 2.47: leaves. The crown's lumps are broken up in the picture, not in the model: clumps lit and shaded by noise that is fixed
        // to the tree, their outline eaten into sprays, and the low sun coming through the leaves at the edge that faces it
        if (!this.env.low) { Object.assign(sh.uniforms, { uNoise: u.uNoise, uSunDir: u.uSunDir, uGold: u.uGold, uGoldK: u.uGoldK });
          sh.fragmentShader = 'uniform sampler2D uNoise; uniform vec2 uSunDir; uniform vec3 uGold; uniform float uGoldK; centroid varying vec4 vLeaf;\n' + sh.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
              float clump = texture2D(uNoise, vLeaf.xy * 0.19 + vLeaf.z * 0.13).r, spray = texture2D(uNoise, vLeaf.zy * 0.61 + vLeaf.x * 0.37).r, face = abs(dot(normalize(vNormal), normalize(vViewPosition)));
              if (vLeaf.w > 0.5) { if (face < 0.62 * smoothstep(0.36, 0.72, clump * 0.45 + spray * 0.55)) discard; diffuseColor.rgb *= 0.5 + 0.95 * smoothstep(0.2, 0.8, clump * 0.5 + spray * 0.5); }`)
            .replace('#include <opaque_fragment>', `if (vLeaf.w > 0.5) { vec3 sv = normalize((viewMatrix * vec4(uSunDir.x, 0.3, uSunDir.y, 0.0)).xyz); outgoingLight += diffuseColor.rgb * uGold * uGoldK * (1.0 - face) * (0.6 + 1.6 * spray) * smoothstep(-0.2, 0.9, dot(normalize(vNormal), sv) * 0.5 - sv.z * 0.6); }
              #include <opaque_fragment>`);
          sh.vertexShader = 'centroid varying vec4 vLeaf;\n' + sh.vertexShader; } Object.assign(sh.uniforms, { uTime: u.uTime, uStorm: this.treeU.uStorm, uTall: { value: kit.tall }, uWarp: { value: kit.warp } });
        sh.vertexShader = 'uniform float uTime, uTall, uWarp; uniform vec4 uStorm;\n' + sh.vertexShader
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            transformed.y *= 1.0 + tall * 0.28 + (h2 - 0.5) * 0.18; transformed.xz *= (1.0 + tall * 0.16 * leaf) * (0.88 + 0.24 * h3); // (a cottonwood: taller, its crown broader and rougher)
            transformed += leaf * uWarp * (1.0 + tall * 0.6) * vec3(sin(position.y * 0.9 + h2 * 6.283) * 0.4, sin(position.x * 0.8 + position.z * 0.7 + h3 * 6.283) * 0.3, cos(position.y * 0.8 + position.x * 0.5 + h1 * 6.283) * 0.4);`)
          .replace('#include <color_vertex>', `#include <color_vertex>
            vec3 ip = instanceMatrix[3].xyz; float h1 = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h1 * 91.7 + 0.31), h3 = fract(h1 * 37.3 + 0.77);
            float leaf = step(0.0, color.g - color.r), tall = uTall * step(0.64, h1); // (a leaf is green over red, however shaded; bark is red over green: tests/trees.test.mjs)
            vColor.rgb *= mix(vec3(1.0), (0.86 + 0.24 * h3) * mix(vec3(1.06, 1.0, 0.86), vec3(0.94, 1.0, 1.06), h2) * mix(vec3(1.0), vec3(1.12, 1.1, 0.8), tall), leaf);${this.env.low ? '' : ' vLeaf = vec4(position + h1 * 19.0, leaf);'}`)
          .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              mvPosition = instanceMatrix * mvPosition;
            #endif
            float hg = clamp(transformed.y / 7.0, 0.0, 1.4); hg *= hg;
            vec2 toS = uStorm.xy - mvPosition.xz; float dS = length(toS); vec2 dirS = toS / max(dS, 1.0);
            float pull = uStorm.w * (1.0 - smoothstep(uStorm.z * 1.2, uStorm.z * 9.0, dS)), tw = uTime * (1.4 + 2.6 * pull) + h1 * 6.283;
            mvPosition.xz += (dirS * pull * 0.9 + vec2(sin(tw), cos(tw * 0.83)) * (0.05 + 0.3 * pull)) * hg * 1.4;
            mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
      }; return m; };
    this.wreck = new Wreck(this, this.group, mat.onBeforeCompile, MODELS.wreckage, !!this.env.low); // 2.48: how the buildings come apart, and what is left of them (src/wreck.js)
    const treeMats = {}; this.nearT = {}; this.nearSet = new Set(); this.nearAt = null;
    this.chunks = []; this.casters = []; this.props = []; this.grid = new Map(); this.gcell = 96;
    for (const [key, list] of groups) {
      const [type, cx, cz] = key.split('|'), kit = KIT[type], plain = this.kitGeo(type), far = kit.far ? (geos['far:' + type] || (geos['far:' + type] = kit.far())) : null, hero = !this.env.low && HERO[type] ? (geos['hero:' + type] || (geos['hero:' + type] = HERO[type]())) : null, tree = kit.warp !== undefined, mesh = new THREE.InstancedMesh(tree ? plain : hero || plain, tree ? (treeMats[type] || (treeMats[type] = treeMat(kit))) : mat, list.length); // the hero props (src/props.js, 2.27) near the camera, the plain kit further out and on the low tier
      if (!this.env.low) { mesh.receiveShadow = !kit.deco; if (CASTS.has(type)) this.casters.push({ mesh, spots: list }); } // (2.47: castShadow is set by shadowsNear)
      mesh.userData.fly = 0; this.group.add(mesh); const belt = cx === 'belt', mx = belt ? list.reduce((a, p) => a + p.x, 0) / list.length : (+cx + 0.5) * CH, mz = belt ? list.reduce((a, p) => a + p.z, 0) / list.length : (+cz + 0.5) * CH;
      this.chunks.push({ type, mesh, x: mx, z: mz, belt, range: kit.veg ? kit.range || 1250 : kit.cull || 0, hero: tree ? null : hero, plain, far, farAt: belt ? BELT_FAR : kit.farAt || FAR_NEAR }); // (a windbreak reads as a mass past BELT_FAR: its trees go to the far model there)
      if (tree && hero && !this.nearT[type]) { const nm = new THREE.InstancedMesh(hero, treeMats[type], NEAR_MAX); nm.count = 0; nm.userData.fly = 0; nm.castShadow = nm.receiveShadow = true; this.group.add(nm); this.nearT[type] = nm; }
      list.forEach((p, i) => {
        const y = this.heightAt(p.x, p.z), rec = { type, kit, mesh, i, x: p.x, y, z: p.z, rot: p.rot, scale: p.scale, bx: p.x, by: y, bz: p.z, state: 0, r: (kit.r || 0) * p.scale, belt: p.belt !== undefined }; p.rec = rec;
        this.place(rec); if (kit.deco) return;
        this.props.push(rec);
        const gk = Math.floor(p.x / this.gcell) + ',' + Math.floor(p.z / this.gcell);
        if (!this.grid.has(gk)) this.grid.set(gk, []); this.grid.get(gk).push(rec);
      });
      mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 12;
    }
    for (const type in PLAN) for (const g of [this.kitGeo(type), geos['hero:' + type]]) if (g) this.wreck.building(g, type);
    this.wreck.warm(this.kitGeo('house'));
  }
  // 2.50: what to look through to (the truck), or nothing: eased, so a barn thins out and closes again
  seeThrough(camera, at, dt) { const u = this.seenU.value; if (at) { tmp.set(at.x, at.y + 1.2, at.z).applyMatrix4(camera.matrixWorldInverse); u.x = tmp.x; u.y = tmp.y; u.z = tmp.z; } u.w = Math.max(0, Math.min(1, u.w + (at ? 4 : -4) * dt)); }
  // distance culling for vegetation and cattle (frustum culling does the rest), and which model each chunk draws. `detail` (0.3..1,
  // src/governor.js) is the first thing a struggling device gives up: it shortens the ranges and brings the hero props and the
  // far cattle in toward the camera, but never inside the chunk you are in. A chunk with something in the air (thrown by the
  // storm or by your truck) is drawn whole and at its nearest model, wherever it is
  cull(camera, detail = 1) {
    const cx = camera.position.x, cz = camera.position.z, k = 0.55 + 0.45 * detail, hero = LOD_NEAR * k, far = FAR_NEAR * k;
    this.nearTrees(cx, cz, TREE_NEAR * k, camera);
    for (const c of this.chunks) { const d = Math.hypot(c.x - cx, c.z - cz), busy = c.mesh.userData.fly > 0;
      if (c.range) c.mesh.visible = busy || d < c.range * detail + (detail < 1 ? 280 : 360);
      if (c.hero) c.mesh.geometry = busy || d < hero ? c.hero : c.far && d > c.farAt * k ? c.far : c.plain; // (2.27) the detail where it is seen; (2.36) trees have a third, far out
      else if (c.far) c.mesh.geometry = busy || d < (c.farAt || FAR_NEAR) * k ? c.plain : c.far; }
  }
  // 2.36: the trees near you, one by one. Trees within `R` are drawn whole (src/trees.js's near model) by one instanced mesh per
  // kind, and hidden in their chunk, which draws the rest at the middle or far model: the detail goes to the few dozen trees
  // you can see it on, not to every tree in a 512 m chunk. A tree that leaves the ground (the storm, your truck) leaves the
  // ring at once and its chunk copy, which the flight moves, takes over; one that falls out of range goes back to its chunk
  nearTrees(cx, cz, R, camera = null) {
    if (!this.nearSet) return; let dirty = false;
    for (const p of this.nearSet) if (p.state !== 0) { this.nearSet.delete(p); dirty = true; }
    // (2.37) only the trees the camera faces, with 20 degrees to spare either side and everything within 30 m: the ring is
    // drawn as one mesh, and every tree in it costs its vertices whether it is on the screen or behind you
    let fx = 0, fz = 0, cone = -2; if (camera) { camera.getWorldDirection(tmp); const l = Math.hypot(tmp.x, tmp.z); if (l > 0.2) { fx = tmp.x / l; fz = tmp.z / l; cone = Math.cos(Math.min(Math.PI, Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) + 0.35)); } }
    const turned = this.nearAt && (fx * this.nearAt.fx + fz * this.nearAt.fz < 0.995 || Math.abs(cone - this.nearAt.cone) > 0.01);
    if (!this.nearAt || turned || Math.hypot(cx - this.nearAt.x, cz - this.nearAt.z) > 6 || this.nearAt.R !== R) {
      this.nearAt = { x: cx, z: cz, R, fx, fz, cone }; const want = new Set(), R2 = R * R, n = {};
      const faced = (p) => { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); return d < 30 || (dx * fx + dz * fz) / d > cone; };
      this.near(cx, cz, R, (p) => { if (p.state === 0 && this.nearT[p.type] && (p.x - cx) ** 2 + (p.z - cz) ** 2 < R2 && faced(p) && (n[p.type] = (n[p.type] || 0) + 1) <= NEAR_MAX) want.add(p); });
      for (const p of this.nearSet) if (!want.has(p)) { this.nearSet.delete(p); this.place(p); dirty = true; }
      for (const p of want) if (!this.nearSet.has(p)) { this.nearSet.add(p); p.mesh.setMatrixAt(p.i, HIDE); p.mesh.instanceMatrix.needsUpdate = true; dirty = true; }
    }
    if (!dirty) return;
    const at = {}; for (const t in this.nearT) at[t] = 0;
    for (const p of this.nearSet) { const nm = this.nearT[p.type]; dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.setScalar(p.scale); dummy.updateMatrix(); nm.setMatrixAt(at[p.type]++, dummy.matrix); }
    for (const t in this.nearT) { const nm = this.nearT[t]; nm.count = at[t]; nm.instanceMatrix.needsUpdate = true; nm.visible = nm.count > 0; if (nm.count) { nm.computeBoundingSphere(); nm.boundingSphere.radius += 12; } }
  }
  place(p, rx = 0, rz = 0, s = p.scale) { dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(rx, p.rot, rz); dummy.scale.setScalar(s); dummy.updateMatrix(); p.mesh.setMatrixAt(p.i, dummy.matrix); p.mesh.instanceMatrix.needsUpdate = true; }
  reset() { for (const p of this.props) if (p.state !== 0) { p.state = 0; p.x = p.bx; p.y = p.by; p.z = p.bz; this.place(p); p.mesh.frustumCulled = true; } for (const c of this.chunks) c.mesh.userData.fly = 0; this.flying.length = 0; this.events.length = 0; this.scar.reset(); if (this.wreck) this.wreck.reset(); }

  near(x, z, radius, fn) {
    const g = this.gcell, x0 = Math.floor((x - radius) / g), x1 = Math.floor((x + radius) / g), z0 = Math.floor((z - radius) / g), z1 = Math.floor((z + radius) / g);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const list = this.grid.get(cx + ',' + cz); if (list) for (let i = 0; i < list.length; i++) fn(list[i]); }
  }
  launch(p, vx, vy, vz) { if (p.state === 0) { this.flying.push(p); p.mesh.userData.fly++; } p.mesh.frustumCulled = false; p.state = 3; p.vx = vx; p.vy = vy; p.vz = vz; p.tx = Math.random() * 6; p.tz = Math.random() * 6; p.spin = 2 + Math.random() * 5; }

  // the storm eats whatever its base passes over
  feed(storm) {
    const R = storm.eatRadius;
    this.near(storm.x, storm.z, R + 10, (p) => {
      if (p.state !== 0) return; const dx = p.x - storm.x, dz = p.z - storm.z, d2 = dx * dx + dz * dz; if (d2 > (R + p.r) * (R + p.r)) return; const big = !!p.kit.solid && p.r > 3;
      this.events.push({ kind: 'rip', x: p.x, y: p.y, z: p.z, big, cow: p.type === 'cow', type: p.type });
      if (big && this.wreck && PLAN[p.type]) { p.state = 2; const c = p.mesh.geometry; this.place(p, 0, 0, 0); this.wreck.start(p, c, storm); return; } // 2.48: a building comes apart
      if (this.flying.length >= FLY_MAX + (p.type === 'cow' ? 24 : p.belt ? 16 : 0)) { p.state = 2; this.place(p, 0, 0, 0); return; } // (2.37: a torn windbreak gets a little more room in the air)
      p.state = 1; p.mesh.userData.fly++; p.mesh.frustumCulled = false; p.ang = Math.atan2(dz, dx); p.rad = Math.sqrt(d2); p.h = 0; p.life = 0; p.climb = 14 + Math.random() * 22; p.tx = 0; p.tz = 0; p.spin = 1 + Math.random() * 3; p.storm = storm; this.flying.push(p);
    });
  }

  // rig against props: soft things fly, trees snap at speed, buildings stop you
  collideRig(rig) {
    const out = [], solid = [], near = [];
    const take = (p) => {
      if (p.state !== 0) return; const dx = rig.x - p.x, dz = rig.z - p.z, rr = p.r + 1.5, d2 = dx * dx + dz * dz; if (d2 > rr * rr) { if (!p.kit.soft && !p.kit.tree && d2 < (rr + 4) * (rr + 4)) near.push(p); return; } // (a building just clear of it: a push out of another may put it there)
      const sp = Math.hypot(rig.vx, rig.vz);
      if (p.kit.soft || (p.kit.tree && sp > 13)) { // at these speeds everything short of a building goes flying: it costs speed, never hull
        this.launch(p, rig.vx * 0.6 + (Math.random() - 0.5) * 8, 6 + sp * 0.16, rig.vz * 0.6 + (Math.random() - 0.5) * 8);
        const drag = p.kit.tree ? FEEL.smashTree : Math.max(FEEL.smashSoft, p.kit.drag); rig.vx *= drag; rig.vz *= drag; rig.speed *= drag;
        out.push({ kind: 'smash', dmg: 0, x: p.x, y: p.y, z: p.z, type: p.type, tree: !!p.kit.tree });
      } else solid.push(p);
    };
    if (this.wreck) this.wreck.over(rig, out); // (2.48: what is left of a building is driven through)
    this.near(rig.x, rig.z, 14, (p) => { if (!p.kit.oval) take(p); });
    // Issue #55: the grain elevator is an oval over its tower and annex, not a circle (its circle reached 8 m, its annex 17 m: a
    // truck went into the model). It takes part as the circle of the oval nearest the truck, so everything below treats it as
    // it treats any other building. Looked for further out than the rest: its far end circle is 11.5 m from its middle
    this.near(rig.x, rig.z, 26, (p) => { if (p.kit.oval && p.state === 0) take(ovalAt(p, rig.x, rig.z)); });
    if (!solid.length) return out;
    // 2.44: every solid thing it touches, together. Until 2.44 each was pushed out of in turn, and two buildings closer than a
    // truck is wide (a house beside the grain elevator) pushed it into each other every frame: it read 9 m/s and did not move,
    // forward or in reverse, for two minutes in a scripted fight. Now the contacts are settled over a few passes, and a truck
    // wedged in a pocket between two is put out of it the way the pocket opens
    const touch = (p) => { const dx = rig.x - p.x, dz = rig.z - p.z, rr = p.r + 1.5; return dx * dx + dz * dz < rr * rr - 1e-6; };
    const pushOut = (p) => { const dx = rig.x - p.x, dz = rig.z - p.z, d = Math.hypot(dx, dz) || 0.01, rr = p.r + 1.5; rig.x = p.x + dx / d * rr; rig.z = p.z + dz / d * rr; };
    const before = { x: rig.x, z: rig.z }; solid.push(...near);
    for (let pass = 0; pass < 4 && solid.some(touch); pass++) for (const p of solid) if (touch(p)) pushOut(p);
    if (solid.some(touch)) { // a pocket narrower than the truck: no spot clear of both, so the nearest that is: where their edges cross
      let bx = rig.x, bz = rig.z, bd = Infinity;
      for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
        const p = solid[i], q = solid[j], ra = p.r + 1.51, rb = q.r + 1.51, ex = q.x - p.x, ez = q.z - p.z, L = Math.hypot(ex, ez);
        if (L < 1e-6 || L > ra + rb || L < Math.abs(ra - rb)) continue;
        const a = (ra * ra - rb * rb + L * L) / (2 * L), h = Math.sqrt(Math.max(0, ra * ra - a * a)), mx = p.x + ex / L * a, mz = p.z + ez / L * a;
        for (const sg of [1, -1]) {
          const cx = mx - ez / L * h * sg, cz = mz + ex / L * h * sg, ahead = (cx - before.x) * rig.vx + (cz - before.z) * rig.vz > 0; // (the edge on the far side of the gap would put it through a gap narrower than itself)
          const d = Math.hypot(cx - before.x, cz - before.z) + (ahead ? 1e3 : 0);
          if (d < bd && !solid.some((o) => { const dx = cx - o.x, dz = cz - o.z, rr = o.r + 1.5; return dx * dx + dz * dz < rr * rr - 1e-6; })) { bd = d; bx = cx; bz = cz; }
        }
      }
      rig.x = bx; rig.z = bz; // (none found: it stays where the passes left it, and the slide below takes it out over the next frames)
    }
    // what it is against now, and the way out of the pocket if it is against more than one: away from all of them
    const against = solid.filter((p) => { const dx = rig.x - p.x, dz = rig.z - p.z, rr = p.r + 1.5 + 0.05; return dx * dx + dz * dz < rr * rr; });
    let ox = 0, oz = 0; for (const p of against) { const dx = rig.x - p.x, dz = rig.z - p.z, d = Math.hypot(dx, dz) || 0.01; ox += dx / d; oz += dz / d; }
    const wedged = against.length > 1, ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
    if (wedged) { // 2.44: against two or more at once, one response for all of them: what it had into any of them is taken away (none
      // given back as a bounce, which summed over the contacts pumped it to 50 m/s against the pocket's edge), then it slides out
      let most = 0;
      for (let pass = 0; pass < 3; pass++) for (const p of against) {
        const dx = rig.x - p.x, dz = rig.z - p.z, d = Math.hypot(dx, dz) || 0.01, nx = dx / d, nz = dz / d, into = -(rig.vx * nx + rig.vz * nz);
        if (into <= 0) continue; most = Math.max(most, into); rig.vx += nx * into; rig.vz += nz * into;
        if (pass === 0 && into > 12) out.push({ kind: 'crash', dmg: into > 30 ? 8 : 4, x: p.x, y: p.y, z: p.z, type: p.type });
      }
      if (most > 0) { rig.speed *= 0.55; rig.vx += ox * Math.min(most, 8) * 0.9; rig.vz += oz * Math.min(most, 8) * 0.9; }
      return out;
    }
    for (const p of against) {
      const dx = rig.x - p.x, dz = rig.z - p.z, d = Math.hypot(dx, dz) || 0.01, nx = dx / d, nz = dz / d, into = -(rig.vx * nx + rig.vz * nz);
      if (into <= 0) continue;
      rig.vx += nx * into * 1.25; rig.vz += nz * into * 1.25; rig.speed *= 0.55;
      // 2.44: pressed into it, you slide round it the way your nose points, instead of standing against it with the throttle
      // down and the wheel too slow to turn (a scripted driver stood against a barn for 70 s while the storm got all its wind back)
      const tx = -nz, tz = nx, side = Math.sin(rig.heading) * tx + Math.cos(rig.heading) * tz, k = side >= 0 ? 1 : -1;
      rig.vx += tx * k * Math.min(into, 8) * 0.9; rig.vz += tz * k * Math.min(into, 8) * 0.9; if (into > 12) out.push({ kind: 'crash', dmg: into > 30 ? 8 : 4, x: p.x, y: p.y, z: p.z, type: p.type });
    }
    return out;
  }

  update(dt, storm) {
    if (storm && storm.eats) { this.feed(storm); this.scar.paint(storm.x, storm.z, storm.eatRadius * 0.8); } this.scar.update(dt);
    if (this.wreck) this.wreck.update(dt, this.events);
    if (this.treeU) { if (storm && storm.alive) this.treeU.uStorm.value.set(storm.x, storm.z, storm.def.r0 * 2 + 18, storm.fade); else this.treeU.uStorm.value.w = 0; } // the wind in the trees (2.36)
    const F = this.flying;
    for (let i = F.length - 1; i >= 0; i--) {
      const p = F[i]; p.tx += dt * p.spin; p.tz += dt * p.spin * 0.7;
      if (p.state === 1) {
        const s = p.storm; p.life += dt; p.h += p.climb * dt; const v = Math.min(1, p.h / s.height);
        const target = s.radiusAt(v) * 1.2 + 3; p.rad += (target - p.rad) * Math.min(1, dt * 1.6);
        const w = s.spin * (1.3 + 26 / (p.rad + 8)); p.ang += w * dt; s.spineAt(v, tmp);
        p.x = s.x + tmp.x + Math.cos(p.ang) * p.rad; p.z = s.z + tmp.z + Math.sin(p.ang) * p.rad; p.y = s.groundY + p.h;
        if (v > 0.5 || p.life > 6 || !s.alive) { const tv = w * p.rad; this.launch(p, -Math.sin(p.ang) * tv + Math.cos(p.ang) * 12, 6, Math.cos(p.ang) * tv + Math.sin(p.ang) * 12); }
        this.place(p, p.tx, p.tz);
      } else if (p.state === 3) {
        p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y <= this.heightAt(p.x, p.z) && p.vy < 0) { p.state = 2; this.place(p, 0, 0, 0); this.events.push({ kind: 'land', x: p.x, y: p.y, z: p.z }); F.splice(i, 1); p.mesh.userData.fly--; continue; }
        this.place(p, p.tx, p.tz);
      } else { F.splice(i, 1); p.mesh.userData.fly--; }
    }
  }
}

export { HW0, HWD, hwDist, gridDist, KIT, ovalArc, ovalAt };
