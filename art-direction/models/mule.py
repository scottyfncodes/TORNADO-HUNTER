# The Mule: a lifted full-size farm pickup from the summer of 1996, worked into a storm-chase truck by the people who drive it.
# Run: meshcraft run_script, args {out: assets/models/mule.json}. The standard this follows is STANDARDS.md; the shared kit is
# common.py. At the game's own dimensions (src/rig.js: length 4.8, width 2.2, wheels r 0.64 at y +-1.584, body sill 0.98).
#
# What makes it the Mule, and not a pickup: stamped sheet metal with a crown to it (nothing on it is flat: the sides barrel,
# the fenders swell over the tyres, the nose tapers, the hood has a bulge), red paint with a cream stripe that wraps the
# tailgate, pocket flares, white eight-spoke steel wheels, a brush guard, an amber light bar, and a bed full of work: the
# turret's pedestal bolted through the floor, a tool chest behind the cab, and the probe canisters racked at the tailgate in a
# hazard cage with the beacon on its corner. The turret itself is turret.py; the workshop's parts are bolted on by src/rig.js
# at the places `meta` names.
import os
exec(open(os.path.join(os.path.dirname(__file__), 'common.py')).read())
kit.reset()
W, H = 2.2, 1.1                                                 # width, half of it
BODY, STRIPE, CLAD, GREEN = '#c23a2c', CREAM, '#22292b', '#62f58c'
WR, WY, TRACK, TW = 0.64, 1.584, 1.15, 0.50                     # wheel radius, axle stations, half track, tyre width
ARCH = WR + 0.16
FLOOR, RAIL = 1.03, 1.76                                        # bed floor, top of the bed rail
RING = (0, -1.44, 1.53)                                         # the turret's origin (src/rig.js: bedZ, turretY)

# ---- the skin: half the body's width at any station and height. Everything on the flanks is fitted to this one surface
def skin(y, z):
    w = H
    if y > 1.7: w *= 1 - 0.08 * ((y - 1.7) / 0.74) ** 2                                        # the nose tapers in plan
    if y < -2.0: w *= 1 - 0.02 * ((-2.0 - y) / 0.42) ** 2
    if 0.93 < z < 1.9: w *= 1 + 0.024 * math.sin(math.pi * (z - 0.93) / 0.97)                   # the flank barrels
    if z > 1.9: w *= 1 - (z - 1.9) * 0.2                                                       # tumblehome above the belt
    for wy in (WY, -WY):                                                                       # the fenders swell over the arches
        d = math.hypot(y - wy, z - WR); w += 0.085 * math.exp(-((d - (ARCH + 0.07)) / 0.2) ** 2) * min(1, max(0, (z - 0.5) / 0.3))
    return w
def fit(o):
    """A body shell built to the nominal width: every vertex moved in or out to the skin, in proportion."""
    for v in o.data.vertices: v.co.x *= skin(v.co.y, v.co.z) / H
    o.data.update(); return o
def conform(o):
    """A detail built flat on the nominal flank (x = +-H): carried out to the skin, keeping its own thickness."""
    for v in o.data.vertices: v.co.x += math.copysign(skin(v.co.y, v.co.z) - H, v.co.x)
    o.data.update(); return o
def arches(o, ys=(WY, -WY)):
    for y in ys: cut(o, cyl(ARCH, W + 1.2, (0, y, WR), 'X', 40))
    return o
XS = [-0.8, -0.5, -0.36, 0, 0.36, 0.5, 0.8]

# ---- cab and hood: one shell. Sliced, fitted to the skin, crowned, then the arch is cut and the edges rolled
cab = prism([(-0.55, 0.93), (-0.55, 2.36), (-0.42, 2.42), (0.42, 2.44), (0.52, 2.38), (1.08, 1.90), (2.24, 1.83), (2.39, 1.77), (2.44, 1.62), (2.44, 1.04), (2.34, 0.93)], W, 'X')
slice_grid(cab, XS, [-0.2, 0.2, 0.62, 0.84, 1.0, 1.25, 1.5, 1.7, 1.9, 2.1, 2.28], [1.1, 1.3, 1.5, 1.7, 1.9, 2.1, 2.3])
def crown(v):
    k = 1 - (v.x / H) ** 2
    if v.z > 2.3: v.z += 0.035 * k                                                             # the roof
    elif v.z > 1.7 and v.y > 1.0:                                                              # the hood: a crown, and a power bulge down the middle
        f = min(1, (v.y - 1.0) / 0.25) * min(1, max(0, (2.46 - v.y) / 0.3))
        v.z += (0.03 * k + 0.055 * max(0, min(1, (0.5 - abs(v.x)) / 0.14))) * f
    return v
kit.deform(cab, crown); fit(cab); arches(cab, (WY,)); put(bevel(cab, 0.05, 2), PAINT, BODY)

# ---- the bed: double-skinned sides fitted to the same surface, a stamped tailgate, a bulkhead, the floor, rail caps
for sx in (1, -1):
    wall = box((0.11, 1.84, 0.80), (sx * (H - 0.055), -1.5, 1.33)); slice_grid(wall, (), [-2.3, -2.1, -1.9, -1.58, -1.26, -1.06, -0.86], [1.2, 1.45, 1.66])
    conform(wall); arches(wall, (-WY,)); put(bevel(wall, 0.03, 2), PAINT, BODY)
    cap = box((0.17, 1.86, 0.045), (sx * (H - 0.06), -1.5, RAIL)); slice_grid(cap, (), [-2.3, -1.9, -1.58, -1.26, -0.86]); put(bevel(conform(cap), 0.012, 1), TRIM, INK)
    for y in (-0.85, -2.15): put(box((0.07, 0.11, 0.012), (sx * (H - 0.06), y, RAIL + 0.026)), TRIM, '#0c1011')    # stake pockets
gate = box((2.14, 0.10, 0.80), (0, -2.37, 1.33))
cut(gate, box((1.64, 0.05, 0.34), (0, -2.43, 1.24), bevel=0.02))                                 # the stamping
put(bevel(gate, 0.025, 2), PAINT, BODY)
put(box((2.14, 0.14, 0.045), (0, -2.37, RAIL), bevel=0.012), TRIM, INK)
put(box((2.0, 0.06, 0.74), (0, -0.60, 1.36), bevel=0.02), PAINT, BODY)                           # bulkhead
put(box((2.0, 1.80, 0.06), (0, -1.50, FLOOR - 0.03)), TRIM, LINER)                               # floor: bed liner
for x in frange(-0.8, 0.8, 9): put(box((0.06, 1.74, 0.014), (x, -1.5, FLOOR + 0.006)), TRIM, '#353b3c')   # its ribs
for sx in (1, -1): put(box((0.3, 1.0, 0.36), (sx * 0.83, -WY, FLOOR + 0.18), bevel=0.05), TRIM, LINER)   # the wheel tubs inside
put(box((0.30, 0.03, 0.05), (0, -2.432, 1.53), bevel=0.012), TRIM, '#0c1011')                    # the tailgate handle in its recess
put(box((0.22, 0.03, 0.03), (0, -2.44, 1.535), bevel=0.01), STEEL, CHROME)

# ---- the stripe (it wraps the tailgate), the door cuts, the cladding along the sill
for sx in (1, -1):
    st = box((0.012, 4.72, 0.075), (sx * (H + 0.004), -0.03, 1.62)); slice_grid(st, (), [-2.3, -2.1, -1.9, -1.7, -1.5, -1.3, -1.1, -0.9, -0.7, -0.2, 0.2, 0.62, 0.84, 1.0, 1.25, 1.5, 1.7, 1.9, 2.1, 2.28]); put(conform(st), PAINT, STRIPE)
    rk = box((0.05, 1.48, 0.17), (sx * (H - 0.002), 0.0, 1.02), bevel=0.02); put(conform(rk), TRIM, CLAD)
    for y in (1.04, 0.02, -0.52): s = box((0.012, 0.014, 0.80), (sx * (H + 0.003), y, 1.43)); slice_grid(s, (), (), [1.1, 1.3, 1.5, 1.7]); put(conform(s), TRIM, '#0e1213')
    for y in (0.14, -0.40):
        put(conform(box((0.014, 0.19, 0.07), (sx * (H + 0.004), y, 1.74), bevel=0.004)), TRIM, '#0e1213')          # the handle's pocket
        put(conform(box((0.03, 0.15, 0.03), (sx * (H + 0.018), y, 1.745), bevel=0.01)), STEEL, CHROME)
    put(conform(box((0.012, 0.16, 0.16), (sx * (H + 0.003), -1.0, 1.42), bevel=0.004)), TRIM, '#0e1213')           # fuel filler
put(box((2.02, 0.012, 0.075), (0, -2.424, 1.62)), PAINT, STRIPE)

# ---- pocket flares: black, bolted, wide enough to cover the tyre
def flare(wy, sx):
    bm = bmesh.new(); n = 16; rings = []
    for i in range(n + 1):
        a = math.radians(-12 + 204 * i / n); c, s = math.cos(a), math.sin(a); R = []
        for r, dx in ((ARCH - 0.012, -0.03), (ARCH - 0.012, 0.15), (ARCH + 0.05, 0.15), (ARCH + 0.13, 0.03), (ARCH + 0.13, -0.03)):
            y, z = wy + c * r, WR + s * r; R.append(bm.verts.new((sx * (skin(wy + c * (ARCH + 0.07), WR + s * (ARCH + 0.07)) + dx), y, z)))
        rings.append(R)
    for A, B in zip(rings, rings[1:]):
        for k in range(5): bm.faces.new((A[k], A[(k + 1) % 5], B[(k + 1) % 5], B[k]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    put(new_obj('flare', bm), TRIM, CLAD)
    pts = []
    for i in range(7):
        a = math.radians(8 + 164 * i / 6); c, s = math.cos(a), math.sin(a); pts.append((sx * (skin(wy + c * (ARCH + 0.07), WR + s * (ARCH + 0.07)) + 0.09), wy + c * (ARCH + 0.092), WR + s * (ARCH + 0.092)))
    bolts(pts, (sx * 0.8, 0, 0.6), r=0.016, h=0.02, hexc=STEELC)
for wy in (WY, -WY):
    for sx in (1, -1): flare(wy, sx)

# ---- glass, each pane in a rubber surround
def pane(pts, n, grow=0.035):
    put(quad(pts, 0.02), GLASS, GLASSC)
    c = sum((Vector(p) for p in pts), Vector()) / len(pts); n = Vector(n).normalized()
    put(quad([Vector(p) + (Vector(p) - c).normalized() * grow - n * 0.006 for p in pts], 0.016), TRIM, '#0e1213')
def sx_(z, sx, y=0.3): return sx * (skin(y, z) + 0.014)
for sx in (1, -1):
    pane([(sx_(1.97, sx), 0.08, 1.97), (sx_(1.97, sx), 0.94, 1.97), (sx_(2.32, sx), 0.50, 2.32), (sx_(2.34, sx), 0.08, 2.34)], (sx, 0, 0.2))
    pane([(sx_(1.97, sx), -0.45, 1.97), (sx_(1.97, sx), -0.05, 1.97), (sx_(2.34, sx), -0.05, 2.34), (sx_(2.32, sx), -0.43, 2.32)], (sx, 0, 0.2))
    # a towing mirror on two arms
    put(box((0.10, 0.07, 0.24), (sx * 1.30, 1.02, 2.02), bevel=0.02), TRIM, INK); put(box((0.085, 0.012, 0.20), (sx * 1.30, 0.982, 2.02)), STEEL, CHROME)
    for z in (1.95, 2.09): put(tube([(sx * 1.07, 1.02, z), (sx * 1.26, 1.02, z)], 0.012, 5), TRIM, INK)
    # a nerf bar under the doors: chrome tube, two stanchions, black tread pads
    put(tube([(sx * 0.98, -0.52, 0.80), (sx * 1.27, -0.42, 0.78), (sx * 1.27, 0.86, 0.78), (sx * 0.98, 0.96, 0.80)], 0.04, 8, bend=0.1), STEEL, CHROME)
    for y in (0.5, -0.05): put(box((0.10, 0.34, 0.016), (sx * 1.27, y, 0.822), bevel=0.005), TRIM, INK)
pane([(-0.84, 0.575, 2.37), (0.84, 0.575, 2.37), (0.92, 1.065, 1.935), (-0.92, 1.065, 1.935)], (0, 0.66, 0.75))
pane([(-0.76, -0.568, 1.97), (0.76, -0.568, 1.97), (0.72, -0.568, 2.30), (-0.72, -0.568, 2.30)], (0, -1, 0))
for sx in (1, -1): put(tube([(sx * 0.12, 1.085, 1.925), (sx * 0.62, 1.03, 1.975)], 0.011, 4), TRIM, INK)    # wipers, parked
put(tube([(0.93, 1.25, 1.90), (0.93, 1.25, 2.02)], 0.022, 6), TRIM, INK)                           # the aerial: a spring base on the cowl, a whip
put(tube([(0.93, 1.25, 2.02), (0.93, 1.22, 3.15)], 0.009, 4), STEEL, GUN)                             # (its tip stays below the gunner's eye line)

# ---- the face: a chrome-framed grille, sealed-beam lamps where the game puts their glow, markers, a bumper, a brush guard
NY = 2.44
put(box((1.10, 0.05, 0.44), (0, NY + 0.005, 1.31), bevel=0.02), STEEL, CHROME)
put(box((1.02, 0.05, 0.36), (0, NY + 0.014, 1.31), bevel=0.012), TRIM, '#0e1213')
for z in (1.19, 1.27, 1.35, 1.43): put(box((1.0, 0.03, 0.022), (0, NY + 0.035, z)), STEEL, CHROME)
put(box((0.03, 0.035, 0.36), (0, NY + 0.038, 1.31)), STEEL, CHROME)
for sx in (1, -1):
    put(box((0.36, 0.05, 0.25), (sx * 0.745, NY - 0.005, 1.27), bevel=0.02), STEEL, CHROME)
    put(box((0.30, 0.04, 0.19), (sx * 0.745, NY + 0.012, 1.27), bevel=0.014), LAMP, HEAD)
    put(box((0.07, 0.10, 0.19), (sx * 0.955, NY - 0.045, 1.27), bevel=0.014), LAMP, MARKER)        # the marker wraps the corner
    put(box((0.20, 0.03, 0.07), (sx * 0.745, NY + 0.008, 1.09), bevel=0.01), LAMP, MARKER)
    put(tube([(sx * 0.5, 2.55, 0.86), (sx * 0.5, 2.70, 0.80), (sx * 0.5, 2.74, 0.90)], 0.022, 6, bend=0.04), PAINT, '#c9412e')   # tow hooks
bump = box((2.12, 0.24, 0.23), (0, 2.56, 0.985)); slice_grid(bump, frange(-0.9, 0.9, 7))
kit.deform(bump, lambda v: Vector((v.x, v.y - 0.10 * (v.x / 1.06) ** 2, v.z))); put(bevel(bump, 0.05, 2), STEEL, CHROME)   # it sweeps back at the ends
put(box((1.2, 0.02, 0.09), (0, 2.682, 0.985), bevel=0.006), TRIM, INK)                             # its rubber strip
put(box((1.5, 0.5, 0.03), (0, 2.30, 0.80), rot=(0.22, 0, 0)), STEEL, GUN)                          # skid plate
G1, GR = 2.76, 0.036                                                                               # the brush guard
for sx in (1, -1):
    put(tube([(sx * 0.46, 2.50, 0.82), (sx * 0.46, G1, 0.84), (sx * 0.46, G1 + 0.02, 1.60)], GR, 8, bend=0.08), TRIM, INK)
    put(tube([(sx * 0.46, G1 + 0.01, 1.47), (sx * 0.96, G1 - 0.08, 1.47), (sx * 0.96, G1 - 0.08, 1.07), (sx * 0.46, G1 + 0.01, 1.07)], GR * 0.8, 8, bend=0.09), TRIM, INK)
put(tube([(-0.46, G1 + 0.02, 1.60), (0.46, G1 + 0.02, 1.60)], GR, 8), TRIM, INK)
put(tube([(-0.46, G1 + 0.01, 1.07), (0.46, G1 + 0.01, 1.07)], GR * 0.8, 8), TRIM, INK)

# ---- the roof: an amber light bar, the kind a tow truck carries, seen from every side
BY, BZ = 0.288, 2.59
put(box((1.70, 0.27, 0.035), (0, BY, BZ - 0.085), bevel=0.012), TRIM, INK)
for sx in (1, -1):
    put(box((0.68, 0.23, 0.14), (sx * 0.45, BY, BZ), bevel=0.035), LAMP, AMBER)
    for x in (0.28, 0.62): put(box((0.2, 0.236, 0.07), (sx * x, BY, BZ), bevel=0.012), LAMP, '#ffe08a')   # the rotators behind the lens
    put(box((0.06, 0.25, 0.16), (sx * 0.82, BY, BZ), bevel=0.02), STEEL, CHROME)
    put(box((0.10, 0.16, 0.09), (sx * 0.70, BY, BZ - 0.13), bevel=0.02), TRIM, INK)                # feet
put(box((0.20, 0.25, 0.15), (0, BY, BZ), bevel=0.02), TRIM, INK)

# ---- the tail: lamps in chrome bezels, a step bumper with its pad and plate, a hitch, mud flaps
for sx in (1, -1):
    put(box((0.17, 0.04, 0.50), (sx * 0.955, -2.425, 1.40), bevel=0.012), STEEL, CHROME)
    put(box((0.125, 0.05, 0.32), (sx * 0.955, -2.435, 1.47), bevel=0.012), LAMP, TAIL)
    put(box((0.125, 0.05, 0.10), (sx * 0.955, -2.435, 1.225), bevel=0.012), LAMP, '#f4efe2')
    put(box((0.46, 0.03, 0.46), (sx * 1.15, -WY - 0.86, 0.60), bevel=0.01), TRIM, INK)             # mud flap
    put(box((0.42, 0.036, 0.05), (sx * 1.15, -WY - 0.865, 0.41)), STEEL, STEELC)                   # its weight
rb = box((2.16, 0.24, 0.20), (0, -2.52, 0.98)); slice_grid(rb, frange(-0.9, 0.9, 5))
kit.deform(rb, lambda v: Vector((v.x, v.y + 0.05 * (v.x / 1.08) ** 2, v.z))); put(bevel(rb, 0.045, 2), STEEL, CHROME)
put(box((0.9, 0.2, 0.018), (0, -2.53, 1.086), bevel=0.005), TRIM, INK)                             # step pad
put(box((0.44, 0.016, 0.20), (0, -2.646, 0.98), bevel=0.006), PAINT, CREAM)                        # plate
put(box((0.34, 0.006, 0.06), (0, -2.656, 0.98)), TRIM, INK)
put(box((0.12, 0.2, 0.1), (0, -2.50, 0.82), bevel=0.012), TRIM, FRAME); put(cyl(0.045, 0.05, (0, -2.60, 0.905), 'Z', 8), STEEL, CHROME)   # receiver, ball

# ---- under it: rails, cross-members, axles with their diffs, leaf springs, shocks, the shaft, the exhaust, a tank
for sx in (1, -1):
    put(box((0.09, 4.5, 0.15), (sx * 0.43, 0, 0.80)), TRIM, FRAME)
    put(prism([(-WY - 0.62, 0.80), (-WY - 0.3, 0.70), (-WY, 0.675), (-WY + 0.3, 0.70), (-WY + 0.62, 0.80), (-WY + 0.62, 0.83), (-WY, 0.71), (-WY - 0.62, 0.83)], 0.07, 'X', (sx * 0.56, 0, 0)), TRIM, '#2b3335')   # leaf pack
    for wy in (WY, -WY): put(tube([(sx * 0.60, wy + 0.16, 0.60), (sx * 0.46, wy + 0.22, 0.90)], 0.035, 6), PAINT, CREAM)   # shocks
for y in (2.1, 0.9, -0.3, -1.3, -2.2): put(box((0.86, 0.09, 0.10), (0, y, 0.80)), TRIM, FRAME)
for wy, off in ((WY, 0.22), (-WY, 0.0)):
    put(cyl(0.065, TRACK * 2 - 0.3, (0, wy, WR), 'X', 10), TRIM, '#2b3335')
    put(lathe([(-0.2, 0.07), (-0.12, 0.17), (0, 0.19), (0.12, 0.17), (0.2, 0.07)], 12, 'X', (off, wy, WR), closed=False), TRIM, '#2b3335')
    put(cyl(0.14, 0.05, (off, wy - 0.17, WR), 'Y', 10), STEEL, GUN)                                # diff cover
put(tube([(0, -WY + 0.18, WR), (0.05, 0.25, 0.80)], 0.04, 8), TRIM, '#2b3335')                     # prop shaft
put(box((0.36, 0.7, 0.3), (0.04, 0.6, 0.82), bevel=0.05), TRIM, '#2b3335')                         # gearbox
put(tube([(-0.72, 1.3, 0.78), (-0.72, 0.2, 0.74), (-0.72, -1.9, 0.74), (-0.72, -2.2, 0.80), (-0.72, -2.46, 0.80)], 0.04, 8, bend=0.1), STEEL, GUN)
put(cyl(0.12, 0.66, (-0.72, -0.5, 0.74), 'Y', 12, bevel=0.03), STEEL, STEELC)                      # silencer
put(box((0.42, 0.9, 0.24), (0.72, -0.45, 0.84), bevel=0.04), TRIM, FRAME)                          # tank
put(box((1.7, 1.2, 0.5), (0, 1.75, 1.2)), TRIM, '#0e1213')                                         # the dark behind the grille and in the arches
for wy in (WY, -WY): put(box((1.86, 1.4, 0.72), (0, wy, 1.18)), TRIM, '#0e1213')

# ---- in the bed: the turret's pedestal, bolted through the floor
px, py, _ = RING
put(box((0.92, 0.92, 0.03), (px, py, FLOOR + 0.015), bevel=0.008), STEEL, GUN)
bolts([(px + sx * 0.4, py + sy * 0.4, FLOOR + 0.03) for sx in (1, -1) for sy in (1, -1)] + [(px + sx * 0.4, py, FLOOR + 0.03) for sx in (1, -1)] + [(px, py + sy * 0.4, FLOOR + 0.03) for sy in (1, -1)], (0, 0, 1), r=0.024, h=0.02, hexc=STEELC)
put(cyl(0.27, 0.46, (px, py, FLOOR + 0.25), 'Z', 16), TRIM, FRAME)
for k in range(6):
    a = k / 6 * T + 0.52; g = prism([(0.25, FLOOR + 0.03), (0.44, FLOOR + 0.03), (0.44, FLOOR + 0.07), (0.29, FLOOR + 0.42), (0.25, FLOOR + 0.42)], 0.025, 'Y'); turn(g, (0, 0, a)); move(g, (px, py, 0)); put(g, TRIM, FRAME)
put(cyl(0.42, 0.10, (px, py, RING[2]), 'Z', 24, bevel=0.01), STEEL, GUN)                           # the fixed race: its top is 0.05 above the ring
bolts(ring((px, py, RING[2] - 0.05), 0.36, 12, 'Z'), (0, 0, -1), r=0.02, hexc=STEELC)

# ---- a tool chest across the rails behind the cab: bright tread plate, two lids, their latches
put(box((2.06, 0.36, 0.40), (0, -0.80, RAIL + 0.03), bevel=0.02), STEEL, GALV)
put(box((2.08, 0.38, 0.03), (0, -0.80, RAIL + 0.235), bevel=0.01), STEEL, '#bcc4c1')
put(box((0.03, 0.385, 0.04), (0, -0.80, RAIL + 0.24)), TRIM, INK)
for sx in (1, -1): put(box((0.10, 0.02, 0.06), (sx * 0.5, -0.985, RAIL + 0.16), bevel=0.006), TRIM, INK)

# ---- the probe canisters, racked at the tailgate in a hazard cage: a shelf on legs, three canisters banded and strapped down,
# black bands on the yellow tube, the beacon's post on one corner and an anemometer on the other
CY, SH = -2.12, 1.43
put(box((1.72, 0.40, 0.04), (0, CY, SH), bevel=0.01), STEEL, GUN)
for sx in (1, -1):
    for sy in (1, -1): put(box((0.05, 0.05, SH - FLOOR), (sx * 0.80, CY + sy * 0.16, (SH + FLOOR) / 2)), TRIM, FRAME)
for x in (-0.44, 0, 0.44):
    put(cyl(0.155, 0.70, (x, CY, SH + 0.37), 'Z', 14), PAINT, GREEN)
    put(cyl(0.10, 0.701, (x, CY - 0.062, SH + 0.37), 'Z', 8), PAINT, '#9ff7b8')                    # the sight glass down its back
    for z in (SH + 0.06, SH + 0.69): put(cyl(0.165, 0.08, (x, CY, z), 'Z', 14), TRIM, INK)
    for z in (SH + 0.26, SH + 0.50): put(cyl(0.160, 0.022, (x, CY, z), 'Z', 14), STEEL, STEELC)
    put(tube([(x - 0.07, CY, SH + 0.73), (x - 0.07, CY, SH + 0.79), (x + 0.07, CY, SH + 0.79), (x + 0.07, CY, SH + 0.73)], 0.012, 5, bend=0.025), STEEL, STEELC)
CT = SH + 0.84                                                                                     # the cage's top rail
cage = [(-0.80, CY - 0.19, SH), (-0.80, CY - 0.19, CT), (0.80, CY - 0.19, CT), (0.80, CY - 0.19, SH)]
put(tube(cage, 0.03, 8, bend=0.08), PAINT, HAZ)
put(tube([(x, CY + 0.19, z) for x, _, z in cage], 0.03, 8, bend=0.08), PAINT, HAZ)
for sx in (1, -1):
    put(tube([(sx * 0.80, CY - 0.19, CT - 0.04), (sx * 0.80, CY + 0.19, CT - 0.04)], 0.026, 8), PAINT, HAZ)
    put(tube([(sx * 0.80, CY - 0.19, SH + 0.42), (sx * 0.80, CY + 0.19, SH + 0.42)], 0.022, 6), PAINT, HAZ)
    for sy in (1, -1):
        for z in (SH + 0.18, SH + 0.42, SH + 0.66): put(cyl(0.033, 0.08, (sx * 0.80, CY + sy * 0.19, z), 'Z', 8), TRIM, INK)   # the black of the hazard banding
for x in (-0.5, -0.17, 0.17, 0.5): put(cyl(0.033, 0.11, (x, CY - 0.19, CT), 'X', 8), TRIM, INK)
for z in (SH + 0.38,):                                                                             # one ratchet strap across the three
    put(box((1.62, 0.012, 0.05), (0, CY - 0.168, z)), TRIM, '#d9631e'); put(box((1.62, 0.012, 0.05), (0, CY + 0.168, z)), TRIM, '#d9631e')
    put(box((0.07, 0.03, 0.09), (0.22, CY - 0.18, z), bevel=0.008), STEEL, STEELC)
BEACON = (-0.80, CY - 0.19, CT + 0.24)                                                             # the beacon (src/rig.js draws the lamp and its glow here)
put(tube([(-0.80, CY - 0.19, CT - 0.02), (-0.80, CY - 0.19, CT + 0.09)], 0.03, 8), PAINT, HAZ); put(cyl(0.17, 0.03, (-0.80, CY - 0.19, CT + 0.10), 'Z', 12), TRIM, INK)
AN = (0.80, CY - 0.19)                                                                             # the anemometer
put(tube([(AN[0], AN[1], CT - 0.02), (AN[0], AN[1], CT + 0.46)], 0.014, 6), STEEL, STEELC)
for k in range(3):
    a = k / 3 * T + 0.4; c = (AN[0] + math.cos(a) * 0.13, AN[1] + math.sin(a) * 0.13, CT + 0.44)
    put(tube([(AN[0], AN[1], CT + 0.44), c], 0.007, 4), STEEL, STEELC); put(kit.sphere('cup', 0.042, c, segs=8, rings=5), PAINT, CREAM)
put(box((0.012, 0.2, 0.07), (AN[0], AN[1] - 0.02, CT + 0.30)), PAINT, '#c9412e')                   # and a vane under it

# ---- the wheel: an all-terrain tyre on a white eight-spoke steel wheel (outer face +x)
tyre(WR, TW, 0.385, lugs=16)
put(lathe([(-0.20, 0.34), (-0.20, 0.39), (-0.17, 0.39), (-0.15, 0.36), (0.15, 0.36), (0.18, 0.39), (0.215, 0.39), (0.215, 0.35)], 28, closed=False), PAINT, CREAM, 'wheel')
face = cyl(0.352, 0.035, (0.125, 0, 0), 'X', 32)
for k in range(8):
    a0 = k / 8 * T; da0, da1, r0, r1 = 0.20, 0.27, 0.17, 0.30
    win = prism([(math.cos(a0 - da0) * r0, math.sin(a0 - da0) * r0), (math.cos(a0 + da0) * r0, math.sin(a0 + da0) * r0), (math.cos(a0 + da1) * r1, math.sin(a0 + da1) * r1), (math.cos(a0) * (r1 + 0.012), math.sin(a0) * (r1 + 0.012)), (math.cos(a0 - da1) * r1, math.sin(a0 - da1) * r1)], 0.2, 'X', (0.125, 0, 0))
    cut(face, win)
put(face, PAINT, CREAM, 'wheel')
put(cyl(0.30, 0.16, (0.02, 0, 0), 'X', 20), TRIM, '#2b3335', 'wheel')                              # the drum behind the spokes
put(cyl(0.34, 0.02, (-0.14, 0, 0), 'X', 20), TRIM, '#1b2021', 'wheel')
put(lathe([(0.14, 0.115), (0.185, 0.105), (0.215, 0.07), (0.23, 0)], 14, closed=False), STEEL, CHROME, 'wheel')   # hub cap
bolts(ring((0.142, 0, 0), 0.145, 8, 'X'), (1, 0, 0), r=0.017, h=0.022, hexc=CHROME, part='wheel')

# ---- out: occlusion is cast with a stand-in tyre in each arch, so the arches are dark; the wheel is cast against itself
standins = [cyl(WR, TW, (sx * TRACK, wy, WR), 'X', 20) for sx in (1, -1) for wy in (WY, -WY)]
meta = {"id": "mule", "track": TRACK,
        "plating": [1.155, 1.26, 0.40, [[0.22, 1.25]]],            # the workshop's flank plates: x, height of their middle, their height at full, [station, length]
        "guard": [2.135, -0.60, 1.50, 0.33],                       # the rear-window guard: height of its middle, station, width, height
        "tips": [0.78, -2.54],                                     # the turbo's exhaust tips: height, station
        "beacon": [-BEACON[0], BEACON[2], BEACON[1]]}
export(args["out"], meta, {'body': {'ao': ['body'], 'extra': standins}, 'wheel': {'ao': ['wheel'], 'reach': 0.5}})
