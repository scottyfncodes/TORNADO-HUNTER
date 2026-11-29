# The turret every rig carries: a pneumatic harpoon launcher on a slewing ring, with its winch, and the rig's own gun on the
# trunnion beside it. Run: meshcraft run_script, args {out: assets/models/turret.json}.
#
# What it is, so that each part has a reason: a line-throwing gun of the kind a whaler or a rescue boat carries, scaled for a
# pickup bed. A thick-walled barrel in a saddle between two A-frames; it elevates on trunnions (held at 18 degrees: it lobs,
# and it clears a cab roof) on a strut. An air flask under the barrel fires it and a recuperator above takes the recoil. The
# harpoon sits in the muzzle with its line on a slip ring, run back under the barrel through a fairlead to the winch drum
# that sits low between the A-frames, driven by a motor on the off side. The rig's gun (the weapon you hold in first person:
# src/gunner.js) rides the near-side trunnion, so the tracers you see leave something that could fire them.
#
# The interface with a vehicle (STANDARDS.md): the vehicle provides a fixed bearing race, radius 0.42, top face 0.05 above
# the turret's origin (src/rig.js turretY at bedZ). This asset is everything that turns: it starts at z = 0.05, turns about
# z, and nothing below z = 0.9 reaches further than 0.48 from the axis (the Mule's cab wall is 0.5 away).
# Origin: the ring centre. y is where it points. The muzzle anchor the game fires from (0, 0, 0.85) is inside the saddle.
import os
exec(open(os.path.join(os.path.dirname(__file__), 'common.py')).read())
kit.reset()
HOUSING, HOUSING_D = AMBER, '#d9a520'   # the launcher's own paint: equipment yellow, the same on every rig
TZ, ELEV = 1.0, math.radians(18)        # trunnion height, and the elevation the cradle is held at
P = 'turret'
cradle = []                             # everything that elevates: built level, then tipped about the trunnions
def C(o): cradle.append(o); return o

# ---- the turntable: the turning race, a deck plate, the bolt circle
put(cyl(0.40, 0.05, (0, 0, 0.075), verts=24), STEEL, GUN, P)
put(cyl(0.44, 0.04, (0, 0, 0.12), verts=24, bevel=0.008), PAINT, HOUSING, P)
bolts(ring((0, 0, 0.14), 0.40, 12, 'Z'), (0, 0, 1), part=P)
for y in (0.27, -0.27): put(box((0.56, 0.06, 0.06), (0, y, 0.17), bevel=0.01), PAINT, HOUSING_D, P)   # cross-members under the A-frames

# ---- two A-frames, the trunnion bearings at their heads; open, so the winch shows between them
for sx in (1, -1):
    a = prism([(-0.30, 0.14), (0.30, 0.14), (0.085, TZ + 0.10), (-0.085, TZ + 0.10)], 0.05, 'X', (sx * 0.24, 0, 0))
    cut(a, prism([(-0.19, 0.24), (0.19, 0.24), (0.045, TZ - 0.17), (-0.045, TZ - 0.17)], 0.2, 'X', (sx * 0.24, 0, 0)))
    put(bevel(a, 0.012, 1), PAINT, HOUSING, P)
    put(cyl(0.095, 0.08, (sx * 0.265, 0, TZ), 'X', 14, bevel=0.01), STEEL, GUN, P)                      # bearing housing
    put(cyl(0.045, 0.03, (sx * 0.315, 0, TZ), 'X', 10), STEEL, CHROME, P)                               # the pin's end
    bolts(ring((sx * 0.305, 0, TZ), 0.07, 6, 'X'), (sx, 0, 0), r=0.012, h=0.01, part=P)
    put(cyl(0.07, 0.05, (sx * 0.20, -0.02, 0.44), 'X', 12), STEEL, GUN, P)                              # the drum's pillow blocks
    bolts([(sx * 0.27, y, 0.20) for y in (-0.22, 0.22)], (sx, 0, 0), part=P)

# ---- the winch: a flanged drum low between the frames, its motor and gearbox on the off side, a brake lever on the near
DRUM, WRAP = (0, -0.02, 0.44), 0.17
put(lathe([(-0.165, 0), (-0.165, 0.27), (-0.145, 0.27), (-0.14, 0.10), (0.14, 0.10), (0.145, 0.27), (0.165, 0.27), (0.165, 0)], 20, 'X', DRUM), STEEL, GUN, P)
for sx in (1, -1): bolts(ring((sx * 0.166, DRUM[1], DRUM[2]), 0.20, 6, 'X', 0.3), (sx, 0, 0), r=0.02, h=0.006, hexc=INK, part=P)  # lightening holes, read as dark
wrap = [(-0.14, 0.11)]
for i in range(9): x0 = -0.138 + i * 0.0307; wrap += [(x0, WRAP - 0.012), (x0 + 0.0153, WRAP), (x0 + 0.0307, WRAP - 0.012)]
put(lathe(wrap + [(0.14, 0.11)], 16, 'X', DRUM, closed=False), STEEL, CABLE, 'cable')                   # the wire rope: src/rig.js winds more on with each Winch level
put(cyl(0.085, 0.17, (-0.365, -0.02, 0.44), 'X', 14, bevel=0.012), TRIM, INK, P)                        # motor
put(cyl(0.05, 0.03, (-0.46, -0.02, 0.44), 'X', 10), STEEL, STEELC, P)
put(box((0.07, 0.2, 0.2), (-0.30, -0.02, 0.44), bevel=0.012), STEEL, GUN, P)                            # gearbox
put(tube([(0.29, -0.14, 0.44), (0.33, -0.2, 0.62), (0.33, -0.22, 0.74)], 0.014, 6, bend=0.05), STEEL, STEELC, P)
put(cyl(0.028, 0.07, (0.33, -0.225, 0.77), 'Z', 8, bevel=0.008), PAINT, '#c9412e', P)                   # brake lever, a red grip

# ---- the cradle (built level about the bore, y forward, the trunnion axis at y = 0)
C(put(cyl(0.05, 0.50, (0, 0, TZ), 'X', 12), STEEL, GUN, P))                                             # the trunnion axle
C(put(box((0.22, 0.56, 0.10), (0, 0.08, TZ - 0.115), bevel=0.014), PAINT, HOUSING, P))                  # the saddle
for y in (-0.10, 0.30):                                                                                 # two clamps round barrel and recuperator
    C(put(prism([(-0.105, TZ - 0.07), (0.105, TZ - 0.07), (0.105, TZ + 0.10), (0.06, TZ + 0.19), (-0.06, TZ + 0.19), (-0.105, TZ + 0.10)], 0.05, 'Y', (0, y, 0), bevel=0.008), PAINT, HOUSING_D, P))
    C(bolts([(sx * 0.085, y - 0.027, TZ + 0.04) for sx in (1, -1)], (0, -1, 0), r=0.014, part=P))
# the barrel: breech ring, chamber, a long tube, a reinforced muzzle with the bore cut into it
C(put(lathe([(-0.30, 0), (-0.30, 0.098), (-0.19, 0.098), (-0.15, 0.08), (1.18, 0.074), (1.20, 0.092), (1.30, 0.092), (1.30, 0.058), (1.20, 0.058), (1.20, 0)], 16, 'Y', (0, 0, TZ)), STEEL, '#a9b1ae', P))
C(put(cyl(0.056, 0.01, (0, 1.205, TZ), 'Y', 12), TRIM, '#0c1011', P))
C(put(box((0.23, 0.15, 0.25), (0, -0.365, TZ), bevel=0.016), STEEL, GUN, P))                            # breech block
C(put(tube([(0.115, -0.37, TZ + 0.06), (0.19, -0.37, TZ + 0.06), (0.19, -0.37, TZ + 0.17)], 0.014, 6, bend=0.03), STEEL, CHROME, P))   # breech lever
C(put(cyl(0.022, 0.05, (0.19, -0.37, TZ + 0.19), 'Z', 8), TRIM, INK, P))
C(put(lathe([(-0.26, 0), (-0.26, 0.036), (0.56, 0.036), (0.58, 0.022), (0.72, 0.022), (0.72, 0)], 10, 'Y', (0, 0, TZ + 0.132)), STEEL, GUN, P))   # recuperator, its rod
C(put(box((0.05, 0.03, 0.09), (0, 0.72, TZ + 0.10), bevel=0.006), STEEL, GUN, P))                       # where the rod meets the barrel band
C(put(cyl(0.082, 0.03, (0, 0.72, TZ), 'Y', 14), STEEL, GUN, P))
# the air flask slung under the barrel, a valve, and the hose to the breech
C(put(lathe([(0.20, 0), (0.22, 0.045), (0.26, 0.068), (0.64, 0.068), (0.68, 0.045), (0.70, 0)], 12, 'Y', (0, 0, TZ - 0.235)), PAINT, CREAM, P))
for y in (0.30, 0.60): C(put(cyl(0.072, 0.03, (0, y, TZ - 0.235), 'Y', 12), TRIM, INK, P))              # the straps that hold it
C(put(cyl(0.022, 0.05, (0, 0.18, TZ - 0.235), 'Y', 8), STEEL, BRASS, P))
C(put(tube([(0, 0.155, TZ - 0.235), (0, 0.06, TZ - 0.26), (0, -0.2, TZ - 0.24), (0, -0.33, TZ - 0.14)], 0.014, 6, bend=0.06), TRIM, INK, P))
# spade grips and a ring sight: where June Bug stands
for sx in (1, -1): C(put(tube([(sx * 0.075, -0.43, TZ - 0.02), (sx * 0.075, -0.50, TZ - 0.02), (sx * 0.075, -0.50, TZ + 0.11)], 0.016, 6, bend=0.03), TRIM, INK, P))
C(put(tube([(-0.075, -0.50, TZ + 0.11), (0.075, -0.50, TZ + 0.11)], 0.012, 6), STEEL, GUN, P))
C(put(tube([(-0.07, -0.34, TZ + 0.12), (-0.07, -0.34, TZ + 0.25)], 0.008, 5), STEEL, GUN, P))
C(put(kit.torus('sight', 0.035, 0.007, (-0.07, -0.34, TZ + 0.285), 'Y', major=10, minor=4), STEEL, GUN, P))
C(put(tube([(-0.07, 0.30, TZ + 0.19), (-0.07, 0.30, TZ + 0.285)], 0.008, 5), STEEL, GUN, P))
# the harpoon in the muzzle: a shaft, a four-bladed barbed head in signal pink, the slip ring its line runs on
C(put(cyl(0.03, 0.72, (0, 1.54, TZ), 'Y', 8), STEEL, STEELC, P))
for o in broadhead(1.74, 1.0, TZ, P): C(o)
C(put(kit.torus('slip', 0.042, 0.012, (0, 1.40, TZ), 'Y', major=10, minor=5), STEEL, GUN, P))
FAIR = (0, 0.40, TZ - 0.34)                                                                             # the fairlead: a roller in a fork under the saddle's nose
C(put(cyl(0.035, 0.09, FAIR, 'X', 10), STEEL, STEELC, P))
for sx in (1, -1): C(put(box((0.016, 0.07, 0.2), (sx * 0.055, 0.40, TZ - 0.26), bevel=0.005), PAINT, HOUSING_D, P))
C(put(tube([(0, 1.40, TZ - 0.05), (0, 1.25, TZ - 0.17), (0, 0.85, TZ - 0.33), (0, 0.44, TZ - 0.375)], 0.011, 5, bend=0.1), STEEL, CABLE, P))   # the line, slack under the barrel
STRUT_TOP = (0.14, 0.50, TZ - 0.15)                                                                     # where the elevating strut takes hold of the saddle
C(put(box((0.06, 0.08, 0.06), (0.125, 0.50, TZ - 0.15), bevel=0.008), PAINT, HOUSING_D, P))

# ---- the rig's gun on the near-side trunnion (one per rig; the game draws the one that rig mounts)
def arm(part):  # the bracket off the trunnion end
    C(put(box((0.10, 0.10, 0.07), (0.345, 0, TZ), bevel=0.01), STEEL, GUN, part))
GX = 0.40
arm('gun_mule')   # a belt-fed machine gun: receiver, perforated jacket, flash hider, the ammunition can and its belt
C(put(box((0.075, 0.46, 0.105), (GX, -0.06, TZ + 0.02), bevel=0.01), STEEL, GUN, 'gun_mule'))
C(put(box((0.08, 0.2, 0.02), (GX, -0.02, TZ + 0.08), bevel=0.006), STEEL, '#4a5456', 'gun_mule'))
C(put(cyl(0.03, 0.48, (GX, 0.41, TZ + 0.025), 'Y', 10), STEEL, '#4a5456', 'gun_mule'))
for y in (0.24, 0.34, 0.44, 0.54): C(put(cyl(0.032, 0.03, (GX, y, TZ + 0.025), 'Y', 10), TRIM, '#0c1011', 'gun_mule'))   # the jacket's vents
C(put(cyl(0.016, 0.16, (GX, 0.72, TZ + 0.025), 'Y', 8), STEEL, GUN, 'gun_mule'))
C(put(cyl(0.026, 0.07, (GX, 0.82, TZ + 0.025), 'Y', 8, r2=0.02), STEEL, GUN, 'gun_mule'))
C(put(box((0.10, 0.20, 0.15), (GX + 0.10, -0.02, TZ - 0.06), bevel=0.012), PAINT, '#5c6b47', 'gun_mule'))
C(put(box((0.11, 0.21, 0.02), (GX + 0.10, -0.02, TZ + 0.02), bevel=0.006), PAINT, '#4b583a', 'gun_mule'))
C(put(box((0.07, 0.05, 0.016), (GX + 0.05, -0.02, TZ + 0.045), rot=(0, 0.25, 0)), STEEL, BRASS, 'gun_mule'))
arm('gun_bulldog')  # a six-barrel rotary gun: the barrel cluster in three clamps, the rotor housing, its motor, the feed chute and a big can
for k in range(6): C(put(cyl(0.012, 0.60, (GX + math.cos(k / 6 * T) * 0.038, 0.40, TZ + 0.02 + math.sin(k / 6 * T) * 0.038), 'Y', 6), STEEL, '#4a5456', 'gun_bulldog'))
for y in (0.22, 0.46, 0.68): C(put(cyl(0.058, 0.022, (GX, y, TZ + 0.02), 'Y', 12), STEEL, GUN, 'gun_bulldog'))
C(put(cyl(0.068, 0.26, (GX, -0.02, TZ + 0.02), 'Y', 12, bevel=0.01), STEEL, GUN, 'gun_bulldog'))
C(put(cyl(0.04, 0.16, (GX, -0.06, TZ + 0.12), 'Y', 10, bevel=0.006), TRIM, INK, 'gun_bulldog'))
C(put(box((0.13, 0.30, 0.20), (GX + 0.16, -0.04, TZ - 0.10), bevel=0.014), PAINT, '#5c6b47', 'gun_bulldog'))
C(put(tube([(GX + 0.16, -0.04, TZ + 0.0), (GX + 0.16, -0.04, TZ + 0.09), (GX + 0.06, -0.04, TZ + 0.10)], 0.034, 4, bend=0.05), STEEL, STEELC, 'gun_bulldog'))
arm('gun_whippet')  # a long-barrelled autocannon, longer than the launcher beside it: receiver, a chromed recoil sleeve, the barrel, a slotted brake, a box magazine
C(put(box((0.09, 0.50, 0.13), (GX, -0.05, TZ + 0.02), bevel=0.012), STEEL, GUN, 'gun_whippet'))
C(put(cyl(0.044, 0.30, (GX, 0.35, TZ + 0.02), 'Y', 10), STEEL, CHROME, 'gun_whippet'))
C(put(cyl(0.026, 1.02, (GX, 1.01, TZ + 0.02), 'Y', 8), STEEL, '#4a5456', 'gun_whippet'))
C(put(box((0.075, 0.13, 0.065), (GX, 1.56, TZ + 0.02), bevel=0.008), STEEL, GUN, 'gun_whippet'))
C(put(box((0.075, 0.17, 0.15), (GX, -0.06, TZ + 0.16), bevel=0.01), PAINT, '#5c6b47', 'gun_whippet'))

# ---- tip the cradle to its elevation, then fit what joins the two halves: the strut, and the line down to the drum
R = Matrix.Translation((0, 0, TZ)) @ Matrix.Rotation(ELEV, 4, 'X') @ Matrix.Translation((0, 0, -TZ))
for o in cradle: o.data.transform(R); o.data.update()
top = R @ Vector(STRUT_TOP); foot = Vector((0.14, 0.33, 0.20)); mid = foot + (top - foot) * 0.58
put(box((0.07, 0.09, 0.07), (0.14, 0.33, 0.185), bevel=0.008), PAINT, HOUSING_D, P)
put(tube([foot, mid], 0.032, 8), TRIM, INK, P); put(tube([mid, top], 0.017, 6), STEEL, CHROME, P)       # the cylinder, its rod
fair = R @ Vector(FAIR)
put(tube([fair + Vector((0, 0.0, -0.036)), Vector((0, DRUM[1] + 0.10, DRUM[2] + WRAP - 0.03))], 0.011, 5), STEEL, CABLE, P)

G = {P: {'ao': [P, 'cable']}, 'cable': {'ao': [P, 'cable']}}
for g in ('gun_mule', 'gun_bulldog', 'gun_whippet'): G[g] = {'ao': [P, g]}
export(args["out"], {"id": "turret", "drum": [-DRUM[0], DRUM[2], DRUM[1]], "wrap": WRAP, "wrapMax": 0.255, "elev": round(ELEV, 4)}, G)
