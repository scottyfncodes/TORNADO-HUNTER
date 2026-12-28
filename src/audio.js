// All sound is synthesised with Web Audio: nothing to download, works offline, unlocks on the first tap.
// The music is score.js (what to play) and music.js (the band); this file is everything else, and the switch for both.
import { Music } from './music.js';
import { THEMES, mtof } from './score.js';

let ctx = null, master = null, muted = false, music = null, musicOn = true, heartAt = 0, key = THEMES.pete.root;
const STREAK = [0, 3, 5, 7, 10, 12]; // a run of critical hits climbs the minor pentatonic of the storm's key
// the storm's key note, in the octave nearest `hz`: the pings and rings are tuned to the band
const inKey = (hz, up = 0) => { let f = mtof(key + up); while (f < hz / 1.4142) f *= 2; while (f >= hz * 1.4142) f /= 2; return f; };
const duck = (k, hold) => { if (music) music.duck(k, hold); };
let wind, roar, rain, engine, cable, skid, rush, hail;
let noiseBuf = null;

function makeNoise() {
  const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = w * 0.35 + last * 4.5; }
  return buf;
}
function noiseLoop(type, freq, q) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = 0;
  src.connect(f).connect(g).connect(master); src.start();
  return { f, g };
}
function env(g, t, a, peak, d) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(type, f0, f1, dur, vol, when = 0, out = master) {
  if (!ctx) return;
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  env(g, t, 0.005, vol, dur); o.connect(g).connect(out || master); o.start(t); o.stop(t + dur + 0.05);
}
function burst(type, freq, q, dur, vol, sweepTo, when = 0, out = master) {
  if (!ctx) return;
  const t = ctx.currentTime + when, src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const g = ctx.createGain(); env(g, t, 0.004, vol, dur);
  src.connect(f).connect(g).connect(out || master); src.start(t, Math.random()); src.stop(t + dur + 0.1);
}
// 2.48: a place for a sound: quieter, duller and later the further off it is, and on the side it is on (pan -1..1). Everything made
// for it goes in here; it lets go of itself after `secs`
function spot(d, pan, secs) {
  const g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, near = 0.62 / (1 + (d / 110) * (d / 110) * 0.55); // (0.62: a barn going at 60 m peaks where an explosion on the truck does, not over it)
  g.gain.value = near; f.type = 'lowpass'; f.frequency.value = 500 + 15000 * Math.exp(-d / 130); g.connect(f); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)) * Math.min(0.75, d / 60); f.connect(p).connect(master); } else f.connect(master);
  setTimeout(() => { g.disconnect(); f.disconnect(); if (p) p.disconnect(); }, (secs + 0.6) * 1000); return g;
}
// wood giving way: a groan that climbs, through a body that rings like a board
function creak(f0, f1, dur, vol, when, out) {
  const t = ctx.currentTime + when, o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); l.type = 'square'; l.frequency.setValueAtTime(17, t); l.frequency.linearRampToValueAtTime(41, t + dur); lg.gain.value = f0 * 0.22; l.connect(lg).connect(o.frequency);
  f.type = 'bandpass'; f.frequency.setValueAtTime(f0 * 6, t); f.frequency.exponentialRampToValueAtTime(f1 * 7, t + dur); f.Q.value = 5; env(g, t, dur * 0.6, vol, dur * 0.5);
  o.connect(f).connect(g).connect(out); o.start(t); l.start(t); o.stop(t + dur * 1.2); l.stop(t + dur * 1.2);
}
const snaps = (n, from, over, out, vol = 0.4, lo = 700, hi = 2100) => { for (let i = 0; i < n; i++) { const w = from + over * Math.pow(Math.random(), 1.3), f = lo + (hi - lo) * Math.random(); burst('bandpass', f, 2.4, 0.03 + 0.03 * Math.random(), vol * (0.5 + 0.5 * Math.random()), f * 0.5, w, out); } }; // splintering
const tinkle = (n, from, over, out, vol = 0.05) => { for (let i = 0; i < n; i++) { const f = 2600 + 3400 * Math.random(); tone('sine', f, f * 0.97, 0.09 + 0.12 * Math.random(), vol * (0.4 + 0.6 * Math.random()), from + over * Math.random(), out); } }; // glass
const shriek = (from, dur, out, vol = 0.09, f = 520) => { burst('bandpass', f * 3, 14, dur, vol * 6, f * 6.5, from, out); burst('bandpass', f * 1.7, 18, dur * 0.8, vol * 6, f * 3.1, from + 0.05, out); }; // sheet metal torn
const bell = (f, vol, when, out) => [[0.5, 1.6, 0.5], [1, 1, 2.0], [1.19, 0.6, 1.5], [1.56, 0.45, 1.1], [2.0, 0.5, 0.9], [2.74, 0.25, 0.5]].forEach(([r, v, d]) => tone('sine', f * r, f * r * 0.997, d, vol * v, when, out)); // a real one's partials: the hum, the prime, the tierce...
let wreckAt = 0, wreckN = 0;

export const audio = {
  get ready() { return !!ctx; },
  get muted() { return muted; },
  // must be called from a user gesture (iOS)
  unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch { ctx = null; return; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp).connect(ctx.destination);
    noiseBuf = makeNoise();
    wind = noiseLoop('bandpass', 500, 0.7); roar = noiseLoop('lowpass', 120, 0.3); rain = noiseLoop('highpass', 3500, 0.2); skid = noiseLoop('bandpass', 1700, 5); rush = noiseLoop('bandpass', 900, 0.5); hail = noiseLoop('bandpass', 5200, 1.4);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), ef = ctx.createBiquadFilter(), eg = ctx.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 55; o2.frequency.value = 27.5; ef.type = 'lowpass'; ef.frequency.value = 400; eg.gain.value = 0;
    o1.connect(ef); o2.connect(ef); ef.connect(eg).connect(master); o1.start(); o2.start(); engine = { o1, o2, ef, g: eg };
    const co = ctx.createOscillator(), cg = ctx.createGain(); co.type = 'triangle'; co.frequency.value = 110; cg.gain.value = 0; co.connect(cg).connect(master); co.start(); cable = { o: co, g: cg };
    music = new Music(ctx, master); music.setOn(musicOn);
  },
  // the music: a switch of its own (Sound: no music), and the fight as main.js reads it, every frame
  get musicOn() { return musicOn; },
  setMusic(on) { musicOn = on; if (music) music.setOn(on); },
  score(st) { if (st.storm && THEMES[st.storm]) key = THEMES[st.storm].root; if (music && ctx.state === 'running') music.update(st); },
  musicState() { return music ? music.state() : null; },
  setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05); },
  suspend(on) { if (ctx) { if (on) ctx.suspend(); else ctx.resume(); } },
  // continuous beds, set every frame. prox 0..1 (near the funnel), storm 0..1, speed 0..1, throttle 0..1, tension <0 slack .. >1 over
  beds({ prox = 0, storm = 0, speed = 0, throttle = 0, tension = null, playing = false, drift = 0, boost = false, hail: ice = 0, hull = 1 }) {
    if (!ctx) return;
    const t = ctx.currentTime, k = 0.12;
    // with the band playing, the wind and the roar give it a little room: the wind sits where the tune does
    const room = music && musicOn && !muted ? 1 : 0;
    wind.g.gain.setTargetAtTime((0.04 * storm + 0.2 * prox) * (1 - 0.25 * room), t, k); wind.f.frequency.setTargetAtTime(380 + 900 * prox, t, k);
    roar.g.gain.setTargetAtTime(0.85 * prox * prox * (1 - 0.15 * room), t, k); roar.f.frequency.setTargetAtTime(90 + 160 * prox, t, k);
    rain.g.gain.setTargetAtTime(0.03 * storm, t, 0.4); hail.g.gain.setTargetAtTime(0.085 * ice, t, 0.3);
    // the engine: pitch tracks speed, opens up on boost; air rushing past is half the feeling of going fast
    engine.g.gain.setTargetAtTime(playing ? 0.03 + 0.045 * throttle + (boost ? 0.03 : 0) : 0, t, 0.08);
    engine.o1.frequency.setTargetAtTime(46 + 120 * speed + (boost ? 26 : 0), t, 0.06); engine.o2.frequency.setTargetAtTime(23 + 60 * speed + (boost ? 13 : 0), t, 0.06);
    engine.ef.frequency.setTargetAtTime(300 + 1500 * speed + (boost ? 900 : 0), t, 0.1);
    rush.g.gain.setTargetAtTime(playing ? 0.1 * speed * speed : 0, t, 0.15); rush.f.frequency.setTargetAtTime(500 + 1300 * speed, t, 0.15);
    skid.g.gain.setTargetAtTime(playing ? 0.07 * drift : 0, t, 0.05);
    // a hull under 30% has a heartbeat, quicker the less there is
    if (playing && hull < 0.3 && t >= heartAt) { heartAt = t + 0.55 + 1.5 * Math.max(0, hull); tone('sine', 64, 38, 0.13, 0.5); tone('sine', 58, 36, 0.12, 0.32, 0.17); }
    if (tension === null || tension < 0) cable.g.gain.setTargetAtTime(0, t, 0.05);
    else { cable.g.gain.setTargetAtTime(0.06, t, 0.05); cable.o.frequency.setTargetAtTime(160 + 520 * Math.min(1, tension), t, 0.05); }
  },
  tick() { tone('square', 880, 880, 0.04, 0.05); },
  ui() { tone('triangle', 520, 780, 0.07, 0.08); },
  deny() { tone('square', 160, 120, 0.1, 0.06); },
  ready_() { tone('triangle', 660, 990, 0.09, 0.09); },
  probeLaunch() { burst('bandpass', 900, 2, 0.25, 0.3, 2400); },
  ping() { tone('sine', 1320, 1320, 0.5, 0.16); tone('sine', 1980, 1980, 0.35, 0.07, 0.08); },
  harpoon() { burst('highpass', 1200, 1, 0.12, 0.4); tone('sawtooth', 220, 60, 0.25, 0.15); },
  twang() { tone('triangle', 98, 196, 0.5, 0.3); tone('triangle', 147, 294, 0.4, 0.15, 0.02); },
  // the line taking the strain as a harpooned storm winds up: a groan that swells and climbs until it goes (k: 0..1, how hard)
  strain(dur = 1, k = 1) {
    if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(52, t); o.frequency.exponentialRampToValueAtTime(90 + 70 * k, t + dur);
    f.type = 'bandpass'; f.frequency.setValueAtTime(240, t); f.frequency.exponentialRampToValueAtTime(700 + 500 * k, t + dur); f.Q.value = 3;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1 + 0.12 * k, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + dur + 0.12);
    burst('highpass', 2600, 2, dur, 0.04 + 0.05 * k, 5200); // the cable singing
  },
  lineSnap() { burst('highpass', 3000, 1, 0.08, 0.6); tone('sawtooth', 900, 80, 0.3, 0.2); },
  // k: the Turbo level, 0..5 (2.25). Fitted exhausts afterfire: a few pops and a crackle behind the whoosh, more of them each level
  boost(k = 0) {
    burst('bandpass', 400, 1.5, 0.7, 0.35, 2600); if (!k) return;
    burst('lowpass', 260, 0.8, 0.5, 0.25 + 0.04 * k, 90, 0.04); // the flame catching
    for (let i = 0; i < 2 + k; i++) { const w = 0.1 + i * (0.09 + Math.random() * 0.06); burst('bandpass', 700 + Math.random() * 900, 1.2, 0.035, 0.22 + 0.03 * k, 0, w); tone('square', 95, 50, 0.04, 0.07, w); }
  },
  thunder(vol = 0.9) { duck(0.5, 0.35); burst('lowpass', 2400, 0.4, 0.08, vol); burst('lowpass', 500, 0.3, 2.2, vol * 0.9, 50, 0.04); },
  // a strike somewhere else: it arrives `delay` seconds after the flash, and the further off it was the less crack and the more roll
  thunderFar(vol, delay, far) { if (far < 0.55) burst('lowpass', 1800 - 1400 * far, 0.4, 0.07, vol * (1 - far), 0, delay); burst('lowpass', 420 - 220 * far, 0.3, 2 + 2.4 * far, vol * 0.85, 45, delay + 0.03); burst('lowpass', 160, 0.2, 1.6 + 2 * far, vol * 0.5, 40, delay + 0.5 + far); },
  hailTick() { tone('sine', 2600 + Math.random() * 1800, 1400, 0.035, 0.05); burst('highpass', 5200, 0.8, 0.02, 0.12); },
  whistle(dur = 0.9) { tone('sine', 1500, 500, dur, 0.06); },
  impact() { burst('lowpass', 300, 0.6, 0.35, 0.9, 60); },
  hurt() { duck(0.3, 0.5); burst('lowpass', 900, 0.8, 0.3, 0.9, 100); tone('square', 110, 55, 0.25, 0.2); },
  smash() { burst('bandpass', 1400, 0.8, 0.14, 0.3, 500); },
  // 2.48: a building coming apart (src/wreck.js STUFF: what it is made of), a stage at a time: strain (it groans), tear (the roof
  // goes), crash (a side comes down), land (a piece of it, somewhere else). d: how far off, pan: which side. A few at once at most
  wreck(kind, what, d = 60, pan = 0) {
    if (!ctx || d > 620 || (what === 'land' && d > 260)) return; const t = ctx.currentTime; if (t > wreckAt) { wreckAt = t + 0.6; wreckN = 0; } if (++wreckN > (what === 'land' ? 2 : 4)) return;
    const o = spot(d, pan, 3.4), a = Math.min(0.5, d / 340), v = 0.85 + 0.3 * Math.random(); // (a: it gets here a little after you see it, as thunder does)
    if (what === 'land') { burst('lowpass', 260, 0.6, 0.35, 0.8, 60, a, o); snaps(3, a, 0.15, o, 0.3); return; }
    const wood = kind === 'timber' || kind === 'church', metal = kind === 'tin' || kind === 'tower' || kind === 'elevator';
    if (what === 'strain') {
      if (metal) { creak(58 * v, 92 * v, 0.75, 1.6, a, o); shriek(a + 0.2, 0.4, o, 0.09, 380 * v); } else { creak(74 * v, 128 * v, 0.6, 2.0, a, o); creak(121 * v, 176 * v, 0.4, 1.1, a + 0.22, o); snaps(4, a + 0.1, 0.45, o, 0.5); }
      if (kind === 'church') { bell(392, 0.12, a + 0.12, o); bell(392 * 0.985, 0.08, a + 0.5, o); }
    } else if (what === 'tear') {
      if (metal) { shriek(a, 0.6, o, 0.1, 440 * v); burst('lowpass', 300, 1.2, 0.7, 0.8, 70, a + 0.05, o); tone('sine', 96 * v, 41, 0.9, 0.5, a, o); } else { snaps(kind === 'brick' ? 5 : 9, a, 0.4, o, 0.6); burst('lowpass', 420, 0.7, 0.5, 0.9, 80, a + 0.03, o); burst('bandpass', 900, 0.6, 0.7, 0.35, 260, a + 0.05, o); }
      if (kind === 'timber' || kind === 'brick') tinkle(5, a + 0.05, 0.5, o);
      if (kind === 'church') bell(370, 0.2, a + 0.2, o);
      if (kind === 'tower') burst('bandpass', 700, 0.5, 1.4, 0.5, 240, a + 0.35, o); // the water, all of it
    } else { // crash
      burst('lowpass', kind === 'brick' || kind === 'elevator' ? 210 : 320, 0.6, kind === 'elevator' ? 1.3 : 0.6, 1.1, 45, a, o); tone('sine', 88 * v, 34, 0.45, 0.6, a, o);
      if (wood) snaps(6, a, 0.25, o, 0.5); if (metal) { shriek(a, 0.25, o, 0.07, 700 * v); burst('bandpass', 340, 5, 0.5, 0.5, 220, a, o); }
      if (kind === 'brick' || kind === 'elevator') { snaps(12, a + 0.05, 0.9, o, 0.35, 260, 900); burst('bandpass', 420, 0.5, 1.1, 0.35, 160, a + 0.1, o); } // rubble settling
      if (kind === 'church' && Math.random() < 0.5) bell(349, 0.13, a + 0.1, o);
    }
  },
  // your wheels over what is left, or the last of it going down under you
  rubble(kind, stand) { if (!ctx) return; snaps(stand ? 7 : 3, 0, stand ? 0.3 : 0.12, master, stand ? 0.45 : 0.4, 500, kind === 'tin' ? 3200 : 1700); if (stand) { burst('lowpass', 340, 0.7, 0.45, 0.8, 70); if (kind === 'church') bell(349, 0.1, 0.05, master); } },
  bandSnap() { duck(0.25, 0.7); this.thunder(1); tone('sawtooth', 110, 440, 0.6, 0.18, 0.1); tone('triangle', 220, 880, 0.7, 0.14, 0.12); },
  pickup(i = 0) { tone('sine', 660 * Math.pow(1.122, i % 8), 660 * Math.pow(1.122, i % 8), 0.12, 0.09); },
  thump() { tone('sine', 140, 30, 0.6, 0.9); burst('lowpass', 800, 0.5, 0.4, 0.5, 80); },
  stake() { burst('bandpass', 500, 3, 0.1, 0.5); tone('square', 80, 60, 0.15, 0.2); },
  warn() { tone('square', 740, 740, 0.09, 0.07); tone('square', 740, 740, 0.09, 0.07, 0.16); },
  // what a hit sounds like: a tick when it lands, a bright ring when it lands where it hurts, a crunch when the thing comes apart
  hit(deep) { if (deep) { burst('bandpass', 420, 2.2, 0.05, 0.3); tone('sine', 190, 120, 0.05, 0.1); } else { burst('highpass', 3200, 1, 0.022, 0.2); tone('square', 1500, 900, 0.03, 0.05); } },
  // n: how many in a row. Riding the seam climbs a scale; coming off it starts again at the bottom
  crit(n = 0) { const f = inKey(1760, STREAK[Math.min(STREAK.length - 1, n)]); tone('triangle', f, f * 1.5, 0.07, 0.13); tone('sine', f * 2, f * 2, 0.09, 0.05, 0.015); burst('highpass', 4200, 1, 0.03, 0.16); },
  // a piece that will land on the truck, heard as well as ringed: a ping that comes faster and louder as it closes (k 0..1), lower and doubled for armour
  incoming(k = 0, big = false) { const f = inKey(big ? 659 : 1319, 7), v = 0.05 + 0.06 * k; tone('triangle', f * 1.18, f, 0.07, v); if (big) tone('triangle', f * 0.89, f * 0.75, 0.07, v, 0.07); }, // the fifth of the key
  plink() { tone('square', 620, 420, 0.03, 0.035); },
  kill() { burst('bandpass', 900, 0.9, 0.16, 0.5, 220); tone('sine', 150, 48, 0.2, 0.3); tone('triangle', 880, 1320, 0.09, 0.1, 0.05); },
  // the storm, hurt: a low growl that slides down, with a rasp over it (2.14, when it became a thing you fight)
  roar(k = 1) { if (!ctx) return; duck(0.3, 0.5); tone('sawtooth', 92, 41, 1.5, 0.2 * k); tone('square', 61, 33, 1.3, 0.09 * k, 0.05); burst('lowpass', 420, 1.6, 1.4, 0.4 * k, 90); burst('bandpass', 1200, 4, 0.5, 0.12 * k, 600, 0.08); },
  stormCrack(deep) { tone('sawtooth', deep ? 300 : 420, 70, 0.4, 0.14); burst('lowpass', 1200, 0.7, 0.35, 0.45, 110); },
  lock() { tone('square', 1480, 1480, 0.05, 0.07); tone('square', 1976, 1976, 0.09, 0.07, 0.07); },
  swap() { burst('bandpass', 2400, 3, 0.03, 0.3); burst('bandpass', 1300, 3, 0.04, 0.3, 0, 0.09); tone('square', 210, 150, 0.05, 0.06, 0.09); },
  dry() { burst('bandpass', 3000, 4, 0.02, 0.25); },
  modeIn() { tone('sawtooth', 180, 520, 0.2, 0.06); burst('bandpass', 1800, 2, 0.05, 0.22, 0, 0.19); },
  modeOut() { tone('sawtooth', 480, 170, 0.18, 0.06); burst('bandpass', 1200, 2, 0.05, 0.2, 0, 0.17); },
  // the arsenal: each one has to be told apart with your eyes shut
  mg() { burst('highpass', 1800, 0.7, 0.045, 0.22); tone('square', 150, 70, 0.05, 0.12); },
  // a cow at altitude, with opinions
  moo() { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(125, t); o.frequency.linearRampToValueAtTime(165, t + 0.18); o.frequency.linearRampToValueAtTime(108, t + 0.75); f.type = 'bandpass'; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(760, t + 0.3); f.frequency.linearRampToValueAtTime(380, t + 0.75); f.Q.value = 2.2; l.frequency.value = 6.5; lg.gain.value = 7; l.connect(lg).connect(o.frequency); env(g, t, 0.06, 0.34, 0.75); o.connect(f).connect(g).connect(master); o.start(t); l.start(t); o.stop(t + 0.9); l.stop(t + 0.9); },
  minigun() { burst('highpass', 2600, 0.6, 0.03, 0.16); tone('square', 260, 180, 0.03, 0.07); },
  cannon() { burst('lowpass', 1800, 0.5, 0.14, 0.5, 200); tone('sine', 150, 50, 0.16, 0.35); },
  shotgun() { burst('lowpass', 2600, 0.5, 0.2, 1.0, 180); tone('sine', 120, 40, 0.22, 0.5); tone('square', 900, 300, 0.05, 0.1, 0.24); },
  rocket() { burst('bandpass', 500, 1.2, 0.55, 0.5, 3200); tone('sawtooth', 90, 320, 0.4, 0.16); },
  boom(vol = 1) { burst('lowpass', 1400, 0.4, 0.5, vol, 60); tone('sine', 110, 28, 0.6, vol * 0.8); burst('highpass', 2500, 0.5, 0.12, vol * 0.3); },
  crack() { burst('highpass', 2200, 0.8, 0.09, 0.35); tone('square', 420, 120, 0.09, 0.12); },
  gust() { burst('bandpass', 300, 0.8, 1.2, 0.5, 1400); },
  dorothy() { tone('sine', 880, 1760, 0.18, 0.12); tone('sine', 1320, 2640, 0.22, 0.1, 0.1); tone('sine', 1760, 3520, 0.3, 0.08, 0.2); },
  // 2.25: the storm dying, heard as it is seen. The roar tears and climbs as the rocket opens it, then falls away under the
  // music into nothing; the band comes back up as the sky breaks
  death() {
    if (!ctx) return; duck(0.3, 2.3);
    tone('sawtooth', 62, 150, 0.45, 0.22); burst('bandpass', 1800, 6, 0.45, 0.2, 3800); // the rip
    tone('sawtooth', 150, 22, 2.5, 0.24, 0.42); tone('square', 75, 18, 2.3, 0.11, 0.5); // the voice going
    burst('lowpass', 900, 0.8, 2.7, 0.75, 38, 0.08); burst('bandpass', 2400, 5, 1.7, 0.16, 280, 0.25); // the body falling away, a rasp under it
    burst('highpass', 3200, 0.7, 1.0, 0.12, 9000, 0.05); // what it was carrying, let go
  },
  // the sky breaking: the wind lets out its breath, and a held fifth in the storm's key, very quiet
  skyBreak() {
    if (!ctx) return; burst('bandpass', 760, 0.7, 3.0, 0.24, 130); const f = inKey(880);
    tone('sine', f, f, 2.6, 0.035, 0.3); tone('sine', f * 1.498, f * 1.498, 2.4, 0.025, 0.55);
  },
  stagger() { duck(0.4, 0.5); tone('sawtooth', 520, 90, 0.9, 0.2); burst('lowpass', 900, 0.6, 0.8, 0.6, 80); },
  // the kill. With the music on, the band plays the win (score.js fanfare) and this adds the meadowlark after the last chord;
  // without it, the old four notes, so a win is never silent
  win() {
    const band = music && musicOn;
    if (!band) [262, 330, 392, 523].forEach((f, i) => tone('triangle', f, f, 1.4, 0.14, 0.35 + i * 0.12));
    for (let i = 0; i < 5; i++) tone('sine', 2600 + (i % 2) * 500, 3400 + (i % 3) * 300, 0.09, 0.05, (band ? 7.6 : 2.2) + i * 0.16); // the meadowlark
  },
  fail() { if (music && musicOn) return; tone('sawtooth', 196, 98, 0.9, 0.16); tone('sawtooth', 147, 73, 1.1, 0.12, 0.15); },
  // the letter on the results screen: one note for a C, a chord climbing for an A, the octave on top for an S; a new best rings
  grade(letter, fresh) {
    const n = { S: 4, A: 3, B: 2, C: 1, D: 0 }[letter]; if (n === undefined) return; const f = inKey(880); // the major chord on the storm's key note, as the fanfare ended
    if (n === 0) { tone('triangle', f * 0.63, f * 0.595, 0.3, 0.1, 0.3); return; }
    [1, 1.26, 1.498, 2].slice(0, n).forEach((r, i) => tone('triangle', f * r, f * r, 0.5, 0.11, 0.3 + i * 0.09));
    if (fresh) { tone('sine', f * 3, f * 3, 0.7, 0.07, 0.42 + n * 0.09); tone('sine', f * 4, f * 4, 0.9, 0.05, 0.54 + n * 0.09); }
  },
};
