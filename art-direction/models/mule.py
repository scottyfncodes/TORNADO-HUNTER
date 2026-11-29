# The Mule, modelled: a lifted full-size storm-chase pickup at the game's own dimensions (src/rig.js: L 4.8, W 2.2, wheels r 0.64
# at z +-1.584, track 1.24, body sill at 0.95). Blender axes: x across, y forward, z up. Exported per material class
# (paint, dark, chrome, glass, lamp) plus one wheel, as three.js geometry JSON: positions/normals in three axes (x -> -x, z -> y,
# y -> z), colours sRGB 0..1 (the game converts them to linear). Run: meshcraft run_script with args {out: assets/models/mule.json}. The turret, cradle, light bar, beacon and upgrade parts stay code-built in src/rig.js.
import bpy, bmesh, math, json
from mathutils import Vector

CLS = {}
def mat(name, hexc):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m["hex"] = hexc; m.diffuse_color = (*[int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)], 1); return m
PAINT, DARK, CHROME, GLASS, LAMP = 'paint', 'dark', 'chrome', 'glass', 'lamp'
def put(o, cls, hexc):
    kit.assign(o, mat(f"{cls}_{hexc}", hexc)); o["cls"] = cls; return o

kit.reset()
W, BODY, TRIM, INK, CHR, GL = 2.2, '#c23a2c', '#f3ecd8', '#1b2224', '#c9cdca', '#16262a'
WR, WY, TRACK = 0.64, 1.584, 1.24

def cut(o, cutter):
    mod = o.modifiers.new('cut', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = cutter; mod.solver = 'EXACT'
    kit.apply_modifiers(o)

def arch_cutters():
    cs = []
    for y in (WY, -WY):
        c = kit.cylinder('arch', WR + 0.16, W + 1.0, (0, y, WR), axis='X', verts=40); cs.append(c)
    return cs

# ---- cab and hood: one sculpted shell, smooth bevelled panels
cab = kit.prism('cab', [(-0.55, 0.93), (-0.55, 2.36), (-0.42, 2.42), (0.42, 2.44), (0.52, 2.38), (1.08, 1.88), (2.2, 1.79), (2.38, 1.72), (2.44, 1.55), (2.44, 1.04), (2.32, 0.93)], W, axis='X')
cs = arch_cutters(); cut(cab, cs[0])
for c in cs: bpy.data.objects.remove(c)
kit.apply_bevel(cab, 0.07, 3, 35); put(cab, PAINT, BODY)
# a slight tumblehome: the glasshouse leans in above the belt line
def lean(v):
    if v.z > 1.9: v.x *= 1 - (v.z - 1.9) * 0.16
    return v
kit.deform(cab, lean)

# ---- bed: walls, tailgate, floor, rail caps, cut for the rear wheels
walls = []
for sx in (1, -1):
    walls.append(kit.box('bedwall', (0.1, 1.84, 0.8), (sx * (W / 2 - 0.05), -1.5, 1.33)))
tail = kit.box('tailgate', (W, 0.1, 0.8), (0, -2.37, 1.33))
rc = arch_cutters()
for w_ in walls: cut(w_, rc[1]) # each wall cut on its own: a boolean on the joined, separate walls lost them
[bpy.data.objects.remove(c) for c in rc]
for o in walls + [tail]: kit.apply_bevel(o, 0.035, 2, 35); put(o, PAINT, BODY)
floor = put(kit.box('bedfloor', (W - 0.2, 1.84, 0.06), (0, -1.5, 1.0)), DARK, '#2a2f30')
for sx in (1, -1): put(kit.box('railcap', (0.16, 1.86, 0.05), (sx * (W / 2 - 0.05), -1.5, 1.755), bevel=0.015), DARK, INK)
put(kit.box('tailcap', (W, 0.14, 0.05), (0, -2.37, 1.755), bevel=0.015), DARK, INK)
# a cream pinstripe down the flanks at the belt line, and dark lower cladding
for sx in (1, -1):
    put(kit.box('stripe', (0.012, 4.55, 0.07), (sx * (W / 2 + 0.006), -0.05, 1.62)), PAINT, TRIM)
    put(kit.box('rocker', (0.05, 4.7, 0.16), (sx * (W / 2 - 0.005), -0.02, 1.02), bevel=0.02), DARK, '#22292b')

# ---- fender flares: dark arcs round each arch
def flare(y, sx):
    bm = bmesh.new(); R0, R1, n = WR + 0.14, WR + 0.26, 20; th = 0.12
    ring = []
    for i in range(n + 1):
        a = math.pi * (0.02 + 0.96 * i / n)
        ring.append([bm.verts.new((sx * (W / 2 + dx), y + math.cos(a) * r, WR + math.sin(a) * r)) for r in (R0, R1) for dx in (-0.02, th)])
    for i in range(n):
        A, B = ring[i], ring[i + 1]
        bm.faces.new((A[0], A[1], B[1], B[0])); bm.faces.new((A[2], B[2], B[3], A[3]))
        bm.faces.new((A[1], A[3], B[3], B[1])); bm.faces.new((A[0], B[0], B[2], A[2]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('flare'); bm.to_mesh(me); o = bpy.data.objects.new('flare', me); bpy.context.collection.objects.link(o)
    return put(o, DARK, '#202628')
for y in (WY, -WY):
    for sx in (1, -1): flare(y, sx)

# ---- glass: windscreen, side windows (front and rear door), rear window
def pane(name, pts):
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in pts]; bm.faces.new(vs)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.02; kit.apply_modifiers(o); return put(o, GLASS, GL)
def side_x(z): return W / 2 * (1 - max(0, z - 1.9) * 0.16) + 0.012
for sx in (1, -1):
    pane('wf', [(sx * side_x(1.98), 0.08, 1.98), (sx * side_x(1.98), 0.92, 1.98), (sx * side_x(2.32), 0.48, 2.32), (sx * side_x(2.34), 0.08, 2.34)])
    pane('wr', [(sx * side_x(1.98), -0.46, 1.98), (sx * side_x(1.98), -0.04, 1.98), (sx * side_x(2.34), -0.04, 2.34), (sx * side_x(2.32), -0.44, 2.32)])
    put(kit.box('bpillar', (0.02, 0.1, 0.42), (sx * side_x(2.15), 0.02, 2.15)), DARK, INK)
    for y in (1.04, 0.02, -0.53): put(kit.box('seam', (0.012, 0.012, 0.82), (sx * (W / 2 + 0.004), y, 1.42)), DARK, '#111515')
    for y in (0.12, -0.42): put(kit.box('handle', (0.03, 0.16, 0.04), (sx * (W / 2 + 0.02), y, 1.72), bevel=0.01), CHROME, CHR)
    put(kit.box('mirror', (0.12, 0.08, 0.2), (sx * (W / 2 + 0.12), 1.0, 1.98), bevel=0.02), DARK, INK)
    put(kit.box('mirrorarm', (0.14, 0.03, 0.03), (sx * (W / 2 + 0.05), 1.0, 1.92)), DARK, INK)
    put(kit.box('step', (0.22, 1.7, 0.05), (sx * (W / 2 + 0.1), 0.25, 0.84), bevel=0.015), DARK, '#2b3335')
pane('wind', [(-0.86, 0.56, 2.36), (0.86, 0.56, 2.36), (0.92, 1.06, 1.92), (-0.92, 1.06, 1.92)])
pane('back', [(-0.78, -0.565, 1.96), (0.78, -0.565, 1.96), (0.74, -0.565, 2.3), (-0.74, -0.565, 2.3)])

# ---- the face: grille, headlamps, bumpers, skid plate; the tail: lamps, bumper, plate
put(kit.box('grille', (1.36, 0.06, 0.42), (0, 2.44, 1.33), bevel=0.02), DARK, '#121617')
for z in (1.2, 1.3, 1.4, 1.5): put(kit.box('bar', (1.3, 0.04, 0.03), (0, 2.475, z)), CHROME, CHR)
for sx in (1, -1):
    put(kit.box('headbezel', (0.36, 0.06, 0.26), (sx * 0.84, 2.44, 1.38), bevel=0.02), CHROME, CHR)
    put(kit.box('headlamp', (0.3, 0.04, 0.2), (sx * 0.84, 2.475, 1.38), bevel=0.015), LAMP, '#fff6d6')
    put(kit.box('indic', (0.16, 0.04, 0.08), (sx * 0.84, 2.47, 1.2)), LAMP, '#ffb14a')
    put(kit.box('taillamp', (0.12, 0.05, 0.42), (sx * 0.95, -2.43, 1.42), bevel=0.015), LAMP, '#ff3f8e')
put(kit.box('fbumper', (2.2, 0.26, 0.22), (0, 2.56, 0.98), bevel=0.05), CHROME, CHR)
put(kit.box('skid', (1.4, 0.5, 0.06), (0, 2.25, 0.8)), DARK, INK)
put(kit.box('rbumper', (2.18, 0.22, 0.2), (0, -2.5, 0.98), bevel=0.05), CHROME, CHR)
put(kit.box('plate', (0.44, 0.02, 0.2), (0, -2.43, 1.2), bevel=0.008), PAINT, TRIM)
put(kit.box('frame', (1.5, 4.6, 0.24), (0, 0, 0.78)), DARK, INK)
for y in (WY, -WY): put(kit.cylinder('axle', 0.09, TRACK * 2 - 0.4, (0, y, WR), axis='X', verts=10), DARK, '#2b3335')
put(kit.cylinder('exhaust', 0.06, 0.4, (0.55, -2.55, 0.86), axis='Y', verts=12), CHROME, CHR)

# ---- the wheel (axis along x, centred): a rounded tyre with tread blocks, a dished six-spoke rim
wparts = []
ty = kit.cylinder('tyre', WR, 0.54, (0, 0, 0), axis='X', verts=40, bevel=0.11, segs=4); shade_t = put(ty, DARK, '#15191a'); wparts.append(ty)
for i in range(48): # an all-terrain tread: staggered blocks, shallow, not paddles
    a = i / 48 * math.tau
    for off in (-0.12, 0.12):
        b = kit.box('lug', (0.17, 0.075, 0.03), (off + (0.025 if i % 2 else -0.025), math.cos(a) * (WR - 0.004), math.sin(a) * (WR - 0.004)))
        b.rotation_euler = (a + math.pi / 2, 0, 0); bpy.context.view_layer.update(); kit.apply_modifiers(b)
        b.data.transform(b.matrix_basis); b.matrix_basis.identity(); put(b, DARK, '#1e2426'); wparts.append(b)
rim = put(kit.cylinder('rim', 0.4, 0.5, (0, 0, 0), axis='X', verts=32, bevel=0.03), CHROME, '#b8bcb8'); wparts.append(rim)
for sx in (1, -1):
    wparts.append(put(kit.cylinder('dish', 0.32, 0.04, (sx * 0.27, 0, 0), axis='X', verts=24), DARK, '#2b3335'))
    wparts.append(put(kit.cylinder('hub', 0.11, 0.08, (sx * 0.29, 0, 0), axis='X', verts=16, bevel=0.01), CHROME, CHR))
    for k in range(6):
        a = k / 6 * math.tau; s = kit.box('spoke', (0.05, 0.06, 0.3), (sx * 0.285, 0, 0))
        s.data.transform(__import__('mathutils').Matrix.Translation((0, 0, 0.17))); s.data.transform(__import__('mathutils').Matrix.Rotation(a, 4, 'X'))
        wparts.append(put(s, CHROME, CHR))

# ---- export: per class, three axes, smooth shading split at hard edges
def geom(objs, smooth=35):
    P, N, C = [], [], []
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        for p in o.data.polygons: p.use_smooth = True
        try: o.data.set_sharp_from_angle(angle=math.radians(smooth))
        except Exception: pass
        me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles()
        try: me.calc_normals_split()
        except Exception: pass
        hexc = o.active_material["hex"]; col = [int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        mw = o.matrix_world; rot = mw.to_3x3()
        for t in me.loop_triangles:
            for li, vi in zip(t.loops, t.vertices):
                v = mw @ me.vertices[vi].co; n = (rot @ me.loops[li].normal).normalized()
                P += [round(-v.x, 4), round(v.z, 4), round(v.y, 4)]; N += [round(-n.x, 3), round(n.z, 3), round(n.y, 3)]; C += [round(c, 3) for c in col]
        o.evaluated_get(dg).to_mesh_clear()
    return {"p": P, "n": N, "c": C}

out = {}
wset = set(o.name for o in wparts)
for cls in (PAINT, DARK, CHROME, GLASS, LAMP):
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.get("cls") == cls and o.name not in wset]
    out[cls] = geom(objs)
out["wheel_tyre"] = geom([o for o in wparts if o.get("cls") == DARK])
out["wheel_rim"] = geom([o for o in wparts if o.get("cls") == CHROME])
tris = {k: len(v["p"]) // 9 for k, v in out.items()}
json.dump(out, open(args["out"], "w"), separators=(",", ":"))
print("TRIS", tris, sum(tris.values()))
