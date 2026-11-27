# Review lighting (Blender only, not exported) and a rendered viewport view.
import bpy, math
from mathutils import Vector


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


# Re-run safety
for n in ('Key', 'Rim', 'Fill'):
    if n in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
for l in list(bpy.data.lights):
    if l.users == 0:
        bpy.data.lights.remove(l)

scene = bpy.context.scene

# ── World colour #05060A, strength 0
world = scene.world or bpy.data.worlds.new('World')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value = tuple(srgb_to_linear(v / 255) for v in (0x05, 0x06, 0x0A)) + (1.0,)
bg.inputs['Strength'].default_value = 0.0


def area_light(name, watts, size, loc, kelvin=None):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy = watts
    data.size = size
    if kelvin:
        data.use_temperature = True
        data.temperature = kelvin
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (Vector((0, 0, 0)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    return obj


area_light('Key', 500, 3, (-4, -6, 5), 4800)
area_light('Rim', 800, 2, (5, 4, 3), 9000)
area_light('Fill', 100, 4, (0, -8, 0))

# ── EEVEE review display: raytraced refraction so the Sapphire crystal and
#   caseback window read as glass in the rendered viewport. Blender display
#   settings only; they do not change the glTF material.
scene.eevee.use_raytracing = True
sapphire = bpy.data.materials['Sapphire']
sapphire.use_raytrace_refraction = True
sapphire.thickness_mode = 'SLAB'

# ── Viewport: RENDERED shading, Front view
for win in bpy.context.window_manager.windows:
    for area in win.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.shading.type = 'RENDERED'
            region = [r for r in area.regions if r.type == 'WINDOW'][0]
            with bpy.context.temp_override(window=win, area=area, region=region):
                bpy.ops.view3d.view_axis(type='FRONT')
            space.region_3d.view_perspective = 'PERSP'
            space.region_3d.view_location = (0, 0, 0)
            space.region_3d.view_distance = 9.0
            area.tag_redraw()

result = {'step': '08_review_light',
          'lights': {o.name: {'W': o.data.energy, 'size': o.data.size,
                              'K': o.data.temperature if o.data.use_temperature else None,
                              'loc': list(o.location)} for o in scene.objects if o.type == 'LIGHT'},
          'world_strength': bg.inputs['Strength'].default_value}
