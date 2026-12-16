"""Windflower Ridge, composition study. Run from the repository root with Blender 5.3.

ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup --python-exit-code 1 -P scripts/lavender-blockout.py -- /tmp/windflower
Creates windflower.blend and windflower.png in the given output directory.
"""
from math import cos, sin, exp, pi, hypot
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils.noise import noise

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Use a fresh background Blender process.")
out = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'Lavender Peaks | Windflower Ridge'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12
scene.cycles.max_bounces = 0
scene.cycles.use_denoising = False
scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.color_mode = 'RGB'
rng = Random(41)
rand = rng.uniform
aspect = 16 / 9


def collection(name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def place(group, data):
    obj = bpy.data.objects.new(data.name, data)
    group.objects.link(obj)
    return obj


# A level perspective camera facing north. Compose the silhouettes in frame
# coordinates (u, v from top left), and give each landform its own depth.
camera = bpy.data.cameras.new('Meadow | 36 mm')
camera.lens = camera.sensor_width = 36
camera.clip_end = 500
scene.camera = place(scene.collection, camera)
scene.camera.rotation_euler.x = pi / 2


def project(u, v, depth):
    return ((u - .5) * depth, depth, (.5 - v) * depth / aspect)


def clamp(x):
    return max(0, min(1, x))


def mix(a, b, t):
    t = clamp(t)
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def n(x, y, seed):
    return noise((x, y, seed), noise_basis='PERLIN_ORIGINAL')


# Paint the light into the mesh so every layer can be moved in isolation.
paint = bpy.data.materials.new('Dawn | painted values')
tree = paint.node_tree
tree.nodes.clear()
color = tree.nodes.new('ShaderNodeVertexColor')
color.layer_name = 'Dawn'
color.location.x = -300
emission = tree.nodes.new('ShaderNodeEmission')
output = tree.nodes.new('ShaderNodeOutputMaterial')
output.location.x = 240
tree.links.new(color.outputs[0], emission.inputs[0])
tree.links.new(emission.outputs[0], output.inputs[0])


class Mesh:
    def __init__(self):
        self.points, self.faces, self.colors = [], [], []

    def point(self, p, rgb):
        self.points.append(p)
        self.colors.extend((*[clamp(c / 255) ** 2.2 for c in rgb], 1))
        return len(self.points) - 1

    def grid(self, cols, rows, sample):
        for j in range(rows + 1):
            for i in range(cols + 1):
                k = self.point(*sample(i / cols, j / rows))
                if i and j:
                    self.faces.append((k - cols - 2, k - 1, k, k - cols - 1))

    def finish(self, group, name):
        data = bpy.data.meshes.new(name)
        data.from_pydata(self.points, [], self.faces)
        if data.validate():
            raise ValueError(name)
        attr = data.color_attributes.new(name='Dawn', type='FLOAT_COLOR', domain='POINT')
        attr.data.foreach_set('color', self.colors)
        data.materials.append(paint)
        return place(group, data)


sky = collection('01  Morning sky')
sun_u, sun_v = .375, .374


def sky_sample(s, t):
    u, v = s * 1.1 - .05, t * .65 - .05
    r = hypot((u - sun_u) * aspect, v - sun_v)
    c = mix((146, 141, 208), (255, 185, 168), v / .37)
    c = mix(c, (255, 209, 159), .82 * exp(-r*r * 13))
    # Thin cirrus swept upwards away from the valley.
    y = v + .5 * (u - .38)**2 + .036 * sin(7*u + v*8)
    y += .011*n(u*13, v*11, 4)
    cloud = n(u*6, y*43, 2) + .68*n(u*21, y*112, 4) + .3*n(u*63,y*205,3)
    c = mix(c, (255, 201, 183), (cloud - .09) * clamp((.34-v)*8))
    return project(u, v, 200), mix(c, (255, 226, 166), .58 * exp(-10*r))


m = Mesh()
m.grid(480, 210, sky_sample)
m.finish(sky, 'Periwinkle to apricot')
m = Mesh()
m.point(project(sun_u, sun_v, 180), (255, 236, 182))
for i in range(100):
    a = i * 2*pi/100
    m.point(project(sun_u + .045*cos(a)/aspect, sun_v + .045*sin(a), 180), (255, 225, 171))
    m.faces.append((0, i+1, (i+1) % 100+1))
m.finish(sky, 'Sun | valley saddle')

ranges = collection('02  Valley')
# Ridge crest guides. Slopes descend towards the camera and turn into
# violet haze before the next spur rises in front.
guides = [
    (120, (172, 151, 194), [(-.1,.4),(.05,.343),(.09,.39),(.158,.35),(.23,.377),(.32,.39),(.38,.405),(.48,.363),(.52,.38),(.61,.334),(.655,.36),(.726,.293),(.774,.344),(.82,.32),(.92,.38),(1.1,.29)]),
    (81, (141, 129, 177), [(-.1,.34),(.045,.421),(.143,.397),(.31,.46),(.42,.435),(.47,.461),(.58,.395),(.635,.428),(.78,.375),(1.1,.43)]),
    (57, (129, 115, 165), [(-.1,.45),(.05,.514),(.2,.42),(.39,.52),(.55,.456),(.74,.49),(1.1,.35)]),
    (38, (108, 99, 149), [(-.1,.49),(.15,.59),(.30,.55),(.43,.585),(.594,.452),(.69,.504),(.9,.37),(1.1,.46)]),
    (26, (95, 89, 139), [(-.1,.435),(.02,.47),(.114,.56),(.24,.575),(.41,.669),(.62,.53),(.69,.56),(.91,.438),(1.1,.56)]),
    (17, (82, 79, 125), [(-.1,.68),(.08,.8),(.21,.74),(.39,.606),(.50,.64),(.67,.566),(.91,.63),(1.1,.51)]),
    (12, (73, 71, 112), [(-.1,.59),(.04,.68),(.22,.805),(.42,.82),(.6,.71),(1.1,.73)]),
]


def crest(u, idx):
    guide = guides[idx][2]
    for (a, h), (b, k) in zip(guide, guide[1:]):
        if u <= b:
            return h + (k-h) * (u-a)/(b-a)
    return guide[-1][1]


def slope(s, t, idx):
    depth, base, _ = guides[idx]
    u = s*1.1 - .05
    x = u + t*.08 + .015*n(u*9, t*4, idx)
    if idx == 0:
        x = u + t*.18 + .012*n(u*36, t*12, 0)
    rock = n(x*29, t*4, idx) + .44*n(x*87, t*8, idx) + .18*n(x*217, t*21, idx)
    v = crest(x, idx) + .31*t + (.019 if idx == 0 else .012)*rock
    c = mix(base, (68, 61, 120), .32*rock)
    light = n(x*32 + .08, t*4, idx) - n(x*32 - .08, t*4, idx)
    if idx == 0:
        # Split the distant snow into warm and shaded planes.
        crags = n(x*69,t*7,3) + .54*n(x*170,t*17,3)
        snow = (.373 - v)*25 + 2.6*crags + .55*rock
        c = mix((145,131,180), (218,194,213), .3 + light + .3*crags)
        c = mix(c, (255, 210, 196), snow)
    else:
        c = mix(c, (222, 168, 182), .36*light)
    valley = v + .018*sin(15*u) + .24*(u-.38)**2
    wisps = n(u*14, valley*55, idx+8) + .47*n(u*49, valley*122, idx+9)
    mist = clamp(t*2.15 + .40*wisps - .05)
    glow = exp(-((u-.38)**2 * 65 + (v-.435)**2 * 52))
    c = mix(c, (207, 181, 213), .83*mist)
    c = mix(c, (255, 194, 158), glow*(.32 + .78*mist))
    if idx in (1, 2, 3):
        # Low bands of sunlit fog occupy the pass below the disc.
        ribbon = .47 + .026*(idx-1) + .007*wisps
        c = mix(c, (255, 208, 157), glow*exp(-((v-ribbon)/.014)**2))
    return project(u, v, depth*(1-.28*t)), c


for layer in range(len(guides)):
    m = Mesh()
    m.grid(660, 52, lambda s,t: slope(s, t, layer))
    m.finish(ranges, ['Snowline', 'Pass', 'Far woods', 'East ridge', 'West ridge', 'Foothills', 'Near spur'][layer])

meadow = collection('03  Windflower slope')


def hill(u, t):
    v = .928 - .431*u + .016*sin(10*u) + .51*t + .015*n(u*9, t*4, 1)
    c = mix((78, 70, 103), (227, 166, 126), .52 - t + .46*n(u*14, t*6, 3))
    return project(u, v, 8.8 - t*5.6), c


m = Mesh()
m.grid(100, 32, lambda s,t: hill(s*1.1-.05, t))
m.finish(meadow, 'Rising meadow')


def twig(mesh, base, tip, width, c, end, taper=0.12):
    x, y, z = base
    a, b, h = tip
    k = mesh.point((x-width, y, z), c)
    mesh.point((x+width, y, z), c)
    mesh.point((a+width*taper, b, h), end)
    mesh.point((a-width*taper, b, h), end)
    mesh.faces.append((k, k+1, k+2, k+3))


# Irregular clumps of distant conifers give the overlapping spurs scale.
for layer in range(2, len(guides)):
    m = Mesh()
    for i in range(1800):
        s = rand(.04, .96)
        u = s*1.1-.05
        (x,y,z), c = slope(s, rand(.004,.085), layer)
        h = y * (.0016*layer) * rand(.25, 1.2) * (.84 + .54*n(u*46,layer,1))
        twig(m, (x,y,z-.005*y), (x+h*.08,y,z+h), .22*h, c, mix(c,(58,52,97),.25))
    m.finish(ranges, f'Forest {layer}')


def fir(u, top, t, name):
    m = Mesh()
    (x, y, z), _ = hill(u, t)
    height = (.5 - top)*y/aspect - z
    bark = (57, 49, 75)
    twig(m, (x,y,z-.12), (x,y,z+height), height*.009, bark, (95, 75, 105))
    for j in range(23):
        f = .18 + j*.036
        span = height*(1.06-f)*rand(.18,.30)
        for i in range(10):
            a = i*pi/5 + j*2.4 + rand(-.17,.17)
            dx, dy = cos(a)*span*rand(.42,1), sin(a)*span*.63
            base = x, y, z+height*(f+rand(-.018,.018))
            fall = rand(.04,.42)*span
            tip = x+dx, y+dy, base[2]-fall
            c = mix((48, 47, 80), (135, 114, 148), rand(.05,.4) + .24*f - .18*cos(a))
            twig(m, base, tip, .018*span, bark, c)
            # Tufts hang from the boughs, leaving spaces between tiers.
            for k in range(16):
                p = rand(.14, 1)
                a0 = x + p*dx, y + p*dy, base[2] - p*fall
                length = span*rand(.07,.30)*(1.22-p*.65)
                b0 = a0[0]+dx*.09+rand(-.35,.35)*length, a0[1], a0[2]-length
                twig(m, a0, b0, span*rand(.04,.085), c, mix(c,bark,.42))
    m.finish(meadow, name)


fir(.863, .20, .082, 'Fir | inner')
fir(.984, .15, .055, 'Fir | far')
fir(.945, .033, .15, 'Fir | tall')

grass, blooms, ears = Mesh(), Mesh(), Mesh()
for i in range(18000):
    u, t = rand(-.04,1.04), rand(.002,1)
    (x,y,z), _ = hill(u,t)
    if (.5 - z*aspect/y) > 1.3:
        continue
    warmth = clamp(.48 + .54*n(u*18,t*11,7) - .55*t + rand(-.28,.28))
    c = mix((72, 66, 91), (166, 138, 119), warmth)
    end = mix((110, 107, 138), (255, 204, 135), warmth)
    h = rand(.08,.36)
    w = h*rand(.012,.055)
    bend = h*rand(.09,.78)
    root = x, y, z-.025
    middle = x + bend*.28, y, z+h*.55
    tip = x+bend, y, z+h
    twig(grass, root, middle, w, c, mix(c,end,.5), .74)
    twig(grass, middle, tip, w*.74, mix(c,end,.5), end)
    if i % 13 == 0:
        # Longer oat stems pick up the warm light from the horizon.
        h = rand(.22,.56)
        middle = x+h*.21, y, z+h*.7
        tip = x+h*.54, y, z+h
        gold = mix((173, 137, 133),(255, 216, 156),rand(0,1))
        twig(ears, root, middle, .003, c, gold, .63)
        twig(ears, middle, tip, .002, gold, gold)
        for j in range(9):
            p = j*.084
            a = tip[0]+p*.19*h, y, tip[2]+p*.075*h
            b = a[0]+.085*h, y, a[2]+h*rand(-.032,.052)
            twig(ears, a, b, .013*h, gold, (255,219,167))
    if i % 12 == 0 and n(u*12,t*6,2)+u*.65 > .33:
        h = rand(.18,.49)
        dx = rand(-.12,.46)*h
        tip = x+dx, y, z+h
        twig(blooms, root, tip, .005, c, (90,75,101), .46)
        purple = mix((73, 52, 114), (172, 131, 203), rand(0,1))
        for j in range(10):
            f = .71+j*.03
            size = h*(1.3-f)*rand(.08,.13)
            a = x+dx*f, y-.004, z+h*f
            b = a[0]+size*(-1 if j%2 else 1), y-.004, a[2]+size*1.72
            twig(blooms, a, b, size*.6, purple, mix(purple,(241,175,224),.57 if j%2 else .22), .37)

grass.finish(meadow, 'Bent grass')
ears.finish(meadow, 'Oat heads')
blooms.finish(meadow, 'Lavender spikes')

# Open in camera view with the same painted colors even on a machine without Cycles.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.light = 'FLAT'
            space.shading.color_type = 'VERTEX'
            space.overlay.show_overlays = False

scene.render.filepath = '//windflower.png'
bpy.ops.wm.save_as_mainfile(filepath=str(out / 'windflower.blend'), compress=True, relative_remap=False)
bpy.ops.render.render(write_still=True)
