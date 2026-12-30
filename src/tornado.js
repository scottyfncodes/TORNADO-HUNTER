// The storm: a funnel bent along a wobbling spine in the vertex shader, GPU debris. Since 2.14 a living thing: a molten heart
// where it can be hurt, cracks that spread from it as it is, lightning crawling inside it, a tear when it loses a phase, rage.
import * as THREE from '../vendor/three.module.min.js';
import { PALETTE } from './config.js';
import { cowGeo } from './geo.js';
import { glide } from './instinct.js';
import { footOf } from './hunt.js';
import { Creature, SPINE_GLSL } from './creature.js';
import { AIR, SEEN, seenU } from './sky.js';

// the same spine and radius maths runs here (JS) and in the shaders (GLSL, src/creature.js SPINE_GLSL): keep them in step.
// 2.42: the spine strides (uGait: the way it runs, the stride's phase, how far its foot swings) and squashes (uSquash)
const funnelGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 44, 40, true); g.translate(0, 0.5, 0); return g; })();
const debrisGeo = new THREE.BoxGeometry(1, 1, 1);

function funnelMaterial(shared, params, skirt = false) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, defines: skirt ? { SKIRT: 1 } : {},
    uniforms: {
      uSeen: seenU, uSunDir: shared.uSunDir, uGoldHaze: shared.uGoldHaze, uDeck: shared.uDeck, uDeckLit: shared.uDeckLit,
      uNoise: shared.uNoise, uTime: shared.uTime, uFlash: shared.uFlash, uFog: shared.uFog, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar, uCloud: shared.uCloud, uGold: shared.uGold, uGoldK: shared.uGoldK, uNight: shared.uNight,
      uH: { value: params.height }, uR0: { value: params.r0 }, uR1: { value: params.r1 }, uPow: { value: params.pow }, uWob: { value: params.wob }, uSpin: { value: 1 }, uThin: { value: 1 },
      uLean: { value: new THREE.Vector2() }, uGait: { value: new THREE.Vector4(1, 0, 0, 0) }, uSquash: { value: new THREE.Vector2(1, 1) }, uHead: { value: new THREE.Vector3(0, 0.5, 0.1) }, uFade: { value: 1 }, uCut: { value: 0 }, uCore: { value: 0 },
      // the monster (2.14): its heart (world position, radius, how bright), how hurt this phase is, how angry it is, lightning inside, the tear
      uHeart: { value: new THREE.Vector3() }, uHeartR: { value: 10 }, uHeartK: { value: 0 }, uWound: { value: 0 }, uRage: { value: 0 }, uVein: { value: 0 }, uTear: { value: new THREE.Vector4(0, 0, 0, 0) },
      uColA: { value: new THREE.Color('#1c2627') }, uColB: { value: new THREE.Color('#5f6d6c') }, uDust: { value: new THREE.Color('#8a6844') }, uHot: { value: new THREE.Color(PALETTE.accent) },
    },
    vertexShader: `${SPINE_GLSL}
      varying vec2 vUv; varying float vV; varying vec3 vN; varying vec3 vW;
      void main(){ float v=position.y; vV=v; float a=atan(position.z,position.x);
        float r=radius(v)*skin(v,a);
        vec2 sp=spine(v); vec3 p=vec3(cos(a)*r+sp.x, v*uH*uSquash.x, sin(a)*r+sp.y);
        float dv=0.02, slope=(radius(v+dv)-radius(v-dv))/(2.0*dv*uH), da=(skin(v,a+0.12)-skin(v,a-0.12))/0.24; // the wall's real lean and its ridges, so light finds them
        vUv=vec2(0.75-uv.x,v); /* (2.47: from the cylinder's own uv: the angle wraps inside its last column, which squeezed the whole texture into a seam up the funnel) */ vN=normalize(mat3(modelMatrix)*(vec3(cos(a),-slope,sin(a))+vec3(sin(a),0.0,-cos(a))*da*1.6));
        vec4 w=modelMatrix*vec4(p,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    // 2.47: a body of cloud, not a glass one. Solid through its middle and torn away to nothing at its edges; its surface is drawn
    // out into bands that climb as they turn, each standing proud of the next, lit by the low sun on one flank and dark on the other,
    // thick with what it has dug up at the foot and one with the shelf at the top
    fragmentShader: `uniform sampler2D uNoise; uniform float uNight,uTime,uSpin,uFade,uCut,uCore,uFlash,uFogNear,uFogFar,uHeartR,uHeartK,uWound,uRage,uVein; uniform vec3 uColA,uColB,uDust,uHot,uDeck,uDeckLit,uHeart,uGold; uniform vec4 uTear;
      ${AIR}
      ${SEEN}
      varying vec2 vUv; varying float vV; varying vec3 vN; varying vec3 vW;
      void main(){
        float tw=uTime*uSpin;
        vec2 u1=vec2(vUv.x*2.0-tw*0.42+vV*1.1, vV*1.9-uTime*0.12), u2=vec2(vUv.x*5.0-tw*0.75+vV*2.6, vV*5.5-uTime*0.34);
        float s1=texture2D(uNoise,u1).r, s2=texture2D(uNoise,u2).r, n=s1*0.62+s2*0.38;
        vec3 view=normalize(cameraPosition-vW), N=normalize(vN); float face=clamp(dot(N,view),0.0,1.0), rim=1.0-face;
        // relief: each band against the one above it
        float rel=(s1-textureLod(uNoise,u1+vec2(0.012,0.055),0.0).r)*1.15+(s2-textureLod(uNoise,u2+vec2(0.02,0.07),0.0).r)*0.75;
        vec3 L=normalize(vec3(uSunDir.x,0.42,uSunDir.y)); float key=smoothstep(-0.35,0.95,dot(N,L)+rel*0.9), fill=0.5+0.5*dot(N,normalize(view+vec3(0.0,0.5,0.0)));
        vec3 body=mix(uColA,uColB,smoothstep(0.18,0.85,n)); body=mix(body,mix(uDeck,uDeckLit,0.35+0.4*n),smoothstep(0.5,0.96,vV));
        body=mix(uDust*(0.34+0.5*n),body,smoothstep(0.0,0.26,vV+(n-0.5)*0.14));
        vec3 c=body*(0.34+0.6*fill)*(1.0+rel*1.7);
        c+=(body*0.9+0.10)*uGold*key*(0.25+0.75*uGoldK)*1.15*(1.0-0.55*smoothstep(0.5,1.0,vV)); // the sun's flank
        c+=uGold*0.34*uGoldK*rim*rim*smoothstep(-0.2,0.8,dot(-view.xz,uSunDir)); // light coming through its thin edges
        c+=uHot*uCore*(0.25+0.75*pow(1.0-rim,2.0))*(0.6+0.4*s2)*(1.0-smoothstep(0.0,0.5,vV));
        // rage: darker, with the heat showing at the edges
        c*=1.0-0.18*uRage; c+=uHot*0.1*uRage*rim*(0.5+n);
        // lightning crawling inside it: thin bright veins along the noise, anywhere on the body, while uVein flickers
        float dc=distance(vW,cameraPosition), aw=dc*0.00012; // lines widen and fade with distance, so they never sparkle
        float vein=(1.0-smoothstep(0.0,0.035+aw,abs(s1-0.55)))*(1.0-smoothstep(500.0,1400.0,dc)); c+=vec3(0.84,0.9,1.15)*vein*uVein*(0.8+1.2*n)*smoothstep(0.03,0.25,vV)*(1.0-smoothstep(0.75,1.0,vV));
        c+=vec3(0.32,0.4,0.55)*uVein*smoothstep(0.45,0.9,n)*0.35*face; // and the cloud round them lit from inside
        // the heart: molten where it is turned toward you, cracks running out from it, further the more it is hurt
        float beat=0.85+0.15*sin(uTime*(5.0+4.0*uRage)), dh=distance(vW,uHeart)+(n-0.5)*uHeartR*0.8; // a pulse, and a ragged edge
        float heart=uHeartK*exp(-dh*dh/(uHeartR*uHeartR*2.2))*beat*(0.3+0.7*smoothstep(0.1,0.75,face));
        float reach=uHeartR*(3.0+6.0*uWound+3.0*uRage), near=uHeartK*(1.0-smoothstep(0.0,reach,dh))*(0.12+0.88*smoothstep(0.25,0.95,face+(n-0.5)*0.35)); // (deepest where you look straight into it: the cloud closes round it at the edges)
        c*=1.0-0.72*uNight; // at night the funnel is a darker shape on the dark, its heart the brightest thing out there (2.26)
        c=mix(c,c*0.5+uHot*0.26*(0.6+0.8*n),near*0.8); // it bleeds light into the cloud around it
        float s3=texture2D(uNoise,vec2(vUv.x*9.0-tw*0.6, vV*11.0-uTime*0.3)).r; // finer, for the cracks
        float crack=(1.0-smoothstep(0.0,0.035+0.05*uWound+aw*2.0,abs(s3-0.5)))*(1.0-smoothstep(600.0,1500.0,dc)); c+=mix(uHot,vec3(1.0,0.75,0.55),0.25)*crack*near*(0.9+1.8*uWound)*beat;
        c=mix(c,mix(uHot*1.5,vec3(1.7,1.5,1.25),smoothstep(0.5,0.95,heart)),clamp(heart*1.5,0.0,1.0));
        // the tear: where it lost a phase, a gash opens, edged white-hot, the sky showing through, then it heals over
        float gd=distance(vW,uTear.xyz), gr=uHeartR*(2.5+3.0*(1.0-uTear.w)), gash=uTear.w*(1.0-smoothstep(gr*0.4,gr,gd+(s2-0.5)*gr*0.9));
        float edge=1.0-smoothstep(0.0,0.12,abs(s1-0.5)); c+=vec3(1.3,0.95,0.75)*gash*(0.6+2.4*edge);
        c*=1.0+uFlash*1.6;
        float al=smoothstep(0.02,0.5,face+(n-0.5)*0.62)*(0.93+0.07*n);
        #ifdef SKIRT
        al*=(1.0-smoothstep(0.2,0.92,vV+(n-0.5)*0.75))*smoothstep(0.0,0.05,vV+0.02); // the bowl of dirt frays out at its lip
        al*=1.0-0.8*way((viewMatrix*vec4(vW,1.0)).xyz,0.0); // 2.51: and in front of your truck, when you have gone in under its arms
        #else
        al*=1.0-0.75*smoothstep(0.93,1.0,vV); // into the shelf
        al=max(al,clamp(heart*1.3+crack*near*0.6*face+near*0.25*face,0.0,1.0)*uFade); al*=1.0-0.75*gash*(1.0-edge);
        #endif
        al*=uFade*smoothstep(uCut-0.04,uCut+0.06,vV+(n-0.5)*0.08);
        float f=smoothstep(uFogNear,uFogFar*1.4,dc); c=mix(c,airCol(normalize(vW.xz-cameraPosition.xz+vec2(1e-4))),f*0.72*(1.0-0.6*near));
        gl_FragColor=vec4(c,clamp(al,0.0,1.0));
        #include <colorspace_fragment>
      }`,
  });
}

function debrisMesh(shared, funnelUniforms, count) {
  const seeds = new Float32Array(count * 4); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const g = debrisGeo.clone(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  const fu = funnelUniforms;
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uSunDir: shared.uSunDir, uNight: shared.uNight, uNoise: shared.uNoise, uTime: shared.uTime, uFog: shared.uFog, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar, uH: fu.uH, uR0: fu.uR0, uR1: fu.uR1, uPow: fu.uPow, uWob: fu.uWob, uSpin: fu.uSpin, uThin: fu.uThin, uLean: fu.uLean, uGait: fu.uGait, uSquash: fu.uSquash, uHead: fu.uHead, uFade: fu.uFade, uCut: fu.uCut },
    vertexShader: `${SPINE_GLSL}
      uniform float uFade,uCut; uniform vec2 uSunDir; attribute vec4 aSeed; varying vec3 vC; varying vec3 vW;
      void main(){ float v=fract(aSeed.y+uTime*0.045*(0.5+aSeed.z)); float hv=v*0.62;
        float w=uSpin*(1.2+1.6*(1.0-hv))*(0.6+0.7*aSeed.z); float ang=aSeed.x*43.0+uTime*w;
        float r=radius(hv)*(1.05+0.6*aSeed.w)+2.0+6.0*aSeed.w; vec2 sp=spine(hv);
        float kind=fract(aSeed.z*7.3); vec3 shape=kind<0.4?vec3(1.5,0.1,0.22):kind<0.62?vec3(1.1,0.05,0.8):kind<0.8?vec3(0.5,0.42,0.46):vec3(1.9,0.08,0.09); // planks, sheets of tin, clods, laths
        vec3 q=position+0.5, jag=fract(sin(vec3(dot(q,vec3(12.99,78.23,37.7)),dot(q,vec3(39.35,11.14,83.2)),dot(q,vec3(73.16,52.24,9.15)))+aSeed.x*31.0)*4375.85)-0.5; // no two corners square
        vec3 lp=(position+jag*0.55)*shape*(0.9+aSeed.w*2.8)*uFade*clamp(1.0-uCut*2.2,0.0,1.0)*smoothstep(0.0,0.06,v)*(1.0-smoothstep(0.9,1.0,v));
        float ta=ang*2.0+uTime*aSeed.z*4.0; float c1=cos(ta),s1=sin(ta); lp=vec3(lp.x*c1-lp.z*s1, lp.y*c1+lp.x*s1*0.5, lp.x*s1+lp.z*c1);
        vec3 p=vec3(sp.x+cos(ang)*r, hv*uH*uSquash.x+1.0, sp.y+sin(ang)*r)+lp;
        vec3 nn=normalize(vec3(normal.x*c1-normal.z*s1,normal.y,normal.x*s1+normal.z*c1)); vC=(kind<0.4?vec3(0.2,0.13,0.075):kind<0.62?vec3(0.34,0.38,0.39):kind<0.8?vec3(0.085,0.062,0.045):vec3(0.4,0.31,0.17))*(0.6+0.7*aSeed.x)*(0.45+0.35*abs(nn.y)+1.3*max(0.0,dot(nn.xz,uSunDir)));
        vec4 wp=modelMatrix*vec4(p,1.0); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform vec3 uFog; uniform float uFogNear,uFogFar,uNight; varying vec3 vC; varying vec3 vW;
      void main(){ float f=smoothstep(uFogNear,uFogFar*1.4,distance(vW,cameraPosition)); gl_FragColor=vec4(mix(vC*(1.0-0.75*uNight),uFog,f*0.7),1.0);
        #include <colorspace_fragment>
      }`,
  }), count);
  m.frustumCulled = false; return m;
}

let COW = null; const cowMat = new THREE.MeshLambertMaterial({ vertexColors: true }), cowDummy = new THREE.Object3D();
const BAND_V = { 1: [0.12], 2: [0.16, 0.075], 3: [0.19, 0.125, 0.06] };
const _v = new THREE.Vector3();

export class Storm {
  constructor(scene, shared, def, world, opts = {}) {
    this.scene = scene; this.def = def; this.world = world; this.mini = !!opts.mini;
    this.x = 0; this.z = 0; this.groundY = 0; this.vx = 0; this.vz = 0; this.spin = 1; this.height = def.height;
    this.alive = true; this.visible = true; this.fade = 1; this.thin = 1; this.thinTarget = 1; this.eats = !this.mini; this.t = 0; this.cut = 0;
    this.moveX = 0; this.moveZ = 0; this.moveSpeed = 0; this.lean = new THREE.Vector2(); this.topOffset = new THREE.Vector3(); this.thrash = 0; this.thrashX = 0; this.thrashZ = 0;
    // harpooned (src/tether.js): ax,az is the anchor, which travels at vx,vz; tug is the lunge offset, lean and writhe on top of it
    this.ax = 0; this.az = 0; this.tug = null; this.writhe = 0;
    this.pow = def.pow || (def.type === 'Wedge' ? 1.25 : def.type === 'Rope' ? 2.2 : 1.7); this.wob = def.wob || (def.type === 'Rope' ? 12 : 7);
    this.group = new THREE.Group(); scene.add(this.group);
    this.mat = funnelMaterial(shared, { height: def.height, r0: def.r0, r1: def.r1, pow: this.pow, wob: this.wob });
    this.funnel = new THREE.Mesh(funnelGeo, this.mat); this.funnel.frustumCulled = false; this.funnel.renderOrder = 2; this.group.add(this.funnel);
    this.debris = debrisMesh(shared, this.mat.uniforms, this.mini ? 24 : 150); this.group.add(this.debris);
    // every super tornado keeps a few cows in the air. It is the law.
    if (!this.mini) { COW = COW || cowGeo(); const n = opts.low ? 8 : 14; this.cows = new THREE.InstancedMesh(COW, cowMat, n); this.cows.frustumCulled = false; this.group.add(this.cows); this.cowSeed = Array.from({ length: n }, (_, i) => ({ v: 0.06 + 0.36 * ((i * 0.37) % 1), a: i * 2.4, w: 0.7 + ((i * 0.61) % 1) * 0.6, r: 1.15 + ((i * 0.43) % 1) * 0.9, s: 2.1 + ((i * 0.29) % 1) * 1.5 })); }
    // the dirt it is chewing: a low, wide, dark skirt around the base (skipped on weak GPUs: it is a lot of pixels)
    if (!this.mini && !opts.low) {
      this.skirtMat = funnelMaterial(shared, { height: 44 + def.r0, r0: def.r0 * 1.9 + 9, r1: def.r0 * 3.0 + 22, pow: 0.75, wob: 2.5 }, true);
      const su = this.skirtMat.uniforms; su.uColA.value.set('#241c15'); su.uColB.value.set('#7a5f44'); su.uDust.value.set('#6e5236');
      this.skirt = new THREE.Mesh(funnelGeo, this.skirtMat); this.skirt.frustumCulled = false; this.skirt.renderOrder = 2; this.group.add(this.skirt);
    }
    // its phases (still `bands` in the code and the save): the health it fights in, each with the height its heart sits at. No ring
    // since 2.14: the funnel is what you shoot, and what you see hurt
    this.bands = []; if (!this.mini) for (const v of BAND_V[def.bands]) this.bands.push({ v, exposed: false, strain: 0, gone: false });
    // 2.42: the creature: its face, arms and the way it runs (src/creature.js). The body's stride and squash are read by the spine
    this.gaitX = 1; this.gaitZ = 0; this.gaitPh = 0; this.gaitAmp = 0; this.sqH = 1; this.sqR = 1; this.leanAddX = 0; this.leanAddZ = 0;
    this.creature = this.mini ? null : new Creature(this, shared, { low: !!opts.low });
    this.rage = 0; this.wound = 0; this.heartK = 0; this.heartR = 10; this.heart = new THREE.Vector3(); this.tear = 0; this.tearAt = new THREE.Vector3(); this.vein = 0; this.veinT = 2;
  }
  dispose() { if (this.creature) this.creature.dispose(); this.scene.remove(this.group); this.mat.dispose(); if (this.skirtMat) this.skirtMat.dispose(); this.debris.material.dispose(); this.debris.geometry.dispose(); }
  get band() { return this.bands.find((b) => !b.gone) || null; }
  get bandsLeft() { let n = 0; for (const b of this.bands) if (!b.gone) n++; return n; }
  get eatRadius() { return footOf(this.def, this.thin); } // (2.40: the hunt's ledger reads the same foot, src/hunt.js)
  get killRadius() { return this.def.killR * (0.55 + 0.45 * this.thin); }
  get shadowR() { return this.def.r0 * 2 + 40; }
  get wallR() { return this.def.r1 * 3.4; }
  spineAt(v, out) {
    const w = this.wob * (1 + this.writhe) * Math.sin(Math.PI * v), k = v * v * this.height * 0.45, f = (1 - v) * (1 - v), A = this.gaitAmp, sw = Math.sin(this.gaitPh) * A * f, fw = Math.cos(this.gaitPh) * A * 0.45 * f * (1 - v);
    return out.set(this.lean.x * k + Math.sin(v * 4 + this.t * 1.1) * w - this.gaitZ * sw + this.gaitX * fw, 0, this.lean.y * k + Math.cos(v * 3.3 + this.t * 0.9) * w + this.gaitX * sw + this.gaitZ * fw);
  }
  radiusAt(v) { const r0 = this.def.r0 * this.thin, H = this.head, hd = H ? (v - H.y) / H.z : 0; return (r0 + (this.def.r1 * (0.45 + 0.55 * this.thin) - r0) * Math.pow(v, this.pow) + r0 * 1.3 * Math.exp(-v * 14) + (H ? H.x * Math.exp(-hd * hd) : 0)) * this.sqR; }
  // where a harpoon bites: on the band, on the side facing (px,pz)
  seam(band, px, pz, out) { this.spineAt(band.v, out); const cx = this.x + out.x, cz = this.z + out.z, d = Math.hypot(px - cx, pz - cz) || 1, r = this.radiusAt(band.v) * 1.1; return out.set(cx + (px - cx) / d * r, this.groundY + band.v * this.height, cz + (pz - cz) / d * r); }
  place(x, z) { this.x = this.ax = x; this.z = this.az = z; this.groundY = this.world.heightAt(x, z); }
  // a phase lost: it tears where its heart was, and comes back angrier
  snapBand(band) { band.gone = true; this.thinTarget = 0.42 + 0.58 * this.bandsLeft / this.bands.length; this.tear = 1; this.tearAt.set(this.heart.x - this.x, this.heart.y - this.groundY, this.heart.z - this.z); this.rage = 1 - this.bandsLeft / this.bands.length; this.vein = 1; }
  // where its heart shows: on the funnel's wall at the phase's height, on the side toward (px, py, pz)
  setHeart(px, pz, v, k, r) { this.spineAt(v, _v); const cx = this.x + _v.x, cz = this.z + _v.z, d = Math.hypot(px - cx, pz - cz) || 1, rr = this.radiusAt(v) * 0.97; this.heart.set(cx + (px - cx) / d * rr, this.groundY + v * this.height, cz + (pz - cz) / d * rr); this.heartK = k; this.heartR = r; }
  die() { this.alive = false; this.eats = false; }

  update(dt, t) {
    this.t = t; const u = this.mat.uniforms;
    // movement: ease toward the commanded velocity, lean into it
    const tg = this.alive ? this.tug : null, lim = this.world ? 1440 : 1e9;
    if (tg) { // on the line: the anchor travels (slowly), the funnel fights around it. The line bites: it stops quickly
      const k = Math.min(1, dt * 4); this.vx += (this.moveX * this.moveSpeed - this.vx) * k; this.vz += (this.moveZ * this.moveSpeed - this.vz) * k;
      this.ax = Math.max(-lim, Math.min(lim, this.ax + this.vx * dt)); this.az = Math.max(-lim, Math.min(lim, this.az + this.vz * dt));
      this.x = this.ax + tg.ox; this.z = this.az + tg.oz;
    } else if (this.alive) { // free: the same body physics as the storm nobody hunts (src/hunt.js simulate), 2.40
      this.thrashX = Math.sin(t * 2.3) * this.thrash; this.thrashZ = Math.cos(t * 1.7) * this.thrash;
      glide(this, dt, lim); this.ax = this.x; this.az = this.z;
    } else { const k = Math.min(1, dt * 1.8); this.vx += (this.moveX * this.moveSpeed - this.vx) * k; this.vz += (this.moveZ * this.moveSpeed - this.vz) * k; }
    this.groundY = this.world.heightAt(this.x, this.z);
    if (this.creature) this.creature.body(dt);
    this.writhe += ((tg ? tg.writhe : 0) - this.writhe) * Math.min(1, dt * 8);
    const lr = Math.min(1, dt * (tg ? 5 : 1.2)); // on the line it leans into what it is about to do, not just where it is going
    this.lean.x += (THREE.MathUtils.clamp(this.vx / 14 + (tg ? tg.lx : 0) + this.leanAddX, -1.5, 1.5) - this.lean.x) * lr;
    this.lean.y += (THREE.MathUtils.clamp(this.vz / 14 + (tg ? tg.lz : 0) + this.leanAddZ, -1.5, 1.5) - this.lean.y) * lr;
    this.thin += (this.thinTarget - this.thin) * Math.min(1, dt * 2.5);
    if (!this.alive) { this.cut = Math.min(1.1, this.cut + dt * 0.5); this.fade = Math.max(0, 1 - Math.max(0, this.cut - 0.6) * 2.5); if (this.cut >= 1.1) this.visible = false; }
    this.group.visible = this.visible; this.group.position.set(this.x, this.groundY, this.z);
    u.uGait.value.set(this.gaitX, this.gaitZ, this.gaitPh, this.gaitAmp); u.uSquash.value.set(this.sqH, this.sqR);
    u.uSpin.value = this.spin; u.uWob.value = this.wob * (1 + this.writhe + 0.3 * this.rage); u.uThin.value = this.thin; u.uLean.value.copy(this.lean); u.uFade.value = this.fade; u.uCut.value = this.cut;
    if (this.skirtMat) { const su = this.skirtMat.uniforms; su.uSpin.value = this.spin; su.uThin.value = 0.55 + 0.45 * this.thin; su.uLean.value.set(0, 0); su.uFade.value = this.fade * 0.82; su.uCut.value = Math.min(1, this.cut * 2.2); }
    if (this.cows) { // orbit, tumble, moo
      const k = this.fade * Math.max(0, 1 - this.cut * 2);
      this.cowSeed.forEach((c, i) => { const v = c.v + 0.05 * Math.sin(t * 0.5 + i), a = c.a + t * this.spin * c.w * 1.3, r = this.radiusAt(v) * c.r + 8; this.spineAt(v, _v); cowDummy.position.set(_v.x + Math.cos(a) * r, v * this.height, _v.z + Math.sin(a) * r); cowDummy.rotation.set(t * 1.7 * c.w + i, a, t * 1.1 + i * 2); cowDummy.scale.setScalar(c.s * k); cowDummy.updateMatrix(); this.cows.setMatrixAt(i, cowDummy.matrix); });
      this.cows.instanceMatrix.needsUpdate = true;
    }
    this.spineAt(1, this.topOffset);
    // alive: lightning inside it now and then (more often the angrier it is), the tear healing, the heart where it was set
    if (!this.mini) {
      this.veinT -= dt; if (this.veinT <= 0 && this.alive) { this.vein = 1; this.veinT = (2.4 + Math.random() * 3.5) / (1 + 1.5 * this.rage); }
      this.vein = Math.max(0, this.vein - dt * 4.5); this.tear = Math.max(0, this.tear - dt * 0.55);
      const f = this.vein > 0 ? this.vein * (0.55 + 0.45 * Math.sin(t * 61)) : 0;
      u.uVein.value = f * this.fade; u.uRage.value += (Math.max(this.rage, 0.8 * (this.fury || 0)) - u.uRage.value) * Math.min(1, dt * 2); /* (2.40: fury, a cornered storm's desperation) */ u.uWound.value += (Math.min(1, this.wound + (this.hit || 0) * 0.25) - u.uWound.value) * Math.min(1, dt * 6);
      if (this.creature) this.creature.update(dt, t);
      u.uHeart.value.copy(this.heart); u.uHeartR.value = this.heartR; u.uHeartK.value += ((this.alive ? this.heartK : 0) * this.fade - u.uHeartK.value) * Math.min(1, dt * 5); u.uTear.value.set(this.x + this.tearAt.x, this.groundY + this.tearAt.y, this.z + this.tearAt.z, this.tear); // it moves with the storm
    }
  }
}
