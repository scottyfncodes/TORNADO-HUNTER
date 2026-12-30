# TORNADO HUNTER: Game Design

*Design of record. Version 2.44: fair ground. A good driver runs a storm down for the first time in 25 to 35 s; buildings never hold the truck (it slides round them, is set clear when wedged between two, and they stand 4 m apart); the grain elevator collides as an oval over its tower and annex, and ramps keep clear of all of it; every hunt of a storm is measured against the same 300 s unopposed run (see *Fair ground*, below). (2.43: the first storm teaches the hunt one thing at a time, and the ring in WEAKEN is the storm's reach (see *The first storm teaches*, below). (2.42: the creature. The tornado is a character with a face, arms and a run, and the hunt is five distinct phases: CHASE, WEAKEN, RESTRAIN, DOROTHY, KILL SHOT (see *The creature and the five phases*, below). (2.41: the pursuit. Each band starts as a chase at the wheel: the storm sprints from you (up to about 130 mph fresh, faster than your truck off the road), throws from further out and more often, and tires as you stay on it; the turret comes up only once it is run down (see *The pursuit*, under *The living tornado*). (2.40: the living tornado. The storm is an animal being hunted now, not a hazard on a timer: it goes for the towns and farms, it evades you, it gives up what is too well guarded, it bolts when it is hurt and gets reckless when it is cornered; and the hunt is scored on the damage it prevented, measured against the same storm run with nobody hunting it (see *The living tornado*, after section 2). (2.39: what a fight leaves behind. A fight no longer leaves its truck and the convoy's shadows and lights behind (about 17 meshes and 4 MB of memory a fight until now), and the forecast's shader programs are no longer rebuilt every fight; nothing drawn or played changed (see 10. Technical notes, Resource lifecycles). Its iPhone benchmark is the current performance checkpoint. (2.38: Phase 5, step 0, the storm measured before it is redrawn. Nothing in the game looks or plays differently. `?bench` now also reports how even each scene's frames were (95th and 99th percentile frame time, spread, dropped frames), what the game did just before its slow frames, and the translucent layers on screen and over the storm's base; `src/overdraw.js` counts translucent layers, part by part; `tests/storm.mjs` measures the storm part by part, and how the heart and the telegraphs read by day and at night; `tests/perf.mjs` holds the layers over the storm's base to their 2.37 level. The Phase 5 decisions are recorded (see Phase 5, below). (2.37: windbreaks. Every farm with room has a shelterbelt on its north-west side, an L of two rows against the winter wind, red cedars outside and the deciduous row inside, with a lane through each arm where the farm track runs out; they stand clear of the roads and never on a building. They are trees like any other (smashed at speed, solid below it), and the convoy and the autodrive know them as rows: they take the lanes or go round the ends, and the convoy slides along them instead of felling them. North is −z, west −x. The bench's farm scene now starts on the gate side (see 10. Technical notes). (2.36: the trees, modelled (Phase 2 of the world's modernisation). The plains' oaks are bur oaks, a thick trunk forking low into three limbs under a broad, lumpy crown, and about a third of them grow up as cottonwoods; the pines are eastern red cedars, the windbreak tree, dense and ragged to a point; the bushes are thickets. Every tree is shaped, sized and tinted on its own and leans and sways toward the storm, all in one draw a kind; the few dozen near you are drawn whole, one by one, and the rest in their chunks at two lighter levels. Solid, no transparency; same places, sizes and collisions (see 10. Technical notes). The 2.35 iPhone benchmark is recorded beside 2.34's. (2.35: the ground up close (Phase 1 of the world's modernisation). Fields, pasture, ploughed earth, yards and roads have texture where you look at them (stubble, grass, clods, gravel), fading out with distance; gravel roads have a crown and two packed wheel tracks, the highway its tyre paths and edge lines; everything that stands on the ground darkens it at its foot; green crops are sage and olive rather than lime and each field grows its crop to its own height, ploughed fields none. No draw calls or triangles were added, and nothing that is played changed (see 10. Technical notes). `?perf` is compact on a phone and `?bench` reports the least the governor reached in each scene. (2.34: what the world costs, measured and held to a budget. The quality governor gives up distant detail before resolution, and resolution only down to a clarity floor (three quarters of the phone's own) unless it cannot hold 33 fps; cattle past 560 m are four boxes and past about a kilometre are not drawn; the dust is one draw; `?bench` plays five fixed scenes on any phone and reports them; the tests hold the full tier to provisional budgets (see 10. Technical notes). Nothing near the truck, and nothing in play, changed. (2.33: a readout for measuring real phones. `?perf` on the address puts a small plate at the right edge with the frame rate, frame time (the mean and the worst frame), the render scale and the draw calls and triangles per frame; without it nothing is loaded (see 10. Technical notes). Nothing in the game changed. The vehicles of 2.32 are the accepted baseline, pending that measurement on real devices. (2.32: the Whippet and the convoy, modelled. Every vehicle in the game is now built to the standard (`art-direction/models/STANDARDS.md`). The Whippet is the third kind of surface, after the Mule's stamped sheet and the Bulldog's welded plate: a cream tube frame with a fibreglass nose, two side panels, a roof skin and side pods in teal, bare wheels far out on long arms with yellow coil-overs, the engine in the tail under a spare on a teal wheel, megaphone exhausts, and a four-legged gun tower over the engine that carries the turret above the roll cage, at four fifths the size, with its long-barrelled autocannon. The convoy keeps who they were: Winch's truck is a 1970s medium-duty flatbed in faded yellow with an ink stripe, a launcher the size of a telegraph pole lying in a travel rest and the cable drum at its tail; Doc's is a short school bus in slate with the red stripe, a crowned roof, a row of windows, rub rails and cross-view mirrors, with a dish, a mast and DOROTHY's canisters in a hazard cage on the roof; Sparks' is a grey pickup under a cream cab-over camper with a brown stripe and the olive rocket pod on a tube frame. They are built to be read from the chase camera first: outline, colour and the tail before anything seen only close up, at 10,000 triangles each with their wheels. Seats, the points the harpoon and the rocket leave from, the turret's ring, the muzzle, the axles, handling, collision and every upgrade are where they were (`tests/rig.test.mjs`); the view from each gunner's seat was checked against 2.31's. Model files no longer carry normals (the game works them out) and are a quarter smaller each. (2.31: the Bulldog, the turret, and a standard. The Bulldog is modelled, as its own vehicle and not the Mule in green: welded plate where the Mule is stamped sheet, wide in the shoulder, a narrow snout under a wedge of glacis, an amber plough for an underbite, slit windows under propped shutters, the rear wheels behind hinged skirts, twin stacks and stabiliser legs. The block-built harpoon turret every rig carried is replaced by a modelled one (`art-direction/models/turret.py`): a pneumatic harpoon launcher on a slewing ring between two A-frames, held at 18 degrees so it clears the cab it used to pass through, with its air flask, recuperator, winch drum, fairlead and line, and the rig's own gun (the one you hold on the turret) on the near trunnion. The Mule is reworked against a written critique (see The modelled vehicles, below): its sides barrel and its fenders swell, the glass sits in surrounds, it has its brush guard, flaps and aerial back, an amber light bar, pocket flares, white eight-spoke wheels that sit in the arches, a pedestal for the turret, and the probe canisters racked at the tailgate. The standard the remaining vehicles are to be built to is `art-direction/models/STANDARDS.md`, with the shared kit `common.py`; model files are indexed and in integers (a third of the bytes per triangle), carry baked occlusion, and say where the workshop's parts bolt on. The muzzle the game fires from, the turret's ring, the axles, the camera, the handling and every upgrade are where they were (`tests/rig.test.mjs`); the Whippet and the convoy were still block-built. (2.30: the Mule, modelled. Your truck is now a modelled pickup built in Blender (`art-direction/models/mule.py`, exported to `assets/models/mule.json` as three.js geometry per material: paint, dark trim, chrome, glass, lamps, and a wheel): a sculpted cab and hood with bevelled panels and cut wheel arches, a hollow bed and tailgate, flared fenders, door seams and handles, mirrors, a chrome grille, bumpers and lamps, steps, a pinstripe, and treaded tyres on six-spoke rims. Same dimensions, wheel positions and attachment points as the block-built truck, so handling, aim, the turret, the cradle, the light bar and every upgrade part are unchanged; about 20 thousand triangles with its wheels, and the low tier keeps its frame rate. If the file fails to load, the block-built body is drawn. The rest of the convoy and the other rigs are still block-built. (2.29: Storm Footage. The chase is a driving game: the storm forecasts its turns and you cut it off for an intercept, and ramps put you in the air. The fight is physical: OVERDRIVE off your critical hits, and the storm grabs the truck. The finale can be failed: no homing, no lock, two tries each at the harpoon, DEPLOY and the kill shot, and a miss lets the storm tear free. Each storm plays its finale its own way. And it looks like storm-chase film (see Storm Footage, below). (2.28: the teacher's heart. On the gun, Skinny Pete's glowing heart was the smallest of the four storms as you see it: his funnel is a rope, so the heart fell to its 6 m floor, 2.7 degrees (with the touch assist) from where the autodrive holds the gun, against Agnes's 7.1, and a thumb's aim is about 3.5 degrees off. The storm that teaches the turret was the hardest to do it on: a thumb put 25 to 37% of its rounds on the heart (Agnes 64 to 70%) and took 1.5 to 2.5 times par. A storm can now say how small its heart may look (`heart`, degrees from the truck), and Pete's is never under 4.6, about 6 on a phone: between Old Midnight's and Agnes's. One size (`Gunner.heartSize`) is read by the hit test, the marker and the glow on the funnel, so what glows is what counts. Measured (tests/fullfight.mjs, two runs of four seeds): a thumb now puts 61 to 84% of its rounds on it and takes Pete in 48 to 69 s (was 25 to 37%, 67 to 114 s), a novice 41 to 52% (was 9 to 23%); a sharp gunner is unchanged. Graded with the new mark: sharp S or A, thumb A or B, novice B or A. The other three storms are untouched, the Sisters' small heart included. Pete's critical-hit mark for full marks is 90% of rounds (55% until now), so a thumb keeps about the share of those marks it has on Agnes and S stays a sharp gunner's. (2.27: the world built to be looked at. The farms and towns are rebuilt as the rigs were in 2.18 (`src/props.js`): bevelled panels whose edges catch the light, occlusion baked under the eaves and at the foot, and the parts that say what each thing is. The barn has a fieldstone footing, board battens, white corner boards, a gambrel roof, X-braced doors at both ends under a hay hood, and a cupola with a weathervane; the silo its hoops, cap, vent and caged ladder; the house clapboard, shuttered windows, a porch with posts and a step, a capped chimney; the windmill a lattice tower and eighteen blades; the water tower braced legs, a banded tank and a railed catwalk; the elevator four concrete bins, a head house, a corrugated drive shed and its leg; the shops brick courses, a cornice, shop windows and striped awnings; the church a proud tower with a louvred belfry and pointed windows; the cars glass, bumpers, lamps and wheels; the oaks forked trunks and canopies in three greens, darker underneath; the pines four tiers; and the bales, fences, signs and poles the same way. Same footprints and collision. Within about 600 m the hero props are drawn, beyond that and on the low tier the plain kit: on the test chase that is 202 thousand triangles a frame against 164 thousand before (it was 436 thousand without the distance switch), a frame about 8% dearer in software. (2.26: Old Midnight. A fourth storm after the Sisters, EF5, rain-wrapped, fought at night: the world is dark (a shared night value darkens the ground, the crops, the funnel and the sky dome together, and the light drops to moonlight), the truck's headlights throw a pool on the ground ahead of it, and lightning strikes out in the country two and a half times as often, each flash opening the dark up. Its heart is the brightest thing out there. When it dies the sky breaks to a blue dawn. Faster attacks, bigger volleys and a seam as big as Agnes's: a sharp gunner grades S or A, a thumb gunner A or B with about two thirds of the hull left; 200 data a phase. G minor, low brass answered a third above. It is not on the Daily Storm, so every day keeps its storm, and a rematch of it reads EF5+. Also: the crops' stalks are cut out as they were meant to be in 2.20 (the discard sat inside a comment, so every card drew whole), and the hail warning waits for the callout that is up to be read instead of cutting it off. (2.25: heard, and revealed. The storm's death is heard as it is seen: the roar tears and climbs as the rocket opens it, then falls away under the music into nothing, and the band comes back up as the sky breaks, which lets out a long breath of wind and a quiet fifth in the storm's key. The roar bed dies with the funnel instead of cutting out. Turbo's exhausts afterfire on boost, more pops each level. A blueprint recovered is revealed on the results screen with the rig itself, rendered from the game's own model, its gun and its price; Continue opens headquarters on it, marked New blueprint, and a dot on Rig & guns or Workshop says there is something the data in hand will build. (2.24: the big moments, seen. The kill shot is filmed over the rocket's shoulder with the heart it is flying at in the frame, and the camera stops short to watch it go in; then it holds on the storm as it dies, the blowout and the funnel tearing through and fading, under its own weather, drifting back and up, before it cuts to the truck as the sky breaks. Its shadow goes as it fades, not the moment it is hit. DOROTHY's flight is watched from off the cable's line, and the DEPLOY call is cleared when she goes. Nothing in the fight changed. (2.23: the workshop, bolted on. Every upgrade shows where you can see it: Plating is riveted steel on the flanks (a guard over the rear window from level 3, a hazard edge at 5); Turbo is exhaust tips under the tail that flame while the boost burns; Ordnance adds a tube to the rocket rack per rocket, up to seven; Winch winds more cable on the drum. Each card says what the next level does to the rig you have picked (Hull 100 → 120). Five levels each: the fourth and fifth are half steps that cost more, where data goes once the rigs are bought. A first clear of the three storms pays about 1,550; everything costs about 7,700. Blueprints come a storm sooner, the Bulldog after Skinny Pete (450) and the Whippet after Big Agnes (700), so each has fights left to be driven in. June's longer reach now applies on the turret too, as her card says. (2.22: the HUD keeps the sky clear. The plates are slimmer and translucent, so the storm shows through them; the storm's name and strength sit higher; the coach line loses its plate and reads as outlined type, and the crew's barks sit below it. Every control keeps a 44-point target. (2.21: checks run on every pull request. 2.20: the living world. The fields stand up near the camera and lean into the storm's inflow, pressed flat at its foot, around your truck and under every telegraph; power lines and fence runs line the roads; every wheel in the convoy raises dust that drifts toward the storm. Scenery only: nothing new collides, nothing new is thrown. (2.19: the convoy built to be looked at. Winch's harpoon truck, Doc's science bus and Sparks' rocket camper rebuilt as the rigs were: bevelled panels, chrome and glass reflecting the storm, mud up the sills, treaded tyres, tail lamps, plates and flaps; the bus has a row of windows and an emergency door. (2.18: rigs built to be looked at. The Mule, the Bulldog and the Whippet are rebuilt as the weapons were: bevelled panels whose edges catch the light, chrome and glass that reflect the storm sky as it is, occlusion under the body and mud thrown up the sills, tyres with a tread on lugged rims; and at the back, where you see them from, tailgates, bumpers, bezelled lamps, mud flaps and plates. (2.17: weapons built to be looked at. The guns, the rocket pod and the harpoon launcher you look down are rebuilt with bevelled parts whose edges catch the light worn, steel that reflects the storm sky as it is (the dome captured into a small cube twice a second), and occlusion baked under and between the parts; the belt of brass rounds feeds from the can, the jacket is perforated, the minigun has its clamps, motor and chute, the cannon its chromed sleeve and slotted brake, the tubes their dark mouths. (2.16: the storm comes apart, not a sticker on it. The looping magenta ring flipbook that played when it cracked, lost a phase, was hooked, went critical and died is replaced by a blowout made of the storm itself: a white-hot core flash in a wider flare of the heart's magenta (the cable's amber when hooked), a ring of its own cloud blown out of the wound, dark storm matter flung with sparks, gone in about a second. (2.15: the light under the shelf. The storm is lit from behind as you see it: a strip of dusty gold sky under the shelf, strongest behind the funnel, which stands against it in silhouette with faintly gold edges; its shadow reaches across the ground toward you, cool and deep, and your truck and the convoy darken with the ground under them; the haze toward the gold warms. No new pass, mesh or texture: the sky, ground and funnel shaders and the two lights. (2.14: the storm is the monster. No ring around it: the funnel is what you shoot, and what you see hurt. A molten heart glows on its wall where it can really be hurt, cracks spread from it as a phase's strength goes, lightning crawls inside it, it tears open and roars when it loses a phase and comes back angrier; a round anywhere else on it glances. (2.13: progression, made honest. Every band's data banked, the last one's included; critical hits graded as a share of rounds, so no gun's rate of fire grades it up or down; each rig's gun reach real on the turret; the crew picked and stood down by a tap, two at most, never swapped behind your back. (2.12: a score. One theme, played by each storm in its own key and tempo, that follows the fight phase by phase and ends on a fanfare as the results come up; a ping for wreckage coming down on you, a run of critical hits that climbs, a heartbeat for a hull that is nearly gone; all of it synthesised, with a switch of its own. 2.11: the turret made fair, after the live build was played start to finish by a scripted player: the harpoon only says LOCKED when it can fire; on the gun the storm aims one piece at you at a time and never twice running, the piece that will hit is ringed in the sky where the gunner is looking, and armour can be shot down; a first win grades B or C; and the tests' fast-forward clock, which had hidden all of this, is fixed. 2.10: the power lines, the second set piece. 2.9: the grain elevator, the first. 2.8: a grade for every fight and the Daily Storm, one storm a day for everyone. 2.7: the first minute measured and re-paced, a drift worth taking, a reason for every seat change, and cinematics you can skip once seen. 2.6: five phases, a crew member and a vehicle for each, DOROTHY driven to the foot of a harpooned storm that fights the line, and weather.)))))))))))))))))))) Tuning numbers live in `src/config.js`.)))*

---

## 0. The one-paragraph game

You drive an overpowered storm truck at 140 mph after a super tornado that runs as fast as you do and jinks like it knows you are there. You have four vehicles and jump between them. A hunt has five steps:

1. **Chase it (your rig).** It is as fast as you or faster. Tearing something up slows it: that is when you catch it. In range, harpoon it.
2. **Hold it (Winch's truck).** One line only drags you along. Switch to Winch, get round to its far side and put a second line in it.
3. **Weaken it (your rig).** Held from both sides it cannot run, and it goes wild. Switch back and hold FIRE. Go inside its reach only while its ring is green (2.50).
4. **DOROTHY (Doc's bus).** Switch to Doc, drive her to its foot past its lunges, and deploy her.
5. **Rocket (Sparks' truck).** Switch to Sparks. The core opens when it roars. One rocket into it, and it comes apart.

Bigger storms shed their outer bands in step 3: each answers with a wall of debris, and the biggest snap Winch's line once, so it is step 2 again. (The steps before 2.49: *The creature and the five phases*. Why they changed: *The hunt in five steps*.)

The storm is not a target dummy. It is a 150-mph natural disaster with an attitude.

---

## 1. Why version 1 was replaced

Version 1 was built around a tether fight: probe, harpoon, then orbit the funnel on a cable against its spin until a band wound off. It was inventive and it worked. Real player feedback said it was not fun: **it felt like hitting a moving target, a targeting puzzle rather than a chase.** That is a fair reading. The player spent most of a fight holding a precise ring at a precise tension, and the storm walked at 15 mph.

What changed in principle:

| | Version 1 | Version 2 |
|---|---|---|
| The storm | walks toward a town | runs at 100 to 150 mph and jukes |
| The player's main verb | hold a ring at the right tension | drive flat out and keep up |
| Damage | orbit against the spin for 12 to 20 seconds | guns, from inside the danger zone |
| The harpoon | the whole fight | phase 3: it stops the storm for DOROTHY and the kill shot |
| Guns | none | each rig's own gun on automatic with a BURST you call, a shotgun for last-second saves, one rocket for the kill |
| Failure pressure | a town timer | wreckage, lightning, crosswinds, the funnel itself |

Kept from version 1: the three storms and their names, the the storm's phases (its bands, which since 2.14 are its health and no longer a ring you can see), the rigs, the crew, the convoy, the art direction, the audio approach, save data.

---

## 2. The loop

*(2.49 re-ordered the fight and gave you the vehicles: the steps, the switching and the race are in [The hunt in five steps](#the-hunt-in-five-steps-249). Where this section and that one differ, that one is right; the harpooned storm's lunges, the autodrive and the turret's rules below still hold.)*

**HUNT → CHASE → SURVIVE → ATTACK → ESCAPE → REENGAGE → DESTROY**

| Beat | What happens | Typical length |
|---|---|---|
| **Hunt** | A rolling start: you are already doing 90 mph on a road, the funnel 330 m ahead and running (Big Agnes 430 m: her zone is 240 m, and the chase still has to last). | 5 s |
| **1 Chase** | At the wheel, third person. Close the gap. Roads are faster; fields are the shortcut. The storm jukes every few seconds and throws wreckage; the crew shoot it down, you steer off the magenta circles. A ring on the ground marks the danger zone. | 5 to 15 s each time |
| **2 Guns** | Crossing into the zone (185 to 240 m, by storm) swings the camera onto the turret in a third of a second and the autodrive takes the truck. You shoot the storm: its heart, glowing on the funnel's wall, and the height of it around the heart is where it hurts; the strength bar drains, it cracks at two thirds, comes apart at one third, tears open. The storm keeps throwing, and on the gun the sky is your job. DRIVE takes the wheel back at any time. | 10 to 25 s per band |
| **Phases** | A phase lost (TORN OPEN): the funnel tears where its heart was, it roars, and you are back at the wheel: a wall of debris rolls out for you to outrun, the storm bolts, two rockets are handed up. Back to phase 1. | 8 to 12 s |
| **3 Harpoon** | The last band gone to gunfire, the storm is WEAKENED for 7 s and the camera swings to Winch's harpoon truck, which closes to range and holds. Keep the launcher on the glow for 0.4 s, LOCKED, fire. Hooked, the storm goes nowhere (its anchor creeps at 4% of its speed, about 4 mph, and that is what the HUD reads) but it fights the line for the 15 s it holds: see *The harpooned storm*, below. | 1 to 7 s |
| **4 DOROTHY** | Third person again, at the wheel of Doc's bus (heavier than your rig, hard to push around); your own rig drives itself. A green ring marks the foot of the funnel, 17 m outside its wall, round the line's anchor: it stays put while the funnel lunges about it, and the coach line counts the metres. The inflow pulls and shakes harder the closer you get. Cross the ring and DOROTHY goes over the tailgate, the brakes come on, and the button reads DEPLOY. Drive on into the wall and it throws you back out and costs a little hull. Press DEPLOY: Doc takes the bus and runs, and the camera cuts outside the funnel and follows the sensors up it for 3.4 s; the truck circles on its own and cannot be hurt. The funnel thins and the core glows. | 3.4 s |
| **5 Kill shot** | Sparks' rocket truck, launcher up, you have 8 s. Hold the reticle on the glow for 0.4 s: LOCKED. One rocket, followed by the camera, and the storm comes apart: slow motion, explosions up the column, the sky tears open to blue. | 1 to 3 s |

Simulated fight lengths: a gunner who never misses the seam takes Skinny Pete in about 45 seconds, The Sisters and Big Agnes in about 90. A gunner who never misses takes no damage on the gun at all. One who lags the target and never touches the rockets takes Pete in about 65 seconds with a third of the hull left, and is a coin toss on the last band of the two big storms: they want the rockets and the wheel. A person will take longer.

### The harpooned storm: restrained, not tamed

*We've got it. Now we have to survive getting close to it.* The hook stops the storm going anywhere; it does not stop it fighting. `src/tether.js`, tuned by `TETHER` and each storm's `tether` in `src/config.js`.

**Two speeds.** The line holds the storm to an anchor that creeps at 4% of its run (about 4 mph: the HUD's number, its ground speed). The funnel moves about the anchor, never further than the line allows (its biggest lunge plus its shiver: 20 m for Pete, 36 for Agnes, 29 for the Sisters). A lunge is a curve in time: no jumps, ever.

| Lunge | How often | What it does | Warning |
|---|---|---|---|
| **Restless** | all the time | a shiver that never stops, and small shoves of 3 to 5 m: it is alive, and it is angry. Harmless | none needed |
| **Aggressive** | now and then | 9 to 14 m sideways across the bus's line. It cannot reach a bus on the ring; it bites one that has driven past the ring toward the wall | 0.95 to 1.15 s |
| **Violent** | rarely, later | 17 to 30 m, toward the bus's side of the funnel. It can reach the ring: the near miss you remember | 1.45 to 1.75 s, louder and longer |

**Every dangerous lunge is telegraphed, in this order.** The funnel leans toward where it is going and writhes harder, and its base digs in the other way. The line goes taut and turns magenta, its band flickers magenta, and the line groans, rising. If the lunge can reach you (and always for a violent one) the ground where its wall will be is marked in the storm's magenta, filling as it comes, and the coach says IT IS LUNGING. Then it goes: a whoosh, a shake if you are close, dust torn up along its leading edge. Then the line hauls it back past the anchor (a twang, the line goes slack and sags) and it settles. The storm plate turns magenta while a dangerous lunge is on; the number stays its ground speed.

**The line's 15 seconds escalate.** It lands with 1.4 s of shivering (relief), then the first aggressive lunge, wide of the bus: the lesson. With 15 to 10 s left it is mostly restless, never violent. 10 to 5: aggressive more often, the odd violent one. 5 to 0: dangerous lunges come as often as the breathers allow, more of them violent, the shiver is at its biggest and the line frays (flickers magenta). **It lashes out at whatever gets close.** Within 60 m of the ring its breathers shorten (by up to 60%) and its dangerous lunges come up to three times as readily: a quick bus meets a second lunge as it arrives (about 6 s after the hook, against 7 to 8 s for one hanging back). Never a violent one in the first act. Simulated, per player: about one dangerous lunge in the 10-to-5 act and one and a half in the last five seconds, which is near the ceiling the warnings and breathers allow, so the last act escalates mostly by making more of them violent.

**Fair, by rule.** At least 0.9 s of warning, always. A breather between dangerous lunges (0.6 to 2 s by act, longer for Pete, shorter close to the ring). Nothing is aimed at a bus that has just been hit, is in the air, has a satellite twister within 34 m, or has just set DOROTHY down: it lunges away, and one already coming is pulled short (eased, never cut) of the bus. Once DOROTHY is away and on the kill shot it only shivers. The steering camera aims at the anchor, not the funnel. The bus is hit by the funnel's wall (plus 3 m) as before, once per contact (1.1 s of immunity and a throw), never in the 1.2 s after DOROTHY goes down.

| Storm | On the line |
|---|---|
| **Skinny Pete** | The teacher: the smallest lunges (9 m, 17 m), the longest warnings, the longest breathers, the fewest dangerous lunges. |
| **Big Agnes** | The most storm moving the furthest (14 m, 30 m), and the biggest shiver. Park carefully. |
| **The Sisters** | The angriest: most often, shortest breathers. Her satellites circle the anchor, not the lunging funnel, and the funnel will not lunge at a bus a satellite is already on. |

The line's seed is chosen per fight (`G.tetherSeed` replays one). The tests are `node --test tests/*.test.mjs` (the movement on its own) and `node tests/e2e.mjs` (the finale in a browser, every storm). They prove the rules hold; they do not prove the Sisters feel fair. That needs a person with a phone.

### Seats and how you change them

| | |
|---|---|
| **Scripted** | Crossing into the danger zone puts you on your own gun. A band shot off puts you back at the wheel. The storm weakened puts you on Winch's harpoon truck, the hook puts you at the wheel of Doc's bus, a critical core puts you on Sparks' rocket truck. Miss a window and you are back at your own wheel. |
| **Manual** | GUNS (the action button during a chase) takes the turret anywhere, and the autodrive closes the range for you, slower than you would. DRIVE gives the wheel back; it stays yours for at least four seconds, and until you leave the zone and come back in. |
| **Why** | Every seat change the game makes for you says why on the coach line, in green, for 1.8 s: IN RANGE: YOU SHOOT, IT DRIVES, then TAP DRIVE TO STEER IT YOURSELF (F on a keyboard). TORN OPEN: YOUR WHEEL, OUTRUN IT. WEAKENED: WINCH'S HARPOON IS UP. HOOKED: DOC'S BUS, YOU DRIVE. CORE CRITICAL: SPARKS' ROCKET. MISSED IT: YOUR WHEEL, CLOSE IN. THE LINE WENT: YOUR WHEEL AGAIN. Being put on the gun is an offer with the way back printed on it, not the wheel taken away (question 4). |
| **Never on top of a threat** | The automatic swing to the gun waits while you are steering out from under something (a piece coming down where you will be, or a crosswind that has been called), at most 2.5 s. After any seat change the storm holds its next throw for 0.8 s: the swing and the input guard are never a window to hit you in. |
| **The swing** | 0.3 s to your own gun, 0.45 s across to another vehicle, measured from the truck so the world never stops moving. The plate that shows your speed shows whose seat it is instead (WINCH · HARPOON TRUCK), and its owner says a line. No cut, no fade, no loading. Cuts are kept for the two cinematics. Calm mode shortens it to 0.1 s. |
| **The cinematics** | The DOROTHY ride and the kill-shot camera play in full the first time. Once each has been watched to the end (remembered in the save), a tap or Space skips it to the outcome: the core goes critical and Sparks' launcher comes up, or the rocket lands. A skip runs the same ending as the full shot, so the cut and the swing after it are the same, calm mode included. The tap that starts a cinematic (DEPLOY, FIRE) never skips it: only a tap once it is a third of a second old counts. The coach line says TAP TO SKIP only when it can. |
| **Nothing carries over** | Every finger and key held through a change is dropped, and the new seat ignores input for a third of a second: the thumb that pressed GUNS does not fire, the thumb that was aiming does not steer. |

### Autodrive

It holds the truck at 70% of the danger zone's radius: straight at the storm when it is far, alongside it at range, wide and off the throttle when it is close. It merges onto a road that runs its way, steers round buildings, trees, wrecks and satellite twisters, backs out if it is wedged, and never uses more than 92% of top speed or the boost. It does not dodge what the storm throws. That is the gunner's job, or a reason to take the wheel.

The storm is a little kinder to a truck that cannot weave: it throws about 30% less often, a debris field is the two pieces that would have hit rather than four with a gap, and its lightning trails a truck at speed. In exchange the crew's shotgun reloads 60% slower.

On the gun there is no dodging at all, and the truck holds a steady line at 92% of its top speed, so a throw aimed at it always arrives: measured on the live 2.10 build, every attack on the turret was on target, one every three seconds from Big Agnes, against a shell that comes round every 6.4. So the rules there are different (2.11):

- **One piece at you, never twice running.** On the gun an attack throws at most one piece that will hit, and the attack after one that was aimed is thrown beside the truck: 12 to 16 m wide for a bale, 16 to 21 for a tractor. A debris field is the armour coming down beside you and one small piece: at you, or beside you on the other side. So armour is aimed at a truck on the gun only as the single INCOMING tractor or car, the throw a rocket is for. The sky stays as busy as it was; half of it is yours to ignore, and the ring (section 4) says which half. A piece thrown beside you is not a near miss: there was nothing to dodge.
- **The crew's shell is kept for a piece that will hit.** At the wheel they blast whatever comes close. On the gun, where the shell is slow, they let a wide one land.
- **Longer in the air.** 0.3 s more (`FEEL.gunnerAir`): 1.85 s for a bale, 2.2 s for a tractor (less on a rematch, never under the 0.9 s floor).
- **A breather after a hit.** The storm holds its next throw for at least 4 s (`FEEL.gunnerMercy`): one hit is a lesson, three before the sights have come round is a wreck you watched.
- **The autodrive's own mistakes are free.** If it clips a barn you lose speed, not hull.

What that leaves is the job the seat is for: shoot down the ringed piece, or let the crew's shell take it and work the seam. As the storm loses bands it throws faster than the shell reloads, and a gunner who never defends is in trouble by the third.

Miss the harpoon window and the storm recovers 40% of its strength; let the line go before the kill shot and it recovers 50%. A mistake costs seconds, never the fight.

### The first 60 seconds

Measured, not simulated on paper: `node tests/firstminute.mjs` plays the opening of every storm in a browser. The driver follows the coach line (steers at the storm, boosts when told, never dodges); the gunner is the test aimer at two skills, *sharp* (on the seam) and *sloppy* (the sights wander, the trigger is let go a third of the time); three seeds each. Medians, Skinny Pete / Big Agnes / The Sisters, seconds into the mission:

| Brief asked for | Where it should land | 2.6, measured | 2.7, measured |
|---|---|---|---|
| Immediate high-speed pursuit | 0 | 0: rolling start at 90 mph | the same |
| A clearly visible super tornado | 0 | 330 m ahead, 310 m tall | the same (Agnes 430 m) |
| A satisfying boost | 0 to 3 | 0.07 / 0.07 / 0.07 | 0.07 / 0.4 / 0.2 |
| A dramatic environmental hazard: first wreckage | 3 to 7 | 3.2 / 3.1 / 6.0, worst 20.8 (41 in another run) | 3.2 / 4.7 / 3.2, worst 4.75 |
| A near miss or recoverable mistake | 4 to 20 | 26 / 8.2 / 9.3, and none at all in a minute in some runs | 4.4 / 6.0 / 4.3, worst 6.0: the ranging shot |
| A meaningful combat action: into the zone, on the gun | 5 to 7 | 5.7 / **2.2** / 5.9 | 5.9 / 5.3 / 5.9 |
| A storm reaction that changes the chase: first band shot off | 19 to 23 | sharp 17.2 / 15.5 / 16.1, sloppy 29.1 / 20.3 / 25.2 | sharp 15.5 / 19.8 / 16.3, sloppy 32.4 / 26.9 / 28.3 |
| Callouts that were never readable (up less than 0.6 s) | none | 2 to 11 a minute | none |

(The 2.6 and 2.7 columns were measured before the test clock was corrected in 2.11 (section 10): the beat times stand, since they are the mission's own clock; what those runs under-counted was wreckage landing on the truck.)

What was late or stacked, and what changed (2.7):

- **Agnes put you on the gun at 2.2 s.** Every storm started 330 m ahead, and her zone is 240 m: two seconds of chase. She starts 430 m out (`STORMS[].lead`).
- **The first wreckage could take 20 to 40 seconds**, when the first attacks rolled lightning and crosswind. The first throw is now the ranging shot (section 7), and the storm never makes two attacks in a row that throw nothing.
- **The near miss was luck**, and against a sharp gunner it barely happened, because everything was shot down. The ranging shot makes it the first lesson, at about 4.4 s.
- **Callouts overwrote each other**: BAND SHOT OFF was replaced by GET CLEAR in the same frame, every band of every fight; a CROSSWIND warning was cut 0.01 s later by GUNS UP, and the crosswind then hit a truck the player had just been taken off. Callouts are ranked and queued (section 5); the automatic swing to the gun waits out a called crosswind or a piece about to land on you; the storm holds its throw for 0.8 s after any seat change.
- **Not fixed, on purpose: the first band for a sloppy gunner** (27 to 32 s, against 19 to 23). It is aim: the same storm falls in 15 to 20 s to a gunner on the seam. Shortening the band would make it fall in 13 to a good one, and the fight lengths in this section were left as they were. Whether a real thumb lands nearer the sharp or the sloppy line is question 4.

### After the fight: the grade

The results screen reads the fight back in six numbers, the ones a grade is made of, and gives it a letter. Destroying the storm earns one; a wreck does not. (Since 2.40 the first and heaviest is the damage the hunt prevented: see *The living tornado*. The weights below are 2.40's; the earlier ones are in brackets.)

| Part | Weight | Full marks | Nothing |
|---|---|---|---|
| Damage prevented | 40% (new in 2.40) | 90% of what it would have done unopposed | 20% |
| Time | 15% (35%) | at par (2.50: Pete 72 s, Agnes 90, the Sisters 108, Old Midnight 79, the sharp gunner's median going in under its arms; 2.49: Pete 101 s, Agnes 111, the Sisters 130, Old Midnight 98, the sharp gunner's median over the re-ordered fight; 2.44: Pete 117 s, Agnes 164, the Sisters 176, Old Midnight 156, the sharp gunner's median in whole five-phase fights with the short first chase; 2.41: Pete 68 s, Agnes 100, the Sisters 120, Old Midnight 95, with the pursuit; until 2.41 45, 78, 80, 76): Pete 45 s, Agnes 78 s, the Sisters 80 s, a clean fight by a gunner who never misses (40, 72 and 75 until 2.11) | 3 times par (2.2 until 2.11) |
| Hull left | 15% (25%) | all of it | none |
| Accuracy | 10% (15%) | 85% of turret rounds on something you can hurt | 20% (30% until 2.11) |
| Critical hits | 12% (15%) | a share of turret rounds: half of them, the Sisters 45% (2.50: from fights at the wheel); until 2.50 Pete 90% (55% until 2.28, when his heart was too small for a thumb), Agnes 85%, the Sisters 60%, Old Midnight 90% critical (a count until 2.13, Pete 170, Agnes 360, the Sisters 275, which a faster gun ran up for the same aim) | none |
| Near misses | 8% (10%) | 5 (8 until 2.11) | none |

S from 90, A from 75, B from 55, C from 25, D below (B from 60 and C from 45 until 2.11). The best letter per storm is kept, and the screen says NEW BEST when you beat it. Under the letter, one line says what would have raised it, in your own units, choosing the change that is the smallest share of what that part still had to give: *6% more crits for A*, *9 s faster for A*, *14 more hull for A*. When no one thing can do it, the two biggest levers together: *30 more hull and 7 s faster for S*. Doing exactly what the line says does reach the letter: `tests/progress.test.mjs` checks it across 216 fights.

**Recalibrated in 2.11, from fights that were played.** Three first wins of Skinny Pete were played on the live 2.10 build through real input (touch on a phone-sized screen in both orientations, arrow keys on a desktop): 68 to 112 s, 12 to 52 hull left, 35 to 71% accuracy. They graded C, D and D. A first win is the moment the game most needs to say *again*, and D says *you were bad at this*. Two things were wrong. The bottom of the scale was a cliff: time scored nothing from 2.2 times par, accuracy nothing under 30%, C needed 45. And the top was out of reach: par and the near-miss target had been measured on a test clock that ran thrown wreckage ahead of the truck (section 10), so no played fight came near them. Time now runs out at three times par and accuracy at 20%, B and C start lower, par is what a clean never-miss fight takes on the corrected clock, and five near misses are full marks (a near miss is a dodge at the wheel, and most of a fight is on the gun). The same three first wins grade B, B and C.

Calibrated by `node tests/fullfight.mjs`: whole fights played by the test aimer with a driver who never dodges, at three skills. *Sharp* never leaves the seam. *Thumb* is fitted to the real-input phone fights: sights 3.5 degrees off what they track, 0.4 s to swing onto a new target, off the trigger some of the time, rockets for armour; it holds about 70% accuracy, as the phone fights did. *Novice* is rougher (5 degrees, 0.5 s) and never touches the rockets. All three leave the seam only for a piece that is ringed. Four fights each, on the corrected clock:

| | Skinny Pete | Big Agnes | The Sisters |
|---|---|---|---|
| **2.10, thumb** | won 4 of 4, 52 hull left, grades D C D D | lost all 4, in 59 to 90 s | lost all 4 |
| **2.10, novice** | won 3 of 4, 28 hull left | lost all 4, in 26 to 53 s | lost all 4 |
| **2.11, sharp** | 4 of 4, 46 s, hull 100: S or A | 4 of 4, 76 s, hull 100: S or A | 4 of 4, 79 s, hull 100: S or A |
| **2.11, thumb** | 4 of 4, 78 s, hull 100: A or B | 4 of 4, 113 s, hull 76: A or B | 3 of 4, 110 s, hull 100: A |
| **2.11, novice** | 4 of 4, 104 s, hull 72: B or C | 4 of 4, 113 s, hull 60: B | 3 of 4, 144 s, hull 48: B or C |

(Medians of the fights won. Hull is what was left.) The second storm was a wall on 2.10 for anyone but a gunner who never missed, which is what the played fights had said and the suites had not. It is now a fight that costs hull, and the third can still be lost. What a person's thumb does with the ring is question 3.

### The Daily Storm

One storm a day, the same for everyone. The day is the date in America/Denver; its seed picks the storm and seeds a stream for each kind of decision the fight makes: the jukes, the attacks (what is thrown, how wide, how often), the hail, the lightning, the line (the tether's seed). Each stream is drawn only at its own events, so the sequence is the same whatever your frame rate, rig or calm setting; the hail and the lightning have separate streams because calm mode spaces the lightning out. Your rig, crew and upgrades are your own.

- **One scored attempt a day.** Starting it spends it. Restarting it from the pause menu (it reads *Restart as practice*) or quitting (*Quit: run is spent*) ends it; only one played to the end, won or wrecked, counts toward the streak.
- **Unlimited practice** of the same storm after that, marked PRACTICE on the storm plate (DAILY for the scored run).
- **Share** puts a spoiler-free result on the system share sheet, or the clipboard where there is none: the storm, the grade and the time, and a row of squares per phase. 🚚 a square per band at the wheel (green no hull lost, amber some, magenta 25 or more), 🎯 a square per band on the gun (accuracy 75% and over, 45%, under), 🪝 a square per harpoon window (magenta a miss), 📡 per DOROTHY run (amber if the bus was hit, magenta if the line ran out), 🚀 per kill-shot window (green in the first half). No route, no seed, no link.
- **The streak** on the title counts consecutive Denver days with a scored run played to the end. It holds through the next day until that day is played, and breaks after a day missed.
- **Nothing leaves the device.** The result, the best grades and the streak live in the save; Share hands text to the player and nothing else.

The Daily Storm opens on the title once the first storm has been beaten, so nobody's first fight is The Sisters.

---

## Face to face (2.50)

**What was wrong.** A whole Skinny Pete fight was filmed on 2.49 at 390x664 with the HUD on. From the first harpoon to the finale, 23 s to 74 s of an 85-second fight, the tornado was outside the picture. The camera looked where the truck pointed, and to circle a storm a truck has to point across it. The face, the ten expressions, the arms, the wind-ups: the best work in the game played to nobody, and the main step of the hunt was holding a button while driving through empty grass.

**The idea.** Chase, then duel. While it runs you are a racer behind it. Once your line is in it, you and it are face to face until one of you is finished. The chase, the turret, DOROTHY and the rocket are as they were.

| | Until 2.49 | Now | Where |
|---|---|---|---|
| **The camera** (steps 2 and 3) | Behind the truck, wherever it pointed | Behind the truck as seen from the storm: its face high in the picture, the truck low, the ground between them. It backs off as you close in, so its face stays on the screen | `frameDuel` in `src/duel.js`, `DUEL` in `src/config.js` |
| **The wheel** (steps 2 and 3) | Left and right turned the truck, which is nonsense once the camera is not behind it | The stick, WASD or the arrows point where the truck should go on the screen. Nothing pushed: it rolls on straight. The other way at speed: it does the handbrake turn itself | `toTruck` in `src/duel.js`, used by `axes()` in `src/input.js` |
| **Its reach** | A ring to stay out of. Standing off was the best way to play, and nothing you did but holding FIRE mattered | The ring is a traffic light. Amber: stand off. Green: it is open, go in; inside, 85% of rounds that land are critical instead of 25%. Magenta: you are in its reach and it is not open | `goIn` in `src/combat.js`, `FEEL.diveCrit`, `FEEL.diveLast` |
| **The debris wall** | Came from behind you, unseen | You see it roll out of the storm at your back | the same camera |
| **What is said** | "IT IS OPEN" by the coach line, the button and a callout at once | The ring, the button and the line. The callout is gone; the ping stays | |
| **The HUD** (steps 2 and 3) | Over its face and over the truck | Upright, the vehicles are a column on the right edge. On its side and on a desktop, the storm's plate moves left and the coach line runs along the foot like a subtitle | the 2.50 block in `ui/styles.css` |
| **What is in the way** | A silo or a shop in front of the truck hid it | It thins out round the truck, as things against the lens always have | `seeThrough` in `src/world.js` |
| **The crew** | One line each for being hit, said up to five times a fight | Three each, in order, and one for the first time you go in under its arms in each band | `CREW` in `src/config.js` |

The camera and the wheel come in together, with one line that says so (*NOW PUSH WHERE YOU WANT TO GO · UP IS AT IT*), once per save. Skinny Pete's lesson teaches the ring's colours.

**What it is worth.** Standing off still wins. Going in is faster, and an ordinary thumb pays for it in hull. The same three scripted players on the same seeds, three fights each (`DRIVERS=chase,dive node tests/fullfight.mjs`), medians of the fights won, standing off / going in:

| | Skinny Pete | Big Agnes | The Sisters | Old Midnight |
|---|---|---|---|---|
| **sharp** | 75 / 72 s, hull 96 / 92 | 104 / 90 s, 42 / 92 | 125 / 108 s, 70 / 58 | 89 / 79 s, 62 / 62 |
| **thumb** | 105 / 82 s, 87 / 60 | 127 / 116 s, 78 / 42 | 142 / 130 s, 70 / 64 | 128 / 99 s, 60 / 62 |
| **novice** | 110 / 100 s, 100 / 70 | 158 / 145 s, 30 / 56 | 164 / 143 s, 48 / 4 | 147 / 120 s, 52 / 80 |

69 of 72 won (standing off lost two, going in lost one). Until 2.50 there was nothing to choose. The grade was measured again from these: par is the sharp gunner's time going in, and full marks for critical hits are a share a driver can reach (it had asked for a turret gunner's). These are scripts, not people: no person has played it yet, and what to ask one is in the questions at the end.

### What the ring and the picture promise (2.51)

Three things were left weak in 2.50, and each turned out to be something other than what it had been called.

| It was called | What it was | Now | Where |
|---|---|---|---|
| **The tallest storm's face is close to the top edge on a phone on its side** | At 95 m Big Agnes's eyes were off the top altogether, and upright they were behind the plates. The camera framed the middle of the funnel; her face is on the side of it nearest you, some 70 m closer, so it stands far higher in the picture. The test measured the same wrong point, and passed | The camera frames her brows where they are drawn. Close in it gives ground three ways at once and only as far as it needs: back, down toward the grass, and the truck lower in the picture. On its side, the storm's plate stands under the speed on every phone | `frameDuel` in `src/duel.js`, `DUEL.upLow`, `truckLowest`, `faceTop` |
| **Buildings can still hide your truck** | They hardly did. Its own arm did, lying across the ground in front of you after a slam, just as the ring turned green; so did the dirt at its foot, a crew truck now and then, and upright the TURRET button | All of them thin out in front of the truck by one rule. TURRET heads the vehicles' column | `SEEN` in `src/sky.js`; `src/creature.js`, `src/tornado.js`, `src/convoy.js` |
| **A novice who goes in on The Sisters barely lives** | Green said go in, and her small twisters circle exactly there. And a slam led a truck that was leaving out to 182 m, past a ring drawn at 171 (every storm) | While she is open her sisters are down with her: they stop, thin, their rings go out and they cannot hurt you. The rings fade back in 0.9 s before they can. Nothing its arms bring down lands past its ring | `satsTick`, `within` in `src/combat.js` |

No damage, strength or timing was changed. The Sisters, going in, the same eight seeds before and after: a novice 8 of 8 won with a median hull of 24, now 8 of 8 with 50 (the worst 2, now 12); a thumb 6 of 8, now 8 of 8. How much of the truck the picture shows through a fight: 92 to 93% before, 97% now, and it is never more than half hidden.

## The hunt in five steps (2.49)

The report, from a person playing it: *not clear what I'm supposed to be doing*. And what they wanted: a storm that runs as fast as you, slowed by its own destruction; vehicles you switch between yourself; and an order that makes sense to say out loud: chase it and harpoon it with one, hold it with two, it goes wild, shoot it from another, then DOROTHY, then the rocket. Each complaint had a cause:

| It was | Now |
|---|---|
| The harpoon, the thing you catch a storm with, came third, after the guns | It is how you catch it: step 1 ends with it |
| "Run it down" was a hidden number (its wind) draining while you were near | A distance you can see: a ring on the ground, metres on the button, HARPOON lit when you are in it |
| It ran at its own speed, well under yours, and a chase was a wait | It runs at yours (below) |
| The game put you in other vehicles, when it chose | You switch, when you choose, and it never does it for you |
| The line under the storm shared itself between lessons, seat reasons and hints, at 13 px with no plate | One instruction, always the next thing to do, a size up on its own plate; the button and the vehicle it means light up with it |

**The race** (`RACE` in `src/config.js`). Fresh, every storm's pace is your truck's top speed where you are driving it (a field's in a field, a road's on a road), times its own `pace`: 1.10 for Pete and Agnes, 1.12 for the Sisters, 1.16 for Midnight. So flat out behind it you lose ground. What closes the gap:

- **What it tears up.** A house costs it 24% of its speed, a church, a tower or an elevator 45%, up to 62%; it lasts 1.3 s and wears off over the next few. The plate's mph turns green, and IT SLOWED! says it once.
- **Boost**, the inside of its corners, a road when it is in the field, and getting in front of the turn it has painted (CUT IT OFF: 30%).
- **Time.** After 40 s of a chase it wears down, to 84% by 95 s, and more than 480 m ahead it looks back and waits: it can always be caught.

**The two lines.** The first goes in from anywhere inside the ring (72% of the zone). It drags the truck that holds it at half its running speed, and the line lasts 34 s (Winch's perk and upgrades add to it). The second has to come from the far side, 100 degrees round or more: a green beacon stands there. Pete lets you; the others swat a harpoon fired into their guard, so wait for the arm to drop. Line gone, it runs again with some of its wind back.

**Held, it is worse.** Your rig's line goes to a stake so the rig is free. It attacks from 1.15 times as often at full strength to 2.1 times at the end, thrashing on the lines, and storms with three bands snap Winch's after the first one tears.

**The vehicles.** Four chips beside the pad (above it upright), or keys 1 to 4: Rig, Winch, Doc, Sparks. Amber is the one you are in, green is the one this step needs, a red dot marks one holding a line. When you are in the wrong one the big button is the switch, so one thumb can play the whole hunt. They share one hull. The one you leave keeps up on its own. The clocks on DOROTHY and the rocket run only while you are in the seat for them. You cannot switch in mid-shot, in its grip, with DOROTHY on the ground or in a cinematic.

**Found on the way.** A second line landing in the middle of a swipe left the swipe unfinished and the storm never attacked again for the rest of the band; it ends with the line now. DOROTHY's gauge drew its green zone outside its own bar (a style meant for the storm's plate reached it): anyone deploying on the green was aiming at a target drawn in the wrong place. Agnes's foot leans off DOROTHY's ring, and a bus driven straight at her was hurt before it could set her down: touching the foot now counts, unless she is already lunging at you (a windup is still only a warning). Both lines were first tied on the heart itself, across the thing you aim at: they are tied under it.

## Black on a phone (2.48.1)

A picture from an iPhone: beside Big Agnes, a black wall across the whole screen with a white glare round it, hiding the truck. It was
the bottom row of the funnel's dirt, and it had been there since 2.47. To light the funnel, its shader asks for the wall's lean, from the
radius a little above and a little below each ring; at the foot, a little below is under the ground, and `pow(-0.02, 0.75)` is
undefined in GLSL. The machine every test here runs on answers with a number. An iPhone's GPU answers NaN, which is drawn black, and the
film's bloom took it for a light. The storm's face squared a negative the same way.

- The foot, and the face, no longer ask. `tests/shader.test.mjs` (in CI) fails on any `pow()` whose base is not visibly safe.
- Edges: with four samples a pixel (2.47), what a corner carries can be read outside its triangle. A road, a crop or a tree seen edge on
  came out up to 65,504 bright for a pixel: black specks in the grass, black slivers of road on the horizon. The game's shaders, and
  three.js's own (`src/film.js`), now read it inside (`centroid`), and hold a colour to what a colour can be.
- The bloom ignores what is not a number, so nothing like it can glow again.
- The trucks' dust had red, green and blue specks in it: its soft dot was drawn on a canvas, which loses the colour of what is nearly
  clear. It is written out as bytes now.
- `node tests/strict.mjs` makes the test machine as strict as a phone: `pow`, `sqrt`, `log` and `normalize` give NaN wherever the language
  does not say what they are, in every shader, and no pixel of the picture may be NaN, infinite or brighter than 64. On 2.48 it fails in
  every fight scene it was run on and draws the same black wall; run it after any change to a shader.

## Coming apart, for good (2.48)

Until now a barn left the ground whole and flew off like a balloon, and nothing showed where it had stood. The storm's appetite is its character and the hunt is scored on what it destroys, so destruction is what this version works on. No tuning number changed.

| | What changed | Where |
|---|---|---|
| **Buildings** | The seven big ones (barn, house, shop, church, silo, water tower, elevator) come apart along their own lines: it leans and groans, the roof goes, the walls peel off and ride round the funnel, what is left topples. The model's own triangles are sorted into six pieces, one draw a building; eight at once, three on the low tier | `src/wreck.js` |
| **Ruins** | Each leaves its footings, stubs of wall and rubble, with a chimney, a door frame or a stand of posts still up. Driving over one throws bits and costs nothing; what still stands goes over. All of them share one buffer and one draw, and the oldest makes way when it is full | `src/wreck.js` |
| **The track** | Torn, turned earth where the foot has been, over fields and roads, and the crops flat in it. It lasts the fight. Full tier only | `src/scar.js`, `src/world.js`, `src/crops.js` |
| **What it throws** | The tractor, pickup, barn door and road sign are modelled instead of being a few boxes | `src/fx.js` |
| **Sound** | Timber, brick, tin and steel each groan, tear, crash and land in their own voice (the church's bell goes with it), from the side it happened on, quieter and duller with distance | `src/audio.js` |
| **Its face** | It looks pleased with itself after a critical site, or more than one building at a time | `src/combat.js` |
| **The forecast** | Driving in to cut it off, the magenta arrow and beam no longer cover the screen: each piece thins and lies down as the camera nears it | `src/chase.js` |

**Code that had never run.** Four statements sat behind a comment on their own line, the fault of 2.29 and 2.47 again: the TURNED AWAY! burst and its ping, the pruning of spent shells, the throttle in `?bench` (its truck stood still; **its numbers from before 2.48 are not comparable**), and a surge speed of 1.35 times, which is deleted and not switched on, because every fight since has been balanced without it. `tests/wreck.test.mjs` now fails on any statement hidden this way.

**Three small faults on the way.** It feeds, and heals a sliver, between two of your hits, so it could cross the same threshold twice: Agnes grabbed a truck and 0.2 s later grabbed it again. A threshold now fires once until the storm has healed 5% of the band. And it no longer announces a grab on a truck at the wheel that is already out of its reach. CLEAN ESCAPE, the word for beating the falling elevator, could wait behind two warnings until it was dropped as old news; it now always shows.

**Is it as hard as it was?** The scripted players' fights, 28 on each version, the same seeds: 27 won on 2.47 and 26 on 2.48 (Pete and the Sisters eight each at the `thumb` skill, the rest two each). Over Pete's and the Sisters' sixteen, 93 hits taken before and 101 after; median hull on Pete 60 before and 72 after, on the Sisters 42 and 28. That is no difference that sixteen fights can show. These were played before the two fixes just above.

**Sculta, evaluated.** Sculta is a code-first solid modeller (its files are text and it runs from the command line). It earned its place for the wreckage and the ruins: closed, hard-edged solids of a few hundred triangles, quick to change. It did not replace the trucks and convoy: the Blender kit gives them shaped sheet metal, five material classes and moving parts, and they are better models. Nor the standing buildings, which carry shutters, signs and siding built to their collision sizes, and which now supply their own broken pieces. Sculta is not in the repository and the game does not load it: `export.mjs` fetches a pinned version, and writes `assets/models/wreckage.json` with occlusion baked into the colours.

**What it costs.** The budgets in `src/config.js` are unchanged and met (`tests/perf.mjs`): a mean of 236 draw calls (250 allowed) and 358k triangles (450k), with 1.28 translucent layers over the storm's base (1.3). With a town coming down round Big Agnes the worst frame was 285 calls and 389k triangles (320 and 600k). Every building is sorted into its pieces while the game loads, so the first one to go is no hitch. The new models add 80 KB to the download.

**What the tests now allow.** `tests/firstminute.mjs` holds single fights to limits that a driver hit by wreckage at the wrong moment can miss, on 2.47 too (one fight in 48). One of a storm's twelve may now be late into gun range (10 s for 5) and one may take 45 s to run down (for 42); the medians are held as before. `tests/storm.mjs` parks the truck for the telegraphs, on the ground their floors were set on, now that the bench's truck drives: the night ring reads 3.82 to 1 there, as in 2.47.

Not measured: a real iPhone. `?bench` on one is the check to make.

## The picture (2.47)

A visual pass over the whole game: the same art direction (Storm Footage), the same mechanics, tuning, saves and signals. No rule, number or timing in `src/config.js` or `src/combat.js` changed.

| | What changed | Where |
|---|---|---|
| **The sky** | A supercell instead of a grey ceiling: lumps lit from under by the low sun, bands drawn round the funnel and turning with it, an evening gap along the horizon with rain hanging in it. Each storm has its own light (`MOODS`): Pete's clear evening, Agnes' green hail core, the Sisters' red dusk, Old Midnight's moonlight | `src/sky.js` |
| **The light** | The sun stands about 40 degrees to one side of the storm and follows slowly, so everything has a lit side and a dark one. It casts shadows within 46 m of the truck (one 1024 map). Sun patches drift over the fields | `src/sky.js`, `src/world.js` |
| **The storm** | The funnel is a solid body with ridges winding up it, a torn edge and a sunlit flank; the arms are lit ropes of dust; what it carries is planks, tin, clods and laths instead of squares. The heart and telegraphs keep their magenta, which now belongs to nothing else (the tail lamps were the same pink, and are red) | `src/tornado.js`, `src/creature.js`, `src/rig.js` |
| **The ground** | Leafy crowns with the sun through them, tapered stalks with ears, ploughed earth that reads as earth, chunks and dust that no longer show their quads | `src/world.js`, `src/crops.js`, `src/fx.js` |
| **The film** | The full tier renders in half float with a soft bloom, and the grade has colour in it: teal shadows, amber highlights, less grain. Devices without float targets keep the plain grade | `src/film.js` |
| **The interface** | Plates taper into the picture; what a plate has to say is a lit edge. The thumb buttons are dials whose ring is the charge. Headquarters shows the storms (`ui/storms/`, taken in the game), the rigs (their real models) and the crew, with the live storm behind. On the title the storm stands beside the name instead of behind it. The grade is stamped | `ui/styles.css`, `src/ui.js`, `src/hud.js` |

**Two old faults found on the way.** In `Sky.update`, an inline comment had swallowed the code after it on two lines since 2.26: the gold light of 2.15 never came on, and the rain's box stayed at the middle of the map instead of following the camera. `tests/light.test.mjs` holds both.

**What it costs.** The budget in `src/config.js` is unchanged and still met. `tests/perf.mjs`, before and after:

| | 2.46 | 2.47 | Budget |
|---|---|---|---|
| Draw calls, mean of five scenes | 209 | 238 | 250 |
| Triangles, mean | 282k | 356k | 450k |
| Translucent layers over the storm's base | 1.13 | 1.2 | 1.3 |
| Low tier, plain driving (software renderer) | 44 to 48 fps | 42 to 46 fps | |

**Readability** (`READ=1 node tests/storm.mjs`, every measure at or above its floor): the hearts read 3.83 (Pete), 5.56 (Agnes), 4.05 (the Sisters) and 10.16 (Old Midnight) to 1 against the funnel round them; the telegraph's ring 1.27 by day and 3.82 at night. The first cut of the grade lifted the night ground and took the night ring to 3.26, under its 3.77 floor; the film's blacks now go down at night (`uNight` in `src/film.js`).

The low tier has no shadows, bloom, leaf or lump detail. On the full tier the shadows fade out, and stop being drawn, once the governor has given up distant detail below 0.6; only chunks with something near the truck, and only a vehicle's large parts, are drawn into the map. **Not measured: a real iPhone.** `?bench` on one is the check to make.

## The gun scene, on the gun (2.45, in development)

Nothing a player sees or plays changed. `?bench`'s fifth scene, *On the gun*, is measured from the turret again, and the storm is re-measured on 2.45 as the baseline Phase 5 starts from.

**What was wrong.** Since 2.42 (`4e6527c`) the turret waits for the run-down (`RUN IT DOWN FIRST`). The gun scene asked for the turret at the start of the chase, was refused, and played from the wheel. So from 2.42 to 2.44 every on-the-gun measurement was taken from the chase camera:
- `?bench`'s gun scene. No phone was run on it: the last iPhone run is 2.39's, before the rule, so no phone figure is affected.
- `tests/perf.mjs`'s gun scene (its draw calls and triangles, and the five-scene means, the 2.42 creature's figure among them).
- `tests/storm.mjs`'s *on the gun* rows, and every heart reading (the hearts are measured on the gun).

Unaffected: the other four scenes, the layers over the storm's base that `tests/perf.mjs` holds (the storm scene), the telegraphs (open country), and every gameplay test.

**Fix.** `Mission.runItDown` is the run-down on its own; the fight calls it exactly as before (`chaseDown`). The gun scene spends the storm's wind, runs it down and then takes the turret, as a fight does. `src/bench.js` `gunView` says whether the picture is the turret's, not only whether the turret is on: the camera at the gunner's eye (not behind the truck), looking down the gun's own line, the weapon drawn. `tests/perf.mjs` and `tests/storm.mjs` fail if any gun measurement is not, and `tests/storm.mjs` also counts the weapon's own pixels in the finished picture (drawn with it and without it).

**Verified on the gun.** In every gun measurement: the camera 0.000 to 0.002 m from the gunner's eye across the ground and at most 0.063 m in height (the chase camera stands 18.8 m off), 0.00 to 0.34 degrees off the gun's line, the weapon drawn, and 2.7 to 4.3% of the picture's pixels its own, all of them in the lower half. As played, the gun scene is on the turret at 6 of 6 samples. The real `?bench` page, as a phone runs it (here on the low tier, at speed), watched from outside with its own copy of the check and sampled through its gun scene: on 2.45 on the turret at 16 of 17 samples, the one other taken 0.1 s in, while the scene was being set up and before its measured window opens at 2.5 s (the camera then within 0.032 m of the gunner's eye across the ground and 0.37 m in height, the eye's height eased over the suspension as in play, and 0.00 to 0.34 degrees off the gun's line); on the 2.45 base at 0 of 16, the camera 18.8 to 20.3 m from where the gunner's eye would be and 91 degrees off the gun's line, the screenshots showing the chase camera behind the truck and RUN IT DOWN.

**Play unchanged.** On the original base (`ca02b8a`) and on this branch, `firstminute.mjs` and `fullfight.mjs` print byte-identical output (683/683 checks, run-down medians 32.8 and 39.44 s; 96 fights, 6/6). That is the harnesses' printed results; what `tests/repeat.mjs` checks is a sampled timeline, not every step. Unit 157/157, `e2e.mjs` 493/493, `layout.mjs` 346/346, `windbreaks.mjs` 16/16, `repeat.mjs` 10/10, `perf.mjs` passes.

**The full tier, on the gun** (`tests/perf.mjs`; the other four scenes are unchanged to the triangle):

| Gun scene | draw calls | triangles | trees (near) | five-scene mean |
|---|---|---|---|---|
| 2.42 to 2.44, from the wheel (2.45 base) | 238 | 310,510 | 57,928 (55) | 216 calls, 289k |
| 2.45, on the gun | 195 | 260,188 | 55,466 (37) | 207 calls, 279k |

**The storm on the gun, Big Agnes, portrait** (`tests/storm.mjs`; shares of the frame are this machine's software timing, so only runs of the same day compare):

| | 2.38, on the gun | 2.45 base, from the wheel | 2.45, on the gun |
|---|---|---|---|
| layers on screen | 1.37 | 0.54 | 1.47 |
| over the storm's base: mean, p95, deepest | 1.53, 3, 5 | 1.29, 2, 3 | 1.77, 3, 6 |
| wall cloud, on screen | 0.47 | 0.27 | 0.48 |
| funnel, on screen | 0.30 | 0.15 | 0.39 |
| skirt, on screen | 0.28 | 0.07 | 0.39 |
| creature's face, on screen | (none) | 0.01 | 0.05 |
| the whole storm's share of the frame | 13% | 8% | 17% |
| funnel, skirt, wall cloud | 5%, 5%, 4% | 3%, 2%, 2% | 7%, 7%, 4% |
| as played: on screen; over the base; deepest | 1.07 to 1.46; 1.41 to 2.08; 9 | 0.33 to 1.63; 1.21 to 3.72; 14 | 1.16 to 1.57; 1.44 to 2.04; 12 |

In landscape on the gun: 0.93 layers on screen, 1.31 over the base (p95 3, deepest 7), 13% of the frame (2.38: 0.74, 1.34, 11%). At the storm's edge, a scene this change does not touch, Agnes reads as in 2.38 (0.53 on screen and 1.29 over the base, against 0.53 and 1.31), and `BUDGET.layers`, held in that scene, passes at 1.16 and p95 2. The layer counts move between runs too: Skinny Pete's edge read 0.94 over the base on the 2.45 base and 1.25 on this branch, the same scene and code (the Sisters 1.36 and 1.51). So the gun's 1.77 over the base against 2.38's 1.53, one run each, does not say the gun scene is deeper than it was. `BUDGET.layers` does not hold the gun scene; that is not changed here.

**Readability: not repeatable run to run.** The heart and telegraph contrasts are single frames of a live scene that runs on the real clock with unseeded randomness, so one run can differ from the next by more than the margins the floors are about. Measured seven times on 2.45 and seven on 2.38 here, on the same day (`tests/storm.mjs` once and its readability part six times more, on two fresh pages) (minimum, median, maximum; the floor is step 0's single 2.38 reading):

| Contrast ratio | floor (step 0) | 2.38, 7 runs | 2.45 on the gun, 7 runs | 2.45 runs under the floor |
|---|---|---|---|---|
| heart, Skinny Pete | 1.98 | 1.10, 1.29, 2.22 | 2.21, 3.27, 3.96 | 0 of 7 |
| heart, Big Agnes | 2.86 | 1.90, 2.31, 3.09 | 2.02, 3.69, 4.57 | 2 of 7 |
| heart, the Sisters | 2.88 | 1.68, 2.42, 3.21 | 2.33, 3.17, 3.75 | 2 of 7 |
| heart, Old Midnight | 3.56 | 2.13, 3.09, 3.80 | 3.07, 8.36, 10.14 | 1 of 7 |
| telegraph by day, ring | 1.26 | 1.17, 1.27, 1.32 | 1.11, 1.17, 1.25 | 7 of 7 |
| telegraph by day, disc | 1.16 | 1.15, 1.19, 1.23 | 1.10, 1.12, 1.13 | 7 of 7 |
| telegraph at night, ring | 4.07 | 2.34, 2.88, 4.24 | 2.61, 3.36, 4.30 | 4 of 7 |
| telegraph at night, disc | 1.90 | 1.91, 2.00, 2.09 | 2.11, 2.16, 2.20 | 0 of 7 |

What this says, and what it does not:
1. *The floors were single readings.* 2.38 itself falls under its own heart floors in five or six of seven runs; step 0's figures were readings on the high side of their spread. No floor is changed here.
2. *The hearts on the gun read better on 2.45 than on 2.38,* by the median in every storm (Pete 3.27 against 1.29, Agnes 3.69 against 2.31, the Sisters 3.17 against 2.42, Old Midnight 8.36 against 3.09). The heart readings of 2.42 to 2.44 (1.0 to 1.5) were the chase camera's, not a loss.
3. *The day telegraph reads lower on 2.45 than on 2.38, and under both its floors in every run:* the ring a median of 1.17 against 1.27, the disc 1.12 against 1.19, the disc's ranges not even overlapping. That is a failure against the step 0 floors, and it is not this change's (the telegraphs are measured in open country, which nothing here touches): one run of 2.44 read 1.22 and 1.14 and one of the 2.45 base 1.21 and 1.12, so it is older than 2.45, but which release brought it is not established. Its cause is not found; it is reported, not adjusted.
4. *Night telegraphs and the night disc:* the ring's spread is as wide on 2.38 as on 2.45 (2.3 to 4.3), so it says nothing either way; the disc holds its floor in every run.

**Open gate failures (not waived).** (2.45, later: the measurement is repeatable now, and what it finds is in *Readability made repeatable (2.45)*.) Against the step 0 floors, which stand unchanged as the gates: (1) the day telegraph, ring and disc, under both floors in every 2.45 run; (2) the readability measurement itself is not repeatable, so no single run can pass or fail a floor. Neither is waived. Before Phase 5 step 1: the readability measurement made repeatable (the fixed clock and a seed, as `tests/repeat.mjs` uses since 2.45); the day telegraph's drop found, when and why, in its own change, without touching the telegraph to pass the measurement; and the floors kept as they are unless repeatable evidence is reviewed and a change approved.

## Readability made repeatable, and the day telegraph's drop found (2.45, in development)

**Why no two runs agreed.** `tests/storm.mjs` measured each heart and telegraph from one frame of a live scene, on the real clock, with Math.random unseeded. Three things moved in that frame from run to run:
1. *The telegraph ring pulses.* Its opacity runs from 0.4 to 1, 3.5 times a second, until it locks (`src/fx.js`). One frame caught a different point on that pulse each time. Over one pulse, the night ring on 2.45 runs from 2.67:1 to 4.49:1.
2. *The truck had driven onto the telegraph.* The telegraph is placed 26 m ahead of the truck, but the open-country scene's truck kept driving at about 12 m/s. By the time it was measured it was 1.9 m short of it, so the ring and disc were measured under its front wheels, through wheel dust that Math.random placed differently every run.
3. *The heart's glow is the game saying where you are.* It is 0.5 out of range, 0.85 in range (1.0 and 0.6 in 2.38) and 1.35 when the storm opens (since 2.42). It settles over half a second, and the gun throws sparks and flashes the veins over it on a hit. A frame took whichever state it caught: Old Midnight's heart read anywhere from 2.09:1 to 10:1.

**What changed (tests only; the game is unchanged).**
- Each readability scene is now a fresh fight on the fixed clock (`src/clock.js`, `G.fast`), with Math.random seeded.
- Each heart is measured in one named state (on the gun, inside its zone, guard up, glow settled), over 30 frames.
- Each telegraph is measured 26 m ahead of a stopped truck, on all 17 frames of one pulse.
- Every measure reports its minimum, mean and maximum.
- The step 0 floors, unchanged, are now checked by the test: the mean must be at or above its floor, and `storm.mjs` exits 1 when one is not. A mean because each floor was one frame of 2.38 taken at a moment nobody chose, and the mean is what such a frame shows on average. Until 2.45 nothing checked the floors.
- `READ=1` runs the readability part alone.

**Repeated runs** (three fresh browsers, 2.45; means, with each run's frame range):

| Measure | Floor | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|
| Heart, Skinny Pete | 1.98 | 2.30 (1.41–3.39) | 2.52 (1.52–3.68) | 2.30 (1.41–3.40) |
| Heart, Big Agnes | 2.86 | 4.13 | 4.36 | 4.33 |
| Heart, the Sisters | 2.88 | 4.44 | 4.34 | 4.49 |
| Heart, Old Midnight (night) | 3.56 | 8.34 | 8.15 | 8.29 |
| Telegraph by day, ring | 1.26 (1.03 since the re-baseline) | 1.06 | 1.06 | 1.06 |
| Telegraph by day, disc | 1.16 | 1.16 | 1.16 | 1.16 |
| Telegraph at night, ring | 4.07 (3.77 since the re-baseline) | 3.76 | 3.76 | 3.76 |
| Telegraph at night, disc | 1.90 | 3.10 | 3.10 | 3.10 |

These runs were taken before the storm was held in place (below); with it held, 2.45 reads day ring 1.03, night ring 3.80, discs 1.20 and 3.12. The telegraphs are identical run to run. The hearts still vary by up to a tenth. What carries over is not found; the game code has no real-time source left. A fourth run, the whole of `storm.mjs` (readability after sections 1 and 2 in the same page), read the same telegraphs to the hundredth and hearts of 2.50, 4.34, 4.04 and 8.29: what an earlier scene leaves behind moves the hearts a little more. Skinny Pete's spread across all four runs (2.30 to 2.52) is the one close to its margin (2.30 against 1.98); the Sisters' (4.04 to 4.49) is wider but far over theirs.

**The day telegraph's drop: not a change to the telegraph.** The same corrected measurement run on 2.38 (the build the floors came from) and on 2.45:

| Telegraph, truck stopped | 2.38 | 2.45 |
|---|---|---|
| Day ring, mean (at full strength) | 1.04 (1.12) | 1.06 (1.15) |
| Day disc | 1.17 | 1.16 |
| Night ring, mean (at full strength) | 3.77 (4.49) | 3.76 (4.44) |
| Night disc | 3.12 | 3.10 |

What was measured as a drop came from the truck and its dust over the telegraph, not the telegraph. It was there in 2.38 too:
- With the dust hidden and the truck still driving onto the telegraph, the day disc reads 1.26 on 2.45 and 1.30 on 2.38.
- The camera's steeper tilt since 2.42 is not it: put back to 2.38's, the numbers do not move, and the camera is in the same place on both builds.

The telegraph's colours, opacities and drawing are as they were.

**What the corrected measurement showed.**
- **Day ring: 1.06 against its floor of 1.26.** By day the ring reads by its colour (colour distance 141), not its brightness: pink on tan ground is about as bright as the ground. 2.38 read 1.04 the same way, so the floor of 1.26 was set from a frame that was mostly truck dust, and the ring itself never met it.
- **Night ring: 3.76 against its floor of 4.07.** The floor is the ring at the top of its pulse (it reads 4.44 there). Over the whole pulse it averages 3.76; 2.38 averages 3.77.

**The two ring floors, re-baselined (approved 2026-12-10).** The decision was to re-baseline both ring floors from 2.38, measured by the same method, and to keep the gates strict. The telegraph is not changed to meet a floor that came from a contaminated frame. Same method meant two more things:
1. *2.38 on the fixed clock.* Measured on its own real clock, 2.38 still varied a little (night ring 3.77 to 3.80 over four runs). With 2.45's fixed clock backported into a copy of 2.38 for the measurement only (`src/clock.js` and its call in `src/main.js`, the dust pool cleared, the ground's detail awaited), it reads the same every run.
2. *The same scene.* On that clock 2.38 read 3.78 at night and 2.45 read 3.76. Bisecting the merges between them put the step at 2.40 (PR #50, the living tornado): from then on the storm stood 465 m from the telegraph at the moment of measuring, not 418 m, and the ground round the telegraph at night read a shade lighter. The telegraph and its drawing did not change. The measurement now holds the storm 440 m ahead of the truck, on every build.

Measured that way, twice on each build, every number identical between runs:

| Mean over the pulse | 2.38 | 2.45 | Floor |
|---|---|---|---|
| Day ring | 1.03 | 1.03 | **1.03** (was 1.26) |
| Day disc | 1.20 | 1.20 | 1.16 (unchanged) |
| Night ring | 3.77 | 3.80 | **3.77** (was 4.07) |
| Night disc | 3.13 | 3.12 | 1.90 (unchanged) |

The new floors are 2.38's own values. 2.45 meets the day ring with nothing to spare and the night ring by 0.03; a step that lowers either fails. The day ring's brightness cue is on the visual polish list (*11. Roadmap*), to be judged in play.

**Also found: every heart dims at rest since 2.42.** On the same measurement, 2.38's resting hearts read 5.7 (Pete), 5.8 (Agnes), 6.9 (the Sisters) and 8.2 to 9.8 (Old Midnight). 2.45's read 2.3 to 2.5, 4.1 to 4.4, 4.3 to 4.5 and 8.2 to 8.3. 2.42 lowered the resting glow from 1.0 to 0.85 so that the 1.35 flare when it opens stands out. Every heart is above its floor. Skinny Pete's is the nearest, and some frames read 1.41.

## The fight says "keep firing" (2.45, in development)

In English *hold fire* means stop shooting. Until 2.45 the fight said it in six places and meant the opposite: the run-down call (RUN DOWN: HOLD FIRE), its coach line, the coach line outside the ring, the grab (IT HAS YOU: HOLD FIRE ON IT TO BREAK FREE), the first lesson's line, and the fire button's own label, HOLD, which it shows for most of the weaken phase (in a scripted Skinny Pete fight, at the wheel, from 31 s to 100 s it read HOLD whenever the storm was not open). A player who does what the words say stops shooting.

| Where | Until 2.45 | 2.45 |
|---|---|---|
| Run-down call | RUN DOWN: HOLD FIRE | RUN DOWN: OPEN FIRE |
| Run-down coach line | RUN DOWN: HOLD FIRE AND KEEP DRIVING | RUN DOWN: KEEP FIRING, KEEP DRIVING |
| Coach line, outside the ring (touch) | HOLD FIRE · OUTSIDE THE RING IT CAN ONLY THROW | KEEP FIRING · OUTSIDE THE RING IT CAN ONLY THROW |
| Grabbed, at the wheel | IT HAS YOU: HOLD FIRE ON IT TO BREAK FREE | IT HAS YOU: KEEP FIRING ON IT TO BREAK FREE |
| First lesson (touch) | HOLD FIRE · THE TURRET AIMS ITSELF | HOLD THE FIRE BUTTON · THE TURRET AIMS ITSELF |
| Fire button, in range, not open | HOLD | KEEP FIRING |

Only words changed; no timing, damage or threshold. tests/wording.test.mjs fails on any string in src/ that says HOLD FIRE, or HOLD alone (it fails on the 2.44 sources). The keyboard lines (HOLD SPACE TO FIRE) were already plain and are unchanged. The table at "The first 60 seconds" above records what 2.44 said and is left as it was.

## Repeatable simulations (2.45, in development)

Nothing a player sees or plays changed. The browser simulations (`tests/firstminute.mjs`, `tests/fullfight.mjs`) judge every gameplay change, and until now the same commit and seed did not play the same twice (2.44's validation record: 26.13, 32.6 and 32.6 s for one run-down). A seeded fight under `G.fast` now plays identically however fast the machine is and however long it sat on the title or between fights. Five things leaked the real time, or the time spent on the title, into a fight:

| Leak | What it did | Fix |
|---|---|---|
| The frame clock | Hit-stop, the camera shake (which draws a random number every frame), the HUD, the sky, the input clock and the quality governor ran on the real frame time; the sim clock carried the title's time into the fight, and the funnel's thrash reads it | `src/clock.js`: under `G.fast` with a mission, every clock takes the fixed 1/60 s step, the sim clock restarts at each fight and the governor holds its level. In play the real clock is unchanged (`tests/clock.test.mjs` checks it against the old computation) |
| The ground's detail textures | Built on timers once the title is up; each new texture takes an id from `Math.random`, so one finished inside a fight drew from its seeded stream | `World.groundReady`; the harnesses wait for it |
| The dust pool | Not cleared between fights; a full pool draws a random number to pick what it recycles | `Fx.reset` clears it |
| The trails' own stream | Carried on from the last fight, advanced by the frames between | `Fx.reset` restarts it |
| The lens-hit timer | A fight that ended in hail left it running down on the title by the real time, so the next fight's first lens hit, and the six random numbers it draws, came at a different step | `Weather.begin` resets it |

`tests/repeat.mjs` holds this: it plays seeded openings in two fresh browsers, one with its CPU slowed four times and left longer on the title and between fights, plays on into the hail, and requires their timelines, sampled every 0.5 s of game time (not every step), to agree at every sample, down to how many random numbers each has drawn. It fails on 2.44 (four of four openings part, run-downs up to 4.6 s apart) and on each partial fix above, and passes with all five.

**Validation (2.45).** `fullfight.mjs` run twice at once on the final commit: byte-identical output, 96 fights, 6/6 checks each (before the lens-hit fix the same pair passed its checks but parted at Skinny Pete thumb 1, 147 s in, and differed in 14 of the 96 fights). `firstminute.mjs` run twice at once on the final commit: byte-identical output, 683/683 checks each, run-down medians 32.8 s for a good driver and 39.44 s for a sloppy one, sloppy past a minute in 0 of 48 storms. Unit 157/157, `e2e.mjs` 493/493, `layout.mjs` 346/346, `windbreaks.mjs` 16/16. No threshold, tuning number or balance changed. One finding left as it is: under `G.fast` the weather takes one step a frame while the fight takes several, so a test's hail comes later in game time than a player's (80 to 120 s into a fight at `G.fast` 4); it is the same in every run, and changing it would move every calibrated test number.

## Fair ground (2.44)

*A first chase that is short, buildings that never hold the truck, and one ruler per storm.*

**The first chase is short.** A good driver now runs a storm down for the first time in 25 to 35 s. Until 2.44 it took a minute or more, before the fight had shown anything else. The first pursuit of a fight runs on `INSTINCT.firstChase` (0.45) of the storm's chase stamina; breaking away and later bands keep the full stamina. A hit it lands buys back the same seconds of this short chase as it would of a long one. A pursuit that starts tired no longer calls IT IS TIRING. Stamina was re-measured: Big Agnes 13 (16 until 2.44), the Sisters 11.2 (13), Old Midnight 13.5 (15); Skinny Pete stays at 11. Old Midnight is still the longest-winded of the four.

**Buildings never hold the truck.**
- Pressed into a building, the truck slides round it the way its nose points instead of pinning against it.
- Wedged against two or more at once, it gets one response for all of them: it is set clear at the nearest spot on the side it came from. There is no jump out of the pocket and no bounce summed over the contacts.
- Town and farm buildings stand at least `ROOM` (4 m) apart. Outskirts houses step along their own bearing until they are clear, using the same random draws, so the rest of the world is where it was. Before: 44 pairs under 4 m, and a naive driver round every building in the world was held 665 times. Now: none, and never.
- The grain elevator (Issue #55) collides as an oval over its tower and annex: end circles of 7.1 m set 11.5 m apart, joined by 30 m arcs. Until 2.44 its collider was the 8 m circle every building has, and a truck could drive into the annex. The truck meets the oval as the circle of it nearest the truck. What the storm eats and the hunt counts is still the 8 m circle.
- Dirt ramps keep 9 m clear of the circle of that oval nearest them. The search reaches as far as any building does (`RAMP_LOOK`, derived from `KIT`: 27.6 m), so an elevator just across a 96 m grid cell is not missed.

**One ruler per storm.** Every hunt of a storm is measured against the same 300 s unopposed run (`HUNT.life`, 180 s until 2.44). With fights now 140 to 260 s, the old horizon stretched to the hunt's own length. A slower gunner was measured against a bigger potential and graded higher: Big Agnes over 8 seeds, 42.5 vs 42.1. With one horizon, the sharp gunner grades 50.5 vs 46.3. GRADE par was re-measured from the sharp gunner's median in whole five-phase fights: 117, 164, 176 and 156 s (Pete, Agnes, the Sisters, Midnight). It was 68, 100, 120 and 95 s, set on 2.41.

**The test harness plays the whole fight.**
- `tests/fullfight.mjs` plays RESTRAIN: it drives into each post and harpoons on the opening, which it never had since 2.42.
- It backs out of a notch as a player does, and a progress watchdog sorts each fight's outcome (won, wrecked, stuck, slow).
- It pairs sharp and thumb fights by seed, and orders the grades over all four storms.
- `tests/firstminute.mjs` checks the first chase over 12 seeds a storm: the median must be at most 36 s, with a warning from 35 s, and the ceiling is 42 s. The sloppy player must be at least 4 s behind the good one on the medians, and past a minute at most 1 time in 6.

### Validation record (2.44)

| Build | Unit | firstminute | fullfight | Other |
|---|---|---|---|---|
| PR #56 (the elevator oval) | pass | 681/683: Old Midnight sharp seed 5 | 6/6 | e2e, layout, windbreaks pass |
| 53491b8 (ramps clear the oval) | 150/150 | **683/683** | **6/6** | e2e 493, layout 346, windbreaks 16 |
| dc1e002 (ramp search 27.6 m), merged as bb999a3 | 152/152 | 681/683, twice, different openings each run | **6/6** | e2e 493, GitHub checks pass |

**The 681/683 runs are not regressions.**

- **dc1e002.** Its only runtime change is the ramp search radius, 26 m to 27.6 m. A firstminute run with every `Chase.place` call deciding both ways made 2381 placements, and the two radii disagreed 0 times. The failures moved from run to run, and each was one seed at a threshold:

  | Run | Opening | Result |
  |---|---|---|
  | 1 | pete/sharp/10 | gun range 5.9 s after the run-down |
  | 1 | midnight/sharp/2 | 43.67 s against the 42 s ceiling |
  | 2 | agnes/sharp/3 | callouts stacked |
  | 2 | midnight/sharp/10 | 42.47 s |

  The margin held both times: 31.83 s for the good driver against 38.7 s for the sloppy one.
- **The harness is not repeatable between fresh browser runs.** The same commit and seed gave 26.13, 32.6 and 32.6 s. Hit-stop, the camera, the HUD, the input clock and the quality governor still run on wall-clock time under `G.fast`. Making the simulations repeatable is the next piece of work.
- **Old Midnight sharp seed 5.** Run alone, it is reproducibly 49.47 s on the oval build against 38.6 s on the circle build. The tower end of the oval is 0.9 m smaller than the old circle, so the contact at 17.5 s plays out differently, and the chase then drifts into different debris hits. This is sensitivity to geometry, not a collider defect. It passes in the full suite (37.27 s), and no threshold was changed for it.

## The first storm teaches (2.43)

*(2.49 changed the order of the fight, how you change vehicle and what the harpoon is for: [The hunt in five steps](#the-hunt-in-five-steps-249) is right where this differs.)*

*One thing at a time, on the line under the storm.*

**What a new player met (measured on 2.42).** The first storm was played start to finish through the game's own touch input on an iPhone-sized landscape screen (844×390) with a fresh save, by a scripted player that knows nothing: it steers at what it can see (the storm, a post, the green ring), swerves off circles marked where it is going, and does what the coach line and the big button say. What it was told:

| When | The line, the callouts | The trouble |
|---|---|---|
| 0 to 3 s | BOOST TO CLOSE IN, STAY ON IT: THE NEARER, THE FASTER IT TIRES, DRIVE FOR THE BEAM: CUT IT OFF, with BRAKE + STEER = DRIFT called over them | four new ideas before the first throw; BOOST TO CLOSE IN flickered on and off for a tenth of a second at a time as the distance crossed 250 m |
| 8 s | CROSSWIND | a hazard before the first lesson was over |
| 14 s on | HADLEY IS NEXT: GET BETWEEN THEM | herding, against STAY ON IT: the player cannot do both |
| 52 s, run down | RUN DOWN: HOLD FIRE AND KEEP DRIVING, then TURRET TO AIM IT YOURSELF, then HOLD FIRE AND DRIVE · HIT IT WHEN IT ATTACKS | nothing said how far off to stay. "Keep driving" drove it into the storm's arms (about 165 m for Skinny Pete) and the ring on the ground, at the danger zone's radius, turned **green** inside them. Swiped, slammed and on the core: wrecked at 64 s, 0 of 129 rounds in an opening |
| results | *Get inside the danger zone and the turret is yours* | the 2.41 game's advice |

A second run ended the same way (wrecked at 59 s, from 70 hull at the run-down).

**What changed.**

- **Lessons** (`src/lesson.js`, the coached first storm only). Steps, one after another, each shown at least long enough to read and given up after a while so a player who already knows never waits: CHASE *hold the left side to drive* → *close in, it tires only while you are near* (with BOOST when it is charged) → *stay on it, the big button fills as it tires*; WEAKEN *hold FIRE, the turret aims itself* → *stay outside the ring, there it can only throw* → *after it attacks it is open, the button lights*; then, once it has broken away and been run down again, *TURRET: you aim, it drives · optional*; RESTRAIN *drive into a post, harpoon it on green*; DOROTHY *tap DEPLOY as the needle crosses the green*. Cues are said once when their moment comes: the first magenta circle where you are going, the painted turn (the beam), and the first town in its path (herding). A lesson's clock runs only while it is on the line; threats, seat changes and the storm's swipes and slams still outrank it.
- **One thing at a time.** Until the chase is learnt the first storm throws but sends no crosswind or lightning; the beam and herding wait for their cues; BRAKE + STEER = DRIFT waits for the chase; the TURRET button waits for its lesson. A comic burst names each phase as it starts (PHASE 2 OF 5 · WEAKEN IT), the first storm only.
- **The ring is its reach** (every storm). Run down and at the wheel, the ring on the ground is how far its arms reach (`Mission.reach`, 0.92 of an arm): dim amber outside, magenta and pulsing inside. The line says which side you are on: HOLD FIRE · OUTSIDE THE RING IT CAN ONLY THROW, or INSIDE ITS REACH · DODGE, FIRE WHEN IT OPENS. The pursuit's ring is unchanged.
- **Lines that hold.** BOOST TO CLOSE IN stays until it is 20 m nearer rather than flickering on the edge.
- **The wreck says why** (every storm): from where it happened and whether what hurt you was in its reach or thrown (`wreckAdvice` in `src/ui.js`). Too close in WEAKEN: *The ring is its reach: inside it, it swipes and slams. Hold FIRE from outside the ring, and give it everything when it is open.*
- The title's hint: *Run it down, then hold FIRE from outside its reach.*

**The first storm cannot outrun you across a field.** One seed showed a new player who steers straight at the storm losing it in the first pursuit: a fresh storm outruns the rig off the road (that is the point of roads from the second storm on), the line said CATCH IT: ROADS ARE FASTER, and nothing had taught where the roads were. It was 600 m away for a minute and a half, the hunt took 4:43 and prevented nothing. In the coached storm the pursuit is capped at 0.94 of the rig's field speed; every later storm keeps the old cap (0.92 of road speed).

**Measured after.** The same scripted new player, three runs, all won with every phase in order:

On 2.42 the same player was wrecked in WEAKEN both times it was run (at 64 s and 59 s), with no hits in an opening.

| Run on 2.43 | Result |
|---|---|
| Seed 1, 844 × 390 landscape (before the field cap) | won, C, 2:07, 68 hull |
| Seed 1, 390 × 844 portrait | won, D, 2:18, 26 % hull, $4.3M prevented (27 %) |
| Seed 2, 844 × 390 landscape | before the field cap: won, D, 4:43, $0 prevented. After it: won, **B**, 2:05, 54 % hull, $6.1M prevented (78 %) |

The scripted player is worse than a person at dodging (it swerves only from what will hit it), so the grades are a floor, not a target. The lines fit a 375-wide phone in portrait on one line (the coach line is set 0.07 em tighter there). `tests/lesson.test.mjs` holds the order, the minimum and maximum, that a lesson's clock runs only while it is read, the gates, and that no lesson is left behind in a phase already past.

## The creature and the five phases (2.42)

*(2.49 changed the order of the fight, how you change vehicle and what the harpoon is for: [The hunt in five steps](#the-hunt-in-five-steps-249) is right where this differs.)*

*Twister meets Monster Hunter meets Mad Max. The tornado is the villain, and it acts like one.*

Until 2.41 the storm was a funnel with a glowing heart, and the fight came down to driving at it and taking the turret about a quarter of a minute in. 2.42 makes it a creature and the hunt a sequence of phases you can tell apart by what you do in each.

### The creature (`src/creature.js`)

- **A face made of its own cloud**, on a swell of the funnel (a head) about two fifths of the way up, low enough to be in the picture when it is close. Eyes that burn out of dark sockets, brows of torn cloud lit from beneath by them, a maw with debris for teeth. It is drawn in the funnel's own shader space (the same spine), so it leans, wobbles and strides with the body, and it is only drawn on the side facing the camera.
- **Ten expressions**, blended: menace, amused, arrogant, aggressive, roar, surprised, pain, exhausted, panic, dead. A mood (from the fight) and a face pulled over it for a moment (a flinch, surprise), plus blinks, a laugh's bouncing jaw, panting, a tremble.
- **Two long wiry arms of wind and debris** with three-clawed hands, bent along points the code animates: every arm and finger is one mesh, and the dust streaming along them one more. The hands are sprung (they overshoot and settle: follow-through) and every point of an arm follows a little later than the one before it (the whip).
- **Actions**, each a list of beats with anticipation, the action, follow-through and recovery, and callbacks on the frames that matter: *grab* (reach down, close the claws, lift it behind), *throw* (lean back, wind up, release, follow through), *swipe* (drawn far back and low, swept across the ground), *slam* (both arms up, it rises; down together; dazed), *reach* (your truck), *guard* (an arm across its face), *swat*, *roar* (arms flung wide, chest out), *taunt* (it beckons, laughing), *struggle* (hauling on the lines), *collapse*.
- **It runs.** The funnel strides: its foot swings from side to side and forward and back at a rate set by its speed, it bobs at twice the stride, leans over into a sprint, its arms pump against the stride, and it squashes before a strike and stretches as it lets go. Running from you it watches where it goes and **glances back at you over its shoulder** (always when it is about to throw).
- **Damage shows on it**: it flinches at every hit in an opening (face, body and arms), its arms fray as it loses bands, it wobbles harder and darkens with rage; weakened it pants; on the lines it panics.
- On the title it plays to the camera: it sneers, laughs, beckons and roars.

Three draw calls (face, arms, the arms' dust) and a fourth while it holds something. The arms are opaque cut-outs (no translucent layer over the storm or the sky) and the face draws only its features: `tests/perf.mjs` reads a mean of 215 draw calls in the five ?bench scenes (budget 250; its gun scene was played from the wheel from 2.42 to 2.44, see *The gun scene, on the gun (2.45)*; on the gun it reads a mean of 207) and 1.14 translucent layers over the storm's base, p95 2 (budget 1.3 and 3; 1.19 in 2.37). The first build, with soft translucent arms and the whole face patch shaded, read 1.37.

### The five phases

| Phase | You | It | It ends when |
|---|---|---|---|
| **CHASE** (the wheel) | drive: close in and stay close, dodge, cut it off | runs, glances back, grabs things off the plains and throws them, swipes at a truck on its tail while it is fresh | its wind is gone: RUN DOWN |
| **WEAKEN** (the wheel, or the turret) | hold FIRE and keep driving: the turret tracks its heart; or take the turret and aim it yourself | turns to fight at about half its pace: throws, swipes, slams, grabs the truck; once tries to break away | its last band's strength is gone: WEAKENED |
| **RESTRAIN** (the wheel) | drive into each anchor post round it and fire its harpoon while its guard is down | reels, guards its face, lashes at you in reach, is open after; struggles on every line | every post has its line: RESTRAINED |
| **DOROTHY** (Doc's bus) | as 2.29: drive to its foot past the lunges, DEPLOY on the needle | panics, hauls the way it lunges | the core goes critical |
| **KILL SHOT** (Sparks' launcher) | as 2.29: one rocket into the open core | rears back half a second before the core opens and roars with it open | the rocket goes in: it screams, its arms come apart, it slumps and spreads, and what it carried comes down |

The phase is the label on the storm plate, and a strip of five under its bar shows done, now and to come.

### CHASE: the pursuit is pressure

Not a timer and not a longer start. The storm's wind (2.41) now drains only while you are **on** it: `INSTINCT.pressure` is full inside 130 m and nothing outside 470 m, and sprinting away from you costs it less than half as much again. Under the best a driver can do (full pressure, no cut-offs) a first pursuit lasts 45 s to two minutes (`chaseStamina`, held by a test); what makes it shorter or longer is play:

- **It lands one on you**: it gets wind back (`hitBack`, 7%), laughs at you, sometimes beckons.
- **You make it miss** (a near miss): it loses some (`dodgeCost`, 3.5%), and looks surprised.
- **You cut it off** (the 2.29 intercept): 20% (30% until 2.42: a lucky cut-off ended pursuits in 25 s).
- **You fall away**: it gets its wind back, a forty-fifth a second (a thirtieth until 2.42).

What it throws it **reaches for**: a car, a tree (roots and all), a cow, a bale, a sign or a length of fence off the plains near its foot, the nearest that side of it, taken out of the world; or a fistful of the dirt it is chewing. It reaches (0.75 s), closes its claws, lifts it behind its shoulder, looks round at you and winds up, and throws: about two seconds of anticipation you can read before the circle goes down, and the piece leaves its hand drawn large and shrinks to its size as it comes down. Every rule about what may hit you (2.7 to 2.11) is unchanged: they are applied at the release.

A fresh storm swipes at a truck on its tail (`swipeFresh`, every `swipeCd` s at most): its arm drawn back and low, the sweep marked by five closing circles along its arc, its hand the thing that hits.

### WEAKEN: drive, dodge and shoot at once

Run down, it turns round and roars at you, and from then on it fights rather than runs (`fightSpeed`, 55% of its pace). **FIRE at the wheel**: hold the action button (Space, or a mouse button) and the turret on your truck tracks its heart out to 1.35 times its danger zone while you drive. **Its guard takes most of it** (`guardMul`, 35%). **Just after it attacks it is open** (`FEEL.open`: 1.5 s after a throw, 2 after a swipe, 2.8 after a slam, 1 after lightning, the whole of a grab): its heart flares, its face goes slack, the button lights, and rounds do 1.6 times as much, a quarter of them criticals. In reach of its arms it swipes and slams as often as it throws; a slam comes down where you would be if you held your line, and its circle is locked a full second before (brake, boost or swerve).

The turret is still there (TURRET, or F): you aim it, the truck drives itself, hits on the heart are criticals, and its guard is harder there (`turretGuard`, 40%), but it does not swipe or slam at a truck that cannot dodge. Over a fight the two come out about even; the wheel is the one that asks you to drive.

Once, at 62% of the first band, it **tries to break away**: panic, a little wind (`escapeWind`), and a short pursuit to run it down again. Each band torn off is a bolt and a pursuit, as in 2.41 (wind 1, 0.3, 0.22; 1, 0.5, 0.35 until 2.42).

### RESTRAIN: lines from every side

Weakened, it reels, and anchor posts stand round it (`anchors`: two for Skinny Pete, three for the rest), evenly spaced, the first just off the side you are on, at 60% of its danger zone. Drive into a post (green while its guard is down, amber while it is up) and fire: the harpoon flies from your truck, and a stake is driven in where you are, the line from it to its body. Its guard comes up and goes down (`guardCycle`): a harpoon fired into it is **swatted** away (it laughs), and if you are in reach as it drops its guard it **lashes out** (a swipe) first. Each line holds it (it cannot get further from a stake than its line, and the winches reel each in to 60%) and it struggles against them. Every post lined: RESTRAINED, and Doc's bus. The window is nine seconds a post (four more with Winch), and running out tears it free of every line. Winch's harpoon seat (2.29 to 2.41) is retired: the lines are yours to set.

### Tests and measurement

`tests/instinct.test.mjs`: the pursuit is pressure (nobody pressing: never tires; half the pressure takes much longer; full pressure 45 to 130 s for every storm; a hit never gives back more than the band allows). `tests/e2e.mjs`: RESTRAIN stands the right number of posts at least 90 degrees apart with you at the wheel, refuses a harpoon outside a post and says where to go, swats one fired into its guard, and restrains it with every line in.

Whole fights by a scripted player (holds 170 m in the chase, so under near-full pressure the whole way; dodges what is marked; the autodrive's line with FIRE held in the fight; every post in turn; seed 4 of the scratch harness, software GPU, the game's fixed step):

| | First pursuit | Broke away | RESTRAIN | DOROTHY | Won | Hull left |
|---|---|---|---|---|---|---|
| Skinny Pete | 49 s | 66 s | 131 s | 140 s | 147 s | 88 |
| Big Agnes | 56 s | 67 s | 157 s | 174 s | 183 s | 66 |
| The Sisters | 46 s | 54 s | 143 s | 161 s | 168 s | 64 |
| Old Midnight | 53 s | 73 s | 174 s | 188 s | 195 s | 52 |

That driver never falls back and cuts the storm off when it can: the first pursuit is the shortest it can be, and a person's is longer (a hit gives it wind back, falling away gives it more). Fights are two and a half to three and a quarter minutes, against one and a half to two until 2.41. Earlier runs of the same harness found what the numbers above no longer show: a storm sprinting away from a truck out of pressure range paid nothing for it (the pursuit stalled), a grab could not be shot loose at the wheel (now its guard is down while it holds you), a new attack could start while it was still winding up the last (now it waits), and a truck knocked to a stop was pelted (now a hit at the wheel buys `wheelMercy`).


## The living tornado (2.40)

*The storm is a wild animal being hunted. The weather is the physics; the animal is the decision-making.*

Until 2.39 the storm ran straight and juked at random on a timer, slowed down when you fell behind (the rubber band), and knew nothing about you or the plains. Destruction happened (the funnel tore up whatever its foot passed over) but nothing counted it, and the grade read only how well you fought. Since 2.40 the storm has two things it wants at once, to **feed** and to **live**, and the hunt is scored on the **damage it prevented**.

### What was there, and what changed

| System | Until 2.39 | 2.40 |
|---|---|---|
| Where the storm goes | a juke every few seconds, a random angle either side; turned back in at the map's edge | `src/instinct.js`: it weighs 24 headings every half second by the prey along each, the danger along each, the course it is on, the steering winds and the map's edge, and commits to a turn early |
| The forecast (2.29) | the juke, painted 3.2 s before it was made, as a corner | kept, and fed by the brain: each real decision is painted, its lead set by how predictable the storm is (2.2 to 3.2 s, never under 1.4), drawn as the arc it will really swing through |
| Speed | `run`, halved when you were far behind, 10% more when you were on top of it | it prowls at 72% of `run`; fear (only while it is getting away), desperation or a pounce on nearby prey take it to all of it; never faster than 86% of your rig across open country until you are on top of it (94% until 2.40: a storm running from the guns has to stay inside the autodrive's reach) |
| Turning | a snap to the new heading, smoothed by the funnel's inertia | it swings at its agility, and no tighter than 26 m/s² of cornering at the speed it is going: flat out it turns wide, prowling it can turn on its agility |
| Destruction | the funnel's foot tears props up (`World.feed`) | the same, and counted: `src/hunt.js` keeps a ledger of every building and power pole, its value and, for a church, a water tower or a grain elevator, its name |
| A band torn off | it bolted in a random direction away from you | it is startled: fear at its height, a decision at once, on short notice: away from you, and toward whatever it can still reach |
| The result | data, the grade from time, hull, accuracy, crits and near misses | damage prevented first: how much, the share of its potential, the structures and critical sites saved; then the rest. The grade weighs it heaviest |

Everything else is as it was: the seats, the turret and autodrive, the phases and the finale, the throws, the set pieces (the grain elevator still turns it onto itself, and now holds its decisions until it is past), the Daily Storm's streams.

### What it knows, wants, chooses and feels

- **Senses.** The land within 1400 m: every town and farm, and how much of each is still standing (it goes for what is left of a town, not where the town was). The hunters within 520 m: your truck and the crew's three vehicles (a quarter of your weight each), where they are and how fast they are closing. A hunter that leaves its senses is remembered where it was last felt for a few seconds, fading (2.5 s for a careless storm, 7 for a careful one), and then forgotten. **It is not omniscient:** a truck it cannot sense changes nothing (held by a test).
- **Wants.** Prey pulls as its standing value to the power 0.6 (a farm about 0.15 of a town), falling off with distance (half at 380 m; an opportunistic storm prefers the near to the big). A town with a hunter within 260 m of it is **guarded**: it pulls less, by how bold the storm is. One it has fed on in the last 40 s pulls less (boredom: it moves on rather than circling it). Hunger grows when it has not fed and falls as it tears things up.
- **Danger.** A hunter is a threat by its nearness and how fast it is closing; a heading toward it carries that threat (wide, a quarter of it 60° off). How much threat counts depends on its temperament and its strength: **the weaker it gets, the more it runs**, and bold storms, while strong, are put off less. Every storm can be turned: the temperament sets how much a hunter in the way counts, never whether it does.
- **Choices.** Every 0.5 s: prey, danger, the course it is on (persistence), the steering flow (from the south-west, give or take 0.6 rad a fight), the edge of the map and a little noise. A change of more than 0.3 rad that looks clearly better is a **decision**, committed and painted before it starts; smaller ones it drifts into. It **abandons** a target when the danger toward it outweighs the pull (and it had not just fed there): IT BROKE OFF HADLEY.
- **Feelings, and what they do.** *Fear* (the danger it is in) quickens it only as it gets away. *Desperation* rises when the guns are on it and every good way out is blocked, or the map's edge is behind it, the more so the weaker it is: it decides on shorter notice, turns quicker and wider, goes faster, chooses more erratically, throws more often (up to half as often again), ignores the guns more if it is a risk-taker, and its funnel darkens with fury. *Feeding* heals it: in a chase it takes back 3% of a band's strength per $1M it tears up (IT IS FEEDING: STRONGER), so letting it into a town makes the fight longer as well as costlier.

### Temperament: the dials, not separate code

One brain runs every storm (and the unopposed baseline). `TEMPER` in `config.js` is the default; a storm's `temper` turns a few dials. No archetypes yet: these are each storm's existing character, expressed as dials.

| Dial | What it does | Default | Pete | Agnes | Sisters | Midnight |
|---|---|---|---|---|---|---|
| aggression | how hard prey pulls; how little a hunter in the way counts while it is strong | 0.5 | 0.4 | 0.75 | 0.6 | 0.7 |
| preservation | how much more it fears hunters as it weakens; how long it remembers them | 0.5 | | 0.35 | | |
| evasion | how much a hunter in its way counts at all | 0.6 | 0.7 | 0.5 | 0.75 | |
| persistence | how hard it holds a course and a target | 0.5 | 0.35 | 0.8 | | 0.65 |
| opportunism | near over big | 0.5 | 0.6 | | 0.8 | |
| predictability | how early it commits (the forecast's lead), how little noise | 0.6 | 0.7 | 0.8 | 0.4 | 0.45 |
| risk | how much a guarded town still tempts it; how far desperation makes it ignore the guns | 0.4 | | 0.65 | | 0.55 |
| agility | rad/s it can swing (before the cornering limit) | 0.75 | 1.0 | 0.42 | 0.9 | 0.7 |

### Hunting and herding: what the player can do about it

The position of your truck is a force on the storm, at the wheel and on the gun (the autodrive holds the side you came in on, so the storm drifts away from that side while you shoot). Measured headless in `tests/instinct.test.mjs`, the real brain on the real plains against a scripted truck that only drives (it never shoots), eight seeds each, 60 s at full strength:

| Damage done | Nobody | Tailing it | Screening it (between it and its target) | Guarding the town |
|---|---|---|---|---|
| Skinny Pete | $7.8M | $7.6M | **$1.3M** | $2.4M |
| Big Agnes | $4.2M | $4.2M | $5.6M | **$1.7M** |
| The Sisters | $6.8M | $7.9M | $5.2M | **$4.3M** |
| Old Midnight | $13M | $14M | $9.8M | **$9.7M** |

**Chasing it from behind never helps** (it pushes the storm on into whatever is ahead of it); **getting in its way does**, and which way works best is the storm's temperament: skittish Pete turns aside from a truck in his path; Agnes, slow to turn and slow to give up, shrugs off a truck in her path (screening her can make it worse) and has to be met in front of the town; the Sisters and Old Midnight give ground to either. The emergent strategies: **intercept** its projected path (the forecast), **cut it off** from a town (screen), **guard** what matters (a truck near a town makes it less tempting), **flank** it (a truck to one side bends it away from that side, which is how the autodrive herds while you shoot), **pressure it toward empty country**, and make it **abandon** prey (rewarded: 8 data and a third of a boost, once a town every 20 s, and counted on the results). True encirclement needs more than one hunter: the crew's vehicles count as hunters but follow you; giving them positions of their own is the next step (*The wingman*, Roadmap).

At the wheel the coach line says when a town is next and you are not between them (HADLEY IS NEXT: GET BETWEEN THEM); on the gun, HADLEY IS NEXT: TAP DRIVE TO HEAD IT OFF. The storm plate reads its **path** (the town and how far, magenta inside 700 m; *Running*; *Cornered*; *Farmland*; *Open country*) and its **loss** so far. The crew call what it does: IT IS GOING FOR COLDWATER, COLDWATER IS HIT, COLDWATER'S GRAIN ELEVATOR IS DOWN, IT BROKE OFF COLDWATER (and TURNED AWAY!), IT IS RUNNING, IT IS CORNERED.

**In whole fights** (`DRIVERS=chase,herd SKILLS=thumb RUNS=3 ONLY=agnes,sisters,midnight node tests/fullfight.mjs`, against the 2.39 build on the same seeds; the thumb gunner, a driver who never dodges; *herd* drives for a point between the storm and its town whenever it has the wheel, and is otherwise the same):

| Thumb gunner | 2.39: won, median time | 2.40: won, median time | Damage prevented: chase / herd |
|---|---|---|---|
| Big Agnes | 2 of 3, 91 s | 6 of 6, 103 s | 54% / 33% |
| The Sisters | 3 of 3, 114 s | 5 of 6, 124 s | 46% / 53% |
| Old Midnight | 3 of 3, 99 s | 6 of 6, 123 s | 31% / 61% |

The wins held; fights on the big storms run 10 to 25% longer, because it runs and it feeds (feeding heals 3% of a band per $1M; a storm running from the guns is held to 86% of the rig's field speed so the autodrive keeps it in range). Herding beats chasing overall (49% to 43%) and doubles what is saved against Old Midnight; a driver that only screens loses against Big Agnes, as the headless table says. A driver that leaves the turret every time a town is threatened (*herd+*) loses on every storm (38% to 53% on the first run): position bought with all your time on the gun is a bad trade. Skinny Pete on the sharp gunner: 4 of 4 in 45 s median, grades S S S B.

### The pursuit (2.41)

*The first half of every band is a chase. Keep up, dodge what it throws, run it down; then shoot it.*

Until 2.41 the turret came up the moment you crossed into the danger zone, about five seconds in: the chase was a formality. Now each band begins with the storm **running from you**, and the turret waits until it is **run down**.

- **It sprints.** Hunted and pressed (its fear, as *The living tornado* reads it, at much lower levels than it takes to bend its course), it runs at up to 1.4 times its `run` when fresh, falling toward its `run` as it tires, and never faster than 92% of your rig's top speed on a road: off the road a fresh storm outruns you, on a road or boosting you gain on it. Skinny Pete sprints at about 115 mph, the Sisters at about 127, Big Agnes at about 100. Its prowl is faster too (0.78 of its `run`, from 0.72).
- **It tires.** Its wind (the strength bar reads *Wind* while it runs) drains while it runs from you, all of it in its `stamina` seconds flat out (Pete 11, the Sisters 13, Old Midnight 15, Agnes 16); a sharp evasive turn costs it more, and **cutting it off** (an intercept, crossing into the zone across its path) knocks 30% out of it (CUT OFF: IT IS BLOWN). Fall back and stop pressing it and it gets its wind back, a thirtieth a second. IT IS TIRING: STAY ON IT at half.
- **Run down** (its wind under 12%): RUN DOWN! GUNS UP. It is spent (it keeps 80% of its speed at most) and the turret works as before. Each band you tear off it bolts again with less wind (100%, then 50%, then 35%: the first pursuit is the long one); torn free in the finale, with half.
- **It throws while it runs**, from 480 m (360 otherwise) and 15% more often, aimed at where you are going: at the wheel every piece is yours to dodge, and the crew still shoot what they can reach.
- **The action button** reads GUNS · RUN IT DOWN and fills as it tires; pressed early it says RUN IT DOWN FIRST. The coach line: RUN IT DOWN: CLOSE TO 260 M, then STAY ON IT.

What it is in play (`tests/firstminute.mjs`, a driver who holds 150 m off it (clear of the core and the Sisters' satellites) and steers off what is marked to land on it): every storm run down at 13 to 33 s, the guns usually at once (up to 12 s later when the driver is busy dodging outside the zone), the first band torn off at 24 to 53 s, the truck with 18 to 86 hull at the minute. In whole fights (`SKILLS=sharp,thumb RUNS=2 node tests/fullfight.mjs`) 15 of 16 won: Pete 64 to 85 s, Old Midnight 85 to 106, Big Agnes 93 to 138, the Sisters 111 to 188; one thumb fight against Agnes ran to 293 s and was lost (a pursuit that kept getting away: the case to watch in play). The grade's par is the sharp gunner's median with the pursuit in it: Pete 68 s, Agnes 100, the Sisters 120, Old Midnight 95 (45, 78, 80 and 76 until 2.41). Measured headless (`tests/instinct.test.mjs`): a truck on its tail runs Pete down in 17 s, Agnes and Old Midnight in 24, the Sisters in 29; nobody chasing it, it never sprints and never tires, so the unopposed run it is measured against is the storm's ordinary pace.

### Damage prevented: the measure of a hunt

Killing the storm is the means; the damage it did not do is the result.

- **Potential damage.** When a fight starts, the same storm (the same brain and temperament, the same seed, start, heading and steering flow, on the same plains, by the same body physics) is run with nobody hunting it, at a fixed 20 steps a second, for 300 s (`HUNT.life`), whatever the hunt took (2.44: 180 s, or the hunt's own length when that was longer, until then; most fights now run past 180 s, so a slower hunt was measured against a bigger potential and graded as having prevented more). What its foot tears up there is what it would have done. It takes 5 to 10 ms. Unopposed, every storm destroys something on every seed tested, and reaches a town on at least 8 seeds in 10.
- **Actual damage.** The storm you hunted, counted as it goes by the same ledger and the same test as the world's own (`Storm.eatRadius`, so what you see go is what is counted; a storm thinned by the guns has a smaller foot). If the truck is wrecked, the storm is not stopped: from where it is, as it is, it is run on unopposed to the same horizon, and that is added (*counting what it went on to do*).
- **Prevented** is potential less actual (never below nothing: a storm pushed into more than it would have done earns no credit, and the results say so). **The share** is prevented over potential. **Structures saved**: of the buildings in its unopposed path, how many still stand; and of those, the critical sites. **Hunt**: how long it took.

A small storm killed before it reaches civilisation prevents nearly all of it; an enormous one killed after it has been through a town prevents only what it would have gone on to do; letting it grow, or feed, never pays. Values (`HUNT.value`, $ thousands to rebuild): house 260, shop 420, church 1,400, water tower 1,800, grain elevator 3,200, barn 180, silo 90, windmill 25, power pole 12. A town is about $15M, a farm about $0.6M; the plains $55M in all. Trees, cattle, bales and cars are not counted.

The results screen leads with it: DAMAGE PREVENTED, the amount and the share, and a bar that is everything it would have done left alone, red for what it did, green for what you saved. Then *Structures saved* (with the critical sites), *Hunt*, and the rest as before; *Driving* counts the towns it turned away from. The Daily Storm's share text gains one line (🏘️ 71% of its damage prevented), still with no route.

**The grade (2.40).** Damage prevented is the heaviest part: saved 40%, time 15%, hull 15%, accuracy 10%, crits 12%, near misses 8% (until 2.40: time 35, hull 25, accuracy 15, crits 15, near misses 10). Saved scores nothing below 20% of the potential prevented and full marks from 90%. The letters' thresholds are unchanged. A fast kill after it has fed grades below a slower one that turned it away (held by a test). The hint under the letter can now name damage prevented (*12% more damage prevented for A*), and names up to three things when two cannot reach the next letter. A result from before 2.40 counts as nothing lost.

### Tests

`tests/instinct.test.mjs`: herding works for every storm and tailing does not; it abandons prey only when a truck is in the way; it senses only what it can and forgets what it lost; it never swings faster than 1.5 times its agility nor accelerates harder than 40 m/s²; the forecast puts it within 40 m of where it goes; weaker storms run more, pressed ones get desperate, unopposed ones never do; temperament changes behaviour; one seed is one storm. `tests/hunt.test.mjs`: the structures and critical sites counted; the ledger counts once; the unopposed run is deterministic, can be carried on in parts with the same result, and always finds prey; the measure's arithmetic; a wreck's projection counts nothing twice. `tests/progress.test.mjs`: the grade weighs damage prevented heaviest and the hints still do what they say. `tests/hunt.lib.mjs` is the plains under Node and the scripted truck.

### Open questions, for play

- Does it read as an animal, or as a target that dodges? Is IT BROKE OFF HADLEY felt as something you did?
- Is herding discoverable from the coach line and the path readout, or does it need a first-fight lesson?
- The share is honest but strict: a player who only fights the storm prevents a third to a half of a typical potential. Is 40% of the grade the right weight once real fights come in?
- Is 300 s the right horizon (180 s until 2.44)? Longer favours killing fast; shorter favours herding early.
- The crew as hunters of their own (flanking, a picket on a town) would make encirclement possible; is it wanted?

## 3. Driving

Driving is the game. If it is not fun with no storm on screen, nothing else matters.

| | Value | Why |
|---|---|---|
| Top speed, road | 64 m/s (143 mph) | faster than every storm |
| Top speed, field | 53 m/s (119 mph) | shortcuts cost speed, never the chase |
| Boost | ×1.38 for 2.2 s (197 mph) | recharges in 5 s, or sooner if you earn it |
| Acceleration | 34 m/s² off the line, tapering | you feel fast long before top speed |
| Drift | brake while steering above 45 mph | the nose swings in, the truck keeps its speed, the line bends to follow. At top speed a drift takes a 90-degree corner in 0.72 s and 28 m of width, against 1.33 s and 49 m steering: it is the tight way round, and it keeps 93% of the speed |
| Collisions | fences, bales, signs, trees: you go through them and lose speed. Buildings stop you and cost a little hull. | a tree knocks about 30 mph off and you are back to top speed in under a second: felt, worth steering round, never a stop. A fence barely registers, because fences line the roads and a thumb will brush them |

**Measured, not guessed.** `node tests/driving.probe.mjs` drives the truck on its own (no storm, a flat world, 60 Hz) and prints what the numbers mean in the hand; `tests/driving.test.mjs` holds every rig to the targets. Version 2.7 changed, in `src/config.js` only:

| Number | Was | Now | Why |
|---|---|---|---|
| `driftTurn` | 1.75 | 2.3 | how fast the nose swings in once you pull back: the slide took 0.18 s to open, now 0.08 s. On a thumb the slide answers at once |
| `driftSwing` | 1.5 (in rig.js) | 2.2 | how fast the direction of travel follows the nose in a slide. At 1.5 a drift took a corner only 15% tighter than steering and cost 14% of the speed |
| `driftBleed` | 7 (in rig.js) | 6 | m/s² a slide costs: a 90-degree drift now keeps 93% (it kept 89%) |
| `smashTree` | 0.86 (in world.js) | 0.78 | a tree at top speed cost 0.04 s, which is nothing: you could not feel one, so missing one was no skill. Now 0.1 s and a 30 mph drop, back to top speed in 0.9 s |
| `smashSoft` | 0.93 (in world.js) | 0.9 | the floor on anything soft. At 0.93 a bale, a cow and a parked car all cost the same as a fence; now their own weight shows. Fences keep 0.94 |
| `driftCatch`, `driftMaxSlip` | 3.2, 0.85 (in rig.js) | unchanged | moved into config with the rest. The slide still caps at 50 degrees, so a coarse thumb cannot spin it, and lets go in 0.25 s |
| `driftGrip` | 1.0 | removed | nothing read it |

Left alone, on purpose: the speed feel. The lens widens 16 degrees at road top speed (13 on a field), 7 more on boost and a 10-degree kick when the boost fires; the camera drops 1.3 m and tucks in 2.2 m. At the rolling start (90 mph) that is already +10 degrees, so the speed is felt from the first frame, which is the point. Touch is unchanged too: the thumb pulled back past 45% of the stick's travel brakes, and with any steer that is a drift, so a 30 px slide down from full lock starts one.

**Boost is earned.** A near miss returns 30% of a charge, a piece of wreckage shot down 12%, a held drift 22% a second, a clean escape from the debris wall 60%. Driving well and close to danger keeps you fast.

**Speed you can feel.** The camera drops and tucks in as you accelerate and the lens widens by up to 16 degrees (more on boost). Rain streaks stretch back along your own velocity. Dust pours off the wheels, more in a slide. The engine note and a rush of air track speed. There is a speedometer and it reads in miles an hour.

**Keeping the chase alive.** The storm's speed bends with distance. Beyond about 430 m it idles at half speed so you always catch up; inside 100 m it finds another 10% so you never simply sit on it. Beyond 170 m it is capped just under your rig's off-road top speed, so no storm can leave you across open country.

| | |
|---|---|
| **Fun** | Flat out across a wheat field with a tornado filling the windscreen and a tractor landing where you were a second ago. |
| **Could frustrate** | Losing the storm; clipping a tree and stopping dead; a drift that spins you. |
| **Simplified** | Rubber-banded storm speed. Everything short of a building is smashable. The drift caps its own slip angle. Touch is still hold-to-drive, slide-to-steer. |

---

## 4. The arsenal

*(2.49 changed the order of the fight, how you change vehicle and what the harpoon is for: [The hunt in five steps](#the-hunt-in-five-steps-249) is right where this differs.)*

Protecting the truck and hurting the storm are different jobs done by different weapons. Bullets do not kill tornadoes.

| Weapon | Who fires | Job | Limits |
|---|---|---|---|
| **The rig's gun** | you, on the turret (hold FIRE). At the wheel the crew fire it at wreckage only, at three quarters of your rate | weakens the band; shoots wreckage out of the air: about three quarters of a second on a bale or a door, a second and a third on a car or a tractor (2.8 s until 2.11, longer than it was in the air) | nothing reaches the storm from outside the zone; bullets barely mark a satellite twister |
| **Rockets** | you, on the turret (swap, hold the reticle on a target 0.4 s to lock, FIRE) | one rocket ends a car, a tractor or a satellite twister and anything within 17 m of it, at once: the quick answer to armour, where the gun is the slow one; takes 18% off a band | 3 in the rack (4 at most), 2 more after every band |
| **Shotgun** | the crew, automatically | the last-second save: blasts whatever is about to hit you, and clears wrecks off the road | 22 m range, 4 s between shots (6.4 s while you are on the gun) |
| **Harpoon** | you, from Winch's harpoon truck (phase 3) | hooks the weakened storm and anchors it, so the bus can reach its foot (it lunges, the line hauls it back); the line runs from his truck, and your rig is free | only on a weakened storm; 7 s window, which does not start running until Winch is in range (below); needs a lock |
| **DOROTHY** | you, driving Doc's science bus to the funnel's foot, then DEPLOY (phase 4) | a swarm of sensors, sucked up to swirl inside the funnel, weakens it further and turns the core critical | only on a hooked storm |
| **The kill shot** | you, from Sparks' rocket truck (phase 5) | the launcher, locked on the critical core | one job, one shot; it does not come out of the rack |

### The harpoon says only what is true (2.11)

Winch's truck starts the harpoon phase wherever the convoy happens to be: measured on the live 2.10 build across nine fights, 260 to 496 m from the storm, against a harpoon range of 230 m. The reticle locked anyway, 0.4 s into the window, and the trigger then refused with CLOSING IN for 0.8 to 5.2 s while the countdown ran: the worst hook landed 6.2 s into the window, on a player who had done everything right.

- **No lock out of range.** The reticle stays grey, the fire button is dark and reads CLOSING IN, the plate under the reticle says CLOSING IN, and the coach line counts the distance down: WINCH IS CLOSING IN: 140 M.
- **The window waits for him.** While you are on the harpoon and he is out of range the countdown holds, for up to 6 s (`FEEL.harpoonCloseMax`); past that it runs, so a truck that is stuck cannot hold the storm weakened for ever. The window you get is the 7 s the table promises, from the moment you could have used it.
- **The same rule for the kill shot.** The launcher locks only once Sparks is in rocket range. No number changed there; it already refused the shot.
- **Nothing you did not do costs hull.** A truck on autodrive that clips a building loses speed, not hull: crash damage is for the hands on the wheel.

### Seeing it coming from the gun (2.11)

Wreckage is marked on the ground where it will land. At the wheel that is in front of you. On the gun the camera is pitched up at the storm and the ground under the truck is off the bottom of the screen: across nine scripted fights on the live 2.10 build, nearly every point of hull was lost on the turret, to pieces whose only warning was out of frame.

- **A piece that will hit you is ringed, in the sky.** Each frame the game asks of every piece in the air: where will the truck be when it lands, and is that inside its circle (with 30% to spare, `FEEL.threatMargin`)? If so its bracket becomes a round mark with an amber ring that closes on it as it comes down, shut when it lands, and cream in the last 0.8 s. Pieces that will miss (on the gun, at least half of them: the autodrive section has the rule) keep the plain bracket, dimmer than before, so the one that matters is the one you see.
- **Off the screen, it is an arrow with the same ring**, on the edge it is coming from, kept clear of the coach line and the storm plate. Two from the same direction share one arrow. The arrow that points at the storm steps aside while it is up.
- **The coach line says so**, in magenta, ahead of anything else it had to say: INCOMING: SHOOT IT DOWN, or ARMOUR INCOMING: SWAP TO ROCKETS when it is a car or a tractor and there is a rocket in the rack.
- **The ranging shot is never ringed**: it is aimed to miss.

### Knowing a shot landed

The old guns fired themselves and it was hard to tell they were doing anything. Now every round answers back, in this order of loudness:

| | You see | You hear |
|---|---|---|
| **A hit** | a cream tick on the reticle, sparks at the impact, the target flashes white | a dry tick (a deeper thump on the storm) |
| **A critical** | a wider amber tick, a white-hot flash and a spray of sparks | a bright two-note ring |
| **A kill** | a green burst on the reticle; the thing comes apart in its own colours, tumbling, with a halo and smoke | a crunch, and an explosion for anything armoured |
| **No effect** | a small grey tick and a word: OUT OF RANGE, or ARMOURED: USE A ROCKET | a dull plink |

Critical hits are something you aim for, not a dice roll: on the storm it is its **heart**, a molten magenta glow on the funnel's wall that drifts back and forth across the side turned toward you (2.2 times the damage; the code still calls it the seam); on wreckage it is dead centre. The height of the funnel around the heart takes full damage; a round anywhere else on the funnel glances (a quarter of it, sparks, AIM FOR THE HEART) and does not count toward accuracy.

Damage shows on the target as well as in a bar. Wreckage chars as it is hit, trails smoke from 30% damage and burns from 65%. The band's lit segments go out as it weakens, it turns from wheat to amber under two thirds and flickers magenta under one third, the funnel thins with it, and each threshold is a crack you hear. Under the reticle a small plate names whatever you are hitting and shows what is left of it, cream then amber then magenta; it goes away a second after you stop.

The reticle is the weapon: an open cross for the gun, corner brackets with a ring that closes into a lock for the launcher. It is cream at rest, amber on something you can hurt, magenta on the seam or a lock, grey out of range. Each piece of wreckage in the air carries a magenta bracket (double for armour, flashing in its last 0.8 s), and an arrow on the edge of the screen when it is out of frame; the ones that will hit you are ringed (above).

**Each rig mounts a different gun.** The Mule's machine gun is the all-rounder: it reaches wreckage 250 m out. The Bulldog's minigun does 35% more damage but sprays, and reaches 212 m. The Whippet's autocannon fires slow, heavy, dead-straight shots for 10% less damage, and reaches 325 m. The reach is the gun's on the turret and in the crew's hands at the wheel alike (until 2.13 the turret ignored it, so the Whippet's long range and the Bulldog's short one were only true of the crew's cover); against an exposed band, inside the danger zone, every gun reaches. Damage per second is the gun's, not its rate of fire: a cannon shell does what a second of machine-gun fire does in a second. They sound different and you see a different weapon in front of you: a jacketed barrel, six barrels in a turning cage, one long barrel with a slotted brake.

**Cows.** Herds graze the open plains and every farm. The funnel lifts them, every super tornado keeps a few in orbit, and it throws them at you along with the bales and doors. They moo. Shoot them down like any other wreckage.

**Not built yet:** COLD FRONT (briefly stops the storm juking) and CORKSCREW (an alternative to rockets for a rotating core). Both are designed as swaps for the DOROTHY slot and wait until the core loop has been played by people.

| | |
|---|---|
| **Fun** | Riding the seam with the gun while a tractor climbs out of the funnel at you; one rocket taking two pieces of a debris field; the storm slamming to a crawl on the hook; watching DOROTHY go up it; the lock tone and the kill shot. |
| **Could frustrate** | Being taken off the wheel when you wanted it; a thumb that cannot hold a small target; taking hits you could not see coming. |
| **Simplified** | The seat change is scripted at the moments it is obvious and one button otherwise. Touch aiming is helped three ways: targets are half as wide again as they look, the sights slow down on a target, and they ride along with it at half its speed. On the critical core they hold for everyone. The autodrive does the driving, never the dodging. |

---

## 5. Controls and HUD

*(2.49 changed the order of the fight, how you change vehicle and what the harpoon is for: [The hunt in five steps](#the-hunt-in-five-steps-249) is right where this differs.)*

**Landscape iPhone, two thumbs.** Portrait works too.

At the wheel:

- **Left thumb, anywhere on the left half:** hold to drive, slide to steer, pull back to brake. Pull back *while* steering to drift.
- **Right thumb:** BOOST, and one large button that is always the next thing to do: GUNS, then HARPOON, then DOROTHY.

On the gun:

- **Either thumb, anywhere:** drag to aim. A drag the height of the screen turns the gun about 80 degrees.
- **Right thumb:** hold FIRE (124 px, where the action button was). The thumb on FIRE can slide to aim, so one hand can track and shoot. Beside it ROCKETS / GUN (88 px) swaps weapon and DRIVE (64 px) takes the wheel.

**Keyboard and mouse:** WASD or arrows drive, Space takes the turret, Shift boost. On the gun the mouse aims (click once to capture it) or the arrows do, click or Space fires, Q swaps weapon, F takes the wheel. Esc or P pause.

**HUD.** Left: hull, and your speed in mph (the plate turns green and reads AUTO while the truck drives itself). Centre: the storm's name, its speed, a pip per band, and one bar: the storm's strength while the guns work on it, then the countdown for whichever step comes next (weakened, hooked, critical). The plate's border turns green while you are inside the danger zone. During the DOROTHY and kill-shot shots the controls fade out. Under it, one line of coaching for this moment. Right: data and pause. The bottom centre of the screen is kept empty because that is where your truck is, or your gun. On the gun the centre carries the reticle, the hit marker and the target plate, and nothing else; hail never lands a star in the middle of the lens.

**Callouts, one at a time, every one read.** The big word in the middle of the screen has a rank: a turn in the fight (TORN OPEN, WEAKENED), a threat (INCOMING, DEBRIS FIELD, CROSSWIND, GET CLEAR, HAIL CORE), a beat (GUNS UP, HOOKED, CORE CRITICAL), or chatter (CLOSE CALL, BOOM, COW, IT IS TURNING, the band cracking, which the sound, the ring and the bar already carry). Nothing is replaced until it has been up 0.6 s, except by something that outranks it; a beat cut short comes back afterwards; a beat that has waited 2.4 s is old news and dropped; chatter that would have to wait is dropped at once. When a band is shot off or the storm is weakened the sky is cleared, and so is anything still queued about it, including a crosswind that was coming. GET CLEAR follows BAND SHOT OFF rather than replacing it in the same frame. Where a callout would overlap the crew's speech plate (it depends on the screen and the words) the plate steps aside until it is gone.

Checked at 667×375, 844×390 and 390×844 by `node tests/layout.mjs`: nothing overlaps, every target is at least 44 px, no text under 12 px.

---

### Sound and the score (2.12)

The live 2.10 build was measured through a tap on its speakers: no music, the same level and colour of noise from the first second of a fight to the last, and a win that was silent three seconds after the kill. The game now has a score. Like every other sound in it, it is synthesised in the browser: nothing to download, it works offline, and it starts on the first tap (a browser rule: no sound before one).

**One tune.** Eight bars over four chords (i, VII, VI, VII, two bars each), a gallop of three, three and two, every held note on the chord under it. `src/score.js` decides what is played and is pure; `src/music.js` is the band, scheduled a fifth of a second ahead on the audio clock from the frame loop, so a dropped frame is never a dropped beat.

| | Key | Tempo | How it plays the tune |
|---|---|---|---|
| **Camp** (title, headquarters) | A minor | 84 | Alone, plucked, every other time round, over a pad. No drums |
| **Skinny Pete** | A minor | 126 | Light: a plucked lead, a backbeat |
| **Big Agnes** | D minor, a fifth lower | 108 | Heavy: brass, half-time drums with the snare once a bar, a bass in three, three, two |
| **The Sisters** | E minor | 138 | The fastest, and the arpeggio is answered a chord tone up, two steps late |

Each band the storm loses makes it 6% faster; the music goes with it, 4% a band.

**It follows the fight.** A change of section lands on the next sixteenth; the tune's bar count never resets, so it carries across a seat change.

| The fight | The band |
|---|---|
| Chasing, out of range | Bass in eighths, hats, a kick: the tune is held back |
| In range, on the gun | The backbeat comes in, the bass gallops, an arpeggio; the tune arrives the second time round |
| Something about to land on you, a later band, a hull under 40% | Pushes harder: sixteenth hats, an extra kick, the bass and pad open up |
| Band shot off, GET CLEAR | A snare roll climbing through each bar over one bass note |
| WEAKENED, the harpoon window | Drops to a suspended chord and a ticking hat that doubles in the last second and a half |
| Hooked, driving the bus in | Everything, four on the floor, the tune from the first bar and doubled an octave up: its moment |
| DOROTHY's ride | No drums or bass: the arpeggio climbing, the pad wide open |
| The kill window | The bass sits on the fifth and wants to come home; snares on the off-beats in the last second and a half |
| The rocket in flight | A roll |
| The kill | The loop stops. A fanfare: the tune's first two bars turned major (keeping its flat seventh), a run up the scale, and the last chord 5.8 s after the kill, which is when the results come up. Then a meadowlark |
| The results | The letter is sounded in the storm's key: one note for a C, a chord for an A, the octave on top for an S, a ring above for a new best. Then the tune again, slow and major, for as long as you stay |
| A wreck | Four notes down, and a low chord left hanging; then the camp's pad |

**Reactive sound.**

- **Wreckage that will hit you pings** (on the gun): the fifth of the key, quicker and louder as the ring closes, lower and doubled for armour. The ring of 2.11 for the ears, for a gunner whose eyes are on the seam.
- **A run of critical hits climbs** the key's pentatonic, a note every half second on the seam; coming off it starts again at the bottom.
- **A hull under 30% has a heartbeat**, quicker the less there is; under 25% the band goes muffled behind it.
- **The band steps back** for a band coming off, a hit, thunder and the harpoon landing, and the wind and the roar give it room: a quarter less wind (which sits where the tune does) and 15% less roar while it plays.

**The Sound button** in the pause menu has three settings: *Sound on*, *Sound on, music off*, *Sound off*. Kept in the save (`settings.music`). With the music off a win still plays its old four notes, and nothing is scheduled.

**Measured, not heard.** `node tests/audio.mjs` renders the score for a whole scripted fight on an offline audio context (the same code and graph the game plays) and measures it, then plays a real fight in the page. Per storm: no clipping (true peak −4 dB or lower on its own bus, −24.5 LUFS, loudness range 7.7), every section audible and each at least 0.02 RMS above 300 Hz, which is all a phone's speaker keeps; on the gun louder than the chase, the line loudest, the harpoon window and the camp quieter; no silent second from the kill through the results; the band follows every phase of a played fight in order; paused it stops; off it schedules nothing; it costs 0.04 ms a frame. In a played fight on the gun, turning the music on leaves the level above 300 Hz where it was (0.09 either way): it takes the room the wind gave up. None of that says whether it is a good tune. That is question 7.

---

## 6. The storms

*(2.49 changed the order of the fight, how you change vehicle and what the harpoon is for: [The hunt in five steps](#the-hunt-in-five-steps-249) is right where this differs.)*

| Storm | Speed | Stages | Temperament |
|---|---|---|---|
| **Skinny Pete** | 100 mph | 2 bands × 230, zone 185 m | Jukes hard and often. Throws singles, then pairs. Crosswinds. Lightning from the second band. The storm that teaches the five phases. |
| **Big Agnes** | 90 mph | 3 bands × 300, zone 240 m | Enormous and slow to turn. Suction reaches 200 m, right where gun range is, so you fight the pull the whole time. Throws whole debris fields across your path with one gap in them. |
| **The Sisters** | 120 mph | 3 bands × 240, zone 215 m | Three to five satellite twisters sweep the ground around her, closing and splitting, inside the range your guns need. Fastest, jukes most. |

Each band you rip makes the storm 6% faster and moves it to a harder attack set. A storm at +1 EF (rematch) has 30% more stability, faster telegraphs and a bigger payout.

The difficulty is what the storm does to you while you hold the zone: the more it throws, the busier the guns are and the longer you have to stay.

---

## 7. Environmental chaos

- **Wreckage** is real objects: hay bales, barn doors, road signs, cars, tractors. It is thrown at where you are heading, corrects in flight, then locks for at least three quarters of a second: that last stretch is yours to dodge. Cars and tractors that land stay on the ground as smoking wrecks for a few seconds.
- **The ranging shot.** The storm's first throw of every fight is one small piece that holds 12 m to the side of the truck all the way down: outside the 7.5 m it hits, inside the 18 m that counts as a near miss. The crew do not shoot at it. So the first thing anyone learns is what a magenta circle means, and that a near miss pays boost, at about 4.4 s, every fight. After it the storm never makes two attacks in a row that throw nothing (lightning, crosswind), so wreckage keeps coming.
- **The storm eats the map.** Barns, silos, trees, fences and cattle in its path are lifted, orbited and flung.
- **Crosswinds** are called a second ahead with an arrow, then shove the truck sideways for a second and a half.
- **Lightning** tracks you, locks, strikes.
- **The debris wall** after every rip.
- **Satellite twisters** (The Sisters), each marked on the ground. A rocket takes one down.
- **The grain elevator** (below), in about a third of chases, or **the power lines**, in about a fifth. Never both.

### The grain elevator

The first set piece: scripted chaos tied to the road. `src/setpiece.js`, tuned by `SETPIECE` in `src/config.js`.

| | |
|---|---|
| **When** | About a third of fights (34%); on the Daily Storm the day's seed decides, so on its days it is in everyone's fight. Never in the first, coached storm. Never before 12 s (the first minute belongs to the ranging shot and the zone). Only in a chase, at the wheel, at speed: never in the finale, never on the gun, never with a debris wall, never with a hail core (nor one due within 12 s), never with a crosswind called. |
| **Where** | 300 m down the road you are driving (the highway or a gravel road, running along it, not crossing it), on the far side from the storm. With no road after 10 s at the wheel, the line you are driving will do. The storm is turned onto it and passes it 60 m off the road, on its own side. |
| **The warning** | As the storm passes (within 90 m), or when you are four seconds out, it starts to go: THE ELEVATOR IS GOING, a creak, dust at its foot, a tremble. Then, as you arrive, ELEVATOR COMING DOWN: three pieces (two pairs of concrete bins and the tin headhouse between them, 20 m apart) come down across the road in sequence, 1.25, 1.7 and 2.15 s after it starts. Each one leans further and groans as it comes, and the strip it will land on is marked on the ground in the storm's magenta, filling from its foot toward its tip, the edge at the tip drawn heavy, flashing in the last 0.4 s. It is timed so that holding your line puts the first piece on you. The camera looks down the road at it, not off at the storm. |
| **The way out** | It falls toward the storm and stops 6 m short of the road's edge: that lane, on the storm's side, is the escape line, and keeps your road speed. The field beyond it is the shortcut: wide open, and off-road (field top speed). The coach line says which: KEEP LEFT, OR TAKE THE FIELD. |
| **The cost** | A piece landing on you: 22 hull and a throw. Pieces lie across the road for 8 s: driving over one costs 45% of your speed, never hull. Then they settle into the field. |
| **The payoff** | Through clean, nothing landed on you: 60% of a boost charge back (as the debris wall) and a little data. |
| **While it is going** | The game does not take the wheel (the automatic swing to the gun waits), GUNS reads NOT NOW, the storm holds its throws, and the hail waits for it. Taking the gun yourself while it is still standing waiting lets it be: it stays where it is, inert. |

### The power lines

The second set piece, on the elevator's code and under the elevator's rules: when it may come, where it stands (300 m down your road, on the far side from the storm), the storm's pass, the escape lane on the storm's side with the field beyond it, the coach line, the held wheel, throws and hail, and 60% of a boost for a clean escape. `POWERLINES` in `src/config.js` holds what differs.

| | |
|---|---|
| **When** | About a fifth of fights (20%). One draw decides the set piece: under 0.34 the elevator, under 0.54 the lines, otherwise none. So a fight never has both, and the elevator's Daily Storm days are the days they always were. |
| **What** | Six poles, 26 m apart, strung with two wires a span, a transformer drum on every other one. Chunky, like the rigs: they have to read at phone size from 150 m. |
| **The warning** | THE LINES ARE GOING: the poles sway on their wires and the wires arc, blue-white. Then POWER LINES COMING DOWN: every strip is marked in magenta at once, down the whole run, and they fill in sequence as the poles go like dominoes. The first has 1.25 s of warning; each one after lands as you would reach it at the speed you came in at (kept within 40 to 90 m/s: a pole every 0.29 to 0.65 s), so every pole has more warning than the one before, never less than 1.2 s. A wire snaps, with a crack and sparks, when either of its poles is down. |
| **Why it is not the elevator again** | The elevator is one decision made in a second. The lines are a lane held for three seconds over 130 m, with the storm's suction pulling you toward it: hold the covered lanes and every pole in the run is aimed at you. |
| **The cost** | A pole landing on you: 16 hull and a throw (a piece of debris, not a building). A downed pole costs 20% of your speed to drive over, never hull. They lie there 8 s. |

`node tests/e2e.mjs` plays both set pieces. The elevator: it creaks and then falls, every piece is marked for at least 1.2 s before it lands, the game never takes the wheel or throws while it falls, a truck on the escape line takes no damage and is paid 60%, and a truck that holds the near lane is hit. It also checks that it cannot come in the finale, a hail core, the debris wall or on the gun, and that the hail waits for it. The power lines get the same checks with six poles, plus: every pole's warning is longer than the last, and over 400 fights' worth of draws the shares come out near a third and a fifth with none in the coached storm. `tests/progress.test.mjs` checks the Daily Storm's days: the elevator on about a third, the lines on about a fifth, never the same day. `node tests/perf.mjs` holds the low tier's frame rate through both.

Every one of these is announced before it lands. Nothing does damage without a telegraph of at least 0.9 seconds.

### Weather

Two things come and go over a fight. Neither does damage; both change what the next thirty seconds are like.

| | What it does | What it never does |
|---|---|---|
| **Hail** | A core passes over for 10 to 13 s, 20 to 30 s into a fight and every half minute or so after, called out as it arrives (HAIL CORE: LOW GRIP). Stones in the air and bursting on the ground, stars cracking on the lens and fading, a hiss and ticks in the sound. The distance closes in to 42%. Sideways grip drops 30%, so the tail steps out further. | Fog the funnel, the ground markers, the wreckage brackets or the HUD. Put a star in the middle of the picture. Start during the finale. |
| **Lightning** | Strikes out in the country every 6 to 13 s (3.5 to 8 s in hail), round the funnel or somewhere you are looking. One wash of light and a fainter return stroke, a third of a second in all; for that moment the murk is thrown open and whatever was out there shows: the funnel, the wreckage in the air, the next town. Thunder arrives at the speed of sound (a strike 300 m off is heard 0.9 s later) and rolls longer the further off it was. | Land within 150 m of you: that is the storm's own aimed bolt, and it has a marker. Strobe. Flash the whole screen white. |

Calm mode (the pause menu, or the system's reduced-motion setting) cuts the flash to 40% with no return stroke, spaces the strikes out, and thins the stars on the lens.

Everything is pooled, a draw call each: 16 thrown objects, 28 tracers, 44 sparks, 44 pieces of debris, 4 rockets, 4 blast rings, 96 dust sprites, 22 flashes, 520 hailstones, 8 stars on the lens. Weak GPUs get a lower-detail tier automatically, with fewer of most of them.

---

## The living world (2.20)

Environmental art only: nothing in this section collides, is eaten by the storm or is read by the game.

| | What | How |
|---|---|---|
| **Standing crops** | Within about 50 m of the camera the fields stand up: each clump the colour of the field it grows in, darker at the root and lighter, warmer at the head, the tips catching the gold behind the storm. A breeze runs over them; the storm's inflow leans them toward it (a lean about the root, never more than about 50 degrees), harder the nearer it is; they are pressed flat at its foot, where your truck goes through, and inside every telegraph, so a mark on the ground is never hidden in the crop. | `src/crops.js`: one instanced mesh of crossed cards on a 56 x 56 grid of 1.9 m cells that follows the camera; the CPU refills only the cells that scroll in; the stalks are cut out of the cards in the fragment shader; all the motion is in the vertex shader. The field colours and where crops grow (not on tracks, water, sand or rock; thinner on bare earth and under trees) come from a 512 x 512 crop map written while the ground is baked (`World.cropMap`). Lit by the ground's own light (`LIT`, `HEAD`, now exported from `src/world.js`). |
| **Roadside** | Power lines down every other road, 16 m off its centre (clear of the set piece's lane at 11.5 m): a pole, crossarm and insulators every 40 m and three wires sagging between. Fence runs of 60 to 220 m along most roads, 12.5 m off the centre. Neither at intersections, in towns, by the highway or at farms. | Two deco kits, `span` (one span is one instance, wires included) and `rail`, placed in `World.layout` and drawn with the vegetation's distance culling. |
| **Dust** | Every rear wheel throws a trail that thickens with speed: heavy on gravel, light on tarmac, three times as thick in a slide, in the colour of what it is thrown off; it lags behind what threw it and drifts toward the storm in its inflow. The convoy's wheels too, lighter. | `Fx.trail()`, its own random stream so a trail never reshuffles the draws the fight makes from `Math.random`; puffs can now drift (`puff(..., vx, vz)`); the pool is 150 puffs (72 on the low tier). |

**The low tier** keeps the power lines and the dust (at under half the rate) but not the standing crops or the fence runs: measured with `tests/perf.mjs`, those two together cost it 3 to 5 frames a second in the chase and up to 10 through the set pieces; without them it measures the same as before within the machine's noise.

## The convoy (2.19)

The three crew vehicles share the rigs' kit (`wheelParts`, `grime` and `lite` exported from `src/rig.js`): each is built as parts by material (painted, chrome, glass, lamps, tread, rims) and drawn as one mesh per material, reflecting the captured storm; one Lambert on the low tier. Every vehicle has bevelled tail lamps, a plate and mud flaps at the back.

- **Winch's harpoon truck:** a tread-barred steel deck, toolboxes either side, the launcher on its pedestal with an amber housing worn at the edges, banded barrel mounts, and the cable wound on the drum.
- **Doc's science bus:** a window for each bay with pillars between, a slatted grille, an emergency door with its own window, the roof rack with the dish, the horns, the red equipment box and DOROTHY's canisters.
- **Sparks' rocket camper:** a hood bulge, the shell with its side and cab-over windows, a back door with a window and a chrome handle, a roof vent, the blue cooler, and the pod with ringed tube mouths.

Where you sit (the eye), where the launcher fires from, the headlamps and the beacon are where they were: every seat in the finale is unchanged.

## The Whippet and the convoy (2.32)

Judged where they are played: at the chase camera, 20 to 30 m off, from behind and above (`tests/modelshots.mjs` now shoots the convoy too, alone and in formation round the rig). Each was built outline first, then colour, then the tail.

**The Whippet** (`whippet.py`): a desert prerunner stripped to its frame. The frame is the body: floor rails, a main hoop and a front hoop, roof rails, stays down to the tail, an X behind the seats, all in cream tube. What bodywork there is, is teal: a tapered fibreglass nose with a cream stripe and a number disc, a side panel each side (where Plating bolts on), a roof skin, and a pod over each side of the rear frame with the tail lamp in its end. Two seats with red harnesses, a dash and a wheel. The front wheels stand on double arms with yellow coil-overs up to a strut bar over the nose; the rears on trailing arms. A tube bumper carries two round lamps where the game draws their glow. In the tail: a whip with an orange pennant on the corner (behind the gunner: on the nose it stood in the sights), the engine with chrome rocker covers and an air cleaner, megaphones, red fuel cells on the pods, and the spare laid back on a rack, on a steel wheel in the body's teal, because from behind it is most of what you see. Four round amber lamps on the main hoop. A desert tyre on a spun alloy with a teal clamp ring.

**Its turret.** The ring is 1.40 above the ground behind the seats, under the roll cage, and the old barrel passed under the hoop. The modelled turret elevates, so it stands on a four-legged tower from the frame to a head 0.55 above the ring, with a floor for the gunner; the game draws the turret at four fifths the size on that head (`meta.turret`), and it turns all the way round above the lamps. The muzzle the game fires from has not moved. Its gun is the long autocannon, longer than the launcher beside it.

**Winch's harpoon truck** (`harpooner.py`): a 1970s medium-duty flatbed. An upright cab behind a long tapered hood, round-topped front fenders, a chrome grille shell, five roof clearance lamps, a chrome stack up the cab's back, saddle tanks with steps; a plank deck with lockers under it; a hazard apron, lamps, plate and flaps on the tail. The launcher is the family's at 1.6 times the size, on a bolted pedestal, elevated 12 degrees and lying in a crutch at the front of the deck; the drum is at the tail on amber stands with its motor, the line run from the harpoon's slip ring round a fairlead back to it. Wheels in red oxide.

**Doc's science bus** (`sciencebus.py`): a conventional short school bus. A crowned roof with turned eaves from one cross-section, a narrower crowned hood, separate front fenders; five windows a side on a dark band, an entry door, two rub rails, pillar and cross-view mirrors; a chrome-framed grille. The tail is what you see when you drive it: the emergency door outlined in reflective yellow, a window either side, four warning lamps over it, tail and reversing lamps low, the stripe carried across, a ladder up to the roof. On the roof: a slatted walkway with rails, DOROTHY's three green canisters in a banded hazard cage at the back, a cream dish tipped up toward the camera, a beacon, a red spares case, a radome and an instrument mast.

**Sparks' rocket camper** (`camper.py`): a square-bodied grey pickup, crowned and fitted to a skin as the Mule is, under a cream slide-in camper that hangs over the cab: a brown stripe with a tan pinstripe, siding ribs, louvred windows, marker lamps, corner jacks, a back door, a propane bottle on the bumper, a ladder up to a railed roof with the blue cooler strapped down, a vent and a TV aerial. The pod is on a tube frame, tipped up ten degrees: olive with a hazard band, yellow-ringed mouths with pink tips, four dark tube ends behind.

**What was found by sitting in them.** The first build of the truck had a travel hoop over the barrel with the beacon on its crown: from Winch's seat that was an amber lamp and a black bar dead ahead of the sights. The rest is now a crutch that does not stand above the barrel, and the beacons on the truck and the camper are on masts behind the gunner (a model says where: `meta.beacon`). The camper's pod, raised to the point the rocket leaves from, put its top in the bottom of Sparks' view; it sits 0.4 back and 0.2 under that point instead. Both seats now see what they saw in 2.31, level and aimed. This is rule 6 of the standard.

**Cost** (`tests/perf.mjs`, which now also puts the rig and all three convoy vehicles in the frame at once and holds them to a budget): the rig and the convoy are 60 thousand triangles in 36 draw calls (2.31: 47 thousand in 39). On the low tier in software the frame rate with all four in the frame is level with 2.31's (27 to 30 frames a second against 26 to 28), and an ordinary chase is within one frame a second of it (18 to 19 against 19 to 20). The seven model files are 3.2 MB, about 700 KB compressed (2.31's three were about 400 KB): the price of four more vehicles, less what dropping the normals saved.

## The modelled vehicles (2.31)

**The critique the Mule was reworked against** (2.30, looked at in the game, `tests/modelshots.mjs`):

| What was weak | What was done |
|---|---|
| The turret was a 2.7 m tube with a cone on it: it passed through the cab roof and the light bar when trained forward, and through the cradle when trained aft | A launcher that elevates on trunnions, held at 18 degrees; nothing below 0.9 m reaches further than 0.48 m from its axis, and the bed is laid out round that sweep |
| Slab sides: the body was an extrusion, flat from sill to belt | One `skin(y, z)` surface: the flank barrels, the fenders swell over the arches, the nose tapers in plan, the hood and roof are crowned; stripe, seams and handles are fitted to it |
| The tyres stood 0.4 m outside the body (a monster truck's stance) | The track is the model's own (`meta.track`); pocket flares cover the tyre, which stands 6 cm proud |
| Glass was black slabs laid on the paint | Each pane in a rubber surround; wipers; towing mirrors on arms |
| The tailgate, the end you follow, was a blank panel | A stamped panel, a handle in its recess, the cream stripe wrapped across it, lamps in chrome bezels with reversing lamps, a step bumper with its pad and plate, a hitch, mud flaps |
| The cradle and the turret floated 0.5 m above the bed floor; the canisters were where the turret turns | A pedestal bolted through the floor carries the turret's race; the canisters are racked at the tailgate on a shelf with legs, banded, strapped down, in a hazard cage with the beacon's post on its corner and an anemometer on the other; a tool chest across the rails |
| 2.30 dropped the brush guard, the flaps and the aerial the block-built Mule had | Back, as tube work and as parts with mountings |
| Dark trim was drawn in the paint's satin; no occlusion but a top-to-bottom gradient | A matt `trim` class of its own; occlusion baked per corner, so the bed is deep and the arches dark |
| The Plating 3 window guard was drawn inside the cab | The model says where it goes (`meta.guard`); so do the flank plates and the exhaust tips |
| Wheels: spokes were flat sticks, the tread a ring of paddles | A tyre with a section and a block tread; a white eight-spoke steel wheel with a drum behind it, a hub cap and nuts |

**The Bulldog** (`bulldog.py`): a home-built armoured interceptor on a one-ton chassis. One faceted hull from nose to tail (glacis, windscreen plate, roof, rear deck) whose cab sides lean in; fender decks out over the tyres with bolt rows along them; hinged skirts over the rear wheels and the lockers, with an amber edge, and steps up to the door; the front wheels open under brow plates, because they steer. The face is a radiator behind armoured slats in a narrow snout, and the plough: two amber-and-black blades in a vee on a beam that also carries the lamp pods, their guards and the tow shackles. Slit glass in bolted frames, the windscreen's two under shutters propped open; an engine hatch with louvres on the glacis; a snorkel; a roof hatch, a ventilator, and a rack of four caged amber strobes. On the tail: the armoured door, fuel and water in carriers either side, lamps in cages at the ends of the fender decks, a hazard beam, stabiliser legs, and twin stacks through heat shields. A mud tyre on a drab two-piece wheel with a ring of clamp bolts and a proud hub.

**The turret** (`turret.py`): what it is and why each part is there is written at the top of the script. It is one asset on both modelled rigs, with a gun per rig: the Mule's belt-fed machine gun with its can and belt, the Bulldog's six-barrel rotary with its motor, chute and can. The Winch upgrade still winds more cable on the drum (the wraps are their own part and grow about the axle). The vehicle provides the seat: the Mule a pedestal through the bed floor, the Bulldog a doubler plate on the rear deck.

**How they are drawn** (`src/rig.js`): a body is five meshes by what a surface is (paint, matt trim, steel, glass, lamps), a wheel three, the turret three; the low tier draws the lot in one Lambert, and the baked occlusion is what keeps the form there. A model file is format 2: indexed, in integers, with a palette and an occlusion value per vertex (the Mule is 0.9 MB where 2.30's was 1.3 MB for under half the triangles; compressed, the three files together are about 400 KB). Budgets, the turret's sweep, the `meta` a model carries and how a vehicle is judged are in `art-direction/models/STANDARDS.md`. The Mule is 14.8 thousand triangles and 2.7 thousand a wheel; the Bulldog 10.6 and 2.7; the turret with a gun 5.8.

## The rigs (2.18)

Each rig is four meshes: painted body (satin), chrome (bumpers, grille slats, mirrors, roll cage, rims), glass (near-mirror, so the cab windows show the shelf and the gold strip) and lamps, all reflecting `Sky.capture()`'s storm cube; the low tier draws them in one Lambert. Every panel is a `bev()` box, its bevels a lighter shade of its paint. `ao()` darkens the colours under the body and `grime()` (in `src/rig.js`) pulls them toward dried mud below the sills, heaviest at the bottom. Tyres have 14 tread blocks (8 on the low tier) and steel rims with five lugs a side; each wheel is a group, turned and steered as one.

- **The Mule:** a power bulge on the hood, a chrome-slatted grille, cab glass all round, bed rails, a tailgate with a dark panel and a chrome handle, a chrome rear bumper with a step pad, the probe cradle with its canisters, mud flaps, a plate.
- **The Bulldog:** riveted armour skirts, slots in the wedge nose, slit windows, a rear armour door, jerry cans and exhaust stacks either side of it.
- **The Whippet:** a tube roll cage with a brace, bucket seats, the spare leaning on the cage, a red fuel cell, tube bumpers front and back.

The turret is bevelled amber with the cable wound on its drum. The turret, wheels, lamps and muzzle are where they were: handling, aim, the cable and every glow are unchanged.

## The weapon in your hands (2.17)

You look down each weapon from behind and above, so that is where its detail is: the back plate and its buffer, spade grips with knurled rings and the butterfly trigger, the top cover with its hinge and latch, the rear sight leaf, the ammunition can with its latch, handle and stencil band, and a belt of brass rounds in steel links from the can into the feed. Down the barrel: the Mule's perforated jacket and slotted flash hider; the Bulldog's six barrels with three clamps, the motor behind them and a feed chute from the can; the Whippet's long barrel, chromed recoil sleeve, slotted brake and box magazine. The rocket pod's four tubes have yellow-ringed mouths and chevron-striped straps; Winch's launcher has its cable wound on the drum.

How (`src/geo.js`, `src/gunner.js`): `bev()` is a box with every edge chamfered, the bevels in a lighter worn colour, so the light catches the edges as it would on painted steel; `ao()` darkens the colours low down and between parts. Each weapon is two meshes, painted (satin) and steel (metallic, reflecting the sky), the low tier one Lambert material for both. The reflection is the storm as it is now: `Sky.capture()` renders the dome alone (layer 1) into a 64-pixel cube twice a second where the camera is, so steel shows the shelf and the gold strip under it, not the clear morning the stock cube map was baked from. Every muzzle, spinner and rocket tip is where it was, so recoil, flashes, the minigun's spin and the rack's loaded tips are unchanged.

## Storm Footage: the chase, the fight, the finale (2.29)

The ask: the drive to the storm had room to use the driving; the fight on the gun should be physical and about firepower; and the finale (harpoon, DOROTHY, the kill shot) was easy as can be, the same every storm. And the look should carry the hook.

**The chase.** The storm decides each turn `FEEL.forecastLead` (3.2 s) before it makes it, within `forecastRange` (640 m), and shows it: a magenta line on the ground (flat stripes with standing fins) that runs on and bends, an arrowhead, and a column of light where it will be a few seconds after the turn. From the wheel the line runs away from you and packs into the horizon, so the beam is what you read at range; the call names the side as you see it (IT TURNS LEFT). Crossing into the zone at `interceptAngle` (50 degrees) or more off its track is an **intercept**, once a phase: a boost, a rocket, data, and `ambushSeconds` (5) of `ambushMul` (1.5x) damage on the gun. Dirt **ramps** are laid in the fields ahead of you while you are above 20 m/s (every 5 to 9 s, 170 to 240 m ahead, never on a prop or within 90 m of the storm, six at most). Over one above `rampMinSpeed` and you launch; the air charges boost; AIRTIME! after 0.55 s; land within 20 degrees of your track for CLEAN LANDING and another boost, or land rough and lose 28% of your speed.

**The fight.** Critical hits charge **OVERDRIVE** (`overdriveCrits` 40): R, or its button, doubles the rate and adds half again the damage for 4 s (BRRRT!). Every twelfth crit stops the frame for 50 ms and blows a chunk out of the funnel. Partway through a phase the storm **grabs** the truck (Pete, the Sisters and Old Midnight at half strength, Agnes at two thirds and one third): it drags you toward the funnel; put 12% of the phase into its heart in 3.2 s and you BROKE FREE, or it keeps you: 14 hull and flung.

**The finale can be failed.** No homing and no lock. The harpoon flies where the sights are at 140 m/s and drops; the kill rocket flies straight at 220 m/s. The glow does not sit still (each storm's `twist.jink`), and a pip shows where it will be when the shot gets there: the glow's path is known, so it is played forward, not guessed from its velocity. Two harpoons, two DOROTHY drums, two rockets (`FEEL.harpoonShots`, `dorothyDrums`, `killRockets`). DEPLOY is on a needle that sweeps across a gauge: in the green (its top 22%) or she tumbles. The core is walled shut and opens in beats (0.9 s in every 2.4); a rocket fired into the open wall is let in even if the wall would close while it flies; into a shut wall it bursts on it. Miss every try, or let a window run out, and the storm **tears free**: back to the chase with 45% of the phase's strength. The launchers are zeroed at the glow's range: the shot leaves the muzzle for the point the sights are on out there, not along a line parallel to them a metre or two off. Shots are stepped 2.5 m at a time, so a long frame cannot carry one through the glow. The Sisters' sisters orbit the harpooned storm at about 55 m/s on a breathing radius (`Mission.satAt`), and the pip leads them on that orbit.

**Each storm plays its finale differently** (`twist` in `STORMS`). Skinny Pete ropes out: his wall's open beat shortens as the window runs down. Big Agnes pulls harder when she grabs, twice a phase, and her ring drifts with her bulk, so DOROTHY's drop zone moves. The Sisters' heart hops to a sister every other 2.2 s beat, but never while your shot is in the air: it waits for the shot to land. Old Midnight's wall opens only in its lightning.

**The look: Storm Footage.** The world is drawn through one grading pass (`src/film.js`) like 16 mm chase film from 1996: greens to olive, saturation down, a green-amber cast, contrast with lifted blacks, a vignette, grain heavier in the shadows, and halation round the lights (off on the low tier; the grain is still in calm mode). The magenta heart and the telegraphs keep their full colour, because they are gameplay. The interface is a camcorder's: Big Shoulders Display and Barlow Condensed on square plates, REC and a running timecode on the title, viewfinder corners, and comic bursts (Bangers, halftone, ink) on the beats that matter: INTERCEPT!, AIRTIME!, GRAB!, BROKE FREE!, TORN OPEN!, WEAKENED!, HOOKED!, MISSED!, TORN FREE!, BRRRT!. One shout at a time: the callout steps aside while a burst is up. The crew are seen on their barks, as ink busts. The vehicles move toward the references without copying any: your Mule a red pickup, Winch's truck faded yellow with an ink stripe, Doc's an instrument van, dark with a red stripe and dishes, DOROTHY in a yellow roll cage. The logo and the icon are redrawn to match.

Measured (tests/fullfight.mjs, two seeds per storm and gunner; its finale aimer leads the pip with a thumb's error): a sharp gunner wins every fight, S or A; a thumb wins every fight, A or B; a novice wins Pete and Agnes every time, B, and loses one in two on the Sisters and Old Midnight, where the storm tore free and came back. Until 2.29 nobody lost a finale. A perfect aim hooks the Sisters 20 times in 20 (sisters included).

`window.__G.debug` (`src/debug.js`) takes the game to the moment before each beat (airtime, torn open, the kill shot, torn free, a wreck, a win) and lets the game's own code play it; the shot list in `art-direction/shots.json` and the tests use it.

## Coming apart (2.16)

`fx.blowout(x, y, z, size, color, k)` in `src/fx.js`: the one effect for the storm being hurt, from pooled parts the game already has (flash sprites, dust puffs, debris chunks, sparks), lit and fogged like the storm, and smaller on the low tier. It replaced the energy flipbook, a looping six-petal magenta outline that stayed the same size for its whole life: on the 2.15 lighting it read as a flat flower stamped on a storm that is otherwise volumetric and backlit. Where it plays, and how big:

| Moment | size, colour, k |
|---|---|
| It cracks (two thirds, one third) | 22, amber then magenta, 0.35 |
| The harpoon bites | 18, amber, 0.5 |
| DOROTHY: the core goes critical | four up the funnel, 16, magenta, 0.4 |
| Torn open (a phase lost) | 40, magenta, 1, with the explosion and the gash in the funnel |
| It dies | 60, magenta, 1 |

The energy flipbook is no longer loaded (0.6 MB less to download before the first storm), and since 2.21 its files are gone from `assets/fx` and the catalogue.

## The light (2.15)

The world around the monster is lit to make it look enormous. One idea, everywhere: the light comes from behind the storm as you see it, low, under the shelf.

| | What it does | Where |
|---|---|---|
| **The gold horizon** | The strip of clear sky under the shelf goes a dusty gold (`#c9a466`, not orange), strongest in the storm's direction from the camera and a quarter as strong behind you; the shelf's underside catches it | `src/sky.js` dome |
| **The silhouette** | The funnel's edges take a faint gold rim (the cube of the rim term) against it; its body keeps its cool, dark tones, and its heart, cracks and lightning are untouched | `src/tornado.js` |
| **The shadow** | The storm's shadow on the ground is reached toward the camera (stretched along the line to the storm, offset 1.4 shadow radii toward you), down to 46% of the light at its core, falling off over 4.5 radii, with a broad 80% shelf shadow out to 9; cool in the shadow, faintly warm where the light still reaches | `src/world.js` ground and roads |
| **The vehicles** | The same shadow, worked out for whatever the camera follows, dims the sun (to 30%) and the sky light (to 72%, cooled): your truck and the convoy darken with the ground under them. The sun swings round to behind the storm and drops low, so it rakes | `src/sky.js` |
| **The haze** | Distant ground toward the gold horizon fogs warm (`#9c9072`), the rest stays the storm's cool fog | `src/world.js` |

All of it fades in with the storm (`uGoldK`: the sky's storminess times the storm's fade) and out when it dies. No new pass, render target, mesh or texture; a few lines of arithmetic in shaders that already run, the same on the low tier. Measured with `tests/perf.mjs` on the low tier: medians 29 to 32 fps after, 28 to 31 before (two runs each).

## The monster (2.14)

The ring is gone. The storm used to wear its health as a glowing band around the funnel, a target hung on it; now the funnel is the target and shows everything itself, in the shader (`src/tornado.js`), at no extra cost in meshes:

| | What you see |
|---|---|
| **Its heart** | A molten magenta glow, white at the centre, on the funnel's wall at the phase's height, on the side toward you (on the gun, where the sights' critical point is). It pulses, faster the angrier it is. Dim from outside the danger zone, bright inside it, bright and wide in the finale where it is the harpoon's and the kill shot's mark. |
| **Its wound** | Cracks of the same light spread from the heart as the phase's strength goes, and flare when it is hit: by one third left they reach a long way round the funnel. |
| **Lightning inside it** | Every few seconds pale veins crawl through the whole funnel, more often the angrier it is. |
| **Torn open** | Losing a phase opens a gash where the heart was, white-hot at the edges with the sky showing through, which heals over in about two seconds and moves with the storm; it roars (a low growl sliding down, with a rasp), and it does at WEAKENED too. |
| **Rage** | Each phase lost makes it darker, writhe harder and throw its lightning more often. |

Nothing about the fight changed with it: the phases, their strength, the part of the funnel that takes full damage and the critical point are those of the band and its seam. What is new is that a round on the rest of the funnel glances. The lines widen and fade with distance so they never sparkle on a phone.

## 8. Crew and rigs

Pick up to two to lead. A tap on a crew card stands a leader down, or steps someone up while there is room; with two leading, anyone else is refused (a deny sound, and the header says to stand one down) until you make room: a choice is never swapped out behind your back (until 2.13 picking a third silently dropped whoever had led longest). Any save's crew list loads: unknown names and repeats are dropped, and a damaged one falls back to Doc and Winch.

| Crew | Role | Effect |
|---|---|---|
| Doc Vane | Scientist | DOROTHY weakens the storm further; 3 s longer for the kill shot |
| Winch Okafor | Harpooner | more time to land the harpoon; the line holds 2 s longer |
| Sparks Marín | Engineer | hull slowly repairs; boost recharges 35% faster |
| June Bug | Gunner | guns reach 30% further and hit harder; 20% more Data |

Rigs: **The Mule** (balanced), **Bulldog** (most hull, shrugs off suction and crosswind, slow to turn), **Whippet** (fastest, drifts tightest, fragile).

Everyone rolls out, a vehicle each: June Bug on your rig's turret, Winch in the harpoon truck, Doc in the science bus with DOROTHY racked on the roof, Sparks in a camper with a rocket pod bolted to it. They flank you on the chase and hang back from the funnel. You never command them; when a phase is theirs you take their seat, and that vehicle closes to range and holds still while you work. The two you pick lead: their perks apply.

Upgrades (Data): Winch (the line holds longer), Ordnance (guns hit harder, one more rocket in the rack), Plating (hull), Turbo (boost).

---

## 9. What was cut or postponed, and why

| | Decision | Reason |
|---|---|---|
| The orbit-against-the-spin tether fight | removed | it was the targeting puzzle |
| The town timer | removed | a second clock on top of a chase is noise; the danger is now physical |
| Ground Anchor and Thumper gadgets | retired | they served the tether fight. Old saves that own them still load; the slot is simply unused |
| Drive-through-the-eye finisher | replaced by the final kill shot | one spectacular ending, earned by the same move as the other bands |
| Floor-it-to-rip harpoon (version 2.0) | replaced | the harpoon now slows the storm and sets up the rocket kill shot, as the player asked |
| Rockets as the main damage (versions 2.0, 2.1) | removed | the player asked for guns to do the weakening and the rocket to be the kill shot only |
| DOROTHY as an opener or optional booster (2.0, 2.1) | moved | it is now phase 4: after the harpoon, as a cinematic, before the kill shot |
| Guns that fire themselves (2.0 to 2.2) | replaced | it was hard to tell they were doing anything, and the fight was mostly waiting inside a ring. The crew still cover you at the wheel; the storm only falls to you on the turret |
| BURST | removed | with the trigger in your hand there is nothing for it to do |
| Driving and aiming at once | never added | two thumbs cannot do both well on glass. One seat at a time, and an autodrive for the other |
| Pistol, rifle, sniper, grenade launcher, minigun | postponed | four weapons that each do a different job beat eight that differ by a number |
| COLD FRONT, CORKSCREW | postponed | designed, not built: wait for people to play the core loop |
| New regions, cosmetics, achievements | not started | the brief ruled them out until the core is fun |
| One callout slot, last call wins (to 2.6) | replaced (2.7) | measured: up to eleven callouts a minute were overwritten before they could be read, BAND SHOT OFF by GET CLEAR in the same frame every time. Now ranked and queued (section 5) |
| BAND CRACKING and BAND FAILING as headline callouts | demoted to chatter (2.7) | they lost the channel to every threat; the crack you hear, the ring and the bar carry them |
| A random first attack | replaced by the ranging shot (2.7) | measured: the first wreckage could take 23 or 41 seconds when the dice rolled lightning and crosswind |
| `driftGrip` | removed (2.7) | a tuning number nothing read |
| The results screen's data breakdown (storm data, storm destroyed, hull intact) | folded into one line (2.8) | the screen now reads the fight back; the data is one total under it |
| A grade for a wreck | not given (2.8) | a letter has to be earned; the wreck keeps its advice line |
| Leaderboards, accounts, sending a daily result anywhere | not built (2.8) | nothing leaves the device. The share text is the leaderboard |
| The Daily Storm for a brand-new player | held back until the first storm is beaten (2.8) | the day's storm can be The Sisters |
| The grain elevator on the gun, or the autodrive dodging it | never (2.9) | the autodrive does not dodge; a set piece is something you drive through, so it only comes at the wheel and the game will not take the wheel while it falls |
| Rubble that hurts | not built (2.9) | the pieces lying across the road cost speed, never hull: the damage is for being under one as it lands, which you were warned about |
| Power lines falling in sequence | built (2.10) | postponed in 2.9 for one set piece at a time; the person asked for it next |
| Poles on alternating sides, a slalom between them | not built (2.10) | at 140 mph a gate every 26 m is 0.4 s: nobody weaves that on glass. One lane, held, is the test |
| Live wires on the ground that hurt | not built (2.10) | damage with no clear edge. The wires snap and arc for show; only a pole landing on you costs hull |
| Two set pieces in one fight | never (2.10) | one draw decides which. A fight has room for one piece of scripted chaos |
| A harpoon lock on a storm Winch cannot reach | removed (2.11) | measured on the live build: LOCKED at 0.4 s, the trigger refused for up to 5.2 s of a 7 s window. The reticle now says only what is true, and the window waits (at most 6 s) for his truck |
| Hull lost while the autodrive was driving into something | removed (2.11) | a crash you did not steer is not your mistake. It still costs the speed |
| Ground markers as the only warning on the gun | replaced (2.11) | the gun camera looks up; the marker is under the truck. The piece that will hit is ringed in the sky, with a closing ring, and the coach line says so |
| A tractor only a rocket could stop | changed (2.11) | 170 hit points against 1.9 s in the air: with the rack empty it was a hit nothing could prevent. 80, and 0.3 s longer in the air on the gun |
| D for a first win | changed (2.11) | three real-input first wins graded C, D, D. The bottom of the scale was moved (section 2); par, S and A were not |
| Every throw at a truck on the gun aimed at it | changed (2.11) | it cannot dodge and holds a steady line, so every one arrived: Agnes, one every 3 s. Now at most one piece per attack, never two attacks running; the rest land beside the truck |
| A near miss for a piece thrown beside the truck on the gun | not counted (2.11) | nothing was dodged. A near miss is still something you drove |
| The crew's shell spent on a piece that was going to miss | changed, on the gun (2.11) | 6.4 s to come round again there; it is kept for one that will hit |
| Taking less damage on the gun (a flat discount) | not done (2.11) | it hides the problem. The pieces are fewer, slower, rarer after a hit, marked and shootable instead; a hit still costs what it says |
| Crosswind arrows repeated in the gun's sky | not done (2.11) | a crosswind shoves the truck, which the autodrive is driving; on the gun there is nothing to do about it. It is still called |
| A dodge button on the gun | never (2.11) | one seat at a time. DRIVE is the dodge, and it sits beside the trigger |
| Adaptive music, a longer win sting | built (2.12) | the live build's audio was measured flat (no music; the win silent after 3 s). Postponed in 2.11 for fairness on the turret |
| Recorded or generated music files | not used (2.12) | everything else is synthesised and works offline with nothing to download; a file cannot change a note when the fight changes, and stems would be megabytes on a phone. The band is 26 kB of code |
| A different tune per storm | not built (2.12) | one theme you can learn, three ways of playing it. Three tunes would be three you cannot hum |
| A volume slider | not built (2.12) | one button, three settings, no new row in the pause menu at 667×375 |
| The band stepping back under every callout | not done (2.12) | a callout is read, not heard. It steps back for the sounds that carry information |
| Music before the first tap | impossible | browsers do not allow sound until the player has touched the page |
| Stereo, haptics | not started | one speaker on most phones held sideways; haptics need a native wrapper on iOS |

---

## 10. Technical notes

Three.js on WebGL2, plain ES modules, no build step, offline from the Home Screen. The overhaul reused the terrain, sky, props, rigs, convoy, funnel shader, audio synthesiser, input layer, save format and menus. The mission rules (`src/combat.js`) were rewritten; the driving model, HUD and effects were extended.

```
src/config.js    every tuning number, storms, rigs, crew
src/combat.js    the mission: storm AI, wreckage, the two seats, DOROTHY, harpoon, surge
src/tether.js    the harpooned storm fighting the line: lunges, telegraphs, escalation, fairness (pure maths, tested under node)
src/gunner.js    the turret: aim, hits and criticals, rockets and lock-on, autodrive, the weapon you see
src/weather.js   hail cores and ambient lightning
src/setpiece.js  the set pieces (grain elevator, power lines): placed on the road ahead, the storm's pass, the telegraph, the fall, the escape line
src/rig.js       the truck: model, handling, drift, boost
src/tornado.js   funnel, bands, debris, skirt (shaders)
src/fx.js        pooled wreckage, tracers, sparks, debris, rockets, explosions, telegraphs, cable
src/convoy.js    the camper truck and the bus
src/world.js     terrain, ground texture, roads, towns, props
src/sky.js       sky dome, wall cloud, rain, light
src/audio.js     synthesised engine, wind, guns, explosions, and the pings, rings and stings tuned to the storm's key
src/score.js     the score: the theme, each storm's key and tempo, which part of it the fight is in, the fanfare (pure)
src/music.js     the band: plays the score on the audio clock, live or offline
src/hud.js       in-mission HUD     src/ui.js   title, headquarters, results, the Daily Storm, Share
src/grade.js     the letter for a fight and the line that would have raised it (pure)
src/daily.js     the Daily Storm: the Denver day, its seed and streams, the streak, the share text (pure)
src/save.js      the save, and migrate() for every older one
src/main.js      boot, the three cameras (chase, gun, cinematic) and the swing between them, frame loop, resolution governor
```

**Tests.** `node --test tests/*.test.mjs`: the tether's movement, the truck's handling, saves (a real version 1 save), grades, the Daily Storm and the score (every note in the key, the same bar always the same notes), under Node. `node tests/e2e.mjs`: the finale on every storm, the seat-change reasons, the cinematics, the turret's fairness rules (the harpoon out of range, the ring on a piece that will hit, the breather after a hit), the Daily Storm (one scored attempt, the same fight at two frame rates, Share) and a version 1 save loaded cold, in a browser. `node tests/fullfight.mjs`: whole fights by the test aimer at three skills (sharp, thumb, novice: `SKILLS=`, `AIM=deg,delay,rest`), read the way the results screen reads them. `node tests/firstminute.mjs`: the first minute of every storm, played by a scripted player at two gunning skills, every beat timed and every callout checked for being read (`AUDIT=1` prints the timeline). `node tests/audio.mjs`: the music, rendered offline for a whole fight and measured, then followed through a played one (`OUT=<folder>` saves the render as WAV). `node tests/layout.mjs`: the interface bar at the three sizes (`SHOTS=<folder>` saves screenshots). `node tests/driving.probe.mjs` prints the handling numbers.

**The test clock (2.11).** `G.fast`, the tests' fast-forward, stepped the mission at a fixed 1/60 s but left the effects (which carry thrown wreckage) on the real frame time. In a headless browser at 25 frames a second the wreckage ran 20 to 40% ahead of the truck and landed in front of it: about half of every throw "missed" in tests, and none did in play. Every full-fight number from 2.7 to 2.10 was measured in that kinder game, which is why the suites never saw what a played fight showed. Both clocks now take the same step, and the numbers in this document dated 2.11 are measured after the fix.

**Data.** Every band breaks into twelve shards of the storm's pay that fly to the truck, and each is counted as it lands. A fight that ends while shards are still flying (the last band always does: it ends the fight) is paid what is in the air at that moment, once, so the HUD, the results and the save agree. Until 2.13 the last band's shards landed after the fight had been banked and were lost: 60, 110 or 180 data from every win. After the result nothing pays: not a shard, not a second completion. `tests/e2e.mjs` checks it on every storm.

**Saves.** Same key and shape as version 1 (`tornado-hunter/v1`). Data, kills, owned rigs, upgrades and crew carry over. The `winch` and `cable` upgrade levels keep their value and now mean "the line holds longer" and "ordnance" (guns hit harder, one more rocket in the rack per level). Fields are only ever added: `seen` (2.7, the cinematics watched), `grades`, `daily` and `streak` (2.8), `settings.music` (2.12). `migrate()` in `src/save.js` fills in whatever an older save lacks and turns anything unreadable into a fresh start; `tests/fixtures/save-v1.json` is a real version 1 save, loaded by the unit tests and cold in the browser.

---

**Measuring a phone (2.33).** `?perf` on the address loads `src/perf.js`, which puts a plate at the right edge: frames a second, frame time (the mean over half a second, and the worst frame in it: the hitch you feel), the render scale the resolution governor has settled on (`low` on the low-detail tier), and per frame the draw calls and triangles, counted over the whole frame (the storm's reflection, the scene, the film pass), not only its last draw. Values turn amber under 50 frames a second or for a 50 ms frame, red under 30 or for 100 ms. Wide screens have it under REC; tall ones in the band between the gun's callout and the wheel's, below where a bark reaches. It sits under the HUD, so anything the game says draws over it; it never takes a touch, and it steps aside over a menu. Without `?perf` the module is never fetched and the renderer counts as it always did; the frame loop pays two null checks. `tests/layout.mjs` checks the plate at every phone size with the in-play states, and that it is absent without `?perf`; `tests/overlay.test.mjs` checks its arithmetic.

**Holding the frame rate (2.34).** `src/governor.js` reads the mean frame interval over three quarters of a second and trades in a fixed order. Over 24 ms it first gives up distant detail (two steps, 1 to 0.65 to 0.3: how far out vegetation and cattle are drawn, and how near the hero props begin), then resolution, but only down to a clarity floor of 0.75 of the most the game will use on that screen; below the floor only while frames still take over 30 ms, as far as the old minimum. It gives back in the reverse order, clarity first and distant detail last. A 60 Hz screen never shows a frame faster than 16.7 ms, so after eight steady windows it probes one step up, keeps it if three more windows hold, and otherwise takes it back and waits twice as long (at most 64 windows). Until 2.34 it dropped resolution first, to 0.45 of the screen, which blurred the trucks to save what was mostly far away. The software tier (no GPU) keeps its own low start and has no floor. `tests/governor.test.mjs` checks the order, the floor, the recovery and the probing.

**Cattle and dust (2.34).** The 356 cattle were never culled: every one drawn at 156 triangles wherever the camera was. Past 560 m (scaled by detail) a chunk's herd swaps to a four-box model of 48 triangles with the same colours and silhouette, and past about a kilometre (700 m plus the margin every culled prop gets, both shorter as distant detail drops) it is not drawn; a chunk with a cow in the air keeps its near model until it lands. Dust was one sprite, and one draw, per puff; it is now one instanced billboard draw for all of them, sorted far to near each frame, with the same texture, fog, tone mapping and fade.

**Budgets and the bench (2.34).** `BUDGET` in `src/config.js`: 250 draw calls and 450k triangles in a typical frame (320 and 600k at a peak), and 15k triangles of cattle in view. They are provisional, set from the audit's measurements, not from phones. `tests/perf.mjs` holds the full tier to them in the five `?bench` scenes, with the governor held at full detail so the scene is what is measured. Measured on the same frozen frames and cameras, 2.33 against 2.34 (full tier, software renderer; counts, not speed): draw calls 249/232/235/272/198 to 206/192/194/225/187 (open, town, farm, storm's edge, gun), triangles a mean of 297k to 267k, cattle in view from 27k–51k triangles to 6k–9k, and the visible dust 34 draws to 1; the pictures differ by under half a percent of pixels. `?bench` (`src/bench.js`) plays the same five scenes for real on any device with the governor working, for 2.5 s to settle and 8 s measured, then shows the median and 5th-percentile frame rate, the worst frame, calls, triangles and where the governor settled, with a Copy button (README: testing a real phone). The `?perf` plate gained the detail and the clarity floor, and on tall screens moved to the bottom-left corner in play: at 375x667 it had sat on the callouts and the gun's buttons.

**First real-device baseline (2.34, recorded 2026-11-29).** `?bench` on an iPhone in Safari, portrait, 402x666 CSS px (the browser's bars showing) at a native 3x; Safari reports the GPU only as "Apple GPU". The game shipped as 2.34, nothing changed for the run.

| Scene | fps median | 5th pct | worst ms | calls | triangles | scale | detail |
|---|---|---|---|---|---|---|---|
| Open country | 59 | 59 | 27 | 151 | 229k | 2.00 | 1.00 |
| Into Hadley | 59 | 56 | 31 | 148 | 244k | 2.00 | 1.00 |
| Past a farm | 59 | 56 | 32 | 150 | 225k | 2.00 | 1.00 |
| Agnes's edge | 59 | 56 | 29 | 153 | 229k | 2.00 | 1.00 |
| On the gun | 59 | 56 | 29 | 120 | 195k | 2.00 | 1.00 |

What it says, and what it does not. The frame rate is at the display's pace (60 Hz; Safari paces animation at 60 by default, even on a 120 Hz screen), so it shows the phone kept up, not how much it had to spare: the counts under budget are unused budget, not measured GPU headroom. The worst frames (27 to 32 ms) are single late frames, one refresh missed; the governor acts on the mean of three quarters of a second, which never went past 24 ms, so it gave nothing up, and at 60 Hz with nothing given up it has nothing to probe back. The scale of 2.00 is not a reduction: the game has never drawn more than 2 pixels per CSS pixel (`quality.max = min(devicePixelRatio, 2)`, there since the first build), so a 3x phone renders 804x1332 of its 1206x1998 (4/9 of its pixels) at full quality. The clarity floor is three quarters of that cap, not of the native ratio: 1.5 on a 3x phone as on a 2x one, half the native linear resolution; the absolute minimum under it, for a phone that cannot hold 33 fps, stays 0.45. The counts agree with the software renderer's at the same size (402x666: 124 to 179 calls, 189k to 227k triangles), so the tests' counts predict the phone's; portrait sees less of the world than landscape, where the tests count a mean of about 200 calls and 264k triangles. The provisional budgets (250 calls, 450k triangles) stay. Still to measure: the same phone in landscape, and sustained play (a full fight and more, for heat).

**The iPhone after Phase 1 (2.35, recorded 2026-11-30).** The same phone, browser, orientation and `?bench` as the 2.34 baseline above, beside it:

| | 2.34 | 2.35 |
|---|---|---|
| fps, median (every scene) | 59 | 59 |
| fps, 5th percentile | 56 to 59 | 56 |
| worst frame | 27 to 32 ms | 28 to 37 ms |
| draw calls | 120 to 153 | 120 to 167 |
| triangles | 195k to 244k | 196k to 254k |
| render scale | 2.00 throughout | 2.00 throughout |
| distant detail | 1.00 throughout | ended 1.00 in every scene; "open" dipped to 0.65 on the way |

Phase 1 passed the gate: the frame rate held at the display's pace and resolution was never touched. On the identical frozen frames Phase 1 added no draw calls or triangles at all, so the wider ranges here are the scenes playing live, not the ground. The one dip is "open", the first scene: it began while 2.35 was still making the ground's detail patterns, the one-off work after boot (a fifth of a second on a desktop, more on a phone), and that is very likely what the governor answered, along with the 37 ms frame. Since 2.36 `?bench` waits for that work before its first scene. As before, a frame rate at the display's pace shows the phone kept up, not what it had to spare.

**The validated baseline: 2.36 (recorded 2026-11-30).** Build 2.36 (the ground of 2.35 and the modelled trees) passed the iPhone gate on the same phone and bench: a median at the display's 58 to 60 fps in every scene, the render scale at 2.00 throughout, no sustained stutter or level-of-detail popping seen, and the trees and their wind judged convincing. 2.36 is the performance baseline every later change is measured against, with the 2.34 and 2.35 records above for history.

**The validated baseline: 2.37 (recorded 2026-11-30).** The windbreaks on the same iPhone and bench (Safari, portrait, 402x666 CSS px at 3x). It passed every criterion: a median of 59 fps in all five scenes, the render scale at 2.00 and distant detail at 1.00 throughout (the least each reached, not only where they ended), worst frames 22 to 35 ms.

| Scene | fps median | 5th pct | worst ms | calls | triangles |
|---|---|---|---|---|---|
| Open country | 59 | 56 | 35 | 166 | 240k |
| Into Hadley | 59 | 56 | 29 | 165 | 258k |
| Past a farm (the new start: this scene's first baseline) | 59 | 56 | 22 | 161 | 240k |
| Agnes's edge | 59 | 50 | 30 | 187 | 252k |
| On the gun | 59 | 56 | 29 | 137 | 208k |

Against 2.35 (the last phone figures recorded; 2.36 passed without them): calls 120 to 167 then, 137 to 187 now; triangles 196k to 254k then, 208k to 258k now; detail never left 1.00 this time (2.35's "open" dipped to 0.65, the load overlapping it, since fixed). One thing to watch: Agnes's edge held 50 fps at the 5th percentile where every other scene held 56. Its frames ran long now and then, never for long enough to move the governor (it acts on a mean over 24 ms across three quarters of a second). It is the heaviest scene, 187 calls; the likeliest causes, unconfirmed, are belt trees in the air or the near ring rebuilt as the camera swings. A second run would say whether it holds. 2.37 is now the baseline later changes are measured against.

**The ground up close (2.35).** Phase 1 of the plan in the world audit: the ground and what stands on it, without a model or a draw call more. *Detail.* `src/ground.js` makes four tiling patterns at load, one to a channel of a 512² texture (stubble: cut straw over dry earth; grass: clumps and blades; soil: lumpy clods, cracks where it has dried, a few stones; gravel: packed stones with dark joints), each averaging 0.5 so that mipmapped flat toward the horizon it changes nothing. They take about a fifth of a second, so they are made one at a time, a few frames apart, once the title is up (`World.finishGround`); until then the texture is plain mid-grey. The bake writes a 512² material mask (6 m a texel) beside the colour, from the same fields: each crop's own ground (`CROP_GROUND`), then woods to grass, bare earth and water's edge to soil, rock to gravel, field tracks to soil, and roads' shoulders, farmyards and town lots to gravel. The ground shader reads the map, the mask, and the detail twice (two scales, turned against each other so the repeat does not show), and fades the detail from 25 m to nothing at 160 m: four reads a pixel, as before. The two broad layers of mottling it used to read (22 m and 170 m across) are baked into the map instead, on a 6 m grid. *Roads.* Each strip vertex carries where across the road it is and what kind of road: gravel roads get a lit crown, two packed wheel tracks that wander a little, and loose stone between and at the edges; asphalt gets two tyre paths a lane and stone chips; the highway its edge lines. Shading only: the strips' geometry, and so the driving, are unchanged. *Contact.* Every building, tree, bale, car, sign, windmill and farm fence darkens the ground at its foot in the bake, darkest at the wall and fading evenly a few metres out (buildings by their model's footprint, round things by their crown); not cattle (smaller than a texel) and not the thousands of roadside rails and line poles. A prop the storm takes leaves its mark behind. *Crops.* The three greens are pulled from lime toward the grade (sage and olive), and a green crop's heads no longer warm toward gold; each field grows its crop to its own height (wheat about 0.8 to 1.3 m, a young row crop 0.6 to 0.8, cut straw and pasture under half a metre; each field varies its crop's by up to 15%), and a ploughed field is bare earth. The crops are scenery: nothing reads them. *Cost.* Measured on the same frozen frames as 2.34: the same draw calls and triangles in all five scenes. Boot to the title is about 0.2 s longer here (about 2.0 s to 2.25 s, software renderer; on a phone to be measured), plus the patterns while the title is up. The low tier gets the baked mottling, the contact shadows and the crops, and keeps its one read a pixel. `tests/ground.test.mjs` checks that the patterns tile without a seam, average 0.5, come out the same every time, and that the crop table adds up.

**The trees (2.36).** Phase 2 of the plan in the world audit, without a draw call more than one a kind. *The models* (`src/trees.js`, made at load, nothing downloaded): a bur oak, about 7 m, a short thick trunk forking low into three limbs that show under a broad crown of six lumps; an eastern red cedar, 7 m, a dense column widest a quarter of the way up and drawn to a point, its outline ragged as foliage is and lit by its raggedness (tufts that stand out are lighter, the hollows darker), a little rust in the green; a plum or sumac thicket, three lumps on the ground. Each in three levels (oak 348, 70 and 26 triangles; cedar 222, 85, 20; thicket 120, 40, 20), all solid: no cut-out leaves, so nothing to sort and no overdraw, and nothing that shimmers. Smooth-shaded with the occlusion in the vertex colours, as the vehicles are: dark under the crown and toward its heart, lit on top, mottled vertex by vertex. Same height and spread as the trees they replace, the same places, and the same collision radius and kind (the kit in `src/world.js` owns those, and nothing in play reads a model: the truck, the storm's appetite and the gunner's sightlines all go by radius), so handling, crashes and what the storm eats are untouched. *One draw a kind, every tree its own.* The trees have their own material: in the vertex shader each is stretched, turned and tinted from a hash of where it stands, its crown's lumps pushed about, and about a third of the oaks grow taller with broader, rougher, yellower crowns: the cottonwoods. The shader tells leaf from bark by colour (green over red, however shaded; `tests/trees.test.mjs` holds every model to it). *The wind.* Every tree leans toward the storm and sways, harder and faster the nearer it is, the tops furthest, the roots still: the storm's inflow, as the crops have had it since 2.20. *Distance.* The chunks used to switch a whole 512 m square to the near model at once, so trees half a kilometre off were drawn whole. Now `World.nearTrees` draws the trees within 190 m (less as the governor gives up distant detail) whole, one instanced mesh a kind, and hides them in their chunks; the chunks draw the rest at the middle model, and past 1150 m (900 for thickets) the far one. A tree that leaves the ground leaves the ring at once and its chunk copy, which the flight moves, takes over; `tests/perf.mjs` checks the ring and the chunks never draw a tree twice or lose one. *Cost,* on the same frozen frames as 2.35, full tier: trees 34k to 47k triangles in view (27k to 38k before), 10 to 47 of them whole; the frame 249k to 300k (238k to 291k), and two or three draw calls more (the near ring). A new budget holds the trees in view to 60k (`BUDGET.treeTris`); the others are unchanged. The low tier draws the middle model near and the far one out, and holds its frame rate. *Not done:* the plan's windbreak rows (cedars and elms on a farm's north and west) would be new trees where there are none, and new things to hit: that is a change to play, left for a decision.

**The windbreaks (2.37).** Built from the plan in 11. Roadmap, *The windbreak phase*, with the decisions approved there. *North* is −z and west −x, fixed in `WORLD.north` (until now nothing in the code said). *Placement* (`src/windbreaks.js` `planBelts`, called last in `World.layout` from its own seed, so the rest of the world is laid out exactly as in 2.36): at each farm an L on the north-west, two rows 6 m apart, red cedars outside and the deciduous row (the oak model) inside, the inner row 50 m from the farm's middle, trees 6 m apart in the row and the rows staggered, each a little off its mark. A lane through each arm, at least 16 m clear between the trees' collision circles: the north arm's on the farm's own line, where its track runs out through the gate, the west arm's beside the yard; under a lane the ground is a farm track, under the rest of a belt grass, and no crop grows in it. An arm stops 24 m short of any road (28 of the highway), which keeps it clear of the fence rails, the line poles and every set piece, and no belt tree stands within 10 m of anything solid; a scatter tree, a cow or a bale that stood where a belt tree goes is moved off (38 of them against 2.36: 21 cattle, 12 trees and bushes, 5 grass tufts). 905 trees in 16 belts, 28 to 62 a farm (the two where a road cuts an arm have the shorter ones). *Driving.* The trees are trees: below 13 m/s a wall, above it smashed at 22% of your speed each (`collideRig`, unchanged). The game knows each belt as runs of trees between its openings, and `World.beltDetour` (src/windbreaks.js) tells anything driving itself when a standing run is in its way and which opening to make for, a lane or round an end, keeping to its choice so it never dithers; a run the storm has torn more than half away is no longer a wall. *The convoy* slides along a windbreak's trees instead of felling them, makes for the opening when one is in its way, and if it is wedged all the same swings a quarter turn for a moment and tries again. *The autodrive* takes the opening too, eases off while it turns toward one, and if the opening is behind it, backs out first, swinging its nose round. *The storm* tears belts up like any tree, with 16 more things allowed in the air for them (cattle have 24), so a torn belt mostly flies rather than vanishes. *Drawing.* Each belt's two rows are their own instanced meshes, one a kind, culled together and drawn with the far model past 450 m from the belt's middle (a belt reads as a mass at that distance), instead of filling the 512 m chunks; and the near ring (2.36) now holds only the trees the camera faces, with 20 degrees to spare and everything within 30 m, rebuilt when the camera turns as well as when it moves: a tree behind you costs its vertices in that one mesh whether it is seen or not. *Cost,* on the same frozen frames as 2.36 (open, town, storm's edge, gun): trees 45k to 55k triangles in view (34k to 48k before), within the 60k budget; the frame 255k to 303k (249k to 300k); 12 to 16 draw calls more (two a belt in view), a mean of 202 over the five scenes against the 250 budget. The farm scene's new baseline: 134 calls, 228k triangles, trees 48k. Boot to the title is about 0.1 s longer (the belts' layout and their contact shadows; 2.22 s to 2.33 s here, software renderer). *The bench's farm scene* starts on farm 3's gate side, 22 m off its road, and drives east past the farm and its windbreak; until 2.36 it drove at the farm from the north-west, where the belt now stands. The other four scenes are unchanged and stay comparable with 2.36. *Play,* measured by whole fights of the test aimer (`tests/fullfight.mjs`, the fights GRADE is calibrated from): no shift. Two seeds a cell is noisy (2.36 itself failed one ordering check on a rerun), so the cells that looked worse were played six times on each build: Agnes and Old Midnight, novice and sharp gunners; wins 23 of 24 on 2.36 and 23 of 24 on 2.37, grades as good or better, every check passing on both. *Tests:* `tests/windbreaks.test.mjs` (where the belts stand, the lanes, the setbacks, nothing on a building or left in a belt, the rest of the world as 2.36 laid it out, the bench's way clear, `beltDetour`); `tests/windbreaks.mjs` in a browser (your truck against a belt slow and fast and through a lane; the convoy through a lane and round a belt you smashed through, felling nothing, never in a trunk, never left behind; the autodrive past a belt and out from nose-first in one; the storm across a belt within the cap on things in the air).

**`?perf` and `?bench` (2.35).** On a phone either way up (narrower than 620 or shorter than 430) the plate is compact: the same eight numbers under short names (`max`, `res`, `det`, `px`), set tighter, two pairs to a row: about half the area it covered. In portrait play it keeps the bottom-left corner, and on phones narrower than 380 sits just above the pad, clear of BOOST. `?bench` now follows the governor through each scene, settling included, and reports the least render scale and distant detail it reached, with where it ended beneath when that differs: a scene could dip and recover inside the window, and the ending alone hid it. The iPhone baseline above was taken with 2.34 and stays the reference for before and after.

**Resource lifecycles (2.39).** Measured with `tests/playtest/` (Chromium, software GPU; the counts carry to any device, the timings do not). The baseline is 2.38, commit `220356303629dac34091c6b1892413ef89f7dc62`, the rollback point; `tests/playtest/baseline-2.38.json` holds its measurements, unchanged. *What was found.* Every fight left its truck behind: `Rig.dispose` took the truck out of the scene and freed nothing, so its geometry stayed on the GPU, about 13 buffers, with its shadow and its lights' materials; the convoy left each vehicle's shadow and its lamps' and beacon's materials. In all about 17 meshes and 4 MB of heap a fight, never given back. And three shader programs were compiled again every fight: the storm's two, and the forecast's two variants (dashes and arrow, instanced and not), because each fight made and freed their materials and three.js frees a program with its last material. *Fix 1.* What a rig owns is freed with it (every geometry built for it, its glows' sprite materials, its shadow) and never what it shares (the quad every sprite draws with, the glow texture, the reflection map, the model files' geometry, which are copied before they are merged); safe to call twice. The body materials (paint, trim, steel, glass, lamps, tyres) are shared by every rig of the same tier, body kind and reflection map and kept for the session: their colour is in the vertices and nothing changes them after they are made (a rig's glows and shadow, which do change, stay its own), and freeing per-rig copies would have released their programs and rebuilt them every fight. The convoy frees its shadows and sprite materials too. `tests/rig.test.mjs` holds the ownership: owned things freed, shared ones untouched, a second dispose freeing nothing, play not changing the shared materials. *Fix 2.* The forecast's two materials are made once and kept; each new chase puts back everything they were made with, so a fight's fading of them never reaches the next (`tests/chase.test.mjs`). The storm's two programs are still compiled every fight: making the next storm before freeing the last does not keep them (three.js holds a program only for a material that has been drawn), so that handover was not built; reusing the storm's materials, or handing their programs over explicitly, is a separate decision. *Measured,* after a forced garbage collection, fights repeated: meshes left a fight 16.7 → 0.7 (Fix 1) → 0.7 (both), flat at 80 for the last ten fights of a twelve-fight session; shader programs linked a repeat fight 3 → 3 → 2, none of them recompiled under the same key; the heap no longer climbs fight after fight as 2.38's did (2.7 to 7 MB every fight), but moves up and down in steps of about 6.8 MB, which is V8 sizing its heap. The picture is unchanged: `tests/playtest/shots.mjs` draws seven moments of play deterministically, and both fixes are identical to 2.38 in every pixel and in the game's state. Draw calls, triangles, translucent layers and the low tier's frame rate (`tests/perf.mjs`) are as they were. Frame timing, in a 17-minute real-speed session of ten fights each, against 2.38 re-run the same day (this machine ran slower that day than when the baseline was recorded, so only same-day runs compare): the game's own work a frame at the median 2.7 ms in all three, at the 99th percentile 7.6 ms (2.38) against 7.3 (Fix 1) and 6.9 (both); work spikes 1.38% of frames against 1.23% and 1.08%; frames with a garbage collection 136 a minute of frames against 120 and 119; shaders linked during play 1.8 a fight against 1.6 and 0.7 (`tests/playtest/results-2.39.json`). None of that is iPhone data: whether it is felt is for the phone to say.

**The performance checkpoint: 2.39 (recorded 2026-12-01).** Production 2.39 (commit `0930d11`, the resource fixes of 2.39 above) on the same iPhone and `?bench` as every earlier baseline. It is the current performance checkpoint; 2.38 (`220356303629dac34091c6b1892413ef89f7dc62`) stays the rollback point, and `tests/playtest/baseline-2.38.json` is unchanged.

| | 2.37 (one run) | 2.38 (two runs) | 2.39 (one run) |
|---|---|---|---|
| fps, median | 59 in every scene | 59 in every scene | 59 in every scene |
| fps, 5th percentile | 56; Agnes's edge 50 | (not recorded) | 56 to 59 |
| render scale, distant detail | 2.00, 1.00 throughout | 2.00, 1.00 throughout | 2.00, 1.00 throughout |
| dropped frames, all scenes | (not measured) | 3; 7 | 5 |
| slow frames, all scenes | (not measured) | 25; 58 | (not recorded); never two in a row |
| the storm and gun scenes | storm 50 at the 5th percentile | the farm and the storm the most uneven; the storm worse in the second run despite less overdraw | no dropped frames in either |
| the game's own work a frame | (not measured) | (not recorded) | 2.4 to 3.8 ms on average |

Against the criteria (README, testing a real phone; the iPhone gate of 2.36 and 2.37): no median under 50 fps, the render scale never under the clarity floor, distant detail never below 1.00, no sustained stutter: all met, as in 2.37 and 2.38. The full tier's draw calls, triangles and translucent layers (`BUDGET`, `tests/perf.mjs`) are as in 2.38. No regression. What it does not show is an improvement in frame rate: its dropped frames (5) lie between 2.38's two runs (3 and 7), so the difference is within run-to-run variation, and one run of 2.39 cannot be called better than two of 2.38. Agnes's edge at 50 fps (2.37) has not been seen again in three later runs, which supports reading it as noise. That is as expected: `?bench` plays five short scenes, and what 2.39 fixed (what a fight leaves behind, and the forecast's shaders compiled again every fight) builds up over many fights, which the bench does not play.

**Still to validate in play, not known issues.** (1) *Long sessions:* ten or more fights in a row on the phone, for memory, heat and any slowing as the session goes on. 2.39 stops the per-fight growth found in Chromium; it has not been watched over a long session on the iPhone. (2) *Transitions in real fights:* the start of a fight (the storm's two shaders are still compiled there; reusing the storm's materials or handing their programs over is deferred), the seat changes and the handover to the bus, the results screen's first blueprint portrait. Each was measured in Chromium, none has been reported as felt on the phone.

## 11. Roadmap

| Phase | Goal |
|---|---|
| **Now** | People play it on real iPhones and answer the questions below. In those sessions, also look at the resting heart: 2.42 lowered its glow from 1.0 to 0.85 so the flare when it opens stands out, and on the 2.45 measurement Skinny Pete's resting heart reads 2.3 to 2.5:1 against 5.7 on 2.38. Is it easy to find and hit at rest, and does the flare still read as the moment to fire? |
| **Next, from that play** | The fight's coach text cut to one line at a time; the grades calibrated from human fights (the scripted sharp gunner grades C and B, never A or S, and bots aim worse than people) |
| **Feel pass** | Tune aim sensitivity and assist, wreckage rate, rocket count and the hail from that play; haptics; recorded audio where synthesis falls short |
| **Visual polish, to evaluate in play** | A dark edge under the telegraph ring. By day the pink ring stands out by colour, not brightness (1.06:1 against tan ground, the same on 2.38). An edge would give it a brightness cue, which matters most to colour-blind players. To be judged in real play, including by a colour-blind player if one can be found, not as a way to pass a benchmark. |
| **Carried into the feel pass** (from the 2.32 checks in play) | Doc's bus is a near-black silhouette at Old Midnight's foot, when you drive it there (it was in 2.31 too: the scene's light, not the model). Winch's truck stands a little less clear of wheat fields than the block-built one did (faded yellow on tan). Neither stops play; both are about the light and the colour of the world round them |
| **Performance** (closed at 2.39) | The phase is complete: 2.38 measured the world and the storm, 2.39 fixed what a fight leaves behind, and the 2.39 iPhone run is the checkpoint (see 10. Technical notes). Deferred, as a decision: the storm's materials reused, or their shader programs handed over, for its two shaders compiled each fight. Open, as validation in play rather than known issues: long sessions, and transitions in real fights. No runtime change is planned. |
| **Measure next** (from the first iPhone baseline, above) | The same phone in landscape; sustained play, ten minutes or more, for thermal throttling; a slower phone (an older or Android one) to find where the governor starts to work; boot time on a phone. `?bench` now reports the least the governor reached in each scene (2.35). |
| **The world, Phase 3 on** (the world audit's plan) | Phase 1, the ground, is in (2.35); Phase 2, the trees (2.36). Next: the farm set (barn, silos, house, windmill, bales, fences, cattle) to the vehicle standard, instances switching detail one by one as the trees now do; then the towns, the storm's edges; the low tier as a distance setting last. Windbreaks are in (2.37), as their own phase. |
| **The storm's edges** (Phase 5, brought forward; decisions and step 0's review items approved, step 0 done in 2.38 and its iPhone runs reviewed; not scheduled) | A wall cloud with depth, a base that frays and kicks up dust, debris shaped like what the storm eats, rain curtains in the storm's rain core; each step replaces a part measured in step 0 and is measured against it. The second iPhone run that step 1 waited for is done (2.38 was run twice, then 2.39; Agnes's 50 fps has not come back in three runs). 2.45 restored the gun scene, which had been measured from the wheel since 2.42, and re-measured the storm on 2.45 (see *The gun scene, on the gun (2.45)*). Paused. The readability measurement is repeatable since 2.45, and the day telegraph's drop was the measurement's, not the telegraph's (see *Readability made repeatable (2.45)*). The two ring floors were re-baselined from 2.38 by the same method (day 1.03, night 3.77; approved 2026-12-10), and every readability gate passes on 2.45. Unblocked: step 1 (the wall cloud) can begin, measured against these figures. |
| **Windbreaks** | Farmstead shelterbelts are in (2.37). Next, if the budgets allow: a few field windbreaks, single or double rows along field edges, by the same rules. |
| **Second technology** | COLD FRONT and CORKSCREW as swaps for the DOROTHY slot |
| **Set pieces** | Built: the grain elevator (2.9), the power lines (2.10). Next: a bridge, with the river valley |
| **The wingman** | The crew vehicles fight on their own between their phases: a second gunner, covering fire |
| **New country** | A river valley with bridges; a town-edge region |

### The windbreak phase (built in 2.37)

Investigated 2026-11-30 against the code as of 2.36, approved the same day and built as 2.37 (see 10. Technical notes, *The windbreaks*). Kept here as the plan it was built from. It changes play, so it was checked as play (the bot fights, the grades, the first minute) as well as for its cost.

**What is authentic.** On the Great Plains the farmstead windbreak is most often an L on the north-west side, against the winter wind, three to five rows deep in the ideal and two or three where room is short, rows about 5 m apart, red cedar the standard evergreen at about 2.5 to 3 m in the row, deciduous trees and shrubs in the other rows; the first row stands some 45 to 90 m from the house. (Extension guidance from Kansas State, Iowa State, Nebraska, Utah State, Colorado State, Missouri and the NRCS; the guides disagree on whether the evergreens go inside or out, and none fixes the setback.) Field windbreaks are single or double rows along field edges. North in this world is −z (up on the headquarters map) and west is −x; nothing in the code fixed that before.

**What the world has.** 16 farms, each 70 to 160 m from its nearest road, its gate in the fence on that road; 1,926 trees placed from the scatter, 3 to 22 within 130 m of any farm; fence rails 12.5 m and line poles 16 m off the road centres. A north-west L about 62 m out fits fully at 14 farms; at farm 0 a road crosses the north arm and at farm 10 the west arm, so those arms are shortened or turned. Trees are props: one collision circle each (radius 1.0 oak, 0.8 cedar), solid below 13 m/s and shattered above it at 22% of your speed apiece (`collideRig`); the convoy launches any tree it touches, at any speed; the autodrive steers round props one at a time and backs out when wedged; the storm eats whatever its base covers, but only 64 things fly at once (beyond that they vanish); set pieces sit on the road and do not read props. Drawing: trees cost 34k to 47k triangles in the bench scenes, against a budget of 60k; a tree kind is one draw a chunk.

**The proposal, in steps** (each one a PR, each measured):
1. **Placement** (`World.layout`, seeded, after the farms): at each farm an L to the north-west, its inner row about 50 m from the farm's middle and two rows 6 m apart, red cedar outside and the oak model (as the deciduous row) inside, about 6 m apart in the row so the crowns close, staggered and jittered. Arms stop 24 m short of any road (clear of the rails, the line poles and every set piece), are shortened or turned where a road or another farm is in the way, and each has a gap of at least 16 m, a farm lane, so a truck can pass at speed without touching a tree. Scatter trees inside a belt's footprint are dropped. About 70 trees a farm, some 1,100 in all, from the same kits: the same collisions, contact shadows (baked), wind (the shader) and near ring as every tree. Field belts are a later, separate step, if the budgets allow.
2. **Drawing within the budget.** 1,100 more trees at the middle model would take the tree budget past 60k near a farm. So beyond the near ring a belt is drawn in segments: a few trees' worth of row as one long mass of crowns (a new kind, a draw a chunk, a fifth of the triangles), and the trees themselves only in the ring. When any tree of a segment leaves the ground (the storm, your bumper), that segment stops drawing and its remaining trees draw one by one, as now. Target: the bench scenes stay within every budget as they are (60k trees, 250 calls, 450k triangles), measured on the same frozen frames.
3. **Play.** The autodrive sees a belt as one long obstacle and steers for its nearest end or gap, instead of for the trees one by one; the convoy treats belt trees as solid and slides along them (not ploughing every belt it follows you through); the storm tears belts up as it does trees, with the cap on things in the air raised a little for them, as it is for cattle, so a torn belt does not simply vanish. Crops do not grow under a belt's crowns, the ground under one is grass, and, optional, crops in a belt's lee bend less in the storm's wind.
4. **Checks.** Layout tests (no belt within 24 m of a road, every gap at least 16 m, no tree on a building, the rails, the poles or a bench start; deterministic); the budgets and the near ring; e2e, the first minute; whole fights by the test aimer (the grades are calibrated from them: compare their spread and the autodrive's stuck time before and after); the iPhone.

**Decisions, approved 2026-11-30.** (a) North is −z and west −x: the world's canonical orientation (`WORLD.north`). (b) Windbreak trees keep the trees' physics: smashed at speed at 22% of your speed each, solid below 13 m/s; each arm has a lane at least 16 m clear. (c) The convoy slides along windbreaks rather than felling them, and must recover, find its way round and use the lanes without being trapped. (d) The bench's farm scene starts on the farm's gate side, with a new baseline for that scene; the other four keep theirs.

### Phase 5, the storm's edges (planned; Step 0 done, the drawing held for review)

Investigated 2026-11-30 against 2.37. Step 0 (measurement) is in 2.38; nothing of it is drawn yet. Brought ahead of the farm set and the towns (Phases 3 and 4) because the storm is on the screen for the whole of every fight, and the farms only in passing.

**What it replaces.** The wall cloud is a flat translucent disc (`src/sky.js`), which reads as a disc from below; the skirt round the base is the funnel's own cone, darker, whose top edge shows as a hard rim (and which the low tier skips: it is a lot of pixels); the debris is 150 identical boxes spun round the funnel in one draw (`src/tornado.js`); there is no dust joining the funnel to the ground beyond the puffs of what it eats; the rain is 700 line streaks in a 70 m box round the camera, which never reads as rain at the chase camera's distance. The storm costs about 7 draws and 7k triangles today (the audit's budget: 15 and 25k), so its cost is not in geometry: it is translucent pixels, layered.

**What must not change.** The heart (the pink core you shoot) and the tear when a phase goes must read as clearly as now, in every storm and at night; the telegraphs on the ground (where thrown wreckage will land) are never hidden; the ring, the lock and the finale read as they do; the storm's size, reach and what it eats are untouched (all of that is maths in `src/combat.js`, `src/tether.js` and `World.feed`, not the picture). Nothing new on the low tier that costs pixels.

**The proposal, in steps** (each step its own build, measured on its own against the part it replaces before the next is begun):
0. **Measure first** (done in 2.38; the results are below). On 2.37 the iPhone held a median of 59 fps in every scene, but Agnes's edge, the storm scene, fell to 50 at the 5th percentile where the rest held 56; and this phase adds to exactly that scene. Before anything is drawn: a second phone run to see whether it holds, and a frame-time trace of that scene here to find what the long frames are (thrown belt trees, the near ring rebuilt as the camera swings, or the storm's own layers). And a way to measure overdraw, which nothing measures today: the bench scenes drawn once more with every translucent surface counting itself into the picture, so "layers deep" becomes a number the tests hold, like calls and triangles.
1. **The wall cloud,** a lowered, rotating collar with a lumpy, darker underside and soft edges, in place of the disc: one draw, about the same pixels.
2. **The base:** the skirt's top fades and frays instead of ending in a rim; and a ring of dust at the foot, rising and turning with the inflow, drawn by the dust batch the truck already uses (src/fx.js, one draw) and paid for out of it, thin, and thinning gradually wherever a telegraph is marked, as the crops already do (decision b).
3. **Debris** in the shapes of what the storm eats: planks, sheets of tin, straw, clods, from the same instanced draw (each piece takes its proportions and colour from its seed) rather than 150 alike.
4. **Rain curtains:** grey shafts hanging from the shelf in the storm's rain core, placed in the storm's own frame from its smoothed heading: the main curtain on the forward flank, ahead of the funnel and to the left of its travel, a thinner one wrapping the rear flank (round the funnel for Old Midnight); wherever that puts them from the camera (decision a). The near streaks stay. The one step with nothing to replace in pixels (step 0, finding 4).
5. **Checks:** the overdraw numbers within `BUDGET.layers` (step 0 set them at 2.37's level: a mean of 1.3 layers over the storm's base and 3 at the 95th percentile, the audit's figure); the heart's contrast measured against its background before and after; first minute, e2e, the bot fights; night (Old Midnight) and calm mode looked at; the iPhone gate, the storm scene first.

**Step 0: the storm measured (2.38, 2026-11-30).** (2.45: this was measured on 2.37 and 2.38, before the turret waited for the run-down, so its on-the-gun rows were taken on the gun; from 2.42 to 2.44 the same rows were taken from the wheel, and 2.45 re-measured them: see *The gun scene, on the gun (2.45)*. Every readability figure below is one run of a measurement that 2.45 found is not repeatable run to run.) Everything here was measured on this machine, which needs no phone: the full tier with the GPU's name masked, at the iPhone's own picture (402x666 CSS px at a render scale of 2, 804x1332 pixels, as the governor held it there), in the bench's storm-edge placement held still at three seconds in, and on the gun. Layers are translucent fragments a pixel, counted behind the opaque world's depth (`src/overdraw.js`): 1.00 is a whole screen's worth. A part's share of the frame is its time drawn alone over the world's depth in this machine's software renderer, against the whole frame through the film grade: software rasterises on the CPU, so the share stands for pixel work; the milliseconds mean nothing for a phone. `node tests/storm.mjs` repeats all of it.

| Storm, held still | layers on screen | over the storm's base: mean, p95, deepest | the storm's share of the frame |
|---|---|---|---|
| Big Agnes, at the edge | 0.53 | 1.31, 2, 3 | 6% |
| Skinny Pete | 0.27 | 1.01, 2, 4 | 4% |
| The Sisters (their small vortices 1% of it) | 0.35 | 1.34, 3, 4 | 5% |
| Old Midnight (night) | 0.43 | 1.12, 2, 4 | 5% |
| Big Agnes, on the gun | 1.36 | 1.56, 3, 5 | 12% |
| Big Agnes at the edge, landscape 844x390 | 0.27 | 1.19, 2, 3 | 3% |
| Big Agnes on the gun, landscape | 0.77 | 1.35, 3, 4 | 10% |

Part by part, Big Agnes at the edge, portrait (on the gun in brackets):

| Part | layers on screen | layers over the base | share of the frame | calls, triangles |
|---|---|---|---|---|
| Funnel | 0.17 (0.30) | 0.48 | 2.6% (4.3%) | 1, 1.3k |
| Skirt | 0.09 (0.25) | 0.82 | 1.3% (3.7%) | 1, 1.3k |
| Wall cloud | 0.24 (0.46) | 0.00 (0.52 over the whole storm) | 1.6% (2.7%) | 1, 40 |
| Debris (opaque) | | | 0.5% | 1, 1.8k |
| Flying cows (opaque) | | | 0.2% | 1, 2.2k |
| Rain streaks | under 0.01 | under 0.01 | 0.2% | 1, lines |

The translucent layers as the five bench scenes play (a frame a second for six seconds of each, portrait), on screen: open country 0.23 to 1.50, Hadley 0.05 to 0.08, the farm 0.02, the storm's edge 0.43 to 0.65, the gun 1.10 to 1.51; the deepest stacks 10, 3, 3, 11 and 9. Counted part by part (eight frames of each): in open country the wheel dust averaged 0.41 a pixel and reached 1.37, ten layers deep, against the whole storm's 0.25; on the gun the firing effects (muzzle flash, tracers, sparks) reached 0.78 and seven deep.

Readability, measured in the finished picture (after the film grade), as a contrast ratio (WCAG's, from luminance) and a distance in colour (sRGB, 0 to 441). The heart, on the gun, against the funnel round it: Skinny Pete 1.98:1 and 113; Big Agnes 2.86:1 and 148; the Sisters 2.88:1 and 152; Old Midnight, at night, 3.56:1 and 179. A telegraph's ring from the chase camera, against the ground round it: by day 1.26:1 and 86, its disc 1.16:1 and 44; at night 4.07:1 and 223, its disc 1.9:1 and 93.

**What step 0 says.**
1. *The storm is not where the translucent cost is.* Over its base it is one to one and a third layers deep on average, two or three at the 95th percentile, and the whole storm (funnel, skirt, wall cloud, debris, cows, rain) is 3 to 6% of the frame's pixel work at the edge and 10 to 12% on the gun. The plan's limit of three layers over the base already holds at the 95th percentile. `BUDGET.layers` (`src/config.js`) now holds the mean over the base to 1.3 and the 95th percentile to 3 (2.37: 1.19 and 2 at the tests' size), so Phase 5 can only replace there, not add.
2. *The deepest translucent stacks are the wheel dust and the gun's firing effects,* not the storm: ten layers deep, and in open country more pixels than the storm. This bears on decision (b): the base dust is drawn by the same dust batch, so it should be paid for out of it (fewer, fainter puffs nearest the camera) rather than added on top.
3. *Each part's cost is pixels, not geometry.* The wall cloud is 40 triangles and a quarter of the screen (nearly half on the gun); the skirt is most of what lies over the base (0.82 of its 1.31 layers). Step 1's collar is held to the disc's screen and cost; step 2's frayed skirt and its dust together to the skirt's.
4. *The rain streaks cost almost nothing and show almost nothing* (under a hundredth of a pixel). So the rain curtains of step 4 replace nothing in pixels: they are the one step that must add. Approved at the review: a hard ceiling of a tenth of a screen at one layer at the storm's edge (about the funnel's own), paid for from the wheel dust if the phone needs it. A ceiling, not a target: the curtains take as little of it as reads.
5. *The day telegraph reads by its colour, not its brightness* (1.26:1, against 4.07:1 at night). Tan dust over it would take away exactly what it reads by; that is what decision (b) protects, and step 2 is checked against these figures by day and at night. The weakest heart is Skinny Pete's (1.98:1); no step may lower any of the four.
6. *Agnes's edge at 50 fps is not reproduced here, and nothing singles that scene out.* Its translucent layers are below open country's as played; what it uploads to the GPU a frame is the least of the chase scenes (a median of 11 KB, against 12 to 15; the gun's is 248 KB, likely the tree chunks re-sent when the near ring changes, unconfirmed, and the gun held 56); it has the fewest props in the air (4 against 11 to 14); the game's own work on a frame is the same as open country's (2.4 ms here, 1.8 of it handing the frame to the GPU). The one thing highest there is draw calls (187 on the phone). It stays unconfirmed. Frame pacing in software is meaningless (a frame takes 100 ms or more), so the evidence must come from the phone: the next `?bench` run reports each scene's pacing and what came before its slow frames (a reflection captured, a shader compiled, the near trees rebuilt, a prop thrown, a strike, the governor), and how much of the game's own work stood behind them. That is diagnostic evidence, not proof: a slow frame with little of the game's work before it points away from the game's code and toward the GPU or the compositor, but does not prove either; a cause is confirmed only by changing it and measuring again.

**How each step is judged** (the requirements below, made into numbers from step 0; approved as written at the step 0 review): its part's layers and share of the frame no more than the part it replaces (the wall cloud 0.24 on screen and 1.6%, 0.46 and 2.7% on the gun; the skirt and base dust 0.82 over the base and 1.3%; debris one draw, about 1.8k triangles, 0.5%); `BUDGET.layers` held; every heart and both telegraph figures at least as above; then the phone, the storm scene first, against 2.37 as reproduced.

**The tools.** `src/overdraw.js` draws the current frame again off screen with every translucent material's twin (the same vertex shader, the same fragment shader up to the end, so the funnel's bending and what a shader discards count as they really are) writing a count instead of a colour, over the opaque world's depth, once for all and once a part; it is loaded only by `?bench` and the tests. `?bench` keeps its lines as they were and adds two blocks: pacing (`frameStats` and `attribute` in `src/perf.js`; a slow interval is laid to the work of the frame before it, whose own timestamp was taken before it ran) and three frames' layers a scene, taken after the measured window so they cost it nothing. `src/main.js` marks the parts of a frame's work (simulation; camera, effects and the world's culling; the sky; the reflection; drawing) only when `?perf` or `?bench` is on. `tests/storm.mjs` gives the tables above; `tests/overdraw.test.mjs` the arithmetic.

**Decisions, approved 2026-11-30.**
- **(a) Rain curtains are where the storm's structure puts them, not where the camera is.** They belong to the storm as a physical thing in the world: placed in the storm's own frame, from its motion, never from the view. A supercell carries its main rain in the forward flank, ahead of the tornado and to the left of the way it is travelling (north and north-east of it for a storm moving north-east), with a thinner curtain wrapping round behind it on the rear flank; Old Midnight, rain-wrapped, has that rear curtain wrap the funnel. The storm's heading is smoothed over several seconds, so the curtains swing as a storm turns rather than snapping when it lunges on the line or bolts. From some angles they will stand beside or behind the funnel as you see it and from some, between you and it; that is accepted, and the heart's readability is held by measurement (5, below), not by moving the rain.
- **(b) A thin base of dust at the foot, thinned round the landing telegraphs, with gradual edges.** Where a telegraph is marked the dust thins over a soft falloff, never a hard hole, so it reads as dust settling rather than a cut-out. Gameplay readability comes before strict realism: if a telegraph's contrast falls below its 2.37 figure (Step 0, below), the dust gives way, not the telegraph.
- **(c) Step 0 is done before any of Phase 5 is drawn.** Its results are reviewed before step 1 begins (see Step 0, below).

**Approved at the step 0 review (2026-11-30).** (1) The rain curtains' ceiling of a tenth of a screen is hard, and a ceiling, not a target. (2) The base dust is funded from the wheel dust's existing budget: the dust batch's layers do not grow. (3) The pass marks under "How each step is judged" stand as written. Every budget here is a constraint, not an allowance to be used up: a step that comes in under one keeps the difference. `?bench`'s account of slow frames is diagnostic evidence, not proof of what caused them, the GPU included. Step 1 waits for two iPhone runs of 2.38's `?bench` and a review of them.

**Requirements on every step, approved with the decisions.**
- 2.37 is the validated performance and gameplay baseline. Every step is measured against it, and nothing that is played changes.
- Replace before adding. Each step takes the place of something the storm draws now (the disc, the rim, the alike boxes, the streaks) and should cost no more than what it replaces; a step that must add cost says so, measured, and is a decision, not a default.
- Each component is benchmarked on its own, against the part it replaces, before the next is begun: its translucent layers, its share of the frame's pixel work, its draw calls and triangles (`tests/storm.mjs`), and then the phone.
- Translucent overdraw and frame-time consistency are measured, not only draw calls and triangles: the layers over the screen and the storm's base, and frame pacing (95th and 99th percentile frame time, spread, slow and dropped frames) in `?bench`.
- Every readability measure holds, night included: the heart against the funnel round it in every storm, the telegraphs against the ground round them by day and at night.
- The low tier's budget holds: nothing on the low tier that costs pixels, and its frame-rate checks in `tests/perf.mjs` pass unchanged.
- Every readability floor from step 0 holds (the four hearts, the telegraph's ring and disc by day and at night), as do the gameplay and the low tier's budgets.
- One 5th-percentile result of 50 fps is not a regression until it is reproduced. Agnes's edge at 50 is recorded as unconfirmed; the next phone run (with 2.38's pacing report) is what says whether it holds.

---

## Questions only a person can answer

**2.50, first:** when the camera swung round to face it, did you know at once how to drive? Did you ever go in under its arms on purpose, and did you want to again? Which moment would you tell a friend about, and was the storm's face in it? Did you ever hit something you could not have seen?

1. With the storm out of frame, is the truck fun to drive on its own?
2. Does catching the tornado feel like something you did, or something the game allowed?
3. Could you tell what was about to hit you in time to do something about it? On the gun, did you see the ring, and did you shoot the ringed piece or keep working the seam?
4. On the gun, could you hold the seam with a thumb? Did you ever take the wheel back on purpose, and did being put on the gun ever feel like having it taken away? (A scripted gunner on the seam sheds the first band in 15 to 20 s, a sloppy one in 27 to 32: which one is a person?)
5. Harpoon, DOROTHY, lock, kill shot: did that finale feel like the best moment of the fight? Was losing control during the DOROTHY shot welcome or annoying?
6. Did you start the next storm without being asked? Did the line under the grade make you try again? Did you come back for tomorrow's storm?
7. The music: is it a tune, and would you leave it on? On a phone's speaker, is it too quiet under the storm or too loud over the guns? Did the ping make you look up before a piece hit you?
