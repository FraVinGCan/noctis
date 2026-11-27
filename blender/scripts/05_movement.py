# Movement parts: Movement, Jewels, GearTrain (Gear1–Gear4), Balance, Rotor.
# Units are cm. Axial coordinate a: Blender Y = -a. Dial faces -Y, 12 o'clock +Z, crown +X.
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


def origin_to(o, centre=None):
    """Move origin to `centre` (world). Default: watch axis at bbox Y centre."""
    if centre is None:
        ys = [(o.matrix_world @ v.co).y for v in o.data.vertices]
        centre = Vector((0.0, (min(ys) + max(ys)) / 2, 0.0))
    centre = Vector(centre)
    delta = centre - o.location
    o.data.transform(Matrix.Translation(-delta))
    o.location = centre


def cyl_axial(bm, r, a0, a1, n, x=0.0, z=0.0):
    """Cylinder on an axis parallel to the watch axis, spanning a0..a1."""
    M = Matrix.Translation((x, -(a0 + a1) / 2, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n,
                          radius1=r, radius2=r, depth=abs(a1 - a0), matrix=M)


def box(bm, centre, dims, rot=None):
    M = Matrix.Translation(centre)
    if rot is not None:
        M = M @ rot
    M = M @ Matrix.Diagonal((dims[0], dims[1], dims[2], 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=M)


def apply_mods(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data
    name = old.name
    o.modifiers.clear()
    o.data = me
    bpy.data.meshes.remove(old)
    me.name = name


def bevel(o, width, segments=1):
    m = o.modifiers.new('Bevel', 'BEVEL')
    m.width = width
    m.segments = segments
    m.limit_method = 'ANGLE'
    apply_mods(o)


def join(target, others):
    objs = [target] + others
    with bpy.context.temp_override(active_object=target, object=target,
                                   selected_objects=objs, selected_editable_objects=objs):
        bpy.ops.object.join()


def smooth(objs):
    with bpy.context.temp_override(active_object=objs[0], object=objs[0],
                                   selected_objects=objs, selected_editable_objects=objs):
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(30))


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def radial_array(o, centre, count):
    """Array copies of `o` around the watch-axis direction through `centre`
    (Array modifier, object offset = empty rotated 360°/count)."""
    pivot = bpy.data.objects.new(o.name + 'Pivot', None)
    COL.objects.link(pivot)
    pivot.location = centre
    pivot.rotation_euler = (0, 2 * math.pi / count, 0)
    arr = o.modifiers.new('Array', 'ARRAY')
    arr.use_relative_offset = False
    arr.use_object_offset = True
    arr.offset_object = pivot
    arr.count = count
    apply_mods(o)
    bpy.data.objects.remove(pivot, do_unlink=True)


# Re-run safety: remove this script's objects if they already exist.
for n in ('Movement', 'Jewels', 'GearTrain', 'Gear1', 'Gear2', 'Gear3', 'Gear4',
          'Teeth', 'Balance', 'Rotor', 'RotorCut', 'RotorHub'):
    if n in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
for me in list(bpy.data.meshes):
    if me.users == 0:
        bpy.data.meshes.remove(me)

# ── Movement plate
bm = bmesh.new()
cyl_axial(bm, 1.55, -0.20, -0.02, 128)
movement = mesh_obj('Movement', bm, ['Rhodium'])
bevel(movement, 0.02)
origin_to(movement)

# ── Jewels: 17 small hemispheres around the plate, joined. The half of each
#   sphere that faces into the plate is never seen, so it is removed
#   (17 full spheres would be 3,808 triangles).
bm = bmesh.new()
for i in range(17):
    ang = 2 * math.pi * i / 17
    rad = 0.6 + 0.7 * ((i * 5) % 17) / 16
    c = Vector((rad * math.sin(ang), 0.21, rad * math.cos(ang)))
    res = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=0.035,
                                    matrix=Matrix.Translation(c) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    hidden = [v for v in res['verts'] if v.co.y < c.y - 1e-6]
    bmesh.ops.delete(bm, geom=hidden, context='VERTS')
jewels = mesh_obj('Jewels', bm, ['Ruby'])
origin_to(jewels)

# ── GearTrain: empty parent with Gear1–Gear4, each a disc plus radial teeth
#   arrayed around an empty, joined. Origins at the gear centres.
gear_train = bpy.data.objects.new('GearTrain', None)
COL.objects.link(gear_train)
gears = []
for name, r, teeth, x, z, a in (('Gear1', 0.55, 40, -0.55, 0.35, -0.22),
                                ('Gear2', 0.42, 32, 0.30, 0.55, -0.25),
                                ('Gear3', 0.32, 24, 0.85, 0.05, -0.22),
                                ('Gear4', 0.24, 18, -0.10, -0.65, -0.25)):
    centre = Vector((x, -a, z))
    bm = bmesh.new()
    cyl_axial(bm, r, a - 0.015, a + 0.015, 64, x=x, z=z)
    g = mesh_obj(name, bm, ['GearGold'])
    origin_to(g, centre)
    bm = bmesh.new()
    box(bm, centre + Vector((0, 0, r)), (0.03, 0.03, 0.06))      # tangential × axial × radial
    t = mesh_obj('Teeth', bm, ['GearGold'])
    origin_to(t, centre)
    radial_array(t, centre, teeth)
    join(g, [t])
    g.parent = gear_train
    gears.append(g)

# ── Balance: torus plus 4 spokes, origin at its centre.
centre = Vector((0.80, 0.24, -0.70))
bm = bmesh.new()
# torus around the watch-axis direction
maj, mnr, nu, nv = 0.38, 0.03, 48, 12
grid = []
for i in range(nu):
    u = 2 * math.pi * i / nu
    ring = []
    for j in range(nv):
        v = 2 * math.pi * j / nv
        rr = maj + mnr * math.cos(v)
        ring.append(bm.verts.new(centre + Vector((rr * math.sin(u), mnr * math.sin(v), rr * math.cos(u)))))
    grid.append(ring)
for i in range(nu):
    for j in range(nv):
        bm.faces.new((grid[i][j], grid[(i + 1) % nu][j], grid[(i + 1) % nu][(j + 1) % nv], grid[i][(j + 1) % nv]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
for k in range(4):
    th = math.pi / 2 * k
    radial = Vector((math.sin(th), 0, math.cos(th)))
    tangent = Vector((math.cos(th), 0, -math.sin(th)))
    R = Matrix((tangent, Vector((0, 1, 0)), radial)).transposed().to_4x4()
    box(bm, centre + radial * (maj / 2), (0.02, 0.02, maj), R)
balance = mesh_obj('Balance', bm, ['GearGold'])
origin_to(balance, centre)

# ── Rotor: half disc (Boolean removes z < 0) plus hub, origin at the watch centre.
bm = bmesh.new()
cyl_axial(bm, 1.45, -0.33, -0.29, 128)
rotor = mesh_obj('Rotor', bm, ['Gold22k'])
bm = bmesh.new()
box(bm, (0, 0.31, -1.0), (4.0, 1.0, 2.0))
cutter = mesh_obj('RotorCut', bm, [])
boo = rotor.modifiers.new('Boolean', 'BOOLEAN')
boo.operation = 'DIFFERENCE'
boo.object = cutter
apply_mods(rotor)
bpy.data.objects.remove(cutter, do_unlink=True)
for i in reversed(range(len(rotor.data.materials))):   # cutter leaves an unused empty slot
    if rotor.data.materials[i] is None:
        rotor.data.materials.pop(index=i)
bm = bmesh.new()
cyl_axial(bm, 0.18, -0.34, -0.28, 64)
hub = mesh_obj('RotorHub', bm, ['Gold22k'])
join(rotor, [hub])
origin_to(rotor, (0, 0.31, 0))

parts = [movement, jewels] + gears + [balance, rotor]
smooth(parts)
result = {'step': '05_movement',
          'parts': {o.name: {'tris': tris(o), 'origin': [round(c, 3) for c in o.matrix_world.translation],
                             'parent': o.parent.name if o.parent else None} for o in parts},
          'gear_total': sum(tris(g) for g in gears)}
