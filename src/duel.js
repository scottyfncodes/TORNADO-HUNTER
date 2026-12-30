// 2.50, the duel: from the first line in it until the finale, you and the storm are face to face.
// Filmed on 2.49, a whole fight at phone size: from the harpoon to the finale (23 s to 74 s of 85) the storm was outside the
// picture, because the camera looks where the truck points, and to go round a storm the truck points across it. Its wind-ups,
// its face and what your rounds did to it played to nobody. So once a line is in it the camera faces the storm, and driving is
// by the screen: push where you want to go. Up is at it, down is away, left and right go round it.
// Pure: no DOM, no three.js (tests/duel.test.mjs).
import { DUEL } from './config.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// the steps of the fight that are the duel (a chase has nothing to face, and the finale's shots have their own cameras)
export const duelling = (m) => !m.result && m.view === 'drive' && !m.cine && !!m.storm.alive && (m.held || m.phase === 'hold') && !(m.sp && m.sp.busy);

// What the stick asks for, as the truck's own wheel and pedals. push: x right, y up, 0..1 long, on the screen. frame: the way to
// the storm on the ground {x, z}, the truck's heading and speed. Turned right round at speed it takes the handbrake for you.
export function toTruck(push, frame, out = {}) {
  const l = Math.hypot(push.x, push.y); out.steer = 0; out.throttle = 0; if (l < DUEL.dead) return out;
  const x = push.x / l, y = push.y / l, wx = frame.x * y - frame.z * x, wz = frame.z * y + frame.x * x; // (right of the way to the storm is (-z, x))
  const e = wrap(Math.atan2(wx, wz) - frame.heading), a = Math.abs(e), side = e > 0 ? -1 : 1; // (steering right turns the heading down: src/rig.js)
  out.steer = clamp(-e * DUEL.steer, -1, 1); out.throttle = 1;
  if (a > (frame.sliding ? DUEL.slideOff : DUEL.slideOn) && frame.speed > DUEL.slideSpeed) { out.steer = side; out.throttle = -1; out.sliding = true; } else { out.sliding = false; if (a > Math.PI / 2) out.steer = side; }
  return out;
}

// Where the camera stands and looks. The truck sits low in the picture, the storm's face above it in the clear, and the truck
// is set back from the side it is driving toward, so there is road in front of it to read.
// Close in, a tall face over a truck is more than a picture holds, so the camera gives ground: it backs off, comes down nearer the
// grass and lets the truck lower in the picture, together and only as far as it takes to have its brows under faceTop.
// q: { dist (truck to storm, m), face (height of its brows over the ground, m), wide (how far the face stands out from the storm's
// middle toward you, m: 2.51, on a wedge it is some 70 m nearer than the middle, and framed by the middle it was off the top), across
// (-1..1: how much of its speed is to the right on the screen), away (0..1: how much is toward the camera), fov (upright, degrees), aspect }
export function frameDuel(q, out = {}) {
  const port = q.aspect < 1, half = q.fov * Math.PI / 360, tan = Math.tan(half), side = tan * q.aspect; // half the picture's height and width at 1 m
  const base = (port ? DUEL.backPort : DUEL.back) + q.away * DUEL.backAway, most = Math.max(base, DUEL.backMost), top = port ? DUEL.faceTopPort : DUEL.faceTop, near = Math.max(1, q.dist - (q.wide || 0));
  let back, up, dip, rise, hi;
  const give = (t) => { // t: 0 where it likes to stand, 1 all the ground it has; true when its brows are in the clear
    back = base + (most - base) * t; up = back * (DUEL.up + DUEL.upAway * q.away + (DUEL.upLow - DUEL.up - DUEL.upAway * q.away) * t);
    dip = Math.atan2(up - 1.5, back); rise = Math.atan2(q.face - up, near + back); hi = Math.atan((DUEL.truckLow + (DUEL.truckLowest - DUEL.truckLow) * t) * tan) - dip;
    return Math.tan(rise - hi) / tan <= top;
  };
  if (!give(0) && give(1)) { let a = 0, b = 1; for (let i = 0; i < 12; i++) { const t = (a + b) / 2; if (give(t)) b = t; else a = t; } give(b); }
  // tilted so its brows sit at faceY, unless that would push the truck out of its band
  out.pitch = clamp(rise - Math.atan(DUEL.faceY * tan), Math.atan(DUEL.truckHigh * tan) - dip, hi); out.back = back; out.up = up;
  out.shift = q.across * DUEL.lead * side * back; // m the camera stands ahead of the truck, the way it is going
  out.yaw = q.across * Math.min(DUEL.turn, Math.atan(side) * 0.45); // and turns that way, never so far that the storm leaves the middle of the picture
  out.truckY = Math.tan(-dip - out.pitch) / tan; out.faceY = Math.tan(rise - out.pitch) / tan; // where both came out, -1..1 up the picture
  return out;
}
