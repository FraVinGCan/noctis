# Export the GLB, save the .blend, then re-import the GLB into an empty scene
# and report node names, triangle count and file size. The re-import scene is
# discarded by reverting to the saved .blend.
import bpy, os, json, struct

# '//' is the folder of the open .blend
if not bpy.data.filepath:
    raise RuntimeError('Open blender/noctis-n01.blend first.')
GLB = bpy.path.abspath('//../public/models/noctis-n01.glb')
BLEND = bpy.data.filepath
os.makedirs(os.path.dirname(GLB), exist_ok=True)

src_scene = bpy.context.scene

# Pre-flight: every modifier applied, no stray transforms on meshes.
preflight = {
    'modifiers_left': {o.name: len(o.modifiers) for o in src_scene.objects if o.modifiers},
    'non_identity_rot_scale': [o.name for o in src_scene.objects if o.type == 'MESH' and
                               (any(abs(v) > 1e-6 for v in o.rotation_euler) or
                                any(abs(v - 1) > 1e-6 for v in o.scale))],
}

bpy.ops.export_scene.gltf(
    filepath=GLB, export_format='GLB',
    export_apply=True, export_yup=True,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_image_format='WEBP',
    export_lights=False, export_cameras=False,
    export_animations=False)

bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_as_mainfile(filepath=BLEND)
stored_paths = {i.name: i.filepath for i in bpy.data.images if i.filepath}

# ── Inspect the GLB container (JSON chunk)
with open(GLB, 'rb') as f:
    data = f.read()
json_len = struct.unpack('<I', data[12:16])[0]
gltf = json.loads(data[20:20 + json_len])
glb_info = {
    'nodes': len(gltf.get('nodes', [])),
    'meshes': len(gltf.get('meshes', [])),
    'primitives': sum(len(m['primitives']) for m in gltf.get('meshes', [])),
    'materials': [m['name'] for m in gltf.get('materials', [])],
    'images': [{'name': i.get('name'), 'mime': i.get('mimeType'),
                'bytes': gltf['bufferViews'][i['bufferView']]['byteLength']} for i in gltf.get('images', [])],
    'extensions': gltf.get('extensionsUsed', []),
}

# ── Re-import into an empty scene
check = bpy.data.scenes.new('ReimportCheck')
window = bpy.context.window_manager.windows[0]
window.scene = check
with bpy.context.temp_override(window=window, scene=check):
    bpy.ops.import_scene.gltf(filepath=GLB)
names = sorted(o.name for o in check.objects)
tri_total = 0
per_mesh = {}
dg = bpy.context.evaluated_depsgraph_get()
for o in check.objects:
    if o.type == 'MESH':
        t = sum(len(p.vertices) - 2 for p in o.data.polygons)
        per_mesh[o.name] = t
        tri_total += t
image_sizes = {i.name: list(i.size) for i in bpy.data.images if i.users and i.name not in ('Render Result',)}
window.scene = src_scene

result = {
    'step': '09_export',
    'preflight': preflight,
    'glb_path': GLB,
    'glb_bytes': os.path.getsize(GLB),
    'glb_mb': round(os.path.getsize(GLB) / 1024 / 1024, 3),
    'blend_path': BLEND,
    'stored_image_paths': stored_paths,
    'glb': glb_info,
    'reimport': {'node_count': len(names), 'node_names': names,
                 'mesh_count': len(per_mesh), 'triangles_total': tri_total,
                 'triangles_per_mesh': per_mesh, 'image_sizes': image_sizes},
}

# Discard the re-import scene: reload the .blend saved above.
bpy.ops.wm.revert_mainfile()
