// 2.29: window.__G.debug. Shortcuts to the moments that matter, for the shot list (art-direction/shots.json) and the tests.
// Every one of them puts the game into the state that comes before a moment and then lets the game's own code play it out:
// nothing here draws a frame or fakes a result. Tooling only; no player can reach it.
import { STORMS, FEEL } from './config.js';

const frame = () => new Promise((r) => requestAnimationFrame(r));
async function until(G, test, secs = 20, needMission = true) { const t0 = performance.now(); while (!test()) { if (performance.now() - t0 > secs * 1000 || (needMission && !G.mission)) return false; await frame(); } return true; }

export function debugApi(G) {
  const m = () => G.mission;
  // 2.49: both lines in it, as if each had just been fired: held by two, the guns up
  const pin = () => { const x = m(); if (x.held) return; x.leaveUnit(); if (x.phase !== 'hold') x.lineHit('rig', false); x.lineHit(x.anchors[0].by === 'harpoon' ? 'rig' : 'harpoon', false); };
  // strip the storm to its last band, then take that band's strength down the real way: weakened, and it is Doc's turn
  const toRip = () => { const x = m(), s = x.storm; pin(); while (s.bandsLeft > 1) { s.snapBand(s.band); x.stage++; } x.damageStorm(x.hp + 1, x.aimPoint(x.gn.weak.clone()), true); };
  // straight to Sparks' launcher, the core wall cycling, the truck inside rocket range (what sendDorothy's swarm hands on to)
  const toKill = () => {
    const x = m(), s = x.storm; pin(); const r = x.rig; while (s.bandsLeft > 1) { s.snapBand(s.band); x.stage++; }
    const a = Math.atan2(r.x - s.x, r.z - s.z), d = FEEL.rocketRange * 0.6; r.place(s.x + Math.sin(a) * d, s.z + Math.cos(a) * d, a + Math.PI, G.world); x.convoy.place(r);
    x.hp = 0; x.phase = 'kill'; x.phaseT = 0; x.killT = x.p.kill; x.reload = 0; x.tries = { drums: 0, rockets: FEEL.killRockets }; x.switchTo('rocket');
  };
  const api = {
    // at once: both lines in it if they are not (the tests shoot its bands off while it is held); true once the guns can hurt it
    pinned() { const x = m(); if (x.pursuit || x.phase === 'hold') pin(); return x.held && x.phase === 'chase'; },
    start(id = 'pete') { G.startMission(STORMS.find((s) => s.id === id) || STORMS[0]); return true; },
    // on the gun with the test aimer holding the trigger: the heart taking fire, OVERDRIVE filling
    gun() { const x = m(); pin(); x.enterGun('manual'); G.bot = 'storm'; return true; },
    // one line in it, dragging the rig: step 2
    hold() { const x = m(); if (x.pursuit) x.lineHit('rig', false); return x.phase === 'hold'; },
    // held by both, the fight on at the wheel: FIRE held
    weaken() { pin(); G.botWheel = true; return true; },
    // the vehicle this step needs
    seat() { const x = m(); return x.role === x.need || x.switchTo(x.need); },
    // a ramp laid square in front of the truck at speed, and the throttle held down until it lands
    async airtime() {
      const x = m(), r = x.rig, keep = G.input.axes; await until(G, () => x.time > 0.2, 5);
      const u = Math.atan2(r.vx, r.vz) || r.heading; x.chase.firstRamp = true; x.chase.place(r.x + Math.sin(u) * 28, r.z + Math.cos(u) * 28, u);
      G.input.axes = () => ({ steer: 0, throttle: 1 }); r.speed = Math.max(r.speed, 30); r.vx = Math.sin(u) * r.speed; r.vz = Math.cos(u) * r.speed;
      await until(G, () => r.air > 0.02, 6); await until(G, () => r.air <= 0, 6); G.input.axes = keep; return r.air <= 0;
    },
    // a band's last strength taken out of its heart: TORN OPEN
    async tear() { const x = m(); await until(G, () => x.gn.on && x.time - x.seatT > 1.0, 6); x.damageStorm(x.hp + 1, x.aimPoint(x.gn.weak.clone()), true); return x.stage; }, // (a second on the gun first: the shot's 'before')
    // the rocket off Sparks' launcher, fired dead on the lead the moment the wall opens
    async killShot() { toKill(); const x = m(); await until(G, () => x.coreOpen, 8); x.gn.aimAtLead(0); return x.killShot(); },
    // DOROTHY's time allowed to run out: Winch's line snaps (the timeout path, the same one a last miss ends on)
    async missFinale() { toRip(); const x = m(); await until(G, () => x.canSwitch, 4); api.seat(); x.hookT = 0.4; return true; },
    // the finishing shots as a perfect thumb takes them: sights on the lead, and the rocket only into an open wall (tests)
    // 2.49: steps 1 and 2 as a perfect driver takes them: into the vehicle for it, to where the line can be fired from, and off it
    // goes the moment its arm is down
    harpoon() { const x = m(); if ((!x.pursuit && x.phase !== 'hold') || x.harpoonFly || x.reload > 0) return false; if (x.role !== x.need) return x.switchTo(x.need) && false;
      const s = x.storm, r = x.rig, l = x.anchors[0], a = l ? Math.atan2(s.z - l.z, s.x - l.x) : Math.atan2(r.z - s.z, r.x - s.x), d = x.ropeR * 0.8;
      if (!x.rope().ready) { r.place(s.x + Math.cos(a) * d, s.z + Math.sin(a) * d, Math.atan2(-Math.cos(a), -Math.sin(a)), G.world); const u = x.busUnit; if (u) { u.x = r.x; u.z = r.z; } x.dist = d; }
      if (x.guard !== 'open') { x.guard = 'open'; x.guardT = 1.2; } return x.fireLine(); },
    fire() { const x = m(); if (x.phase === 'kill' && x.role !== 'rocket') x.switchTo('rocket'); if (!x.coreOpen || x.reload > 0) return false; x.gn.aimAtLead(0); return x.killShot(); },
    // the hull taken in one hit
    wreck() { const x = m(); x.rig.immune = 0; return x.hurt(x.rig.hull + 1); },
    // the last band ripped by a rocket hit: the storm is destroyed
    win() { toKill(); const x = m(); x.rocketHit(x.aimPoint(x.gn.weak.clone())); return !!x.result; },
  };
  // the shot list's calls wait for the game to have booted (it fires its steps as soon as the page loads) and run in the order
  // they were made, so start(); gun(); tear() in one breath still happens one after the other. harpoon() and fire() act at once:
  // the tests read what they did in the same frame
  let chain = Promise.resolve(); const booted = () => until(G, () => !!G.attract || !!G.mission, 90, false);
  for (const k of ['start', 'gun', 'hold', 'weaken', 'airtime', 'tear', 'killShot', 'missFinale', 'wreck', 'win']) { const f = api[k]; api[k] = (...a) => (chain = chain.then(booted).then(() => f(...a))); }
  return api;
}
