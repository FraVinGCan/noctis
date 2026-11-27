# Reset the scene: delete all objects, materials and images; metric units,
# scale 1.0; EEVEE render engine ('BLENDER_EEVEE' is EEVEE Next in Blender 5.x).
import bpy

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images,
             bpy.data.lights, bpy.data.cameras, bpy.data.curves,
             bpy.data.node_groups, bpy.data.textures):
    for block in list(coll):
        coll.remove(block)
for c in list(bpy.data.collections):
    bpy.data.collections.remove(c)

scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1.0
scene.render.engine = 'BLENDER_EEVEE'

result = {
    'step': '01_reset',
    'objects': len(bpy.data.objects),
    'materials': len(bpy.data.materials),
    'images': len(bpy.data.images),
    'units': scene.unit_settings.system,
    'scale_length': scene.unit_settings.scale_length,
    'engine': scene.render.engine,
}
