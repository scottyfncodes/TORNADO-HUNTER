// Effects: ground telegraphs, the cable and its ring, flipbooks, dust, thrown chunks, data shards, shake, hit-stop,
// and what a hit looks like: sparks, flying debris, blast rings (all pooled, a draw call each).
import * as THREE from '../vendor/three.module.min.js';
import { PALETTE } from './config.js';
import { box, cyl, blob, merge, cowGeo } from './geo.js';
import { MODELS } from './rig.js';

const F = 'assets/fx/';
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), dummy = new THREE.Object3D(), _col = new THREE.Color();

function ringDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 18, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.72, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// one mesh of camera-facing dashes (tracers, sparks)
function streakMesh(n, color) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3));
  const idx = []; for (let i = 0; i < n; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 7; return m;
}
// (2.48.1: written out, not drawn on a canvas: a canvas keeps colour times alpha in bytes, so where the dot is nearly clear its white came
// back as any colour at all, and on an iPhone the trucks' dust was full of red, green and blue specks)
function softDot() {
  const N = 64, d = new Uint8Array(N * N * 4).fill(255);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const t = Math.max(0, Math.min(1, (Math.hypot(i + 0.5 - 32, j + 0.5 - 32) - 2) / 29)); d[(j * N + i) * 4 + 3] = Math.round(255 * (t < 0.5 ? 0.95 - t : 0.45 * (2 - 2 * t))); }
  const t = new THREE.DataTexture(d, N, N); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// 2.34: dust in one draw. Until now each puff was its own sprite and its own draw call, up to 150 of them when the convoy is
// throwing dust in a fight. Now the puffs are instances of one camera-facing quad, drawn exactly as the sprites were (the same
// soft dot, colour, opacity, size, turn and fog) and sorted far to near each frame, as three.js sorted the sprites
function shardGeo() { const g = new THREE.BoxGeometry(1.1, 0.5, 0.75), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = (k) => { const v = Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + k * 41.3) * 4375.85; return v - Math.floor(v) - 0.5; }; p.setXYZ(i, x + h(1) * 0.5, y + h(2) * 0.4, z + h(3) * 0.5); } g.computeVertexNormals(); return g; } // a broken piece: a box with no two corners square (2.47)
export class DustBatch {
  constructor(scene, tex, n) {
    this.n = n; this.items = Array.from({ length: n }, () => ({ on: false, t: 0, life: 1, size: 1, rise: 0, vx: 0, vz: 0, x: 0, y: 0, z: 0, rot: 0, r: 1, g: 1, b: 1 }));
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const attr = (k, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.aP = attr('aP', 4); this.aC = attr('aC', 4); g.instanceCount = 0; // aP: x, y, z, size; aC: r, g, b (linear), opacity; turn packed below
    this.aR = attr('aR', 1);
    this.mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: tex } }]), transparent: true, depthWrite: false, fog: true,
      vertexShader: `attribute vec4 aP; attribute vec4 aC; attribute float aR; varying vec2 vUv; varying vec4 vC;
        #include <fog_pars_vertex>
        void main() { vUv = uv; vC = aC; vec4 mvPosition = viewMatrix * vec4(aP.xyz, 1.0); float c = cos(aR), s = sin(aR); vec2 p = position.xy * aP.w;
          mvPosition.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y); gl_Position = projectionMatrix * mvPosition;
          vec4 nearer = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + min(aP.w * 0.8, -mvPosition.z * 0.4), 1.0); gl_Position.z = nearer.z / nearer.w * gl_Position.w; // (2.47: its depth is its near side's, so the ground no longer cuts a straight line through it)
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vC;
        #include <fog_pars_fragment>
        void main() { vec4 diffuseColor = vC * texture2D(map, vUv); gl_FragColor = diffuseColor;
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    this.mat.uniforms.map.value = tex;
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh);
    this.order = []; this._col = new THREE.Color();
  }
  get(x, y, z, size, color, life, rise, vx, vz) {
    const d = this.items.find((e) => !e.on) || this.items[(Math.random() * this.n) | 0];
    this._col.set(color); Object.assign(d, { on: true, t: 0, life, size, rise, vx, vz, x, y, z, rot: Math.random() * 6, r: this._col.r, g: this._col.g, b: this._col.b }); return d;
  }
  update(dt, camera) {
    const O = this.order; O.length = 0; const cp = camera.position;
    for (const d of this.items) { if (!d.on) continue; d.t += dt; if (d.t >= d.life) { d.on = false; continue; } d.y += d.rise * dt; d.x += d.vx * dt; d.z += d.vz * dt; d.dd = (d.x - cp.x) ** 2 + (d.y - cp.y) ** 2 + (d.z - cp.z) ** 2; O.push(d); }
    O.sort((a, b) => b.dd - a.dd); const P = this.aP.array, C = this.aC.array, R = this.aR.array;
    O.forEach((d, i) => { const k = d.t / d.life; P[i * 4] = d.x; P[i * 4 + 1] = d.y; P[i * 4 + 2] = d.z; P[i * 4 + 3] = d.size * (0.5 + k * 1.2); C[i * 4] = d.r; C[i * 4 + 1] = d.g; C[i * 4 + 2] = d.b; C[i * 4 + 3] = 0.6 * (1 - k); R[i] = d.rot; });
    this.mesh.geometry.instanceCount = O.length; this.aP.needsUpdate = this.aC.needsUpdate = this.aR.needsUpdate = true; this.mesh.visible = O.length > 0;
  }
}

class Flipbook {
  constructor(scene, tex, meta, atlas, n) {
    this.meta = meta; this.frames = Object.values(atlas.frames).map((f) => f.frame); this.W = tex.image.width; this.H = tex.image.height; this.items = [];
    for (let i = 0; i < n; i++) {
      const t = tex.clone(); t.needsUpdate = true;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
      s.visible = false; s.renderOrder = 8; scene.add(s); this.items.push({ s, t, time: 0, on: false, loop: false, fps: meta.fps, fade: 1 });
    }
  }
  play(x, y, z, sx, sy, opts = {}) {
    const it = this.items.find((i) => !i.on) || this.items[0];
    it.on = true; it.time = 0; it.loop = !!opts.loop; it.fps = opts.fps || this.meta.fps; it.life = opts.life || 0; it.follow = opts.follow || null;
    it.s.visible = true; it.s.position.set(x, y, z); it.s.scale.set(sx, sy, 1); it.s.center.set(0.5, opts.ground ? 0 : 0.5); it.s.material.rotation = opts.rot || 0; it.s.material.opacity = 1; it.s.material.color.set(opts.color || '#ffffff');
    return it;
  }
  update(dt) {
    for (const it of this.items) {
      if (!it.on) continue; it.time += dt; let f = Math.floor(it.time * it.fps);
      if (it.loop) { if (it.life && it.time > it.life) { it.on = false; it.s.visible = false; continue; } f %= this.frames.length; if (it.life) it.s.material.opacity = Math.min(1, (it.life - it.time) * 3); }
      else if (f >= this.frames.length) { it.on = false; it.s.visible = false; continue; }
      if (it.follow) it.s.position.copy(it.follow);
      const fr = this.frames[f]; it.t.repeat.set(fr.w / this.W, fr.h / this.H); it.t.offset.set(fr.x / this.W, 1 - (fr.y + fr.h) / this.H);
    }
  }
  stop() { for (const it of this.items) { it.on = false; it.s.visible = false; } }
}

export class Fx {
  constructor(scene, camera, world, shared, low = false) {
    this.scene = scene; this.camera = camera; this.world = world; this.shared = shared; this.low = low; this.fp = false; // fp: the camera is on the gun, so near things are drawn finer
    this.shakeAmt = 0; this.stopT = 0; this.slowT = 0; this.calm = false; this.flashCb = () => {};
    // telegraphs
    this.tele = [];
    const ringG = new THREE.RingGeometry(0.9, 1, 40), discG = new THREE.CircleGeometry(1, 32);
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: PALETTE.accent, transparent: true, opacity: 0.95, depthWrite: false, fog: false, side: THREE.DoubleSide }), mat2 = mat.clone(); mat2.opacity = 0.3;
      const ring = new THREE.Mesh(ringG, mat), disc = new THREE.Mesh(discG, mat2); g.add(ring, disc); g.rotation.x = -Math.PI / 2; g.visible = false; g.renderOrder = 4; ring.renderOrder = 4; disc.renderOrder = 4; scene.add(g);
      this.tele.push({ g, ring, disc, on: false });
    }
    // dust puffs
    this.dustTex = softDot(); this.dust = [];
    this.dustBatch = new DustBatch(scene, this.dustTex, low ? 72 : 150); this.dust = this.dustBatch.items; // (64 and 96 until 2.20: every wheel of the convoy raises dust now; one draw since 2.34)
    // wreckage the storm throws: real objects you can read, dodge and shoot (pooled)
    const W = '#f3ecd8', K = '#1b2224';
    this.hazGeo = {
      cow: cowGeo(),
      bale: merge([cyl(1.5, 1.5, 2.0, '#d9b45a', 0, 0, 0, 10, 0, Math.PI / 2)]),
      door: merge([box(4.2, 0.3, 2.6, '#a3352b', 0, 0, 0), box(4.3, 0.34, 0.3, W, 0, 0, 0), box(0.3, 0.34, 2.7, W, 0, 0, 0)]),
      sign: merge([box(3.2, 2.2, 0.2, '#3f8f5a', 0, 0, 0), box(3.4, 0.3, 0.24, W, 0, 0.95, 0), box(0.25, 3.6, 0.25, '#aab3b4', 0, -2.6, 0)]),
      car: merge([box(2.2, 0.9, 4.8, '#3f7f86', 0, 0, 0), box(2.0, 0.8, 2.4, '#e9dfc4', 0, 0.8, -0.2), box(2.3, 0.3, 0.3, '#c9cdca', 0, -0.3, 2.4), cyl(0.5, 0.5, 2.5, K, 0, -0.5, 1.5, 8, 0, Math.PI / 2), cyl(0.5, 0.5, 2.5, K, 0, -0.5, -1.5, 8, 0, Math.PI / 2)]),
      tree: merge([cyl(0.5, 0.75, 7, '#5a4330', 0, -2, 0, 6), cyl(0.12, 0.3, 3, '#4a3a2a', 0.6, -5.2, 0.3, 4), blob(3.6, '#4f7a35', 0, 2.6, 0), blob(2.6, '#62903f', 1.4, 3.6, 0.8), blob(2.4, '#3f6a2c', -1.3, 3.2, -0.9)]), // 2.42: uprooted, roots and all
      tractor: merge([box(1.8, 1.3, 3.6, '#3f8f3a', 0, 0.2, 0.3), box(1.7, 1.5, 1.6, '#3f8f3a', 0, 1.3, -1.0), box(1.5, 0.9, 1.4, '#16262a', 0, 1.5, -1.0), cyl(1.3, 1.3, 2.8, K, 0, -0.2, -1.1, 10, 0, Math.PI / 2), cyl(0.7, 0.7, 2.4, K, 0, -0.8, 1.6, 8, 0, Math.PI / 2), cyl(0.14, 0.14, 1.6, K, 0.5, 1.9, 1.2, 5), cyl(0.6, 0.6, 2.9, '#e8b21c', 0, -0.2, -1.1, 6, 0, Math.PI / 2)]),
    };
    // each piece has its own material so a hit can flash it and damage can char it
    this.haz = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(this.hazGeo.bale, new THREE.MeshLambertMaterial({ vertexColors: true })); m.visible = false; scene.add(m); this.haz.push({ m, on: false }); }
    // tracers
    this.TR = 28; this.tracerMesh = streakMesh(this.TR, '#ffe08a'); scene.add(this.tracerMesh);
    this.tracers = []; for (let i = 0; i < this.TR; i++) this.tracers.push({ on: false, a: new THREE.Vector3(), b: new THREE.Vector3(), t: 0, life: 0.1 });
    // sparks: short hot streaks thrown off whatever was just hit
    this.SP = low ? 20 : 44; this.sparkMesh = streakMesh(this.SP, '#ffd27a'); scene.add(this.sparkMesh);
    this.sparkList = []; for (let i = 0; i < this.SP; i++) this.sparkList.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, life: 0.3, w: 0.1 });
    // debris: bits of what you just destroyed, tumbling to the ground
    this.CH = low ? 24 : 80; // (44 until 2.48: buildings throw bits too now; it is one draw however many)
     this.chunkMesh = new THREE.InstancedMesh(shardGeo(), new THREE.MeshLambertMaterial({ flatShading: true }), this.CH); this.chunkMesh.frustumCulled = false; scene.add(this.chunkMesh);
    this.chunks = []; const cc = new THREE.Color('#888');
    for (let i = 0; i < this.CH; i++) { this.chunks.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, life: 1, size: 1, spin: 0 }); dummy.scale.setScalar(0); dummy.updateMatrix(); this.chunkMesh.setMatrixAt(i, dummy.matrix); this.chunkMesh.setColorAt(i, cc); }
    // blast rings: one expanding halo per explosion
    const ringTex = ringDot(); this.rings = [];
    for (let i = 0; i < 4; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, color: '#fff1c4', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); sp.visible = false; sp.renderOrder = 8; scene.add(sp); this.rings.push({ s: sp, on: false }); }
    // DOROTHY: a swarm of sensors, drawn over the funnel so you can watch them swirl inside it
    this.SW = 80; this.swarmMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.85), new THREE.MeshBasicMaterial({ color: '#4dff8f', depthTest: false, depthWrite: false, fog: false, transparent: true }), this.SW);
    this.swarmMesh.frustumCulled = false; this.swarmMesh.renderOrder = 4; this.swarmMesh.visible = false; scene.add(this.swarmMesh);
    this.swarm = { on: false }; this.swarmCenter = new THREE.Vector3();
    // rockets
    const rgeo = merge([cyl(0.28, 0.28, 2.2, W, 0, 0, 0, 6, Math.PI / 2), cyl(0.02, 0.3, 0.8, PALETTE.accent, 0, 0, 1.5, 5, Math.PI / 2), box(1.1, 0.08, 0.5, K, 0, 0, -0.9), box(0.08, 1.1, 0.5, K, 0, 0, -0.9)]);
    this.rockets = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(rgeo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.visible = false; scene.add(m); this.rockets.push({ m, on: false, p: new THREE.Vector3() }); }
    // flashes (muzzle, explosions): additive sprites
    this.flashes = []; for (let i = 0; i < 22; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dustTex, color: '#ffd27a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); sp.visible = false; sp.renderOrder = 8; scene.add(sp); this.flashes.push({ s: sp, on: false }); }
    // data shards
    this.SH = 48; this.shardMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.75), new THREE.MeshBasicMaterial({ color: PALETTE.signal, fog: false }), this.SH); this.shardMesh.frustumCulled = false; scene.add(this.shardMesh);
    this.shards = []; for (let i = 0; i < this.SH; i++) { this.shards.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 }); dummy.scale.setScalar(0); dummy.updateMatrix(); this.shardMesh.setMatrixAt(i, dummy.matrix); }
    // cables (0: the harpoon in flight; 1 to 4: the anchor lines, 2.42)
    this.cables = [0, 1, 2, 3, 4].map(() => {
      const SEG = 14, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3));
      const idx = []; for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: PALETTE.primary, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m); return { m, SEG };
    });
    // the ring on the ground at cable length, with chevrons that flow the way you must orbit
    const RS = 96, rg = new THREE.BufferGeometry(), rp = new Float32Array((RS + 1) * 6), ruv = new Float32Array((RS + 1) * 4), ridx = [];
    for (let i = 0; i <= RS; i++) { ruv.set([i / RS, 0, i / RS, 1], i * 4); if (i < RS) { const a = i * 2; ridx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.BufferAttribute(ruv, 2)); rg.setIndex(ridx);
    this.ring = new THREE.Mesh(rg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      uniforms: { uTime: shared.uTime, uColor: { value: new THREE.Color(PALETTE.primary) }, uDir: { value: 1 }, uAlpha: { value: 0 }, uReps: { value: 60 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime,uDir,uAlpha,uReps; uniform vec3 uColor; varying vec2 vUv;
        void main(){ float y=abs(vUv.y-0.5); float ch=fract(vUv.x*uReps*uDir - uTime*1.6 + y*1.5); float m=step(0.52,ch)*smoothstep(0.5,0.4,y);
          float rail=smoothstep(0.40,0.47,y); gl_FragColor=vec4(uColor,(m*0.6+rail*0.55)*uAlpha);
          #include <colorspace_fragment>
        }`,
    }));
    this.ring.frustumCulled = false; this.ring.renderOrder = 3; this.ring.visible = false; scene.add(this.ring); this.RS = RS;
    // shockwave + projectiles + stake
    this.wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: PALETTE.text, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); this.wave.rotation.x = -Math.PI / 2; this.wave.visible = false; this.wave.renderOrder = 5; scene.add(this.wave);
    this.pod = new THREE.Mesh(new THREE.OctahedronGeometry(1.6), new THREE.MeshBasicMaterial({ color: PALETTE.signal, fog: false })); this.pod.visible = false; scene.add(this.pod);
    this.bolt = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.4, 5), new THREE.MeshBasicMaterial({ color: PALETTE.text, fog: false })); this.bolt.visible = false; scene.add(this.bolt);
    this.stake = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.1, 3.2, 5), new THREE.MeshBasicMaterial({ color: PALETTE.primary, fog: false })); this.stake.visible = false; scene.add(this.stake);
    this.anims = []; this.shells = []; // 2.29: unguided shots (the harpoon, the kill rocket)
  }

  async load() {
    const L = new THREE.TextureLoader();
    // (the energy flipbook, a looping magenta ring, was retired in 2.16 for blowout() below, and its files removed in 2.21)
    const [lt, lm, la] = await Promise.all([
      L.loadAsync(F + 'lightning_flipbook.png'), fetch(F + 'lightning_flipbook.json').then((r) => r.json()), fetch(F + 'lightning_atlas.json').then((r) => r.json()),
    ]);
    lt.colorSpace = THREE.SRGBColorSpace;
    this.lightning = new Flipbook(this.scene, lt, lm, la, 4);
    const M = MODELS.wreckage; if (M) for (const [k, m] of [['car', 'pickup'], ['tractor', 'tractor'], ['door', 'door'], ['sign', 'sign']]) if (M[m]) { this.hazGeo[k].dispose(); this.hazGeo[k] = M[m]; } // 2.48: modelled wreckage in place of the boxes above, which stay for a missing file
    return this;
  }

  // ---- feel ----
  shake(px) { if (!this.calm) this.shakeAmt = Math.max(this.shakeAmt, px); }
  hitStop(s) { this.stopT = Math.max(this.stopT, s); }
  slowMo(s) { this.slowT = Math.max(this.slowT, s); }
  flash(strength = 1, color) { if (!this.calm) this.flashCb(strength, color); }

  ground(x, z) { return this.world.heightAt(x, z); }

  // a closing circle on the ground: nothing lands without one. opts.track(dt, t) may move it until it locks.
  telegraph(x, z, r, dur, onLand, opts = {}) {
    const t = this.tele.find((e) => !e.on); if (!t) { return null; }
    Object.assign(t, { on: true, x, z, r, dur, time: 0, onLand, track: opts.track || null, lock: opts.lock ?? dur, cancelled: false });
    t.g.visible = true; return t;
  }
  cancelTelegraphs(x, z, radius) { let n = 0; for (const t of this.tele) if (t.on && Math.hypot(t.x - x, t.z - z) < radius) { t.on = false; t.g.visible = false; this.puff(t.x, this.ground(t.x, t.z) + 1, t.z, 10, '#f3ecd8'); n++; } return n; }
  clearTelegraphs() { for (const t of this.tele) { t.on = false; t.g.visible = false; } }

  puff(x, y, z, size = 6, color = '#cdb27a', life = 0.9, rise = 3, vx = 0, vz = 0) { /* vx, vz: drift (2.20) */
    this.dustBatch.get(x, y, z, size, color, life, rise, vx, vz);
  }
  // a thrown object: arcs from `from` to `to` in `dur` seconds; returns the pooled record (x,y,z are live)
  hazard(kind, from, to, dur) {
    const h = this.haz.find((e) => !e.on); if (!h) return null;
    Object.assign(h, { on: true, kind, t: 0, dur, fx: from.x, fy: from.y, fz: from.z, tx: to.x, ty: to.y, tz: to.z, x: from.x, y: from.y, z: from.z, landed: false, big: kind === 'car' || kind === 'tractor', spin: 3 + Math.random() * 5 });
    h.m.geometry = this.hazGeo[kind]; h.m.visible = true; h.dmg = 0; h.hitFlash = 0; h.m.material.color.setScalar(1); h.m.material.emissive.setScalar(0); h.s1 = h.big ? 1.25 : 1.1; h.s0 = h.s1; h.m.scale.setScalar(h.s1); h.m.position.set(from.x, from.y, from.z); return h;
  }
  freeHazard(h) { if (h) { h.on = false; h.m.visible = false; } }
  // hot streaks from a point; `scale` grows them so a hit 150 m away still reads
  sparks(x, y, z, n, scale = 1, speed = 16, color) {
    if (color) this.sparkMesh.material.color.set(color);
    for (let i = 0; i < n; i++) { const s = this.sparkList.find((e) => !e.on) || this.sparkList[(Math.random() * this.SP) | 0]; s.on = true; s.t = 0; s.life = 0.18 + Math.random() * 0.22; s.w = 0.07 * scale; s.p.set(x, y, z); s.v.set(Math.random() - 0.5, Math.random() - 0.15, Math.random() - 0.5).normalize().multiplyScalar(speed * scale * (0.5 + Math.random())); }
  }
  // tumbling bits in the object's own colours, carrying some of its velocity
  debris(x, y, z, n, colors, size = 0.8, speed = 14, vx = 0, vy = 0, vz = 0) {
    const cols = Array.isArray(colors) ? colors : [colors];
    for (let i = 0; i < n; i++) {
      const j = this.chunks.findIndex((e) => !e.on); if (j < 0) return; const c = this.chunks[j];
      c.on = true; c.t = 0; c.life = 1.1 + Math.random() * 0.9; c.size = size * (0.5 + Math.random()); c.spin = 4 + Math.random() * 9; c.p.set(x, y, z);
      c.v.set(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.8)); c.v.x += vx; c.v.y += vy; c.v.z += vz;
      this.chunkMesh.setColorAt(j, _col.set(cols[(Math.random() * cols.length) | 0])); this.chunkMesh.instanceColor.needsUpdate = true;
    }
  }
  ringAt(x, y, z, size, color = '#fff1c4', life = 0.32) { const r = this.rings.find((e) => !e.on) || this.rings[0]; r.on = true; r.t = 0; r.life = life; r.size = size; r.s.visible = true; r.s.position.set(x, y, z); r.s.material.color.set(color); }
  // something came apart: fire, a halo, sparks and its own wreckage
  burst(x, y, z, size, colors, n = 8, vx = 0, vy = 0, vz = 0) {
    this.explode(x, y, z, size); this.ringAt(x, y, z, size * 3.2); const far = this.camera.position.distanceTo(_a.set(x, y, z)), k = Math.max(1, far * 0.03);
    this.sparks(x, y, z, this.low ? 4 : 9, k, 14, '#ffd27a'); this.debris(x, y, z, this.low ? Math.ceil(n / 2) : n, colors, Math.max(0.7, size * 0.09) * Math.max(1, far * 0.012), 10 + size * 0.5, vx, vy, vz);
  }
  tracer(a, b) { const t = this.tracers.find((e) => !e.on) || this.tracers[0]; t.on = true; t.t = 0; t.a.copy(a); t.b.copy(b); t.life = Math.min(0.14, 0.04 + a.distanceTo(b) / 1600); }
  flashAt(x, y, z, size, color = '#ffd27a', life = 0.08) { const f = this.flashes.find((e) => !e.on) || this.flashes[0]; f.on = true; f.t = 0; f.life = life; f.size = size; f.s.visible = true; f.s.position.set(x, y, z); f.s.material.color.set(color); }
  // the storm coming apart where it was hurt (2.16, in place of the energy flipbook): a white-hot core flash inside a wider flare
  // of `color` (the heart's magenta, or the cable's amber), a ring of its own cloud blown out of the wound, dark storm matter flung
  // with sparks. Nothing flat or ring-shaped: it is lit and fogged like the storm it comes out of. `k` 0..1 scales the lot
  blowout(x, y, z, size, color = '#ff3f8e', k = 1) {
    this.flashAt(x, y, z, size * 1.1, '#fff4ec', 0.12 + 0.06 * k); this.flashAt(x, y, z, size * 2.2, color, 0.3 + 0.25 * k);
    const n = this.low ? 4 : 6 + Math.round(4 * k), far = this.camera.position.distanceTo(_a.set(x, y, z)), sc = Math.max(1, far * 0.012);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.5, r = size * (0.25 + 0.35 * Math.random()); this.puff(x + Math.cos(a) * r, y + (Math.random() - 0.4) * size * 0.4, z + Math.sin(a) * r, size * (0.35 + 0.3 * Math.random()), i % 3 === 0 ? '#5a4733' : i % 3 === 1 ? '#2a3231' : '#4a5650', 0.9 + 0.7 * k, 2 + 4 * k); }
    this.debris(x, y, z, this.low ? 4 : Math.round(6 + 8 * k), ['#1d2a2b', '#4d5a53', '#6e5637'], 0.9 * sc, 16 + 18 * k);
    this.sparks(x, y, z, this.low ? 3 : Math.round(4 + 6 * k), sc * 1.5, 22, color);
  }
  // dust off a wheel (2.20): a trail that thickens with speed, is heavy on gravel, light on tarmac and in a slide, takes the colour
  // of what it is thrown off, lags behind what threw it and drifts with the storm's inflow (wx, wz). Its own random stream, so a
  // trail never reshuffles the draws the fight makes from Math.random
  trail(x, y, z, dt, speed, surface, slide, vx, vz, wx = 0, wz = 0, k = 1) {
    if (speed < 7) return; const rate = (surface === 2 ? 3 : surface === 1 ? 15 : 10) * Math.min(1.6, speed / 35) * (slide ? 3.2 : 1) * (this.low ? 0.45 : 1) * k;
    if (this.rnd() >= dt * rate) return; const j = () => (this.rnd() - 0.5) * 1.2;
    this.puff(x + j(), y + 0.35, z + j(), ((slide ? 4.6 : 2.2) + speed * 0.045) * (0.8 + 0.4 * k), surface === 2 ? '#8d9392' : surface === 1 ? '#cdb27a' : '#a68c5f', 0.8 + 0.6 * this.rnd(), 1.2 + this.rnd(), -vx * 0.12 + wx, -vz * 0.12 + wz);
  }
  rnd() { let t = (this.seedD = (this.seedD || 0x9e3779b9) + 0x6d2b79f5 >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  explode(x, y, z, size = 14) {
    this.flashAt(x, y, z, size * 2.2, '#ffe9b0', 0.14); this.flashAt(x, y, z, size * 1.3, '#ff9a3c', 0.22);
    for (let i = 0; i < 5; i++) this.puff(x + (Math.random() - 0.5) * size * 0.7, y + (Math.random() - 0.3) * size * 0.5, z + (Math.random() - 0.5) * size * 0.7, size * (0.5 + Math.random() * 0.5), i % 2 ? '#2a2420' : '#6e5637', 0.9 + Math.random() * 0.5, 4);
  }
  // a rocket that homes on getTarget(out) and calls onHit(point)
  rocket(from, getTarget, speed, onHit) { const r = this.rockets.find((e) => !e.on); if (!r) { onHit(getTarget(_a).clone()); return null; } r.on = true; r.p.copy(from); r.get = getTarget; r.speed = speed; r.onHit = onHit; r.t = 0; r.m.visible = true; r.m.position.copy(from); return r; }

  // data bursts out, hangs, then flies to the rig; onGet fires as each one arrives
  shardBurst(x, y, z, n, target, onGet) {
    for (let i = 0; i < n; i++) { const s = this.shards.find((e) => !e.on); if (!s) { onGet(i); continue; } const a = Math.random() * 6.283, v = 14 + Math.random() * 22; s.on = true; s.t = -i * 0.03; s.p.set(x, y, z); s.v.set(Math.cos(a) * v, 14 + Math.random() * 20, Math.sin(a) * v); s.target = target; s.onGet = onGet; s.i = i; }
  }
  shockwave(x, z, radius, secs = 0.42) { this.wave.visible = true; this.wave.position.set(x, this.ground(x, z) + 1.2, z); this.waveT = 0; this.waveR = radius; this.waveRate = 1 / secs; }
  anim(dur, step, done) { this.anims.push({ t: 0, dur, step, done }); }

  // probe pod: lobbed at the funnel, then spirals up it
  launchPod(from, storm, onEaten, dur = 1.15) {
    const start = from.clone(); this.pod.visible = true;
    this.anim(dur, (k) => {
      if (k < 0.45) { const u = k / 0.45; _a.set(storm.x, storm.groundY + 6, storm.z); this.pod.position.lerpVectors(start, _a, u); this.pod.position.y += Math.sin(u * Math.PI) * 14; }
      else { // caught by the inflow: round and up the outside of the funnel, then in. The long (cinematic) version stays outside where you can see it
        const u = (k - 0.45) / 0.55, v = u * (dur > 2 ? 0.3 : 0.4), wide = dur > 2 ? 1.35 - u * u * 1.1 : 1.1 - u * 0.6, r = storm.radiusAt(v) * wide + (dur > 2 ? 6 * (1 - u) : 0), a0 = Math.atan2(start.z - storm.z, start.x - storm.x), a = a0 + u * (dur > 2 ? 9 : 14) * storm.spin; storm.spineAt(v, _a); this.pod.position.set(storm.x + _a.x + Math.cos(a) * r, storm.groundY + 6 + v * storm.height, storm.z + _a.z + Math.sin(a) * r); }
      this.pod.rotation.y += 0.4; this.pod.scale.setScalar((dur > 2 ? 1.8 : 1) * (1 + Math.sin(k * 40) * 0.2));
      if (dur > 2 && Math.random() < 0.5) { this.flashAt(this.pod.position.x + (Math.random() - 0.5) * 6, this.pod.position.y + (Math.random() - 0.5) * 6, this.pod.position.z + (Math.random() - 0.5) * 6, 3.5, '#62f58c', 0.25); }
    }, () => { this.pod.visible = false; onEaten(); });
  }
  // release the swarm: each sensor arcs from the rig to the foot of the funnel, is caught, and goes round and up inside it.
  // They keep swirling until endSwarm(). onEaten fires once, after `dur` seconds.
  launchSwarm(from, storm, dur, onEaten) {
    const items = []; for (let i = 0; i < this.SW; i++) items.push({ delay: Math.random() * dur * 0.3, ang: Math.random() * 6.283, rf: Math.random(), vf: Math.random(), sp: 0.7 + Math.random() * 0.9, ox: (Math.random() - 0.5) * 9, oy: Math.random() * 8, oz: (Math.random() - 0.5) * 9, arc: 8 + Math.random() * 22 });
    this.swarm = { on: true, t: 0, dur, storm, from: from.clone(), items, onEaten, eaten: false, fade: 1, ending: false };
    this.swarmMesh.visible = true; this.swarmCenter.copy(from);
  }
  endSwarm() { if (this.swarm.on) this.swarm.ending = true; }
  // a cinematic you have already seen: straight to the outcome (onEaten / onHit fire on the next step, exactly as they would have)
  skipSwarm() { const sw = this.swarm; if (sw.on && !sw.eaten) sw.t = Math.max(sw.t, sw.dur); }
  skipRockets() { for (const r of this.rockets) if (r.on && !r.shell) r.t = 99; for (const sh of this.shells) for (let i = 0; i < 600 && sh.on; i++) this.stepShell(sh, 1 / 60); this.slowT = 0; }
  // 2.29: a shot that is not guided. It flies where it was aimed and drops under g; test(p, t) says 'hit', 'wall' or 'miss' (or nothing yet),
  // and onEnd(result, p) hears how it ended. 'rocket' draws a rocket with its trail, 'bolt' the harpoon with its cable paying out behind it
  shell(kind, from, vel, g, test, onEnd) {
    const sh = { kind, p: from.clone(), v: vel.clone(), g, test, onEnd, t: 0, start: from.clone(), on: true, r: null };
    if (kind === 'rocket') { const r = this.rockets.find((e) => !e.on); if (r) { r.on = true; r.shell = true; r.m.visible = true; r.m.position.copy(from); sh.r = r; } } else this.bolt.visible = true;
    this.shells.push(sh); return sh;
  }
  stepShell(sh, dt) {
    sh.t += dt; sh.v.y -= sh.g * dt; sh.p.addScaledVector(sh.v, dt);
    let res = sh.test(sh.p, sh.t); if (!res && (sh.t > 4 || sh.p.y < this.ground(sh.p.x, sh.p.z))) res = 'miss';
    _b.copy(sh.p).add(sh.v);
    if (sh.kind === 'rocket') { if (sh.r) { sh.r.m.position.copy(sh.p); sh.r.m.lookAt(_b); } this.puff(sh.p.x, sh.p.y, sh.p.z, 2.6, '#e9e2cc', 0.45, 1); }
    else { this.bolt.position.copy(sh.p); this.bolt.lookAt(_b); this.bolt.rotateX(Math.PI / 2); this.setCable(0, sh.start, sh.p, 0.5, 0); }
    if (res) { sh.on = false; if (sh.r) { sh.r.on = false; sh.r.shell = false; sh.r.m.visible = false; } else this.bolt.visible = false; sh.onEnd(res, sh.p.clone()); }
  }
  launchHarpoon(from, getTarget, onHit) {
    const start = from.clone(); this.bolt.visible = true;
    this.anim(0.28, (k) => { const to = getTarget(_a); this.bolt.position.lerpVectors(start, to, k); this.bolt.lookAt(to); this.bolt.rotateX(Math.PI / 2); this.setCable(0, start, this.bolt.position, 0.5, 0); }, () => { this.bolt.visible = false; onHit(); });
  }

  // cable i from a to b; tension <0 slack, 0..1 good, >1 over
  setCable(i, a, b, tension, t, w = 1) { // (w, 2.42: a heavier line, the anchors')
    const c = this.cables[i], pos = c.m.geometry.attributes.position, SEG = c.SEG; c.m.visible = true;
    const slack = tension < 0 ? Math.min(1, -tension) : 0, len = a.distanceTo(b), sag = slack * len * 0.16 + 1.5, vib = tension > 0 ? (tension > 1 ? 0.9 : 0.25) : 0;
    _d.subVectors(b, a).normalize();
    for (let s = 0; s <= SEG; s++) {
      const u = s / SEG; _c.lerpVectors(a, b, u); const arch = Math.sin(u * Math.PI); _c.y -= sag * arch; _c.y += Math.sin(u * 30 + t * 60) * vib * arch;
      const gy = this.ground(_c.x, _c.z) + 0.4; if (_c.y < gy) _c.y = gy;
      _b.subVectors(this.camera.position, _c); _a.crossVectors(_d, _b).normalize().multiplyScalar(Math.min((0.11 + u * 0.42 + (tension > 1 ? 0.12 : 0)) * w, _b.length() * 0.01)); // (2.49: never wider than this to the eye: a line staked beside the camera was a wedge across the screen)
      pos.setXYZ(s * 2, _c.x - _a.x, _c.y - _a.y, _c.z - _a.z); pos.setXYZ(s * 2 + 1, _c.x + _a.x, _c.y + _a.y, _c.z + _a.z);
    }
    pos.needsUpdate = true;
    c.m.material.color.set(tension < 0 ? '#b9b39f' : tension > 1 ? PALETTE.accent : PALETTE.primary);
  }
  hideCable(i) { this.cables[i].m.visible = false; }

  // ring at radius L around (cx,cz), draped on the terrain; dir +1/-1 is the way to orbit; state colours it
  setRing(cx, cz, L, dir, alpha, color, w = 5) {
    const pos = this.ring.geometry.attributes.position, RS = this.RS; this.ring.visible = alpha > 0.01;
    if (!this.ring.visible) return;
    for (let i = 0; i <= RS; i++) { const a = i / RS * 6.2831853, c = Math.cos(a), s = Math.sin(a), xi = cx + c * (L - w), zi = cz + s * (L - w), xo = cx + c * (L + w), zo = cz + s * (L + w); pos.setXYZ(i * 2, xi, this.ground(xi, zi) + 0.45, zi); pos.setXYZ(i * 2 + 1, xo, this.ground(xo, zo) + 0.45, zo); }
    pos.needsUpdate = true; const u = this.ring.material.uniforms; u.uDir.value = dir; u.uAlpha.value = alpha; u.uColor.value.set(color); u.uReps.value = Math.round(L * 6.283 / 12);
  }
  hideRing() { this.ring.visible = false; }
  setStake(on, x, z) { this.stake.visible = on; if (on) this.stake.position.set(x, this.ground(x, z) + 1.4, z); }

  update(dt, t) {
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 34);
    for (const e of this.tele) {
      if (!e.on) continue; e.time += dt; if (e.track && e.time < e.lock) e.track(e, dt);
      const k = Math.min(1, e.time / e.dur), y = this.ground(e.x, e.z) + 0.5; e.g.position.set(e.x, y, e.z); e.ring.scale.setScalar(e.r); e.disc.scale.setScalar(Math.max(0.001, e.r * k));
      e.disc.material.opacity = 0.22 + 0.35 * k; e.ring.material.opacity = e.time > e.lock ? 1 : 0.7 + 0.3 * Math.sin(t * 22);
      if (e.time >= e.dur) { e.on = false; e.g.visible = false; e.onLand && e.onLand(e); }
    }
    this.dustBatch.update(dt, this.camera);
    for (const h of this.haz) {
      if (!h.on) continue; h.t += dt;
      if (!h.landed) { const k = Math.min(1, h.t / h.dur); h.x = h.fx + (h.tx - h.fx) * k; h.z = h.fz + (h.tz - h.fz) * k; h.y = h.fy + (h.ty - h.fy) * k + Math.sin(k * Math.PI) * (26 + h.dur * 12); h.m.rotation.x += dt * h.spin; h.m.rotation.z += dt * h.spin * 0.7; if (h.s0 !== h.s1) h.m.scale.setScalar(h.s0 + (h.s1 - h.s0) * k); } // (2.42: thrown from its hand, drawn big and shrinking to its size as it comes down: you read it as it leaves)
      h.m.position.set(h.x, h.y, h.z);
      // damage you can read: a white flash on every hit, the paint chars, then it trails smoke and fire
      if (h.hitFlash > 0 || h.dmg > 0) {
        h.hitFlash = Math.max(0, h.hitFlash - dt * 9); h.m.material.emissive.setScalar(h.hitFlash * 0.85); h.m.material.color.setScalar(1 - 0.6 * h.dmg);
        if (!h.landed && h.dmg > 0.3 && Math.random() < dt * (8 + 22 * h.dmg)) this.puff(h.x, h.y, h.z, 3 + 4 * h.dmg, h.dmg > 0.65 ? '#1c1815' : '#4a4038', 0.7, 2);
        if (!h.landed && h.dmg > 0.65 && Math.random() < dt * 14) this.flashAt(h.x + (Math.random() - 0.5) * 2, h.y + (Math.random() - 0.5) * 2, h.z + (Math.random() - 0.5) * 2, 3.5, '#ff9a3c', 0.12);
      }
    }
    const tp = this.tracerMesh.geometry.attributes.position; let tn = 0;
    for (let i = 0; i < this.TR; i++) {
      const tr = this.tracers[i]; let ok = false;
      if (tr.on) { tr.t += dt; const k = tr.t / tr.life; if (k >= 1) tr.on = false; else { ok = true; tn++; _c.lerpVectors(tr.a, tr.b, k); _d.lerpVectors(tr.a, tr.b, Math.min(1, k + 0.22)); _b.subVectors(this.camera.position, _c); _a.subVectors(_d, _c).cross(_b).normalize(); const w0 = this.fp ? Math.min(0.24, 0.02 + _b.length() * 0.006) : 0.22, w1 = this.fp ? Math.min(0.24, w0 + 0.05) : 0.22; tp.setXYZ(i * 4, _c.x - _a.x * w0, _c.y - _a.y * w0, _c.z - _a.z * w0); tp.setXYZ(i * 4 + 1, _c.x + _a.x * w0, _c.y + _a.y * w0, _c.z + _a.z * w0); tp.setXYZ(i * 4 + 2, _d.x - _a.x * w1, _d.y - _a.y * w1, _d.z - _a.z * w1); tp.setXYZ(i * 4 + 3, _d.x + _a.x * w1, _d.y + _a.y * w1, _d.z + _a.z * w1); } }
      if (!ok) for (let v = 0; v < 4; v++) tp.setXYZ(i * 4 + v, 0, -999, 0);
    }
    tp.needsUpdate = true; this.tracerMesh.visible = tn > 0 || this.tracerWas; this.tracerWas = tn > 0;
    const sp = this.sparkMesh.geometry.attributes.position; let sn = 0;
    for (let i = 0; i < this.SP; i++) {
      const s = this.sparkList[i]; let ok = false;
      if (s.on) { s.t += dt; if (s.t >= s.life) s.on = false; else { ok = true; sn++; s.v.y -= 26 * dt; s.p.addScaledVector(s.v, dt); _c.copy(s.p); _d.copy(s.p).addScaledVector(s.v, -0.045); _b.subVectors(this.camera.position, _c); _a.subVectors(_d, _c).cross(_b).normalize().multiplyScalar(s.w * (1 - s.t / s.life)); sp.setXYZ(i * 4, _c.x - _a.x, _c.y - _a.y, _c.z - _a.z); sp.setXYZ(i * 4 + 1, _c.x + _a.x, _c.y + _a.y, _c.z + _a.z); sp.setXYZ(i * 4 + 2, _d.x - _a.x, _d.y - _a.y, _d.z - _a.z); sp.setXYZ(i * 4 + 3, _d.x + _a.x, _d.y + _a.y, _d.z + _a.z); } }
      if (!ok) for (let v = 0; v < 4; v++) sp.setXYZ(i * 4 + v, 0, -999, 0);
    }
    sp.needsUpdate = true; this.sparkMesh.visible = sn > 0 || this.sparkWas; this.sparkWas = sn > 0;
    let cn = false;
    for (let i = 0; i < this.CH; i++) {
      const c = this.chunks[i]; if (!c.on) continue; cn = true; c.t += dt;
      if (c.t >= c.life) { c.on = false; dummy.scale.setScalar(0); dummy.updateMatrix(); this.chunkMesh.setMatrixAt(i, dummy.matrix); continue; }
      c.v.y -= 30 * dt; c.p.addScaledVector(c.v, dt); const gy = this.ground(c.p.x, c.p.z) + c.size * 0.3; if (c.p.y < gy) { c.p.y = gy; c.v.y *= -0.35; c.v.x *= 0.6; c.v.z *= 0.6; c.spin *= 0.5; }
      dummy.position.copy(c.p); dummy.rotation.set(c.t * c.spin, c.t * c.spin * 0.7, 0); dummy.scale.setScalar(c.size * Math.min(1, (c.life - c.t) * 4)); dummy.updateMatrix(); this.chunkMesh.setMatrixAt(i, dummy.matrix);
    }
    if (cn || this.chunkDirty) { this.chunkMesh.instanceMatrix.needsUpdate = true; this.chunkDirty = cn; }
    for (const r of this.rings) { if (!r.on) continue; r.t += dt; const k = r.t / r.life; if (k >= 1) { r.on = false; r.s.visible = false; continue; } const sz = r.size * (0.25 + 0.75 * Math.sqrt(k)); r.s.scale.set(sz, sz, 1); r.s.material.opacity = (1 - k) * 0.9; }
    for (const sh of this.shells) { const n = Math.min(40, Math.ceil(sh.v.length() * dt / 2.5)); for (let i = 0; i < n && sh.on; i++) this.stepShell(sh, dt / n); } // in steps of 2.5 m or less: a long frame must not carry a shot through the glow
    if (this.shells.length && !this.shells.some((sh) => sh.on)) this.shells.length = 0;
    for (const r of this.rockets) {
      if (!r.on || r.shell) continue; r.t += dt; const to = r.get(_a); _b.subVectors(to, r.p); const d = _b.length(), step = r.speed * dt;
      if (d <= step + 3 || r.t > 3) { r.on = false; r.m.visible = false; r.onHit(to.clone()); continue; }
      r.p.addScaledVector(_b, step / d); r.m.position.copy(r.p); r.m.lookAt(to); this.puff(r.p.x, r.p.y, r.p.z, 2.6, '#e9e2cc', 0.45, 1); this.flashAt(r.p.x - _b.x / d * 1.5, r.p.y - _b.y / d * 1.5, r.p.z - _b.z / d * 1.5, 3.2, '#ffb14a', 0.05);
    }
    const sw = this.swarm;
    if (sw.on) {
      sw.t += dt; const s = sw.storm, A = sw.dur * 0.42; let cx = 0, cy = 0, cz = 0, n = 0;
      if (sw.ending || !s.alive) { sw.fade -= dt * 0.9; if (sw.fade <= 0) { sw.on = false; this.swarmMesh.visible = false; } }
      for (let i = 0; i < this.SW; i++) {
        const it = sw.items[i], lt = sw.t - it.delay; let sc = 0;
        if (lt > 0) {
          if (lt < A) { // thrown, then dragged along the ground by the inflow
            const u = lt / A, e = u * u * (3 - 2 * u), r0 = s.radiusAt(0.03) * 1.2 + 4; s.spineAt(0.03, _a);
            _c.set(s.x + _a.x + Math.cos(it.ang) * r0, s.groundY + 3, s.z + _a.z + Math.sin(it.ang) * r0);
            _d.set(sw.from.x + it.ox, sw.from.y + it.oy, sw.from.z + it.oz).lerp(_c, e); _d.y += Math.sin(u * Math.PI) * it.arc;
          } else { // inside: round and up, over and over
            const q = lt - A, v = 0.03 + ((q * 0.13 * it.sp + it.vf * 0.02) % 0.52), a = it.ang + q * s.spin * (2.4 + it.sp * 1.6), r = s.radiusAt(v) * (0.18 + 0.72 * it.rf) * Math.min(1, 0.35 + q * 0.5); s.spineAt(v, _a);
            _d.set(s.x + _a.x + Math.cos(a) * r, s.groundY + v * s.height + (sw.ending ? (1 - sw.fade) * 120 : 0), s.z + _a.z + Math.sin(a) * r);
          }
          sc = (0.7 + 0.5 * Math.sin(sw.t * 9 + i)) * sw.fade; cx += _d.x; cy += _d.y; cz += _d.z; n++;
          dummy.position.copy(_d); dummy.rotation.set(sw.t * 5 + i, sw.t * 7, 0);
        }
        dummy.scale.setScalar(sc); dummy.updateMatrix(); this.swarmMesh.setMatrixAt(i, dummy.matrix);
      }
      this.swarmMesh.instanceMatrix.needsUpdate = true; if (n) this.swarmCenter.lerp(_c.set(cx / n, cy / n, cz / n), Math.min(1, dt * 6));
      if (!sw.eaten && sw.t >= sw.dur) { sw.eaten = true; sw.onEaten && sw.onEaten(); }
    }
    for (const f of this.flashes) { if (!f.on) continue; f.t += dt; const k = f.t / f.life; if (k >= 1) { f.on = false; f.s.visible = false; continue; } const sz = Math.min(f.size * (0.6 + 0.6 * k), this.camera.position.distanceTo(f.s.position) * 0.4); /* (2.50: a piece shot down between you and the storm does not white out its face) */ f.s.scale.set(sz, sz, 1); f.s.material.opacity = 1 - k; }
    let any = false;
    for (let i = 0; i < this.SH; i++) {
      const s = this.shards[i]; if (!s.on) continue; any = true; s.t += dt;
      if (s.t > 0) {
        if (s.t < 0.55) { s.v.y -= 30 * dt; s.p.addScaledVector(s.v, dt); const gy = this.ground(s.p.x, s.p.z) + 1; if (s.p.y < gy) { s.p.y = gy; s.v.y *= -0.4; } }
        else { _a.set(s.target.x, s.target.y + 1.5, s.target.z).sub(s.p); const d = _a.length(), sp = 40 + (s.t - 0.55) * 160; if (d < sp * dt + 2.5) { s.on = false; s.onGet(s.i); dummy.scale.setScalar(0); dummy.updateMatrix(); this.shardMesh.setMatrixAt(i, dummy.matrix); continue; } s.p.addScaledVector(_a, sp * dt / d); }
      }
      dummy.position.copy(s.p); dummy.rotation.set(s.t * 5, s.t * 7, 0); dummy.scale.setScalar(s.t > 0 ? 1 : 0); dummy.updateMatrix(); this.shardMesh.setMatrixAt(i, dummy.matrix);
    }
    if (any || this.shardDirty) { this.shardMesh.instanceMatrix.needsUpdate = true; this.shardDirty = any; }
    if (this.wave.visible) { this.waveT += dt * (this.waveRate || 2.4); const s = this.waveR * Math.min(1, this.waveT); this.wave.scale.setScalar(s); this.wave.material.opacity = 1 - this.waveT; if (this.waveT >= 1) this.wave.visible = false; }
    for (let i = this.anims.length - 1; i >= 0; i--) { const a = this.anims[i]; a.t += dt; const k = Math.min(1, a.t / a.dur); a.step(k); if (k >= 1) { this.anims.splice(i, 1); a.done && a.done(); } }
    this.lightning.update(dt);
  }

  reset() { this.shells.length = 0; this.clearTelegraphs(); for (let i = 0; i < this.cables.length; i++) this.hideCable(i); this.hideRing(); this.setStake(false); this.anims.length = 0; this.pod.visible = this.bolt.visible = this.wave.visible = false; this.lightning.stop(); this.swarm = { on: false }; this.swarmMesh.visible = false; for (const h of this.haz) { h.on = false; h.m.visible = false; } for (const r of this.rockets) { r.on = false; r.shell = false; r.m.visible = false; } for (const f of this.flashes) { f.on = false; f.s.visible = false; } for (const t of this.tracers) t.on = false; for (const s of this.sparkList) s.on = false; for (const r of this.rings) { r.on = false; r.s.visible = false; } for (let i = 0; i < this.CH; i++) { this.chunks[i].on = false; dummy.scale.setScalar(0); dummy.updateMatrix(); this.chunkMesh.setMatrixAt(i, dummy.matrix); } this.chunkMesh.instanceMatrix.needsUpdate = true; for (const s of this.shards) s.on = false; for (let i = 0; i < this.SH; i++) { dummy.scale.setScalar(0); dummy.updateMatrix(); this.shardMesh.setMatrixAt(i, dummy.matrix); } this.shardMesh.instanceMatrix.needsUpdate = true; for (const d of this.dust) d.on = false; this.seedD = 0; /* (2.45: the dust and the trails' own stream too: each was left as the frames between fights had moved it, and a full dust pool draws from Math.random) */ this.stopT = 0; this.slowT = 0; this.shakeAmt = 0; }
}
