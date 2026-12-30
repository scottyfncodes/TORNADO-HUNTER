// The scripted player: how tests/fullfight.mjs drives a fight and works the turret, shared since 2.46 with tests/audio.mjs, whose
// own driver (from 2.29) no longer survived a fight: it did not dodge, circle the ring, fire at the wheel or change vehicle. It runs in the page: const P = (await import('/tests/bot.js')).scriptedPlayer(G, { skill, driver, AIM });
// it takes the wheel (G.input.axes) at once; call P.tick() once a frame for what a player presses (BOOST, HARPOON, the switch to the
// vehicle a step needs, the wheel's FIRE, DEPLOY); P.axes0 is the input to give back. G.bot, botAim and the rest stay the caller's to set.
import { FEEL } from '../src/config.js';
import { toTruck } from '../src/duel.js';

// 2.50: a whole fight stepped as ever and not drawn, for the suites that only read what happened (tests/storm.mjs has done it since
// 2.49): the picture is nearly all of a frame's cost in software, and nothing in the fight reads it. DRAW=1 draws.
export function undrawn(G) { const step = (sc, cam) => { sc.updateMatrixWorld(); if (cam) cam.updateMatrixWorld(); }; G.renderer.render = step; if (G.film) G.film.render = step; }

export function scriptedPlayer(G, { skill = 'sharp', driver = 'chase', AIM = {}, STALL = false, BOOST = true, HANDS = '' } = {}) {
  const m = G.mission, s = m.storm;
  // 2.40, DRIVERS=herd: the herder reads the storm plate's path, and in the chase, when a town is next, it drives to a point 150 m
  // out from the storm toward that town
  const herdPoint = () => { const f = m.ai.focus; if (!f || f.kind !== 'town' || !m.pursuit) return null; const l = Math.hypot(f.x - s.x, f.z - s.z) || 1; return l > 900 ? null : [s.x + (f.x - s.x) / l * 150, s.z + (f.z - s.z) / l * 150]; };
  const dodge = (r) => { const z = m.hz.find((q) => q && q.state === 'fly' && m.willHit(q)); if (!z) return null; const hx = Math.sin(r.heading), hz = Math.cos(r.heading), side = hx * (z.h.tz - r.z) - hz * (z.h.tx - r.x), sg = side > 0 ? 1 : -1; aim.x = r.x + (hx * 0.6 + hz * sg) * 90; aim.z = r.z + (hz * 0.6 - hx * sg) * 90; return { steer: side > 0 ? -1 : 1, throttle: 1 }; }; // 2.41: it dodges what is marked to land on it, as a player does
  // 2.50, HANDS=screen: in the duel it drives as a player does, by pushing toward where it means to go on the screen (src/duel.js)
  const aim = { x: 0, z: 0 }, push = { x: 0, y: 0 }, hands = (r, a) => { const f = G.input.frame; if (HANDS !== 'screen' || !f || m.view !== 'drive') return a; const dx = aim.x - r.x, dz = aim.z - r.z, l = Math.hypot(dx, dz) || 1; push.x = (f.x * dz - f.z * dx) / l; push.y = (f.x * dx + f.z * dz) / l; return a.throttle < 0.5 && l < 20 ? a : toTruck(push, f); };
  const axes0 = G.input.axes, steer = (r, tx, tz) => { aim.x = tx; aim.z = tz; const dx = tx - r.x, dz = tz - r.z, l = Math.hypot(dx, dz) || 1, hx = Math.sin(r.heading), hz = Math.cos(r.heading); return Math.max(-1, Math.min(1, (hx * dz / l - hz * dx / l) * 3)); };
  // 2.44: nosed into something it cannot slide off (a notch between two buildings: the throttle holds it there and the wheel
  // does nothing without speed), it backs out with the wheel the other way, as a player does (pull back on the stick, S)
  let pinT = 0, backT = 0, lastAx = 0;
  const unpin = (r, a) => {
    const dt = Math.max(0, m.time - lastAx); lastAx = m.time;
    if (backT > 0) { backT -= dt; return { steer: -Math.sign(a.steer || 1), throttle: -1 }; }
    pinT = a.throttle > 0 && Math.abs(r.speed) < 3 && Math.hypot(r.vx, r.vz) < 12 ? pinT + dt : 0;
    if (pinT > 1.2) { pinT = 0; backT = 1.1; } return a;
  };
  G.input.axes = () => { const a = hands(m.rig, drive()); if (STALL) return { steer: 0, throttle: 0 }; return m.view === 'drive' && !m.dug && !(m.phase === 'rip' && m.home) ? unpin(m.rig, a) : a; };
  const drive = () => {
    const r = m.rig; if (m.view !== 'drive') return { steer: 0, throttle: 0 };
    if (m.phase === 'rip' && m.role === 'dorothy') { const d = m.ringDist - m.dropR; return { steer: steer(r, s.ax, s.az), throttle: d > 30 ? 1 : 0.55 }; }
    if (m.surge) return { steer: steer(r, r.x + (r.x - m.surge.x), r.z + (r.z - m.surge.z)), throttle: 1 }; // OUTRUN THE WALL
    const dg = dodge(r); if (dg) return dg;
    const h = driver === 'herd' && herdPoint(); if (h) return { steer: steer(r, h[0], h[1]), throttle: 1 }; // 2.40: between it and the town it is going for
    const d = Math.hypot(r.x - s.x, r.z - s.z) || 1, round = (R, step) => { const ux = (r.x - s.x) / d, uz = (r.z - s.z) / d; return { steer: steer(r, s.x + s.vx + (ux * Math.cos(step) - uz * Math.sin(step)) * R, s.z + s.vz + (uz * Math.cos(step) + ux * Math.sin(step)) * R), throttle: 1 }; };
    // 2.49, HOLD: the long way round to the beacon on its far side, clear of its arms, then in under it
    if (m.phase === 'hold' && m.role === m.need && m.mark && m.mark.ring.visible) {
      const g = Math.atan2(m.mark.z - s.z, m.mark.x - s.x) - Math.atan2(r.z - s.z, r.x - s.x), off = Math.atan2(Math.sin(g), Math.cos(g));
      if (Math.abs(off) > 0.9) return round(Math.max(m.ropeR * 1.15, Math.min(d, m.ropeR * 1.6)), Math.sign(off) * 0.6);
      return { steer: steer(r, m.mark.x + s.vx, m.mark.z + s.vz), throttle: m.mark.d > 25 ? 1 : 0.3 };
    }
    // 2.50, DRIVERS=dive: while it is open it goes in under its arms, and comes out again before they do
    if (driver === 'dive' && m.held && m.phase === 'chase' && m.openT > (d > m.reach ? 0.5 : 0.25) && !m.melee) return round(Math.max(s.killRadius + 45, m.reach * 0.55), 0.7);
    // 2.43: held, it circles just outside the ring (the storm's reach), as the line says: there it can only throw
    if ((m.held && m.phase === 'chase') || m.phase === 'rip' || m.phase === 'kill') return round(m.reach + 40, 0.5);
        return { steer: steer(r, s.x + s.vx * 1.2, s.z + s.vz * 1.2), throttle: 1 };
  };
  let openFor = 0, lastT = m.time, wrongFor = 0;
  return {
    axes0, axes: (r) => drive(r), // (what it would do at the wheel now, for a harness with its own driver)
    tick() {
      if (BOOST && m.view === 'drive' && /BOOST/.test(m.coachLine()) && m.rig.boostCharge >= 1 && m.rig.boost()) G.audio.boost();
      if (m.phase === 'rip' && m.dropped && m.deploySweet()) m.act(); // 2.29: DEPLOY on the needle's green
      const dt = m.time - lastT, slow = AIM[skill] ? AIM[skill].delay : 0.05; lastT = m.time;
      // 2.49: in range and its arm down, HARPOON; in the wrong vehicle for the step, the switch (each after the skill's own delay)
      openFor = (m.pursuit || m.phase === 'hold') && m.view === 'drive' && m.role === m.need && m.rope().ready && !(m.phase === 'hold' && m.guarding) ? openFor + dt : 0; if (openFor > slow && !m.harpoonFly && m.reload <= 0) m.act();
      wrongFor = m.role !== m.need && m.canSwitch && !m.result ? wrongFor + dt : 0; if (wrongFor > 0.5 + slow) { wrongFor = 0; m.act(); }
      // 2.42: held, FIRE at the wheel (the turret seat is optional): sharp holds it throughout, the others are off it some of the time
      G.botWheel = m.held && m.phase === 'chase' && m.view === 'drive' && (skill === 'sharp' || Math.sin(m.time * 2.3) > (skill === 'novice' ? 0 : -0.5));
    },
  };
}
