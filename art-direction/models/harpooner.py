# Winch's harpoon truck: a 1970s medium-duty wrecker that lost its boom and gained a harpoon gun the size of a telegraph pole.
# Run: meshcraft run_script, args {out: assets/models/harpooner.json}. The standard is STANDARDS.md; the shared kit is common.py.
# A convoy vehicle (src/convoy.js): one static body, wheels and all, never scaled, seen from 20 m and further.
#
# What makes it Winch's, and not a bigger Mule: it is a working truck a generation older than anything else in the convoy.
# An upright cab behind a long butterfly hood, separate round-topped fenders, single round lamps in a chrome grille shell,
# clearance lamps on the roof, a stack up the back of the cab; faded school-bus yellow with an ink stripe down the flank,
# and wheels in red oxide. Behind the cab it is all equipment, in the order the work happens: the launcher on its pedestal
# (the family's: equipment-yellow A-frames, a pale barrel, the signal-pink head, at 1.6 times the turret's size), its barrel
# laid in a travel rest, and at the tail the drum the line pays off, on its stands, with its motor.
#
# What the game fixes (game axes in brackets): the sill 0.98; the axles at y +1.85 and -1.75, half-track 1.22, wheels r 0.66;
# the gunner's eye at (0, -1.2, 3.5), so nothing ahead of it within 0.9 of the centreline stands above 3.25 but the barrel;
# the harpoon leaves from (0, 0.4, 2.8), which the bore passes through; the headlamps' glow at x +-0.75, z 1.3 on
# the nose. The beacon stands on a mast at the tail, and tells the game where (meta.beacon).
import os
exec(open(os.path.join(os.path.dirname(__file__), 'common.py')).read())
kit.reset()
BODY, PLANK, PLANK2, OXIDE, BARREL = '#d6ae3e', '#b39c72', '#9d8862', '#9c3a2a', '#e4dcc6'
H = 1.1                                                          # half the cab's width
WR, WF, WB, TRACK, TW = 0.66, 1.85, -1.75, 1.22, 0.50            # wheel radius, the axles, half-track, tyre width
SILL, BELT, ROOF, DECK = 0.98, 1.95, 2.42, 1.50
CB, CF, NOSE = 0.14, 1.50, 2.62                                  # the cab's back wall, its cowl, the nose
PIV, ELEV = (0, -1.2, 2.46), math.radians(12)                    # the launcher's trunnions, and the elevation it travels at
ARCH = 0.0                                                       # the station of the travel rest (and the beacon)
def bore(d, dz=0.0):
    """A point `d` along the bore from the trunnions, `dz` square off it (down is negative)."""
    return Vector((0, PIV[1] + d * math.cos(ELEV) - dz * math.sin(ELEV), PIV[2] + d * math.sin(ELEV) + dz * math.cos(ELEV)))

# ---- the cab: upright, flat-screened, its sides leaning in a little above the belt
cab = prism([(CB, SILL), (CB, ROOF - 0.07), (CB + 0.08, ROOF), (1.20, ROOF), (1.29, ROOF - 0.06), (CF - 0.04, BELT), (CF, BELT - 0.05), (CF, SILL)], H * 2, 'X')
slice_grid(cab, (), (), [BELT])
for v in cab.data.vertices:
    if v.co.z > BELT: v.co.x *= 1 - (v.co.z - BELT) * 0.14
put(bevel(cab, 0.05, 2), PAINT, BODY)
def lean(z): return H * (1 - max(0.0, z - BELT) * 0.14)
def pane(pts, n, grow=0.035):
    n = Vector(n).normalized(); P = [Vector(p) for p in pts]; c = sum(P, Vector()) / len(P)
    put(quad([p + n * 0.014 for p in P], 0.012), GLASS, GLASSC)
    put(quad([p + (p - c).normalized() * grow + n * 0.004 for p in P], 0.012), TRIM, '#0e1213')
for sx in (1, -1):
    z0, z1 = 2.01, 2.33
    pane([(sx * lean(z0), CB + 0.16, z0), (sx * lean(z0), CF - 0.16, z0), (sx * lean(z1), CF - 0.30, z1), (sx * lean(z1), CB + 0.16, z1)], (sx, 0, 0.14))
    put(box((0.014, 0.014, 0.86), (sx * (H + 0.004), CB + 0.10, 1.48)), TRIM, '#0e1213')              # the door's cuts
    put(box((0.014, 0.014, 0.86), (sx * (H + 0.004), CF - 0.10, 1.48)), TRIM, '#0e1213')
    put(box((0.03, 0.16, 0.035), (sx * (H + 0.02), CB + 0.28, 1.84), bevel=0.01), STEEL, CHROME)       # handle
    put(box((0.016, CF - CB - 0.02, 0.17), (sx * (H + 0.006), (CF + CB) / 2, 1.62)), TRIM, INK)        # the ink stripe, across the door
    # a west-coast mirror on its frame
    put(box((0.05, 0.12, 0.36), (sx * 1.34, 1.36, 2.08), bevel=0.015), TRIM, INK); put(box((0.012, 0.10, 0.32), (sx * 1.34, 1.325, 2.08), rot=(0, 0, 1.5708)), STEEL, CHROME)
    put(tube([(sx * 1.05, 1.40, 2.26), (sx * 1.34, 1.38, 2.26), (sx * 1.34, 1.38, 1.90), (sx * 1.08, 1.40, 1.90)], 0.014, 4, bend=0.04), TRIM, INK)
pane([(-0.92, CF - 0.035, BELT + 0.05), (0.92, CF - 0.035, BELT + 0.05), (0.86, 1.305, ROOF - 0.10), (-0.86, 1.305, ROOF - 0.10)], (0, 0.9, 0.42))
pane([(-0.62, CB - 0.004, 2.02), (0.62, CB - 0.004, 2.02), (0.58, CB - 0.004, 2.30), (-0.58, CB - 0.004, 2.30)], (0, -1, 0))
for x in (-0.72, -0.36, 0, 0.36, 0.72): put(box((0.13, 0.07, 0.05), (x, 1.17, ROOF + 0.02)), LAMP, MARKER)   # clearance lamps

# ---- the hood: long, narrower than the cab, tapering to the grille shell; the fenders stand apart from it
HW = 0.95
hood = prism([(CF - 0.02, 1.02), (CF - 0.02, BELT - 0.03), (NOSE - 0.16, 1.86), (NOSE - 0.03, 1.80), (NOSE, 1.70), (NOSE, 1.02)], HW * 2, 'X')
slice_grid(hood, [-0.5, 0, 0.5], [2.1])
for v in hood.data.vertices:
    v.co.x *= 1 - 0.07 * max(0.0, (v.co.y - CF) / (NOSE - CF))
    if v.co.z > 1.7: v.co.z += 0.045 * (1 - (v.co.x / HW) ** 2)                                        # a crown down its middle
put(bevel(hood, 0.045, 2), PAINT, BODY)
for sx in (1, -1): put(box((0.014, NOSE - CF - 0.16, 0.17), (sx * (HW - 0.025), (NOSE + CF) / 2 + 0.02, 1.62), rot=(0, 0, sx * 0.058)), TRIM, INK)   # the stripe runs on to the nose
def fender(sx, wy, x0, x1, a0=-8, a1=188, n=11, r0=WR + 0.09, r1=WR + 0.20):
    """A round-topped mudguard over a wheel: a band swept round the axle from x0 to x1."""
    bm = bmesh.new(); rings = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); c, s = math.cos(a), math.sin(a)
        rings.append([bm.verts.new((sx * x, wy + c * r, WR + s * r)) for x, r in ((x0, r0), (x1, r0), (x1, r1), (x0, r1))])
    for A, B in zip(rings, rings[1:]):
        for k in range(4): bm.faces.new((A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    return put(new_obj('fender', bm), PAINT, BODY)
for sx in (1, -1):
    fender(sx, WF, HW - 0.06, 1.49)
    put(box((0.5, 1.2, 0.5), (sx * 0.70, WF, 1.20)), TRIM, '#0e1213')                                  # the dark inboard of the wheel
    put(box((0.30, 0.62, 0.05), (sx * 1.30, 0.72, 0.90), bevel=0.012), STEEL, GALV)                    # the step under the door
    put(cyl(0.25, 0.80, (sx * 1.12, 0.72, 0.66), 'Y', 10), STEEL, GALV)                                # and the saddle tank it sits on
# the face: a chrome shell, a dark grille with bars, a round lamp either side where the game puts its glow
put(box((1.80, 0.06, 0.70), (0, NOSE + 0.005, 1.37), bevel=0.02), STEEL, CHROME)
put(box((1.02, 0.05, 0.56), (0, NOSE + 0.022, 1.37), bevel=0.012), TRIM, '#0e1213')
for z in (1.17, 1.27, 1.37, 1.47, 1.57): put(box((1.0, 0.03, 0.024), (0, NOSE + 0.045, z)), STEEL, CHROME)
for sx in (1, -1):
    put(cyl(0.135, 0.05, (sx * 0.75, NOSE + 0.045, 1.30), 'Y', 12), LAMP, HEAD)
    put(box((0.16, 0.035, 0.07), (sx * 0.75, NOSE + 0.04, 1.58), bevel=0.01), LAMP, MARKER)
put(box((2.56, 0.20, 0.27), (0, NOSE + 0.20, 0.92), bevel=0.045), STEEL, CHROME)                       # a channel bumper, the width of the truck

# ---- the frame, the axles, the shaft
for sx in (1, -1): put(box((0.10, 5.3, 0.20), (sx * 0.45, -0.05, 0.92)), TRIM, FRAME)
for wy in (WF, WB): put(cyl(0.08, TRACK * 2 - 0.3, (0, wy, WR), 'X', 8), TRIM, '#2b3335')
put(lathe([(-0.24, 0.09), (-0.12, 0.22), (0.12, 0.22), (0.24, 0.09)], 10, 'X', (0, WB, WR), closed=False), TRIM, '#2b3335')
put(tube([(0, WB + 0.2, WR), (0, 0.5, 0.88)], 0.05, 6), TRIM, '#2b3335')

# ---- the deck: a steel frame, boards laid lengthwise, a yellow tool locker under each side ahead of the wheels
DF, DR, DH = 0.06, -2.85, 1.32                                   # its front and rear edges, half its width
put(box((DH * 2, DF - DR, 0.15), (0, (DF + DR) / 2, DECK - 0.085), bevel=0.02), TRIM, INK)
for k in range(8):
    x = -DH + 0.085 + (k + 0.5) * (DH * 2 - 0.17) / 8
    put(box(((DH * 2 - 0.17) / 8 - 0.02, DF - DR - 0.14, 0.03), (x, (DF + DR) / 2, DECK - 0.005)), PAINT, PLANK if k % 2 else PLANK2)
for sx in (1, -1):
    put(box((0.44, 0.92, 0.46), (sx * (DH - 0.23), -0.52, 1.17), bevel=0.02), PAINT, BODY)             # locker
    put(box((0.016, 0.90, 0.15), (sx * (DH - 0.004), -0.52, 1.27)), TRIM, INK)                         # the stripe again
    put(box((0.03, 0.12, 0.05), (sx * (DH + 0.006), -0.52, 1.07), bevel=0.01), STEEL, CHROME)
    put(box((0.46, 0.03, 0.50), (sx * TRACK, WB - 0.80, 0.64), bevel=0.01), TRIM, INK)                 # mud flap
    put(box((0.42, 0.036, 0.05), (sx * TRACK, WB - 0.805, 0.43)), STEEL, STEELC)

# ---- the tail: an apron in hazard blocks under the deck's edge, lamps and the plate below it, a chrome underride bar
for k in range(6):
    hz = k % 2 == 0; put(box((DH * 2 / 6, 0.06, 0.30), (-DH + (k + 0.5) * DH * 2 / 6, DR - 0.01, DECK - 0.15), bevel=0.012 if k in (0, 5) else 0), PAINT if hz else TRIM, HAZ if hz else INK)
for sx in (1, -1):
    put(box((0.36, 0.07, 0.18), (sx * 1.02, DR + 0.0, 1.10), bevel=0.012), TRIM, INK)
    put(box((0.21, 0.05, 0.14), (sx * 1.08, DR - 0.04, 1.10), bevel=0.01), LAMP, TAIL); put(box((0.08, 0.05, 0.14), (sx * 0.90, DR - 0.04, 1.10), bevel=0.01), LAMP, '#f4efe2')
put(box((0.44, 0.02, 0.20), (0, DR - 0.02, 1.08), bevel=0.006), PAINT, CREAM); put(box((0.34, 0.008, 0.06), (0, DR - 0.032, 1.08)), TRIM, INK)
put(box((2.30, 0.10, 0.14), (0, DR - 0.03, 0.88), bevel=0.03), STEEL, CHROME)
for sx in (1, -1): put(box((0.08, 0.10, 0.44), (sx * 0.45, DR + 0.03, 1.06)), TRIM, FRAME)

# ---- the stack up the back of the cab, in its heat shield
SX = 0.93
put(tube([(SX, CB - 0.14, 1.05), (SX, CB - 0.14, 3.06), (SX, CB - 0.24, 3.17)], 0.06, 8, bend=0.06), STEEL, CHROME)
put(cyl(0.085, 0.80, (SX, CB - 0.14, 2.00), 'Z', 8), TRIM, '#20272a')
for z in (1.64, 2.36): put(cyl(0.09, 0.04, (SX, CB - 0.14, z), 'Z', 8), STEEL, STEELC)

# ---- the travel rest: a crutch off the front of the deck, a saddle the barrel lies in. Nothing of it stands above the barrel:
# the gunner's eye is 1.2 m behind it and 0.7 above, and looks straight over it (a hoop here, with the beacon on its crown, was
# dead ahead of the sights). The beacon is on a mast at the tail instead, behind the seat (BEACON, below)
rest = bore((ARCH - PIV[1]) / math.cos(ELEV)).z - 0.16
for sx in (1, -1):
    put(tube([(sx * 0.34, ARCH, DECK), (sx * 0.30, ARCH, rest + 0.02)], 0.05, 6), TRIM, INK)
    put(tube([(sx * 0.34, ARCH - 0.56, DECK + 0.02), (sx * 0.31, ARCH, rest - 0.12)], 0.03, 4), TRIM, INK)                 # its braces back to the deck
put(tube([(-0.34, ARCH, DECK + 0.2), (0.34, ARCH, DECK + 0.2)], 0.035, 5), TRIM, INK)
put(prism([(-0.34, rest - 0.10), (0.34, rest - 0.10), (0.34, rest + 0.13), (0.17, rest + 0.13), (0.10, rest), (-0.10, rest), (-0.17, rest + 0.13), (-0.34, rest + 0.13)], 0.14, 'Y', (0, ARCH, 0), bevel=0.012), PAINT, AMBER)
BEACON = (1.12, -2.70, 3.02)
put(tube([(BEACON[0], BEACON[1], DECK), (BEACON[0], BEACON[1], BEACON[2] - 0.13)], 0.03, 5), TRIM, INK); put(cyl(0.10, 0.04, (BEACON[0], BEACON[1], BEACON[2] - 0.13), 'Z', 10), TRIM, INK)
put(cyl(0.115, 0.22, BEACON, 'Z', 10, r2=0.095), LAMP, AMBER); put(cyl(0.10, 0.03, (BEACON[0], BEACON[1], BEACON[2] + 0.125), 'Z', 10), TRIM, INK)   # the beacon (the game draws its glow here: meta.beacon)

# ---- the launcher. Built level along +y from the trunnions, then tipped to its elevation (C collects what tips)
S = 1.6
cradle = []
def C(o): cradle.append(o); return o
P0 = Vector(PIV)
def L(d, dz=0.0, x=0.0): return (x, PIV[1] + d, PIV[2] + dz)                                           # level coordinates, before tipping
# the pedestal: a plate bolted to the deck, a column, the turntable, two A-frames with the trunnion bearings at their heads
put(box((1.0, 1.0, 0.04), (0, PIV[1], DECK + 0.02), bevel=0.01), STEEL, GUN)
bolts([(sx * 0.42, PIV[1] + sy * 0.42, DECK + 0.04) for sx in (1, -1) for sy in (1, -1)], (0, 0, 1), r=0.035, h=0.03, hexc=STEELC, sides=5)
put(cyl(0.24, 0.40, (0, PIV[1], DECK + 0.24), 'Z', 12), TRIM, FRAME)
put(cyl(0.50, 0.07, (0, PIV[1], DECK + 0.475), 'Z', 16, bevel=0.012), PAINT, AMBER)
TOPZ = DECK + 0.51
for sx in (1, -1):
    a = prism([(PIV[1] - 0.40, TOPZ), (PIV[1] + 0.40, TOPZ), (PIV[1] + 0.13, PIV[2] + 0.15), (PIV[1] - 0.13, PIV[2] + 0.15)], 0.07, 'X', (sx * 0.34, 0, 0))
    cut(a, prism([(PIV[1] - 0.23, TOPZ + 0.10), (PIV[1] + 0.23, TOPZ + 0.10), (PIV[1] + 0.06, PIV[2] - 0.20), (PIV[1] - 0.06, PIV[2] - 0.20)], 0.3, 'X', (sx * 0.34, 0, 0)))
    put(bevel(a, 0.015, 1), PAINT, AMBER)
    put(cyl(0.13, 0.10, (sx * 0.375, PIV[1], PIV[2]), 'X', 10), STEEL, GUN)
C(put(cyl(0.07, 0.72, L(0), 'X', 8), STEEL, GUN))                                                      # the trunnion axle
C(put(box((0.34, 0.86, 0.14), L(0.12, -0.20), bevel=0.02), PAINT, AMBER))                              # the saddle
# the barrel: a breech ring, a long pale tube, a reinforced muzzle with the bore cut into it
C(put(lathe([(-0.46, 0), (-0.46, 0.20), (-0.28, 0.20), (-0.22, 0.155), (2.78, 0.145), (2.80, 0.18), (2.96, 0.18), (2.96, 0.115), (2.80, 0.115), (2.80, 0)], 12, 'Y', L(0)), PAINT, BARREL))
C(put(cyl(0.112, 0.012, L(2.81), 'Y', 10), TRIM, '#0c1011'))
for d in (0.62, 1.70): C(put(cyl(0.165, 0.07, L(d), 'Y', 12), STEEL, GUN))                             # two bands
C(put(box((0.38, 0.26, 0.42), L(-0.58), bevel=0.025), STEEL, GUN))                                     # breech block
for sx in (1, -1): C(put(tube([L(-0.70, -0.04, sx * 0.13), L(-0.84, -0.04, sx * 0.13), L(-0.84, 0.17, sx * 0.13)], 0.024, 5, bend=0.04), TRIM, INK))   # spade grips
C(put(lathe([(-0.40, 0), (-0.40, 0.058), (0.98, 0.058), (1.0, 0.035), (1.26, 0.035), (1.26, 0)], 8, 'Y', L(0, 0.215)), STEEL, GUN))   # recuperator
for d in (0.0, 0.62): C(put(box((0.20, 0.07, 0.16), L(d, 0.19), bevel=0.012), PAINT, '#d9a520'))
C(put(lathe([(0.44, 0), (0.47, 0.07), (0.52, 0.10), (0.98, 0.10), (1.03, 0.07), (1.06, 0)], 10, 'Y', L(0, -0.06, -0.265)), STEEL, GALV))   # the air flask, slung on the near side clear of the strut and the rest
for d in (0.60, 0.90): C(put(box((0.30, 0.045, 0.05), L(d, -0.06, -0.14)), TRIM, INK))                 # its straps to the barrel
# the harpoon in the muzzle, its line on a slip ring
C(put(cyl(0.048, 0.86, L(3.16), 'Y', 6), STEEL, STEELC))
for o in broadhead(PIV[1] + 3.52, S, PIV[2]): C(o)
C(put(kit.torus('slip', 0.07, 0.02, L(3.08), 'Y', major=8, minor=4), STEEL, GUN))
R = Matrix.Translation(P0) @ Matrix.Rotation(ELEV, 4, 'X') @ Matrix.Translation(-P0)
for o in cradle: o.data.transform(R); o.data.update()
# the strut that holds it up, and the line: from the slip ring, slack under the barrel, round a fairlead on the off-side frame, back to the drum
foot, top = Vector((0.0, PIV[1] + 0.40, TOPZ + 0.03)), bore(0.50, -0.26)
put(tube([foot, foot + (top - foot) * 0.6], 0.05, 6), TRIM, INK); put(tube([foot + (top - foot) * 0.6, top], 0.026, 5), STEEL, CHROME)
DRUM, DR_R, WRAP = (0, -2.34, 2.04), 0.50, 0.37
FAIR = Vector((0.47, PIV[1] + 0.30, PIV[2] - 0.30))
put(cyl(0.06, 0.08, FAIR, 'X', 8), STEEL, STEELC); put(box((0.05, 0.10, 0.22), (0.41, FAIR.y, FAIR.z + 0.05), bevel=0.01), PAINT, '#d9a520')
put(tube([bore(3.08, -0.07), bore(2.4, -0.30) + Vector((0.12, 0, 0)), bore(1.2, -0.52) + Vector((0.34, 0, 0)), FAIR + Vector((0, 0.03, -0.06)), Vector((0.30, DRUM[1] + 0.20, DRUM[2] + WRAP - 0.03))], 0.02, 5, bend=0.12), STEEL, CABLE)

# ---- the drum at the tail: flanges, the wire rope wound on, two stands, its motor and gearbox
put(lathe([(-0.47, 0), (-0.47, DR_R), (-0.42, DR_R), (-0.40, 0.20), (0.40, 0.20), (0.42, DR_R), (0.47, DR_R), (0.47, 0)], 14, 'X', DRUM), STEEL, GUN)
wrap = [(-0.40, 0.21)]
for i in range(5): x0 = -0.39 + i * 0.156; wrap += [(x0 + 0.02, WRAP - 0.03), (x0 + 0.078, WRAP)]
wrap.append((0.39, WRAP - 0.03))
put(lathe(wrap + [(0.40, 0.21)], 12, 'X', DRUM, closed=False), STEEL, CABLE)
for sx in (1, -1):
    put(prism([(DRUM[1] - 0.36, DECK), (DRUM[1] + 0.36, DECK), (DRUM[1] + 0.10, DRUM[2] + 0.12), (DRUM[1] - 0.10, DRUM[2] + 0.12)], 0.06, 'X', (sx * 0.54, 0, 0), bevel=0.012), PAINT, AMBER)
    put(cyl(0.10, 0.08, (sx * 0.56, DRUM[1], DRUM[2]), 'X', 8), STEEL, GUN)
put(cyl(0.15, 0.30, (-0.80, DRUM[1], DRUM[2]), 'X', 10, bevel=0.02), TRIM, INK)
put(box((0.14, 0.34, 0.34), (-0.62, DRUM[1], DRUM[2] - 0.02), bevel=0.02), STEEL, GUN)
put(box((0.30, 0.30, DRUM[2] - DECK - 0.16), (-0.80, DRUM[1], (DRUM[2] + DECK - 0.16) / 2)), TRIM, FRAME)
put(tube([(-1.16, -2.70, DECK), (-1.16, -2.70, 1.72)], 0.03, 5), TRIM, INK); put(tube([(-1.16, -2.70, 1.72), (-1.16, -2.74, 3.55)], 0.012, 4), STEEL, GUN)   # the aerial

# ---- the wheels: a road-and-field tyre on a dished steel wheel in red oxide, built once and set down four times
w = tyre(WR, TW, 0.40, lugs=10, lite=True)
w.append(put(lathe([(-0.16, 0), (-0.16, 0.405), (0.21, 0.405), (0.17, 0.36), (0.10, 0.17), (0.19, 0.12), (0.22, 0)], 10, closed=False), PAINT, OXIDE, 'wheel'))
for wy in (WF, WB):
    stamp(w, (TRACK, wy, WR)); stamp(w, (-TRACK, wy, WR), flip=True)
scrap(w)

export(args["out"], {"id": "harpooner", "beacon": [-BEACON[0], BEACON[2] + 0.02, BEACON[1]]}, {'body': {'ao': ['body']}})
