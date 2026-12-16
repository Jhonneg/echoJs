"""Windflower Ridge, dawn color study. Run from the repository root with Blender 5.3.

ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup --python-exit-code 1 -P scripts/lavender-blockout.py -- /tmp/windflower
Creates windflower-dawn.blend and windflower-dawn.png in the given output directory.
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
scene.cycles.samples = 16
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
color.location = (-470, 160)
emission = tree.nodes.new('ShaderNodeEmission')
output = tree.nodes.new('ShaderNodeOutputMaterial')
output.location.x = 240
# Fine paper grain unifies the small plants and the broad painted surfaces.
# Keep it independent of individual object bounds across the valley.
coords = tree.nodes.new('ShaderNodeTexCoord')
coords.location = (-1100, -150)
scale = tree.nodes.new('ShaderNodeVectorMath')
scale.operation = 'MULTIPLY'
scale.inputs[1].default_value = (1.3, 1, 1)
scale.location = (-900, -150)
grain = tree.nodes.new('ShaderNodeTexNoise')
grain.location = (-660, -150)
grain.inputs['Scale'].default_value = 345
grain.inputs['Detail'].default_value = 3
grain.inputs['Roughness'].default_value = .66
glaze = tree.nodes.new('ShaderNodeMixRGB')
glaze.blend_type = 'OVERLAY'
glaze.inputs[0].default_value = .15
glaze.location = (-240, 0)
tree.links.new(coords.outputs['Window'], scale.inputs[0])
tree.links.new(scale.outputs[0], grain.inputs['Vector'])
tree.links.new(color.outputs[0], glaze.inputs[1])
tree.links.new(grain.outputs['Fac'], glaze.inputs[2])
tree.links.new(glaze.outputs[0], emission.inputs[0])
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
        attr = data.color_attributes.new(name='Dawn', type='BYTE_COLOR', domain='POINT')
        attr.data.foreach_set('color', self.colors)
        data.materials.append(paint)
        return place(group, data)


sky = collection('01  Morning sky')
sun_u, sun_v = .375, .374


def sky_sample(s, t):
    u, v = s * 1.1 - .05, t * .52 - .04
    r = hypot((u - sun_u) * aspect, v - sun_v)
    c = mix((146, 143, 205), (216, 162, 188), v / .29)
    c = mix(c, (255, 187, 159), (v - .18) / .18)
    c = mix(c, (255, 196, 150), .72 * exp(-r*r*12))
    # A hooked cirrus plume on the left, its long tail carried over the sun.
    curl = u - .14 - 26*(v - .137)**2
    sweep = v + .41*(u-.28)**2 - .218
    flow = min(1, max(0, (u-.33)*4))
    y = v + .34*(u-.24)**2 + .026*sin(10*u+v*9)
    y += .022*n(u*8, y*12, 5) + .006*n(u*44, y*41, 2)
    brush = n(6*u, y*39, 1) + .52*n(30*u, y*119, 2) + .28*n(95*u, y*254, 4)
    plume = exp(-abs(curl*12)) * clamp((.39-u)*9)
    plume += flow*exp(-abs((sweep+.013*sin(21*u))*17))
    cover = clamp(1.10*brush + .68*plume - .19) * clamp((.365-v)*14)
    c = mix(c, (255, 187, 175), cover)
    streak = n(30*u, y*205, 4) + .35*n(78*u, y*375, 2)
    c = mix(c, (255, 215, 168), plume*clamp(.6+streak) * .50)
    return project(u, v, 200), mix(c, (255, 214, 164), .43*exp(-12*r))


m = Mesh()
m.grid(1024, 300, sky_sample)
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


def snowline(u, v, x, t, rock):
    # Snow fills the gullies on sunward faces. Broken stripes follow the
    # fall line on either side of the high point, converging at the crest.
    offset = .003*n(u*80, v*71, 1) + .0013*n(u*210, v*184, 2)
    run = u + .54*(v-.3) + offset + .012*n(u*11, v*15, 2)
    folds = n(run*95, v*12, 7) + .56*n(run*193, v*30, 4)
    folds += .32*n(run*326, v*92, 3)
    face = crest(x-.006, 0) - crest(x+.006, 0)
    lee = u - .38*v + offset
    ravines = n(lee*103, v*18, 4) + .6*n(lee*234, v*47, 2)
    folds += ravines*clamp(.49-face*28)
    lit = clamp(.20 + face*51 + folds*1.68)
    granite = mix((128, 119, 171), (182, 151, 189), lit)
    snow = mix((172, 164, 207), (255, 213, 182), lit)
    line = .363-v + .016*rock + .043*folds + .013*n(u*114, v*82, 3)
    return mix(granite, snow, .5 + 320*line - t*.6)


def slope(s, t, idx):
    depth, base, _ = guides[idx]
    u = s*1.1 - .05
    x = u + t*.08 + .015*n(u*9, t*4, idx)
    if idx == 0:
        x = u + .012*n(u*36, 0, 0)
    rock = n(x*29, t*4, idx) + .44*n(x*87, t*8, idx) + .18*n(x*217, t*21, idx)
    # Use a monotone descent for the snowline so steep gullies cannot fold
    # back over the ridge and turn into a row of vertical artifacts.
    if idx == 0:
        edge = n(x*29, 0, 0) + .44*n(x*87, 0, 0) + .18*n(x*217, 0, 0)
        v = crest(x, idx) + .31*t + .019*edge
        c = snowline(u, v, x, t, rock)
    else:
        v = crest(x, idx) + .31*t + .012*rock
        # Raking light picks out small spurs and breaks in the forest.
        run = u + .32*v + .006*n(u*33, v*38, idx)
        relief = n(run*42, v*16, idx) + .55*n(run*105, v*39, idx)
        relief += .36*n(run*270, v*150, idx)
        c = mix(base, (54, 54, 108), .52*relief)
        c = mix(c, (198, 151, 176), -.48*relief)
        rim = clamp(1-t*23)*clamp(.08 - relief + rock)
        c = mix(c, (255, 176, 141), rim*.34)

    # Leave shadow between the clouds and the next ridge. A brighter,
    # broken path of peach light runs down the middle of the pass.
    valley = v + .018*sin(15*u) + .24*(u-.38)**2
    valley += .009*n(34*u, 34*v, 3) + .003*n(102*u, 120*v, 2)
    wisps = n(u*16, valley*53, idx+8) + .48*n(u*53, valley*120, idx+9)
    wisps += .22*n(u*137, valley*230, idx+7)
    mist = clamp((t-.18)*3.7 + .68*wisps)
    glow = exp(-((u-.375)**2 * 77 + (v-.431)**2 * 44))
    c = mix(c, (193, 161, 196), .09 + .45*t)
    c = mix(c, (228, 191, 212), .61*mist)
    c = mix(c, (255, 168, 140), glow*(.39 + .45*mist))
    if idx < 5:
        ribbon = .421 + .026*idx + .014*wisps + .009*sin(55*u+idx)
        light = exp(-((v-ribbon)/.012)**2)
        c = mix(c, (255, 209, 150), glow*(light*.67 + mist*.26))
    return project(u, v, depth*(1-.28*t)), c


for layer in range(len(guides)):
    m = Mesh()
    cols, rows = (1780, 168) if layer == 0 else (920, 72)
    m.grid(cols, rows, lambda s, t: slope(s, t, layer))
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
    twig(m, (x-height*.006,y-.003,z), (x,y-.003,z+height), height*.002,
         (127, 91, 102), (199, 141, 123))
    # Boughs dip under their own weight, then turn up at the growing tip.
    for j in range(23):
        f = .18 + j*.036
        span = height*(1.06-f)*rand(.18,.31)
        for i in range(7):
            a = i*2*pi/7 + j*2.4 + rand(-.25,.25)
            dx, dy = cos(a)*span*rand(.5,1), sin(a)*span*.7
            level = z + height*(f+rand(-.023,.023))
            fall = rand(.16,.65)
            c = mix((46, 49, 79), (131, 113, 146), rand(.04,.37) + .22*f - .15*cos(a))

            def branch(p):
                return (x+p*dx, y+p*dy, level-span*p*(fall+.35-.46*p))

            for k in range(5):
                twig(m, branch(k/5), branch((k+1)/5), .017*span, bark, c, .84)
            for k in range(17):
                p = rand(.18, 1.03)
                bx, by, bz = branch(p)
                length = span*rand(.09,.32)*(1.2-p*.71)
                for tuft in range(3):
                    tilt = rand(-.5,.5)
                    tip = bx+dx*.054+length*tilt, by+rand(-.05,.05)*span, bz-length*rand(.5,1.22)
                    twig(m, (bx,by,bz), tip, length*.22, c, mix(c,bark,.42), .025)
                if p > .5:
                    sun = mix(c, (237, 159, 118), rand(.05,.35) if dx < 0 else .06)
                    twig(m, (bx,by,bz), (bx+dx*.085,by,bz+length*.33), length*.20, c, sun)
    m.finish(meadow, name)


fir(.863, .20, .082, 'Fir | inner')
fir(.984, .15, .055, 'Fir | far')
fir(.945, .033, .15, 'Fir | tall')

def stem(mesh, base, h, lean, curve, width, shadow, light):
    """Taper each segment along the same arc as its leaves and petals."""
    x, y, z = base

    def at(p):
        return (x + h*p*(lean + curve*p), y, z+h*p)

    for j in range(4):
        p = j*.25
        twig(mesh, at(p), at(p+.25), width*(1-.76*p),
             mix(shadow, light, p), mix(shadow, light, p+.25), (1-.76*(p+.25))/(1-.76*p))
    return at


def petal(mesh, root, dx, dz, width, shadow, light):
    # Tilted, gently cupped petals. The outer edge catches the light.
    x, y, z = root
    inv = width / hypot(dx, dz)
    sx, sz = dz*inv, -dx*inv
    k = mesh.point((x+.5*dx, y-width*.6, z+.5*dz), mix(shadow, light, .34))
    for a, b in [(0,0), (.45,1), (.86,.76), (1,0), (.86,-.8), (.43,-1)]:
        mesh.point((x+dx*a+sx*b, y, z+dz*a+sz*b), mix(shadow, light, a-.22*b))
    for j in range(6):
        mesh.faces.append((k, k+1+j, k+1+(j+1)%6))


def lavender(base, h, warm):
    purple = mix((52, 42, 94), (150, 110, 182), rand(.04,.68)+warm*.24)
    rim = mix((168, 117, 206), (255, 194, 203), rand(.17,.85)+warm*.54)
    arc = stem(blooms, base, h, rand(-.03,.34), rand(.10,.28), .005,
               (57, 63, 78), (112, 81, 111))
    # Whorls tighten and become smaller towards the crown.
    for j in range(15):
        p = .66 + .34*(1-(1-j/15)**1.34)
        x,y,z = arc(p)
        a = j*2.4
        size = h*rand(.047,.081)*(1.1-.52*(j/15))
        side = cos(a)
        glow = .50-.56*side + .33*(j/15)
        petal(blooms, (x,y+size*.38*sin(a),z), size*(side+.32), size,
              size*.39, purple, mix(purple, rim, glow))


def yarrow(base, h):
    arc = stem(wild, base, h, rand(-.2,.32), .07, .003, (74, 69, 87), (182, 145, 108))
    for j in range(8):
        x,y,z = arc(1)
        a = j*2.4
        r = .039*(j/8)**.5
        core = x+r*cos(a), y+r*sin(a), z+.025-r*.62
        twig(wild, arc(.91), core, .0017, (95, 89, 69), (235, 178, 115))
        for k in range(5):
            angle = a+2*pi*k/5
            petal(wild, core, .012*cos(angle), .008*sin(angle), .0045,
                  (203, 135, 85), (255, 229, 191))


grass, blooms, ears, wild, pollen = (Mesh() for _ in range(5))
for i in range(15300):
    u, t = rand(-.04,1.04), rand(.002,1)
    (x,y,z), _ = hill(u,t)
    if (.5 - z*aspect/y) > 1.32:
        continue
    warmth = clamp(.56 + .57*n(u*14,t*9,7) - .69*t + rand(-.21,.21))
    c = mix((60, 63, 89), (150, 129, 121), warmth)
    end = mix((106, 116, 123), (246, 187, 131), warmth)
    if rand(0,1) < .33:
        end = mix((104, 94, 142), (206, 151, 172), warmth)
    h = rand(.07,.33)
    root = x, y, z-.02
    stem(grass, root, h, rand(-.21,.43), rand(.07,.52), h*rand(.018,.065), c, end)
    if i % 49 == 0 and t < .68:
        # Sparse arching oat heads above the denser grass.
        h = rand(.28,.64)
        gold = mix((144, 105, 120), (255, 202, 140), rand(.08,.62)+warmth*.54)
        arc = stem(ears, root, h, rand(-.13,.28), rand(.31,.69), .0045, c, gold)
        for j in range(10):
            p = .82+j*.021
            petal(ears, arc(p), h*rand(.053,.11), h*rand(-.022,.082), h*.0054,
                  gold, mix(gold, (255,224,169), .47))
    if i % 13 == 0 and n(u*13,t*6,2)+u*.64 > .42:
        lavender(root, rand(.2,.51), warmth)
    if i % 121 == 0 and u > .2:
        yarrow(root, rand(.19,.35))

# A few close stems break the rhythm of the small distant spikes.
for u, t, h in [(.44,.61,.5), (.61,.81,.61), (.69,.72,.51), (.78,.78,.61),
                (.835,.76,.49), (.893,.77,.58), (.91,.59,.42), (.99,.88,.56)]:
    lavender(hill(u,t)[0], h, .8)

for i in range(170):
    u = rand(.33,.96)
    v = .94 - .51*u + rand(-.052,.074) + .024*sin(31*u)
    size = rand(.0015,.0056)
    petal(pollen, project(u, v, 6), size*.7, size*1.8, size*.68,
          (249, 167, 96), (255, 220, 146))

grass.finish(meadow, 'Bent grass')
ears.finish(meadow, 'Oat heads')
blooms.finish(meadow, 'Lavender spikes')
wild.finish(meadow, 'Yarrow')
pollen.finish(meadow, 'Pollen in sunlight')

# Open in camera view with the painted colors. The fine grain appears in the render.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.light = 'FLAT'
            space.shading.color_type = 'VERTEX'
            space.overlay.show_overlays = False

scene.render.filepath = '//windflower-dawn.png'
bpy.ops.wm.save_as_mainfile(filepath=str(out / 'windflower-dawn.blend'), compress=True, relative_remap=False)
bpy.ops.render.render(write_still=True)
