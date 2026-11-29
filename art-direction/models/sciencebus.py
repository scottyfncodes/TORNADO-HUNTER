# Doc's science bus: a 1990s conventional short school bus, retired from the route and drafted into science.
# Run: meshcraft run_script, args {out: assets/models/sciencebus.json}. The standard is STANDARDS.md; the shared kit is common.py.
# At the game's dimensions (src/convoy.js: sill 1.0, the body 2.4 wide from y -3.2 to +2.0, the hood on to +3.35, wheels r 0.68
# at y +2.5 and -2.0 on a half-track of 1.28, the headlamps' glow at (+-0.75, 3.7, 1.3), the beacon's at (0, 0, 3.6)).
#
# What makes it a school bus at a glance, and it has to be one at 25 m: a long engine hood ahead of an upright body, separate
# fenders over the front wheels, a crowned roof with rounded corners, a row of windows over rub rails, cross-view mirrors on
# arms at the nose, an emergency door in the tail under the four warning lamps. What makes it Doc's: it is slate where it was
# yellow, with one red belt stripe, and the roof is a laboratory: a walkway with a ladder up the tail, a radar dish, a radome,
# an instrument mast, a red case of spares, the beacon, and DOROTHY's canisters in a hazard cage at the back, where the driver
# of the chase camera sees them. You drive this one (phase 4), so the tail and the roof from behind and above carry the detail.
# The wheels are part of the body: a convoy vehicle is never close enough to be seen turning.
import os
exec(open(os.path.join(os.path.dirname(__file__), 'common.py')).read())
kit.reset()
BODY, DOOR, STRIPE, RAIL, GREEN, CASE = '#434d53', '#57636a', '#c9412e', '#5a6468', '#62f58c', '#c9412e'
HW, Y0, Y1, SILL, EAVE, ROOF = 1.2, -3.2, 2.0, 0.66, 2.62, 3.06           # half-width, tail, front wall, the skirt's lower edge, where the roof starts to turn, its crown
WR, WF, WB, TRACK, TW = 0.68, 2.5, -2.0, 1.28, 0.50
ARCH = WR + 0.14
DECK = 3.16                                                               # top of the roof walkway

# ---- the body: one cross-section (flat sides, turned eaves, a crowned roof) run from the tail to the front wall
half = [(HW, SILL), (HW, EAVE), (1.17, 2.78), (1.08, 2.92), (0.92, 3.0), (0.5, 3.045)]
body = prism([(-x, z) for x, z in half] + [(0, ROOF)] + half[::-1], Y1 - Y0, 'Y', (0, (Y0 + Y1) / 2, 0))
slice_grid(body, (), frange(-2.75, 1.55, 8))                              # (rings for the occlusion to land on: under the roof gear, behind the arches)
for wy in (WB, WF): cut(body, cyl(ARCH, 3.2, (0, wy, WR), 'X', 20))            # the rear arches, and the notch the front wheels need in the body's front corners
put(bevel(body, 0.03, 1), PAINT, BODY)
def arc_band(wy, r0, r1, a0, a1, x0, x1, n=10):
    """A fender: a band of an arc over a wheel, between two stations across the vehicle."""
    A = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    pts = [(wy + math.cos(a) * r1, WR + math.sin(a) * r1) for a in A] + [(wy + math.cos(a) * r0, WR + math.sin(a) * r0) for a in reversed(A)]
    return prism(pts, abs(x1 - x0), 'X', ((x0 + x1) / 2, 0, 0))
for sx in (1, -1):
    put(arc_band(WB, ARCH - 0.01, ARCH + 0.07, 12, 168, sx * 1.17, sx * 1.56), TRIM, INK)             # rubber flares over the rear wheels, which stand outside the body
    put(box((0.44, 0.03, 0.46), (sx * 1.30, WB - 0.86, 0.50)), TRIM, INK)                              # mud flaps

# ---- the hood: narrower than the body, crowned, tapering to the nose; separate fenders over the front wheels
hood = prism([(Y1 - 0.02, 0.92), (Y1 - 0.02, 1.95), (3.02, 1.82), (3.28, 1.70), (3.35, 1.50), (3.35, 1.0), (3.26, 0.92)], 1.84, 'X')
slice_grid(hood, [-0.5, 0, 0.5], [2.5, 3.02])
def nose(v):
    k = (v.y - Y1) / 1.35; v.x *= 1 - 0.05 * max(0, k)
    if v.z > 1.4: v.z += 0.05 * (1 - (v.x / 0.92) ** 2)
    return v
kit.deform(hood, nose); put(bevel(hood, 0.035, 1), PAINT, BODY)
put(box((1.7, 1.3, 0.34), (0, 2.62, 0.84)), TRIM, '#0e1213')                                          # the dark under it
for sx in (1, -1):
    put(bevel(arc_band(WF, ARCH - 0.02, ARCH + 0.05, -18, 196, sx * 0.84, sx * 1.57, 12), 0.015, 1), PAINT, BODY)
    put(box((0.70, 0.05, 0.42), (sx * 1.21, WF + 0.82, 0.72), bevel=0.01, rot=(0.3, 0, 0)), PAINT, BODY)   # the fender's apron, down to the bumper
# the face: a chrome-framed grille, round lamps where the game puts their glow, markers, the bumper
put(box((1.02, 0.05, 0.56), (0, 3.345, 1.36), bevel=0.02), STEEL, CHROME)
put(box((0.92, 0.05, 0.46), (0, 3.36, 1.36), bevel=0.01), TRIM, '#0e1213')
for z in (1.22, 1.36, 1.50): put(box((0.9, 0.03, 0.025), (0, 3.385, z)), STEEL, CHROME)
for sx in (1, -1):
    put(cyl(0.165, 0.05, (sx * 0.75, 3.335, 1.30), 'Y', 12), STEEL, CHROME)
    put(cyl(0.13, 0.05, (sx * 0.75, 3.355, 1.30), 'Y', 12), LAMP, HEAD)
    put(box((0.16, 0.05, 0.08), (sx * 1.22, WF + 0.90, 1.02)), LAMP, MARKER)
put(box((2.52, 0.20, 0.24), (0, 3.47, 0.98), bevel=0.04), STEEL, CHROME)
put(box((2.52, 0.20, 0.24), (0, Y0 - 0.12, 0.98), bevel=0.04), STEEL, CHROME)

# ---- glass: the windscreen in two panes, five windows a side on a dark band (the door takes the first on the kerb side)
put(box((2.16, 0.02, 0.84), (0, Y1 + 0.006, 2.33)), TRIM, '#0e1213')
for sx in (1, -1):
    put(box((1.0, 0.02, 0.72), (sx * 0.53, Y1 + 0.018, 2.33)), GLASS, GLASSC)
    put(tube([(sx * 0.2, Y1 + 0.04, 1.98), (sx * 0.72, Y1 + 0.04, 2.14)], 0.012, 4), TRIM, INK)       # wipers
    put(box((0.02, 4.42, 0.60), (sx * (HW + 0.004), -0.50, 2.25)), TRIM, '#0e1213')                   # the window band
    for i in range(5):
        if sx > 0 and i == 0: continue
        put(box((0.02, 0.76, 0.50), (sx * (HW + 0.014), 1.35 - i * 0.92, 2.25)), GLASS, GLASSC)
    # rub rails, and the one red stripe at the belt
    for z in (1.12, 1.42): put(box((0.035, 5.1, 0.07), (sx * (HW + 0.012), -0.6, z), bevel=0.012), STEEL, RAIL)
    put(box((0.03, 5.16, 0.19), (sx * (HW + 0.006), -0.6, 1.76)), PAINT, STRIPE)
    # a mirror at the screen pillar, and the cross-view mirror out on its arm at the nose
    put(tube([(sx * 1.18, 1.96, 2.1), (sx * 1.48, 2.06, 2.16), (sx * 1.18, 1.96, 2.56)], 0.014, 4, bend=0.05), TRIM, INK)
    put(box((0.05, 0.16, 0.34), (sx * 1.48, 2.06, 2.30), bevel=0.012), TRIM, INK); put(box((0.012, 0.13, 0.30), (sx * 1.48, 2.035, 2.30), rot=(0, 0, 1.57)), STEEL, CHROME)
    put(tube([(sx * 0.90, 3.0, 1.84), (sx * 1.26, 3.34, 2.02), (sx * 1.30, 3.38, 2.34)], 0.016, 4, bend=0.08), TRIM, INK)
    put(cyl(0.15, 0.04, (sx * 1.30, 3.38, 2.38), 'Y', 10), TRIM, INK); put(cyl(0.13, 0.012, (sx * 1.30, 3.355, 2.38), 'Y', 10), STEEL, CHROME)
# the entry door: two tall leaves of glass and the dark of the step well under them
put(box((0.02, 0.84, 1.50), (HW + 0.004, 1.47, 1.78)), TRIM, '#0e1213')
for y in (1.27, 1.67): put(box((0.02, 0.34, 1.12), (HW + 0.014, y, 1.94)), GLASS, GLASSC)
# warning lamps at the roof's front edge: amber inboard, red (the game's signal pink) outboard
for sx in (1, -1):
    put(box((0.16, 0.04, 0.12), (sx * 0.36, Y1 + 0.012, 2.86)), LAMP, MARKER); put(box((0.16, 0.04, 0.12), (sx * 0.64, Y1 + 0.012, 2.86)), LAMP, TAIL)

# ---- the tail, the end you follow: the emergency door and its window, a window either side, the four warning lamps over it,
# lamps low at the corners, the stripe carried across, the plate on the bumper
TY = Y0
put(box((1.10, 0.03, 1.52), (0, TY - 0.012, 2.0), bevel=0.012), PAINT, DOOR)
put(box((0.78, 0.02, 0.50), (0, TY - 0.03, 2.42)), GLASS, GLASSC)
put(box((0.30, 0.03, 0.04), (0.28, TY - 0.04, 1.86)), STEEL, CHROME)                                  # its bar handle
for z in (1.45, 2.55): put(cyl(0.024, 0.14, (-0.57, TY - 0.03, z), 'Z', 6), STEEL, GUN)                # hinges
put(box((2.34, 0.03, 0.19), (0, TY - 0.022, 1.76)), PAINT, STRIPE)
for x in (-0.565, 0.565): put(box((0.035, 0.012, 1.54), (x, TY - 0.03, 2.0)), PAINT, HAZ)                # reflective tape round the emergency door, as the law has it
for z in (1.245, 2.755): put(box((1.165, 0.012, 0.035), (0, TY - 0.03, z)), PAINT, HAZ)
for sx in (1, -1):
    put(box((0.36, 0.02, 0.50), (sx * 0.84, TY - 0.008, 2.42)), GLASS, GLASSC)
    put(cyl(0.085, 0.04, (sx * 0.34, TY - 0.012, 2.88), 'Y', 8), LAMP, MARKER); put(cyl(0.085, 0.04, (sx * 0.60, TY - 0.012, 2.88), 'Y', 8), LAMP, TAIL)
    put(box((0.20, 0.05, 0.34), (sx * 0.98, TY - 0.016, 1.36), bevel=0.012), LAMP, TAIL)
    put(box((0.14, 0.05, 0.12), (sx * 0.74, TY - 0.016, 1.30)), LAMP, '#f4efe2')
put(box((0.44, 0.016, 0.18), (0, TY - 0.226, 0.98)), PAINT, CREAM); put(box((0.34, 0.006, 0.06), (0, TY - 0.236, 0.98)), TRIM, INK)

# ---- under it: the frame, two axles and the rear diff, a tailpipe
put(box((1.0, 6.3, 0.2), (0, 0.05, 0.80)), TRIM, FRAME)
for wy in (WF, WB): put(cyl(0.08, TRACK * 2 - 0.3, (0, wy, WR), 'X', 8), TRIM, '#2b3335')
put(lathe([(-0.22, 0.08), (-0.1, 0.2), (0.1, 0.2), (0.22, 0.08)], 8, 'X', (0, WB, WR), closed=False), TRIM, '#2b3335')
put(tube([(-0.8, -2.6, 0.76), (-0.8, Y0 - 0.2, 0.76)], 0.045, 6), STEEL, GUN)

# ---- the roof: a walkway on feet, low guard rails, the ladder up the tail
RY0, RY1 = -2.95, 0.85
for sx in (1, -1):
    put(box((0.07, RY1 - RY0, 0.07), (sx * 0.92, (RY0 + RY1) / 2, DECK - 0.035)), TRIM, INK)
    for y in (RY0 + 0.2, -1.1, RY1 - 0.2): put(box((0.07, 0.07, 0.16), (sx * 0.92, y, DECK - 0.14)), TRIM, INK)
    put(tube([(sx * 0.92, -1.9, DECK), (sx * 0.92, -1.9, DECK + 0.24), (sx * 0.92, RY1 - 0.1, DECK + 0.24), (sx * 0.92, RY1 - 0.1, DECK)], 0.022, 5, bend=0.07), TRIM, INK)
for y in frange(RY0 + 0.1, RY1 - 0.1, 10): put(box((1.82, 0.16, 0.03), (0, y, DECK - 0.015)), STEEL, '#59635f')   # the walkway's slats
LX = (-0.80, -1.06)
for x in LX:
    put(tube([(x, TY - 0.14, 1.52), (x, TY - 0.14, 3.24), (x, RY0 + 0.25, 3.30), (x, RY0 + 0.25, DECK)], 0.022, 5, bend=0.1), STEEL, STEELC)
    for z in (1.6, 2.9): put(box((0.03, 0.14, 0.03), (x, TY - 0.07, z)), STEEL, STEELC)
for z in frange(1.66, 3.1, 6): put(box((0.26, 0.03, 0.03), (-0.93, TY - 0.14, z)), STEEL, STEELC)

# DOROTHY: three canisters in a hazard cage at the back of the roof, banded black, strapped down
CY = -2.50
for x in (-0.45, 0, 0.45):
    put(cyl(0.155, 0.56, (x, CY, DECK + 0.30), 'Z', 10), PAINT, GREEN)
    put(cyl(0.165, 0.07, (x, CY, DECK + 0.045), 'Z', 10), TRIM, INK); put(cyl(0.165, 0.07, (x, CY, DECK + 0.565), 'Z', 10), TRIM, INK)
CT = DECK + 0.74
for y in (CY - 0.24, CY + 0.24):
    put(tube([(-0.76, y, DECK), (-0.76, y, CT), (0.76, y, CT), (0.76, y, DECK)], 0.03, 6, bend=0.09), PAINT, HAZ)
    for sx in (1, -1): put(cyl(0.034, 0.09, (sx * 0.76, y, DECK + 0.36), 'Z', 6), TRIM, INK)
    for x in (-0.38, 0.38): put(cyl(0.034, 0.12, (x, y, CT), 'X', 6), TRIM, INK)
for sx in (1, -1): put(tube([(sx * 0.76, CY - 0.24, CT - 0.05), (sx * 0.76, CY + 0.24, CT - 0.05)], 0.026, 6), PAINT, HAZ)
put(box((1.5, 0.012, 0.05), (0, CY - 0.17, DECK + 0.32)), TRIM, '#d9631e')

# the radar: a dish on a yoke, tipped up and back so the chase camera looks into it
DC = Vector((-0.22, -1.42, 3.74)); TILT = 0.72                                                          # (high enough to show over DOROTHY's cage from the chase camera)
dish = lathe([(-0.035, 0), (-0.015, 0.26), (0.04, 0.43), (0.125, 0.55), (0.15, 0.55), (0.065, 0.43), (0.01, 0.26), (-0.01, 0)], 14, 'Z', DC)
put(turn(dish, (TILT, 0, 0), DC), PAINT, CREAM)
ax = Vector((0, -math.sin(TILT), math.cos(TILT)))                                                    # the way it looks
put(cyl(0.035, 0.34, DC + ax * 0.2, 'Z', 6, rot=(TILT, 0, 0)), STEEL, GUN)                             # the feed, on its stalk
put(cyl(0.06, 0.07, DC + ax * 0.38, 'Z', 8, rot=(TILT, 0, 0)), TRIM, INK)
put(box((0.5, 0.36, 0.05), (DC.x, DC.y + 0.1, DECK + 0.025), bevel=0.01), STEEL, GUN)                  # its base, the post, the yoke
put(tube([(DC.x, DC.y + 0.12, DECK), (DC.x, DC.y + 0.12, 3.58), DC - ax * 0.03], 0.05, 6, bend=0.05), TRIM, INK)

# the beacon (the game draws its glow here), the red case of spares, a radome, the instrument mast with its anemometer and vane
put(box((0.3, 0.3, 0.04), (0, 0, DECK + 0.02)), STEEL, GUN); put(cyl(0.035, 0.30, (0, 0, DECK + 0.17), 'Z', 6), TRIM, INK)
put(cyl(0.13, 0.04, (0, 0, 3.49), 'Z', 10), TRIM, INK); put(cyl(0.11, 0.20, (0, 0, 3.61), 'Z', 10, r2=0.09), LAMP, AMBER); put(cyl(0.10, 0.03, (0, 0, 3.725), 'Z', 10), TRIM, INK)
put(box((0.8, 0.5, 0.38), (0.42, -0.62, DECK + 0.19), bevel=0.03), PAINT, CASE)
put(box((0.82, 0.05, 0.40), (0.42, -0.62, DECK + 0.19)), TRIM, INK)                                    # its strap
put(lathe([(0, 0.30), (0.14, 0.28), (0.25, 0.19), (0.31, 0.07), (0.32, 0)], 10, 'Z', (0.38, 1.32, 3.0)), PAINT, CREAM)
MX, MY, MT = -0.74, 0.62, 3.92
put(tube([(MX, MY, DECK), (MX, MY, MT)], 0.02, 5), STEEL, STEELC)
put(tube([(MX, MY, DECK + 0.02), (MX + 0.3, MY, DECK + 0.02)], 0.014, 4), STEEL, STEELC); put(tube([(MX, MY, 3.6), (MX + 0.28, MY, DECK + 0.03)], 0.01, 4), STEEL, STEELC)   # a foot and a stay
for k in range(3):
    a = k / 3 * T + 0.5; c = (MX + math.cos(a) * 0.15, MY + math.sin(a) * 0.15, MT - 0.03)
    put(tube([(MX, MY, MT - 0.03), c], 0.008, 4), STEEL, STEELC); put(kit.sphere('cup', 0.05, c, segs=6, rings=4), PAINT, CREAM)
put(box((0.012, 0.22, 0.08), (MX, MY - 0.03, 3.66)), PAINT, CASE)
put(box((0.2, 0.16, 0.14), (MX, MY, 3.42), bevel=0.02), PAINT, CREAM)                                  # the logger's box on the mast

# ---- the wheel: a road tyre on a dished steel wheel, built once and set down four times
w = tyre(WR, TW, 0.40, lugs=8, lite=True)
w.append(put(lathe([(-0.19, 0.36), (-0.19, 0.405), (0.19, 0.405), (0.215, 0.41), (0.215, 0.37), (0.13, 0.31), (0.13, 0.17), (0.20, 0.13), (0.20, 0)], 14, closed=False), STEEL, GALV, 'wheel'))
w.append(put(cyl(0.37, 0.02, (-0.15, 0, 0), 'X', 10), TRIM, '#1b2021', 'wheel'))
for wy in (WF, WB):
    stamp(w, (TRACK, wy, WR)); stamp(w, (-TRACK, wy, WR), flip=True)
scrap(w)

export(args["out"], {"id": "sciencebus"}, {'body': {'ao': ['body']}})
