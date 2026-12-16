"""Bake the fixed camera layers and export wind geometry from the dawn study.

ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup docs/evidence/lavender-peaks/windflower-ridge/windflower-dawn.blend --python-exit-code 1 -P scripts/lavender-export.py
"""
from pathlib import Path
from struct import pack
import bpy

if not bpy.app.background or Path(bpy.data.filepath).name != 'windflower-dawn.blend':
    raise RuntimeError('Run in background mode with windflower-dawn.blend')
out = Path('public/models/windflower').resolve()
out.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
objects = scene.objects
plants = {'Bent grass': 16, 'Oat heads': 86, 'Lavender spikes': 121, 'Yarrow': 328}
pollen = 'Pollen in sunlight'
scene.render.film_transparent = True
settings = scene.render.image_settings
settings.file_format = 'WEBP'
settings.color_mode = 'RGBA'
settings.quality = 95
bpy.data.materials['Dawn | painted values'].cycles.emission_sampling = 'NONE'
for file, group in zip(('sky', 'valley', 'meadow'), scene.collection.children):
    for obj in objects:
        if obj.type == 'MESH':
            # Leave the disc out of the sky so bass can change its radius.
            obj.hide_render = (obj.name not in group.objects or obj.name in plants
                               or obj.name in (pollen, 'Sun | valley saddle'))
    scene.render.filepath = str(out / (file + '.webp'))
    bpy.ops.render.render(write_still=True)

# Sample the crest and slope of each range. The finer tree line and painted
# detail stay in the camera projection. Work in Blender coordinates throughout.
with (out / 'ranges.bin').open('wb') as f:
    for obj in scene.collection.children['02  Valley'].objects:
        if obj.name.startswith('Forest'):
            continue
        cols, rows = (1780, 168) if obj.name == 'Snowline' else (920, 72)
        points = obj.data.vertices
        assert len(points) == (cols+1)*(rows+1)
        for row in range(9):
            for col in range(321):
                i = round(row * rows / 8) * (cols+1) + round(col * cols / 320)
                f.write(pack('<3f', *points[i].co))

# One instanced mesh per species. Store the real roots, stem curvature and
# colours, plus one head from the study in local coordinates per species.
with (out / 'flowers.bin').open('wb') as f:
    for name, stride in plants.items():
        mesh = objects[name].data
        verts = mesh.vertices
        colors = mesh.color_attributes['Dawn'].data
        assert len(verts) % stride == 0
        head = stride - 16
        f.write(pack('<II', len(verts)//stride, head))
        for i in range(0, len(verts), stride):
            x, y, z = (verts[i].co + verts[i+1].co) * .5
            tip = (verts[i+14].co + verts[i+15].co) * .5
            middle = (verts[i+6].co.x + verts[i+7].co.x) * .5
            width = x - verts[i].co.x
            start = colors[i].color[:3]
            end = colors[i+14].color[:3]
            f.write(pack('<13f', x, y, z, tip.z-z, tip.x-x, middle-x, width, *start, *end))
        if head:
            # Choose a tall specimen and preserve all of its petal faces.
            at = max(range(0, len(verts), stride), key=lambda i: verts[i+14].co.z-verts[i].co.z)
            root = (verts[at].co + verts[at+1].co) * .5
            tip = (verts[at+14].co + verts[at+15].co) * .5
            h = tip.z - root.z
            middle = (verts[at+6].co.x + verts[at+7].co.x)*.5 - root.x
            curve = 2*(tip.x-root.x)-4*middle
            for i in range(at+16, at+stride):
                x, y, t = (verts[i].co-root)/h
                # Remove this stem's bend so each instance can supply its own.
                x -= t*(tip.x-root.x + (t-1)*curve)/h
                f.write(pack('<6f', x, y, t, *colors[i].color[:3]))
            indices = []
            mesh.calc_loop_triangles()
            for tri in mesh.loop_triangles:
                if at+16 <= tri.vertices[0] < at+stride:
                    indices.extend(i-at for i in tri.vertices)
            f.write(pack('<I', len(indices)))
            f.write(pack(f'<{len(indices)}I', *indices))
    motes = objects[pollen].data.vertices
    f.write(pack('<I', len(motes)//7))
    for i in range(0, len(motes), 7):
        f.write(pack('<3f', *motes[i].co))
