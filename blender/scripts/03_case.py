# Case parts: CaseMiddle, Bezel, Crystal, Crown, Caseback.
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


def lathe(bm, profile, n):
    """Revolve a closed (radius, a) profile around the watch axis."""
    rings = []
    for j in range(n):
        ph = 2 * math.pi * j / n
        rings.append([bm.verts.new((r * math.sin(ph), -a, r * math.cos(ph))) for r, a in profile])
    k = len(profile)
    for j in range(n):
        A, B = rings[j], rings[(j + 1) % n]
        for i in range(k):
            bm.faces.new((A[i], A[(i + 1) % k], B[(i + 1) % k], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])


def apply_mods(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data
    name = old.name
    o.modifiers.clear()
    o.data = me
    bpy.data.meshes.remove(old)
    me.name = name


def bevel(o, width, segments=1, weighted=False):
    m = o.modifiers.new('Bevel', 'BEVEL')
    m.width = width
    m.segments = segments
    m.limit_method = 'WEIGHT' if weighted else 'ANGLE'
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


# Re-run safety: remove this script's objects if they already exist.
for n in ('CaseMiddle', 'Lugs', 'Bezel', 'Crystal', 'Crown', 'Knurl', 'KnurlPivot',
          'Caseback', 'CasebackWindow'):
    if n in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
for me in list(bpy.data.meshes):
    if me.users == 0:
        bpy.data.meshes.remove(me)


# ── CaseMiddle: hollow tube with four lugs
#   Hollow (bore = the bezel's inner radius) so the dial, and the movement
#   behind the caseback window, stay visible; dial, movement and balance fit inside.
bm = bmesh.new()
lathe(bm, [(1.66, -0.36), (1.95, -0.36), (1.95, 0.36), (1.66, 0.36)], 128)
case = mesh_obj('CaseMiddle', bm, ['Steel'])
bevel(case, 0.06, 4)
#   Lugs: the outer tip at z 2.35 gives 47 mm lug to lug; the inner end is
#   buried in the case wall. The strap starts at z 2.00 (06_strap.py), so it
#   sits 0.35 deep between the lugs.
bm = bmesh.new()
for x in (-1.16, 1.16):
    for z in (-1.875, 1.875):
        box(bm, (x, 0.05, z), (0.32, 0.42, 0.95))
lugs = mesh_obj('Lugs', bm, ['Steel'])
bevel(lugs, 0.08, 3)
join(case, [lugs])
origin_to(case)

# ── Bezel
#   Bevel limited (bevel weight) to the two front rims: bevelling all four
#   rims at 3 segments gives 4,096 triangles for no visible gain.
bm = bmesh.new()
lathe(bm, [(1.66, 0.36), (1.95, 0.36), (1.95, 0.48), (1.66, 0.48)], 128)
bw = bm.edges.layers.float.new('bevel_weight_edge')
for e in bm.edges:
    v0, v1 = e.verts
    r0, r1 = (math.hypot(v.co.x, v.co.z) for v in (v0, v1))
    if abs(v0.co.y + 0.48) < 1e-5 and abs(v1.co.y + 0.48) < 1e-5 and abs(r0 - r1) < 1e-5:
        e[bw] = 1.0
bezel = mesh_obj('Bezel', bm, ['Steel'])
bevel(bezel, 0.03, 3, weighted=True)
origin_to(bezel)

# ── Crystal: domed disc (centre vertex + 12 rings × 96 segments),
#   height a(rho) = 0.48 + 0.14·(1 - (rho/1.66)²), Solidify 0.03
bm = bmesh.new()
centre_v = bm.verts.new((0.0, -(0.48 + 0.14), 0.0))
rings = []
for i in range(1, 13):
    rho = 1.66 * i / 12
    a = 0.48 + 0.14 * (1 - (rho / 1.66) ** 2)
    rings.append([bm.verts.new((rho * math.sin(2 * math.pi * j / 96), -a,
                                rho * math.cos(2 * math.pi * j / 96))) for j in range(96)])
for j in range(96):
    bm.faces.new((centre_v, rings[0][j], rings[0][(j + 1) % 96]))
for i in range(11):
    A, B = rings[i], rings[i + 1]
    for j in range(96):
        bm.faces.new((A[j], B[j], B[(j + 1) % 96], A[(j + 1) % 96]))
bm.normal_update()
bm.faces.ensure_lookup_table()
if bm.faces[0].normal.y > 0:         # outer face must look toward the viewer (-Y)
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
crystal = mesh_obj('Crystal', bm, ['Sapphire'])
sol = crystal.modifiers.new('Solidify', 'SOLIDIFY')
sol.thickness = 0.03
sol.offset = -1.0
apply_mods(crystal)
origin_to(crystal)

# ── Crown
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=64, radius1=0.28, radius2=0.28,
                      depth=0.32, matrix=Matrix.Translation((2.11, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
crown = mesh_obj('Crown', bm, ['Steel'])
bevel(crown, 0.04)
origin_to(crown, (2.11, 0, 0))
#   Knurl: 30 thin boxes around the circumference (Array around an empty rotated 12°)
bm = bmesh.new()
box(bm, (2.11, 0, 0.28), (0.32, 0.03, 0.04))
knurl = mesh_obj('Knurl', bm, ['Steel'])
origin_to(knurl, (2.11, 0, 0))
pivot = bpy.data.objects.new('KnurlPivot', None)
COL.objects.link(pivot)
pivot.location = (2.11, 0, 0)
pivot.rotation_euler = (math.radians(12), 0, 0)
arr = knurl.modifiers.new('Array', 'ARRAY')
arr.use_relative_offset = False
arr.use_object_offset = True
arr.offset_object = pivot
arr.count = 30
apply_mods(knurl)
bpy.data.objects.remove(pivot, do_unlink=True)
join(crown, [knurl])

# ── Caseback: steel ring plus a sapphire window disc (second material slot)
bm = bmesh.new()
lathe(bm, [(1.30, -0.50), (1.80, -0.50), (1.80, -0.36), (1.30, -0.36)], 128)
caseback = mesh_obj('Caseback', bm, ['Steel'])
bevel(caseback, 0.03)
bm = bmesh.new()
cyl_axial(bm, 1.30, -0.46, -0.44, 128)
window = mesh_obj('CasebackWindow', bm, ['Sapphire'])
join(caseback, [window])
origin_to(caseback)

parts = [case, bezel, crystal, crown, caseback]
smooth(parts)
result = {'step': '03_case',
          'parts': {o.name: {'tris': tris(o), 'origin': [round(c, 3) for c in o.location],
                             'materials': [m.name for m in o.data.materials]} for o in parts}}
