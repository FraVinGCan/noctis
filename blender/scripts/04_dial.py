# Dial parts: Dial, Indices, HandHour, HandMinute, HandSeconds.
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


def smooth(objs):
    with bpy.context.temp_override(active_object=objs[0], object=objs[0],
                                   selected_objects=objs, selected_editable_objects=objs):
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(30))


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def prism(bm, outline, a_centre, thickness):
    """Extrude a closed (x, z) outline along the watch axis, centred on a_centre."""
    y0, y1 = -a_centre - thickness / 2, -a_centre + thickness / 2
    front = [bm.verts.new((x, y0, z)) for x, z in outline]
    back = [bm.verts.new((x, y1, z)) for x, z in outline]
    n = len(outline)
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for i in range(n):
        bm.faces.new((front[i], back[i], back[(i + 1) % n], front[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])


# Re-run safety: remove this script's objects if they already exist.
for n in ('Dial', 'Indices', 'HandHour', 'HandMinute', 'HandSeconds'):
    if n in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
for me in list(bpy.data.meshes):
    if me.users == 0:
        bpy.data.meshes.remove(me)

# ── Dial (planar UVs are written in 07_uv_textures.py)
bm = bmesh.new()
cyl_axial(bm, 1.62, 0.30, 0.34, 128)
dial = mesh_obj('Dial', bm, ['Aventurine'])
origin_to(dial)

# ── Indices: eleven boxes every 30° at radius 1.30 (two side by side at
#   12 o'clock), joined into one mesh.
bm = bmesh.new()
for k in range(12):
    th = 2 * math.pi * k / 12                     # clockwise from 12 seen from the front
    radial = Vector((math.sin(th), 0, math.cos(th)))
    tangent = Vector((math.cos(th), 0, -math.sin(th)))
    centre = radial * 1.30 + Vector((0, -(0.34 + 0.37) / 2, 0))
    offsets = (-0.05, 0.05) if k == 0 else (0.0,)
    for off in offsets:
        c = centre + tangent * off
        R = Matrix((tangent, Vector((0, 1, 0)), radial)).transposed().to_4x4()
        M = Matrix.Translation(c) @ R @ Matrix.Diagonal((0.05, 0.03, 0.24, 1.0))
        bmesh.ops.create_cube(bm, size=1.0, matrix=M)
#   Bevel limited (bevel weight) to the 8 visible edges of each box; the 4
#   edges lying on the dial surface stay sharp (bevelling all 12 edges at 2
#   segments gives 1,404 triangles for no visible gain).
bw = bm.edges.layers.float.new('bevel_weight_edge')
for e in bm.edges:
    if not all(abs(v.co.y + 0.34) < 1e-5 for v in e.verts):
        e[bw] = 1.0
indices = mesh_obj('Indices', bm, ['GoldIndex'])
mod = indices.modifiers.new('Bevel', 'BEVEL')
mod.width = 0.01
mod.segments = 2
mod.limit_method = 'WEIGHT'
apply_mods(indices)
origin_to(indices)


# ── Hands (origin at the watch centre, pointing +Z = 12 o'clock)
def hand(name, length, w_base, w_tip, a, hub_r, mat, tail=0.0, counter=None, thickness=0.012):
    bm = bmesh.new()
    outline = [(-w_base / 2, -tail), (w_base / 2, -tail), (w_tip / 2, length), (-w_tip / 2, length)]
    prism(bm, outline, a, thickness)
    cyl_axial(bm, hub_r, a - thickness / 2, a + thickness / 2, 32)
    if counter:
        r, z = counter
        cyl_axial(bm, r, a - thickness / 2, a + thickness / 2, 32, z=z)
    o = mesh_obj(name, bm, [mat])
    origin_to(o, (0, -a, 0))
    return o


hh = hand('HandHour', 0.95, 0.09, 0.05, 0.40, 0.10, 'BlueSteel')
hm = hand('HandMinute', 1.38, 0.065, 0.035, 0.42, 0.08, 'BlueSteel')
hs = hand('HandSeconds', 1.52, 0.018, 0.018, 0.44, 0.06, 'GoldIndex', tail=0.38, counter=(0.06, -0.30))

parts = [dial, indices, hh, hm, hs]
smooth(parts)
result = {'step': '04_dial',
          'parts': {o.name: {'tris': tris(o), 'origin': [round(c, 3) for c in o.location]} for o in parts}}
