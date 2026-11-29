# The Whippet: a desert prerunner stripped to its frame, with a gun tower over the engine. Fastest, and made of paper.
# Run: meshcraft run_script, args {out: assets/models/whippet.json}. The standard is STANDARDS.md; the shared kit is common.py.
# At the game's dimensions (src/rig.js: length 4.2, width 2.0, wheels r 0.64 at y +-1.386, the light bar's glow at 2.54 over
# the main hoop, the turret's ring at 1.40 behind the seats).
#
# What makes it the Whippet: it is the third kind of surface. The Mule is stamped sheet and the Bulldog welded plate; this is
# tube. A space frame in cream with nothing hung on it that does not earn its weight: a fibreglass nose, two thin side panels
# and a roof skin in teal, two seats. The wheels stand far outside the frame on long arms with yellow coil-overs, bare; the
# engine is in the tail, on show, under a spare lying on its rack, with megaphone exhausts. And the gun does not sit in it, it
# stands over it: a four-legged tower rises from the frame behind the seats and carries the turret above the roll cage (the
# game draws it at four fifths the size, lifted to the tower's head: meta.turret), so it turns all the way round over the
# lamps. Low nose, cage, tall tower: nothing else in the game has that outline.
import os
exec(open(os.path.join(os.path.dirname(__file__), 'common.py')).read())
kit.reset()
BODY, FRAMEC, RED, ORANGE = '#2f8f9a', CREAM, '#e2322c', '#d9631e'
WR, WY, TRACK, TW = 0.64, 1.386, 1.28, 0.42
RING, LIFT, TS = (0, -1.092, 1.40), 0.55, 0.8            # the turret's origin; how far the tower lifts it; the size it is drawn at
TOP = RING[2] + LIFT                                     # the tower's head: where the turret's own origin ends up
R = 0.042                                                # the frame's tube
def bar(pts, r=R, bend=0.0, col=FRAMEC, cls=PAINT, sides=6): return put(tube(pts, r, sides, bend=bend), cls, col)
def both(f):
    for sx in (1, -1): f(sx)
def strut(a, b, body=0.034, coil=0.068):
    """A coil-over between two points: the damper, and a spring round its upper two thirds (a ridged sleeve: it reads as coils)."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; put(tube([a, b], body, 6), STEEL, GUN)
    prof = [(L * 0.30, body)]; n = 7
    for i in range(n): y = L * (0.32 + 0.6 * i / n); prof += [(y, coil - 0.018), (y + L * 0.3 / n, coil)]
    prof += [(L * 0.94, coil - 0.018), (L * 0.95, body)]
    o = lathe(prof, 8, 'Z', closed=False); o.data.transform(Matrix.Translation(a) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()); put(o, PAINT, HAZ)

# ---- the frame: floor rails, the main hoop and the front hoop, roof rails, the stays down to the tail
def frame(sx):
    bar([(sx * 0.42, 1.78, 0.78), (sx * 0.74, 0.80, 0.72), (sx * 0.84, -0.42, 0.72), (sx * 0.56, -1.40, 0.85), (sx * 0.56, -2.02, 0.85)], bend=0.12)      # floor rail
    bar([(sx * 0.84, -0.42, 0.72), (sx * 0.82, -0.42, 1.55), (sx * 0.66, -0.42, 2.46)], bend=0.2)                                                     # main hoop leg
    bar([(sx * 0.74, 0.80, 0.72), (sx * 0.82, 0.86, 1.34), (sx * 0.64, 0.40, 2.40)], bend=0.12)                                                        # front hoop leg
    bar([(sx * 0.64, 0.40, 2.40), (sx * 0.66, -0.42, 2.46)])                                                                                          # roof rail
    bar([(sx * 0.62, -0.42, 2.40), (sx * 0.56, -2.02, 1.05), (sx * 0.56, -2.02, 0.85)], bend=0.1)                                                      # stay
    bar([(sx * 0.82, 0.86, 1.34), (sx * 0.82, -0.42, 1.30)], r=0.034)                                                                                 # door bar
    bar([(sx * 0.84, -0.42, 0.74), (sx * 0.58, -1.25, 1.62)], r=0.034)                                                                                # a diagonal into the stay
both(frame)
for y, z, hw in ((-0.42, 2.46, 0.66), (0.40, 2.40, 0.64), (0.86, 1.34, 0.82), (-2.02, 1.05, 0.56), (-2.02, 0.85, 0.56), (-0.42, 0.72, 0.84), (0.80, 0.72, 0.74), (-1.40, 0.85, 0.56)):
    bar([(-hw, y, z), (hw, y, z)])                                                                                                                     # the cross tubes
bar([(-0.62, -0.42, 1.30), (0.62, -0.42, 2.40)], r=0.03); bar([(0.62, -0.42, 1.30), (-0.62, -0.42, 2.40)], r=0.03)                                       # the X behind the seats

# ---- the skin: a fibreglass nose, a side panel each side, a roof; number discs, a cream stripe
nose = prism([(0.86, 1.34), (1.22, 1.37), (2.02, 1.08), (2.10, 0.98), (2.10, 0.88), (0.86, 0.84)], 1.56, 'X')
slice_grid(nose, [-0.5, 0, 0.5], [1.22, 1.6]); kit.deform(nose, lambda v: Vector((v.x * (1 - 0.42 * max(0, (v.y - 0.86) / 1.24)), v.y, v.z + (0.03 * (1 - (v.x / 0.78) ** 2) if v.z > 1.0 else 0))))
put(bevel(nose, 0.03, 2), PAINT, BODY)
st = prism([(0.87, 1.352), (1.22, 1.382), (2.02, 1.092), (2.10, 0.99), (2.105, 0.99), (2.03, 1.105), (1.22, 1.412), (0.87, 1.382)], 0.26, 'X'); put(st, PAINT, CREAM)
put(cyl(0.19, 0.012, (0, 1.52, 1.292), 'Z', 16, rot=(-0.345, 0, 0)), PAINT, CREAM)                                                                   # number disc on the nose
def skin(sx):
    put(quad([(sx * 0.875, 0.82, 0.76), (sx * 0.895, -0.40, 0.76), (sx * 0.875, -0.40, 1.28), (sx * 0.86, 0.84, 1.30)], 0.03), PAINT, BODY)
    put(quad([(sx * 0.896, 0.80, 1.08), (sx * 0.912, -0.38, 1.08), (sx * 0.905, -0.38, 1.17), (sx * 0.89, 0.80, 1.17)], 0.012), PAINT, CREAM)
    put(cyl(0.2, 0.014, (sx * 0.903, 0.18, 1.0), 'X', 16), PAINT, CREAM)                                                                            # number disc
both(skin)
put(box((1.26, 0.86, 0.03), (0, -0.01, 2.475), bevel=0.01, rot=(-0.073, 0, 0)), PAINT, BODY)                                                         # roof skin
put(box((0.26, 0.862, 0.032), (0, -0.01, 2.478), rot=(-0.073, 0, 0)), PAINT, CREAM)
put(quad([(-0.74, 0.80, 1.36), (0.74, 0.80, 1.36), (0.66, 0.60, 1.86), (-0.66, 0.60, 1.86)], 0.016), GLASS, GLASSC)                                  # a wind deflector, not a windscreen

# ---- the cockpit: a floor, two seats, a dash and a wheel
put(box((1.5, 1.3, 0.03), (0, 0.2, 0.74)), STEEL, GALV)
def seat(sx):
    put(box((0.46, 0.5, 0.12), (sx * 0.38, 0.0, 0.88), bevel=0.03), TRIM, INK)
    put(box((0.46, 0.13, 0.86), (sx * 0.38, -0.27, 1.30), bevel=0.04, rot=(0.16, 0, 0)), TRIM, INK)
    put(box((0.30, 0.14, 0.2), (sx * 0.38, -0.33, 1.80), bevel=0.04, rot=(0.16, 0, 0)), TRIM, INK)
    put(box((0.05, 0.02, 0.5), (sx * 0.38 + 0.1, -0.20, 1.36), rot=(0.16, 0, 0)), PAINT, RED); put(box((0.05, 0.02, 0.5), (sx * 0.38 - 0.1, -0.20, 1.36), rot=(0.16, 0, 0)), PAINT, RED)   # harness
both(seat)
put(box((1.5, 0.12, 0.2), (0, 0.80, 1.24), bevel=0.03), TRIM, INK)
put(tube([(0.38, 0.78, 1.22), (0.38, 0.50, 1.36)], 0.02, 5), STEEL, GUN)
put(turn(kit.torus('wheel', 0.17, 0.02, (0.38, 0.49, 1.365), 'Y', major=12, minor=5), (-0.45, 0, 0), (0.38, 0.49, 1.365)), TRIM, INK)

# ---- the front end: long arms, coil-overs to a strut bar over the nose, a tube bumper carrying the lamps, a skid plate
def front(sx):
    hub = (sx * 1.03, WY, WR - 0.06)
    for y in (1.66, 1.14): bar([(sx * 0.42, y, 0.76), hub], r=0.03, col=GUN, cls=STEEL)                                                                 # lower arm
    for y in (1.60, 1.20): bar([(sx * 0.46, y, 1.10), (sx * 1.0, WY, WR + 0.26)], r=0.026, col=GUN, cls=STEEL)                                           # upper arm
    put(box((0.10, 0.16, 0.5), (sx * 1.03, WY, WR + 0.08), bevel=0.02), STEEL, GUN)                                                                   # upright
    bar([(sx * 0.42, 1.38, 0.76), (sx * 0.50, 1.38, 1.47)])                                                                                            # shock tower
    strut((sx * 0.86, WY, WR - 0.02), (sx * 0.52, 1.38, 1.44))
    bar([(sx * 0.42, 1.78, 0.78), (sx * 0.46, 2.22, 0.86), (sx * 0.66, 2.24, 1.20)], bend=0.1)                                                           # bumper leg, up to the lamp
    put(cyl(0.135, 0.12, (sx * 0.66, 2.25, 1.28), 'Y', 12, bevel=0.02), STEEL, CHROME); put(cyl(0.115, 0.02, (sx * 0.66, 2.315, 1.28), 'Y', 12), LAMP, HEAD)
bar([(-0.50, 1.38, 1.47), (0.50, 1.38, 1.47)]); bar([(-0.46, 2.22, 0.86), (0.46, 2.22, 0.86)]); bar([(-0.66, 2.24, 1.20), (0.66, 2.24, 1.20)], r=0.034)
both(front)
put(quad([(-0.40, 2.22, 0.84), (0.40, 2.22, 0.84), (0.44, 1.55, 0.70), (-0.44, 1.55, 0.70)], 0.02), STEEL, GALV)

# ---- the tail: trailing arms and coil-overs, the engine on show, megaphones, fuel either side of the tower, a spare on its rack
def rear(sx):
    bar([(sx * 0.84, -0.42, 0.72), (sx * 1.04, -WY, WR)], r=0.045, col=GUN, cls=STEEL)                                                                  # trailing arm
    put(tube([(sx * 0.16, -WY, 0.92), (sx * 1.04, -WY, WR)], 0.03, 6), TRIM, '#2b3335')                                                             # half-shaft
    strut((sx * 1.02, -WY + 0.10, WR + 0.06), (sx * 0.66, -1.02, 1.72))
    # a side pod over the rear frame: the one place it carries bodywork behind the seats. The tail lamp is in its end, where the spare does not hide it
    pod = box((0.24, 1.56, 0.42), (sx * 0.69, -1.26, 1.06)); slice_grid(pod, (), [-1.9]); kit.deform(pod, lambda v: Vector((v.x, v.y, v.z - (0.10 if v.y < -1.95 and v.z > 1.1 else 0))))
    put(bevel(pod, 0.035, 2), PAINT, BODY); put(box((0.245, 1.50, 0.05), (sx * 0.69, -1.24, 1.19)), PAINT, CREAM)
    put(box((0.19, 0.04, 0.15), (sx * 0.69, -2.045, 1.04), bevel=0.012), LAMP, TAIL); put(box((0.23, 0.03, 0.19), (sx * 0.69, -2.035, 1.04), bevel=0.012), TRIM, INK)
    put(box((0.22, 0.36, 0.2), (sx * 0.69, -0.82, 1.36), bevel=0.04), PAINT, RED); put(cyl(0.05, 0.03, (sx * 0.69, -0.74, 1.47), 'Z', 8), STEEL, CHROME)   # fuel cell on the pod, its cap
    put(box((0.24, 0.04, 0.22), (sx * 0.69, -0.86, 1.36)), TRIM, INK)                                                                                 # its strap
    bar([(sx * 0.30, -1.74, 1.10), (sx * 0.48, -1.96, 0.96), (sx * 0.48, -2.20, 0.98)], r=0.045, bend=0.08, col=CHROME, cls=STEEL)                       # header
    put(cyl(0.05, 0.44, (sx * 0.48, -2.40, 1.02), 'Y', 10, r2=0.105, rot=(-0.2, 0, 0)), STEEL, CHROME)                                                # megaphone
both(rear)
put(box((0.60, 0.50, 0.32), (0, -1.74, 1.02), bevel=0.03), STEEL, GUN)                                                                               # block
for sx in (1, -1): put(box((0.17, 0.48, 0.09), (sx * 0.2, -1.74, 1.21), bevel=0.02, rot=(0, sx * 0.5, 0)), STEEL, CHROME)                             # rocker covers
put(cyl(0.16, 0.07, (0, -1.74, 1.30), 'Z', 12, bevel=0.015), STEEL, CHROME)                                                                          # air cleaner
put(box((0.34, 0.42, 0.3), (0, -1.36, 0.94), bevel=0.04), STEEL, GUN)                                                                                # transaxle
put(cyl(0.2, 0.04, (0, -2.0, 1.02), 'Y', 12), TRIM, INK)                                                                                             # the fan's pulley, facing you
bar([(-0.56, -2.02, 1.05), (-0.56, -2.06, 2.90)], r=0.008, col=GUN, cls=STEEL, sides=4)                                                              # a whip on the tail corner, behind the gunner, and its pennant
put(quad([(-0.56, -2.06, 2.90), (-0.56, -2.06, 2.70), (-0.56, -2.42, 2.80)], 0.012), PAINT, ORANGE)
put(box((0.44, 0.016, 0.20), (0, -2.07, 1.05), bevel=0.006), PAINT, CREAM); put(box((0.34, 0.006, 0.06), (0, -2.08, 1.05)), TRIM, INK)               # plate
SP = (0, -1.98, 1.42)                                                                                                                                # the spare
spare = tyre(WR, TW, 0.36, lugs=12, lug_h=0.022, part='body', lite=True) + [put(lathe([(-0.15, 0.33), (-0.15, 0.37), (0.15, 0.37), (0.15, 0.33), (0.08, 0.3), (0.04, 0.12)], 14, closed=False), PAINT, BODY), put(lathe([(0.04, 0.12), (0.09, 0.10), (0.10, 0)], 10, closed=False), PAINT, CREAM)]   # on a steel wheel in the body's teal: from behind, the colour you know it by
sp = stamp(spare, SP, rot=(0, math.radians(-90), 0)); scrap(spare)
for o in sp: turn(o, (math.radians(30), 0, 0), SP)                                                                                                   # laid back on its rack, its face to the sky and to you
for sx in (1, -1): bar([(sx * 0.56, -2.02, 1.05), (sx * 0.2, -2.0, 1.32)], r=0.03)                                                                     # the rack
put(box((0.7, 0.05, 0.02), (SP[0], SP[1], SP[2] + 0.2), rot=(math.radians(30), 0, 0), pivot=SP), TRIM, ORANGE)                                       # the strap across it

# ---- the gun tower: four legs from the frame to a head above the cage, a floor for the gunner, a rung up
for sx in (1, -1):
    bar([(sx * 0.52, -0.66, 0.85), (sx * 0.25, -0.88, TOP - 0.06)]); bar([(sx * 0.52, -1.40, 0.85), (sx * 0.25, -1.30, TOP - 0.06)])
    bar([(sx * 0.47, -0.70, 1.22), (sx * 0.47, -1.39, 1.22)], r=0.03); bar([(sx * 0.36, -0.79, 1.60), (sx * 0.36, -1.34, 1.60)], r=0.026)
bar([(-0.52, -0.66, 0.85), (0.52, -0.66, 0.85)]); bar([(-0.36, -1.34, 1.60), (0.36, -1.34, 1.60)], r=0.026); bar([(-0.47, -1.39, 1.22), (0.47, -1.39, 1.22)], r=0.03)
put(box((0.92, 0.66, 0.025), (0, -1.05, 1.21)), STEEL, GUN)                                                                                          # where the gunner stands
put(box((0.62, 0.56, 0.035), (RING[0], RING[1], TOP - 0.045), bevel=0.01), STEEL, GUN)                                                              # the head plate
put(cyl(0.42 * TS, 0.07, (RING[0], RING[1], TOP + 0.05 * TS - 0.035), 'Z', 20), STEEL, GUN)                                                         # the fixed race: its top 0.05 (at the turret's size) above the turret's origin
bolts(ring((RING[0], RING[1], TOP - 0.027), 0.26, 6, 'Z'), (0, 0, 1), r=0.02, hexc=STEELC, sides=5)

# ---- the roof lamps, over the main hoop where the game puts their glow: four round, amber, in chrome rims
for x in (-0.6, -0.2, 0.2, 0.6):
    put(cyl(0.11, 0.15, (x, -0.40, 2.585), 'Y', 12), LAMP, AMBER); put(cyl(0.118, 0.03, (x, -0.33, 2.585), 'Y', 12), STEEL, CHROME)
    put(cyl(0.085, 0.01, (x, -0.322, 2.585), 'Y', 10), LAMP, '#ffe08a'); put(box((0.03, 0.05, 0.05), (x, -0.40, 2.49)), TRIM, INK)

# ---- the wheel: a desert tyre on a spun alloy with a teal clamp ring (outer face +x)
tyre(WR, TW, 0.36, lugs=16, lug_h=0.022)
put(lathe([(-0.17, 0.31), (-0.17, 0.375), (-0.14, 0.375), (-0.13, 0.35), (0.13, 0.35), (0.15, 0.375), (0.185, 0.375), (0.185, 0.335), (0.12, 0.30), (0.05, 0.13), (0.10, 0.09), (0.125, 0)], 20, closed=False), STEEL, '#b8bcb8', 'wheel')
put(lathe([(0.185, 0.335), (0.20, 0.34), (0.20, 0.385), (0.185, 0.39)], 20, closed=False), PAINT, BODY, 'wheel')
put(cyl(0.30, 0.02, (-0.12, 0, 0), 'X', 14), TRIM, '#1b2021', 'wheel')
bolts(ring((0.20, 0, 0), 0.362, 12, 'X'), (1, 0, 0), r=0.014, h=0.012, hexc=STEELC, part='wheel', sides=5)
bolts(ring((0.075, 0, 0), 0.16, 5, 'X'), (1, 0, 0), r=0.02, h=0.03, hexc=GUN, part='wheel', sides=5)

# ---- out
standins = [cyl(WR, TW, (sx * TRACK, wy, WR), 'X', 16) for sx in (1, -1) for wy in (WY, -WY)]
meta = {"id": "whippet", "track": TRACK,
        "turret": {"scale": TS, "lift": LIFT},                    # drawn at four fifths, its origin lifted to the tower's head (the muzzle the game fires from does not move)
        "plating": [0.945, 1.02, 0.34, [[0.21, 1.14]]],           # on the side panels
        "tips": [0.92, -2.24]}                                    # the turbo's tips come out under the megaphones
export(args["out"], meta, {'body': {'ao': ['body'], 'extra': standins}, 'wheel': {'ao': ['wheel'], 'reach': 0.5}})
