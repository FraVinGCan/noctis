# Straps: StrapTop (with buckle) and StrapBottom (perforated, rounded tip).
# The Simple Deform Bend is added here but applied in 07_uv_textures.py,
# after the UVs are written on the straight strap.
# The buckle is built here as a separate object 'Buckle', already placed at
# the bent tip of StrapTop; 07 joins it into StrapTop after the Bend is
# applied (Steel in StrapTop's second material slot).
import bpy, bmesh, math
from mathutils import Matrix, Vector

COL = bpy.context.scene.collection


def mesh_obj(name, bm, mats):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    COL.objects.link(o)
    for m in mats:
        me.materials.append(bpy.data.materials[m])
    return o


def origin_to(o, centre):
    centre = Vector(centre)
    delta = centre - o.location
    o.data.transform(Matrix.Translation(-delta))
    o.location = centre


def apply_mods(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data
    name = old.name
    o.modifiers.clear()
    o.data = me
    bpy.data.meshes.remove(old)
    me.name = name


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def drop_empty_slots(o):
    """Boolean with a material-less cutter leaves an unused empty slot."""
    used = {p.material_index for p in o.data.polygons}
    for i in reversed(range(len(o.data.materials))):
        if o.data.materials[i] is None and i not in used:
            o.data.materials.pop(index=i)


# Re-run safety: remove this script's objects if they already exist.
for n in ('StrapTop', 'StrapBottom', 'StrapTopBend', 'StrapBottomBend', 'StrapHoles', 'Buckle'):
    if n in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
for me in list(bpy.data.meshes):
    if me.users == 0:
        bpy.data.meshes.remove(me)

A_STRAP = -0.10                   # strap centre on the watch axis (Blender Y = +0.10)
HALF_W = 1.0                      # strap width 2.0
Y_FRONT, Y_BACK = -A_STRAP - 0.16, -A_STRAP + 0.16    # thickness 0.32
START = 2.00                      # lug end of the strap (between the lugs)
TIP_R = 1.0                       # rounded tip radius (= half width)


def strap_bm(length, sign, round_tip, cuts=40, tip_steps=12):
    """Strap lofted along its length: stations every length/41 (40 cuts),
    plus a semicircular tip of radius 1.0 when round_tip is set."""
    straight = length - (TIP_R if round_tip else 0.0)
    stations = [(straight * i / (cuts + 1), HALF_W) for i in range(cuts + 2)]
    if round_tip:
        for k in range(1, tip_steps + 1):
            ang = (math.pi / 2) * k / tip_steps
            stations.append((straight + TIP_R * math.sin(ang), HALF_W * math.cos(ang)))
    bm = bmesh.new()
    rows = []
    for s, w in stations:
        z = sign * (START + s)
        if w < 1e-6:                                  # pointed end: one vertex per face side
            f = bm.verts.new((0, Y_FRONT, z))
            b = bm.verts.new((0, Y_BACK, z))
            rows.append((f, f, b, b))
        else:
            rows.append((bm.verts.new((-w, Y_FRONT, z)), bm.verts.new((w, Y_FRONT, z)),
                         bm.verts.new((-w, Y_BACK, z)), bm.verts.new((w, Y_BACK, z))))

    def face(vs):
        out = []
        for v in vs:
            if v not in out:
                out.append(v)
        if len(out) >= 3:
            bm.faces.new(out)

    for (lf0, rf0, lb0, rb0), (lf1, rf1, lb1, rb1) in zip(rows, rows[1:]):
        face((lf0, rf0, rf1, lf1))       # front
        face((lb0, lb1, rb1, rb0))       # back
        face((lf0, lf1, lb1, lb0))       # left wall
        face((rf0, rb0, rb1, rf1))       # right wall
    lf, rf, lb, rb = rows[0]
    face((lf, lb, rb, rf))               # lug-end cap
    lf, rf, lb, rb = rows[-1]
    if lf is not rf:
        face((lf, rf, rb, lb))           # square free-end cap
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return bm


def strap(name, length, sign, bend_deg, round_tip=False, holes=()):
    """Width 2.0 × thickness 0.32 (a) × length, starting at z = sign·2.00,
    a -0.10, Bevel 0.05; optional through-holes; Bend added (not applied)."""
    z0 = sign * START
    o = mesh_obj(name, strap_bm(length, sign, round_tip), ['Leather'])
    origin_to(o, (0, -A_STRAP, 0))
    bev = o.modifiers.new('Bevel', 'BEVEL')
    bev.width = 0.05
    bev.limit_method = 'ANGLE'
    apply_mods(o)
    if holes:
        bm = bmesh.new()
        for z in holes:
            bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24, radius1=0.06,
                                  radius2=0.06, depth=1.0,
                                  matrix=Matrix.Translation((0, -A_STRAP, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
        cutter = mesh_obj('StrapHoles', bm, [])
        boo = o.modifiers.new('Holes', 'BOOLEAN')
        boo.operation = 'DIFFERENCE'
        boo.object = cutter
        apply_mods(o)
        bpy.data.objects.remove(cutter, do_unlink=True)
        drop_empty_slots(o)
    # Simple Deform Bend about X, centred at the lug end of the strap.
    pivot = bpy.data.objects.new(name + 'Bend', None)
    COL.objects.link(pivot)
    pivot.location = (0, -A_STRAP, z0)
    sd = o.modifiers.new('Bend', 'SIMPLE_DEFORM')
    sd.deform_method = 'BEND'
    sd.deform_axis = 'X'
    sd.angle = math.radians(bend_deg)
    sd.origin = pivot
    return o


# Bend +100° about X (Blender's Simple Deform sign convention) curls both
# straps behind the watch (toward −a); −100° would curl them in front of the dial.
top = strap('StrapTop', 7.5, +1, +100)
bottom = strap('StrapBottom', 9.0, -1, +100, round_tip=True,
               holes=[-(START + 3.5 + 0.6 * k) for k in range(6)])


# ── Buckle (Steel): rounded-rectangle frame + prong at the free end of StrapTop,
#   placed in the bent strap's tip frame (read from the evaluated Bend).
def tip_frame(o, z_end):
    base = [v.co.copy() for v in o.data.vertices]
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    bent = [o.matrix_world @ v.co for v in me.vertices]
    ev.to_mesh_clear()
    loc_end = z_end - o.location.z
    tip = [bent[i] for i, c in enumerate(base) if c.z > loc_end - 0.06]
    prev = [bent[i] for i, c in enumerate(base) if loc_end - 0.6 < c.z < loc_end - 0.4]
    near = [i for i, c in enumerate(base) if c.z > loc_end - 0.6]
    front = [bent[i] for i in near if base[i].y + o.location.y < Y_FRONT + 0.01]
    back = [bent[i] for i in near if base[i].y + o.location.y > Y_BACK - 0.01]
    mean = lambda ps: sum(ps, Vector()) / len(ps)
    c = mean(tip)
    t = (c - mean(prev)).normalized()                 # along the strap, outward
    n = (mean(back) - mean(front)).normalized()       # front (outer) → back (wrist side)
    x = Vector((1, 0, 0))
    n = (n - n.dot(t) * t).normalized()
    return c, x, t, n


def rounded_rect(hx, s0, s1, r, seg):
    """Centre-line of a rounded rectangle in local (x, s), counter-clockwise."""
    pts = []
    corners = ((hx - r, s1 - r, 0.0), (-hx + r, s1 - r, 90.0),
               (-hx + r, s0 + r, 180.0), (hx - r, s0 + r, 270.0))
    for cx, cs, a0 in corners:
        for k in range(seg + 1):
            a = math.radians(a0 + 90.0 * k / seg)
            pts.append((cx + r * math.cos(a), cs + r * math.sin(a)))
    return pts


c, X, T, N = tip_frame(top, START + 7.5)
to_world = lambda lx, ls, lh: c + X * lx + T * ls + N * lh

bm = bmesh.new()
# Frame: tube swept along a rounded rectangle, near bar touching the strap tip.
path = rounded_rect(1.10, 0.06, 1.06, 0.20, 6)
ring_n = 8
rings = []
for i, (px, ps) in enumerate(path):
    qx, qs = path[(i + 1) % len(path)]
    ox, os_ = path[i - 1]
    tx, ts = qx - ox, qs - os_                       # path tangent
    l = math.hypot(tx, ts)
    nx, ns = ts / l, -tx / l                         # in-plane normal
    ring = []
    for j in range(ring_n):
        a = 2 * math.pi * j / ring_n
        ring.append(bm.verts.new(to_world(px + 0.06 * math.cos(a) * nx, ps + 0.06 * math.cos(a) * ns,
                                          0.06 * math.sin(a))))
    rings.append(ring)
for i in range(len(rings)):
    A, B = rings[i], rings[(i + 1) % len(rings)]
    for j in range(ring_n):
        bm.faces.new((A[j], A[(j + 1) % ring_n], B[(j + 1) % ring_n], B[j]))
# Prong: bar from the near bar to just past the far bar, on the outer face.
pr = []
for s in (0.06, 1.12):
    pr.append([bm.verts.new(to_world(0.035 * math.cos(2 * math.pi * j / 8), s,
                                     -0.06 + 0.035 * math.sin(2 * math.pi * j / 8))) for j in range(8)])
for j in range(8):
    bm.faces.new((pr[0][j], pr[0][(j + 1) % 8], pr[1][(j + 1) % 8], pr[1][j]))
bm.faces.new(pr[0][::-1])
bm.faces.new(pr[1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
buckle = mesh_obj('Buckle', bm, ['Steel'])
origin_to(buckle, top.location)

result = {'step': '06_strap',
          'parts': {o.name: {'tris': tris(o), 'origin': [round(v, 3) for v in o.location],
                             'pending_modifiers': [m.type for m in o.modifiers]} for o in (top, bottom, buckle)},
          'buckle_frame': {'centre': [round(v, 3) for v in c], 'along': [round(v, 3) for v in T],
                           'normal': [round(v, 3) for v in N]}}
