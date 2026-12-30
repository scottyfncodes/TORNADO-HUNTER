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
// q: { dist (truck to storm, m), face (height of its face over the ground, m), across (-1..1: how much of its speed is to the
// right on the screen), away (0..1: how much is toward the camera), fov (upright, degrees), aspect }
export function frameDuel(q, out = {}) {
  const port = q.aspect < 1, half = q.fov * Math.PI / 360, tan = Math.tan(half), side = tan * q.aspect; // half the picture's height and width at 1 m
  const base = (port ? DUEL.backPort : DUEL.back) + q.away * DUEL.backAway, k = DUEL.up + DUEL.upAway * q.away;
  // under its arms the camera gives ground, as much as it takes to keep that storm's face under the plates: with the truck at the
  // foot of its band, `most` is the steepest it can look up and still have the face at faceTop
  const most = Math.tan(Math.atan(DUEL.truckLow * tan) - Math.atan(k) + Math.atan((port ? DUEL.faceTopPort : DUEL.faceTop) * tan));
  const back = clamp((q.face - most * q.dist) / (most + k), base, Math.max(base, DUEL.backMost)), up = back * k;
  const dip = Math.atan2(up - 1.5, back), rise = Math.atan2(q.face - up, q.dist + back);
  // tilted so its face sits at faceY, unless that would push the truck out of its band
  const want = rise - Math.atan(DUEL.faceY * tan), lo = Math.atan(DUEL.truckHigh * tan) - dip, hi = Math.atan(DUEL.truckLow * tan) - dip;
  out.pitch = clamp(want, lo, hi); out.back = back; out.up = up;
  out.shift = q.across * DUEL.lead * side * back; // m the camera stands ahead of the truck, the way it is going
  out.yaw = q.across * Math.min(DUEL.turn, Math.atan(side) * 0.45); // and turns that way, never so far that the storm leaves the middle of the picture
  out.truckY = Math.tan(-dip - out.pitch) / tan; out.faceY = Math.tan(rise - out.pitch) / tan; // where both came out, -1..1 up the picture
  return out;
}
