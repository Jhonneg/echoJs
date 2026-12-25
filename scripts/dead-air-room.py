"""Dead Air, the dark room. Run from the repository root with Blender 5.3.

ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup --python-exit-code 1 -P scripts/dead-air-room.py -- OUT [--view wide|tall] [--eye left|middle|right] [--width 2560] [--samples 256] [--passes a,b] [--blend FILE] [--shape FILE.glb]

The television is the only light in the room that changes, and light adds up. So the room is
rendered once for each quarter of the screen glowing white, once for the street light through
the blinds and once for the small lamps on the equipment. The scene multiplies each picture by
the live colour of its light and adds them, which gives the exact bounce light of any picture.
Every pass is a square-root encoded 16-bit PNG.

The scene projects these pictures back onto the same room as 3D geometry (--shape), so the
viewer can move. The left and right eyes fill in what the middle one cannot see.
"""
from math import atan, cos, exp, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Euler, Matrix, Vector

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError('Use a fresh background Blender process.')
args = sys.argv[sys.argv.index('--') + 1:]
def option(name, default):
    return args[args.index('--' + name) + 1] if '--' + name in args else default
out = Path(args[0]).resolve()
out.mkdir(parents=True, exist_ok=True)
view, eye_name = option('view', 'wide'), option('eye', 'middle')
width = int(option('width', '2560'))
samples = int(option('samples', '256'))
PASSES = ['tl', 'tr', 'bl', 'br', 'street', 'lamps']
passes = option('passes', ','.join(PASSES)).split(',')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = Random(8)
rand = rng.uniform

# Shared with src/scenes/dead-air/frame.ts. Metres, Z up, the camera looks along +Y.
CAMERA = Vector((0, -4.2, .85))
VIEWS = {'wide': (-.50, 1.40, 2.4), 'tall': (-1.30, 1.85, .56)}  # window at the screen plane: bottom, top, aspect
EYES = {'left': -.36, 'middle': 0, 'right': .36}
SCREEN = (.88, .66, .74, .05)  # width, height, centre height, bulge toward the viewer


# --- Materials -------------------------------------------------------------------------

def material(name, color, rough=.5, metal=0., noise=0., scale=8., bump=0., spec=.5, coat=0., sheen=0., stretch=(1, 1, 1)):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Sheen Weight'].default_value = sheen
    if noise or bump:
        coords, mapping, tex = (nodes.new(k) for k in ('ShaderNodeTexCoord', 'ShaderNodeMapping', 'ShaderNodeTexNoise'))
        mapping.inputs['Scale'].default_value = stretch
        tex.inputs['Scale'].default_value = scale
        tex.inputs['Detail'].default_value = 8
        links.new(coords.outputs['Object'], mapping.inputs[0])
        links.new(mapping.outputs[0], tex.inputs['Vector'])
        if noise:
            ramp = nodes.new('ShaderNodeValToRGB')
            ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .3, .72
            ramp.color_ramp.elements[0].color = (*[c * (1 - noise) for c in color], 1)
            ramp.color_ramp.elements[1].color = (*[min(1, c * (1 + noise)) for c in color], 1)
            links.new(tex.outputs[0], ramp.inputs[0])
            links.new(ramp.outputs[0], b.inputs['Base Color'])
            wear = nodes.new('ShaderNodeMapRange')
            wear.inputs['To Min'].default_value, wear.inputs['To Max'].default_value = max(.04, rough - .16), min(1, rough + .2)
            links.new(tex.outputs[0], wear.inputs[0])
            links.new(wear.outputs[0], b.inputs['Roughness'])
        if bump:
            node = nodes.new('ShaderNodeBump')
            node.inputs['Strength'].default_value = bump
            node.inputs['Distance'].default_value = .01
            links.new(tex.outputs[0], node.inputs['Height'])
            links.new(node.outputs[0], b.inputs['Normal'])
    return m


def emitter(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    n.clear()
    e, o = n.new('ShaderNodeEmission'), n.new('ShaderNodeOutputMaterial')
    e.inputs[0].default_value, e.inputs[1].default_value = (*color, 1), strength
    m.node_tree.links.new(e.outputs[0], o.inputs[0])
    m['strength'] = strength
    return m


def planks():
    m = material('Floorboards', (.05, .026, .014), .24, noise=.65, scale=3, bump=.12, stretch=(9, .6, 1))
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    coords, turn, brick = (nodes.new(k) for k in ('ShaderNodeTexCoord', 'ShaderNodeMapping', 'ShaderNodeTexBrick'))
    turn.inputs['Rotation'].default_value = (0, 0, pi / 2)
    brick.inputs['Scale'].default_value = 1
    brick.inputs['Brick Width'].default_value, brick.inputs['Row Height'].default_value = 1.7, .125
    brick.inputs['Mortar Size'].default_value = .0025
    brick.inputs['Color1'].default_value, brick.inputs['Color2'].default_value = (.45, .45, .45, 1), (1.25, 1.15, 1.05, 1)
    brick.inputs['Mortar'].default_value = (.02, .02, .02, 1)
    links.new(coords.outputs['Object'], turn.inputs[0])
    links.new(turn.outputs[0], brick.inputs['Vector'])
    mix = nodes.new('ShaderNodeMix')
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs[0].default_value = 1
    grain = b.inputs['Base Color'].links[0].from_socket
    links.new(grain, mix.inputs[6])
    links.new(brick.outputs[0], mix.inputs[7])
    links.new(mix.outputs[2], b.inputs['Base Color'])
    return m


def wallpaper():
    # Faded stripes with a small repeated diamond, darker where damp has crept up.
    m = material('Wallpaper', (.075, .105, .085), .82, noise=.45, scale=1.6, bump=.05)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    coords, split = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeSeparateXYZ')
    links.new(coords.outputs['Object'], split.inputs[0])
    def maths(op, a, c=None):
        n = nodes.new('ShaderNodeMath')
        n.operation = op
        for i, v in enumerate((a, c)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: links.new(v, n.inputs[i])
        return n.outputs[0]
    x, z = split.outputs[0], split.outputs[2]
    stripe = maths('GREATER_THAN', maths('SINE', maths('MULTIPLY', x, 2 * pi / .24)), .2)
    diamond = maths('GREATER_THAN', maths('MULTIPLY', maths('SINE', maths('MULTIPLY', x, 2 * pi / .24)), maths('SINE', maths('MULTIPLY', z, 2 * pi / .3))), .82)
    level = maths('ADD', maths('ADD', .72, maths('MULTIPLY', stripe, .3)), maths('MULTIPLY', diamond, .9))
    mix = nodes.new('ShaderNodeMix')
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs[0].default_value = 1
    links.new(b.inputs['Base Color'].links[0].from_socket, mix.inputs[6])
    links.new(level, mix.inputs[7])
    links.new(mix.outputs[2], b.inputs['Base Color'])
    return m


M = {
    'floor': planks(), 'wall': wallpaper(),
    'side': material('Plaster', (.085, .09, .085), .85, noise=.4, scale=2.5, bump=.15),
    'panel': material('Panelling', (.05, .024, .012), .42, noise=.5, scale=4, stretch=(6, 6, .7), bump=.05),
    'wood': material('Walnut', (.24, .095, .036), .3, noise=.55, scale=3.2, stretch=(.8, 5, 9), coat=.35),
    'black': material('Black plastic', (.014, .014, .016), .42, noise=.2, scale=30, bump=.04),
    'grey': material('Grey plastic', (.085, .083, .078), .5, noise=.25, scale=14, bump=.03),
    'beige': material('Yellowed plastic', (.27, .225, .15), .5, noise=.22, scale=10, bump=.03),
    'red': material('Red plastic', (.26, .022, .014), .32, noise=.2, scale=12),
    'teal': material('Teal plastic', (.03, .14, .15), .36, noise=.2, scale=12),
    'chrome': material('Chrome', (.72, .72, .74), .16, 1),
    'brass': material('Brass', (.62, .4, .16), .3, 1, noise=.3, scale=20),
    'glass': material('Dead screen', (.012, .015, .016), .09, spec=.7, coat=.6),
    'rubber': material('Cable', (.012, .012, .013), .38, spec=.6),
    'cable-red': material('Red cable', (.25, .018, .015), .4), 'cable-yellow': material('Yellow cable', (.38, .22, .02), .4),
    'cable-white': material('White cable', (.4, .39, .36), .45),
    'cloth': material('Speaker cloth', (.03, .024, .019), .95, noise=.3, scale=260, bump=.5),
    'cone': material('Speaker cone', (.022, .021, .021), .7, noise=.2, scale=20),
    'leaf': material('Leaf', (.02, .085, .035), .36, noise=.4, scale=9, coat=.25),
    'pot': material('Clay', (.22, .085, .045), .75, noise=.3, scale=10, bump=.1),
    'paper': material('Tape label', (.5, .46, .37), .8), 'mug': material('Mug', (.5, .47, .4), .25, coat=.4),
    'lamp-red': emitter('Red lamp', (1, .05, .02), 60), 'lamp-green': emitter('Green lamp', (.1, 1, .25), 45),
    'lamp-amber': emitter('Amber window', (1, .42, .09), 5.5),
}


# --- Shapes ----------------------------------------------------------------------------

def mesh(name, vertices, faces, mat, smooth=False, matrix=None, uv=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(v) for v in vertices], [], faces)
    data.validate()
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    if matrix is not None: obj.matrix_world = matrix
    if mat: data.materials.append(mat)
    if smooth:
        for p in data.polygons: p.use_smooth = True
    if uv:
        layer = data.uv_layers.new()
        for loop in data.loops: layer.data[loop.index].uv = uv[loop.vertex_index]
    return obj


def edge_split(obj, angle=.6):
    mod = obj.modifiers.new('Edges', 'EDGE_SPLIT')
    mod.split_angle = angle
    return obj


def box(name, size, at, mat, bevel=.006, matrix=Matrix(), turn=0):
    x, y, z = (s / 2 for s in size)
    v = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    obj = mesh(name, v, f, mat, matrix=matrix @ Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z'))
    if bevel:
        mod = obj.modifiers.new('Bevel', 'BEVEL')
        mod.width, mod.segments = bevel, 3
        for p in obj.data.polygons: p.use_smooth = True
        obj.modifiers.new('Normals', 'WEIGHTED_NORMAL')
    return obj


def rounded(w, h, r, count=10):
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    points = []
    for cx, cz, start in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, pi/2), (-w/2+r, -h/2+r, pi), (w/2-r, -h/2+r, 1.5*pi)):
        points += [(cx + r * cos(start + i * pi / 2 / count), cz + r * sin(start + i * pi / 2 / count)) for i in range(count + 1)]
    return points


def loft(name, loops, mat, matrix=Matrix(), close=True):
    """Join rounded rectangles (width, height, radius, y, x offset, z offset) into one shell."""
    vertices, faces = [], []
    for w, h, r, y, *offset in loops:
        ox, oz = offset or (0, 0)
        vertices += [(x + ox, y, z + oz) for x, z in rounded(w, h, r)]
    n = len(vertices) // len(loops)
    for k in range(len(loops) - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append((k*n+i, k*n+j, (k+1)*n+j, (k+1)*n+i))
    if close: faces.append(tuple(range(n)))
    return edge_split(mesh(name, vertices, faces, mat, True, matrix), .5)


def bulge(x, z, w, h, depth):
    return depth * max(0, 1 - (2*x/w)**2) * max(0, 1 - (2*z/h)**2)


def glass(name, w, h, depth, mat, matrix, radius=.09, lift=0.):
    """A tube face: rounded edge, curving toward the viewer in the middle."""
    rim, vertices, uv, rings = rounded(w, h, radius), [], [], 16
    for k in range(rings):
        s = 1 - k / rings
        for x, z in rim:
            vertices.append((x*s, -bulge(x*s, z*s, w, h, depth) - lift, z*s))
            uv.append((x*s/w + .5, z*s/h + .5))
    vertices.append((0, -depth - lift, 0))
    uv.append((.5, .5))
    n, faces = len(rim), []
    for k in range(rings - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append((k*n+i, k*n+j, (k+1)*n+j, (k+1)*n+i))
    faces += [((rings-1)*n+i, (rings-1)*n+(i+1) % n, rings*n) for i in range(n)]
    return mesh(name, vertices, faces, mat, True, matrix, uv)


def cylinder(name, radius, depth, at, mat, matrix=Matrix(), axis='Y', sides=32, top=None):
    top = radius if top is None else top
    v, f = [], []
    for end, r in ((-.5, top), (.5, radius)):
        for i in range(sides):
            a = 2 * pi * i / sides
            v.append((r*cos(a), end*depth, r*sin(a)) if axis == 'Y' else (r*cos(a), r*sin(a), -end*depth))
    f += [(i, (i+1) % sides, sides+(i+1) % sides, sides+i) for i in range(sides)]
    f += [tuple(range(sides)), tuple(range(2*sides-1, sides-1, -1))]
    return edge_split(mesh(name, v, f, mat, True, matrix @ Matrix.Translation(at)), .5)


def tube(name, points, radius, mat, taper=False, matrix=None):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.resolution_u = '3D', radius, 3, 10
    curve.use_fill_caps = True
    spline = curve.splines.new('NURBS')
    spline.points.add(len(points) - 1)
    spline.use_endpoint_u, spline.order_u = True, 4
    for i, (p, target) in enumerate(zip(points, spline.points)):
        target.co = (*p, 1)
        if taper: target.radius = 1 - .75 * i / (len(points) - 1)
    curve.materials.append(mat)
    obj = bpy.data.objects.new(name, curve)
    scene.collection.objects.link(obj)
    if matrix is not None: obj.matrix_world = matrix
    return obj


# --- The room --------------------------------------------------------------------------

BACK, SIDE, FRONT, TOP = 1.0, 2.75, -5.2, 2.75
mesh('Floor', [(-SIDE, FRONT, 0), (SIDE, FRONT, 0), (SIDE, BACK, 0), (-SIDE, BACK, 0)], [(0, 1, 2, 3)], M['floor'])
mesh('Back wall', [(-SIDE, BACK, 0), (SIDE, BACK, 0), (SIDE, BACK, TOP), (-SIDE, BACK, TOP)], [(0, 1, 2, 3)], M['wall'])
for s in (-1, 1):
    mesh('Side wall', [(s*SIDE, FRONT, 0), (s*SIDE, BACK, 0), (s*SIDE, BACK, TOP), (s*SIDE, FRONT, TOP)], [(0, 1, 2, 3)], M['side'])
mesh('Ceiling', [(-SIDE, FRONT, TOP), (SIDE, FRONT, TOP), (SIDE, BACK, TOP), (-SIDE, BACK, TOP)], [(0, 1, 2, 3)], M['side'])
box('Dado rail', (2*SIDE, .05, .06), (0, BACK-.025, 1.02), M['panel'])
box('Skirting', (2*SIDE, .03, .16), (0, BACK-.015, .08), M['panel'])
for i in range(23):
    box('Panel', (.2, .025, .84), (-SIDE + .12 + i*.24, BACK-.012, .58), M['panel'], .012)


def television(at, w, h, turn=0., tilt=0., case='grey', style=0, lean=0., alive=False):
    """One set. `at` is the middle of its foot; it faces the viewer until turned."""
    face = Matrix.Translation(at) @ Euler((tilt, lean, turn)).to_matrix().to_4x4() @ Matrix.Translation((0, 0, h/2))
    depth = min(.62, .62*w)
    side = .055*w                                      # bezel beside the screen
    if alive: sw, sh, sz = SCREEN[0], SCREEN[1], SCREEN[2] - at[2] - h/2
    elif style == 1: sw, sh, sz = w*.7, h*.8, 0        # dials beside the screen
    else: sw, sh, sz = w - 2.4*side, h*.74, h*.075     # grille below it
    sx = -w*.115 if style == 1 else 0
    skin = M[case]
    trim = M['black'] if case != 'black' else M['grey']
    loft('Case', [(w*.52, h*.5, .05, depth, 0, -h*.06), (w*.62, h*.62, .06, depth*.8, 0, -h*.05), (w*.96, h*.95, .05, depth*.36), (w, h, .035, depth*.3),
                  (w, h, .035, .012), (w-.012, h-.012, .03, 0)], skin, face)
    # The front plate is a ring from the case to the edge of the glass, stepping inward.
    loft('Front', [(w-.012, h-.012, .03, 0), (w-.035, h-.035, .024, -.008), (sw+.085, sh+.085, .075, -.008, sx, sz)], skin, face, False)
    loft('Bezel', [(sw+.085, sh+.085, .075, -.008, sx, sz), (sw+.075, sh+.075, .072, -.014, sx, sz),
                   (sw+.055, sh+.055, .068, -.018, sx, sz), (sw+.03, sh+.03, .062, -.014, sx, sz), (sw-.004, sh-.004, .056, .022, sx, sz)], trim, face, False)
    tubeface = face @ Matrix.Translation((sx, .012, sz))
    screen = glass('Glass', sw, sh, SCREEN[3] if alive else .055*sw, M['glass'], tubeface, .058 if alive else .07*sw+.01)
    if style == 1:
        px = w*.375
        for k, r in enumerate((.055, .042)):
            cylinder('Dial', r*w/.8, .03, (px, -.022, h*(.27 - .27*k)), M['chrome'], face, top=r*w/.8*.86)
            box('Pointer', (.008, .012, r*w/.8*1.5), (px, -.04, h*(.27 - .27*k)), M['black'], .002, face @ Matrix.Translation((px, 0, h*(.27-.27*k))) @ Matrix.Rotation(rand(-2, 2), 4, 'Y') @ Matrix.Translation((-px, 0, -h*(.27-.27*k))))
        for k in range(7): box('Slat', (w*.17, .012, .007), (px, -.012, -h*(.16 + .038*k)), M['chrome'] if k == 0 else skin, .002, face)
    else:
        low = (-h/2 + sz - sh/2) / 2 - .002
        for k in range(18 if alive else 12):
            box('Slat', (.012, .01, max(.02, (h/2 + sz - sh/2)*.42)), (-w*.36 + k*.022, -.012, low), trim, .002, face)
        for k in range(4 if alive else 3):
            cylinder('Knob', .02 if alive else .013, .03, (w*(.2 + .065*k), -.02, low), M['chrome'] if alive else skin, face, top=.016 if alive else .01)
        cylinder('Lamp', .005, .008, (w*.135, -.012, low), M['lamp-red'] if alive else M['black'], face, sides=12)
    if case == 'wood' or alive:
        loft('Chrome edge', [(w+.004, h+.004, .036, .02), (w+.01, h+.01, .037, .008), (w-.004, h-.004, .033, -.004), (w-.022, h-.022, .028, -.004)], M['chrome'], face, False)
    if rng.random() < .75 and h > .3:
        for k in range(4): box('Vent', (w*.4, .006, .004), (0, depth*.5 + k*.02, h/2*.94), M['black'], 0, face)
    return face, screen


def aerial(face, h, spread=(.5, -.62), length=.62):
    base = face @ Vector((0, .2, h/2 + .015))
    cylinder('Aerial foot', .06, .035, base, M['black'], axis='Z', top=.045)
    for s in spread:
        tip = base + Vector((sin(s)*length, rand(-.08, .08), cos(s)*length))
        tube('Aerial', [base, base.lerp(tip, .5), tip], .0036, M['chrome'], True)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.008, location=tip, segments=12, ring_count=8)
        bpy.context.object.data.materials.append(M['chrome'])


# The set stands on a long, low board with one recorder under it.
W, H = 1.12, .94
box('Board', (1.9, .6, .04), (0, .27, .19), M['wood'], .008)
for x in (-.93, -.36, .36, .93): box('Leg', (.035, .56, .17), (x, .27, .085), M['wood'])
box('Back', (1.86, .02, .17), (0, .54, .085), M['black'])


def recorder(at, w, kind, turn=0.):
    m = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z')
    h = {'vcr': .095, 'amp': .135, 'deck': .11}[kind]
    skin = M['black' if kind != 'amp' else 'grey']
    box('Recorder', (w, .34, h), (0, .17, h/2), skin, .004, m)
    box('Recorder face', (w*.98, .012, h*.9), (0, -.004, h/2), M['chrome'] if kind == 'amp' else skin, .003, m)
    if kind == 'vcr':
        box('Slot', (w*.42, .006, h*.3), (-w*.22, -.011, h*.66), M['grey'], .002, m)
        clock(m, w*.2, h*.6, h*.26)
        for k in range(6): box('Key', (.022, .008, .009), (-w*.38 + k*.032, -.012, h*.24), M['grey'], .002, m)
    elif kind == 'amp':
        for k in range(2): box('Meter', (w*.17, .004, h*.42), (-w*.33 + k*w*.2, -.012, h*.6), M['lamp-amber'], 0, m)
        for k in range(2): tube('Needle', [(-w*.33 + k*w*.2, -.016, h*.41), (-w*.33 + k*w*.2 + rand(-.03, .02), -.016, h*.74)], .0012, M['black'], matrix=m)
        cylinder('Volume', .034, .03, (w*.34, -.02, h*.54), M['black'], m, top=.03)
        for k in range(4): cylinder('Knob', .011, .02, (w*(.02 + k*.065), -.016, h*.34), M['black'], m, sides=20)
    else:
        for x in (-.13, .13): cylinder('Reel', .038, .01, (x*w*2, -.012, h*.52), M['chrome'], m)
        box('Lamp', (.012, .006, .006), (w*.42, -.012, h*.7), M['lamp-red'], 0, m)
    return h


SEGMENTS = {'1': 'bc', '2': 'abged', '0': 'abcdef'}
def clock(m, x, z, size):
    """12:00, for ever."""
    t, w = size*.12, size*.5
    spots = {'a': (0, 1), 'b': (.5, .5), 'c': (.5, -.5), 'd': (0, -1), 'e': (-.5, -.5), 'f': (-.5, .5), 'g': (0, 0)}
    for digit, at in zip('1200', (0, 1, 2.35, 3.35)):
        for s in SEGMENTS[digit]:
            sx, sz = spots[s]
            flat = s in 'adg'
            box('Segment', (w*.8 if flat else t, .003, t if flat else w*.8), (x + at*size*.8 + sx*w, -.013, z + sz*w), M['lamp-green'], 0, m)
    for dz in (-.25, .25): box('Colon', (t, .003, t), (x + 1.68*size*.8, -.013, z + dz*size), M['lamp-green'], 0, m)


recorder((0, .03, .012), .62, 'vcr')
living, tube_glass = television((0, 0, .21), W, H, case='wood', alive=True)
aerial(living, H, length=.5)
plate = bpy.data.curves.new('Badge', 'FONT')
plate.body, plate.size, plate.extrude, plate.align_x, plate.space_character = 'ECHO', .036, .003, 'CENTER', 1.4
plate.materials.append(M['paper'])
badge = bpy.data.objects.new('Badge', plate)
scene.collection.objects.link(badge)
badge.matrix_world = living @ Matrix.Translation((.06, -.013, -.385)) @ Matrix.Rotation(pi/2, 4, 'X')


# A few leads wander off into the dark.
def run(points, kind, radius):
    tube('Cable', points, radius, M[kind])


for kind, radius, points in (
        ('rubber', .008, [(-.5, .5, .1), (-.98, .42, .02), (-1.25, .02, .009), (-1.05, -.5, .009), (-1.6, -.72, .009), (-2.7, -.4, .009)]),
        ('cable-red', .0045, [(-.3, .5, .1), (-1.02, .5, .02), (-1.42, .16, .006), (-1.2, -.3, .006), (-1.62, -.5, .006), (-2.7, -.62, .006)]),
        ('cable-yellow', .0045, [(-.3, .5, .1), (-1.04, .52, .02), (-1.5, .2, .006), (-1.3, -.24, .006), (-1.7, -.44, .006), (-2.7, -.5, .006)]),
        ('rubber', .0065, [(.5, .5, .1), (1.0, .45, .02), (1.35, .3, .008), (1.75, .42, .008), (1.9, .9, .02), (1.9, .98, .3)])):
    run(points, kind, radius)


def tabby():
    m = material('Tabby', (.034, .028, .025), .78, noise=.35, scale=150, bump=.12, sheen=.22)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    coords, wave, ramp, mix = (nodes.new(k) for k in ('ShaderNodeTexCoord', 'ShaderNodeTexWave', 'ShaderNodeValToRGB', 'ShaderNodeMix'))
    wave.bands_direction = 'Z'
    for key, value in (('Scale', 9), ('Distortion', 3.2), ('Detail', 2), ('Detail Scale', 1.6)): wave.inputs[key].default_value = value
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .3, .6
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (.28, .26, .26, 1), (1, 1, 1, 1)
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs[0].default_value = 1
    links.new(coords.outputs['Object'], wave.inputs['Vector'])
    links.new(wave.outputs['Fac'], ramp.inputs[0])
    links.new(b.inputs['Base Color'].links[0].from_socket, mix.inputs[6])
    links.new(ramp.outputs[0], mix.inputs[7])
    links.new(mix.outputs[2], b.inputs['Base Color'])
    return m


def cat(at, turn):
    """Seen from behind, watching. Overlapping solids melted into one skin, so nothing looks stuck on."""
    vertices, faces = [], []

    def solid(rings):
        start, n = len(vertices), len(rings[0])
        for ring in rings: vertices.extend(ring)
        for j in range(len(rings) - 1):
            for i in range(n):
                k = (i + 1) % n
                faces.append((start + j*n + i, start + j*n + k, start + (j+1)*n + k, start + (j+1)*n + i))
        faces.append(tuple(start + i for i in reversed(range(n))))
        faces.append(tuple(start + (len(rings) - 1)*n + i for i in range(n)))

    def egg(c, r, lean=0.):
        spin = Matrix.Rotation(lean, 3, 'X')
        rows = [-pi/2 + .06 + (pi - .12)*j/18 for j in range(19)]
        solid([[Vector(c) + spin @ Vector((r[0]*cos(t)*cos(a), r[1]*cos(t)*sin(a), r[2]*sin(t))) for a in (k*pi/14 for k in range(28))] for t in rows])

    egg((0, -.04, .09), (.09, .084, .092))                       # rump
    egg((0, -.004, .165), (.083, .078, .15), -.2)                 # back
    egg((0, .045, .262), (.064, .058, .078), -.25)                 # shoulders
    egg((0, .07, .322), (.05, .05, .056))                          # neck
    egg((0, .09, .376), (.065, .06, .051))                         # skull
    egg((0, .138, .358), (.024, .026, .019))                       # muzzle
    for s in (-1, 1):
        egg((s*.054, .01, .075), (.055, .098, .08), .15)           # haunch
        egg((s*.026, .1, .358), (.04, .04, .034))                 # cheek
        egg((s*.03, .088, .13), (.023, .026, .13), .06)            # front leg
        egg((s*.03, .118, .014), (.021, .032, .015))               # paw
        egg((s*.088, .075, .015), (.022, .046, .017))              # hind foot
        ear = Matrix.Translation((s*.039, .084, .406)) @ Matrix.Rotation(s*.3, 4, 'Y') @ Matrix.Rotation(-s*.35, 4, 'Z')
        solid([[ear @ Vector((.033*w*cos(a), .013*w*sin(a) + .01*t*t, -.014 + .068*t)) for a in (k*pi/10 for k in range(20))]
               for t in (k/12 for k in range(13)) for w in ((1 - t**1.35)*.93 + .07,)])
    # The tail starts well inside the rump and curls round on the floor to a soft tip.
    path = [Vector(p) for p in ((-.01, -.05, .06), (.02, -.115, .036), (.1, -.158, .023), (.19, -.14, .021), (.25, -.07, .02), (.262, .015, .019), (.225, .075, .018))]
    ends = [path[0]*2 - path[1], *path, path[-1]*2 - path[-2]]
    line = []
    for i in range(1, len(ends) - 2):
        p, q, r, u = ends[i-1:i+3]
        line += [.5*((2*q) + (r - p)*t + (2*p - 5*q + 4*r - u)*t*t + (3*q - p - 3*r + u)*t**3) for t in (k/14 for k in range(14))]
    line.append(ends[-2])
    rings = []
    for i, p in enumerate(line):
        t = i/(len(line) - 1)
        ahead = (line[min(i+1, len(line)-1)] - line[max(i-1, 0)]).normalized()
        side = ahead.cross(Vector((0, 0, 1))).normalized()
        thick = (.024 - .007*t)*max(.12, min(1, (1 - t)/.07))**.5
        rings.append([p + thick*(side*cos(a) + side.cross(ahead)*sin(a)) for a in (k*pi/8 for k in range(16))])
    solid(rings)

    raw = bpy.data.meshes.new('Cat')
    raw.from_pydata([tuple(v) for v in vertices], [], faces)
    obj = bpy.data.objects.new('Cat', raw)
    scene.collection.objects.link(obj)
    melt, soft = obj.modifiers.new('Melt', 'REMESH'), obj.modifiers.new('Soft', 'SMOOTH')
    melt.mode, melt.voxel_size, melt.use_smooth_shade = 'VOXEL', .0045, True
    soft.factor, soft.iterations = .5, 7
    bpy.context.view_layer.update()
    skin = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    obj.modifiers.clear()
    obj.data = skin
    skin.materials.clear()
    skin.materials.append(tabby())
    obj.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z')


cat((.63, -.6, 0), .36)


# --- Lights ----------------------------------------------------------------------------

def quarter(kind):
    """The screen's own glow, split into four soft quarters that add up to an even white."""
    m = bpy.data.materials.new('Glow ' + kind)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    nodes.clear()
    uv, split, facing, clear, glow, mix, output = (nodes.new(k) for k in ('ShaderNodeUVMap', 'ShaderNodeSeparateXYZ', 'ShaderNodeNewGeometry', 'ShaderNodeBsdfTransparent', 'ShaderNodeEmission', 'ShaderNodeMixShader', 'ShaderNodeOutputMaterial'))
    links.new(uv.outputs[0], split.inputs[0])
    weights = []
    for axis, high in ((0, kind[1] == 'r'), (1, kind[0] == 't')):
        n = nodes.new('ShaderNodeMapRange')  # matches bilinear sampling of a 2 × 2 picture
        n.inputs['From Min'].default_value, n.inputs['From Max'].default_value = .25, .75
        n.inputs['To Min'].default_value, n.inputs['To Max'].default_value = (0, 1) if high else (1, 0)
        links.new(split.outputs[axis], n.inputs[0])
        weights.append(n.outputs[0])
    times = nodes.new('ShaderNodeMath')
    times.operation = 'MULTIPLY'
    for i in (0, 1): links.new(weights[i], times.inputs[i])
    bright = nodes.new('ShaderNodeMath')
    bright.operation, bright.inputs[1].default_value = 'MULTIPLY', 40
    links.new(times.outputs[0], bright.inputs[0])
    links.new(bright.outputs[0], glow.inputs[1])
    links.new(facing.outputs['Backfacing'], mix.inputs[0])
    links.new(glow.outputs[0], mix.inputs[1])
    links.new(clear.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], output.inputs[0])
    return m


glow = glass('Glow', SCREEN[0], SCREEN[1], SCREEN[3], None, tube_glass.matrix_world, .058, .002)
glow.visible_camera = glow.visible_shadow = False
glow.data.materials.append(None)
glows = {k: quarter(k) for k in ('tl', 'tr', 'bl', 'br')}

# Street light from behind the viewer, through a window with slatted blinds.
street = bpy.data.lights.new('Street', 'SPOT')
street.energy, street.spot_size, street.spot_blend, street.shadow_soft_size = 30000, .5, .2, .03
street.color = (.42, .72, 1)
street_lamp = bpy.data.objects.new('Street', street)
scene.collection.objects.link(street_lamp)
origin, target = Vector((-5.4, -8.6, 4.6)), Vector((.55, .8, 1.15))
street_lamp.matrix_world = Matrix.Translation(origin) @ (target - origin).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
gate = origin.lerp(target, .4)
frame = Matrix.Translation(gate) @ (target - origin).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
blind = M['black']
for k in range(-13, 14):
    if k == 4: continue                             # one slat is missing
    slat = box('Slat', (1.7, .034, .002), (0, k*.052, 0), blind, 0, frame @ Matrix.Rotation(rand(-.012, .012) + (.05 if k == -3 else 0), 4, 'Z'))
for x in (-.98, 0, .98): box('Frame', (.1 if x else .035, 1.6, .02), (x*.82, 0, .02), blind, 0, frame)
for s in (-1, 1): box('Frame', (2.4, 1.2, .02), (0, s*1.28, .02), blind, 0, frame)
for s in (-1, 1): box('Frame', (1.2, 3, .02), (s*1.42, 0, .02), blind, 0, frame)
for obj in scene.objects:                           # the front and the walls must not block it
    if obj.name.startswith(('Side wall', 'Ceiling')): obj.visible_shadow = False
# A pale window for the dead glass to reflect.
pane = bpy.data.lights.new('Pane', 'AREA')
pane.shape, pane.size, pane.size_y, pane.energy, pane.color = 'RECTANGLE', 1.5, 1.1, 16, (.42, .72, 1)
pane_lamp = bpy.data.objects.new('Pane', pane)
scene.collection.objects.link(pane_lamp)
at = Vector((-2.2, -5.0, 2.0))
pane_lamp.matrix_world = Matrix.Translation(at) @ (Vector((.2, 0, .9)) - at).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
pane_lamp.visible_camera = False

world = bpy.data.worlds.new('Dark')
scene.world = world
world.use_nodes = True
for n in world.node_tree.nodes:
    if n.type == 'BACKGROUND': n.inputs[1].default_value = 0

# --- Camera and render -----------------------------------------------------------------

bottom, top, aspect = VIEWS[view]
camera = bpy.data.cameras.new('Viewer')
eye = bpy.data.objects.new('Viewer', camera)
scene.collection.objects.link(eye)
scene.camera = eye
eye.matrix_world = Matrix.Translation(CAMERA + Vector((EYES[eye_name], 0, 0))) @ Matrix.Rotation(pi/2, 4, 'X')
tall = top - bottom
camera.sensor_fit = 'VERTICAL'
camera.angle_y = 2*atan(tall / 2 / -CAMERA.y)
camera.shift_y = ((top + bottom)/2 - CAMERA.z) / tall
# The window stays put when the eye moves, like looking through a real one.
camera.shift_x = -EYES[eye_name] / tall

render = scene.render
render.engine = 'CYCLES'
render.resolution_x, render.resolution_y = width, round(width/aspect)
render.resolution_percentage = 100
render.image_settings.file_format, render.image_settings.color_mode, render.image_settings.color_depth = 'PNG', 'RGB', '16'
scene.view_settings.view_transform = 'Raw'
cycles = scene.cycles
cycles.max_bounces, cycles.diffuse_bounces, cycles.glossy_bounces, cycles.transparent_max_bounces = 6, 4, 4, 8
cycles.sample_clamp_indirect = 4
cycles.caustics_reflective = cycles.caustics_refractive = False
cycles.use_adaptive_sampling, cycles.adaptive_threshold = True, .012
cycles.use_denoising, cycles.denoiser = True, 'OPENIMAGEDENOISE'
preferences = bpy.context.preferences.addons['cycles'].preferences
for backend in ('OPTIX', 'CUDA'):
    try:
        preferences.compute_device_type = backend
        preferences.refresh_devices()
        found = [d for d in preferences.devices if d.type == backend]
        for d in preferences.devices: d.use = d.type == backend
        if found:
            cycles.device = 'GPU'
            print('Rendering on', backend)
            break
    except TypeError:
        continue

blend = option('blend', '')
if blend:
    glow.data.materials[0] = glows['tl']
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(blend).resolve()), compress=True)

def export_shape(path):
    """The room as bare positions, without the backs that no eye can see, plus the live glass."""
    eyes = [CAMERA + Vector((x, y, z)) for x in (-.45, .45) for y in (0, .4) for z in (-.2, .2)]
    vertices, faces = [], []
    for obj in list(scene.objects):
        if obj.type not in ('MESH', 'CURVE', 'META', 'FONT') or obj is glow or obj is tube_glass: continue
        if obj.matrix_world.translation.y < -3 or obj.name.startswith('Frame'): continue
        if obj.type == 'CURVE': obj.data.bevel_resolution, obj.data.resolution_u = 2, 8
        for mod in list(obj.modifiers): obj.modifiers.remove(mod)
        bpy.context.view_layer.update()
        found = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        both, kept, matrix = obj.name.startswith('Leaf'), {}, obj.matrix_world
        points = [matrix @ v.co for v in found.vertices]
        for face in found.polygons:
            a, normal = points[face.vertices[0]], (matrix.to_3x3() @ face.normal)
            if not both and all(normal.dot(e - a) <= 0 for e in eyes): continue
            ids = []
            for i in face.vertices:
                if i not in kept:
                    kept[i] = len(vertices)
                    vertices.append(points[i])
                ids.append(kept[i])
            faces.append(ids)
    room = mesh('Room', vertices, faces, None)
    live = mesh('Screen', [tube_glass.matrix_world @ v.co for v in tube_glass.data.vertices], [tuple(p.vertices) for p in tube_glass.data.polygons], None,
                uv=[(v.co.x/SCREEN[0] + .5, v.co.z/SCREEN[1] + .5) for v in tube_glass.data.vertices])
    bpy.ops.object.select_all(action='DESELECT')
    for o in (room, live): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(Path(path).resolve()), use_selection=True, export_normals=False, export_materials='NONE', export_animations=False)
    print('shape:', len(vertices), 'points', sum(len(f) - 2 for f in faces), 'triangles')


if option('shape', ''):
    export_shape(option('shape', ''))
    sys.exit()

# How bright each light is before square-root encoding; the scene divides by the same numbers.
GAIN = {'tl': .5, 'tr': .5, 'bl': .5, 'br': .5, 'street': 1., 'lamps': .8}


def encode(gain):
    group = bpy.data.node_groups.get('Encode') or bpy.data.node_groups.new('Encode', 'CompositorNodeTree')
    group.nodes.clear()
    group.interface.clear()
    group.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    layers, output = group.nodes.new('CompositorNodeRLayers'), group.nodes.new('NodeGroupOutput')
    parts, join = group.nodes.new('CompositorNodeSeparateColor'), group.nodes.new('CompositorNodeCombineColor')
    group.links.new(layers.outputs['Image'], parts.inputs[0])
    for c in range(3):
        times, root = group.nodes.new('ShaderNodeMath'), group.nodes.new('ShaderNodeMath')
        times.operation, times.use_clamp, times.inputs[1].default_value = 'MULTIPLY', True, gain
        root.operation = 'SQRT'
        group.links.new(parts.outputs[c], times.inputs[0])
        group.links.new(times.outputs[0], root.inputs[0])
        group.links.new(root.outputs[0], join.inputs[c])
    group.links.new(join.outputs[0], output.inputs[0])
    scene.compositing_node_group = group


for name in passes:
    screen_pass = name in glows
    glow.hide_render = not screen_pass
    if screen_pass: glow.data.materials[0] = glows[name]
    street_lamp.hide_render = pane_lamp.hide_render = name != 'street'
    for key in ('lamp-red', 'lamp-green', 'lamp-amber'):
        node = next(n for n in M[key].node_tree.nodes if n.type == 'EMISSION')
        node.inputs[1].default_value = M[key]['strength'] if name == 'lamps' else 0
    cycles.samples = samples
    encode(GAIN[name])
    render.filepath = str(out / f'{view}-{eye_name}-{name}.png')
    bpy.ops.render.render(write_still=True)
    print('rendered', name, flush=True)
