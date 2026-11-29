# Sparks' rocket camper: a tired grey pickup under a slide-in cab-over camper twice its age, and on the camper's roof the
# four-tube rocket pod Sparks bolted there. Run: meshcraft run_script, args {out: assets/models/camper.json}.
# The standard is STANDARDS.md; the shared kit is common.py. A convoy vehicle: one part, its wheels set down with it (it is
# never close enough to be seen turning them), seen from 20 m and further, so the outline, the colour blocks and the tail
# carry it. At the game's dimensions (src/convoy.js): sill 0.95, length 5.4, wheels r 0.62 at y +1.75 and -1.65, half-track
# 1.2; the gunner's eye at (0, -1.2, 4.75), the rocket leaving from (0, 0.4, 4.05), the headlamps' glow at (+-0.75, 3.0, 1.3).
# The beacon tells the game where it stands (meta.beacon).
#
# What makes it the camper: three things stacked that were never meant to go together. A square-bodied work pickup (stamped
# sheet: it has a crown, flares, a chrome face). A slab-sided aluminium camper box hanging over its cab, cream with a brown
# stripe, louvred windows, a back door, marker lamps, jacks folded at its corners, a ladder up the back to a railed roof.
# And on a tube frame over that roof, tipped up ten degrees, an olive launcher with a hazard band: Sparks stands at the rail
# behind it. The beacon is on a post at the roof's back corner.
import os
exec(open(os.path.join(os.path.dirname(__file__), 'common.py')).read())
kit.reset()
GREY, FLANK, SHELL, SHADE, BROWN, TAN, COOLER, OLIVE, ALLOY = '#64706e', '#6f4a3a', '#e6dfc8', '#cbc4ab', '#9a6a3c', '#c9a56a', '#3a5a8a', '#4f6b54', '#aab1ad'
H, SH = 1.1, 1.18                                               # half the pickup, half the camper
WR, WF, WB, TRACK, TW = 0.62, 1.75, -1.65, 1.2, 0.42
ARCH = WR + 0.13
RAIL, ROOF, OVER = 1.50, 3.05, 2.36                             # top of the bed, the camper's roof, the underside of the cab-over

# ---- the pickup's skin: half its width at any station and height
def skin(y, z):
    w = H
    if y > 1.9: w *= 1 - 0.07 * ((y - 1.9) / 0.76) ** 2                                         # the nose tapers
    if 0.9 < z < 1.6: w *= 1 + 0.02 * math.sin(math.pi * (z - 0.9) / 0.7)                       # the flank barrels
    if z > 1.62: w *= 1 - (z - 1.62) * 0.16                                                     # tumblehome
    for wy in (WF, WB):
        d = math.hypot(y - wy, z - WR); w += 0.07 * math.exp(-((d - (ARCH + 0.06)) / 0.2) ** 2) * min(1, max(0, (z - 0.5) / 0.3))
    return w
def fit(o):
    for v in o.data.vertices: v.co.x *= skin(v.co.y, v.co.z) / H
    o.data.update(); return o
def conform(o):
    for v in o.data.vertices: v.co.x += math.copysign(skin(v.co.y, v.co.z) - H, v.co.x)
    o.data.update(); return o
def arch(o, wy): return cut(o, cyl(ARCH, 2 * H + 1.2, (0, wy, WR), 'X', 28))
def pane(pts, n, grow=0.035, cls=TRIM, col='#0e1213'):
    put(quad(pts, 0.02), GLASS, GLASSC)
    c = sum((Vector(p) for p in pts), Vector()) / len(pts); n = Vector(n).normalized()
    put(quad([Vector(p) + (Vector(p) - c).normalized() * grow - n * 0.006 for p in pts], 0.016), cls, col)

# ---- cab and hood: one shell, crowned and fitted; then the bed's sides
cab = prism([(-0.30, 0.90), (-0.30, 2.14), (-0.20, 2.21), (0.98, 2.22), (1.08, 2.17), (1.50, 1.63), (2.50, 1.55), (2.62, 1.48), (2.66, 1.36), (2.66, 0.98), (2.58, 0.90)], 2 * H, 'X')
slice_grid(cab, [-0.55, 0, 0.55], [0.9, 1.3, 1.75, 2.2], [1.2, 1.62, 1.9])
def crown(v):
    k = 1 - (v.x / H) ** 2
    if v.z > 2.1: v.z += 0.03 * k
    elif v.z > 1.45 and v.y > 1.5: v.z += 0.035 * k * min(1, (2.66 - v.y) / 0.3)
    return v
kit.deform(cab, crown); fit(cab); arch(cab, WF); put(bevel(cab, 0.045, 2), PAINT, GREY)
for sx in (1, -1):
    wall = box((0.11, 2.36, 0.62), (sx * (H - 0.055), -1.50, 1.21)); slice_grid(wall, (), [-2.2, -1.65, -1.1], [1.3])
    conform(wall); arch(wall, WB); put(bevel(wall, 0.03, 1), PAINT, GREY)
    st = box((0.012, 4.9, 0.05), (sx * (H + 0.004), -0.08, 1.445)); slice_grid(st, (), [-2.2, -1.65, -1.1, 0.9, 1.3, 1.75, 2.2]); put(conform(st), PAINT, FLANK)   # a brown line down the flank
    for y in (0.99, -0.21): put(conform(box((0.012, 0.014, 0.50), (sx * (H + 0.003), y, 1.18))), TRIM, '#0e1213')    # the door's cuts
    put(conform(box((0.03, 0.15, 0.03), (sx * (H + 0.018), -0.04, 1.56), bevel=0.01)), STEEL, CHROME)
    # a flare over each arch: the tyres stand well out
    for wy in (WF, WB):
        bm = bmesh.new(); n = 10; rings = []
        for i in range(n + 1):
            a = math.radians(-8 + 196 * i / n); c, s = math.cos(a), math.sin(a); x0 = skin(wy + c * (ARCH + 0.06), WR + s * (ARCH + 0.06))
            rings.append([bm.verts.new((sx * (x0 + dx), wy + c * r, WR + s * r)) for r, dx in ((ARCH - 0.01, -0.03), (ARCH - 0.01, 0.17), (ARCH + 0.12, 0.04), (ARCH + 0.12, -0.03))])
        for A, B in zip(rings, rings[1:]):
            for k in range(4): bm.faces.new((A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k]))
        bm.faces.new(rings[0]); bm.faces.new(rings[-1]); put(new_obj('flare', bm), TRIM, '#22292b')
    def gx(z, y=0.4): return sx * (skin(y, z) + 0.014)                                              # the cab's side glass
    pane([(gx(1.70), -0.16, 1.70), (gx(1.70), 1.36, 1.70), (gx(2.09), 1.08, 2.09), (gx(2.11), -0.16, 2.11)], (sx, 0, 0.16))
    # towing mirrors, far enough out to see past the camper
    put(box((0.07, 0.05, 0.36), (sx * 1.40, 1.02, 1.96), bevel=0.015), TRIM, INK); put(box((0.06, 0.012, 0.32), (sx * 1.40, 0.992, 1.96)), STEEL, CHROME)
    for z in (1.84, 2.08): put(tube([(sx * 1.06, 1.02, z), (sx * 1.38, 1.02, z)], 0.013, 4), TRIM, INK)
pane([(-0.84, 1.105, 2.14), (0.84, 1.105, 2.14), (0.92, 1.475, 1.665), (-0.92, 1.475, 1.665)], (0, 0.78, 0.62))
put(box((2.0, 0.08, 0.26), (0, -2.64, 1.03), bevel=0.02), PAINT, GREY)                             # the sill where the tailgate was

# ---- the truck's face and tail
NY = 2.66
put(box((1.06, 0.05, 0.40), (0, NY + 0.004, 1.30), bevel=0.02), STEEL, CHROME)
put(box((0.98, 0.05, 0.32), (0, NY + 0.014, 1.30), bevel=0.012), TRIM, '#0e1213')
for z in (1.20, 1.30, 1.40): put(box((0.96, 0.03, 0.025), (0, NY + 0.036, z)), STEEL, CHROME)
for sx in (1, -1):
    put(box((0.38, 0.05, 0.26), (sx * 0.75, NY - 0.004, 1.30), bevel=0.02), STEEL, CHROME)
    put(box((0.32, 0.04, 0.20), (sx * 0.75, NY + 0.012, 1.30), bevel=0.014), LAMP, HEAD)
    put(box((0.06, 0.08, 0.18), (sx * 0.975, NY - 0.04, 1.30), bevel=0.012), LAMP, MARKER)
    put(box((0.13, 0.05, 0.36), (sx * 1.03, -2.675, 1.26), bevel=0.012), STEEL, CHROME)             # tail lamps on the bed's ends
    put(box((0.09, 0.06, 0.28), (sx * 1.03, -2.685, 1.27), bevel=0.01), LAMP, TAIL)
    put(box((0.40, 0.03, 0.40), (sx * 1.16, WB - 0.80, 0.60)), TRIM, INK)                           # mud flaps
for y, d in ((2.79, 0.22), (-2.80, 0.22)): put(box((2.18, d, 0.20), (0, y, 1.00), bevel=0.045), STEEL, CHROME)
put(box((0.9, 0.2, 0.016), (0, -2.80, 1.108)), TRIM, INK)                                         # the bumper is the step up to the door
put(box((0.44, 0.016, 0.20), (0, -2.918, 1.00), bevel=0.006), PAINT, CREAM); put(box((0.34, 0.006, 0.06), (0, -2.928, 1.00)), TRIM, INK)
# under it: the chassis, the axles and a diff, the dark inside the arches and behind the grille, a tail pipe
put(box((0.9, 5.0, 0.20), (0, 0, 0.78)), TRIM, FRAME)
for wy in (WF, WB): put(cyl(0.07, 2 * TRACK - 0.3, (0, wy, WR), 'X', 6), TRIM, '#2b3335'); put(box((1.9, 1.34, 0.5), (0, wy, 1.12)), TRIM, '#0e1213')
put(lathe([(-0.18, 0.07), (-0.1, 0.17), (0.1, 0.17), (0.18, 0.07)], 8, 'X', (0, WB, WR), closed=False), TRIM, '#2b3335')
put(box((1.6, 1.0, 0.4), (0, 2.05, 1.15)), TRIM, '#0e1213')
put(tube([(-0.7, -1.0, 0.76), (-0.7, -2.55, 0.80), (-0.7, -2.78, 0.82)], 0.04, 6, bend=0.08), STEEL, GUN)

# ---- the camper: a slab-sided box that sits in the bed and hangs over the cab, its roof crowned a little
shell = prism([(-2.60, RAIL), (-0.36, RAIL), (-0.36, OVER), (1.50, OVER), (1.66, 2.62), (1.60, 2.98), (1.42, ROOF), (-2.60, ROOF), (-2.70, ROOF - 0.08), (-2.70, RAIL + 0.12)], 2 * SH, 'X')
slice_grid(shell, [-0.6, 0, 0.6])
kit.deform(shell, lambda v: Vector((v.x, v.y, v.z + (0.04 * (1 - (v.x / SH) ** 2) if v.z > ROOF - 0.03 else 0))))
put(bevel(shell, 0.045, 2), PAINT, SHELL)
put(box((1.96, 2.30, 0.66), (0, -1.50, 1.20)), PAINT, SHADE)                                       # the part of it down in the bed
def roofz(x): return ROOF + 0.04 * (1 - (x / SH) ** 2)
for sx in (1, -1):
    X = sx * (SH + 0.005)
    put(box((0.012, 2.30, 0.17), (X, -1.52, 1.96)), PAINT, BROWN); put(box((0.012, 2.30, 0.035), (X, -1.52, 2.10)), PAINT, TAN)   # the stripe, a thin one over it
    put(box((0.012, 1.80, 0.13), (X, 0.56, 2.53)), PAINT, BROWN)                                   # and its echo on the cab-over
    for z in (1.70, 2.86): put(box((0.012, 2.30, 0.022), (X, -1.52, z)), PAINT, SHADE)             # the siding's ribs
    pane([(sx * (SH + 0.014), -1.95, 2.27), (sx * (SH + 0.014), -0.85, 2.27), (sx * (SH + 0.014), -0.85, 2.69), (sx * (SH + 0.014), -1.95, 2.69)], (sx, 0, 0), 0.04, STEEL, ALLOY)
    for z in (2.375, 2.48, 2.585): put(box((0.02, 1.10, 0.022), (sx * (SH + 0.03), -1.40, z)), STEEL, ALLOY)                       # louvres
    pane([(sx * (SH + 0.014), 0.25, 2.70), (sx * (SH + 0.014), 1.05, 2.70), (sx * (SH + 0.014), 1.05, 2.93), (sx * (SH + 0.014), 0.25, 2.93)], (sx, 0, 0), 0.035, STEEL, ALLOY)
    put(box((0.07, 0.035, 0.10), (sx * 0.98, -2.712, 2.93), bevel=0.01), LAMP, TAIL)               # marker lamps, high on the back
    put(box((0.30, 0.03, 0.21), (sx * 0.97, -2.708, 1.75), bevel=0.012), STEEL, ALLOY); put(box((0.25, 0.04, 0.16), (sx * 0.97, -2.716, 1.75), bevel=0.01), LAMP, TAIL)   # and the camper's own tail lamps: the end you follow
    for y in (-2.52, -0.50):                                                                       # the jacks it is lifted off the truck by, folded at its corners
        put(box((0.055, 0.055, 0.92), (sx * (SH + 0.05), y, 1.50)), STEEL, STEELC); put(box((0.12, 0.12, 0.025), (sx * (SH + 0.05), y, 1.03)), STEEL, GUN)
        put(box((0.09, 0.10, 0.10), (sx * (SH + 0.03), y, 1.86)), STEEL, GUN)
put(box((2.24, 0.012, 0.17), (0, -2.706, 1.96)), PAINT, BROWN); put(box((2.24, 0.012, 0.035), (0, -2.706, 2.10)), PAINT, TAN)
pane([(-0.80, 1.652, 2.69), (0.80, 1.652, 2.69), (0.80, 1.612, 2.93), (-0.80, 1.612, 2.93)], (0, 1, 0.16), 0.035, STEEL, ALLOY)   # the cab-over's front window
for x in (-0.8, 0, 0.8): put(box((0.10, 0.035, 0.05), (x, 1.59, 3.01), bevel=0.01), LAMP, MARKER)
# the back wall: the door (it runs down into the bed), its window, handle and hinges; a propane bottle on the bumper
put(box((0.66, 0.035, 1.66), (0, -2.716, 1.99), bevel=0.012), PAINT, '#d6cfb6')
pane([(0.17, -2.738, 2.36), (-0.17, -2.738, 2.36), (-0.17, -2.738, 2.66), (0.17, -2.738, 2.66)], (0, -1, 0), 0.03, STEEL, ALLOY)
put(box((0.05, 0.04, 0.12), (0.25, -2.745, 1.92), bevel=0.01), STEEL, CHROME)
put(lathe([(0, 0), (0.02, 0.11), (0.07, 0.15), (0.34, 0.15), (0.40, 0.10), (0.42, 0.05), (0.47, 0.05)], 10, 'Z', (-0.66, -2.80, 1.11)), PAINT, '#ece7da')
put(cyl(0.155, 0.04, (-0.66, -2.80, 1.34), 'Z', 10), TRIM, '#d9631e')
# the ladder up the back to the roof
for x in (0.47, 0.77): put(tube([(x, -2.80, 1.22), (x, -2.80, ROOF + 0.14), (x, -2.58, ROOF + 0.14), (x, -2.58, ROOF)], 0.022, 4, bend=0.07, bsegs=2), STEEL, STEELC)
for z in frange(1.45, 2.95, 6): put(box((0.30, 0.03, 0.025), (0.62, -2.80, z)), STEEL, STEELC)

# ---- the roof: a rail round where Sparks stands, the cooler strapped down, a vent and the aerial forward
put(tube([(1.02, -1.02, ROOF), (1.02, -1.02, 3.86), (1.02, -2.56, 3.86), (0.88, -2.56, 3.86), (0.88, -2.56, ROOF)], 0.028, 4, bend=0.09, bsegs=2), STEEL, STEELC)
put(tube([(-1.02, -1.02, ROOF), (-1.02, -1.02, 3.86), (-1.02, -2.56, 3.86), (0.36, -2.56, 3.86), (0.36, -2.56, ROOF)], 0.028, 4, bend=0.09, bsegs=2), STEEL, STEELC)
put(box((0.86, 0.50, 0.44), (-0.50, -2.22, roofz(0.5) + 0.22), bevel=0.04), PAINT, COOLER)
put(box((0.88, 0.52, 0.08), (-0.50, -2.22, roofz(0.5) + 0.48), bevel=0.02), PAINT, CREAM)
for x in (-0.76, -0.24): put(box((0.05, 0.54, 0.55), (x, -2.22, roofz(0.5) + 0.265)), TRIM, '#d9631e')   # its straps
put(box((0.44, 0.44, 0.10), (0.56, 1.02, roofz(0.56) + 0.04), bevel=0.02), PAINT, SHADE)            # roof vent, its lid propped
put(box((0.46, 0.46, 0.025), (0.56, 0.98, roofz(0.56) + 0.16), rot=(0.3, 0, 0)), PAINT, SHELL)
put(tube([(-0.62, 1.05, ROOF), (-0.62, 1.05, 3.40)], 0.02, 5), STEEL, STEELC)                       # a television aerial, wings out
put(box((0.95, 0.07, 0.02), (-0.62, 1.05, 3.41)), STEEL, ALLOY); put(box((0.5, 0.05, 0.02), (-0.62, 1.05, 3.46), rot=(0, 0, 1.57)), STEEL, ALLOY)

# ---- the pod: four tubes in an olive box with a hazard band, built level with its mouth at the origin, then tipped up and
# carried to where the rocket leaves from. Yellow-ringed mouths with the rockets' pink tips in them; four dark ends behind
TILT, MOUTH = math.radians(10), Vector((0, 0.0, 3.85))   # (0.4 behind and 0.2 under the point the rocket leaves from: any higher or further forward and the pod's top is in the gunner's view)
pod = [put(box((1.30, 1.50, 0.62), (0, -0.75, 0), bevel=0.04), PAINT, OLIVE), put(box((1.325, 0.17, 0.645), (0, -0.17, 0), bevel=0.02), PAINT, HAZ)]
for x in (-0.31, 0.31):
    for z in (-0.145, 0.145):
        pod += [put(cyl(0.162, 0.03, (x, 0.0, z), 'Y', 10), PAINT, HAZ), put(cyl(0.132, 0.036, (x, 0.002, z), 'Y', 10), TRIM, '#0c1112'),
                put(cyl(0.001, 0.20, (x, -0.02, z), 'Y', 6, r2=0.10), PAINT, SIGNAL),
                put(cyl(0.16, 0.03, (x, -1.50, z), 'Y', 10), STEEL, GUN), put(cyl(0.13, 0.036, (x, -1.502, z), 'Y', 10), TRIM, '#0c1112')]
for sx in (1, -1): pod.append(put(tube([(sx * 0.50, -1.42, -0.345), (sx * 0.50, -0.06, -0.345)], 0.035, 6), STEEL, GUN))   # the rails it rides on
PM = Matrix.Translation(MOUTH) @ Matrix.Rotation(TILT, 4, 'X')
for o in pod: o.data.transform(PM); o.data.update()
# its frame, off the roof: a hinge on short posts at the back, struts that set the elevation at the front, cross tubes, feet
def at(x, y, z=-0.345): return PM @ Vector((x, y, z))
for sx in (1, -1):
    hinge, lift = at(sx * 0.50, -1.30), at(sx * 0.50, -0.14); rz = roofz(0.5)
    put(tube([(hinge.x, hinge.y, rz), hinge], 0.035, 6), STEEL, GUN); put(tube([(hinge.x, hinge.y + 0.42, rz), hinge], 0.024, 5), STEEL, GUN)
    foot = Vector((lift.x, lift.y - 0.16, rz)); mid = foot + (lift - foot) * 0.6
    put(tube([foot, mid], 0.036, 6), TRIM, INK); put(tube([mid, lift], 0.02, 5), STEEL, CHROME)
    put(tube([(hinge.x, hinge.y + 0.05, rz + 0.03), (foot.x, foot.y, rz + 0.03)], 0.02, 4), STEEL, GUN)   # the frame's sill along the roof
    for p in (Vector((hinge.x, hinge.y, rz)), foot, Vector((hinge.x, hinge.y + 0.42, rz))): put(box((0.15, 0.15, 0.024), (p.x, p.y, rz + 0.008)), STEEL, STEELC)
for y in (-1.30, -0.26): put(tube([at(-0.50, y), at(0.50, y)], 0.026, 5), STEEL, GUN)
# the beacon on a post at the roof's back corner, behind where Sparks stands (the game draws its glow here: meta.beacon)
BEACON = (0.96, -2.52, 3.50)
put(tube([(BEACON[0], BEACON[1], ROOF), (BEACON[0], BEACON[1], BEACON[2] - 0.09)], 0.03, 6), STEEL, GUN); put(cyl(0.11, 0.035, (BEACON[0], BEACON[1], BEACON[2] - 0.09), 'Z', 10), TRIM, INK)
put(cyl(0.085, 0.15, BEACON, 'Z', 10), LAMP, AMBER); put(cyl(0.05, 0.154, BEACON, 'Z', 6), LAMP, '#ffe08a'); put(cyl(0.09, 0.02, (BEACON[0], BEACON[1], BEACON[2] + 0.085), 'Z', 10), STEEL, STEELC)

# ---- the wheel: a plain all-terrain tyre on a dark steel wheel with a chrome cap; built once, set down four times
W = tyre(WR, TW, 0.36, lugs=8, lite=True, part='w')
W.append(put(lathe([(-0.13, 0), (-0.13, 0.33), (-0.17, 0.37), (0.17, 0.37), (0.17, 0.335), (0.11, 0.30), (0.09, 0.17)], 10, closed=False), STEEL, '#5a6462', 'w'))
W.append(put(lathe([(0.09, 0.18), (0.15, 0.16), (0.185, 0.09), (0.20, 0)], 8, closed=False), STEEL, CHROME, 'w'))
for wy in (WF, WB):
    stamp(W, (TRACK, wy, WR)); stamp(W, (-TRACK, wy, WR), flip=True)
scrap(W)

export(args["out"], {"id": "camper", "beacon": [-BEACON[0], BEACON[2] + 0.02, BEACON[1]]}, {'body': {'ao': ['body']}})
