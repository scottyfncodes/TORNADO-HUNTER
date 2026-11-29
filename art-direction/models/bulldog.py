# The Bulldog: a home-built armoured storm interceptor. A one-ton chassis under a shell of welded plate, made to park in the
# path of a tornado and still be there afterwards. Run: meshcraft run_script, args {out: assets/models/bulldog.json}.
# The standard is STANDARDS.md; the shared kit is common.py. At the game's dimensions (src/rig.js: length 5.4, hull width 2.6,
# wheels r 0.78 at y +-1.782, the roof at 2.78 where the light rack sits, the turret's ring on the rear deck at 2.47).
#
# What makes it the Bulldog, and not the Mule in green: nothing on it is curved. Where the Mule is stamped sheet with a crown,
# this is flat plate cut and welded, so every surface is a facet and every edge a joint with bolts along it. It is wide in
# the shoulder (fender decks out over the tyres, the tail lamps at their ends) and blunt in the face: a narrow snout under a
# wedge of glacis, and an underbite, the amber plough it pushes wreckage aside with, carrying the lamps. The glass is slits
# with shutters propped open over them. The rear wheels run behind hinged skirts; the front pair are open, because they
# steer. Twin stacks, stabiliser legs at the tail to plant it against the wind, fuel and water strapped to the back.
import os
exec(open(os.path.join(os.path.dirname(__file__), 'common.py')).read())
kit.reset()
BODY, SK, DEEP, RIMC, CAN = '#4f6b54', '#3d5242', '#2c3a30', '#39483b', '#c9412e'   # olive plate; skirts, doors and hatches; bolts, beams and the snout; wheels; the fuel can
TUB = '#48614c'                                                  # the lower hull: the tail is what you follow, so it is not let go dark
HW, FW = 1.30, 1.64                                              # half the hull, half the width over the fender decks
WR, WY, TRACK, TW = 0.78, 1.782, 1.30, 0.60
ROOF, DECK, SILL, SHO = 2.70, 2.47, 1.62, 2.08                   # roof plate, rear deck, the hull's lower edge, where the cab's sides start to lean in
RING = (0, -1.944, DECK)                                         # the turret's origin (src/rig.js: bedZ, turretY)
def hx(z): return HW * (1 - max(0.0, z - SHO) / (ROOF - SHO) * 0.14)                # half-width of the cab at a height: the sides lean in
def wsy(z): return 1.28 - (z - SHO) * 0.42 / (ROOF - SHO)                            # the windscreen plate
def rwy(z): return -1.30 + (z - DECK) * 0.18 / (ROOF - DECK)                         # the cab's rear plate
WN, RN = Vector((0, 0.62, 0.42)).normalized(), Vector((0, -0.23, 0.18)).normalized()   # their normals

# ---- the hull: one faceted shell from the nose to the tail (glacis, windscreen plate, roof, rear deck), its sides leaning in
hull = prism([(2.70, SILL), (2.70, 1.70), (1.28, SHO), (0.86, ROOF), (-1.12, ROOF), (-1.30, DECK), (-2.56, DECK), (-2.70, 2.10), (-2.70, SILL)], HW * 2, 'X')
slice_grid(hull, (), (), [SHO])
for v in hull.data.vertices: v.co.x *= hx(v.co.z) / HW
put(bevel(hull, 0.022, 1), PAINT, BODY)
# the tub under it: wide between the axles, a narrow snout between the front wheels (they need the room to steer)
put(prism([(-2.70, 1.05), (-2.30, 0.84), (0.95, 0.84), (0.95, SILL + 0.02), (-2.70, SILL + 0.02)], 1.96, 'X', bevel=0.02), PAINT, TUB)
put(prism([(0.90, 0.84), (2.10, 0.84), (2.62, 1.04), (2.68, SILL + 0.02), (0.90, SILL + 0.02)], 1.24, 'X', bevel=0.02), PAINT, DEEP)
for sx in (1, -1):
    # fender decks: the shoulders. A flat you could stand on, a sloped plate up to the hull, the whole length of it
    put(prism([(sx * 1.24, 1.60), (sx * FW, 1.60), (sx * FW, 1.78), (sx * (HW + 0.01), 2.0), (sx * 1.24, 2.0)], 4.96, 'Y', (0, -0.18, 0), bevel=0.018), PAINT, BODY)
    bolts(row((sx * (FW + 0.002), -2.5, 1.69), (sx * (FW + 0.002), 2.1, 1.69), 14), (sx, 0, 0), r=0.02, hexc=DEEP, sides=5)
    put(box((0.62, 1.84, 0.68), (sx * 1.29, -0.05, 1.27)), TRIM, '#161c18')                                  # lockers between the wheels, behind the skirt
    put(box((0.7, 1.76, 0.5), (sx * 1.28, -WY, 1.42)), TRIM, '#0e1210')                                       # the dark of the rear well, behind its skirt
    put(box((0.40, 1.70, 0.46), (sx * 0.80, WY, 1.40)), TRIM, '#0e1210')                                      # and inboard of the front wheel
    # the front wheel is open (it steers): a brow plate canted out over it, a splash plate behind it
    put(quad([(sx * FW, 0.90, 1.61), (sx * FW, 2.30, 1.61), (sx * (FW + 0.11), 2.30, 1.43), (sx * (FW + 0.11), 0.90, 1.43)], 0.03), PAINT, SK)
    bolts(row((sx * (FW + 0.035), 1.0, 1.56), (sx * (FW + 0.035), 2.2, 1.56), 5), (sx, 0, 0.5), r=0.02, hexc=DEEP, sides=5)
    put(box((0.68, 0.04, 0.70), (sx * 1.32, 0.87, 1.27), bevel=0.01), PAINT, SK)
    # skirts: armour hung from the deck on hinges, over the rear wheel and the lockers; an amber edge so nobody walks into one
    for y0, y1 in ((-2.64, -0.96), (-0.92, 0.84)):
        yc, ln = (y0 + y1) / 2, y1 - y0
        put(box((0.035, ln, 0.70), (sx * (FW + 0.02), yc, 1.265), bevel=0.01), PAINT, SK)
        put(box((0.04, ln - 0.02, 0.06), (sx * (FW + 0.022), yc, 0.955)), PAINT, HAZ)
        for y in frange(y0 + 0.2, y1 - 0.2, 3): put(cyl(0.028, 0.2, (sx * (FW + 0.03), y, 1.625), 'Y', 8), STEEL, GUN)   # hinge barrels
        bolts(row((sx * (FW + 0.038), y0 + 0.1, 1.52), (sx * (FW + 0.038), y1 - 0.1, 1.52), 6) + row((sx * (FW + 0.038), y0 + 0.1, 1.06), (sx * (FW + 0.038), y1 - 0.1, 1.06), 6), (sx, 0, 0), r=0.022, hexc=DEEP, sides=5)
    for z in (1.10, 1.38): put(tube([(sx * (FW + 0.03), 0.14, z), (sx * (FW + 0.13), 0.14, z), (sx * (FW + 0.13), 0.54, z), (sx * (FW + 0.03), 0.54, z)], 0.018, 6, bend=0.04), STEEL, STEELC)   # steps up to the door

# ---- glass: slits in bolted frames. The windscreen's two have shutters propped open over them
def pane(pts, n, grow=0.045, col=SK):
    n = Vector(n).normalized(); P = [Vector(p) for p in pts]; c = sum(P, Vector()) / len(P)
    put(quad([p + n * 0.016 for p in P], 0.012), GLASS, GLASSC)
    F = [p + (p - c).normalized() * grow * 1.4 + n * 0.004 for p in P]; put(quad(F, 0.02), PAINT, col)
    bolts([f + n * 0.012 + (c - f).normalized() * 0.03 for f in F], n, r=0.014, h=0.01, hexc=DEEP, sides=5)
for sx in (1, -1):
    x0, x1, z0, z1 = sx * 0.07, sx * 1.0, 2.28, 2.53
    pane([(x0, wsy(z0), z0), (x1, wsy(z0), z0), (x1 * 0.96, wsy(z1), z1), (x0, wsy(z1), z1)], WN)
    top = Vector(((x0 + x1 * 0.96) / 2, wsy(z1 + 0.06), z1 + 0.06)) + WN * 0.03; out = Vector((0, 0.95, 0.16)).normalized() * 0.26; hw = Vector((0.49, 0, 0))
    put(quad([top - hw, top + hw, top + hw + out, top - hw + out], 0.028), PAINT, SK)                         # the shutter
    put(cyl(0.02, 0.9, top, 'X', 6), STEEL, GUN)
    for e in (-1, 1): put(tube([top + hw * (0.9 * e) + out * 0.9, Vector((top.x + 0.44 * e, wsy(z0 - 0.07), z0 - 0.07)) + WN * 0.02], 0.009, 4), STEEL, STEELC)   # its props
    for y0, y1 in ((0.10, 0.62), (-0.92, -0.30)):                                                            # the side slits: the door's, the crew's
        za, zb = 2.37, 2.52; pane([(sx * hx(za), y0, za), (sx * hx(za), y1, za), (sx * hx(zb), y1, zb), (sx * hx(zb), y0, zb)], (sx, 0, 0.3), grow=0.035)
    # the door: a plate proud of the cab side, hinges on its leading edge, a bar handle
    dz0, dz1 = 2.04, 2.64; n = Vector((sx, 0, 0.3)).normalized()
    put(quad([Vector((sx * hx(dz0), -0.02, dz0)) + n * 0.004, Vector((sx * hx(dz0), 0.76, dz0)) + n * 0.004, Vector((sx * hx(dz1), 0.76, dz1)) + n * 0.004, Vector((sx * hx(dz1), -0.02, dz1)) + n * 0.004], 0.022), PAINT, SK)
    for z in (2.14, 2.54): put(cyl(0.026, 0.12, (sx * (hx(z) + 0.02), 0.76, z), 'Z', 6), STEEL, GUN)
    put(tube([(sx * (hx(2.2) + 0.01), 0.08, 2.2), (sx * (hx(2.2) + 0.06), 0.08, 2.2), (sx * (hx(2.2) + 0.06), 0.26, 2.2), (sx * (hx(2.2) + 0.01), 0.26, 2.2)], 0.014, 5, bend=0.02), STEEL, STEELC)
    # a mirror out on a tube frame
    put(tube([(sx * hx(2.2), 0.86, 2.2), (sx * 1.56, 0.98, 2.26), (sx * hx(2.5), 0.86, 2.5)], 0.014, 5, bend=0.05), TRIM, INK)
    put(box((0.05, 0.14, 0.26), (sx * 1.56, 0.98, 2.30), bevel=0.012), TRIM, INK); put(box((0.012, 0.12, 0.22), (sx * 1.56, 0.955, 2.30), rot=(0, 0, 1.57)), STEEL, CHROME)
za, zb = 2.535, 2.645
pane([(-0.62, rwy(za), za), (0.62, rwy(za), za), (0.60, rwy(zb), zb), (-0.60, rwy(zb), zb)], RN, grow=0.035)

# ---- the glacis: the engine hatch with its hinges, handles and louvres, a snorkel up the off-side pillar
GA, GP = -math.atan2(SHO - 1.70, 2.70 - 1.28), (0, 1.99, 1.89)                                               # its slope, a point in its middle
def on_glacis(o): return turn(o, (GA, 0, 0), GP)
put(on_glacis(box((1.70, 1.02, 0.03), (0, 1.99, 1.905), bevel=0.01)), PAINT, SK)
for y in (1.72, 1.86, 2.0, 2.14, 2.28): put(on_glacis(box((1.0, 0.055, 0.012), (-0.2, y, 1.925))), TRIM, '#0c100e')   # louvres
for x in (-0.6, 0.6): put(on_glacis(cyl(0.03, 0.18, (x, 1.50, 1.92), 'X', 6)), STEEL, GUN)                   # hinges, at its top edge
put(on_glacis(tube([(0.52, 2.38, 1.92), (0.52, 2.38, 1.97), (0.74, 2.38, 1.97), (0.74, 2.38, 1.92)], 0.012, 5, bend=0.02)), STEEL, STEELC)
o = bolts(row((-0.8, 1.53, 1.92), (0.8, 1.53, 1.92), 6) + row((-0.8, 2.46, 1.92), (0.8, 2.46, 1.92), 6) + row((-0.82, 1.7, 1.92), (-0.82, 2.3, 1.92), 3) + row((0.82, 1.7, 1.92), (0.82, 2.3, 1.92), 3), (0, 0, 1), r=0.02, hexc=DEEP, sides=5); on_glacis(o)
put(tube([(1.16, 1.62, 2.0), (1.16, 1.50, 2.06), (1.19, 1.02, 2.72), (1.19, 0.98, 2.96)], 0.07, 8, bend=0.08), TRIM, INK)   # snorkel
put(lathe([(0, 0.075), (0.02, 0.13), (0.10, 0.13), (0.13, 0.06), (0.13, 0)], 10, 'Z', (1.19, 0.98, 2.96)), TRIM, INK)
for z in (2.3, 2.6): put(box((0.09, 0.04, 0.03), (1.15, wsy(z) + 0.06, z)), STEEL, GUN)

# ---- the face: the snout's radiator behind bars, and the underbite: a plough on a beam, the lamps in pods at its ends
put(box((1.0, 0.04, 0.44), (0, 2.685, 1.33)), TRIM, '#0c100e')
for z in (1.16, 1.27, 1.38, 1.49): put(box((1.04, 0.05, 0.05), (0, 2.70, z), bevel=0.01, rot=(0.5, 0, 0)), PAINT, SK)   # armoured slats
BY = 2.86
put(box((3.06, 0.16, 0.20), (0, BY, 1.12), bevel=0.03), PAINT, DEEP)                                         # the beam
for sx in (1, -1):
    put(box((0.14, 0.42, 0.14), (sx * 0.40, BY - 0.24, 1.10)), TRIM, FRAME)                                  # its arms back to the chassis
    for k, col in enumerate((HAZ, INK, HAZ)):                                                                # the plough: two blades meeting in a vee, amber and black
        xc = sx * (0.25 + k * 0.5); blade = prism([(0.0, 0.62), (0.26, 0.88), (0.30, 1.04), (0.10, 1.04), (0.06, 0.92), (-0.06, 0.70)], 0.5, 'X', (xc, BY + 0.06, 0))
        kit.deform(blade, lambda v: Vector((v.x, v.y - abs(v.x) * 0.16, v.z))); put(bevel(blade, 0.012, 1), PAINT if col == HAZ else TRIM, col)
    put(box((0.36, 0.20, 0.34), (sx * 0.86, BY + 0.02, 1.42), bevel=0.02), PAINT, SK)                         # lamp pod
    put(cyl(0.125, 0.06, (sx * 0.86, BY + 0.11, 1.42), 'Y', 12), LAMP, HEAD)
    for x in (-0.06, 0.06): put(box((0.016, 0.03, 0.30), (sx * 0.86 + x, BY + 0.15, 1.42)), STEEL, GUN)       # its guard
    put(box((0.36, 0.03, 0.016), (sx * 0.86, BY + 0.15, 1.42)), STEEL, GUN)
    put(box((0.16, 0.05, 0.09), (sx * 1.25, BY + 0.085, 1.42), bevel=0.012), LAMP, MARKER)
    put(kit.torus('shackle', 0.065, 0.022, (sx * 0.34, BY + 0.11, 1.12), 'X', major=10, minor=5), PAINT, HAZ)   # tow shackles
    put(box((0.05, 0.08, 0.1), (sx * 0.34, BY + 0.08, 1.12)), STEEL, GUN)

# ---- the roof: a welded rack of four caged amber strobes (the game puts their glow here), a hatch, a vent, bolts round the edge
LY, LZ = -0.108, 2.78
put(box((2.06, 0.20, 0.04), (0, LY, LZ - 0.02), bevel=0.01), PAINT, DEEP)
for x in (-0.86, 0.86): put(box((0.08, 0.2, 0.08), (x, LY, ROOF + 0.03)), PAINT, DEEP)
for x in (-0.936, -0.312, 0.312, 0.936):
    xr = x * 0.92
    put(box((0.23, 0.17, 0.20), (xr, LY, LZ + 0.11), bevel=0.03), LAMP, AMBER); put(box((0.15, 0.176, 0.10), (xr, LY, LZ + 0.11), bevel=0.012), LAMP, '#ffe08a')
    put(box((0.29, 0.21, 0.025), (xr, LY, LZ + 0.225), bevel=0.008), PAINT, DEEP)                             # a lid over each
    for sx in (1, -1):
        for sy in (1, -1): put(box((0.018, 0.018, 0.22), (xr + sx * 0.132, LY + sy * 0.095, LZ + 0.11)), STEEL, GUN)
put(lathe([(0, 0.34), (0.035, 0.34), (0.05, 0.30), (0.05, 0)], 14, 'Z', (0.30, -0.66, ROOF)), PAINT, SK)      # hatch
put(tube([(0.18, -0.66, ROOF + 0.05), (0.18, -0.66, ROOF + 0.10), (0.42, -0.66, ROOF + 0.10), (0.42, -0.66, ROOF + 0.05)], 0.014, 5, bend=0.03), STEEL, STEELC)
put(cyl(0.03, 0.2, (0.30, -1.0, ROOF + 0.03), 'X', 6), STEEL, GUN)
put(lathe([(0, 0.07), (0.05, 0.07), (0.06, 0.13), (0.10, 0.11), (0.115, 0)], 10, 'Z', (-0.60, 0.42, ROOF)), PAINT, SK)   # ventilator
bolts(row((-1.0, 0.76, ROOF), (1.0, 0.76, ROOF), 8) + row((-1.0, -1.04, ROOF), (1.0, -1.04, ROOF), 8) + row((-1.04, 0.5, ROOF), (-1.04, -0.8, ROOF), 5) + row((1.04, 0.5, ROOF), (1.04, -0.8, ROOF), 5), (0, 0, 1), r=0.02, hexc=DEEP, sides=5)
put(tube([(-0.92, 0.60, ROOF), (-0.92, 0.60, ROOF + 0.12)], 0.024, 6), TRIM, INK); put(tube([(-0.92, 0.60, ROOF + 0.12), (-0.92, 0.57, ROOF + 1.25)], 0.009, 4), STEEL, GUN)   # the aerial (its tip below the gunner's eye line)

# ---- the rear deck: the turret's fixed race on a doubler plate, ammunition boxes, rungs up the cab's back
px, py, _ = RING
put(lathe([(0, 0.62), (0.02, 0.62), (0.02, 0)], 8, 'Z', (px, py, DECK), closed=True), PAINT, SK)
bolts(ring((px, py, DECK + 0.02), 0.54, 8, 'Z', 0.39), (0, 0, 1), r=0.024, hexc=DEEP, sides=5)
put(cyl(0.42, 0.05, (px, py, DECK + 0.025), 'Z', 24), STEEL, GUN)                                             # the fixed race: its top is 0.05 above the ring
for sx in (1, -1):
    put(box((0.26, 0.42, 0.20), (sx * 0.88, -1.56, DECK + 0.10), bevel=0.015), PAINT, '#5c6b47'); put(box((0.27, 0.43, 0.025), (sx * 0.88, -1.56, DECK + 0.205), bevel=0.006), PAINT, '#4b583a')
    put(box((0.03, 0.03, 0.06), (sx * 0.88, -1.78, DECK + 0.14)), STEEL, STEELC)
for z in (2.53, 2.63): put(tube([(-0.30, rwy(z), z), (-0.30, rwy(z) - 0.07, z), (0.30, rwy(z) - 0.07, z), (0.30, rwy(z), z)], 0.014, 5, bend=0.03), STEEL, STEELC)

# ---- the tail: the armoured door, fuel and water strapped either side of it, lamps out on the fender ends, the hazard beam,
# the stabiliser legs, the stacks
TY = -2.70
put(box((0.92, 0.035, 0.98), (0, TY - 0.012, 1.60), bevel=0.012), PAINT, SK)
put(quad([(-0.26, TY - 0.034, 1.84), (0.26, TY - 0.034, 1.84), (0.26, TY - 0.034, 1.95), (-0.26, TY - 0.034, 1.95)], 0.012), GLASS, GLASSC)
put(box((0.62, 0.03, 0.19), (0, TY - 0.026, 1.895), bevel=0.008), PAINT, DEEP)
for z in (1.28, 1.92): put(cyl(0.03, 0.14, (-0.47, TY - 0.03, z), 'Z', 6), STEEL, GUN)
put(tube([(0.30, TY - 0.03, 1.50), (0.30, TY - 0.09, 1.50), (0.30, TY - 0.09, 1.72), (0.30, TY - 0.03, 1.72)], 0.016, 5, bend=0.025), STEEL, STEELC)
bolts(row((-0.40, TY - 0.03, 1.16), (0.40, TY - 0.03, 1.16), 5) + row((-0.40, TY - 0.03, 2.04), (0.40, TY - 0.03, 2.04), 5), (0, -1, 0), r=0.02, hexc=DEEP, sides=5)
put(box((0.7, 0.26, 0.03), (0, TY - 0.14, 1.07), bevel=0.008), STEEL, GUN)                                    # the step under it
for sx, col in ((1, CAN), (-1, CREAM)):
    put(box((0.34, 0.17, 0.46), (sx * 0.86, TY - 0.10, 1.90), bevel=0.03), PAINT, col)                        # a jerry can
    put(cyl(0.035, 0.05, (sx * 0.86 - 0.08, TY - 0.10, 2.15), 'Z', 6), TRIM, INK)
    put(tube([(sx * 0.86 - 0.02, TY - 0.10, 2.13), (sx * 0.86 - 0.02, TY - 0.10, 2.19), (sx * 0.86 + 0.12, TY - 0.10, 2.19), (sx * 0.86 + 0.12, TY - 0.10, 2.13)], 0.012, 4, bend=0.02), PAINT, col)
    put(box((0.40, 0.21, 0.03), (sx * 0.86, TY - 0.10, 1.66)), STEEL, GUN); put(box((0.03, 0.20, 0.5), (sx * 0.86 + 0.19, TY - 0.10, 1.90)), STEEL, GUN); put(box((0.03, 0.20, 0.5), (sx * 0.86 - 0.19, TY - 0.10, 1.90)), STEEL, GUN)
    put(box((0.42, 0.012, 0.05), (sx * 0.86, TY - 0.19, 1.92)), TRIM, '#d9631e')                              # its strap
    # the lamps, out at the end of the fender deck in a cage
    put(box((0.30, 0.05, 0.14), (sx * 1.44, -2.675, 1.69), bevel=0.012), LAMP, TAIL); put(box((0.09, 0.05, 0.14), (sx * 1.20, -2.675, 1.69), bevel=0.012), LAMP, '#f4efe2')
    for z in (1.65, 1.73): put(box((0.44, 0.02, 0.014), (sx * 1.38, -2.71, z)), STEEL, GUN)
    # a stabiliser leg: the cylinder under the deck's end, banded black, its rod and foot drawn up
    put(cyl(0.075, 0.58, (sx * 1.46, -2.78, 1.36), 'Z', 10), PAINT, HAZ)
    for z in (1.20, 1.44): put(cyl(0.079, 0.10, (sx * 1.46, -2.78, z), 'Z', 10), TRIM, INK)
    put(cyl(0.04, 0.34, (sx * 1.46, -2.78, 0.92), 'Z', 8), STEEL, CHROME); put(cyl(0.15, 0.04, (sx * 1.46, -2.78, 0.74), 'Z', 10, bevel=0.008), STEEL, GUN)
    put(box((0.24, 0.2, 0.06), (sx * 1.46, -2.72, 1.62)), PAINT, DEEP)
    # a stack: up from the fender deck through a heat shield, the tip cut on the slant
    sxk, syk = sx * 1.44, -2.22
    put(tube([(sxk, syk, 1.76), (sxk, syk, 2.98), (sxk, syk - 0.10, 3.10)], 0.062, 10, bend=0.06), STEEL, '#6f7a78')
    put(cyl(0.088, 0.74, (sxk, syk, 2.28), 'Z', 10), TRIM, '#20272a')
    for z in (1.96, 2.28, 2.60): put(cyl(0.093, 0.035, (sxk, syk, z), 'Z', 10), STEEL, STEELC)
    put(box((0.16, 0.16, 0.05), (sxk, syk, 1.80), bevel=0.01), STEEL, GUN)
beam = [(-1.26, HAZ), (-0.84, INK), (-0.42, HAZ), (0, INK), (0.42, HAZ), (0.84, INK), (1.26, HAZ)]            # the hazard beam: amber and black
for x, col in beam: put(box((0.425, 0.15, 0.20), (x, TY - 0.14, 1.19), bevel=0.02 if abs(x) > 1.2 else 0), PAINT if col == HAZ else TRIM, col)
put(box((0.44, 0.02, 0.20), (0, TY - 0.222, 1.19), bevel=0.006), PAINT, CREAM); put(box((0.34, 0.006, 0.06), (0, TY - 0.232, 1.19)), TRIM, INK)   # plate
put(box((0.14, 0.2, 0.12), (0, TY - 0.06, 0.98), bevel=0.012), TRIM, FRAME); put(kit.torus('pintle', 0.05, 0.02, (0, TY - 0.2, 0.98), 'Z', major=8, minor=5), STEEL, GUN)

# ---- under it: rails, the axles and their diffs, leaf packs, shocks, the shaft
for sx in (1, -1):
    put(box((0.11, 5.0, 0.18), (sx * 0.46, 0, 0.90)), TRIM, FRAME)
    for wy in (WY, -WY):
        put(prism([(wy - 0.7, 0.92), (wy, 0.80), (wy + 0.7, 0.92), (wy + 0.7, 0.96), (wy, 0.85), (wy - 0.7, 0.96)], 0.09, 'X', (sx * 0.72, 0, 0)), TRIM, '#2b3335')
        put(tube([(sx * 0.80, wy + 0.2, 0.74), (sx * 0.60, wy + 0.28, 1.08)], 0.04, 6), PAINT, HAZ)
for wy in (WY, -WY):
    put(cyl(0.085, TRACK * 2 - 0.4, (0, wy, WR), 'X', 10), TRIM, '#2b3335')
    put(lathe([(-0.26, 0.09), (-0.15, 0.22), (0, 0.25), (0.15, 0.22), (0.26, 0.09)], 12, 'X', (0.1, wy, WR), closed=False), TRIM, '#2b3335')
put(tube([(0.1, -WY + 0.22, WR), (0.1, WY - 0.22, WR)], 0.05, 8), TRIM, '#2b3335')

# ---- the wheel: a mud tyre on a two-piece steel wheel in the hull's drab, a ring of clamp bolts, the hub standing proud
tyre(WR, TW, 0.445, lugs=14, lug_h=0.04, chunky=True)
put(lathe([(-0.24, 0.40), (-0.24, 0.455), (-0.20, 0.455), (-0.18, 0.42), (0.20, 0.42), (0.225, 0.455), (0.26, 0.455), (0.26, 0.405), (0.20, 0.37), (0.11, 0.34), (0.11, 0.21), (0.20, 0.18), (0.30, 0.14), (0.335, 0.07), (0.335, 0)], 24, closed=False), PAINT, RIMC, 'wheel')
put(cyl(0.40, 0.02, (-0.16, 0, 0), 'X', 16), TRIM, '#1b2021', 'wheel')
bolts(ring((0.26, 0, 0), 0.43, 16, 'X'), (1, 0, 0), r=0.018, h=0.016, hexc=STEELC, part='wheel', sides=5)
bolts(ring((0.11, 0, 0), 0.275, 10, 'X', 0.3), (1, 0, 0), r=0.022, h=0.03, hexc=STEELC, part='wheel')
put(cyl(0.075, 0.02, (0.34, 0, 0), 'X', 10), STEEL, GUN, 'wheel')

# ---- out
standins = [cyl(WR, TW, (sx * TRACK, wy, WR), 'X', 20) for sx in (1, -1) for wy in (WY, -WY)]
meta = {"id": "bulldog", "track": TRACK,
        "plating": [FW + 0.065, 1.29, 0.50, [[-1.80, 1.36], [-0.04, 1.40]]],   # on the skirts: x, height of the middle, height at full, [station, length]
        "guard": [2.59, rwy(2.59) - 0.07, 1.34, 0.15],                         # over the rear slit
        "tips": [0.92, -2.84]}                                                 # the turbo's tips come out under the hazard beam
export(args["out"], meta, {'body': {'ao': ['body'], 'extra': standins}, 'wheel': {'ao': ['wheel'], 'reach': 0.5}})
