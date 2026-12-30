// 2.42: the creature. The tornado is a character, not weather: a face made of its own cloud (eyes that glow out of dark sockets,
// brows of torn cloud, a maw with debris for teeth), two long wiry arms of wind and debris that reach, grab, carry, wind up,
// throw, swipe, slam, guard and pull, and a body that runs: the funnel strides (its foot swings side to side, it bobs), leans
// into the run, squashes before it strikes and stretches as it lets go, and turns its face back over its shoulder to look at
// whoever is chasing it.
//
// Everything is drawn by three meshes that ride the storm's group: the face (a patch of the funnel's own surface, bent by the
// same spine as the funnel, so it leans, wobbles and strides with it), the arms (every arm and finger in one mesh, bent in the
// vertex shader along points the code below animates) and the dust streaming along the arms (one instanced mesh). The held
// prop is a fourth when there is one.
//
// The fight asks for actions (act) and sets a mood (mood, express); this file turns those into anticipation, the action itself,
// follow-through and recovery, with callbacks on the frames that matter (the hand closing, the release, the impact).
import * as THREE from '../vendor/three.module.min.js';
import { PALETTE } from './config.js';
import { AIR, SEEN, seenU } from './sky.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (k) => k * k * (3 - 2 * k);
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const easeIn = (k) => k * k;

// ---- expressions: what the face is made of, and the faces it pulls ----
// eye: how open (0 shut .. 1.3 wide); brow: the slant (+1 a furious V, -1 worried, inner ends up); browY: brows raised (+) or
// lowered; pupil: iris size; glow: how hot the eyes burn; open: the mouth; curve: grin (+) or frown (-); width: the mouth's;
// sneer: one corner up; teeth: how much of them shows; asym: one brow up (arrogance); shake: a tremble (panic, pain)
export const EXPR = {
  menace:     { eye: 0.85, brow: 0.7, browY: 0, pupil: 0.55, glow: 0.8, open: 0.16, curve: 0.65, width: 0.82, sneer: 0.25, teeth: 0.7, asym: 0, shake: 0 },
  amused:     { eye: 0.42, brow: -0.15, browY: 0.12, pupil: 0.6, glow: 0.85, open: 0.75, curve: 1.1, width: 0.98, sneer: 0.1, teeth: 1, asym: 0.2, shake: 0, laugh: 1 },
  arrogant:   { eye: 0.4, brow: 0.25, browY: 0.04, pupil: 0.5, glow: 0.7, open: 0.07, curve: 0.85, width: 0.72, sneer: 0.75, teeth: 0.35, asym: 0.85, shake: 0 },
  aggressive: { eye: 0.95, brow: 1.05, browY: -0.08, pupil: 0.38, glow: 1, open: 0.55, curve: -0.35, width: 0.92, sneer: 0.3, teeth: 1, asym: 0, shake: 0 },
  roar:       { eye: 1.12, brow: 1.1, browY: -0.02, pupil: 0.32, glow: 1.15, open: 1.05, curve: -0.2, width: 0.88, sneer: 0, teeth: 1, asym: 0, shake: 0.35 },
  surprised:  { eye: 1.32, brow: -0.7, browY: 0.26, pupil: 0.24, glow: 0.9, open: 0.7, curve: 0, width: 0.36, sneer: 0, teeth: 0.2, asym: 0, shake: 0 },
  pain:       { eye: 0.12, brow: -0.6, browY: -0.04, pupil: 0.5, glow: 0.6, open: 0.5, curve: -0.75, width: 1.02, sneer: 0.15, teeth: 1, asym: 0, shake: 0.7 },
  exhausted:  { eye: 0.3, brow: -0.45, browY: -0.1, pupil: 0.62, glow: 0.45, open: 0.42, curve: -0.45, width: 0.62, sneer: 0, teeth: 0.2, asym: 0, shake: 0.1, pant: 1 },
  panic:      { eye: 1.28, brow: -0.95, browY: 0.22, pupil: 0.18, glow: 1, open: 0.8, curve: -0.8, width: 0.7, sneer: 0, teeth: 0.55, asym: 0, shake: 1 },
  dead:       { eye: 0.0, brow: -0.3, browY: -0.1, pupil: 0.3, glow: 0, open: 0.65, curve: -0.6, width: 0.7, sneer: 0, teeth: 0.4, asym: 0, shake: 0 },
};
const KEYS = ['eye', 'brow', 'browY', 'pupil', 'glow', 'open', 'curve', 'width', 'sneer', 'teeth', 'asym', 'shake', 'laugh', 'pant'];

// the spine and radius maths (tornado.js keeps the same in JS): the face is part of the funnel's surface
export const SPINE_GLSL = `
uniform float uH,uR0,uR1,uPow,uWob,uTime,uSpin,uThin; uniform vec2 uLean; uniform vec4 uGait; uniform vec2 uSquash; uniform vec3 uHead;
vec2 spine(float v){ float f=(1.0-v)*(1.0-v);
  vec2 g=vec2(-uGait.y,uGait.x)*sin(uGait.z)*uGait.w*f + uGait.xy*cos(uGait.z)*uGait.w*0.45*f*(1.0-v);
  return uLean*v*v*uH*0.45 + vec2(sin(v*4.0+uTime*1.1),cos(v*3.3+uTime*0.9))*uWob*sin(3.14159*v) + g; }
float radius(float v){ float hd=(v-uHead.y)/uHead.z; return (mix(uR0*uThin,uR1*(0.45+0.55*uThin),pow(max(v,0.0),uPow)) + uR0*uThin*1.3*exp(-v*14.0) + uHead.x*exp(-hd*hd))*uSquash.y; }
// (2.48.1: pow of a negative is undefined: the lean at the foot asks for the radius just under it, and an iPhone answered NaN: a black wall)
float skin(float v,float a){ return 1.0+0.05*sin(v*11.0-uTime*2.2+a*2.0)+0.03*sin(v*19.0-uTime*3.1*uSpin+a*3.0)+0.016*sin(v*43.0-uTime*4.0*uSpin+a*5.0); }`; // (2.47: the ridges winding up it: the funnel and the face on it share them) // (uHead: the swell its face sits in)

// ---- the face ----
const FACE_U = 26, FACE_V = 18;
const faceGeo = (() => { const g = new THREE.PlaneGeometry(2, 2, FACE_U, FACE_V); return g; })(); // x, y in -1..1: across the arc, up the funnel
function faceMaterial(fu, shared) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: {
      uNoise: shared.uNoise, uTime: shared.uTime, uFog: shared.uFog, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar, uNight: shared.uNight, uFlash: shared.uFlash,
      uH: fu.uH, uR0: fu.uR0, uR1: fu.uR1, uPow: fu.uPow, uWob: fu.uWob, uSpin: fu.uSpin, uThin: fu.uThin, uLean: fu.uLean, uGait: fu.uGait, uSquash: fu.uSquash, uHead: fu.uHead, uFade: fu.uFade,
      uFaceA: { value: 0 }, uFaceV: { value: 0.6 }, uFaceH: { value: 0.1 }, uFaceW: { value: 1 }, uLook: { value: new THREE.Vector2() },
      uE0: { value: new THREE.Vector4() }, uE1: { value: new THREE.Vector4() }, uE2: { value: new THREE.Vector4() }, uE3: { value: new THREE.Vector4() },
      uHot: { value: new THREE.Color(PALETTE.accent) }, uSkin: { value: new THREE.Color('#3b4640') }, uShow: { value: 1 },
    },
    vertexShader: `${SPINE_GLSL}
      uniform float uFaceA,uFaceV,uFaceH,uFaceW; varying vec2 vQ; varying vec3 vW; varying float vFacing;
      void main(){ vQ=position.xy; float v=uFaceV+position.y*uFaceH, a=uFaceA-position.x*uFaceW; // (x runs to the face's own right)
        float r=radius(v)*skin(v,a)*1.05+0.8;
        vec2 sp=spine(v); vec3 p=vec3(cos(a)*r+sp.x, v*uH*uSquash.x, sin(a)*r+sp.y);
        vec4 w=modelMatrix*vec4(p,1.0); vW=w.xyz; vec3 n=normalize(mat3(modelMatrix)*vec3(cos(a),0.0,sin(a)));
        vFacing=dot(n,normalize(cameraPosition-w.xyz)); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D uNoise; uniform float uTime,uNight,uFade,uFogNear,uFogFar,uFlash,uShow; uniform vec2 uLook; uniform vec4 uE0,uE1,uE2,uE3; uniform vec3 uHot,uSkin,uFog;
      varying vec2 vQ; varying vec3 vW; varying float vFacing;
      // uE0: eye, brow, browY, pupil   uE1: glow, open, curve, width   uE2: sneer, teeth, asym, shake   uE3: laugh/pant jaw, blink, hurt flash, rage
      float eyeMask(vec2 q, float s, out float lid, out float ell){
        vec2 e=q-vec2(s*0.4, 0.2); float ex=e.x*s, ey=e.y; float open=max(uE0.x,0.03);
        float rx=0.3, ry=0.24*min(open,1.35);
        ell=(ex*ex)/(rx*rx)+(ey*ey)/(ry*ry);
        lid=ey-(ry*0.72+uE0.y*0.32*ex-uE0.y*0.04); // the upper lid: slanted down toward the middle when it is angry
        return (1.0-smoothstep(0.86,1.0,ell))*(1.0-smoothstep(-0.012,0.012,lid));
      }
      void main(){
        float face=smoothstep(-0.05,0.3,vFacing)*uFade*uShow; if(face<0.01) discard;
        vec2 q=vQ; float t=uTime;
        float n1=texture2D(uNoise,q*0.55+vec2(t*0.05,-t*0.03)).r, n2=texture2D(uNoise,q*1.6-vec2(t*0.11,t*0.07)).r;
        q+=(vec2(n1,n2)-0.5)*0.05; // its features are cloud: their edges boil
        float shake=uE2.w; q+=vec2(sin(t*53.0),cos(t*47.0))*0.012*shake;
        vec3 col=vec3(0.0); float al=0.0;
        // the brow ridge and sockets: a darker mass the eyes sit in, so the face reads as a face from a long way off
        float ry0=(q.y-0.2)/0.3, rx0=q.x/0.9, ridge=exp(-ry0*ry0)*exp(-rx0*rx0*2.0);
        col=uSkin*0.4; al=0.45*ridge;
        // ---- eyes ----
        for(int i=0;i<2;i++){ float s=i==0?-1.0:1.0, lid, ell; float m=eyeMask(q,s,lid,ell)*(1.0-uE3.y);
          vec2 e=q-vec2(s*0.4,0.2); vec2 pp=e-uLook*vec2(0.12,0.08); float pr=0.05+0.09*uE0.w;
          float iris=exp(-dot(pp,pp)/(pr*pr)), core=exp(-dot(pp,pp)/(pr*pr*0.18));
          vec3 ec=mix(vec3(0.03,0.01,0.015), uHot*0.35, 0.25*(1.0-ell)*uE1.x); ec+=uHot*1.6*iris*uE1.x; ec=mix(ec,vec3(1.0,0.96,0.9),core*uE1.x);
          float rim=smoothstep(0.6,1.0,ell)*m; ec+=uHot*0.8*rim*uE1.x; // the hot rim of the socket
          float halo=(1.0-m)*exp(-max(ell-1.0,0.0)*2.2)*step(lid,0.12)*uE1.x*(1.0-uE3.y); col+=uHot*0.5*halo; al=max(al,halo*0.5); // its glow carries
          col=mix(col,ec,m); al=max(al,m*0.97);
          // its brow: a thick ridge of cloud along the lid line, lit on its top edge
          float ex=e.x*s, by=e.y-(0.24*min(max(uE0.x,0.25),1.2)*0.72+uE0.y*0.32*ex-uE0.y*0.04+0.1+uE0.z*0.5+(s>0.0?uE2.z*0.12:0.0));
          float bx=clamp(ex/0.42,-1.0,1.0), bw=0.075*(1.0-bx*bx); float brow=(1.0-smoothstep(bw*0.6,bw,abs(by)))*step(abs(ex),0.42);
          float bs=smoothstep(-bw,bw,by); vec3 bc=mix(uHot*0.7*uE1.x+vec3(0.05,0.02,0.02), vec3(0.025,0.03,0.03), smoothstep(0.0,0.35,bs)); bc=mix(bc,uSkin*1.6+vec3(0.05),smoothstep(0.7,1.0,bs)); // lit from under by its eyes
          col=mix(col,bc,brow*0.97); al=max(al,brow*0.95); }
        // ---- the mouth ----
        float mw=0.74*uE1.w, mx=q.x/max(mw,0.05), jaw=uE3.x;
        if(abs(mx)<1.0){
          float yc=-0.47+uE1.z*0.17*mx*mx+uE2.x*0.07*mx;
          float hh=(uE1.y+jaw)*0.22*pow(max(0.0,1.0-mx*mx),0.75)+0.022;
          float dy=q.y-yc; float m=1.0-smoothstep(hh-0.012,hh+0.008,abs(dy));
          // teeth: debris, jagged, hanging from the top lip and standing on the bottom
          float tw=abs(fract(q.x*7.5+0.5)-0.5)*2.0; float tl=(0.05+0.045*uE2.y)*uE2.y*(1.0-tw)*min(1.0,(uE1.y+jaw)*3.0);
          float up=step(yc+hh-tl,q.y), dn=step(q.y,yc-hh+tl*0.8);
          float deep=1.0-clamp(abs(dy)/max(hh,0.02),0.0,1.0);
          vec3 mc=mix(vec3(0.03,0.01,0.015), uHot*1.15, deep*deep*min(1.0,uE1.y*1.6+jaw)*uE1.x*0.95+0.06*uE1.x);
          mc=mix(mc,vec3(0.95,0.9,0.76)*(0.8+0.3*n2),max(up,dn)*step(0.05,uE2.y));
          float lip=smoothstep(hh-0.03,hh,abs(dy))*m; mc+=uSkin*0.9*lip;
          col=mix(col,mc,m); al=max(al,m*0.96);
        }
        // hurt: the whole face flinches white-hot; rage burns the sockets
        col+=uHot*0.35*uE3.w*ridge; col=mix(col,vec3(1.0,0.85,0.8),uE3.z*0.45*step(0.01,al));
        float glowy=max(0.0,uE1.x-0.2); col*=1.0-0.6*uNight*(1.0-glowy);
        col*=1.0+uFlash*1.2;
        float f=smoothstep(uFogNear,uFogFar*1.4,distance(vW,cameraPosition)); col=mix(col,uFog,f*0.6);
        float edge=(1.0-smoothstep(0.82,1.0,abs(vQ.x)))*(1.0-smoothstep(0.82,1.0,abs(vQ.y)));
        float A=al*edge*face; if(A<0.03) discard; // only its features are drawn: no layer where there is nothing to see
        gl_FragColor=vec4(col,clamp(A,0.0,1.0));
        #include <colorspace_fragment>
      }`,
  });
}

// ---- the arms: every arm and finger is a tube bent along a chain of points (uP) in the vertex shader ----
const ARM_N = 14, FING_N = 5, FINGERS = 3, RAD = 12;
const CHAINS = []; // { base, n, kind: 0 arm, 1 finger, side }
for (let s = 0; s < 2; s++) CHAINS.push({ base: s * ARM_N, n: ARM_N, kind: 0, side: s });
for (let s = 0; s < 2; s++) for (let f = 0; f < FINGERS; f++) CHAINS.push({ base: 2 * ARM_N + (s * FINGERS + f) * FING_N, n: FING_N, kind: 1, side: s });
const NP = 2 * ARM_N + 2 * FINGERS * FING_N;
const armGeo = (() => {
  const pos = [], t = [], ang = [], ch = [], idx = []; let vi = 0;
  for (const c of CHAINS) {
    const rings = c.kind ? 6 : 44;
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= RAD; j++) { pos.push(0, 0, 0); t.push(i / rings); ang.push(j / RAD * Math.PI * 2); ch.push(c.base, c.n, c.kind, c.side); }
    for (let i = 0; i < rings; i++) for (let j = 0; j < RAD; j++) { const a = vi + i * (RAD + 1) + j, b = a + RAD + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } // (2.47: wound outward: until now you saw the far wall of the tube from inside)
    vi += (rings + 1) * (RAD + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  g.setAttribute('aAng', new THREE.Float32BufferAttribute(ang, 1)); g.setAttribute('aChain', new THREE.Float32BufferAttribute(ch, 4)); g.setIndex(idx); return g;
})();
const CHAIN_GLSL = `
uniform vec4 uP[${NP}];
vec4 chainAt(float base, float n, float t, out vec3 tan){
  float x=t*(n-1.0); int i=int(min(floor(x),n-2.0)); float f=x-float(i); int b=int(base);
  vec4 p0=uP[b+max(i-1,0)], p1=uP[b+i], p2=uP[b+i+1], p3=uP[b+min(i+2,int(n)-1)];
  float f2=f*f, f3=f2*f;
  vec4 p=0.5*((2.0*p1)+(-p0+p2)*f+(2.0*p0-5.0*p1+4.0*p2-p3)*f2+(-p0+3.0*p1-3.0*p2+p3)*f3);
  tan=normalize(0.5*((-p0.xyz+p2.xyz)+2.0*(2.0*p0.xyz-5.0*p1.xyz+4.0*p2.xyz-p3.xyz)*f+3.0*(-p0.xyz+3.0*p1.xyz-3.0*p2.xyz+p3.xyz)*f2)+vec3(0.0,1e-4,0.0));
  return p; }`;
// (opaque, cut out: the arms draw no translucent layer over the storm or the sky, BUDGET.layers; their edges are eaten by the noise)
function armMaterial(shared, fu) {
  return new THREE.ShaderMaterial({
    transparent: false, depthWrite: true, fog: false, alphaToCoverage: true, // (2.47: its ragged edges softened by the picture's four samples: still no translucent layer)
    uniforms: {
      uSunDir: shared.uSunDir, uGoldHaze: shared.uGoldHaze, uGoldK: shared.uGoldK, uGold: shared.uGold,
      uNoise: shared.uNoise, uTime: shared.uTime, uFog: shared.uFog, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar, uNight: shared.uNight, uFlash: shared.uFlash, uCloud: shared.uCloud,
      uFade: fu.uFade, uSeen: seenU, uP: { value: Array.from({ length: NP }, () => new THREE.Vector4()) }, uThick: { value: new THREE.Vector4(6, 2.2, 1.6, 1) }, uFray: { value: 0 }, uHit: { value: 0 },
      uColA: { value: new THREE.Color('#1b2423') }, uColB: { value: new THREE.Color('#56625a') }, uDust: { value: new THREE.Color('#9c8455') }, uHot: { value: new THREE.Color(PALETTE.accent) }, uRage: { value: 0 },
    },
    vertexShader: `${CHAIN_GLSL}
      uniform vec4 uThick; uniform float uTime,uFray; attribute float aT,aAng; attribute vec4 aChain; varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vP; varying float vKind;
      void main(){ vec3 tan; vec4 c=chainAt(aChain.x,aChain.y,aT,tan); vKind=aChain.z;
        vec3 up=abs(tan.y)>0.95?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0); vec3 b1=normalize(cross(tan,up)), b2=cross(tan,b1);
        float r = aChain.z<0.5 ? mix(uThick.x,uThick.y,pow(aT,0.55))*(1.0+0.35*exp(-aT*9.0))+uThick.y*0.6*smoothstep(0.88,1.0,aT) : uThick.z*(1.0-aT*0.85);
        r*=c.w*(1.0+(0.13*sin(aT*30.0-uTime*7.0+aAng*2.0)+0.07*sin(aT*57.0-uTime*11.0+aAng*3.0))*(1.0+uFray)); // it is wind: it ripples, wound like a rope
        vec3 off=(cos(aAng)*b1+sin(aAng)*b2); vec3 p=c.xyz+off*r;
        vUv=vec2(aAng/6.2831853,aT); vN=normalize(mat3(modelMatrix)*(off-tan*0.55*cos(aT*30.0-uTime*7.0+aAng*2.0)));
        vec4 w=modelMatrix*vec4(p,1.0); vW=w.xyz; w=viewMatrix*w; vP=w.xyz; gl_Position=projectionMatrix*w; }`,
    fragmentShader: `uniform sampler2D uNoise; uniform float uTime,uNight,uFade,uFogNear,uFogFar,uFlash,uFray,uHit,uRage; uniform vec3 uColA,uColB,uDust,uHot,uGold;
      ${AIR}
      ${SEEN}
      varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vP; varying float vKind;
      void main(){
        if(seen(vP,0.0)) discard; // 2.51: after a slam or a throw it lies across the ground in front of you, just as its ring turns green
        // streaks wound round it and running to the hand
        float s1=texture2D(uNoise,vec2(vUv.x*2.0+vUv.y*4.0-uTime*0.9, vUv.y*2.2-uTime*1.1)).r, s2=texture2D(uNoise,vec2(vUv.x*4.0+vUv.y*7.0-uTime*1.4, vUv.y*4.0-uTime*1.9)).r;
        float n=s1*0.6+s2*0.4;
        vec3 view=normalize(cameraPosition-vW), N=normalize(vN); float face=clamp(dot(N,view),0.0,1.0), rim=1.0-face;
        float key=smoothstep(-0.3,0.9,dot(N,normalize(vec3(uSunDir.x,0.45,uSunDir.y)))+(n-0.5)*0.7);
        vec3 body=mix(uColA,uColB,smoothstep(0.22,0.8,n)); body=mix(body,uDust*(0.35+0.6*n),0.35+0.25*vKind);
        vec3 c=body*(0.35+0.5*face)*(0.65+0.7*n)+(body+0.07)*uGold*key*(0.25+0.75*uGoldK); c+=uGold*0.22*uGoldK*rim*rim;
        c+=uHot*(0.08*uRage+0.5*uHit)*(0.4+n);
        c*=1.0-0.7*uNight; c*=1.0+uFlash*1.5;
        float al=smoothstep(0.0,0.42,face+(n-0.5)*0.75)*1.15; al*=1.0-uFray*0.55*smoothstep(0.45,0.75,s2); al*=uFade;
        float f=smoothstep(uFogNear,uFogFar*1.4,distance(vW,cameraPosition)); c=mix(c,airCol(normalize(vW.xz-cameraPosition.xz+vec2(1e-4))),f*0.75);
        if(al<0.3) discard; // ragged: wind with dirt in it
        gl_FragColor=vec4(c,clamp(al,0.0,1.0));
        #include <colorspace_fragment>
      }`,
  });
}
// the dust and wreckage riding the arms' wind, from shoulder to hand
function armDust(shared, am, count) {
  const seeds = new Float32Array(count * 4); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const g = new THREE.BoxGeometry(1, 1, 1); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uTime: shared.uTime, uFog: shared.uFog, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar, uP: am.uniforms.uP, uThick: am.uniforms.uThick, uFade: am.uniforms.uFade, uNight: shared.uNight },
    vertexShader: `${CHAIN_GLSL}
      uniform vec4 uThick; uniform float uTime,uFade; attribute vec4 aSeed; varying vec3 vC; varying vec3 vW;
      void main(){ float side=step(0.5,aSeed.x); float t=fract(aSeed.y+uTime*(0.18+0.25*aSeed.z)); vec3 tan; vec4 c=chainAt(side*${ARM_N}.0,${ARM_N}.0,t,tan);
        vec3 up=abs(tan.y)>0.95?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0); vec3 b1=normalize(cross(tan,up)), b2=cross(tan,b1);
        float a=aSeed.w*40.0+uTime*(5.0+3.0*aSeed.z), r=mix(uThick.x,uThick.y,t)*(1.1+0.9*aSeed.z)*c.w;
        vec3 q=position+0.5, jag=fract(sin(vec3(dot(q,vec3(12.99,78.23,37.7)),dot(q,vec3(39.35,11.14,83.2)),dot(q,vec3(73.16,52.24,9.15)))+aSeed.y*31.0)*4375.85)-0.5; vec3 shape=aSeed.w>0.55?vec3(1.5,0.12,0.4):vec3(0.75,0.55,0.65);
        vec3 lp=(position+jag*0.55)*shape*(0.5+aSeed.z*1.6)*uThick.w*uFade*smoothstep(0.0,0.08,t)*(1.0-smoothstep(0.9,1.0,t));
        float ta=a*1.7; float cs=cos(ta),sn=sin(ta); lp=vec3(lp.x*cs-lp.z*sn,lp.y,lp.x*sn+lp.z*cs);
        vec3 p=c.xyz+(cos(a)*b1+sin(a)*b2)*r+lp;
        vC=mix(vec3(0.08,0.07,0.06),vec3(0.44,0.36,0.2),step(0.55,aSeed.w))*(0.7+0.5*abs(normal.y));
        vec4 w=modelMatrix*vec4(p,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uFog; uniform float uFogNear,uFogFar,uNight; varying vec3 vC; varying vec3 vW;
      void main(){ float f=smoothstep(uFogNear,uFogFar*1.4,distance(vW,cameraPosition)); vec3 c=vC*(1.0-0.6*uNight); gl_FragColor=vec4(mix(c,uFog,f*0.7),1.0);
        #include <colorspace_fragment>
      }`,
  }), count);
  m.frustumCulled = false; return m;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const bez = (p0, p1, p2, p3, t, out) => { const u = 1 - t; return out.set(0, 0, 0).addScaledVector(p0, u * u * u).addScaledVector(p1, 3 * u * u * t).addScaledVector(p2, 3 * u * t * t).addScaledVector(p3, t * t * t); };

// ---- one arm's state: where its hand is, how it is sprung, what it holds ----
class Arm {
  constructor(side) {
    this.side = side; this.sgn = side ? 1 : -1; // -1: its left, +1: its right
    this.hand = new THREE.Vector3(); this.handV = new THREE.Vector3(); this.goal = new THREE.Vector3(); this.pts = Array.from({ length: ARM_N }, () => new THREE.Vector3());
    this.shoulder = new THREE.Vector3(); this.out = new THREE.Vector3(); this.grip = 0; this.gripGoal = 0; this.stiff = 1; this.thick = 1; this.init = false;
    this.held = null; this.heldSpin = new THREE.Vector3();
  }
}

export class Creature {
  constructor(storm, shared, opts = {}) {
    this.s = storm; this.shared = shared; const def = storm.def, fu = storm.mat.uniforms;
    this.H = def.height; this.scale = Math.max(1, def.r0 / 11) ** 0.5; // a wedge's arms are thicker, not longer
    // its head: low enough on the funnel to be in the picture when it is close, and a swell in a thin funnel for a face to sit in
    this.faceV = def.type === 'Wedge' ? 0.4 : 0.43; this.faceH = def.type === 'Wedge' ? 0.12 : 0.115;
    const want = this.H * this.faceH * 0.85, have = storm.radiusAt(this.faceV); fu.uHead.value.set(Math.max(0, want - have), this.faceV, 0.1); storm.head = fu.uHead.value;
    this.shoulderV = this.faceV - this.faceH * 1.25; this.armLen = this.H * 0.58;
    this.faceA = 0; this.faceAV = 0; this.lookX = 0; this.lookZ = 0; this.look = new THREE.Vector2(); this.lookGoal = new THREE.Vector2(); this.hasLook = false;
    this.ex = {}; for (const k of KEYS) this.ex[k] = EXPR.menace[k] || 0; this.base = 'menace'; this.over = null; this.overT = 0; this.blinkT = 2; this.blink = 0; this.hurt = 0; this.rage = 0;
    this.gaitPh = 0; this.gaitAmp = 0; this.sqH = 1; this.sqR = 1; this.leanX = 0; this.leanZ = 0; this.bob = 0;
    this.arms = [new Arm(0), new Arm(1)]; this.action = null; this.fray = 0; this.t = 0; this.dead = 0; this.struggle = 0; this.pump = 1;
    // the meshes
    this.faceMat = faceMaterial(fu, shared); this.face = new THREE.Mesh(faceGeo, this.faceMat); this.face.frustumCulled = false; this.face.renderOrder = 3; storm.group.add(this.face);
    this.armMat = armMaterial(shared, fu); this.armMesh = new THREE.Mesh(armGeo, this.armMat); this.armMesh.frustumCulled = false; this.armMesh.renderOrder = 2; storm.group.add(this.armMesh);
    this.dust = armDust(shared, this.armMat, opts.low ? 36 : 72); storm.group.add(this.dust);
    this.heldMat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.heldMeshes = [0, 1].map(() => { const m = new THREE.Mesh(undefined, this.heldMat); m.visible = false; storm.group.add(m); return m; });
    const fv = this.faceMat.uniforms; fv.uFaceV.value = this.faceV; fv.uFaceH.value = this.faceH;
    const k = this.scale; this.armMat.uniforms.uThick.value.set(9.5 * k, 4.6 * k, 3.6 * k, 1.5 * k);
  }
  dispose() { for (const m of [this.face, this.armMesh, this.dust, ...this.heldMeshes]) this.s.group.remove(m); this.faceMat.dispose(); this.armMat.dispose(); this.dust.material.dispose(); this.dust.geometry.dispose(); this.heldMat.dispose(); }

  // ---- what the fight tells it ----
  lookAt(x, z) { this.lookX = x; this.lookZ = z; this.hasLook = true; }
  set mood(name) { if (EXPR[name]) this.base = name; }
  get mood() { return this.base; }
  // a face pulled for a moment over its mood (a flinch, surprise); strongest wins while it lasts
  express(name, secs = 0.6) { if (!EXPR[name]) return; if (this.over && this.overT > 0.15 && (PRI[this.over] || 0) > (PRI[name] || 0)) return; this.over = name; this.overT = secs; }
  // something hit it: a flinch (face, body, arms jerk), the heavier the more
  flinch(k = 1) { this.hurt = Math.min(1, this.hurt + 0.5 * k); this.express('pain', 0.35 + 0.3 * k); this.sqH = Math.min(this.sqH, 1 - 0.05 * k); for (const a of this.arms) { _a.set((Math.random() - 0.5), 0.6, (Math.random() - 0.5)).multiplyScalar(this.armLen * 0.12 * k); a.handV.add(_a); } }
  get busy() { return !!this.action && !this.action.free; }
  // the hand's position in the world, and the direction the arm points at it
  handAt(i, out) { const a = this.arms[i], g = this.s.group.position; return out.copy(a.hand).add(g); }
  hold(i, geo, scale = 1) { const a = this.arms[i], m = this.heldMeshes[i]; m.geometry = geo; m.visible = true; m.scale.setScalar(scale); a.held = m; a.heldSpin.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1); }
  drop(i) { const a = this.arms[i]; if (a.held) { a.held.visible = false; a.held = null; } }

  // ---- actions. Each is a list of beats; the arm goals are set by pose() from the beat and its progress ----
  // name: grab, throw, swipe, slam, reach, guard, struggle, roar, taunt, collapse. o: { side, at (world {x,y,z}), on: { grab, release, impact, done } }
  act(name, o = {}) {
    const A = ACTIONS[name]; if (!A) return null; if (this.dead && name !== 'collapse') return null;
    if (this.action && this.action.on && this.action.on.cancel) this.action.on.cancel(this.action);
    const side = o.side ?? (o.at ? this.sideFor(o.at.x, o.at.z) : (Math.random() < 0.5 ? 0 : 1));
    this.action = { name, A, t: 0, beat: 0, bt: 0, side, at: o.at ? { x: o.at.x, y: o.at.y ?? this.s.groundY, z: o.at.z } : null, on: o.on || {}, hold: !!o.hold, fired: {}, free: false, speed: o.speed || 1, data: o.data || null };
    return this.action;
  }
  // the arm on the side nearer a point in the world
  sideFor(x, z) { const g = this.s.group.position, a = Math.atan2(z - g.z, x - g.x); return wrap(a - this.faceA) > 0 ? 0 : 1; }
  // let a held pose go on (a grab that waits for its throw, a guard, a reach)
  release() { const ac = this.action; if (ac) ac.hold = false; }
  stop() { const ac = this.action; if (ac && ac.on.cancel) ac.on.cancel(ac); this.action = null; for (let i = 0; i < 2; i++) { this.arms[i].gripGoal = 0; } }

  // ---- every frame, before the storm sets its uniforms: the body (gait, lean, squash) ----
  body(dt) {
    const s = this.s, sp = Math.hypot(s.vx, s.vz), want = this.dead ? 0 : clamp(sp / 34, 0, 1.25);
    this.gaitAmp += (want - this.gaitAmp) * Math.min(1, dt * 2.5);
    const stride = 36 * Math.max(1, this.scale), f = this.dead ? 0 : Math.max(0.5, sp) / stride; this.gaitPh += dt * f * Math.PI * 2 * this.pump;
    const dir = sp > 1 ? Math.atan2(s.vz, s.vx) : this.faceA; s.gaitX = Math.cos(dir); s.gaitZ = Math.sin(dir); s.gaitPh = this.gaitPh;
    s.gaitAmp = this.gaitAmp * s.def.r0 * 0.55 * (1 + 0.6 * this.struggle);
    // squash and stretch: a bob at twice the stride, and what the action asks (the windup sinks, the release stretches)
    this.sqH += (1 - this.sqH) * Math.min(1, dt * 5); this.bob = Math.cos(this.gaitPh * 2) * 0.025 * this.gaitAmp;
    s.sqH = this.sqH + this.bob; s.sqR = 1 + (1 - this.sqH) * 0.6 - this.bob * 0.5;
    if (this.dead > 0) { s.sqH *= 1 - 0.3 * this.dead; s.sqR *= 1 + 0.6 * this.dead; } // dying, it slumps and spreads
    // leaning: into the run (a sprinting storm leans hard over), and whatever the action adds
    const lx = this.leanX, lz = this.leanZ; this.leanX *= Math.exp(-dt * 3); this.leanZ *= Math.exp(-dt * 3);
    s.leanAddX = lx + s.gaitX * 0.35 * Math.max(0, this.gaitAmp - 0.5); s.leanAddZ = lz + s.gaitZ * 0.35 * Math.max(0, this.gaitAmp - 0.5);
  }

  // ---- every frame, after the storm has moved: the face, the arms ----
  update(dt, t) {
    const s = this.s; this.t = t; const G = s.group.position;
    // where it looks: the head turns toward what it watches (lagging, with a little overshoot), the eyes lead it
    let want = this.faceA; if (this.hasLook) want = Math.atan2(this.lookZ - G.z, this.lookX - G.x); else { const sp = Math.hypot(s.vx, s.vz); if (sp > 2) want = Math.atan2(s.vz, s.vx); }
    const ac = this.action; if (ac && ac.at && ac.A.face) want = Math.atan2(ac.at.z - G.z, ac.at.x - G.x);
    const d = wrap(want - this.faceA); this.faceAV += (d * 9 - this.faceAV * 4.2) * Math.min(1, dt * 1.8); this.faceAV = clamp(this.faceAV, -3.2, 3.2); this.faceA = wrap(this.faceA + this.faceAV * dt);
    this.lookGoal.set(clamp(-wrap(want - this.faceA) * 2.2, -1, 1), clamp(this.lookUp || 0, -1, 1)); this.look.lerp(this.lookGoal, Math.min(1, dt * 12));
    // the action, beat by beat
    if (ac) this.step(dt, ac);
    // the face
    this.overT -= dt; if (this.overT <= 0) this.over = null; const tgt = EXPR[this.dead > 0.5 ? 'dead' : this.over || this.base];
    for (const k of KEYS) { const v = tgt[k] || 0; this.ex[k] += (v - this.ex[k]) * Math.min(1, dt * (this.over ? 14 : 6)); }
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 1; this.blinkT = 2.2 + Math.random() * 3.5; } this.blink = Math.max(0, this.blink - dt * 7);
    this.hurt = Math.max(0, this.hurt - dt * 3);
    const E = this.ex, u = this.faceMat.uniforms, jaw = (E.laugh || 0) * 0.18 * Math.abs(Math.sin(t * 11)) + (E.pant || 0) * 0.14 * (0.5 + 0.5 * Math.sin(t * 6));
    u.uFaceA.value = this.faceA; u.uLook.value.copy(this.look);
    u.uFaceW.value = Math.min(1.45, this.H * this.faceH * 1.12 / Math.max(8, s.radiusAt(this.faceV)));
    u.uE0.value.set(E.eye, E.brow, E.browY, E.pupil); u.uE1.value.set(E.glow * (1 - this.dead), E.open, E.curve, E.width); u.uE2.value.set(E.sneer, E.teeth, E.asym, E.shake + this.hurt * 0.3);
    u.uE3.value.set(jaw, this.blink > 0.5 ? 1 : 0, this.hurt, this.rage);
    // the arms
    this.arms.forEach((a, i) => this.arm(dt, t, a, i));
    const am = this.armMat.uniforms; am.uFray.value = this.fray; am.uHit.value = this.hurt; am.uRage.value = this.rage;
    this.armMesh.visible = this.dust.visible = this.face.visible = s.visible && this.dead < 1;
  }

  // where the arm hangs, pumps and points when no action is driving it: it runs with its arms, and hangs them when it tires
  rest(a, i, out) {
    const s = this.s, H = this.H, L = this.armLen, F = this.faceA, sg = a.sgn, fwd = _e.set(Math.cos(F), 0, Math.sin(F));
    const run = clamp(this.gaitAmp, 0, 1.2), pump = Math.sin(this.gaitPh + (i ? Math.PI : 0)) * run;
    const sp = Math.hypot(s.vx, s.vz), mx = sp > 2 ? s.vx / sp : fwd.x, mz = sp > 2 ? s.vz / sp : fwd.z;
    out.copy(a.shoulder).addScaledVector(a.out, L * (0.46 + 0.08 * Math.sin(this.t * 0.9 + i * 2)))
      .addScaledVector(UP, -L * (0.62 - 0.06 * this.struggle) + Math.sin(this.t * 1.3 + i) * L * 0.04);
    out.x += mx * pump * L * 0.32; out.z += mz * pump * L * 0.32; out.y += Math.abs(pump) * L * 0.08;
    return out.setY(Math.max(out.y, H * 0.05));
  }

  arm(dt, t, a, i) {
    const s = this.s, H = this.H, F = this.faceA, sg = a.sgn, ang = F + sg * 1.32, v = this.shoulderV;
    s.spineAt(v, _a); const r = s.radiusAt(v) * 0.86;
    a.out.set(Math.cos(ang), 0, Math.sin(ang)); a.shoulder.set(_a.x + a.out.x * r, v * H * (s.sqH || 1), _a.z + a.out.z * r);
    if (!a.goalSet) this.rest(a, i, a.goal); a.goalSet = false;
    if (!a.init) { a.init = true; a.hand.copy(a.goal); for (const p of a.pts) p.copy(a.shoulder); }
    // the hand is sprung: it overshoots and settles (follow-through), stiffer when the arm is tensed for a strike
    const k = 26 * a.stiff, c = 7.5 * Math.sqrt(a.stiff);
    _b.subVectors(a.goal, a.hand).multiplyScalar(k).addScaledVector(a.handV, -c); a.handV.addScaledVector(_b, Math.min(dt, 0.05)); a.hand.addScaledVector(a.handV, Math.min(dt, 0.05));
    const gy = 2; if (a.hand.y < gy) { a.hand.y = gy; if (a.handV.y < 0) a.handV.y *= -0.2; }
    a.grip += (a.gripGoal - a.grip) * Math.min(1, dt * 10); a.stiff += (1 - a.stiff) * Math.min(1, dt * 1.5);
    // the arm from shoulder to hand: out from the body first, then an elbow that bows outward the more slack there is, a ripple of wind
    const L = this.armLen, S = a.shoulder, Hd = a.hand, dist = S.distanceTo(Hd), slack = Math.max(0, L - dist) / L;
    const p1 = _c.copy(S).addScaledVector(a.out, L * 0.22).addScaledVector(UP, L * 0.06);
    const p2 = _d.copy(Hd).lerp(S, 0.4).addScaledVector(a.out, L * (0.08 + 0.32 * slack)).addScaledVector(UP, -L * 0.06 * slack); // the elbow sags out: an arm, not a handle
    const U = this.armMat.uniforms.uP.value, base = i * ARM_N, wob = L * (0.012 + 0.03 * slack) * (1 + this.struggle);
    for (let j = 0; j < ARM_N; j++) {
      const tt = j / (ARM_N - 1); bez(S, p1, p2, Hd, tt, _f);
      const wv = Math.sin(tt * 7 - t * 4.2 + i * 1.7) * Math.sin(Math.PI * tt) * wob; _f.x += -a.out.z * wv; _f.z += a.out.x * wv; _f.y += Math.cos(tt * 5 - t * 3.1 + i) * wob * 0.6 * Math.sin(Math.PI * tt);
      // each point follows its ideal a little later than the one before: the whip
      const p = a.pts[j], kk = j === 0 ? 1 : Math.min(1, dt * (34 - 22 * tt)); p.lerp(_f, j === ARM_N - 1 ? 1 : kk);
      U[base + j].set(p.x, p.y, p.z, (1 - 0.35 * this.fray * tt) * a.thick * (1 - this.dead * tt));
    }
    // the hand: three claws, splayed open or closed round whatever it holds
    const tip = a.pts[ARM_N - 1], dir = _a.subVectors(tip, a.pts[ARM_N - 3]).normalize(), b1 = _b.crossVectors(dir, Math.abs(dir.y) > 0.9 ? _e.set(1, 0, 0) : UP).normalize(), b2 = _c.crossVectors(dir, b1);
    const fl = L * 0.13 * this.scale ** 0.3, spread = 1.05 - 0.75 * a.grip, curl = 0.25 + 1.1 * a.grip, twist = t * 0.3 + i;
    for (let f = 0; f < FINGERS; f++) {
      const phi = twist + f * Math.PI * 2 / FINGERS, rx = Math.cos(phi), rz = Math.sin(phi), fb = 2 * ARM_N + (i * FINGERS + f) * FING_N;
      for (let j = 0; j < FING_N; j++) {
        const tt = j / (FING_N - 1), out = spread * tt - curl * tt * tt;
        _d.copy(tip).addScaledVector(dir, fl * tt * (1 - 0.4 * a.grip)).addScaledVector(b1, rx * fl * out * 0.8).addScaledVector(b2, rz * fl * out * 0.8);
        U[fb + j].set(_d.x, _d.y, _d.z, (1 - this.dead) * (1 - 0.3 * this.fray));
      }
    }
    if (a.held) { a.held.position.copy(tip).addScaledVector(dir, fl * 0.35); a.held.rotation.x += dt * a.heldSpin.x * (1 - a.grip * 0.8); a.held.rotation.y += dt * a.heldSpin.y; a.held.rotation.z += dt * a.heldSpin.z * (1 - a.grip * 0.8); }
  }

  // one step of the action in progress: which beat it is in, how far through, the pose that asks for, and its callbacks
  step(dt, ac) {
    const beats = ac.A.beats; let b = beats[ac.beat];
    ac.t += dt; ac.bt += dt * ac.speed;
    while (b && ac.bt >= b.dur && !(b.hold && ac.hold)) {
      if (b.fire && !ac.fired[b.fire]) { ac.fired[b.fire] = true; const f = ac.on[b.fire]; if (f) f(ac); this.cue(b.fire, ac); }
      ac.bt -= b.dur; ac.beat++; b = beats[ac.beat]; if (b && b.enter) this.cue(b.enter, ac);
    }
    if (!b) { this.action = null; if (ac.on.done) ac.on.done(ac); return; }
    if (b.hold && ac.hold && ac.bt > b.dur) ac.bt = b.dur;
    ac.free = !!b.free;
    const k = b.dur > 0 ? clamp(ac.bt / b.dur, 0, 1) : 1; ac.A.pose(this, ac, b.id, k, dt);
  }
  // the beats that move the whole body as well as an arm
  cue(id, ac) {
    if (id === 'windup') { this.sqH = 0.93; }
    else if (id === 'release' || id === 'impact') { this.sqH = 1.07; }
  }
  // set an arm's goal for this frame (world point, or local with local=true), its grip and how tense it is
  aim(i, x, y, z, grip = null, stiff = null, local = false) {
    const a = this.arms[i], G = this.s.group.position; a.goalSet = true; if (local) a.goal.set(x, y, z); else a.goal.set(x - G.x, y - G.y, z - G.z);
    if (grip !== null) a.gripGoal = grip; if (stiff !== null) a.stiff = Math.max(a.stiff, stiff);
  }
}
const PRI = { pain: 3, panic: 3, surprised: 2, roar: 2, aggressive: 1, amused: 1 };

// ---- the actions: beats { id, dur, fire (callback at its end), hold (wait for release()), free (interruptible) } and the pose ----
// Poses use the storm-local frame: the shoulder of arm i is c.arms[i].shoulder, its outward direction c.arms[i].out
const L_ = (c) => c.armLen;
function behind(c, i, back, up, out) { // a point behind its shoulder, away from where it faces (the windup)
  const a = c.arms[i], F = c.faceA, fx = Math.cos(F), fz = Math.sin(F);
  return out.copy(a.shoulder).addScaledVector(a.out, L_(c) * 0.3).set(out.x - fx * L_(c) * back, a.shoulder.y + L_(c) * up, out.z - fz * L_(c) * back);
}
function localOf(c, p, out) { const G = c.s.group.position; return out.set(p.x - G.x, (p.y ?? c.s.groundY) - G.y, p.z - G.z); }
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
export const ACTIONS = {
  // reach down for something on the ground, close the claws on it, lift it to the windup and hold it there until throw
  grab: {
    face: false,
    beats: [{ id: 'reach', dur: 0.75 }, { id: 'clutch', dur: 0.22, fire: 'grab' }, { id: 'lift', dur: 0.55, fire: 'lifted' }, { id: 'ready', dur: 0.3, hold: true, free: true }],
    pose(c, ac, id, k) {
      const i = ac.side, at = localOf(c, ac.at, _p);
      if (id === 'reach') { const e = easeOut(k); _q.copy(c.arms[i].hand).lerp(at, e * 0.5); c.aim(i, at.x * e + _q.x * (1 - e), Math.max(at.y + 1, at.y + 30 * (1 - e)), at.z * e + _q.z * (1 - e), 0, 1.6, true); c.leanX += at.x / 900 * 0.02; c.leanZ += at.z / 900 * 0.02; }
      else if (id === 'clutch') c.aim(i, at.x, at.y + 1, at.z, 1, 2, true);
      else { behind(c, i, 0.32, 0.12 + 0.05 * k, _q); c.aim(i, _q.x, _q.y, _q.z, 1, 1.2, true); }
    },
  },
  // the throw: a deeper windup (it leans back, looks at its target), the release, the arm following through past it
  throw: {
    face: true,
    beats: [{ id: 'windup', dur: 0.5, enter: 'windup' }, { id: 'release', dur: 0.14, fire: 'release' }, { id: 'follow', dur: 0.45 }, { id: 'recover', dur: 0.4, free: true }],
    pose(c, ac, id, k) {
      const i = ac.side, a = c.arms[i], at = localOf(c, ac.at, _p), F = c.faceA;
      if (id === 'windup') { behind(c, i, 0.42 + 0.1 * k, 0.22, _q); c.aim(i, _q.x, _q.y, _q.z, 1, 1.4, true); c.leanX -= Math.cos(F) * 0.025; c.leanZ -= Math.sin(F) * 0.025; c.express('aggressive', 0.4); }
      else if (id === 'release') { _q.copy(a.shoulder).lerp(at, 0.35); _q.y = a.shoulder.y + L_(c) * 0.1; c.aim(i, _q.x, _q.y, _q.z, 0, 4, true); c.leanX += Math.cos(F) * 0.06; c.leanZ += Math.sin(F) * 0.06; }
      else if (id === 'follow') { _q.copy(a.shoulder).lerp(at, 0.42); _q.y = a.shoulder.y - L_(c) * (0.35 + 0.15 * k); _q.addScaledVector(a.out, -L_(c) * 0.3 * k); c.aim(i, _q.x, _q.y, _q.z, 0, 1.5, true); }
    },
  },
  // the swipe: the arm drawn far back and low (a long anticipation), a sweep across the ground in front of it, follow-through
  swipe: {
    face: true,
    beats: [{ id: 'draw', dur: 0.95, enter: 'windup' }, { id: 'sweep', dur: 0.36, fire: 'impact' }, { id: 'follow', dur: 0.5 }, { id: 'recover', dur: 0.55, free: true }],
    pose(c, ac, id, k) {
      const i = ac.side, a = c.arms[i], at = localOf(c, ac.at, _p), F = Math.atan2(at.z, at.x), R = Math.hypot(at.x, at.z), sg = a.sgn;
      const sweep = (u) => { const ang = F + sg * (1.1 - 2.2 * u); return _q.set(Math.cos(ang) * R, 6, Math.sin(ang) * R); };
      if (id === 'draw') { const p = sweep(-0.05 * ease(k)); p.y = 10 + L_(c) * 0.2 * ease(k); c.aim(i, p.x, p.y, p.z, 0.2, 1.3, true); c.express('aggressive', 0.5); c.leanX -= Math.cos(F) * 0.02; c.leanZ -= Math.sin(F) * 0.02; }
      else if (id === 'sweep') { const p = sweep(easeIn(k)); c.aim(i, p.x, p.y, p.z, 0.3, 5, true); c.express('roar', 0.4); }
      else if (id === 'follow') { const p = sweep(1 + 0.15 * k); p.y = 8 + L_(c) * 0.1 * k; c.aim(i, p.x, p.y, p.z, 0, 1.5, true); }
      else { c.express('exhausted', 0.3); }
    },
  },
  // the slam: both arms up high (it rises, stretched), down on the ground in front of it together, and it is dazed after
  slam: {
    face: true,
    beats: [{ id: 'raise', dur: 1.1, enter: 'windup' }, { id: 'smash', dur: 0.2, fire: 'impact' }, { id: 'dazed', dur: 1.6 }, { id: 'recover', dur: 0.5, free: true }],
    pose(c, ac, id, k) {
      const at = localOf(c, ac.at, _p), R = Math.hypot(at.x, at.z), F = Math.atan2(at.z, at.x);
      for (let i = 0; i < 2; i++) {
        const a = c.arms[i], sg = a.sgn;
        if (id === 'raise') { _q.copy(a.shoulder).addScaledVector(a.out, L_(c) * 0.2); _q.y = a.shoulder.y + L_(c) * (0.35 + 0.25 * ease(k)); c.aim(i, _q.x, _q.y, _q.z, 1, 1.2, true); c.express('roar', 0.5); }
        else if (id === 'smash') { const ang = F + sg * 0.18; c.aim(i, Math.cos(ang) * R * 0.92, 4, Math.sin(ang) * R * 0.92, 1, 6, true); }
        else if (id === 'dazed') { const ang = F + sg * 0.3; c.aim(i, Math.cos(ang) * R * 0.8, 3 + 6 * k, Math.sin(ang) * R * 0.8, 0.3, 0.6, true); c.express('exhausted', 0.4); }
      }
      if (id === 'raise') { c.sqH = Math.max(c.sqH, 1 + 0.05 * ease(k)); }
      if (id === 'dazed') { c.lookUp = -0.4; } else c.lookUp = 0;
    },
  },
  // reaching for the truck and holding it (the grab): the hand goes to ac.at every frame (the fight moves it), the claws close
  reach: {
    face: true,
    beats: [{ id: 'reach', dur: 0.55, fire: 'grab' }, { id: 'hold', dur: 0.2, hold: true }, { id: 'let', dur: 0.5, free: true }],
    pose(c, ac, id, k) {
      const i = ac.side, at = localOf(c, ac.at, _p);
      if (id === 'reach') c.aim(i, at.x, at.y + 3 + 20 * (1 - k), at.z, 0, 2, true);
      else if (id === 'hold') c.aim(i, at.x, at.y + 2.5, at.z, 1, 3, true);
      else { _q.copy(c.arms[i].shoulder).addScaledVector(c.arms[i].out, L_(c) * 0.3); _q.y -= L_(c) * 0.3; c.aim(i, _q.x, _q.y, _q.z, 0, 1, true); }
    },
  },
  // guarding its face against a harpoon: the arm across the front of it, high, until release()
  guard: {
    face: true,
    beats: [{ id: 'up', dur: 0.35 }, { id: 'hold', dur: 0.1, hold: true }, { id: 'down', dur: 0.4, free: true }],
    pose(c, ac, id, k) {
      const i = ac.side, a = c.arms[i], F = c.faceA, r = c.s.radiusAt(c.faceV) * 1.6;
      _q.set(Math.cos(F) * r + Math.cos(F + Math.PI / 2 * -a.sgn) * r * 0.3, c.faceV * c.H * 0.95, Math.sin(F) * r + Math.sin(F + Math.PI / 2 * -a.sgn) * r * 0.3);
      if (id !== 'down') c.aim(i, _q.x, _q.y, _q.z, 0.6, 2, true);
    },
  },
  // swatting something out of the air (a harpoon it saw coming): a quick backhand toward ac.at
  swat: {
    face: true,
    beats: [{ id: 'cock', dur: 0.16 }, { id: 'hit', dur: 0.12, fire: 'impact' }, { id: 'follow', dur: 0.4, free: true }],
    pose(c, ac, id, k) {
      const i = ac.side, a = c.arms[i], at = localOf(c, ac.at, _p);
      if (id === 'cock') { _q.copy(a.shoulder).addScaledVector(a.out, L_(c) * 0.45); c.aim(i, _q.x, _q.y + L_(c) * 0.1, _q.z, 0.2, 3, true); c.express('aggressive', 0.4); }
      else if (id === 'hit') c.aim(i, at.x, at.y, at.z, 0.1, 6, true);
      else { _q.copy(at).addScaledVector(a.out, -L_(c) * 0.3); c.aim(i, _q.x, _q.y - 10, _q.z, 0, 1, true); c.express('amused', 0.8); }
    },
  },
  // the roar: arms flung wide and up, chest out (the core shows), mouth wide
  roar: {
    face: true,
    beats: [{ id: 'in', dur: 0.35, enter: 'windup' }, { id: 'out', dur: 0.12, fire: 'impact' }, { id: 'hold', dur: 0.8, hold: true }, { id: 'down', dur: 0.4, free: true }],
    pose(c, ac, id, k) {
      for (let i = 0; i < 2; i++) {
        const a = c.arms[i];
        if (id === 'in') { _q.copy(a.shoulder).addScaledVector(a.out, L_(c) * 0.15); _q.y -= L_(c) * 0.25; c.aim(i, _q.x, _q.y, _q.z, 1, 1.5, true); c.express('aggressive', 0.4); }
        else if (id !== 'down') { _q.copy(a.shoulder).addScaledVector(a.out, L_(c) * 0.62); _q.y += L_(c) * 0.38; c.aim(i, _q.x, _q.y, _q.z, 0, 3, true); c.express('roar', 0.3); }
      }
      if (id === 'out' || id === 'hold') c.sqH = Math.max(c.sqH, 1.04);
    },
  },
  // the taunt: one arm beckons (come on, then), the face laughing at you
  taunt: {
    face: true,
    beats: [{ id: 'wave', dur: 1.5 }, { id: 'down', dur: 0.3, free: true }],
    pose(c, ac, id, k) {
      const i = ac.side, a = c.arms[i], F = c.faceA;
      if (id === 'wave') { const w = Math.sin(k * Math.PI * 4); _q.copy(a.shoulder).addScaledVector(a.out, L_(c) * 0.3); _q.x += Math.cos(F) * L_(c) * (0.25 + 0.12 * w); _q.z += Math.sin(F) * L_(c) * (0.25 + 0.12 * w); _q.y += L_(c) * (0.1 + 0.08 * w); c.aim(i, _q.x, _q.y, _q.z, 0.5 + 0.5 * w, 1, true); c.express('amused', 0.4); }
    },
  },
  // straining at the harpoon lines: both arms haul, the body heaves (the fight sets ac.at to the way it pulls)
  struggle: {
    face: false,
    beats: [{ id: 'haul', dur: 1, hold: true, free: true }],
    pose(c, ac, id, k) {
      const t = c.t, at = ac.at ? localOf(c, ac.at, _p) : _p.set(1, 0, 0), F = Math.atan2(at.z, at.x);
      for (let i = 0; i < 2; i++) { const a = c.arms[i], sg = a.sgn, ang = F + sg * (0.9 + 0.4 * Math.sin(t * 3 + i * 2)); const r = L_(c) * (0.5 + 0.15 * Math.sin(t * 4.1 + i)); c.aim(i, Math.cos(ang) * r, a.shoulder.y * (0.5 + 0.3 * Math.sin(t * 2.6 + i * 1.3)), Math.sin(ang) * r, 0.8, 1.4, true); }
    },
  },
  // the end: arms thrown up, then they come apart and fall
  collapse: {
    face: false,
    beats: [{ id: 'scream', dur: 0.7 }, { id: 'fall', dur: 2.2 }],
    pose(c, ac, id, k) {
      for (let i = 0; i < 2; i++) {
        const a = c.arms[i];
        if (id === 'scream') { _q.copy(a.shoulder).addScaledVector(a.out, L_(c) * 0.45); _q.y += L_(c) * (0.4 + 0.05 * Math.sin(c.t * 30)); c.aim(i, _q.x, _q.y, _q.z, 0, 3, true); c.express('panic', 0.5); }
        else { _q.copy(a.shoulder).addScaledVector(a.out, L_(c) * (0.5 + 0.3 * k)); _q.y = Math.max(3, a.shoulder.y * (1 - k) - L_(c) * 0.2 * k); c.aim(i, _q.x, _q.y, _q.z, 0, 0.4, true); }
      }
      if (id === 'fall') { c.dead = Math.min(1, k * 1.1); c.fray = Math.max(c.fray, k); }
    },
  },
};
