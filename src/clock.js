// 2.45: the frame's clock. In play it is the real one, as it always was: each frame's step is the time since the last (at most
// 0.1 s), and input reads the real time. Under G.fast (tests only, with a fight on) it is fixed: every frame is a 1/60 s step
// whatever the machine, the input clock counts those steps, and each fight's clock starts again at 0. Until 2.45 only the
// simulation's step was fixed there, and the rest of the frame (the hit-stop, the camera and its shake, which draws from the seeded
// Math.random, the HUD, the sky, the input clock, the governor, and how long the clock had run on the title) followed the real time:
// the same seed ran a storm down in 26 s in one browser and 33 s in the next (tests/repeat.mjs).
export const FIXED_STEP = 1 / 60;

export const makeClock = (now = 0) => ({ last: now, inT: 0, fixedFor: null });

// one frame. raw: its step (s); fixed: the tests' fixed clock is on; restart: a new fight under it (its clock starts at 0);
// inT: the input clock (s), which never runs backwards when the fixed clock starts or stops
export function tickClock(c, now, fast, mission) {
  const fixed = !!(fast && mission), restart = fixed && c.fixedFor !== mission; if (restart) c.fixedFor = mission;
  const raw = fixed ? FIXED_STEP : Math.min(0.1, (now - c.last) / 1000); c.last = now;
  c.inT = fixed ? c.inT + raw : Math.max(c.inT, now / 1000);
  return { raw, fixed, restart, inT: c.inT };
}
