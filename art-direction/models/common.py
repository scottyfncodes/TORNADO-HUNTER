# The vehicle kit: everything the modelled vehicles share, so that the next one starts from the standard and not from a copy
# of the last one. Each vehicle script (mule.py, bulldog.py, turret.py) pulls this in with
#     exec(open(os.path.join(os.path.dirname(__file__), 'common.py')).read())
# and runs under meshcraft run_script (globals: bpy, kit, args). art-direction/models/STANDARDS.md is the prose.
#
# Axes while modelling (Blender): x across, y forward, z up, metres, the vehicle standing on z = 0, centred on x = 0, y = 0.
# The export turns that into the game's (three.js: y up, z forward): x -> -x, z -> y, y -> z.
#
# Material classes (what a surface IS, not what colour it is). The game owns the shaders (src/rig.js); a model only says:
#   paint   body colour: satin automotive paint, takes mud and occlusion
#   trim    everything matt and dark: rubber, plastic, bed liner, underbody, canvas, webbing
#   steel   bare or plated metal: chrome, galvanised, brushed, machined (colour says which: pale = bright, dark = gunmetal)
#   glass   opaque, mirror-dark: cabs have no interiors
#   lamp    a lens that is lit: drawn unshaded at full colour
import bpy, bmesh, math, json, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

PAINT, TRIM, STEEL, GLASS, LAMP = 'paint', 'trim', 'steel', 'glass', 'lamp'
# the shared palette (sRGB). A vehicle adds its own body and trim colours; these are the same on every vehicle
INK, RUBBER, TREAD, LINER, FRAME = '#1b2224', '#15191a', '#1e2426', '#2a2f30', '#232a2c'   # darks: trim, tyre, tread face, bed liner, chassis
CHROME, STEELC, GUN, GALV = '#c9cdca', '#8d9896', '#3d4648', '#a5aeab'                    # metals: bright, brushed, gunmetal, galvanised
GLASSC, CREAM, HAZ, AMBER, SIGNAL = '#1a2c31', '#f3ecd8', '#e8b21c', '#ffc531', '#ff3f8e' # glass, cream, hazard yellow, lamp amber, the game's signal pink
HEAD, TAIL, MARKER, CABLE, BRASS = '#fff6d6', '#ff3f8e', '#ffb14a', '#b9b39f', '#b08d3c'  # lenses; wire rope; brass
T = math.tau

def hexrgb(h): return [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
def _mat(hexc):
    m = bpy.data.materials.get(hexc) or bpy.data.materials.new(hexc)
    m.diffuse_color = (*hexrgb(hexc), 1); return m
def put(o, cls, hexc, part='body'):
    """Say what an object is made of (class), its colour, and which exported part it belongs to."""
    kit.assign(o, _mat(hexc)); o["cls"] = cls; o["hex"] = hexc; o["part"] = part; return o
def new_obj(name, bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

# ---- primitives
def box(size, loc, bevel=0.0, segs=1, rot=None, pivot=None, name='box'):
    o = kit.box(name, size, loc, bevel=bevel, segs=segs)
    if rot: turn(o, rot, pivot if pivot is not None else loc)
    return o
def cyl(r, depth, loc, axis='Z', verts=12, bevel=0.0, r2=None, rot=None, pivot=None, name='cyl'):
    o = kit.cylinder(name, r, depth, loc, axis=axis, verts=verts, bevel=bevel, segs=1, r2=r2)
    if rot: turn(o, rot, pivot if pivot is not None else loc)
    return o
def turn(o, rot, pivot=(0, 0, 0)):
    """Rotate the mesh itself (not the object) by Euler `rot` (radians, XYZ) about `pivot`."""
    from mathutils import Euler
    p = Vector(pivot); o.data.transform(Matrix.Translation(p) @ Euler(rot, 'XYZ').to_matrix().to_4x4() @ Matrix.Translation(-p)); o.data.update(); return o
def move(o, d): o.data.transform(Matrix.Translation(d)); return o
def prism(outline, depth, axis='X', loc=(0, 0, 0), bevel=0.0, segs=1, name='prism'):
    """A flat outline extruded: axis X takes (y, z) points, Y takes (x, z), Z takes (x, y)."""
    o = kit.prism(name, outline, depth, loc=loc, axis=axis)
    if bevel: kit.apply_bevel(o, bevel, segs, 35)
    return o
def lathe(profile, segs=24, axis='X', loc=(0, 0, 0), name='lathe', closed=True):
    """Spin a profile [(along, radius), ...] round an axis. Ends at radius 0 close themselves; `closed` caps open ends."""
    bm = bmesh.new(); rings = []
    for a, r in profile:
        if r <= 1e-6: rings.append([bm.verts.new((a, 0, 0))])
        else: rings.append([bm.verts.new((a, math.cos(i / segs * T) * r, math.sin(i / segs * T) * r)) for i in range(segs)])
    for A, B in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            if len(A) == 1 and len(B) == 1: continue
            if len(A) == 1: bm.faces.new((A[0], B[i], B[j]))
            elif len(B) == 1: bm.faces.new((A[i], B[0], A[j]))
            else: bm.faces.new((A[i], B[i], B[j], A[j]))
    if closed:
        for R in (rings[0], rings[-1]):
            if len(R) > 1: bm.faces.new(R)
    rot = {'X': Matrix(), 'Y': Matrix.Rotation(math.pi / 2, 4, 'Z'), 'Z': Matrix.Rotation(-math.pi / 2, 4, 'Y')}[axis]
    bmesh.ops.transform(bm, matrix=Matrix.Translation(loc) @ rot, verts=bm.verts)
    return new_obj(name, bm)
def tube(pts, r, sides=6, name='tube', caps=True, bend=0.0, bsegs=3):
    """A round bar through the points. `bend` rounds each corner with that radius (tube work is bent, not mitred)."""
    P = [Vector(p) for p in pts]
    if bend > 0 and len(P) > 2:
        Q = [P[0]]
        for a, b, c in zip(P, P[1:], P[2:]):
            u, v = (a - b), (c - b); d = min(bend, u.length * 0.45, v.length * 0.45); p0, p1 = b + u.normalized() * d, b + v.normalized() * d
            for k in range(bsegs + 1):
                t = k / bsegs; Q.append((1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p1)
        Q.append(P[-1]); P = Q
    bm = bmesh.new(); rings = []; up = None
    for i, p in enumerate(P):
        d = ((P[i + 1] - p) if i == 0 else (p - P[i - 1]) if i == len(P) - 1 else (P[i + 1] - P[i - 1])).normalized()
        if up is None: up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        s = d.cross(up).normalized(); up = s.cross(d).normalized()                       # carry the frame along: no twist at the bends
        rings.append([bm.verts.new(p + (s * math.cos(k / sides * T) + up * math.sin(k / sides * T)) * r) for k in range(sides)])
    for A, B in zip(rings, rings[1:]):
        for k in range(sides): bm.faces.new((A[k], A[(k + 1) % sides], B[(k + 1) % sides], B[k]))
    if caps: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    return new_obj(name, bm)
def quad(pts, thick=0.0, name='panel'):
    """One flat face through the points (any polygon), thickened along its normal if asked: sheet, glass, a plate."""
    bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); o = new_obj(name, bm)
    if thick:
        s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; s.offset = 0; kit.apply_modifiers(o)
    return o
def cut(o, cutter, keep=False):
    m = o.modifiers.new('cut', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = cutter; m.solver = 'EXACT'; kit.apply_modifiers(o)
    if not keep: bpy.data.objects.remove(cutter)
    return o
def slice_grid(o, xs=(), ys=(), zs=()):
    """Cut edge loops through a mesh at the given planes, so a flat-sided extrusion has the vertices a deformation needs."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for vals, n in ((xs, (1, 0, 0)), (ys, (0, 1, 0)), (zs, (0, 0, 1))):
        for v in vals:
            g = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=g, plane_co=Vector(n) * v, plane_no=n, dist=1e-5)
    bm.to_mesh(o.data); bm.free(); o.data.update(); return o
def bevel(o, w, segs=2, angle=35): kit.apply_bevel(o, w, segs, angle); return o
def frange(a, b, n): return [a + (b - a) * i / (n - 1) for i in range(n)]

# ---- details that say "somebody built this"
def bolts(pts, normal, r=0.022, h=0.014, cls=STEEL, hexc=GUN, part='body', sides=6):
    """Bolt heads at the points, standing `h` proud along `normal`. One mesh for the lot."""
    n = Vector(normal).normalized(); a = n.orthogonal().normalized(); b = n.cross(a); bm = bmesh.new()
    for p in pts:
        p = Vector(p); lo = [bm.verts.new(p + (a * math.cos(k / sides * T) + b * math.sin(k / sides * T)) * r) for k in range(sides)]
        hi = [bm.verts.new(v.co + n * h) for v in lo]
        for k in range(sides): bm.faces.new((lo[k], lo[(k + 1) % sides], hi[(k + 1) % sides], hi[k]))
        bm.faces.new(hi)
    return put(new_obj('bolts', bm), cls, hexc, part)
def row(a, b, n): a, b = Vector(a), Vector(b); return [a + (b - a) * (i / (n - 1) if n > 1 else 0.5) for i in range(n)]
def ring(c, r, n, axis='X', phase=0.0):
    c = Vector(c); out = []
    for i in range(n):
        u, v = math.cos(phase + i / n * T) * r, math.sin(phase + i / n * T) * r
        out.append(c + Vector({'X': (0, u, v), 'Y': (u, 0, v), 'Z': (u, v, 0)}[axis]))
    return out

# ---- the wheel: a tyre with a real section and a block tread, built on the axle (axis x, outer face toward +x)
def tyre(R, W, rim_r, lugs=20, lug_h=0.028, part='wheel', chunky=False, lite=False):
    """Carcass: bead, bulged sidewall, shoulder, crown. Tread: staggered centre blocks and shoulder blocks that wrap onto the
    sidewall, so the silhouette is knobbly without being a paddle wheel. chunky: fewer, deeper, wider-spaced (mud terrain).
    lite: for a vehicle seen from 20 m and never closer (the convoy): a coarser carcass, no sidewall band. Returns the objects."""
    h = W / 2; c = R - lug_h; segs = 16 if lite else 28
    prof = [(-h * 0.80, rim_r - 0.012), (-h * 0.92, rim_r + 0.03), (-h * 1.0, rim_r + (c - rim_r) * 0.45), (-h * 0.97, c - 0.06), (-h * 0.82, c - 0.008), (0, c),
            (h * 0.82, c - 0.008), (h * 0.97, c - 0.06), (h * 1.0, rim_r + (c - rim_r) * 0.45), (h * 0.92, rim_r + 0.03), (h * 0.80, rim_r - 0.012)]
    parts = [put(lathe(prof[1:-1] if lite else prof, segs, closed=False, name='carcass'), TRIM, RUBBER, part)]
    for sx in (() if lite else (1, -1)):  # a raised band on the sidewall, where the lettering would be
        parts.append(put(lathe([(sx * h * 1.0, rim_r + (c - rim_r) * 0.30), (sx * (h + 0.008), rim_r + (c - rim_r) * 0.36), (sx * (h + 0.008), rim_r + (c - rim_r) * 0.60), (sx * h * 1.0, rim_r + (c - rim_r) * 0.66)], 28, closed=False, name='band'), TRIM, TREAD, part))
    gap = 0.42 if chunky else 0.3; arc = T / lugs * R * (1 - gap)
    for i in range(lugs):
        a = i / lugs * T
        for sx in (1, -1):
            off = (0.5 if sx > 0 else 0) * T / lugs
            b = box((h * 0.62, arc, lug_h * 2), (sx * h * 0.36, 0, R - lug_h), rot=(0, 0, sx * (0.22 if chunky else 0.12)), name='lug'); turn(b, (a + off, 0, 0)); parts.append(put(b, TRIM, TREAD, part))
            s = box((h * 0.36, arc * 0.8, lug_h * 2.4), (sx * h * 0.86, 0, R - lug_h * 1.9), rot=(0, -sx * 0.62, 0), name='shoulder'); turn(s, (a + off + T / lugs * 0.5, 0, 0)); parts.append(put(s, TRIM, TREAD, part))
    return parts

def stamp(objs, loc, flip=False, part='body', rot=None):
    """Copies of a built part (a wheel, say) set down somewhere else: turned about z if `flip` (the other side of the vehicle),
    or by Euler `rot` (a spare lying on a rack)."""
    from mathutils import Euler
    out = []; M = Matrix.Translation(loc) @ (Euler(rot, 'XYZ').to_matrix().to_4x4() if rot else Matrix.Rotation(math.pi, 4, 'Z') if flip else Matrix())
    for o in objs:
        c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); c.data.transform(M); c["part"] = part; out.append(c)
    return out
def scrap(objs):
    for o in objs: bpy.data.objects.remove(o)

# ---- the harpoon's head: four barbed blades in signal pink. One shape on every launcher, at whatever size
def broadhead(y0, s=1.0, z=0.0, part='body'):
    """Its socket at (0, y0, z), pointing along +y; `s` times the size of the turret's. Returns the two blades."""
    pts = [(0, 0.42), (0.105, 0.13), (0.19, -0.04), (0.07, 0.06), (0.032, 0.06), (0.032, 0), (-0.032, 0), (-0.032, 0.06), (-0.07, 0.06), (-0.19, -0.04), (-0.105, 0.13)]
    return [put(turn(prism([(x * s, y0 + y * s) for x, y in pts], 0.034 * s, 'Z', (0, 0, z), bevel=0.008 * s), (0, a, 0), (0, 0, z)), PAINT, SIGNAL, part) for a in (0, math.pi / 2)]

# ---- baked occlusion: how much of the sky each corner can see, cast against the model itself
_DIRS = []
def _dirs(n=40):
    if not _DIRS:
        for i in range(n):  # a cosine-weighted hemisphere on a golden-angle spiral: the same rays every run
            u = (i + 0.5) / n; r = math.sqrt(u); th = i * 2.399963; _DIRS.append((r * math.cos(th), r * math.sin(th), math.sqrt(1 - u)))
    return _DIRS
def _tris(objs):
    V, F = [], []; dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); base = len(V); mw = o.matrix_world
        V += [mw @ v.co for v in me.vertices]; F += [tuple(base + i for i in t.vertices) for t in me.loop_triangles]; o.evaluated_get(dg).to_mesh_clear()
    return V, F
def occlusion(objs, occluders, reach=0.9):
    """{(object name, loop index): 0..1} for every corner of every object: 1 open sky, 0 buried. Rays that hit within
    `reach` count, nearer hits more."""
    V, F = _tris(occluders); tree = BVHTree.FromPolygons(V, F, all_triangles=True, epsilon=0.0); cache, out = {}, {}
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        me = o.evaluated_get(dg).to_mesh(); mw = o.matrix_world; rot = mw.to_3x3()
        for li, lp in enumerate(me.loops):
            p = mw @ me.vertices[lp.vertex_index].co; n = (rot @ lp.normal).normalized(); key = (round(p.x, 3), round(p.y, 3), round(p.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key not in cache:
                a = n.orthogonal().normalized(); b = n.cross(a); o0 = p + n * 0.012; hit = 0.0
                for dx, dy, dz in _dirs():
                    d = a * dx + b * dy + n * dz; h = tree.ray_cast(o0, d, reach)
                    if h[0] is not None: hit += 1 - 0.6 * (h[3] / reach)
                cache[key] = max(0.0, 1 - hit / len(_dirs()) * 1.25)
            out[(o.name, li)] = cache[key]
        o.evaluated_get(dg).to_mesh_clear()
    return out

# ---- export: assets/models/<id>.json, format 2
# {"v": 2, "meta": {...}, "pal": ["#rrggbb", ...], "parts": {"<part>_<class>": {"p": mm, "c": palette index, "a": occlusion x100, "i": triangles}}}
# Normals are not written: two corners share a vertex in the file only where they shared a normal here, so the game gets the
# same smoothing back by averaging over each vertex (src/rig.js readModel), and the file is a third smaller for it.
# Indexed and in integers: a third of format 1's bytes per triangle. The game expands it (src/rig.js readModel).
def export(path, meta, groups, smooth=35):
    """groups: {part: {'ao': occluder part names or None for no bake}}. Every object tagged with put() is written under
    '<part>_<class>'; 'body' parts are written under the bare class name."""
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.get("cls")]
    for o in objs:
        for p in o.data.polygons: p.use_smooth = True
        try: o.data.set_sharp_from_angle(angle=math.radians(smooth))
        except Exception: pass
    pal, parts, tris, heavy = [], {}, {}, []
    dg = bpy.context.evaluated_depsgraph_get()
    for part, g in groups.items():
        mine = [o for o in objs if o["part"] == part]
        if not mine: continue
        occ = [o for o in objs if o["part"] in g.get('ao', [part])] + list(g.get('extra', []))
        ao = occlusion([o for o in mine if o["cls"] not in (GLASS, LAMP)], occ, g.get('reach', 0.9)) if g.get('ao', True) is not None else {}
        for o in mine:
            key = o["cls"] if part == 'body' else f'{part}_{o["cls"]}'; D = parts.setdefault(key, {"p": [], "c": [], "a": [], "i": [], "_k": {}})
            if o["hex"] not in pal: pal.append(o["hex"])
            ci = pal.index(o["hex"]); me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); mw = o.matrix_world; rot = mw.to_3x3()
            for t in me.loop_triangles:
                for li, vi in zip(t.loops, t.vertices):
                    v = mw @ me.vertices[vi].co; n = (rot @ me.loops[li].normal).normalized(); a = round(ao.get((o.name, li), 1.0) * 20) * 5   # (occlusion in steps of 5: nobody can see finer, and the file packs a sixth smaller)
                    k = (round(-v.x * 1000), round(v.z * 1000), round(v.y * 1000), round(-n.x * 100), round(n.z * 100), round(n.y * 100), ci, a)
                    idx = D["_k"].get(k)
                    if idx is None:
                        idx = D["_k"][k] = len(D["c"]); D["p"] += k[0:3]; D["c"].append(ci); D["a"].append(a)
                    D["i"].append(idx)
            heavy.append((len(me.loop_triangles), key, o.name)); o.evaluated_get(dg).to_mesh_clear()
    for k, D in parts.items(): del D["_k"]; tris[k] = len(D["i"]) // 3
    if args.get("report"): print("HEAVIEST", sorted(heavy, reverse=True)[:int(args["report"])])
    json.dump({"v": 2, "meta": meta, "pal": pal, "parts": parts}, open(path, "w"), separators=(",", ":"))
    print("TRIS", json.dumps(tris), "TOTAL", sum(tris.values()), "KB", os.path.getsize(path) // 1024)
    for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o)   # (the run reports what is left in the scene: nothing is)
    return tris
