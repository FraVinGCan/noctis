# UVs and image textures: dial-aventurine.png on the Dial, strap-leather.png
# on both straps.
#   Dial: planar UVs per loop, u = x/3.24 + 0.5, v = z/3.24 + 0.5.
#   Straps: box-projected UVs (uniform scale) before the Bend, then Bend
#   applied; the buckle from 06 is then joined into StrapTop.
#   dial-aventurine.png (1254×1254) is upscaled to 2048×2048.
#   strap-leather.png (1254×1254) is scaled to 1024×1024.
import bpy, bmesh, math, os

# '//' is the folder of the open .blend
if not bpy.data.filepath:
    raise RuntimeError('Open blender/noctis-n01.blend first.')
SRC = '//textures/'


def apply_mods(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data
    name = old.name
    o.modifiers.clear()
    o.data = me
    bpy.data.meshes.remove(old)
    me.name = name


def smooth(objs):
    with bpy.context.temp_override(active_object=objs[0], object=objs[0],
                                   selected_objects=objs, selected_editable_objects=objs):
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(30))


def load_scaled(filename, size):
    name = os.path.splitext(filename)[0]
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    rel = SRC + filename
    img = bpy.data.images.load(bpy.path.abspath(rel))
    img.filepath_raw = rel  # keep it relative
    img.name = name
    src_size = tuple(img.size)
    img.scale(size, size)
    img.pack()
    return img, src_size


def image_node(mat, img, scale=None):
    nt = mat.node_tree
    for n in [n for n in nt.nodes if n.type in {'TEX_IMAGE', 'MAPPING', 'TEX_COORD'}]:
        nt.nodes.remove(n)
    bsdf = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    tex.location = (-400, 300)
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    if scale:
        coord = nt.nodes.new('ShaderNodeTexCoord')
        coord.location = (-900, 300)
        mapping = nt.nodes.new('ShaderNodeMapping')
        mapping.location = (-650, 300)
        mapping.inputs['Scale'].default_value = (scale[0], scale[1], 1.0)
        nt.links.new(coord.outputs['UV'], mapping.inputs['Vector'])
        nt.links.new(mapping.outputs['Vector'], tex.inputs['Vector'])


# ── Textures
dial_img, dial_src = load_scaled('dial-aventurine.png', 2048)
strap_img, strap_src = load_scaled('strap-leather.png', 1024)
image_node(bpy.data.materials['Aventurine'], dial_img)
image_node(bpy.data.materials['Leather'], strap_img, scale=(4, 4))

# ── Dial: planar UVs written per loop with bmesh
dial = bpy.data.objects['Dial']
bm = bmesh.new()
bm.from_mesh(dial.data)
uv = bm.loops.layers.uv.verify()
mw = dial.matrix_world
for f in bm.faces:
    for loop in f.loops:
        p = mw @ loop.vert.co
        loop[uv].uv = (p.x / 3.24 + 0.5, p.z / 3.24 + 0.5)
bm.to_mesh(dial.data)
bm.free()
dial.data.uv_layers[0].name = 'UVMap'

# ── Straps: box-projected UVs on the straight strap, then apply the Bend.
#   Each face is projected along its dominant normal axis at one uniform
#   scale (UV = coordinate / 8), so the leather grain has the same size in
#   both directions everywhere (Smart UV Project would stretch it up to
#   1.47× in one direction).
UV_SCALE = 8.0
straps = [bpy.data.objects['StrapTop'], bpy.data.objects['StrapBottom']]
for o in straps:
    if o.modifiers.get('Bend') is None:
        continue                                   # already bent (re-run)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for layer in list(bm.loops.layers.uv.values()):
        bm.loops.layers.uv.remove(layer)
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for loop in f.loops:
            p = o.matrix_world @ loop.vert.co
            if ax == 1:                            # front / back faces
                loop[uv].uv = (p.x / UV_SCALE, p.z / UV_SCALE)
            elif ax == 0:                          # side walls
                loop[uv].uv = (p.y / UV_SCALE, p.z / UV_SCALE)
            else:                                  # end caps
                loop[uv].uv = (p.x / UV_SCALE, p.y / UV_SCALE)
    bm.to_mesh(o.data)
    bm.free()
    apply_mods(o)                                  # applies the Simple Deform Bend
    pivot = bpy.data.objects.get(o.name + 'Bend')
    if pivot:
        bpy.data.objects.remove(pivot, do_unlink=True)

# ── Buckle (built in 06 at the bent tip) joins StrapTop: Steel in slot 2.
buckle = bpy.data.objects.get('Buckle')
if buckle:
    top = straps[0]
    with bpy.context.temp_override(active_object=top, object=top,
                                   selected_objects=[top, buckle], selected_editable_objects=[top, buckle]):
        bpy.ops.object.join()
smooth(straps)

result = {'step': '07_uv_textures',
          'images': {i.name: {'source_size': s, 'size': list(i.size), 'packed': i.packed_file is not None}
                     for i, s in ((dial_img, dial_src), (strap_img, strap_src))},
          'uv_layers': {o.name: [l.name for l in o.data.uv_layers] for o in [dial] + straps},
          'strap_modifiers_left': {o.name: len(o.modifiers) for o in straps},
          'strap_materials': {o.name: [m.name for m in o.data.materials] for o in straps},
          'strap_tris': {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in straps},
          'bend_empties_left': [n for n in ('StrapTopBend', 'StrapBottomBend') if n in bpy.data.objects]}
