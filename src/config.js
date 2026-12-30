// TORNADO HUNTER: every tuning number, colour and data table lives here.
// The design of record is docs/GAME_DESIGN.md; these are the values that survived play.

export const PALETTE = {
  background: '#0e1b1d', // storm-shelf green-black
  surface: '#1c2f31',    // instrument-panel teal
  primary: '#ffc531',    // radar amber: the thing to press, a taut cable
  accent: '#ff3f8e',     // hook-echo magenta: danger, the exposed core
  text: '#f3ecd8',       // poster cream
  signal: '#62f58c',     // radar green: data, an exposed band
  wheat: '#d9b45a',
};

// play.feel: the numbers that make it feel right (SI units unless named). 1 m/s is 2.237 mph.
export const FEEL = {
  mph: 2.237,
  rigTopSpeedRoad: 64,        // m/s (143 mph)
  rigTopSpeedField: 53,       // m/s (119 mph): shortcuts cost speed, not the chase
  rigAccel: 34,               // m/s^2 off the line, tapering toward top speed
  rigBrake: 36,               // m/s^2
  rigReverseSpeed: 14,        // m/s
  rigTurnRate: 2.5,           // rad/s at low speed
  rigGripRecover: 6.5,        // 1/s, how fast sideways slip bleeds off
  driftTurn: 2.3,             // yaw multiplier in a slide: how fast it opens (1.75 until 2.7: 0.18 s to open, now 0.08 s)
  driftSwing: 2.2,            // rad/s the direction of travel swings round toward the nose in a slide (1.5 until 2.7: a drift was barely tighter than steering)
  driftCatch: 3.2,            // rad/s it catches up once the slide is let go
  driftBleed: 6,              // m/s^2 of speed a slide costs (7 until 2.7): a 90-degree drift keeps 93%
  driftMaxSlip: 0.85,         // rad the nose may lead the direction of travel: a slide, not a spin
  driftMinSpeed: 20,          // m/s
  smashTree: 0.78,            // share of speed kept through a tree at speed (0.86 until 2.7: you never felt one). A tree below 13 m/s is solid
  smashSoft: 0.9,             // the least speed kept through anything soft (0.93 until 2.7): bales, cows and parked cars thud, fences (0.94) stay cheap
  boostMultiplier: 1.38,      // 197 mph on a road
  boostSeconds: 2.2,
  boostRecharge: 5,           // s from empty
  boostFromNearMiss: 0.3,     // share of a full charge
  boostFromKill: 0.12,        // per piece of debris shot down
  boostFromDrift: 0.22,       // per second sliding
  dorothyRange: 135,          // m: you have to be in the inflow to feed it
  dorothyCooldown: 9,         // s after the window closes
  exposeSeconds: 9,           // s the core stays open
  rocketRange: 320,           // m
  rocketReload: 2.8,          // s
  rocketDamage: 34,           // on an exposed core
  rocketGlance: 0.2,          // share of damage when the core is shut
  rocketSpeed: 230,           // m/s
  mgRange: 160,               // m against incoming debris
  mgStormRange: 230,          // m against an exposed core
  mgDebrisDps: 60,            // debris hit points per second
  mgStormDps: 13,             // storm strength per second while the guns are on it (inside the danger zone)
  burstMultiplier: 2.3,       // gun damage while the trigger is held down hard (BURST)
  burstSeconds: 2.6,
  burstCooldown: 6,
  dorothySeconds: 3.4,        // s the camera rides with the sensors while the truck drives itself
  killSeconds: 8,             // s to fire the kill shot once DOROTHY has done her work
  shotgunRange: 22,           // m
  shotgunReload: 4,         // s
  deathShot: 2.8, deathStandOff: 46, // 2.24: s the camera holds on the storm as it dies, and how near (m) the rocket camera rides to its heart
  hookSeconds: 15,            // s the line holds a hooked storm: time to drive Doc's bus to its foot and set DOROTHY down
  hookedSpeed: 0.04,          // share of its speed a hooked storm keeps: the anchor creeps at this, the lunges are on top (TETHER)
  dropMargin: 17,             // m outside the funnel's wall where DOROTHY is set down
  dmgTooClose: 12,            // driving the bus into the wall
  hookRecover: 0.5,           // share of shield it rebuilds if the line lets go before the kill shot
  dorothyBoost: 2,            // shield damage multiplier while DOROTHY is in the funnel
  surgeSpeed: 52,             // m/s the debris wall expands
  surgeRadius: 235,           // m it reaches
  dmgSurge: 18,
  inputBuffer: 0.15,          // s an early press is remembered
  startLead: 330,             // m the storm is ahead at the rolling start (STORMS[].lead overrides): about 5 s to the danger zone
  calloutRead: 0.6,           // s a callout is up before anything but a more urgent one may replace it
  seatNoteSeconds: 1.8,       // s the coach line gives the reason for a seat change the game made, then as long again for how to take the wheel back
  seatWait: 2.5,              // s at most the automatic GUNS swing waits for something you are dodging to land
  calloutStale: 2.4,          // s a beat may wait behind threats before it is old news and dropped
  seatQuiet: 0.8,             // s after any seat change before the storm throws again: the swing and the guard are not a window to hit you in
  rangingWide: 12,            // m: the storm's first throw holds this far to the side of the truck all the way down: outside the 7.5 m it hits, inside the 18 m that counts as a near miss
  hitStopBandSnap: 0.12, hitStopHarpoon: 0.06, hitStopHull: 0.06, hitStopRocket: 0.035,
  shakeBandSnap: 14, shakeHull: 9, shakeRocket: 6,
  telegraphMin: 0.9,          // s: nothing lands without at least this much warning
  retryDelay: 0.6,
  hullBase: 100,
  dmgDebris: 16, dmgBigDebris: 24, dmgWreck: 10, dmgLightning: 20, dmgSatellite: 12, dmgCore: 30,
  crosswind: 15,              // m/s^2 sideways
  camDistance: 13.5, camHeight: 5.4, camFov: 60, camFovSpeed: 16,

  // ---- the gunner's seat: first person on the turret while the truck drives itself ----
  gunFovTighten: 8,           // degrees narrower than the driving lens: sights, not a windscreen
  gunEyeHeight: 1.5,          // m above the turret mount
  gunBlend: 0.3,              // s to swing between the driving camera and the gun (0.1 in calm mode)
  seatBlend: 0.45,            // s to swing across to another crew vehicle
  gunPitchMin: -0.3, gunPitchMax: 1.2, // rad
  gunGuard: 0.3,              // s after a seat change before any press counts: no accidental shot, boost or seat change
  gunStormDps: 17,            // storm strength per second of hits on the band
  gunCrit: 2.2,               // a hit on the seam (storm) or dead centre (wreckage)
  gunWreckRange: 250,         // m: wreckage can be engaged as soon as it leaves the funnel. Times the rig's gun range (RIGS[].gun.range): the Bulldog 212, the Whippet 325 (all 250 until 2.13, when only the crew's cover used the range)
  hideShare: 0.25,            // a round on the storm's body away from its heart's height: a glancing share of the damage (2.14, when the band became the whole storm)
  gunSatMul: 0.1,             // bullets barely mark a satellite twister: that is a rocket's job
  wreckHp: 45, wreckHpBig: 80, // what it takes to shoot a bale, or a tractor, out of the air (a tractor was 170 until 2.11: 2.8 s of perfect fire against 1.9 s in the air, so with the rack empty armour was a hit you could do nothing about)
  crewGunShare: 0.75,         // the crew covering you at the wheel shoot at three quarters of the rate you do
  gunnerAir: 0.3,             // s longer a thrown piece is in the air while you are on the gun: shooting it down is the only answer there
  gunnerMercy: 4,             // s after a hit on the gun before the storm throws again: no chains of hits you could not dodge (Agnes throws every 3 s there)
  threatMargin: 1.3,          // a piece that will land within this many of its own radii of where the truck will be is marked as a hit coming
  gunnerBreather: 1.4,        // the storm throws this much less often at a truck that cannot weave
  gunnerShotgun: 1.6,         // and the crew's last-second shotgun is this much slower: on the gun, the sky is your job
  aimAssist: 1.5,             // touch only: how much wider a target is than it looks
  rocketAmmo: 3, rocketMax: 4, rocketResupply: 2, // carried, most carried, handed up after each band
  rocketStorm: 0.18,          // share of a band one rocket takes off
  rocketSplash: 17,           // m
  rocketLockSeconds: 0.4,     // s holding the reticle on a target to lock
  autoStandoff: 0.7,          // share of the danger zone the autodrive holds
  autoSpeed: 0.92,            // share of top speed it will use: it never boosts, it never takes the racing line

  // ---- 2.29: the chase pays for driving ----
  forecastLead: 3.2,          // s between the storm deciding a turn and making it: the forecast track is on the ground for that long
  forecastRange: 640,         // m: inside this the turn is forecast (beyond it nobody is close enough to cut it off)
  interceptAngle: 50,         // degrees between your heading and the storm's at the moment you cross into the zone: at least this is cutting it off, not tailing it
  interceptMinStorm: 8,       // m/s: a storm crawling (hooked, staggered) cannot be intercepted
  interceptBoost: 1,          // share of a full charge
  interceptRockets: 1,        // into the rack, up to its most
  interceptData: 12,
  ambushSeconds: 5,           // s the guns hit harder after an intercept (the first strike)
  ambushMul: 1.5,
  rampEvery: [5, 9],          // s between ramps placed ahead of a truck at the wheel
  rampAhead: [170, 240],      // m ahead of the truck, on its line
  rampMinSpeed: 18,           // m/s to leave the ground off one
  rampVy: 0.24,               // m/s up per m/s forward at the lip: 60 m/s is 14 m/s up, about 1.2 s in the air
  rampLen: 9, rampWid: 7, rampHigh: 2.2, // m
  airBoost: 0.35,             // share of a charge per second in the air
  airBurst: 0.55,             // s in the air before it counts as AIRTIME
  cleanLanding: 20,           // degrees between the nose and the direction of travel for a clean landing
  cleanBoost: 0.25,           // share of a charge for landing it clean
  rough: 0.72,                // share of speed kept through a crooked landing (and a short stumble)
  // ---- 2.29: the fight is physical ----
  overdriveCrits: 40,         // critical rounds on the heart to fill OVERDRIVE
  overdriveSeconds: 4,
  overdriveRate: 2,           // rounds per second multiplier
  overdriveMul: 1.5,          // damage multiplier
  critStopEvery: 12,          // every this many crits a hit-stop and a chunk torn out
  critStop: 0.05,             // s
  grabSeconds: 3.2,           // s to shoot free of a grab
  grabBreak: 0.12,            // share of a band to put into it to break free
  grabPull: 22,               // m/s^2 toward the funnel while it has you
  grabHull: 14,               // hull lost if it keeps you
  // ---- 2.29: the finale can be missed ----
  deployPeriod: 1.6,          // s for the DEPLOY needle to sweep and come back
  deploySweet: 0.22,          // share of the sweep that is the green band
  dorothyDrums: 2,
  coreCycle: 2.4,             // s between the wall opening on the core
  coreOpen: 0.9,              // s it stays open
  killRockets: 2,
  killSpeed: 220,             // m/s: dumb-fire, straight
  killHit: 1.0,               // times the core's radius that counts
  freeRecover: 0.45,          // share of strength a storm takes back when it tears free of the finale

  // ---- 2.42: the creature's fight (src/creature.js, src/combat.js) ----
  wheelGunRange: 1.35,        // share of the danger zone the turret reaches with you at the wheel (it tracks the heart itself)
  wheelMercy: 1.8,            // s after a hit at the wheel before it attacks again
  guardMul: 0.35,             // what a round does to it while its guard is up
  turretGuard: 0.4,           // the same on the turret (you aim it: a hit on the heart is a critical, so it is guarded harder)
  openMul: 1.6,               // and while it is open: it has just attacked and over-reached
  openCrit: 0.25,             // chance a round into an opening is a critical
  duelNote: 4,                // 2.50: s the line says how the truck drives now, the first time you are face to face
  diveLast: 0.45,             // s before it recovers that its ring stops being green: time to be out of it
  diveCrit: 0.85,             // 2.50: and from inside its ring, where it can reach you as soon as it recovers
  open: { throw: 1.5, swipe: 2.0, slam: 2.8, grab: 1.8, lightning: 1.0 }, // s it is open after each attack
  dmgSwipe: 18, dmgSlam: 22,
  swipeBand: 15,              // m: how close to its sweeping hand is a hit
  swipeCd: 5,                 // s between swipes in the pursuit
  slamRadius: 18,             // m: the circle both hands come down in
  // ---- 2.49: the two lines (CHASE, then HOLD) ----
  ropeRange: 0.72,            // share of the danger zone a harpoon reaches from: get this close and the button is HARPOON
  ropeReload: 1.6,            // s before another try after a line is swatted away
  ropeSide: 100,              // degrees: how far round from the first line the second has to come from to hold it
  ropeMarkR: 34,              // m: its ring
  ropeSeconds: 34,            // s one line holds before it snaps
  ropeFirst: 1.4,             // the first storm's is this many times longer (you are learning to switch)
  towPace: 0.5,               // share of its running speed a storm on one line keeps: it drags the truck that hooked it
  holdRecover: 0.4,           // the wind it has when a lone line snaps
  guardCycle: [1.7, 1.6],     // s guarding, then open (a lash at you between them when you are in reach)
  pinRage: [1.15, 2.1],       // held by both, how much faster it attacks: freshly pinned, and as its last strength goes
  switchGrace: 1.4,           // s nothing can hurt you after you jump into another vehicle

  // ---- weather ----
  hailFirst: [20, 30], hailSeconds: [10, 13], hailGap: [28, 42], // s
  hailGrip: 0.3,              // share of sideways grip lost on ice
  hailVisibility: 0.42,       // fog distance multiplier at full hail
  boltEvery: [6, 13], boltEveryHail: [3.5, 8], // s between ambient lightning strikes
  soundSpeed: 343,            // m/s: thunder arrives when it should
};

// ---- the results screen: a letter per fight (src/grade.js). Destroying the storm earns one; each part is 0..1, weighted ----
// Calibrated by tests/fullfight.mjs (2.11, on the corrected test clock) and by fights played through real input on the live
// build. A clean fight by a gunner who never misses is par and grades S (Pete 46 s, Agnes 76, the Sisters 79); with a hit
// or two it is an A. A thumb fitted to the real-input fights (70% accuracy) grades A or B; a rougher one that never touches
// the rockets, B or C. Three real first wins of Skinny Pete (68 to 112 s, 12 to 52 hull left) graded C, D, D on the 2.10 scale.
export const GRADE = {
  // 2.40: the hunt is scored on the damage it prevented (src/hunt.js), and that is the heaviest part: a storm killed after it has been
  // through a town grades below one turned away from it. (Until 2.40: time 0.35, hull 0.25, acc 0.15, crits 0.15, close 0.1)
  weights: { saved: 0.4, time: 0.15, hull: 0.15, acc: 0.1, crits: 0.12, close: 0.08 },
  savedZero: 0.2, savedFull: 0.9,           // share of the potential damage prevented: nothing for this part below the first, full marks at the second
  par: { pete: 72, agnes: 90, sisters: 108, midnight: 79 }, // (2.50: the sharp gunner's median going in under its arms, three won fights a storm: full marks for time are for the player who dives. 101, 111, 130, 98 before) (2.49: measured again with the five steps re-ordered, the won fights of four a storm; 117, 164, 176, 156 before) (2.44: the sharp gunner's median in tests/fullfight.mjs with the five phases played and the short first chase, four won fights a storm. 68, 100, 120, 95 until 2.44: set on 2.41 and never re-measured through 2.42, when the harness could no longer finish a fight) (2.41: the pursuit is part of every band now: the sharp gunner's median with it, tests/fullfight.mjs. Until 2.41: 45, 78, 80, 76) // s: full marks for time at par (a clean fight by a gunner who never misses), none at timeZero times par. (40, 72, 75 until 2.11: measured on a test clock that ran wreckage ahead of the truck; no played fight reached them)
  timeZero: 3,                              // (2.2 until 2.11: a 90-second first win of Skinny Pete scored nothing for time)
  accZero: 0.2, accFull: 0.85,              // share of turret rounds that hit something you can hurt (nothing below 0.3 until 2.11)
  // the share of turret rounds that were critical (the seam on a band, dead centre on wreckage), for full marks. A share, not a
  // count (Pete 170, Agnes 360, the Sisters 275 until 2.13): a count graded the Bulldog's minigun about 1.4 times the Mule's for
  // the same aim, and the Whippet's cannon half of it. Set from fights on the 2.13 build so the thumb gunner on the Mule keeps
  // the share of these marks it had (Pete 25% of rounds critical, Agnes 66%, the Sisters 33%); a sharp one is over all three.
  // Agnes's seam is the biggest target of the three
  crit: { pete: 0.5, agnes: 0.5, sisters: 0.45, midnight: 0.5 }, // (2.50: from fights at the wheel, where a round is critical by where you stand: 11 to 24% standing off, 21 to 37% going in. 0.9, 0.85, 0.6, 0.9 before, a turret gunner's shares, which the line under the grade asked of a driver who could not get them) (Old Midnight's seam is as big as Agnes's: a thumb gunner puts 60% of rounds on it.) Pete 0.55 until 2.28: his heart grew to a size a thumb can hold (STORMS[].heart) and a thumb's share went from 25-37% to 61-84%; at 0.9 it keeps about the share of these marks it has on Agnes, and S stays a sharp gunner's
  close: 5,                                 // near misses for full marks (8 until 2.11: a near miss is a dodge at the wheel, and most of a fight is on the gun)
  letters: [['S', 90], ['A', 75], ['B', 55], ['C', 25], ['D', 0]], // (B from 60 and C from 45 until 2.11)
  share: { accGood: 0.75, accOk: 0.45, hullOk: 25 }, // the share text's squares: the turret's accuracy on a band, hull lost at the wheel
};

// ---- the grain elevator, a set piece on the road (src/setpiece.js) ----
export const SETPIECE = {
  chance: 0.34,        // share of fights that get one (the Daily Storm's seed decides on its days); never the first, coached storm
  after: 12,           // s into a fight before it can come: the first minute belongs to the ranging shot and the zone
  minSpeed: 30,        // m/s: you are driving, not parked
  align: 0.85,         // you are running along the road (cos of the angle), not crossing it
  hailClear: 12,       // s: never with a hail core, nor one this close to arriving
  forceAfter: 10,      // s at the wheel with no road to stand it on: the line you are driving will do
  ahead: 300,          // m down the road it stands when it is placed
  armLimit: 14,        // s it waits for you; then it stands where it is, inert
  pass: 60,            // m off the road, on its own side, that the storm is turned to pass the elevator
  creakRange: 90,      // m: the storm this close and it starts to go (or you four seconds out)
  creakMax: 6,         // s of creaking at most before it goes
  tele: [1.25, 1.7, 2.15], // s of warning for each piece, in sequence: never under 1.2
  fallSeconds: 0.45,   // s from leaning to lying, the last part of each piece's warning
  spacing: 20,         // m between the three pieces along the road
  width: 11,           // m: each piece's strip along the road
  lane: 6,             // m of road left clear on the storm's side: the escape line
  setback: 20,         // m from the road's edge to the elevator's foot, on the far side (27 m tall beside a gravel road, 32 beside the highway)
  dmg: 22, fling: 26,  // a piece landing on you
  rubble: 8,           // s the pieces lie across the road
  rubbleDrag: 0.55,    // share of speed kept driving over one
  give: 0.6,           // boost back for a clean escape, as the debris wall
};

// ---- the power lines, the second set piece (src/setpiece.js). What is not here is SETPIECE's: when it may come, where it
// stands, the storm's pass, the creak, the fall, the rubble's 8 s and the 60% back. Never in the same fight as the elevator ----
export const POWERLINES = {
  chance: 0.2,         // share of fights that get the power lines instead (one draw decides: elevator under 0.34, lines under 0.54)
  count: 6,            // poles, falling in sequence down the road ahead of you
  spacing: 26,         // m between them
  width: 5,            // m: each pole's strip along the road (its crossarm)
  lane: 6,             // m of road left clear on the storm's side: the escape line, the same as the elevator's
  setback: 5,          // m from the road's edge to the poles, on the far side
  tele0: 1.25,         // s of warning for the first pole; each one after lands as you would reach it at the speed you came in at
  paceMin: 40, paceMax: 90, // m/s: that speed, kept within this (a pole every 0.29 to 0.65 s; never less warning than the first)
  dmg: 16, fling: 20,  // a pole landing on you: a piece of debris, not a building
  rubbleDrag: 0.8,     // share of speed kept driving over a downed pole
};

// 2.50: the duel (src/duel.js): the camera faces the storm and you drive by the screen
export const DUEL = {
  dead: 0.22,                // of the stick's travel: less than this and the truck holds its course
  steer: 3.6,                // wheel per radian off the way you are pushing
  slideOn: 2.0, slideOff: 1.0, slideSpeed: 22, // rad, rad, m/s: asked to turn round at speed, it takes the handbrake, until it is nearly there
  aim: 0.37,                 // s ahead of the truck the way to the storm is taken from: holding left or right goes round it, not out from it
  back: 40, backPort: 48,    // m the camera stands behind the truck (on its side, upright)
  up: 0.25, upLow: 0.1,      // and its height, for each metre back (upLow: with all its ground given, close in)
  backMost: 90,              // under its arms it gives ground to keep its face in the picture, up to this: any further and your truck is a speck
  faceTop: 0.86, faceTopPort: 0.38, // the highest up the picture its brows may go before the camera gives ground (upright, the plates take the top)
  backAway: 26, upAway: 0.1, // driving at the camera it gives more, for the ground in front of you
  lead: 0.3, turn: 0.07,     // of half the picture, and rad: how far the truck is set back from the side it is driving to
  fov: 80, fovPort: 94,      // degrees, top to bottom: its height is what has to fit
  faceY: 0.26, truckHigh: 0.3, truckLow: 0.48, truckLowest: 0.6, // up the picture, -1..1: where its brows go, and the band the truck stays in (below the middle; truckLowest close in)
  ease: 2.6, swing: 3.2,     // 1/s: how fast the picture leans the way you turn, and comes round to face it
};

// ---- the harpooned storm: restrained, not tamed (src/tether.js). Each storm's own reach is STORMS[].tether ----
export const TETHER = {
  // one lunge of each kind. Seconds; coil is how far the base digs in the other way first (share of the reach), lean how far
  // the top leans into it (the funnel's lean units), writhe how much harder the funnel twists, tension how hard the line pulls (>1 straining)
  tiers: {
    restless:   { windup: 0.22, lunge: 0.3, hold: 0, recoil: 0.55, coil: 0.15, lean: 0.06, writhe: 0.15, tension: 0.55 },
    aggressive: { windup: 0.95, lunge: 0.34, hold: 0.12, recoil: 1.05, coil: 0.14, lean: 0.26, writhe: 0.7, tension: 1.25 },
    violent:    { windup: 1.45, lunge: 0.42, hold: 0.28, recoil: 1.4, coil: 0.2, lean: 0.45, writhe: 1.25, tension: 1.5 },
  },
  // the line's 15 seconds in three acts, by seconds of line left. weights: restless, aggressive, violent (a draw each time it
  // rests); rest: the pause after a lunge (s); gap: the least time between two dangerous lunges (s)
  acts: [
    { from: 10, weights: [0.8, 0.2, 0], rest: [0.45, 1.0], gap: 2.0 },          // learn it: mostly restless, the odd lunge
    { from: 5, weights: [0.5, 0.36, 0.14], rest: [0.25, 0.6], gap: 1.5 },       // it means it now
    { from: -1, weights: [0.15, 0.5, 0.35], rest: [0.15, 0.4], gap: 0.6 },       // the line is going: never impossible
  ],
  opening: 1.4,        // s of shivering only once the hook lands, then the first lunge, wide of the bus
  agitRate: 0.8,       // 1/s: how fast the shiver and the strain build between acts
  jitterMax: 1.6,      // the restless shiver grows to this many times its size by the last act
  shiverLean: 0.03, writheAgit: 0.3,
  tensionRest: 0.35, tensionAgit: 0.35, tensionFray: 0.9, slack: 0.55,
  reach: 12,           // m outside the wall: a lunge that lands this close to the bus is a threat (marked on the ground, called out)
  safety: 6,           // m: how far outside the wall a lunge is pulled short of a bus that cannot get out of the way
  pullRate: 45,        // m/s: how fast a lunge already coming is pulled short (eased: the funnel never jumps)
  hitPad: 3,           // m outside the funnel's wall the bus is hit
  nearRange: 60,       // m outside the ring: closer than this and it gets angrier (shorter breathers, more dangerous lunges)
  nearGap: 0.6, nearFury: 3, // at the ring: the breather is this share shorter, dangerous lunges this much likelier
  mercy: 2.6,          // s after the bus is hit, or DOROTHY is set down, that nothing is aimed its way
  satGuard: 34,        // m: a satellite twister this close to the bus and the main funnel lunges away from it
  shake: [0, 3.5, 6],  // camera shake as a lunge goes, close up (none in calm mode)
};

// north (2.37): -z, up on the headquarters map, so west is -x. Fixed here because the windbreaks are planted against it
// ---- 2.40: the living tornado (src/instinct.js). The weather is the physics; this is the animal deciding where it goes ----
// Its temperament: every storm runs the same brain, and these are the dials (0..1). A storm's `temper` overrides any of them.
//   aggression     how hard prey pulls it, and how little a hunter in the way puts it off while it is strong
//   preservation   how much more it fears the hunters the weaker it gets (and how long it remembers where they were)
//   evasion        how much a hunter closing on it bends its course at all
//   persistence    how hard it holds a course and a target once chosen
//   opportunism    how much it prefers what is near to what is big (a farm on the way to a town)
//   predictability how early it commits to a turn (the forecast's lead), and how little noise is in its choices
//   risk           how much a guarded town still tempts it, and how far desperation makes it ignore the guns
//   agility        how fast it can swing round, in rad/s (a rope is quick, a wedge is not)
//   stamina        2.41: seconds it can sprint flat out with you on it before it is run down (short-winded storms tire sooner)
export const TEMPER = { aggression: 0.5, preservation: 0.5, evasion: 0.6, persistence: 0.5, opportunism: 0.5, predictability: 0.6, risk: 0.4, agility: 0.75, stamina: 14 };
export const INSTINCT = {
  think: 0.5,              // s between decisions
  firstThink: 3,           // s it runs on as it is before its first decision (the rolling start's first beats: the boost, the zone)
  fearRun: 0.35,           // fear under this bends its course but does not quicken it
  dirs: 24,                // headings it weighs at each
  senseHunters: 520,       // m: a vehicle inside this is felt; outside it, only remembered where it was last felt
  memory: [2.5, 7],        // s it remembers a hunter that has left its senses: careless to careful (preservation)
  sensePrey: 1400,         // m: the land it knows. Nothing further off pulls it; it rides the steering flow
  reach: 380,              // m: prey this far off pulls half as hard as prey at its foot (opportunism shortens it)
  townValue: 15600,        // $k: a whole town, the unit of how hard prey pulls (it pulls as value^0.6: a farm about 0.15 of a town)
  guardR: 260,             // m: a hunter this close to a town stands guard over it (the town pulls less, by how bold the storm is)
  danger: 2.2,             // how much a hunter dead ahead and close weighs against prey dead ahead
  turnMin: 0.3,            // rad: a change of course bigger than this is a decision (committed early, forecast); smaller ones it drifts into
  hysteresis: 0.05,        // how much better a new course must look than the one it is on
  maxTurn: [1.6, 2.3],     // rad one decision may turn it: calm, desperate
  minLead: 1.4,            // s: the least warning any turn gets (FEEL.telegraphMin plus a margin)
  lateral: 26,             // m/s^2 the most it can corner with: flat out it swings wide, prowling it can turn on its agility
  cruise: 0.78,            // share of its `run` it prowls at; fear, desperation and the pounce take it to all of it (0.72 in 2.40)
  // ---- 2.41: the pursuit. Until it is harpooned, a hunted storm sprints from whoever is on it ----
  sprint: 1.4,             // share of its `run` it sprints at, fresh and pressed hard: it falls toward `run` as its wind goes
  recover: 1 / 45,         // wind it gets back a second while nobody is pressing it (1/30 until 2.42)
  turnCost: 0.05,          // wind a sharp change of course costs it, a radian
  interceptWind: 0.2,      // wind it loses when you cut it off (an intercept, src/chase.js) (0.3 until 2.42)
  tiring: 0.5,             // wind under which it is tiring
  winded: 0.12,            // wind under which it is spent
  spent: 0.8,              // share of its speed a storm with no wind left keeps (one never hunted has all its wind)
  windBands: [1, 0.3, 0.22], // the wind it has at the start of each band: the first pursuit is the long one, later bands it bolts in bursts
  // ---- 2.42: the pursuit is pressure. It tires only while you are on it (the closer, the faster), gets its wind back when it
  // hits you or you fall away, and loses some when you make it miss or cut it off ----
  chaseStamina: 9.5,       // its stamina, under pressure, is this many times its `stamina` dial: a pursuit of a minute or more
  pressure: [130, 470],    // m: full pressure inside the first, none outside the second
  sprintCost: 0.45,        // and sprinting away from you costs it this share of what full pressure does
  hitBack: 0.07,           // wind it gets back when it lands one on you
  dodgeCost: 0.035,        // wind a near miss costs it
  pursuitThrow: 480,       // m it throws from while it is running from you (360 otherwise), and it throws 15% more often
  arouseRate: 0.8,         // 1/s it speeds up or eases off: no unnatural acceleration
  hunger: [0.6, 1 / 60, 4000], // where hunger starts, what it gains a second, and $k fed that takes one whole hunger away
  boredom: 40,             // s a town or farm it has fed on stays less tempting (so it moves on rather than circling it)
  flow: 0.1,               // how much the steering winds lean its choices; the flow comes from the south-west (to the north-east, -z), give or take 0.6 rad a fight
  edge: 260,               // m it looks ahead for the edge of the map
};
// ---- 2.40: what the storm costs the plains, and what the hunt saved (src/hunt.js) ----
// value: $k to rebuild each kind of structure (towns and farms; soft things, trees and cattle are not counted). critical: what a
// town cannot do without. life: s the storm would live with nobody hunting it: the horizon of the unopposed run it is measured
// against, the same for every hunt of it (2.44: 300, longer than a fight; 180 until 2.44, and as long as the hunt when that was
// longer, so a slower hunt was measured against more potential damage and graded as having prevented more).
export const HUNT = {
  value: { house: 260, shop: 420, church: 1400, tower: 1800, elevator: 3200, barn: 180, silo: 90, windmill: 25, pole: 12 },
  critical: { church: 'church', tower: 'water tower', elevator: 'grain elevator' },
  life: 300, dt: 1 / 20,
};

// ---- 2.49: the race. It runs as fast as you can drive, wherever you are driving: on a road, a road's speed, across a field, a
// field's. Tearing something up slows it (`drag`), and so does being cut off; boost, the inside of a corner and the ruins it leaves
// are how you catch it. STORMS[].pace is its speed as a share of yours ----
export const RACE = {
  ease: 1.1,           // 1/s: how fast its pace follows yours (drop onto a road and you gain on it for a moment)
  tired: 0.94,         // share of that it keeps with no wind left: stay on it and it gives, a little
  late: [40, 95, 0.84], // s into a chase, from and to: a long one wears it down to this share, so none goes on for ever
  waits: [480, 760, 0.62], // m ahead, from and to: that far off it looks back and slows to this share. It is enjoying itself
  hit: 0.24, critical: 0.45, small: 0.004, // speed it loses to each building it tears up, a church, tower or elevator, a tree or a fence
  cut: 0.3,            // and to being cut off (the beam, src/chase.js)
  most: 0.62,          // the most it can lose at once
  keep: 1.3,           // s it stays that slow
  back: 0.13,          // 1/s it picks up again after
  shown: 0.12,         // slowed by more than this, the HUD says so
};

export const WORLD = { scale: 3, size: 3072, yScale: 1.6, roadSpacing: 512, roadOffset: 256, roadHalf: 6.5, highwayHalf: 9, north: { x: 0, z: -1 } };

// Super tornadoes: a temperament each, not a bigger number. `run` is ground speed in m/s. `temper` (2.40) is how it behaves as
// an animal: what it overrides of TEMPER, below; the same brain (src/instinct.js) runs every one of them.
export const STORMS = [
  {
    id: 'pete', name: 'Skinny Pete', ef: 1, type: 'Rope', bands: 2, stageHp: 230, zone: 185,
    blurb: 'A hundred miles an hour and never in a straight line.',
    habit: 'Jukes hard. Throws whatever it just ate. Crosswinds.',
    pay: 60, run: 45,
    temper: { evasion: 0.7, aggression: 0.4, persistence: 0.35, opportunism: 0.6, predictability: 0.7, agility: 1.0, stamina: 11 }, // 2.40: skittish and quick to turn, and it says so early: the teacher
    r0: 11, r1: 74, height: 310, suckR: 115, suck: 12, killR: 15, dorothyRange: 135,
    attackEvery: [2.8, 2.2], attacks: [['debris', 'debris', 'crosswind', 'big'], ['debris', 'big', 'lightning', 'crosswind', 'debris']],
    volley: [1, 2], unlocks: 'bulldog', pace: 1.1, guard: 0, // 2.49: he runs as fast as you do, and does not swat a harpoon: the teacher // (2.23: blueprints come one storm sooner, so each rig has fights left to be used in)
    twist: { id: 'ropeout', grabs: [0.5], jink: 0.35, cycle: 1.0 }, // 2.29: the teacher grabs once a band, the glow jinks gently; in the kill phase he ropes out (the window shrinks as the clock runs)
    heart: 4.6, // degrees: the least its heart may look from the truck (2.28). A rope's heart is 6 m, 2.7 degrees with the touch assist from where the gun is held: smaller than a thumb's error. Now about 5.75, between Midnight's 5.1 and Agnes's 7.1. Only Pete needs it: the others' are bigger, and the Sisters' small one is hers
    // harpooned: the teacher. Small lunges, long warnings, long breathers. Metres of reach, and multipliers on TETHER
    tether: { jitter: 1.5, restless: 3, aggressive: 9, violent: 17, windup: 1.2, rest: 1.35, fury: 0.7 },
  },
  {
    id: 'agnes', name: 'Big Agnes', ef: 3, type: 'Wedge', bands: 3, stageHp: 300, zone: 240,
    blurb: 'Half a mile wide. Turns like a continent. Everything ends up inside her.',
    habit: 'Whole debris fields at once. Suction that grabs from a block away.',
    pay: 110, run: 40, lead: 430, // her zone is 240 m: start her further out so the chase still lasts five seconds
    temper: { evasion: 0.5, aggression: 0.75, preservation: 0.35, persistence: 0.8, risk: 0.65, predictability: 0.8, agility: 0.42, stamina: 13 }, // 2.40: hard to turn aside and slow to give up (stamina 16 until 2.44: the longest first chase, but within 35 s); she turns like a continent
    r0: 30, r1: 150, height: 340, suckR: 200, suck: 17, killR: 36, dorothyRange: 175,
    attackEvery: [2.7, 2.3, 1.9], attacks: [['field', 'big', 'debris'], ['field', 'big', 'lightning', 'field'], ['field', 'field', 'big', 'lightning']],
    volley: [2, 2, 3], unlocks: 'whippet', pace: 1.1, guard: 1,
    tether: { jitter: 2.5, restless: 5, aggressive: 14, violent: 30, windup: 1.05, rest: 1.1, fury: 0.95 }, // a lot of storm moving a long way
    twist: { id: 'grabber', grabs: [0.66, 0.33], pull: 1.35, drift: 22, jink: 0.45, cycle: 1.1 }, // 2.29: she grabs twice a band and pulls hardest; DOROTHY's ring drifts with her bulk
  },
  {
    id: 'sisters', name: 'The Sisters', ef: 4, type: 'Multi-vortex', bands: 3, stageHp: 240, zone: 215,
    blurb: 'Never travels alone. They split, they close, they cut you off.',
    habit: 'Satellite twisters sweep the ground around her. Fast.',
    pay: 180, run: 54,
    temper: { evasion: 0.75, aggression: 0.6, opportunism: 0.8, predictability: 0.4, agility: 0.9, stamina: 11.2 }, // 2.40: slippery and greedy: the nearest thing standing (stamina 13 until 2.44: it runs more than the others, and pays for it in wind)
    r0: 16, r1: 96, height: 320, suckR: 130, suck: 13, killR: 20, dorothyRange: 145,
    attackEvery: [2.9, 2.5, 2.1], attacks: [['debris', 'lightning', 'crosswind'], ['debris', 'big', 'lightning', 'crosswind'], ['field', 'big', 'lightning', 'debris']],
    volley: [2, 2, 3], satellites: [3, 4, 5], unlocks: null, pace: 1.12, guard: 1,
    tether: { jitter: 2, restless: 4, aggressive: 12, violent: 24, windup: 1, rest: 0.95, fury: 1.1 }, // the angriest; her satellites keep circling the anchor
    twist: { id: 'hop', grabs: [0.5], jink: 0.55, hop: 2.2, cycle: 0.95 }, // 2.29: for the harpoon and the kill shot her heart hops to a sister every 2.2 s: hit the one that glows
  },
  // 2.26: the fourth, after the Sisters. The fight is at night: the world is dark, the truck's headlights throw a pool ahead of
  // it, and the lightning (a strike every couple of seconds out in the country) is what shows you the funnel and the ground.
  // What it throws is ringed as everything is; its heart is the brightest thing out there. Not on the Daily Storm (daily: false)
  {
    id: 'midnight', name: 'Old Midnight', ef: 5, type: 'Rain-wrapped', bands: 3, stageHp: 270, zone: 225, night: 1, bolts: 0.4, daily: false, pow: 1.45, wob: 9,
    blurb: 'Comes after dark, wrapped in rain. You see it when the lightning does.',
    habit: 'Lightning every few seconds. What it throws comes out of the dark: trust the rings.',
    pay: 200, run: 48, lead: 400,
    temper: { aggression: 0.7, persistence: 0.65, risk: 0.55, predictability: 0.45, agility: 0.7, stamina: 13.5 }, // 2.40: bold, and hard to read in the dark (stamina 15 until 2.44, then 14: a good driver's first chase a median 35.2 s over 12 seeds, the top of its 25 to 35 s window; still the longest-winded of the four)
    r0: 22, r1: 118, height: 335, suckR: 160, suck: 15, killR: 27, dorothyRange: 160,
    attackEvery: [2.6, 2.2, 1.85], attacks: [['debris', 'lightning', 'big', 'debris'], ['lightning', 'debris', 'big', 'lightning', 'crosswind'], ['lightning', 'field', 'big', 'debris', 'lightning']],
    volley: [2, 3, 3], unlocks: null, pace: 1.16, guard: 1,
    tether: { jitter: 2, restless: 4.5, aggressive: 13, violent: 26, windup: 1.05, rest: 1.0, fury: 1.0 }, // between Agnes and the Sisters, but you see the windup by its heart
    twist: { id: 'lightning', grabs: [0.5], jink: 0.5, cycle: 1.0 }, // 2.29: its core is only exposed when the lightning flashes: wait for the light
  },
];

// 2.34: what a frame may ask of the GPU on the full tier, at the chase camera and on the gun (tests/perf.mjs holds the game to it,
// in the scenes of src/bench.js, at full distant detail). Provisional: a first estimate of what a 2020 phone draws at 60 fps,
// to be replaced by measurements on real devices (README: measuring a device). `typical` is the mean over the scenes, `peak` any one
export const BUDGET = { calls: { typical: 250, peak: 320 }, tris: { typical: 450000, peak: 600000 }, cowTris: 15000, treeTris: 60000, // (treeTris, 2.36: the trees in view, near ring and chunks together)
  // (2.38, Phase 5 step 0) translucent layers over the storm's base in the bench's storm scene, held still, at the tests' 844x390:
  // the mean a pixel (2.37: 1.19) and the 95th percentile (2.37: 2). Phase 5 replaces what the storm draws there; it does not add to it
  layers: { stormBase: 1.3, stormBaseP95: 3 } };

export const RIGS = [
  { id: 'mule', name: 'The Mule', blurb: 'A lifted farm pickup with a machine gun. Balanced: the reach and the punch the other guns are measured against.', price: 0,
    gun: { name: 'Machine gun', dps: 1, range: 1, every: 0.085, sound: 'mg' },
    speed: 1.0, accel: 1.0, turn: 1.0, hull: 1.0, resist: 1.0, boost: 1.0, body: '#c23a2c', trim: '#f3ecd8', len: 4.8, wid: 2.2, hgt: 1.1 },
  { id: 'bulldog', name: 'Bulldog', blurb: 'An armoured wedge with a minigun: 35% more damage, but it reaches wreckage 15% less far. Most hull, shrugs off the wind, turns like a barn.', price: 450, needs: 'pete',
    gun: { name: 'Minigun', dps: 1.35, range: 0.85, every: 0.045, sound: 'minigun' },
    speed: 0.9, accel: 0.85, turn: 0.82, hull: 1.6, resist: 0.55, boost: 0.9, body: '#4f6b54', trim: '#ffc531', len: 5.4, wid: 2.6, hgt: 1.5 },
  { id: 'whippet', name: 'Whippet', blurb: 'A stripped prerunner with an autocannon: slow, heavy shots that reach wreckage 30% further, for 10% less damage. Fastest, made of paper.', price: 700, needs: 'agnes',
    gun: { name: 'Autocannon', dps: 0.9, range: 1.3, every: 0.2, sound: 'cannon' },
    speed: 1.13, accel: 1.25, turn: 1.2, hull: 0.7, resist: 1.25, boost: 1.35, body: '#2f8f9a', trim: '#f3ecd8', len: 4.2, wid: 2.0, hgt: 0.8 },
];

// (2.50: barks.hurt is said in order as a fight goes on, each line once before any is said again: a new line used to be the same line)
export const CREW = [
  { id: 'doc', name: 'Doc Vane', role: 'Scientist', ride: 'Science bus · Dorothy', perk: 'DOROTHY weakens the storm further, and you get 3 more seconds for the kill shot.',
    barks: { start: 'It is doing a hundred and climbing. I was right. Note that I was right.', seat: 'You drive. Right to its foot. Closer than you think is sensible.', probe: 'The swarm is away! Reading it now!', snap: 'Structure is gone! It is coming apart!', dive: 'You are under its arms. Nobody has ever been under its arms.', hurt: ['That was not in the model!', 'Revising the model!', 'There is no model. Drive!'], win: 'Textbook. My textbook.' } },
  { id: 'winch', name: 'Winch Okafor', role: 'Harpooner', ride: 'Harpoon truck · the second line', perk: 'One line holds the storm 8 seconds longer before it snaps.',
    barks: { start: 'Cable is greased. Do not embarrass it.', seat: 'My truck, my cable. Put it in the bright part.', probe: 'Sensors away.', snap: 'She let go! Floor it!', dive: 'In under the arms. That is how it is done.', hurt: ['Easy on my rig!', 'That is coming out of somebody.', 'Stop catching things with the door!'], win: 'Steel beats weather. Every time.' } },
  { id: 'sparks', name: 'Sparks Marín', role: 'Engineer', ride: 'Rocket truck · kill shot', perk: 'The hull slowly repairs. Boost recharges 35% faster.',
    barks: { start: 'Everything is technically finished.', seat: 'One rocket. I only had parts for one. Make it count.', probe: 'Launcher worked! Write that down!', snap: 'Ha! Did you hear that?', dive: 'I can see its teeth! I can count its teeth!', hurt: ['I can fix that. Probably.', 'I can fix most of that.', 'We never needed that part.'], win: 'Nothing fell off. Nothing important.' } },
  { id: 'june', name: 'June Bug', role: 'Gunner', ride: 'Your rig · turret', perk: 'Guns reach 30% further and hit harder. 20% more Data.',
    barks: { start: 'Guns are hot. Nobody tell my mom.', probe: 'It ate it! It totally ate it!', snap: 'Data everywhere! Grabbing it!', dive: 'Too close! Too close! Do not stop!', hurt: ['Incoming! I said incoming!', 'It threw a cow. At us. A cow.', 'My mom is going to see this.'], win: 'Best. Tuesday. Ever.' } },
];

// Doc's science bus, when you are the one driving it: heavy, steady, hard to push around
// 2.49: Winch's harpoon truck and Sparks' rocket truck to drive: her truck is as quick as yours, his is a camper with a launcher on it
export const CREW_RIGS = {
  harpoon: { id: 'harpooner', name: 'Harpoon truck', gun: { name: '', dps: 0, range: 1, every: 1, sound: 'mg' }, speed: 1.06, accel: 1.15, turn: 1.02, hull: 1, resist: 0.42, boost: 1.1, body: '#353d42', trim: '#e8b21c', len: 5.6, wid: 2.3, hgt: 1.4 },
  rocket: { id: 'camper', name: 'Rocket truck', gun: { name: '', dps: 0, range: 1, every: 1, sound: 'mg' }, speed: 0.96, accel: 1.05, turn: 0.92, hull: 1, resist: 0.45, boost: 1, body: '#353d42', trim: '#62f58c', len: 5.4, wid: 2.3, hgt: 1.6 },
};
export const BUS = { id: 'bus', name: 'Science bus', gun: { name: '', dps: 0, range: 1, every: 1, sound: 'mg' }, speed: 0.92, accel: 1.05, turn: 0.88, hull: 1, resist: 0.45, boost: 1, body: '#353d42', trim: '#c9412e', len: 6.8, wid: 2.4, hgt: 1.5 };

// kept so old saves load; the gadget slot was retired with the tether fight
export const GADGETS = [{ id: 'anchor', name: 'Ground Anchor' }, { id: 'thumper', name: 'Thumper' }];

// Five levels each (2.23). The first three are full steps; the fourth and fifth, half steps for a lot more data: where data goes
// once the rigs are bought. A first clear of all three storms pays about 1,550; everything costs about 7,700 (tests/progress.test.mjs).
// Every level is bolted on where you can see it: plating on the sides, exhausts that flame on boost, tubes in the rocket rack,
// cable on the drum.
export const UPGRADES = [
  { id: 'winch', name: 'Winch', blurb: 'A lone harpoon line holds longer. More cable on the drum', prices: [80, 160, 280, 480, 760] },
  { id: 'cable', name: 'Ordnance', blurb: 'The turret hits harder; a rocket tube more in the rack, up to seven', prices: [70, 150, 260, 460, 740] },
  { id: 'plating', name: 'Plating', blurb: 'More hull. Steel bolted to the body', prices: [70, 150, 260, 460, 740] },
  { id: 'turbo', name: 'Turbo', blurb: 'Boost lasts longer and recharges faster. Exhausts that flame', prices: [60, 130, 220, 400, 640] },
];
const step = (lv) => Math.min(lv, 3) + Math.max(0, lv - 3) * 0.5; // full steps to level 3, half steps after
// what the levels do, one place for the fight and the headquarters: hook seconds added, multipliers, rockets added
export function upgradeFx(u = {}) {
  const lv = (id) => Math.max(0, Math.min(5, u[id] | 0));
  return { hook: 1.5 * step(lv('winch')), gun: 1 + 0.1 * lv('cable'), rockets: Math.min(3, lv('cable')), hull: 1 + 0.2 * step(lv('plating')), boost: 1 + 0.15 * step(lv('turbo')) };
}

export const RANKS = [[0, 'Rookie'], [4, 'Chaser'], [10, 'Wrangler'], [20, 'Roper'], [40, 'Storm Boss']];

// the Enhanced Fujita scale stops at 5: a rematch of an EF5 is EF5+ (2.26)
export const efLabel = (n) => (n > 5 ? 'EF5+' : 'EF' + n);

export function rankFor(bands) { let r = RANKS[0][1]; for (const [n, t] of RANKS) if (bands >= n) r = t; return r; }
