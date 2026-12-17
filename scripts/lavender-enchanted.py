"""Static moonlit color study, based on Windflower Ridge. Blender 5.3.

From docs/evidence/lavender-peaks/windflower-ridge, with a new output folder:
ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup windflower-dawn.blend \
  --python-exit-code 1 -P ../../../../scripts/lavender-enchanted.py -- enchanted
"""
from math import cos, sin, pi
from pathlib import Path
from random import Random
import sys

import bpy
import numpy as np

if not bpy.app.background or Path(bpy.data.filepath).name != 'windflower-dawn.blend':
    raise RuntimeError('Start a background process with the Windflower Ridge dawn study.')
out = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
out.mkdir(exist_ok=True, parents=True)
name = 'enchanted-lavender'
if any((out / (name + ext)).exists() for ext in ('.blend', '.png')):
    raise FileExistsError('Choose a new study folder.')
scene = bpy.context.scene
scene.name = 'Lavender Peaks | Enchanted Lavender'
sky = bpy.data.collections['01  Morning sky']
sky.name = '01  Veil of night'
meadow = bpy.data.collections['03  Windflower slope']
paint = bpy.data.materials['Dawn | painted values']
paint.name = 'Indigo | painted surfaces'
paint.cycles.emission_sampling = 'NONE'
paint.node_tree.nodes['Color Attribute'].layer_name = 'Twilight'
aspect = 16 / 9
rng = Random(316)
rand = rng.uniform
# A deterministic noise lattice shared by adjacent patches of paint.
table = np.random.default_rng(16).uniform(-1, 1, (512, 512)).astype('f')


def clamp(x):
    return np.clip(x, 0, 1)


def ease(x):
    t = clamp(x)
    return t*t*(3-2*t)


def tint(rgb, factor):
    return np.asarray(rgb) * np.asarray(factor)[..., None]


def mix(a, b, t):
    return a + tint(np.subtract(b, a), clamp(t))


def noise(x, y):
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    a, b = ease(x-i), ease(y-j)
    i, j = i % 511, j % 511
    return ((1-b)*((1-a)*table[j, i] + a*table[j, i+1]) +
            b*((1-a)*table[j+1, i] + a*table[j+1, i+1]))


def brush(x, y):
    return noise(x, y) + .48*noise(2.1*x+24, 2.2*y) + .22*noise(4.6*x, 4*y-48)


def project(u, v, y):
    return (u-.5)*y, y, (.5-v)*y/aspect


def read(obj):
    mesh = obj.data
    points = np.empty((len(mesh.vertices), 3), 'f')
    mesh.vertices.foreach_get('co', points.ravel())
    colors = np.empty((len(points), 4), 'f')
    mesh.color_attributes['Dawn'].data.foreach_get('color_srgb', colors.ravel())
    x, y, z = points.T
    return .5+x/y, .5-aspect*z/y, y, colors[:, :3]*255


def colorize(obj, rgb):
    mesh = obj.data
    attr = mesh.color_attributes.get('Dawn')
    if attr is None:
        attr = mesh.color_attributes.new(name='Twilight', type='BYTE_COLOR', domain='POINT')
    attr.name = 'Twilight'
    rgba = np.ones((len(mesh.vertices), 4), 'f')
    rgba[:, :3] = clamp(np.asarray(rgb)/255)
    attr.data.foreach_set('color_srgb', rgba.ravel())
    mesh.update()


def make_mesh(group, label, points, faces, colors, strength=1):
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(points, [], faces)
    obj = bpy.data.objects.new(label, mesh)
    group.objects.link(obj)
    material = paint
    if strength != 1:
        material = paint.copy()
        material.name = label + ' | glow'
        material.node_tree.nodes['Emission'].inputs['Strength'].default_value = strength
    mesh.materials.append(material)
    colorize(obj, colors)
    return obj


# Use the original sky grid at 200 m. The diagonal break between the two
# banks leaves the disc, a few stars and a folded violet curtain exposed.
moon_u, moon_v, radius = .329, .243, .055
sky_plane = scene.objects['Periwinkle to apricot']
sky_plane.name = sky_plane.data.name = 'Night | silver-edged cloud banks'


def sky_color(u, v):
    r = np.hypot((u-moon_u)*aspect, v-moon_v)
    glow = np.exp(-r*5.4)
    rgb = mix((11, 13, 51), (37, 59, 130), (v+.02)*2.8)
    rgb += tint((81, 68, 81), glow)
    rgb += tint((130, 66, 45), ease((v-.25)*7)*np.exp(-((u-.38)*4)**2))
    # Filaments slant with altitude. Keep the lower hem diffuse.
    x = u + .24*v + .003*np.sin(59*v+12*u) + .008*noise(u*16, v*7)
    edge = .195 - .51*(x-.5) + .019*np.sin(40*x) + .012*noise(x*65, 73)
    height = edge-v
    curtain = np.exp(-((x-.591)*8.6)**2)*ease((height+.042)*24)*np.exp(-abs(height)*14)
    rgb += tint((103, 23, 127), curtain*(.72+.43*brush(136*x, v*3)))
    rgb += tint((66, 56, 80), np.exp(-abs(r-radius)*38))
    # Sample across each edge, with compressed detail in the wind direction.
    y = v+.68*u+.048*np.sin(6*u) + .012*brush(21*u, v*26)
    roll = brush(u*9, y*21)
    y += .025*roll
    ripple = brush(u*33, y*65) + .28*brush(u*140, y*240)
    # The left bank rises steeply. The lower bank trails along the peaks.
    bank = abs(v+.722*u-.484 + .036*roll + .014*ripple
               + .046*brush(u*10, v*9) + .023*brush(u*25, v*28))
    distance = bank - .158 - .028*np.sin(u*12+v*9)
    distance = np.maximum(distance, v-.361+.028*roll+.011*ripple)
    body = brush(9*u, y*17+28) + .42*ripple + .41*brush(u*24, v*30)
    reflected = np.exp(-abs(distance)*21)
    cloud = mix((12, 15, 50), (64, 74, 148), .45+.26*body+v*.55)
    cloud += tint((109, 61, 77), reflected*(.9+.34*body))
    cloud += tint((147, 131, 85), np.exp(-abs(distance)*105)*clamp(.63+.48*ripple))
    cloud += tint((56, 35, 42), glow)
    cover = ease((distance+.013)*44)*ease((r-.062)*13)
    color = mix(rgb, cloud, cover)
    # Wind-torn threads below the banks.
    cirrus = brush(u*21, (y+.018*roll)*82)
    trails = np.exp(-abs(distance)*16)*ease((cirrus-.46)*1.1)
    color += tint((50, 35, 56), trails*ease((r-.055)*12))
    return color, cover


u, v, _, _ = read(sky_plane)
colorize(sky_plane, sky_color(u, v)[0])
# Remove only the obsolete dawn props from this isolated copy.
for old in ('Sun | valley saddle', 'Pollen in sunlight'):
    bpy.data.objects.remove(scene.objects[old], do_unlink=True)


def moon():
    # Round the visible hemisphere towards the viewer. Crater rims are
    # painted onto the sphere at several scales, with a warm lower limb.
    count, rings = 192, 76
    a = np.tile(np.arange(count)*2*pi/count, rings)
    r = np.repeat(np.sin(np.linspace(0, pi/2, rings+1)[1:]), count)
    x, z = np.r_[0, r*np.cos(a)], np.r_[0, r*np.sin(a)]
    h = np.sqrt(clamp(1-x*x-z*z))
    y = 172*(1-radius*h/aspect)
    points = np.column_stack(project(moon_u+radius*x/aspect, moon_v-radius*z, y))
    faces = []
    for k in range(rings):
        for j in range(count):
            p, q = 1+k*count+j, 1+k*count+(j+1)%count
            faces.append((p, q, q-count, p-count) if k else (0, p, q))
    X, Z = x+.32*h, z-.25*h
    grain = brush(X*18, Z*18)
    rock = brush(X*2.7+5, Z*2.7) + .36*grain + .19*brush(X*42, Z*42)
    maria = ease((rock+.11)*2.8)*(.64+.28*z)
    rgb = mix((231, 218, 208), (127, 131, 194), maria)
    for i in range(45):
        size = rand(.021, .09)
        d = np.hypot(x-rand(-1, 1), z-rand(-1, 1))/size
        rgb += tint((23, 21, 14), np.exp(-((d-1)*5)**2) - .85*ease((1-d)*3))
    rgb += tint((16, 13, 8), grain-z+ease((.29-h)*4))
    make_mesh(sky, 'Pearl moon | southern highlands', points.tolist(), faces, rgb)


moon()
stars, faces, colors = [], [], []
u = np.array([rand(.08, .88) for _ in range(540)])
v = np.array([rand(-.01, .4) for _ in u])
for x, y, cover in zip(u, v, sky_color(u, v)[1]):
    if cover > .03 or np.hypot((x-moon_u)*aspect, y-moon_v) < radius:
        continue
    s = rand(.00026, .00092)
    start = len(stars)
    color = mix((94, 95, 160), (240, 219, 255), rand(0, 1))
    for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        stars.append(project(x+dx*s/aspect, y+dy*s, 190))
        colors.append(color)
    faces.append(tuple(range(start, start+4)))
make_mesh(sky, 'Stars | pinpricks', stars, faces, colors)

# Recover rocky faces, snow and the valleys from the dawn paint. The warm
# channel singles out exposed slopes, while the green channel holds the snow detail.
def ridge(obj, layer, forest=False):
    u, v, y, rgb = read(obj)
    red, green, blue = rgb.T
    t = (1-y/[120, 81, 57, 38, 26, 17, 12][layer])/.28
    path = np.exp(-((u-.395+.4*(v-.44))**2*53+(v-.414)**2*14))
    if layer == 0:
        # Break the smooth dawn shading into narrow gullies running down
        # the rock faces. Leave a few pale seams inside the shadow.
        ravine = u+.56*v+.0013*brush(110*u, 137*v)
        sharp = brush(ravine*151, v*16) + .31*brush(262*(u-.23*v), 35*v)
        rock = ease((green-117+sharp*10)/62)
        slope = ease((.422-v)*16)
        snow = ease((green-164+sharp*27)/42)*slope
        tinting = mix((28, 33, 81), (109, 115, 184), rock)
        tinting = mix(tinting, (255, 205, 219), snow**1.4)
        tinting += tint((66, 52, 57), ease((sharp-.62)*2.3)*slope)
        tinting += tint((43, 20, 39), path)
    else:
        lift = (6-layer)/7
        tinting = mix((10, 18, 50), (55, 61, 127), lift + 0*u)
        relief = brush(51*(u+.35*v), 12*v)
        tinting += tint((18, 15, 24), relief*.44 + (red-green-10)/75)
        tinting += tint((32, 18, 31), path*(.55+lift))
        if forest:
            tinting *= .78
    # Mist pools in long, broken ribbons. Keep each crest legible.
    q = v+.034*np.sin(u*8+layer)+.008*brush(u*21, v*23)
    mist = noise(u*14+layer, q*42)+.44*noise(u*42, q*89) + .16*noise(u*100, q*123)
    ribbon = ease((t-.075)*4 + .48*mist) * (.64+.3*mist)
    ribbon += .18*ease(t*6)*np.exp(-((v-.46-.027*layer+.023*np.sin(18*u)+.01*mist)*57)**2)
    veil = ease((t-.25)*3.2)*.42 + .83*ribbon
    vapor = mix((121, 125, 210), (255, 182, 219), path)
    vapor += tint((34, 27, 35), mist*.48)
    if layer == 0:
        veil = ease((v-.36)*9+.22*mist)*(.47+.45*path)
    elif not forest:
        veil += .15*ease((t-.03)*9)*ease(brush(u*31, q*97)+.2)
    colorize(obj, mix(tinting, vapor, veil))


for layer, label in enumerate(['Snowline', 'Pass', 'Far woods', 'East ridge',
                               'West ridge', 'Foothills', 'Near spur']):
    ridge(scene.objects[label], layer)
    if layer >= 2:
        ridge(scene.objects[f'Forest {layer}'], layer, True)

for obj in meadow.objects:
    if obj.name.startswith('Fir |'):
        u, v, y, rgb = read(obj)
        detail = ease((rgb[:, 0]-46)/76)
        needles = mix((9, 12, 37), (43, 45, 97), detail)
        colorize(obj, needles+tint((107, 49, 37), ease((rgb[:, 0]-99)/84)))


# Patches of light graze the hillside. Distance is measured across the slope
# rather than along the stalks so different species share the same pools.
def meadow_light(u, v):
    slope = v+.45*u+.024*np.sin(12*u+8*v)+.014*brush(u*13, v*19)
    band = np.exp(-((slope-.872)*31)**2) + .83*np.exp(-((slope-1.057)*23)**2)
    broken = brush(14*u, 14*slope)
    return clamp(band*(.95+.48*broken)+.09*broken+.025)


for label in ['Rising meadow', 'Bent grass', 'Lavender spikes', 'Yarrow', 'Oat heads']:
    obj = scene.objects[label]
    u, v, y, rgb = read(obj)
    red, green, blue = rgb.T
    lit = meadow_light(u, v)
    if label == 'Lavender spikes':
        tip = ease((red-74)/131)
        petal = mix((30, 19, 68), (153, 106, 228), tip)
        petal += tint((179, 70, 101), lit*(.52+tip))
        petal += tint((64, 84, 29), ease((red-177)/64))
        colorize(obj, petal)
    elif label in ('Yarrow', 'Oat heads'):
        tips = ease((red-92)/159)
        colorize(obj, mix((27, 23, 62), (255, 168, 126), tips*(.4+.54*lit)))
    else:
        edge = ease((red-60)/163)
        leaf = mix((10, 13, 40), (48, 44, 99), edge)
        leaf += tint((104, 23, 86), lit*(.62+edge))
        leaf += tint((109, 87, 62), edge**3*(.22+lit))
        colorize(obj, leaf)

# Botanical foreground. Each bract has a shaded keel, a light-facing lip
# and a darker underside. Pins and sepals follow one curved rachis.
points, faces, colors = [], [], []


def bract(root, dx, dz, width, shadow, rim):
    inv = width/(dx*dx+dz*dz)**.5
    sx, sz = dz*inv, -dx*inv
    x, y, z = root
    start = len(points)
    # The tilted edge catches a hairline of pink, with a dark central fold.
    for i in range(7):
        a = i/6
        w = (.025+sin(a*pi)**.68)*(.84+.36*a)
        for j, side in enumerate((-1, -.76, 0, .76, 1)):
            bend = side*w+.18*sin(a*pi*1.47)
            pts = x+a*dx+bend*sx, y-width*(1-side*side)*w, z+a*dz+bend*sz
            points.append(pts)
            t = (.06+.67*a*a) + (.85, .10, -.12, .04, .4)[j]*w + .34*a**5
            colors.append(shadow+(rim-shadow)*t)
            if i and j:
                k = start+5*i+j
                faces.append((k-6, k-5, k, k-1))


def spike(u, v, depth, height, lean, glow):
    # v is the height of the tip on screen. Bury the stalk well into the slope.
    x, y, z = project(u, v, depth)
    h = .9*height*depth/aspect
    def stalk(t):
        return (x-h*lean*(1-t*t), y, z-h*(1-t))
    base = np.array([23, 17, 58]) + glow*np.array([47, 6, 61])
    edge = np.array([158, 91, 246]) + glow*np.array([191, 103, 88])
    # A continuous tapered stem anchors the crown.
    for j in range(9):
        a, b, c = stalk(j/8)
        k = len(points)
        for sign in (-1, 1):
            points.append((a+sign*h*.005*(1-j*.083), b, c))
            colors.append(edge*.43 if sign < 0 else base*.72)
        if j:
            faces.append((k-2, k-1, k+1, k))
    for j in range(5):
        level = .21+.07*j
        bract(stalk(level), (.062 if j%2 else -.042)*h, .17*h, h*.014,
              np.array([11,17,43]), edge*.43)
    for j in range(29):
        t = .58+.42*(1-(1-j/29)**1.3)
        x0, y0, z0 = stalk(t)
        angle = 2.4*j
        scale = h*rand(.045, .078)*(1-.52*j/29)
        nx = cos(angle)
        light = .53-.28*nx+.18*sin(angle)+.29*j/29
        bract((x0, y0+.43*scale*sin(angle), z0), scale*(nx+.44*lean), scale,
              scale*.275, base*rand(.76, 1.26), edge*light)
        if j%3 == 0:
            bract((x0, y0-scale*.24, z0), scale*(nx*.67+.2), scale*.55,
                  scale*.24, base, edge*.72)


for u, v, h in [(.27,.873,.17), (.405,.834,.208), (.548,.787,.23),
                (.694,.765,.263), (.793,.717,.29), (.837,.64,.35),
                (.895,.596,.32), (.968,.55,.38), (.925,.812,.33)]:
    for j in range(7):
        x, top = u+rand(-.037,.037), v+rand(-.038,.145)
        spike(x, top, rand(3.05,3.85), h*rand(.7,1.2), rand(.08,.42),
              rand(.15,.52)+.52*meadow_light(x, top+.018))

make_mesh(meadow, 'Lavender | crowns', points, faces, colors)

# Distant flower clusters trace the lit shoulders of the meadow.
points, faces, colors = [], [], []
for i in range(225):
    u = rand(.045, 1.02)
    v = .904-.435*u+.018*sin(13*u)+rand(-.025,.041)
    light = meadow_light(u, v)
    for j in range(5):
        x, y = u+rand(-.012,.012), v+rand(-.021,.023)
        height = rand(.032,.073)
        lean = rand(.08,.44)
        depth = rand(6.2,8.1)
        color = np.array((70,47,148))+np.array((183,68,134))*light*rand(.44,1.18)
        def sprig(f, side):
            return project(x+height*(f*lean+side), y+height*(1-f), depth)
        k = len(points)
        points.extend([sprig(0,-.005), sprig(0,.005), sprig(1,0)])
        colors.extend([color*.14, color*.25, color*.6])
        faces.append((k,k+1,k+2))
        for leaf in range(11):
            f = .59+.04*leaf
            dx = (.026 if leaf%2 else -.026)*(1.48-f)
            k = len(points)
            points.extend([sprig(f,0), sprig(f+.048,dx), sprig(f+.082,dx*.75), sprig(f+.046,0)])
            tip = color*rand(.62,1.38)
            colors.extend([color*.46, tip, tip*1.28, color*.74])
            faces.append((k,k+1,k+2,k+3))
make_mesh(meadow, 'Lavender | distant drifts', points, faces, colors)

# Small emissive lanterns with tapered wings, kept sparse against the fog.
flies = bpy.data.collections.new('04  Fireflies')
scene.collection.children.link(flies)
points, faces, colors = [], [], []
for u, v, size in [(.027,.962,3.2), (.178,.819,1.1), (.461,.648,1.4), (.542,.594,1.1),
                   (.612,.568,2.0), (.719,.507,2.5), (.788,.589,3.5), (.809,.433,1.2),
                   (.921,.893,4.5), (.39,.765,1.1), (.338,.843,1.4), (.88,.54,1.7)]:
    px = size/960
    d = 2.8 if size > 3 else 4.1
    k = len(points)
    points.append(project(u,v,d))
    colors.append((255,197,71))
    for i in range(12):
        a = 2*pi*i/12
        points.append(project(u+px*cos(a)/aspect, v+1.18*px*sin(a), d))
        colors.append((193,78,9))
        faces.append((k, k+1+i, k+1+(i+1)%12))
    for side in (-1,1):
        bract(project(u, v-px*.54, d), px*d*side*2.4/aspect, px*d*1.8/aspect,
              px*d*.46/aspect, np.array([8,4,8]), np.array([35,14,7]))
make_mesh(flies, 'Amber | meadow fireflies', points, faces, colors, 37)

# A soft optical halo from high-intensity highlights only.
effect = scene.compositor_effects.new('Petal and firefly bloom')
tree = bpy.data.node_groups.new('Enchanted | soft glow', 'CompositorNodeTree')
for direction in ['INPUT', 'OUTPUT']:
    tree.interface.new_socket(name='Image', in_out=direction, socket_type='NodeSocketColor')
source = tree.nodes.new('NodeGroupInput')
target = tree.nodes.new('NodeGroupOutput')
source.location.x, target.location.x = -260, 260
glare = tree.nodes.new('CompositorNodeGlare')
glare.inputs['Type'].default_value = 'Fog Glow'
glare.inputs['Threshold'].default_value = .44
glare.inputs['Strength'].default_value = .69
glare.inputs['Size'].default_value = .66
tree.links.new(source.outputs['Image'], glare.inputs['Image'])
tree.links.new(glare.outputs['Image'], target.inputs['Image'])
effect.node_group = tree

meshes = [obj.data for obj in scene.objects if obj.type == 'MESH']
for mesh in meshes:
    assert not mesh.validate(), mesh.name
    assert len(mesh.color_attributes['Twilight'].data) == len(mesh.vertices)
print('Validated', len(meshes), 'meshes with', sum(len(m.vertices) for m in meshes), 'vertices.')
scene.render.filepath = '//' + name + '.png'
scene.cycles.samples = 12
bpy.ops.wm.save_as_mainfile(filepath=str(out / (name+'.blend')), compress=True, relative_remap=False)
bpy.ops.render.render(write_still=True)
