"""Bake the fixed camera layers and export wind geometry from the Enchanted Lavender study.

ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup docs/evidence/lavender-peaks/windflower-ridge/enchanted/enchanted-lavender.blend --python-exit-code 1 -P scripts/lavender-export.py
"""
from pathlib import Path
from struct import pack
import bpy
import numpy as np

if not bpy.app.background or Path(bpy.data.filepath).name != 'enchanted-lavender.blend':
    raise RuntimeError('Run in background mode with enchanted-lavender.blend')
out = Path('public/models/windflower').resolve()
out.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
objects = scene.objects
# Vertex counts (whole plant, stem) in the order decoded by meadowGeometry.
plants = {
    'Bent grass': (16, 16), 'Oat heads': (86, 16),
    'Lavender spikes': (121, 16), 'Yarrow': (328, 16),
    'Lavender | crowns': (1558, 18), 'Lavender | distant drifts': (47, 3),
}
scene.render.film_transparent = True
settings = scene.render.image_settings
settings.file_format = 'WEBP'
settings.color_mode = 'RGBA'
settings.quality = 95
for effect in scene.compositor_effects:
    effect.enable_for_render = False
for file, group in zip(('sky', 'valley', 'meadow'), scene.collection.children):
    for obj in objects:
        if obj.type == 'MESH':
            obj.hide_render = obj.name not in group.objects or obj.name in plants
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

# The live scene bends every plant around its original root. Keep the stem
# dimensions and per-plant paint, sharing one head mesh per species.
with (out / 'flowers.bin').open('wb') as f:
    for name, (stride, stem) in plants.items():
        mesh = objects[name].data
        count, remainder = divmod(len(mesh.vertices), stride)
        assert count and not remainder
        positions = np.empty((count, stride, 3), 'f')
        colors = np.empty((count, stride, 4), 'f')
        mesh.vertices.foreach_get('co', positions.ravel())
        mesh.color_attributes['Twilight'].data.foreach_get('color', colors.ravel())
        root = positions[:, :2].mean(axis=1)
        if stem == 3:
            tip = positions[:, 2]
            middle = .5 * (tip[:, 0] + root[:, 0])
        else:
            tip = positions[:, stem-2:stem].mean(axis=1)
            mid = 6 if stem == 16 else 8
            middle = positions[:, mid:mid+2, 0].mean(axis=1)
        height = tip[:, 2]-root[:, 2]
        reach = tip[:, 0]-root[:, 0]
        width = root[:, 0]-positions[:, 0, 0]
        assert np.all(height > 0) and np.all(width > 0)
        head = stride-stem
        f.write(pack('<II', count, head))
        end = colors[:, stem-2, :3]
        if head:
            # Normalise the template against its own average. Each instance
            # restores the painted rose/violet light at its place on the hill.
            average = colors[:, stem:, :3].mean(axis=1)
            at = int(height.argmax())
            scale = average / np.maximum(average[at], .001)
        else:
            scale = np.ones_like(end)
        records = np.column_stack((root, height, reach, middle-root[:, 0], width,
                                   colors[:, 0, :3], end, scale))
        f.write(records.astype('<f4').tobytes())
        if head:
            curve = 2*reach[at]-4*(middle[at]-root[at, 0])
            local = (positions[at, stem:]-root[at])/height[at]
            t = local[:, 2]
            local[:, 0] -= t*(reach[at]+(t-1)*curve)/height[at]
            f.write(np.column_stack((local, colors[at, stem:, :3])).astype('<f4').tobytes())
            mesh.calc_loop_triangles()
            start = at*stride + stem
            indices = []
            for tri in mesh.loop_triangles:
                if start <= tri.vertices[0] < start+head:
                    # The runtime uses sixteen vertices for every stem.
                    indices.extend(i-start+16 for i in tri.vertices)
            assert min(indices) >= 16 and max(indices) < 16+head
            f.write(pack('<I', len(indices)))
            f.write(pack(f'<{len(indices)}I', *indices))

    # Each lantern consists of a centre, a 12-point ring and two wings.
    flies = objects['Amber | meadow fireflies'].data.vertices
    assert len(flies) % 83 == 0
    f.write(pack('<I', len(flies)//83))
    for i in range(0, len(flies), 83):
        centre = flies[i].co
        radius = (flies[i+1].co.x-centre.x)*1920/centre.y
        f.write(pack('<4f', *centre, radius))
