// The scripted player: how tests/fullfight.mjs drives a fight and works the turret, shared since 2.46 with tests/audio.mjs, whose
// own driver (from 2.29) no longer survived a fight: it did not dodge, circle the run-down ring, fire at the wheel or drive the
// RESTRAIN posts. It runs in the page: const P = (await import('/tests/bot.js')).scriptedPlayer(G, { skill, driver, AIM });
// it takes the wheel (G.input.axes) at once; call P.tick() once a frame for what a player presses (BOOST, DEPLOY, HARPOON, the
// wheel's FIRE, herd+'s seat changes); P.axes0 is the input to give back. G.bot, botAim and the rest stay the caller's to set.
import { FEEL } from '../src/config.js';

export function scriptedPlayer(G, { skill = 'sharp', driver = 'chase', AIM = {}, STALL = false } = {}) {
  const m = G.mission, s = m.storm;
  // 2.40, DRIVERS=herd: the herder reads the storm plate's path, and whenever it has the wheel (the approach, between bands) and a
  // town is next, it drives to a point 150 m out from the storm toward that town. herd+ also leaves the turret when the coach line
  // says a town is next, to head it off, and takes the turret back once it is between them (position bought with time on the gun)
  const herdPoint = () => { const f = m.ai.focus; if (!f || f.kind !== 'town' || (m.phase !== 'chase' && m.phase !== 'surge')) return null; const l = Math.hypot(f.x - s.x, f.z - s.z) || 1; return l > 900 ? null : [s.x + (f.x - s.x) / l * 150, s.z + (f.z - s.z) / l * 150]; };
  const dodge = (r) => { const z = m.hz.find((q) => q && q.state === 'fly' && m.willHit(q)); if (!z) return null; const hx = Math.sin(r.heading), hz = Math.cos(r.heading), side = hx * (z.h.tz - r.z) - hz * (z.h.tx - r.x); return { steer: side > 0 ? -1 : 1, throttle: 1 }; }; // 2.41: it dodges what is marked to land on it, as a player does
  const axes0 = G.input.axes, steer = (r, tx, tz) => { const dx = tx - r.x, dz = tz - r.z, l = Math.hypot(dx, dz) || 1, hx = Math.sin(r.heading), hz = Math.cos(r.heading); return Math.max(-1, Math.min(1, (hx * dz / l - hz * dx / l) * 3)); };
  // 2.44: nosed into something it cannot slide off (a notch between two buildings: the throttle holds it there and the wheel
  // does nothing without speed), it backs out with the wheel the other way, as a player does (pull back on the stick, S)
  let pinT = 0, backT = 0, lastAx = 0;
  const unpin = (r, a) => {
    const dt = Math.max(0, m.time - lastAx); lastAx = m.time;
    if (backT > 0) { backT -= dt; return { steer: -Math.sign(a.steer || 1), throttle: -1 }; }
    pinT = a.throttle > 0 && Math.abs(r.speed) < 3 && Math.hypot(r.vx, r.vz) < 12 ? pinT + dt : 0;
    if (pinT > 1.2) { pinT = 0; backT = 1.1; } return a;
  };
  G.input.axes = () => { const a = drive(); if (STALL) return { steer: 0, throttle: 0 }; return m.view === 'drive' && !(m.phase === 'rip' && m.home) ? unpin(m.rig, a) : a; };
  const drive = () => {
    const r = m.rig; if (m.view !== 'drive') return { steer: 0, throttle: 0 };
    if (m.phase === 'rip' && m.home) { const d = m.ringDist - m.dropR; return { steer: steer(r, s.ax, s.az), throttle: d > 30 ? 1 : 0.55 }; }
    if (m.surge) return { steer: steer(r, r.x + (r.x - m.surge.x), r.z + (r.z - m.surge.z)), throttle: 1 }; // OUTRUN THE WALL
    const dg = dodge(r); if (dg) return dg;
    const h = driver.startsWith('herd') && herdPoint(); if (h) return { steer: steer(r, h[0], h[1]), throttle: 1 }; // 2.40: between it and the town it is going for
    // 2.44, RESTRAIN (2.42): to the nearest post, as the coach line says, and stop in it (until 2.44 this harness drove at the storm and the window ran out)
    if (m.phase === 'stagger') { const np = m.nearestPost(); if (np) return { steer: steer(r, np.p.x, np.p.z), throttle: np.d < FEEL.anchorR * 0.5 ? -0.4 : np.d < 60 ? 0.45 : 1 }; }
    const d = Math.hypot(r.x - s.x, r.z - s.z) || 1;
    // 2.43: run down, it circles just outside the ring (the storm's reach), as the line says: there it can only throw
    if (m.runDown && m.phase === 'chase') { const R = m.reach + 40, ux = (r.x - s.x) / d, uz = (r.z - s.z) / d; return { steer: steer(r, s.x + (ux * Math.cos(0.5) - uz * Math.sin(0.5)) * R, s.z + (uz * Math.cos(0.5) + ux * Math.sin(0.5)) * R), throttle: 1 }; }
    if (m.pursuit && d < 200) return { steer: steer(r, s.x + (r.x - s.x) / d * 150, s.z + (r.z - s.z) / d * 150), throttle: 1 }; // 2.41: on it in the pursuit, 150 m off, not into the funnel
    return { steer: steer(r, s.x + s.vx * 1.2, s.z + s.vz * 1.2), throttle: 1 };
  };
  let openFor = 0, lastT = m.time;
  return {
    axes0,
    tick() {
      if (m.view === 'drive' && /BOOST/.test(m.coachLine()) && m.rig.boostCharge >= 1 && m.rig.boost()) G.audio.boost();
      if (m.phase === 'rip' && m.dropped && m.deploySweet()) m.act(); // 2.29: DEPLOY on the needle's green
      // 2.44, RESTRAIN: in a post, HARPOON when its arm comes down (sharp at once, the others after their swing time)
      openFor = m.phase === 'stagger' && m.guard === 'open' && m.atPost() ? openFor + (m.time - lastT) : 0; lastT = m.time;
      if (m.phase === 'stagger' && !m.harpoonFly && openFor > (AIM[skill] ? AIM[skill].delay : 0.05)) m.act();
      // 2.42: run down, FIRE at the wheel (the turret seat is optional): sharp holds it throughout, the others are off it some of the time
      G.botWheel = m.runDown && m.phase === 'chase' && m.view === 'drive' && (skill === 'sharp' || Math.sin(m.time * 2.3) > (skill === 'novice' ? 0 : -0.5));
      if (driver === 'herd+' && m.phase === 'chase' && !m.result) {
        if (m.view === 'gun' && !m.gn.mount && m.threatened() && m.time - m.seatT > 3) m.leaveGun(true);
        else if (m.view === 'drive' && m.inZone && !m.threatened() && m.autoHold <= 0 && m.time - m.seatT > 1.5) m.act();
      }
    },
  };
}
