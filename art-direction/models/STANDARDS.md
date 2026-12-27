# Vehicle modelling and material standards

The standard every modelled vehicle in TORNADO HUNTER is built to. It was set by the Mule, the turret and the Bulldog (2.31);
the Whippet and the convoy (Winch's harpoon truck, Doc's science bus, Sparks' camper) were built to it in 2.32, and what they
taught is written in here. The kit that implements it is `common.py`; the vehicles are `mule.py`, `bulldog.py`, `whippet.py`,
`turret.py`, `harpooner.py`, `sciencebus.py` and `camper.py`. (2.48: the thrown wreckage and the ruins in `wreckage/` are Sculta models, not
vehicles: true size, flat colours from the game's own props, no material classes. The road sign's name is cut as solid letters.)

## What we are making

Believable, realistically proportioned, stylised vehicles: grounded storm-chasing equipment from the summer of 1996.
Not photoreal, and not toys. The test for any part: **could somebody have built this, and would they have?**

1. **A vehicle is a kind of thing before it is a shape.** Write down what it is and who built it at the top of its script
   (see the ones that exist). The Mule is stamped sheet metal, so nothing on it is flat; the Bulldog is welded plate, so
   nothing on it is curved; the Whippet is a tube frame, so it has almost no surface at all. That one sentence decides
   every surface on the vehicle, and it is what keeps the next one from being the last one in another colour.
2. **Every part has a job, and its mounting shows.** A turret stands on a pedestal that is bolted through the floor. A
   canister sits in a rack, strapped down. A lamp has a bezel or a guard. A skirt hangs on hinges. If you cannot say what a
   part is for, or what holds it on, it does not go on.
3. **Mechanisms are complete.** A thing that turns has a bearing; a thing that elevates has trunnions and something holding
   it up; a thing fed by a belt, a hose or a cable has the box, bottle or drum at the other end.
4. **Nothing passes through anything.** Parts that move are checked through their whole travel. The turret is the case in
   point: it turns all the way round, so its envelope is part of the standard (below).
5. **Silhouette first, then the tail.** The vehicle is played at about 65 CSS pixels wide, seen from behind and above.
   Its outline has to say which vehicle it is at that size; then the detail budget goes to the end you follow (tailgate,
   lamps, what is carried), then the face (it is on the blueprint card), then everything else. **Its colour has to be
   there from behind too**: if the thing on its tail hides the body, put the body's colour on the thing (the Whippet's
   spare is on a teal wheel for this reason), and keep the tail lamps out where nothing covers them.
6. **Look from every seat.** A vehicle the player rides is also looked out of. Nothing may stand in the gunner's
   sightline that was not there before: check the first-person view from each seat, level and aimed (2.32 put a beacon
   dead ahead of Winch's sights before this was a rule).
7. **One identity per vehicle, one family between them.** The body colour, the kind of surface, the wheels and the face are
   the vehicle's own. The darks, the metals, the lamps, hazard yellow, the launcher's equipment yellow and the signal pink
   of the harpoon are shared (the palette in `common.py`), and so are the turret and the way things are bolted on.

## Scale, axes, dimensions

- Metres. While modelling: **x across, y forward, z up**, the vehicle standing on z = 0 and centred on x = 0, y = 0. The
  export turns this into the game's axes.
- The game owns the dimensions that gameplay touches, and a model is built to them, never the other way round
  (`src/rig.js` and `RIGS` in `src/config.js`): length, width, wheel radius, the axle stations (`+-0.33 x length`), the
  turret's ring (`turretY`, `bedZ`), the roof height where the light bar's glow is drawn (`cabTop`, `barZ`), the headlamp
  glow (`+-0.33 x width`, sill + 0.3, just ahead of the nose). Put the modelled lamp where its glow is.
- The game scales every rig by 1.2. Model at true size.
- A model may choose its own **track** (how far out the wheels stand): tyres should sit just proud of the arch, by
  5 to 10 cm, not half a tyre's width. It says so in `meta.track`.

## Surfaces

- **Sheet metal** (cars, pickups, vans): build the shell from its side profile, slice it (`slice_grid`), and fit it to a
  `skin(y, z)` function that gives the half-width everywhere: a taper to the nose in plan, a barrel to the flank, tumblehome
  above the belt, a swell over each arch. Crown the roof and the hood. Details on the flank are built flat and carried to
  the same skin (`conform`), so stripes, seams and handles follow the body. Cut the arches after fitting; roll the edges
  last (`bevel`, 3 to 5 cm on a shell).
- **Plate** (armour, flatbeds, racks): prisms and boxes, edges broken by 1 to 2 cm, joints marked by a row of bolts. No
  smoothing between facets.
- **Tube work** (guards, cages, steps, a whole space frame): `tube()` with `bend` set: tube is bent, never mitred. Six sides
  is enough for anything under 5 cm; four for a whip or a rod.
- **Turned parts** (wheels, drums, barrels, flasks): `lathe()` from a profile.
- Edges are never left razor-sharp on anything bigger than a hand: the bevel is what catches the light.
- **Glass is opaque** and mirror-dark, set in a rubber surround or a bolted frame. Cabs have no interiors.
- Seams, vents and recesses are dark strips 3 to 5 mm proud of the panel (there are no textures and no normal maps).
- **No text.** There are no textures: markings are colour blocks (a stripe, hazard banding, a plate).

## Materials

A model says what each surface **is**; the game owns how that is shaded (`src/rig.js`). Five classes:

| Class | What it is | Shaded as (high tier) |
|---|---|---|
| `paint` | body colour, anything painted | satin: roughness 0.44, metalness 0.22, reflects the storm |
| `trim` | rubber, plastic, bed liner, underbody, webbing: everything matt and dark | roughness 0.86, metalness 0.04 |
| `steel` | bare or plated metal; the colour says which (pale = chrome, mid = brushed, dark = gunmetal) | roughness 0.26, metalness 0.9 |
| `glass` | windows | roughness 0.06, metalness 0.85, mirrors the storm |
| `lamp` | a lit lens | unshaded, full colour |

Tyres are `trim` in the `wheel` part and get the game's rubber. The low tier draws everything in one Lambert material, so
**a model must still read with flat colour alone**: do not rely on reflections to separate two parts; separate them by value.

Colour rules:

- Colours are sRGB hex, per object, from the shared palette in `common.py` plus the vehicle's own body colours.
- The game adds mud below the sills (`grime()`) and grades the whole frame (`src/film.js`: saturation roughly halved,
  greens to olive). Judge colours in the game, not in Blender: a hazard yellow reads as tan in the storm's shade, and
  that is the look.
- Signal pink (`#ff3f8e`) is the game's own colour (the storm's heart, the telegraphs, the harpoon head, tail lamps). The
  grade leaves it at full strength. Do not use it for anything else.
- **Occlusion is baked**, per corner, by the exporter (`occlusion()` in `common.py`: 40 rays over the hemisphere, cast
  against the vehicle itself with stand-in tyres in the arches), and the game multiplies it into the colour. It is what
  makes a bed look deep and an arch look dark. Lenses and glass are not darkened.

## The wheel

`tyre(R, W, rim_r, lugs, lug_h, chunky)` builds the carcass (bead, bulged sidewall, shoulder, crown), a raised band on the
sidewall and a staggered block tread whose shoulder blocks wrap onto the sidewall. The rim is the vehicle's own (the Mule:
white eight-spoke steel; the Bulldog: a drab two-piece with clamp bolts and a proud hub). A wheel is modelled once, on the
axle, **outer face toward +x**; the game turns it round for the other side.

A convoy vehicle's wheels never turn and are never close: build one with `tyre(..., lite=True)` (a coarser carcass, no
sidewall band, 8 to 12 lugs) and a rim of one or two lathes, about 800 triangles, then `stamp()` it to the four corners as
part of the body (`flip=True` for the other side) and `scrap()` the original.

## The turret, and what a vehicle owes it

One turret (`turret.py`) is carried by every rig: a harpoon launcher on a slewing ring, its winch, and the rig's own gun on
the near trunnion (`gun_mule`, `gun_bulldog`, `gun_whippet`: add one per rig).

- The vehicle provides a **fixed race**: radius 0.42, its top face 0.05 above the turret's origin, on a seat that visibly
  carries it (a pedestal through the bed floor, a doubler plate on a deck).
- The turret turns through 360 degrees. Below 0.9 above its origin nothing on it reaches further than 0.48 from the axis;
  above that, the barrel reaches 1.3 and the harpoon 2.2, rising at 18 degrees (so 0.42 up for every metre out from 1.0
  above the origin). **Keep the vehicle out of that envelope**: cabs, cages, beacons, aerials, stacks.
- The game fires from `(0, 0.85, 0)` above the origin; that point is not to move.
- A small rig may carry it smaller and higher: `meta.turret = {scale, lift}` (the Whippet: 0.8, on a tower 0.55 above the
  ring, so it turns over the roll cage). The envelope scales with it and starts at the lifted origin; the fixed race is
  `0.42 x scale` across, its top `0.05 x scale` above that origin.
- The launcher's head is `broadhead()` in the kit: every harpoon in the game is the same shape at its own size.

## What a model tells the game: `meta`

A model carries the places where the game bolts things on to it (game axes: x right-handed with y up, z forward):

| Key | Meaning |
|---|---|
| `track` | half the distance between the wheels |
| `plating` | the workshop's flank armour: `[x, height of its middle, its height at level 5, [[station, length], ...]]` |
| `guard` | the rear-window guard (Plating 3+): `[height of its middle, station, width, height]` |
| `tips` | the turbo's exhaust tips: `[height, station]` |
| `beacon` | where a beacon's glow is drawn (the Mule, and each convoy vehicle: never ahead of its gunner's eye) |
| `turret` | `{scale, lift}`: the turret drawn smaller and higher (the Whippet) |

**The convoy** (`src/convoy.js`) is given more by the game than a rig is, and a model is built round it: the sill height,
the length, the axle stations and track, the gunner's eye, the point the weapon's shot leaves from, and where the headlamps'
glow is drawn. They are listed at the top of each convoy script. A convoy model is the `body` part alone (wheels included)
and its `meta` is `{id, beacon}`.

Give the workshop's parts a real surface to sit on (a door, a skirt, a window that is actually there), and check every
upgrade at level 0 and level 5.

## The file

`assets/models/<id>.json`, format 2: `{v: 2, meta, pal, parts}`. Each part is `<part>_<class>` (the body's parts are the bare
class names), indexed, in integers: positions in millimetres, a palette index and an occlusion value per vertex. Normals are
not written: two corners share a vertex in the file only where they shared a normal in Blender, so the game gets the same
smoothing back by averaging the faces round each vertex (`readModel` in `src/rig.js`), and the files are a quarter smaller. When a model is re-exported, bump `MODEL_REV` in `src/rig.js`:
assets are cached by browsers for a day, and the revision is in the address.

## Budgets

| | Triangles |
|---|---|
| A body (everything but the wheels) | 15,000 at most |
| One wheel | 3,000 at most |
| The turret with one gun | 6,000 at most |
| A convoy vehicle, whole, wheels included | 10,000 at most |
| The rig and the whole convoy together, as drawn | 75,000 at most, in 48 draw calls at most (`tests/perf.mjs`) |

Draw calls: a body is five meshes (one per class), a wheel three, the turret three; a convoy vehicle is five in all. `export(..., report=N)` in the run's
arguments lists the heaviest objects. Spend triangles where the camera is: bolts and bevels on the tail and the face, not
on the chassis. `tests/perf.mjs` must still pass (the low tier holds its frame rate).

## How a vehicle is judged

Never in Blender. In the game's renderer, with the game's light, mud and film grade:

```
node tests/modelshots.mjs            # every rig, bare and at workshop level 5, and every convoy vehicle: a walk-round, the
                                     # turret trained four ways, the chase camera at phone size, landscape and portrait, and
                                     # the convoy in formation round the first rig named (RIGS=mule,harpoon picks vehicles)
```

Look at, in this order: the chase camera and the formation (does the outline say which vehicle it is; does the tail carry
it; is its colour there); the walk-round
(proportions, stance, nothing floating, nothing passing through anything, with the turret trained fore, aft and abeam); the
close views (edges, joints, lamps); level 5 (every upgrade sits on something); `LOW=1` (it reads in flat colour).
Then the unit tests (`tests/rig.test.mjs` reads every model file), `tests/perf.mjs` (it puts the rig and the whole convoy in
the frame at once), a played chase, and the view from every seat.

## Building one

```
meshcraft run_script  path: art-direction/models/<id>.py  args: {out: assets/models/<id>.json}
```

Start a new vehicle from the sentence that says what it is, then the profile, then the skin or the plates, then the tail.
The kit's names are the script's globals: do not reuse `T` (tau), `HEAD`, `TAIL`, `CABLE` or the other palette names for
your own values.
Give it a `<id>.json.license.json` beside the model, as the others have.
