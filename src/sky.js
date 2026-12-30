// Sky dome (storm shelf over a clear morning horizon), the rotating wall cloud, rain, and the light.
import * as THREE from '../vendor/three.module.min.js';
import { noiseTexture } from './geo.js';

const S = 'assets/materials/';

// 2.47: the light everything outdoors agrees on. The horizon's colour in a direction (the haze the land fades into is the very
// strip of sky behind it, so distance reads as air and never as a grey wall), and the sun's shadow map as the ground, the roads and
// the crops read it (the vehicles, trees and buildings read the same map the way three.js has them do it)
// 2.50, 2.51: in the duel, whatever stands between the camera and your truck thins out round it. uSeen: the truck as the camera
// has it, and how much (World.seeThrough). seen(p, gap): p, a point in the same view, is in the way, at least gap m nearer than
// the truck. A grain of it is left, so you know that something is there
export const seenU = { value: new THREE.Vector4(0, 0, -1, 0) };
// (way: the same for what is already see-through, 0 clear of the truck to 1 square in front of it)
export const SEEN = `uniform vec4 uSeen;
  float way(vec3 p, float gap) { float l = length(uSeen.xyz), al = dot(p, uSeen.xyz) / (l * l), off = length(p - uSeen.xyz * al) / (8.5 * max(al, 0.02)); return al < 1.0 - max(0.05, gap / l) ? uSeen.w * (1.0 - smoothstep(0.6, 1.0, off)) : 0.0; }
  bool seen(vec3 p, float gap) { return uSeen.w > 0.0 && fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > 1.0 - 0.93 * way(p, gap); }
`;
export const AIR = `uniform vec2 uSunDir; uniform vec3 uFog, uGoldHaze; uniform float uGoldK;
  vec3 airCol(vec2 d){ float t=max(0.0,dot(d,uSunDir)*0.5+0.5); return mix(uFog,uGoldHaze,uGoldK*(0.1+0.9*t*t*t)); }`;
export const SHADE = `
#include <packing>
  uniform sampler2D uShMap; uniform mat4 uShMat; uniform float uShK;
  float sunShade(vec3 w){
    #ifdef SHADOWS
    if(uShK<0.01) return 1.0; vec3 p=(uShMat*vec4(w,1.0)).xyz; vec2 e=abs(p.xy-0.5); float in_=1.0-smoothstep(0.4,0.5,max(e.x,e.y)); if(in_<=0.0||p.z>1.0) return 1.0;
    float z=p.z-0.0012, px=1.0/SHADOWS; vec2 g=p.xy/px-0.5, f=fract(g); g=(floor(g)+0.5)*px; float s=0.0;
    // four texels, blended by where between them the point is: a soft edge a texel wide for four reads
    s+=mix(mix(step(z,unpackRGBAToDepth(texture2D(uShMap,g))),step(z,unpackRGBAToDepth(texture2D(uShMap,g+vec2(px,0.0)))),f.x),mix(step(z,unpackRGBAToDepth(texture2D(uShMap,g+vec2(0.0,px)))),step(z,unpackRGBAToDepth(texture2D(uShMap,g+vec2(px,px)))),f.x),f.y);
    return 1.0-(1.0-s)*in_*uShK;
    #else
    return 1.0;
    #endif
  }`;
export const SHADOW_SIZE = 1024, SHADOW_REACH = 46; // texels across the sun's shadow map, and the metres it covers each way

// 2.47: each storm has its own weather. sun: the light under the shelf; haze: what the distance fades to toward it, fog: away from
// it; deck, lit: the cloud's dark and light; glow: the hail-lit green inside the shelf round the funnel, and how strong
export const MOODS = {
  pete:     { sun: '#ffc27a', haze: '#d8a878', fog: '#5d7274', deck: '#1b2629', lit: '#64787a', glow: '#3f7a68', glowK: 0.5 },  // a clear evening gap under the shelf
  agnes:    { sun: '#ffd9a0', haze: '#b9ad84', fog: '#4b635c', deck: '#131f1d', lit: '#4f6b60', glow: '#3f9a78', glowK: 1.0 },  // a hail core: green
  sisters:  { sun: '#ff9d5c', haze: '#d08258', fog: '#665f63', deck: '#1f1d25', lit: '#7a6468', glow: '#7a5a4a', glowK: 0.6 },  // a red dusk
  midnight: { sun: '#8aa3c8', haze: '#2a3a4c', fog: '#1a262e', deck: '#141d24', lit: '#4a5f70', glow: '#3a6a78', glowK: 0.5 },
};

export class Sky {
  constructor(scene, camera, low = false) {
    this.scene = scene; this.camera = camera; this.low = low; this.storm = 1; this.flash = 0; this.flashT = 0; this.vis = 1; this.ice = 0; this.calm = false; this.night = 0; this.nightTarget = 0; // vis: fog distance multiplier (hail); ice: 0..1 hail in the air
    const noise = noiseTexture(128, 11);
    // one set of uniforms every weather shader shares
    this.uniforms = {
      uNoise: { value: noise }, uTime: { value: 0 }, uStorm: { value: 1 }, uFlash: { value: 0 },
      uTint: { value: new THREE.Color(1, 1, 1) }, uFog: { value: new THREE.Color('#6f8280') }, uFogNear: { value: 250 }, uFogFar: { value: 2600 },
      uTor: { value: new THREE.Vector3(0, 0, 1) }, uCloud: { value: new THREE.Color('#16282a') }, uCloudLit: { value: new THREE.Color('#3d5a52') },
      // the light under the shelf (2.15): a dusty gold horizon behind the storm as you see it, the storm's shadow reaching toward you
      // night (2.26): Old Midnight's fight is after dark. uNight darkens everything that shares these; the lightning opens it up, and the
      // truck's headlights throw a pool on the ground ahead of it (uHead: x, z, heading x, z; uHeadK: how strong)
      uNight: { value: 0 }, uHead: { value: new THREE.Vector4(0, 0, 0, 1) }, uHeadK: { value: 0 },
      uTorDir: { value: new THREE.Vector2(0, 1) }, uGold: { value: new THREE.Color('#c9a466') }, uGoldHaze: { value: new THREE.Color('#9c9072') }, uGoldK: { value: 0 },
      // 2.47: where the sun is (it stands off to one side of the storm, so everything has a lit side and a dark one), the shelf's
      // colours, the shelf's middle over the funnel (x, y, z, the wall cloud's radius), and the sun's shadow map
      uSunDir: { value: new THREE.Vector2(0, 1) }, uDeck: { value: new THREE.Color('#1b2629') }, uDeckLit: { value: new THREE.Color('#64787a') }, uGlow: { value: new THREE.Color('#3f7a68') }, uTop: { value: new THREE.Vector4(0, 320, 0, 250) },
      uShMap: { value: null }, uShMat: { value: new THREE.Matrix4() }, uShK: { value: 0 },
    };
    this.mood = {}; for (const [k, m] of Object.entries(MOODS)) this.mood[k] = Object.fromEntries(Object.entries(m).map(([n, v]) => [n, typeof v === 'string' ? new THREE.Color(v) : v]));
    this.now = Object.fromEntries(Object.entries(this.mood.pete).map(([n, v]) => [n, v.isColor ? v.clone() : v])); this.moodId = 'pete';
    this.goldK = 0; this.shade = 1; // shade: how much light reaches what the camera is following (0.42 deep under the storm .. 1)
    scene.fog = new THREE.Fog('#6f8280', 250, 2600);
    this.hemi = new THREE.HemisphereLight('#9fc0c4', '#b5a66a', 1.2); scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#ffe2b0', 2.2); this.sun.position.set(0.97, 0.3, 0.09); scene.add(this.sun); scene.add(this.sun.target);
    if (!low) { // 2.47: the sun casts shadows, over the ground round your truck; the map is drawn once a frame, just before the picture (src/main.js)
      const c = this.sun.shadow.camera; c.left = c.bottom = -SHADOW_REACH; c.right = c.top = SHADOW_REACH; c.near = 1; c.far = 340; this.sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE); this.sun.shadow.bias = -0.0016; this.sun.shadow.normalBias = 0.06; this.sun.castShadow = true;
    }
  }

  async load() {
    const loader = new THREE.TextureLoader();
    const [eq, cube, info] = await Promise.all([
      loader.loadAsync(S + 'sky_equirect.png'),
      new THREE.CubeTextureLoader().loadAsync([S + 'sky_px.png', S + 'sky_nx.png', S + 'sky_py.png', S + 'sky_ny.png', S + 'sky_pz.png', S + 'sky_nz.png']),
      fetch(S + 'sky.sky.json').then((r) => r.json()),
    ]);
    eq.colorSpace = THREE.SRGBColorSpace; eq.wrapS = THREE.RepeatWrapping; cube.colorSpace = THREE.SRGBColorSpace;
    this.envMap = cube; this.info = info;
    const sd = info.sun_direction_yup; this.sunDir = new THREE.Vector3(sd[0], Math.max(0.22, sd[1]), sd[2]).normalize(); this.sun.position.copy(this.sunDir);
    this.clearHorizon = new THREE.Color().setRGB(info.horizon_rgb[0], info.horizon_rgb[1], info.horizon_rgb[2], THREE.SRGBColorSpace);
    this.clearAmbient = new THREE.Color().setRGB(info.ambient_rgb[0], info.ambient_rgb[1], info.ambient_rgb[2], THREE.SRGBColorSpace);
    const u = this.uniforms;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, defines: this.low ? { LOW: 1 } : {},
      uniforms: { uSky: { value: eq }, uNoise: u.uNoise, uTime: u.uTime, uStorm: u.uStorm, uNight: u.uNight, uFlash: u.uFlash, uFog: u.uFog, uSunDir: u.uSunDir, uGoldHaze: u.uGoldHaze, uGold: u.uGold, uGoldK: u.uGoldK, uDeck: u.uDeck, uDeckLit: u.uDeckLit, uGlow: u.uGlow, uTop: u.uTop },
      vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.0); gl_Position=p.xyww; }`,
      // 2.47: a supercell. The shelf is a real ceiling at the funnel's top, met by each ray of the view: lumps hang from it, lit from
      // under by the low sun; round the funnel they are drawn out into bands that turn about it; a green glow of hail inside. Under
      // the shelf's edge the evening comes in, with rain hanging from the cloud in the distance and the far country along the bottom
      fragmentShader: `uniform sampler2D uSky,uNoise; uniform float uTime,uStorm,uFlash,uNight; uniform vec3 uDeck,uDeckLit,uGlow,uGold; uniform vec4 uTop; varying vec3 vDir;
        ${AIR}
        float N(vec2 p){ return textureLod(uNoise,p,0.0).r; } float NL(vec2 p,float l){ return textureLod(uNoise,p,l).r; }
        void main(){ vec3 d=normalize(vDir); float y=d.y; vec2 hd=normalize(d.xz+vec2(1e-4));
          float sunA=dot(hd,uSunDir), toward=smoothstep(-0.4,1.0,sunA), az=atan(hd.y,hd.x)/6.2831853;
          vec3 c=vec3(0.0);
          // ---- the open sky under the shelf ----
          vec3 air=airCol(hd), open=mix(air,mix(uFog*1.15+vec3(0.02,0.05,0.07),uGold*vec3(0.9,0.86,0.84),toward*0.55*uGoldK),smoothstep(0.0,0.14,y));
          float sd=1.0-dot(d,normalize(vec3(uSunDir.x,0.085,uSunDir.y))); // where the sun is, just under the shelf
          open+=uGold*uGoldK*(1.5*exp(-sd*260.0)+0.55*exp(-sd*26.0)+0.16*exp(-sd*4.0));
          #ifndef LOW
          float streaks=N(vec2(az*9.0+0.3,y*7.0+0.1))-0.5; open*=1.0+0.35*streaks*smoothstep(0.0,0.05,y); // thin cloud lying across it
          // the far country: a low line of trees and rises, hardly darker than the air in front of it
          float rise=0.004+0.007*N(vec2(az*7.0,0.37))+0.0035*N(vec2(az*61.0,0.71)); open=mix(open,air*0.72,(1.0-smoothstep(rise-0.0012,rise+0.0012,y))*0.6);
          #endif
          // ---- the shelf ----
          float H=max(60.0,uTop.y-cameraPosition.y); vec2 rel=cameraPosition.xz+d.xz/max(y,0.015)*H-uTop.xz; float R=uTop.w, r=length(rel)/R, far=1.0-smoothstep(0.05,0.3,y);
          vec2 p=rel*0.00085+vec2(uTime*0.0022,uTime*0.0014);
          #ifdef LOW
          float n=N(p*1.6), cn=n, lit=0.0;
          #else
          // lumps, and the same a little nearer the sun: a lump's face toward the sun is where it hangs lower than what is past it
          vec2 sun2=uSunDir*0.03, q=p*3.3+vec2(0.31,0.17); float fy=max(y,0.02), l1=max(0.0,log2(H*0.00022/(fy*fy))), l2=l1+1.7; // (toward the horizon the ceiling is seen edge on: read it blurred by as much as a pixel covers, or it scratches)
          float n1=NL(p,l1), n2=NL(q,l2), n=n1*0.62+n2*0.38;
          float lit=(n1-NL(p+sun2,l1))*1.1+(n2-NL(q+sun2*2.0,l2))*0.55;
          // round the funnel the shelf is drawn out into turning bands
          float a=atan(rel.y,rel.x)/6.2831853, lr=log(r+0.2), ring=1.0-smoothstep(1.2,5.5,r);
          vec2 sw=vec2(a*2.0+lr*0.62-uTime*0.012,lr*1.15+0.2), sx=vec2(a*5.0+lr*1.7-uTime*0.03,lr*2.6); float b1=N(sw), b2=N(sx);
          float bn=b1*0.6+b2*0.4, bl=(b1-N(sw+vec2(0.0,0.05)))*1.0+(b2-N(sx+vec2(0.0,0.07)))*0.6;
          n=mix(n,bn,ring); lit=mix(lit,bl*dot(rel/(r*R),uSunDir)*-0.9+abs(bl)*0.35,ring); float cn=n1;
          #endif
          vec3 cloud=mix(uDeck,uDeckLit,smoothstep(0.22,0.95,n)*0.85);
          cloud+=uGold*max(lit,0.0)*(0.35+1.5*far)*(0.3+0.7*toward)*(0.25+0.75*uGoldK)*1.7; cloud*=1.0+min(lit,0.0)*1.6; // lit from under, and its own shade
          cloud+=uGlow*(0.22+0.5*n)*smoothstep(0.7,1.6,r)*(1.0-smoothstep(1.8,6.5,r))*0.55; // hail light
          cloud*=mix(1.0,0.5+0.5*smoothstep(0.5,2.4,r),0.9); // the wall cloud's own dark
          // its edge: ragged, low, brighter where it thins
          float edge=mix(1.25,0.082,uStorm), e=y+(cn-0.5)*0.075+(n-0.5)*0.03, cover=smoothstep(edge-0.02,edge+0.035,e), thin=1.0-smoothstep(edge,edge+0.2,e);
          cloud+=uGold*thin*thin*(0.1+0.42*toward)*(0.35+0.65*uGoldK)*0.75; cloud=mix(cloud,air,far*far*0.3);
          cloud+=vec3(0.75,0.85,1.0)*uFlash*(0.1+n*n*1.3);
          // ---- rain hanging from it, far off ----
          #ifndef LOW
          float rk=smoothstep(0.52,0.74,N(vec2(az*5.0+0.13+y*0.12,0.63)))*(1.0-0.75*smoothstep(0.55,0.98,sunA)), rs=N(vec2(az*46.0+y*2.2,y*0.9+uTime*0.01));
          vec3 rainC=mix(air*0.42,uDeckLit*0.55,0.45);
          #endif
          vec3 clear=open; if(uStorm<0.995) clear=mix(texture2D(uSky,vec2(atan(d.z,d.x)/6.2831853+0.5,asin(clamp(y,-1.0,1.0))/3.14159265+0.5)).rgb,open,smoothstep(0.35,1.0,uStorm));
          c=mix(clear,cloud,cover);
          #ifndef LOW
          c=mix(c,rainC,rk*(0.55+0.45*rs)*0.8*smoothstep(0.35,1.0,uStorm)*(1.0-smoothstep(edge+0.02,edge+0.14,y)));
          #endif
          vec3 dark=c*vec3(0.2,0.25,0.36)+vec3(0.001,0.002,0.005); c=mix(c,dark,uNight); c+=vec3(0.6,0.7,1.0)*uFlash*uNight*cover*(0.1+0.5*n); // night: a little moon in the cloud, and the flashes
          gl_FragColor=vec4(c,1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; this.scene.add(this.dome);
    // the storm sky as a reflection (2.17): the dome alone (layer 1), rendered into a small cube twice a second where the camera is,
    // so steel shows the shelf and the gold strip under it rather than the clear morning the cube map was baked from. Not on the low tier
    if (!this.low) { this.cubeRT = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType }); this.cubeCam = new THREE.CubeCamera(1, 12000, this.cubeRT); this.cubeCam.layers.set(1); this.dome.layers.enable(1); this.stormEnv = this.cubeRT.texture; this.capT = 0; }
    // the wall cloud: a rotating collar the funnel hangs from
    // 2.47: lowered out of the shelf like a bowl, ragged at its rim, its underside lit from the sun's side (it was a flat disc)
    this.wall = new THREE.Mesh(new THREE.RingGeometry(0.02, 1, 48, 7), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, defines: this.low ? { LOW: 1 } : {},
      uniforms: { uNoise: u.uNoise, uTime: u.uTime, uFlash: u.uFlash, uDeck: u.uDeck, uDeckLit: u.uDeckLit, uGold: u.uGold, uGoldK: u.uGoldK, uNight: u.uNight, uSunDir: u.uSunDir, uSpin: { value: 1 }, uAlpha: { value: 1 } },
      vertexShader: `uniform float uTime,uSpin; varying vec2 vP; void main(){ vP=position.xy; float r=length(vP), a=atan(vP.y,vP.x);
        float drop=0.2*(1.0-smoothstep(0.3,0.98,r))*(1.0+0.14*sin(a*3.0+uTime*0.3*uSpin)+0.1*sin(a*7.0-r*9.0+uTime*0.5*uSpin)); // (+z is down once it is laid flat)
        gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,drop,1.0); }`,
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime,uFlash,uSpin,uAlpha,uGoldK,uNight; uniform vec3 uDeck,uDeckLit,uGold; uniform vec2 uSunDir; varying vec2 vP;
        void main(){ float r=length(vP), a=atan(vP.y,vP.x)/6.2831853, lr=log(r+0.12);
          vec2 u1=vec2(a*3.0+uTime*0.035*uSpin+lr*0.8,lr*1.1), u2=vec2(a*7.0+uTime*0.06*uSpin+lr*1.6,lr*2.4);
          float s1=textureLod(uNoise,u1,0.0).r, s2=textureLod(uNoise,u2,0.0).r, n=s1*0.62+s2*0.38;
          float bl=(s1-textureLod(uNoise,u1+vec2(0.0,0.06),0.0).r)+(s2-textureLod(uNoise,u2+vec2(0.0,0.08),0.0).r)*0.6;
          vec3 c=mix(uDeck*0.55,uDeckLit*0.8,smoothstep(0.3,0.95,n))*(0.45+0.55*smoothstep(0.12,0.75,r));
          float side=dot(normalize(vP+vec2(1e-4)),uSunDir); // the bowl's far wall faces the sun
          c+=uGold*uGoldK*(max(0.0,-side)*0.10+0.05)*smoothstep(0.25,0.8,r)*(0.4+0.9*n); c*=1.0+bl*1.3;
          c*=1.0-0.72*uNight; c+=vec3(0.7,0.8,1.0)*uFlash*(0.15+n*n)*(1.0-0.5*uNight);
          float al=(1.0-smoothstep(0.42,0.98,r+(s1-0.5)*0.5+(s2-0.5)*0.22))*uAlpha;
          gl_FragColor=vec4(c,al);
          #include <colorspace_fragment>
        }`,
    }));
    this.wall.rotation.x = Math.PI / 2; this.wall.renderOrder = 1; this.scene.add(this.wall);
    // rain: streaks in a box that follows the camera, wrapped in the vertex shader
    // (2.47: slivers of light a couple of centimetres wide that thin to nothing at both ends and fade near and far, in place of
    // one-pixel lines: soft on any screen. It follows the camera again: from 2.26 to 2.46 its box had been left at the world's middle)
    const COUNT = 620, pos = new Float32Array(COUNT * 12), at = new Float32Array(COUNT * 8), ix = [];
    for (let i = 0; i < COUNT; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); for (let k = 0; k < 4; k++) { pos.set([x, y, z], (i * 4 + k) * 3); at.set([k >> 1, (k & 1) * 2 - 1], (i * 4 + k) * 2); } const o = i * 4; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setAttribute('aEnd', new THREE.BufferAttribute(at, 2)); rg.setIndex(ix);
    this.rain = new THREE.Mesh(rg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { uTime: u.uTime, uAmount: { value: 0 }, uWind: { value: new THREE.Vector3(0.3, -1, 0.1) }, uStreak: { value: new THREE.Vector3(0.8, -2.6, 0.3) }, uCam: { value: new THREE.Vector3() }, uGold: u.uGold, uGoldK: u.uGoldK, uNight: u.uNight, uFlash: u.uFlash, uFog: u.uFog },
      vertexShader: `attribute vec2 aEnd; uniform float uTime,uAmount; uniform vec3 uWind,uCam,uStreak; varying float vA; varying vec2 vE;
        void main(){ vec3 box=vec3(64.0,40.0,64.0); vec3 p=position*box; p+=uWind*uTime*46.0; p=mod(p-uCam,box)-box*0.5; float d=length(p);
          vec3 st=uStreak*(0.55+0.5*fract(position.x*17.3)); p+=st*aEnd.x; vec3 w=normalize(cross(st,p)+vec3(1e-4)); p+=w*aEnd.y*(0.011+0.0007*d);
          vE=vec2(aEnd.x,aEnd.y); vA=step(fract(position.z*31.7),uAmount)*smoothstep(3.0,9.0,d)*(1.0-smoothstep(20.0,32.0,d)); gl_Position=projectionMatrix*viewMatrix*vec4(p+uCam,1.0); }`,
      fragmentShader: `uniform vec3 uGold,uFog; uniform float uGoldK,uNight,uFlash; varying float vA; varying vec2 vE; void main(){ float a=vA*sin(vE.x*3.14159)*(1.0-abs(vE.y)); if(a<0.01) discard;
        gl_FragColor=vec4(mix(vec3(0.55,0.62,0.64),uGold*0.9,0.4*uGoldK)*(1.0-0.55*uNight)+vec3(0.5,0.6,0.8)*uFlash*0.3,a*0.3);
        #include <colorspace_fragment>
      }`,
    }));
    this.rain.frustumCulled = false; this.rain.renderOrder = 6; this.scene.add(this.rain);
    return this;
  }

  capture(renderer, dt) { if (!this.cubeCam) return; this.capT -= dt; if (this.capT > 0) return; this.capT = 0.5; this.captures = (this.captures || 0) + 1; this.cubeCam.position.copy(this.camera.position); this.cubeCam.update(renderer, this.scene); this.stormEnv.needsPMREMUpdate = true; }
  strike(power = 1) { this.flash = Math.max(this.flash, power); }
  // the shadow map covers the ground you are looking at: round your truck and ahead of the camera. Its middle moves a whole texel at a
  // time, so the shadows' edges hold still while you drive
  aimShadow(dir, subj, cam) {
    const L = this.sun, y = subj.y || 0, e = 2 * SHADOW_REACH / SHADOW_SIZE; let fx = subj.x - cam.x, fz = subj.z - cam.z, l = Math.hypot(fx, fz);
    if (l < 3 || subj === cam) { this.camera.getWorldDirection(_w); fx = _w.x; fz = _w.z; l = Math.hypot(fx, fz) || 1; }
    _c.set(subj.x + fx / l * SHADOW_REACH * 0.62, y, subj.z + fz / l * SHADOW_REACH * 0.62);
    _m.lookAt(dir, _o, _up); _r.setFromMatrixColumn(_m, 0); _t.setFromMatrixColumn(_m, 1); const a = _c.dot(_r), c = _c.dot(_t);
    _c.addScaledVector(_r, Math.round(a / e) * e - a).addScaledVector(_t, Math.round(c / e) * e - c);
    L.target.position.copy(_c); L.target.updateMatrixWorld(); L.position.copy(_c).addScaledVector(dir, 150);
    const u = this.uniforms, S = L.shadow; u.uShMap.value = S.map ? S.map.texture : null; u.uShMat.value = S.matrix;
  }
  // once a frame, just before the picture. A device that has given up most of its distant detail (src/governor.js) gives these up too:
  // they fade out, and the map is no longer drawn
  drawShadows(renderer, detail = 1) {
    if (!this.sun.castShadow) return; const u = this.uniforms, want = detail < 0.6 || u.uNight.value > 0.5 ? 0 : 1, k = this.shadeK = want ? Math.min(1, (this.shadeK || 0) + 0.05) : Math.max(0, (this.shadeK || 0) - 0.05);
    this.sun.shadow.intensity = k * 0.85; u.uShK.value = this.sun.shadow.map ? k * 0.92 : 0; renderer.shadowMap.needsUpdate = k > 0 || !this.sun.shadow.map;
  }
  setRain(on) { this.rain.visible = on; }

  // storm 0 (clear morning) .. 1 (under the shelf); tornado gives the wall cloud and ground shadow a centre
  update(dt, t, stormTarget, tor, prox, mover) {
    const u = this.uniforms; u.uTime.value = t;
    // the storm's own weather (MOODS): cut to when a fight starts, never faded through another storm's
    const id = tor && this.mood[tor.def.mood || tor.def.id] ? tor.def.mood || tor.def.id : 'pete', M = this.mood[id];
    if (id !== this.moodId) { this.moodId = id; for (const k in M) if (M[k].isColor) this.now[k].copy(M[k]); this.now.glowK = M.glowK; }
    u.uGold.value.copy(M.sun); u.uGoldHaze.value.copy(M.haze); u.uDeck.value.copy(M.deck); u.uDeckLit.value.copy(M.lit); u.uGlow.value.copy(M.glow).multiplyScalar(M.glowK * 0.6);
    this.storm += (stormTarget - this.storm) * Math.min(1, dt * (stormTarget < this.storm ? 0.7 : 2));
    this.night += (this.nightTarget - this.night) * Math.min(1, dt * 1.5); const nk = this.night * (0.35 + 0.65 * this.storm); u.uNight.value = nk; // the sky that breaks after a night storm is a blue dawn
    this.flash = Math.max(0, this.flash - dt * 3.2);
    // one stroke and a fainter return stroke, never a strobe; calm mode gets a single soft pulse
    const fl = this.calm ? this.flash * 0.4 : this.flash * (0.78 + 0.22 * Math.sin(t * 30)); u.uFlash.value = fl * (1 + 7 * nk); u.uStorm.value = this.storm; // (at night a flash shows you the world)
    const s = this.storm, dark = 1 - 0.16 * s - 0.14 * s * prox;
    u.uTint.value.setRGB(dark * (1 - 0.06 * s) * (1 - 0.955 * nk), dark * (1 - 0.94 * nk), dark * (1 - 0.03 * s) * (1 - 0.9 * nk)); // (linear: after the sRGB curve, 0.05 still reads)
    u.uFog.value.copy(this.clearHorizon).lerp(M.fog, s * 0.92).lerp(_iceFog, this.ice * 0.55).lerp(_nightFog, nk * 0.92); this.scene.fog.color.copy(u.uFog.value);
    // hail closes the distance in; a lightning flash throws it open again for a moment, and whatever was out there shows
    const see = (1 - (1 - this.vis) * (1 - Math.min(1, fl * 1.4))) * (1 + fl * 0.5);
    u.uFogNear.value = this.scene.fog.near = (200 - 110 * s * prox) * (0.4 + 0.6 * see); u.uFogFar.value = this.scene.fog.far = (3000 - 1300 * s) * see * (1 - 0.35 * nk);
    this.hemi.intensity = (2.2 - 0.5 * s) * (1 + fl * 2.5); this.hemi.color.copy(this.clearAmbient).lerp(_stormSky, s);
    // the light comes from behind the storm as you see it: the gold strip, the sun swung round under the shelf (low, so it rakes),
    // and the storm's shadow reaching across the ground toward you. What the camera follows darkens with the ground under it
    const cam = this.camera.position, gk = tor && tor.visible ? s * tor.fade * (1 - nk) : 0; // (no gold strip at night)
    this.goldK += (gk - this.goldK) * Math.min(1, dt * 1.5); u.uGoldK.value = this.goldK;
    if (tor) { _w.set(tor.x - cam.x, 0, tor.z - cam.z); if (_w.lengthSq() > 1) { _w.normalize(); const td = u.uTorDir.value, k = Math.min(1, dt * 2); td.x += (_w.x - td.x) * k; td.y += (_w.z - td.y) * k; td.normalize(); } }
    // 2.47: the sun stands about 40 degrees to one side of the storm and follows more slowly than you can swing round it, so the
    // storm, the truck and every tree have a lit side and a dark one, and the shadows rake across the ground instead of hiding behind
    const TD = u.uTorDir.value, sd = this.sunDir || _east, b = this.sunB = Math.max(0.0001, Math.min(1, this.storm * (tor && tor.visible ? 1 : 0.4))), SD = u.uSunDir.value;
    _s.set(sd.x + (TD.x * SUN_C - TD.y * SUN_S - sd.x) * b, 0, sd.z + (TD.x * SUN_S + TD.y * SUN_C - sd.z) * b).normalize();
    const sk = this.sunInit ? Math.min(1, dt * 0.7) : 1; this.sunInit = true; SD.x += (_s.x - SD.x) * sk; SD.y += (_s.z - SD.y) * sk; SD.normalize();
    _s.set(SD.x, sd.y + (SUN_UP - sd.y) * b, SD.y).normalize();
    const subj = mover || cam; this.shade = 1;
    if (tor && tor.visible) { const r = tor.shadowR * (tor.alive ? 1 : 0.4 + 0.6 * tor.fade), rx = subj.x - tor.x, rz = subj.z - tor.z, al = -(rx * TD.x + rz * TD.y), ac = -rx * TD.y + rz * TD.x, td = Math.hypot(ac, (al - r * 1.4) * 0.62); this.shade = 1 - (1 - (0.46 + 0.54 * sstep(r * 0.6, r * 4.5, td)) * (0.8 + 0.2 * sstep(r * 2, r * 9, td))) * this.goldK; }
    const lit = this.shade; this.sun.intensity = (2.4 - 0.9 * s) * (0.3 + 0.7 * lit); this.hemi.intensity *= 0.72 + 0.28 * lit; this.hemi.color.lerp(_shadeSky, (1 - lit) * 0.5); this.sun.color.copy(_sunClear).lerp(M.sun, this.goldK);
    if (this.sun.castShadow) this.aimShadow(_s, subj, cam); else { this.sun.position.copy(_s); this.sun.target.position.set(0, 0, 0); }
    if (nk > 0) { this.hemi.intensity *= 1 - 0.86 * nk; this.hemi.color.lerp(_moon, nk); this.sun.intensity *= 1 - 0.92 * nk; this.sun.color.lerp(_moon, nk); } // moonlight, just
    if (tor) {
      u.uTor.value.set(tor.x, tor.z, tor.visible ? tor.shadowR * (tor.alive ? 1 : tor.fade) + 0.001 : 0.001); // (2.24: its shadow goes as it fades, not the moment it is hit)
      this.wall.visible = tor.visible; this.wall.position.set(tor.x + tor.topOffset.x, tor.groundY + tor.height + 6, tor.z + tor.topOffset.z); u.uTop.value.set(this.wall.position.x, this.wall.position.y, this.wall.position.z, tor.wallR);
      this.wall.scale.setScalar(tor.wallR); this.wall.material.uniforms.uSpin.value = tor.spin; this.wall.material.uniforms.uAlpha.value = tor.fade * Math.min(1, s * 1.4);
    } else { u.uTor.value.set(0, 0, 0.001); this.wall.visible = false; }
    this.rain.material.uniforms.uAmount.value = s * (0.45 + 0.55 * prox) * (1 + 0.6 * nk); // rain-wrapped at night
    this.rain.material.uniforms.uCam.value.copy(this.camera.position);
    if (tor) { _w.set(tor.x - this.camera.position.x, 0, tor.z - this.camera.position.z).normalize(); this.rain.material.uniforms.uWind.value.set(_w.x * 0.35 + _w.z * 0.2 * tor.spin, -1, _w.z * 0.35 - _w.x * 0.2 * tor.spin); }
    // at speed the rain comes at you: streaks stretch back along your own velocity (the cheapest honest speed cue there is)
    const st = this.rain.material.uniforms.uStreak.value, wv = this.rain.material.uniforms.uWind.value; if (mover) st.set(wv.x * 2.6 - mover.vx * 0.055, -2.6, wv.z * 2.6 - mover.vz * 0.055); else st.set(wv.x * 2.6, -2.6, wv.z * 2.6);
  }
}
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const _o = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _c = new THREE.Vector3(), _r = new THREE.Vector3(), _t = new THREE.Vector3(), _m = new THREE.Matrix4(), _east = new THREE.Vector3(0.97, 0.3, 0.09);
const SUN_C = Math.cos(0.72), SUN_S = Math.sin(0.72), SUN_UP = 0.46; // the sun's place: this far round from the storm, this high
const _sunClear = new THREE.Color('#ffe2b0'), _shadeSky = new THREE.Color('#7f9aa6'), _s = new THREE.Vector3();
const _nightFog = new THREE.Color('#0a1316'), _moon = new THREE.Color('#8aa3c8');
const _iceFog = new THREE.Color('#93a8a6'), _stormSky = new THREE.Color('#7fa6a2'), _w = new THREE.Vector3();
