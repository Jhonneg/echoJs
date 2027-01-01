"""Concept still of an ocean world for Starsector: the night side of an emerald water planet, with
dawn on its edge and lightning under the clouds. Not used by the app.

blender -b --python scripts/starsector-stage-ocean.py -- OUT.png [width] [samples]
"""
import math
import os
import sys
from mathutils import Vector

kit = {}
source = os.environ.get('ECHO_STAGE_HELPERS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'starsector-stages.py')
with open(source) as f:
    exec(compile(f.read(), source, 'exec'), kit)
fresh, spot, sky, halo, ball, link, material = (kit[k] for k in ('fresh', 'spot', 'sky', 'halo', 'ball', 'link', 'material'))

RADIUS = 30.0
DISTANCE = 42.5
REACH = math.asin(RADIUS / DISTANCE)


def ray(x, y):
    return spot(x, y, 1.0).normalized()


# The top of the horizon sits here on the picture; the centre lies straight below it, a little to the left.
PEAK = (0.46, 0.365)
_up = ray(*PEAK)
_side = Vector((1, 0, 0.10)).normalized()
_axis = _up.cross(_side).normalized()
CENTRE = (_up * math.cos(REACH) + (_side.cross(_up)).normalized() * -math.sin(REACH))
if CENTRE.z > 0:
    CENTRE = _up * math.cos(REACH) - (_side.cross(_up)).normalized() * -math.sin(REACH)
CENTRE = CENTRE.normalized() * DISTANCE


def ground(x, y):
    """Direction from the planet's centre to the place seen at x, y on the picture."""
    d = ray(x, y)
    along = d.dot(CENTRE)
    gap = along * along - (DISTANCE ** 2 - RADIUS ** 2)
    if gap < 0:
        raise ValueError(f'{x}, {y} is sky')
    return (d * (along - math.sqrt(gap)) - CENTRE).normalized()


def horizon(x):
    """Height of the horizon on the picture at x."""
    low, high = 0.0, 1.0
    for _ in range(40):
        y = (low + high) / 2
        if ray(x, y).angle(CENTRE) > REACH:
            low = y
        else:
            high = y
    return high


def build(name='ocean'):
    s = fresh(name)
    sun_x = 0.70
    dawn = ray(sun_x, horizon(sun_x) - 0.004)
    sky(s, (0.0012, 0.0045, 0.010), (0.010, 0.075, 0.120), ray(0.80, 0.12), 1.25)

    m, n = material('stage-ocean')
    V = lambda op, a, b=(0, 0, 0), out='Vector': n.add('ShaderNodeVectorMath', {0: a, 1: b}, operation=op).outputs[out]
    mul, add, sub = (lambda a, b: n.math('MULTIPLY', a, b)), (lambda a, b: n.math('ADD', a, b)), (lambda a, b: n.math('SUBTRACT', a, b))

    def smooth(x, a, b):
        return n.add('ShaderNodeMapRange', {0: x, 1: a, 2: b, 3: 0.0, 4: 1.0}, interpolation_type='SMOOTHSTEP').outputs[0]

    def tint(t, a, b):
        return n.add('ShaderNodeMix', {0: t, 6: (*a, 1) if isinstance(a, tuple) else a, 7: (*b, 1) if isinstance(b, tuple) else b}, data_type='RGBA').outputs[2]

    def scaled(colour, by):
        return n.add('ShaderNodeVectorMath', {0: colour, 1: n.add('ShaderNodeCombineXYZ', {0: by, 1: by, 2: by}).outputs[0]}, operation='MULTIPLY').outputs[0]

    normal = V('NORMALIZE', n.add('ShaderNodeTexCoord').outputs['Object'])
    # Wind the clouds up around each storm.
    storms = [(ground(0.60, 0.515), 0.145, 4.9), (ground(0.27, 0.53), 0.12, -3.0), (ground(0.83, 0.58), 0.08, 2.6)]
    wound, eyes = normal, None
    for c, size, turns in storms:
        far = V('DISTANCE', normal, c, 'Value')
        near = n.math('EXPONENT', mul(far, -1 / (size * 0.62)))
        wound = n.add('ShaderNodeVectorRotate', {'Vector': wound, 'Axis': c, 'Angle': mul(near, turns)}, rotation_type='AXIS_ANGLE').outputs[0]
        ring = mul(smooth(far, size * 0.06, size * 0.26), n.math('EXPONENT', mul(mul(far, far), -1 / (size * size * 0.8))))
        hole = sub(1.0, smooth(far, size * 0.045, size * 0.12))
        body = sub(mul(ring, 0.30), mul(hole, 0.5))
        eyes = body if eyes is None else add(eyes, body)

    def cloud(p):
        long = n.add('ShaderNodeMapping', {'Vector': p, 'Scale': (1.0, 1.0, 1.9), 'Rotation': (0.35, 0.5, 0.0)}).outputs[0]
        big = n.noise(long, 4.2, 4, 0.52, 0.5)
        fine = n.noise(long, 13.0, 9, 0.60, 0.9)
        return add(add(mul(big, 0.62), mul(fine, 0.40)), mul(eyes, 0.5))

    height = cloud(wound)
    lean = V('ADD', wound, tuple((dawn - _up * 0.2).normalized() * 0.011 + Vector((0.004, 0, 0.006))))
    relief = sub(height, cloud(lean))
    cover = smooth(height, 0.455, 0.65)
    thick = smooth(height, 0.58, 0.82)

    # Water shines from below where the clouds part, brighter in shallow bands.
    deep = n.noise(normal, 7.0, 5, 0.55, 1.3)
    water = tint(smooth(deep, 0.38, 0.68), (0.0004, 0.010, 0.016), (0.001, 0.068, 0.052))
    tops = tint(thick, (0.003, 0.042, 0.050), (0.012, 0.110, 0.098))
    tops = tint(smooth(relief, 0.0, 0.055), tops, (0.035, 0.34, 0.25))
    tops = tint(smooth(mul(relief, -1.0), 0.0, 0.055), tops, (0.0006, 0.012, 0.022))
    colour = tint(cover, water, tops)

    # Dawn: a thin lit strip where the surface turns to the sun.
    facing = V('DOT_PRODUCT', normal, tuple(dawn), 'Value')
    view = V('SCALE', n.add('ShaderNodeNewGeometry').outputs['Incoming'])
    view.node.inputs['Scale'].default_value = -1
    off = V('DISTANCE', view, tuple(dawn), 'Value')
    near_sun = n.math('EXPONENT', mul(off, -5.5))
    strip = mul(smooth(facing, -0.16, 0.01), near_sun)
    warm = tint(smooth(facing, -0.09, 0.0), (0.10, 0.62, 0.55), (1.3, 1.16, 0.98))
    lit = scaled(warm, mul(mul(strip, add(0.25, mul(cover, 1.9))), 2.4))
    colour = V('ADD', colour, lit)

    # Lightning shows through the clouds, never as a bare bolt.
    flashes = [((0.655, 0.555), 0.036, 1.5), ((0.525, 0.575), 0.022, 1.1), ((0.335, 0.525), 0.030, 1.2), ((0.225, 0.585), 0.018, 0.8), ((0.455, 0.44), 0.022, 0.6), ((0.845, 0.59), 0.022, 0.9)]
    for (x, y), size, power in flashes:
        far = V('DISTANCE', normal, ground(x, y), 'Value')
        r = mul(far, 1 / size)
        glow = add(mul(n.math('EXPONENT', mul(mul(r, r), -0.7)), 0.30), mul(n.math('EXPONENT', mul(mul(r, r), -5.0)), 2.0))
        seen = add(0.06, mul(n.math('POWER', smooth(height, 0.40, 0.78), 1.8), 1.7))
        colour = V('ADD', colour, scaled(n.add('ShaderNodeCombineXYZ', {0: 0.46, 1: 0.60, 2: 1.6}).outputs[0], mul(mul(glow, seen), power * 1.15)))

    e = n.add('ShaderNodeEmission', {0: colour, 1: 1.0})
    n.t.links.new(e.outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Surface'])
    link(s, 'ocean-planet', ball('ocean-planet', RADIUS, 512), m, CENTRE)

    # Air, by how close each line of sight passes to the surface.
    m, n = material('stage-air')
    g = n.add('ShaderNodeNewGeometry').outputs
    view = V('SCALE', g['Incoming'])
    view.node.inputs['Scale'].default_value = -1
    along = V('DOT_PRODUCT', view, tuple(CENTRE), 'Value')
    pass_by = n.math('SQRT', sub(DISTANCE ** 2, mul(along, along)))
    above = n.math('DIVIDE', sub(pass_by, RADIUS), 1.0)
    outside = n.math('GREATER_THAN', above, 0.0)
    outer = mul(outside, add(mul(n.math('EXPONENT', mul(above, -6.5)), 0.75), mul(n.math('EXPONENT', mul(above, -1.7)), 0.16)))
    inner = mul(sub(1.0, outside), n.math('EXPONENT', mul(above, 1.15)))
    off = V('DISTANCE', view, tuple(dawn), 'Value')
    near_sun = n.math('EXPONENT', mul(off, -5.0))
    edge = smooth(pass_by, RADIUS * 1.055, RADIUS * 1.02)
    teal = scaled(n.add('ShaderNodeCombineXYZ', {0: 0.03, 1: 0.62, 2: 0.55}).outputs[0], mul(add(outer, mul(inner, 0.42)), add(0.20, mul(near_sun, 1.5))))
    hot = mul(n.math('EXPONENT', mul(n.math('ABSOLUTE', above), -9.0)), n.math('POWER', near_sun, 1.5))
    white = scaled(n.add('ShaderNodeCombineXYZ', {0: 1.25, 1: 1.18, 2: 1.05}).outputs[0], mul(hot, 3.2))
    front = sub(1.0, g['Backfacing'])
    e = n.add('ShaderNodeEmission', {0: V('ADD', teal, white), 1: mul(front, edge)}).outputs[0]
    clear = n.add('ShaderNodeBsdfTransparent').outputs[0]
    n.t.links.new(n.add('ShaderNodeAddShader', {0: e, 1: clear}).outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Surface'])
    link(s, 'ocean-air', ball('ocean-air', RADIUS * 1.06, 256), m, CENTRE)

    # The sun just clears the edge.
    at = dawn * 12
    halo(s, 'ocean-sun', at, 0.34, (1.0, 0.98, 0.94), 16, 5)
    halo(s, 'ocean-sun-wide', at * 0.99, 3.6, (0.35, 0.95, 0.92), 0.34, 7)
    halo(s, 'ocean-sun-streak', at * 0.98, 4.6, (0.85, 1.0, 0.97), 1.6, 5, 0.012)
    return s


def render(name, path, width=1920, samples=160):
    kit['render'](name, path, width, samples)


if __name__ == '__main__' and '--' in sys.argv:
    args = sys.argv[sys.argv.index('--') + 1:]
    build('ocean')
    render('ocean', os.path.abspath(args[0]), int(args[1]) if len(args) > 1 else 1920, int(args[2]) if len(args) > 2 else 160)
