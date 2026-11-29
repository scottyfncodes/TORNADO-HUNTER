// 2.34: the quality governor. Holds the frame rate by trading, in this order: distant detail first (how far out vegetation and
// cattle are drawn, and how near the hero props begin: src/world.js cull), then resolution down to a clarity floor, and only
// then, as a last resort on a device that cannot hold 33 fps even so, resolution below the floor. It gives back in the
// reverse order: clarity first, distant detail last. Until 2.34 it dropped resolution first, as far as 0.45 of the device's
// pixels, which blurs the whole picture (the vehicles too) to save what is mostly far away.
//
// It reads one number: the mean frame interval over a window of about three quarters of a second. On a 60 Hz screen that
// interval never goes under 16.7 ms however much headroom the GPU has, so it cannot see room to give back by waiting for fast
// frames alone; after a run of steady 60 fps windows it probes one step up, keeps it if the frames hold, and takes it back
// (and waits twice as long before the next probe) if they do not. A 120 Hz screen gives fast frames, and those are used directly.
//
// The numbers are provisional, pending measurements on real phones (README: measuring a device).
export const GOV = {
  window: 0.75,      // s of frames averaged into one reading
  slow: 24,          // ms: under about 42 fps, give something up
  bad: 30,           // ms: under about 33 fps at the clarity floor, give up clarity too
  fast: 13,          // ms: clear headroom (a 120 Hz screen, or a desktop)
  steady: 17.5,      // ms: holding 60
  floorShare: 0.75,  // the clarity floor, as a share of the most resolution the game will use (provisional)
  detailMin: 0.3, detailStep: 0.35, // two steps from full to the least: a slow device reaches the resolution lever in 1.5 s
  probeAfter: 8, probeWatch: 3, probeMax: 64, // windows of steady 60 before a probe; windows a probe is watched for; the longest wait
};

// the clarity floor for this device: a share of its top render scale, never under the absolute minimum. The software tier
// (no GPU) has no floor of its own: it starts low and stays there
export const clarityFloor = (q) => (q.low ? q.min : Math.max(q.min, q.max * GOV.floorShare));

// the state it keeps on the quality record (src/main.js `quality`)
export function governed(q) { return Object.assign(q, { good: 0, steady: 0, probeWait: GOV.probeAfter, probe: null }); }

// one reading. Returns what changed: 'scale' (resize the canvas), 'detail', or null
export function step(q, ms) {
  if (q.hold) return null; // (tests, and measurements at a fixed setting)
  const floor = clarityFloor(q), e = 1e-6;
  if (q.probe) { // a step up is being watched
    if (ms > GOV.slow) { Object.assign(q, q.probe.undo); const what = q.probe.what; q.probe = null; q.probeWait = Math.min(GOV.probeMax, q.probeWait * 2); q.good = q.steady = 0; return what; }
    if (++q.probe.seen >= GOV.probeWatch) q.probe = null; // it held
    return null;
  }
  if (ms > GOV.slow) {
    q.good = q.steady = 0;
    if (q.detail > GOV.detailMin + e) { q.detail = Math.max(GOV.detailMin, q.detail - GOV.detailStep); return 'detail'; }  // distance first
    if (q.scale > floor + e) { q.scale = Math.max(floor, q.scale * (ms > 40 ? 0.7 : 0.85)); return 'scale'; }            // then resolution, to the floor
    if (ms > GOV.bad && q.scale > q.min + e) { q.scale = Math.max(q.min, q.scale * 0.85); return 'scale'; }              // last resort
    return null;
  }
  if (ms < GOV.fast) { q.steady = 0; if (++q.good > 4) { q.good = 0; return raise(q, floor, false); } return null; }
  if (ms <= GOV.steady) { q.good = 0; if (++q.steady >= q.probeWait) { q.steady = 0; return raise(q, floor, true); } return null; }
  q.good = q.steady = 0; return null;
}
// one step back up: resolution to the floor, then to the top, then distant detail
function raise(q, floor, probe) {
  const undo = { scale: q.scale, detail: q.detail }, e = 1e-6; let what = null;
  if (q.scale < floor - e) { q.scale = Math.min(floor, q.scale * 1.12); what = 'scale'; }
  else if (q.scale < q.max - e) { q.scale = Math.min(q.max, q.scale * 1.12); what = 'scale'; }
  else if (q.detail < 1 - e) { q.detail = Math.min(1, q.detail + GOV.detailStep); what = 'detail'; }
  if (what && probe) q.probe = { undo, what, seen: 0 };
  return what;
}
