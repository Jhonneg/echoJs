"""Add an eight-second ambient loop to the approved Windflower Ridge dawn study.

From the repository root with Blender 5.3:
ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup docs/evidence/lavender-peaks/windflower-ridge/windflower-dawn.blend --python-exit-code 1 -P scripts/lavender-wind.py -- /tmp/wind
Render frames 1–192 from the resulting windflower-wind.blend. Frame 193
duplicates the first pose for loop checks. The study retains 1920 × 1080
settings. The review MP4 uses 1280 × 720 and eight Cycles samples.
All drivers use simple expressions so playback needs no script or auto-run.
"""
from array import array
from math import cos, sin, pi
from pathlib import Path
from random import Random
import sys

import bpy

if not bpy.app.background or Path(bpy.data.filepath).name != 'windflower-dawn.blend':
    raise RuntimeError("Start Blender in background mode with windflower-dawn.blend")
out = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
out.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
scene.name = 'Lavender Peaks | Morning breeze'
scene.render.fps = 24
scene.frame_start, scene.frame_end = 1, 192
scene.render.filepath = '//breeze/frame-'
scene.render.use_persistent_data = True
scene.cycles.use_animated_seed = False
# Painted surfaces are visible to the camera only. Avoid rebuilding a light
# sampling tree for every blade of grass on every frame.
paint = bpy.data.materials['Dawn | painted values']
paint.cycles.emission_sampling = 'NONE'
phase = '((frame-1)/192)'
angle = f'(2*pi*{phase})'
rng = Random(209)


def animated_pair(obj, name, cycles, offsets):
    """Two relative shapes encode a travelling wave with a phase per point."""
    for function, coords in zip(('sin', 'cos'), offsets):
        key = obj.shape_key_add(name=f'{name} | {function}', from_mix=False)
        key.slider_min = -1
        key.data.foreach_set('co', coords)
        key.driver_add('value').driver.expression = f'{function}({cycles}*{angle})'


def positions(obj):
    obj.shape_key_add(name='Basis', from_mix=False)
    coords = array('f', [0.0]) * (3 * len(obj.data.vertices))
    obj.data.vertices.foreach_get('co', coords)
    return coords


def bend(name, stride, compliance, lag):
    # The dawn generator stores each plant consecutively, four quads for
    # its stem, then all of its petals, leaves or seed heads.
    obj = scene.objects[name]
    rest = positions(obj)
    assert len(rest) % (stride * 3) == 0
    waves = [(array('f'), array('f')) for _ in range(3)]
    for start in range(0, len(rest), stride*3):
        x, y, z = rest[start:start+3]
        x = (x + rest[start+3]) / 2
        height = rest[start + 14*3 + 2] - z
        assert height > 0
        strength = compliance * rng.uniform(.77, 1.16)
        # Broad gusts cross the hill first. Shorter ripples vary between
        # individual stems and lag slightly behind the main bend.
        waves_at_root = [
            (.098, -1.55*x + .48*y - lag),
            (.050, -3.16*x - 1.28*y - lag + rng.uniform(-.35, .35)),
            (.022, -6.3*x + 2.05*y - lag*2 + rng.uniform(-1.6, 1.6)),
        ]
        for p in range(start, start + stride*3, 3):
            a, b, h = rest[p:p+3]
            f = min(1, max(0, (h-z)/height))
            # A small rotation about the stem base. The bend increases up
            # the stalk and the blossom follows the tip as a single head.
            for pair, (amplitude, delay) in zip(waves, waves_at_root):
                tilt = strength * amplitude * f
                for dst, w in zip(pair, (cos(delay-.28*f), sin(delay-.28*f))):
                    dst.extend((a + (h-z)*tilt*w, b, h - (a-x)*tilt*w))
    for rate, wave in zip((2, 3, 5), waves):
        animated_pair(obj, f'Breeze {rate}', rate, wave)


bend('Bent grass', 16, 1.37, 0)
bend('Oat heads', 16 + 10*7, 1.08, .12)
bend('Lavender spikes', 16 + 15*7, .79, .32)
bend('Yarrow', 16 + 8*(4 + 5*7), .89, .22)


def drift_pollen():
    obj = scene.objects['Pollen in sunlight']
    rest = positions(obj)
    drift = array('f'), array('f')
    eddy = array('f'), array('f')
    # Each mote is a seven-point mesh. It catches light while drifting up
    # the slope and recedes on the return part of its orbit.
    for start in range(0, len(rest), 21):
        x, y, z = rest[start:start+3]
        phase0 = rng.uniform(0, 2*pi)
        reach = rng.uniform(.10, .25)
        lift = rng.uniform(.039, .113)
        for p in range(start, start+21, 3):
            a, b, h = rest[p:p+3]
            for dst, offset in zip(drift, (0, pi/2)):
                t = phase0 + offset
                size = .79*cos(t)
                dst.extend((a+reach*sin(t)+(a-x)*size, b+.09*cos(t),
                            h + lift*sin(t-.64) + (h-z)*size))
            for dst, offset in zip(eddy, (0, pi/2)):
                t = phase0*4 + offset
                dst.extend((a+.014*sin(t), b, h+.023*cos(t)))
    animated_pair(obj, 'Lift', 1, drift)
    animated_pair(obj, 'Eddy', 3, eddy)


def cirrus():
    # A travelling swell in the high cloud deck. Taper to zero before
    # reaching the horizon so the sun and the glow beneath it stay fixed.
    obj = scene.objects['Periwinkle to apricot']
    rest = positions(obj)
    wave = array('f'), array('f')
    for p in range(0, len(rest), 3):
        x, y, z = rest[p:p+3]
        gain = min(1, max(0, (z-14)/21))
        delay = -.043*x + .071*z
        for dst, offset in zip(wave, (0, pi/2)):
            dst.extend((x+gain*1.83*cos(delay+offset), y, z+gain*.53*sin(delay+offset)))
    animated_pair(obj, 'High wind', 1, wave)


def mist():
    # Advect two noise fields half a loop apart over the existing shaded
    # valley. Each wraps while its weight and first derivative are zero.
    mat = paint.copy()
    mat.name = 'Drifting valley cloud'
    tree = mat.node_tree
    nodes, link = tree.nodes, tree.links.new
    for name in ('Pass', 'Far woods', 'East ridge', 'West ridge', 'Foothills', 'Near spur'):
        scene.objects[name].data.materials[0] = mat

    def node(kind, x, y):
        item = nodes.new('ShaderNode' + kind)
        item.location = x, y
        return item

    scale = node('VectorMath', -990, -560)
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = (16, 38, 1)
    link(nodes['Texture Coordinate'].outputs['Window'], scale.inputs[0])
    # World depth separates the banks on overlapping slopes. In particular,
    # a wisp should never run across a whole row of unrelated crests.
    geometry = node('NewGeometry', -1450, -870)
    depth = node('VectorMath', -1220, -870)
    depth.operation = 'MULTIPLY'
    depth.inputs[1].default_value = (.019, .023, .12)
    link(geometry.outputs['Position'], depth.inputs[0])
    field = node('VectorMath', -990, -890)
    field.operation = 'ADD'
    link(scale.outputs[0], field.inputs[0])
    link(depth.outputs[0], field.inputs[1])
    blend = node('MixRGB', -290, -580)
    blend.inputs[0].driver_add('default_value').driver.expression = f'.5+.5*cos({angle})'
    for i in range(2):
        shift = node('VectorMath', -770, -540-i*340)
        shift.operation = 'ADD'
        link(field.outputs[0], shift.inputs[0])
        move = shift.inputs[1].driver_add('default_value', 0)
        move.driver.expression = f'-1.23*fmod({phase}+{i*.5}, 1)'
        cloud = node('TexNoise', -550, -540-i*340)
        cloud.inputs['Scale'].default_value = 1
        cloud.inputs['Detail'].default_value = 4
        cloud.inputs['Distortion'].default_value = .84
        link(shift.outputs[0], cloud.inputs['Vector'])
        link(cloud.outputs['Fac'], blend.inputs[1+i])
    density = node('Math', -40, -500)
    density.operation = 'MULTIPLY_ADD'
    density.use_clamp = True
    density.inputs[1].default_value = .84
    density.inputs[2].default_value = -.407
    link(blend.outputs[0], density.inputs[0])
    haze = node('MixRGB', 190, -40)
    haze.inputs[2].default_value = (.90, .59, .66, 1)
    link(density.outputs[0], haze.inputs[0])
    link(nodes['Mix (Legacy)'].outputs[0], haze.inputs[1])
    nodes['Emission'].location.x = 410
    nodes['Material Output'].location.x = 640
    link(haze.outputs[0], nodes['Emission'].inputs[0])


drift_pollen()
cirrus()
mist()
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'windflower-wind.blend'), compress=True, relative_remap=False)
