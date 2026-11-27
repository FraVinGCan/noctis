# The 10 Principled BSDF materials of the watch. Hex colours are sRGB and
# converted to Blender's linear colour space. Aventurine and Leather get their
# image base colour in 07_uv_textures.py.
import bpy


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgba(h):
    h = h.lstrip('#')
    return tuple(srgb_to_linear(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


SPEC = {
    #  name        base       metallic rough  extra
    'Steel':      ('#C8CACF', 1.0, 0.18, {}),
    'Sapphire':   ('#FFFFFF', 0.0, 0.02, {'Transmission Weight': 1.0, 'IOR': 1.77}),
    'Aventurine': ('#1B2A6B', 0.0, 0.35, {'Coat Weight': 1.0, 'Coat Roughness': 0.05}),
    'GoldIndex':  ('#C9A46A', 1.0, 0.20, {}),
    'BlueSteel':  ('#1E3A8A', 1.0, 0.25, {}),
    'Rhodium':    ('#B9BEC6', 1.0, 0.32, {}),
    'GearGold':   ('#D4AF6A', 1.0, 0.28, {}),
    'Ruby':       ('#9B111E', 0.0, 0.05, {}),
    'Gold22k':    ('#E3B964', 1.0, 0.15, {}),
    'Leather':    ('#2A1E18', 0.0, 0.70, {}),
}

out = {}
for name, (hexcol, metallic, rough, extra) in SPEC.items():
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = hex_rgba(hexcol)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = rough
    for k, v in extra.items():
        bsdf.inputs[k].default_value = v
    out[name] = {'metallic': metallic, 'roughness': rough, **extra}

result = {'step': '02_materials', 'count': len(bpy.data.materials), 'materials': out}
