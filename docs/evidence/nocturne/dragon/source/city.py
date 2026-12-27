"""Nocturne among the skyscrapers. usage: blender -b -P city.py -- asleep|flight WIDTH SAMPLES
Then run finish.py with the same shot name. The saved stills used 1920 64; output lands beside the scripts."""
import sys, os, math, random; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import bpy, numpy as np, dragon, post
from dragon import Buf, catmull, norm
from mathutils import Vector, Matrix
SHOT, WIDTH, SPP = sys.argv[sys.argv.index('--') + 1:][:3]; WIDTH, SPP = int(WIDTH), int(SPP); FLY = SHOT == 'flight'
FIGURE = os.path.abspath(HERE + '/../../../../../public/models/nocturne/figure.glb')
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; COL = s.collection; M = dragon.materials(); rnd = random.Random(11)
CAM, TILT, LENS = Vector((0, 0, 3.6)), 8., 21

# ---- materials
def principled(name, base, rough, metal=0., emit=None, es=0.):
    m = bpy.data.materials.new(name); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    return m
class G:
    """Small helper for math node graphs."""
    def __init__(g, mat): g.t = mat.node_tree; g.b = next(n for n in g.t.nodes if n.type == 'BSDF_PRINCIPLED')
    def n(g, kind): return g.t.nodes.new(kind)
    def set(g, sock, v):
        if hasattr(v, 'links'): g.t.links.new(v, sock)
        else: sock.default_value = v
    def m(g, op, a, b=0., c=0.):
        n = g.n('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, b, c)): g.set(n.inputs[i], v)
        return n.outputs[0]
    def noise(g, vec, scale, detail=2.): n = g.n('ShaderNodeTexNoise'); g.set(n.inputs['Vector'], vec); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; return n.outputs[0]
    def white(g, x, y, z): 
        c = g.n('ShaderNodeCombineXYZ'); [g.set(c.inputs[i], v) for i, v in enumerate((x, y, z))]; n = g.n('ShaderNodeTexWhiteNoise'); n.noise_dimensions = '3D'; g.set(n.inputs['Vector'], c.outputs[0]); return n.outputs['Value']
    def ramp(g, x, stops):
        n = g.n('ShaderNodeValToRGB'); g.set(n.inputs[0], x); e = n.color_ramp.elements; e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1); e[1].position, e[1].color = stops[1][0], (*stops[1][1], 1)
        for p, c in stops[2:]: k = e.new(p); k.color = (*c, 1)
        return n.outputs[0]
def facade():
    """Windows in metres of wall: `cell` holds bay width, floor height and the share of lit rooms; `seed` differs per tower."""
    m = principled('facade', (.016, .02, .042), .4); g = G(m); uv = g.n('ShaderNodeUVMap').outputs[0]; sp = g.n('ShaderNodeSeparateXYZ'); g.set(sp.inputs[0], uv)
    a = g.n('ShaderNodeAttribute'); a.attribute_name = 'cell'; c = g.n('ShaderNodeSeparateXYZ'); g.set(c.inputs[0], a.outputs['Vector']); sd = g.n('ShaderNodeAttribute'); sd.attribute_name = 'seed'; seed = sd.outputs['Fac']
    x, y = g.m('DIVIDE', sp.outputs[0], c.outputs[0]), g.m('DIVIDE', sp.outputs[1], c.outputs[1]); ix, iy, fx, fy = g.m('FLOOR', x), g.m('FLOOR', y), g.m('FRACT', x), g.m('FRACT', y)
    box = g.m('MULTIPLY', g.m('LESS_THAN', g.m('ABSOLUTE', g.m('SUBTRACT', fx, .5)), .37), g.m('LESS_THAN', g.m('ABSOLUTE', g.m('SUBTRACT', fy, .52)), .30))
    room = g.white(ix, iy, seed); floor = g.white(3.3, iy, g.m('ADD', seed, 7.7)); block = g.white(g.m('FLOOR', g.m('DIVIDE', ix, 4.)), iy, g.m('ADD', seed, 3.1))
    share = g.m('MULTIPLY', c.outputs[2], g.m('ADD', g.m('MULTIPLY', floor, 1.1), g.m('MULTIPLY', g.m('GREATER_THAN', block, .72), .9))); lit = g.m('MULTIPLY', g.m('LESS_THAN', room, share), box)
    tone = g.white(ix, iy, g.m('ADD', seed, 21.)); col = g.ramp(tone, [(0, (1., .50, .16)), (.45, (1., .68, .32)), (.72, (1., .85, .62)), (.80, (.36, .66, 1.)), (1., (.55, .40, 1.))])
    inside = g.m('ADD', .35, g.m('MULTIPLY', fy, .9)); level = g.m('ADD', .25, g.m('MULTIPLY', g.m('POWER', g.white(ix, iy, g.m('ADD', seed, 40.)), 2.), 1.5))
    g.set(g.b.inputs['Emission Color'], col); g.set(g.b.inputs['Emission Strength'], g.m('MULTIPLY', g.m('MULTIPLY', lit, inside), g.m('MULTIPLY', level, 1.15)))
    g.set(g.b.inputs['Roughness'], g.m('SUBTRACT', .46, g.m('MULTIPLY', box, .36))); return m
def wet_roof():
    m = principled('roof', (.018, .02, .03), .3); g = G(m); p = g.n('ShaderNodeNewGeometry').outputs['Position']
    n = g.noise(p, .22, 4.); mr = g.n('ShaderNodeMapRange'); g.set(mr.inputs[0], n); mr.inputs[1].default_value = .44; mr.inputs[2].default_value = .56; mr.inputs[3].default_value = .035; mr.inputs[4].default_value = .30
    g.set(g.b.inputs['Roughness'], mr.outputs[0]); bp = g.n('ShaderNodeBump'); g.set(bp.inputs['Height'], g.noise(p, 3.2, 3.)); bp.inputs['Strength'].default_value = .10; bp.inputs['Distance'].default_value = .06; g.set(g.b.inputs['Normal'], bp.outputs[0])
    g.b.inputs['Specular IOR Level'].default_value = .9; return m
FAC, ROOF, TRIM, DARK = facade(), wet_roof(), principled('trim', (.022, .026, .05), .42, .3), principled('dark', (.012, .013, .02), .3, .2)

# ---- towers
class City:
    def __init__(c): c.v, c.f, c.uv, c.cell, c.seed = [], [], [], [], []; c.trim, c.neon = Buf(), Buf(); c.k = 0
    def quad(c, q, uv, cell, seed): i = len(c.v); c.v += q; c.f.append((i, i + 1, i + 2, i + 3)); c.uv += uv; c.cell += [cell] * 4; c.seed += [seed] * 4
    def box(c, at, size, buf=None, col=(1, 1, 1), yaw=0.):
        x, y, z = (np.array(size) / 2); V = np.array([(i * x, j * y, k * z) for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)]); r = np.array(Matrix.Rotation(yaw, 3, 'Z')); (buf or c.trim).add(V @ r.T + np.array(at), [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], col)
    def prism(c, pts, z0, z1, cell, seed, top=None, fins=0, bands=0):
        """Walls from outline `pts` (counter-clockwise); `top` scales the upper outline for tapered towers."""
        P = np.array(pts, float); ctr = P.mean(0); Q = ctr + (P - ctr) * (top or 1.); n = len(P); u = 0.
        for i in range(n):
            a, b = P[i], P[(i + 1) % n]; a2, b2 = Q[i], Q[(i + 1) % n]; L = np.linalg.norm(b - a); bays = max(1, round(L / cell[0])); w = bays * cell[0]
            c.quad([(*a, z0), (*b, z0), (*b2, z1), (*a2, z1)], [(u, z0 + 300), (u + w, z0 + 300), (u + w, z1 + 300), (u, z1 + 300)], cell, seed); u += w + cell[0] * 7
            yaw = math.atan2(*(b - a)[::-1]); nrm = np.array(((b - a)[1], -(b - a)[0])) / L
            if fins and not top:
                for k in range(0, bays + 1, fins): p = a + (b - a) * k / bays + nrm * .25; c.box((*p, (z0 + z1) / 2 + .6), (.34, .75, z1 - z0 + 1.2), yaw=yaw)
            if bands and not top:
                for z in np.arange(z0 + bands * cell[1], z1, bands * cell[1]): p = (a + b) / 2 + nrm * .2; c.box((*p, z), (L + .6, .6, .5), yaw=yaw)
            if not top: p = (a + b) / 2; c.box((*p, z1 + .4), (L + .5, .5, 1.6), yaw=yaw)
        c.trim.add([(*p, z1) for p in Q], [tuple(range(n))], (1, 1, 1))
    def rooftop(c, x, y, z, w, d, r):
        for _ in range(r.randint(4, 8)): a, b, h = r.uniform(2, w * .28), r.uniform(2, d * .28), r.uniform(1.5, 6); c.box((x + r.uniform(-.34, .34) * w, y + r.uniform(-.34, .34) * d, z + h / 2), (a, b, h))
        for _ in range(r.randint(1, 3)):
            px, py, h = x + r.uniform(-.3, .3) * w, y + r.uniform(-.3, .3) * d, r.uniform(9, 26); c.box((px, py, z + h / 2), (.35, .35, h)); c.box((px, py, z + h * .7), (2.4, .15, .15)); c.neon.ball((px, py, z + h), .32, (3., .25, .12), 8)
    def tower(c, x, y, w, d, z1, kind, lit=.42, strip=None):
        c.k += 1; r = random.Random(c.k * 17); seed = c.k * 3.17; cell = (r.uniform(2.1, 3.1), r.uniform(3.3, 3.9), lit); rect = lambda s=1., t=1.: [(x - w * s / 2, y - d * t / 2), (x + w * s / 2, y - d * t / 2), (x + w * s / 2, y + d * t / 2), (x - w * s / 2, y + d * t / 2)]
        z0 = -170
        if kind == 'deco':
            z = z0; H = z1 - z0
            for s, h in ((1, .66), (.80, .84), (.58, .94), (.34, 1.)): c.prism(rect(s, s), z, z0 + H * h, cell, seed + s, fins=2); z = z0 + H * h
            c.box((x, y, z1 + 9), (.8, .8, 18)); c.neon.ball((x, y, z1 + 18), .4, (3., .25, .12), 8); w = d = 0
        elif kind == 'slab': c.prism(rect(), z0, z1, cell, seed, bands=5); c.box((x + w * .2, y, z1 + 4), (w * .4, d * .6, 8))
        elif kind == 'fin': c.prism(rect(), z0, z1, cell, seed, fins=1); c.prism(rect(.7, .7), z1, z1 + 9, cell, seed + 1)
        elif kind == 'round': c.prism([(x + w / 2 * math.cos(t), y + d / 2 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)], z0, z1, (w * math.pi / 28 / 1.5, cell[1], lit), seed, bands=4); [c.neon.tube([(x + (w / 2 + .9) * math.cos(t), y + (d / 2 + .9) * math.sin(t), z1 - g) for t in np.linspace(0, 6.283, 40, endpoint=False)], .2, np.array(VIOLET if x < 0 else CYAN) * 1.5, 5, True) for g in (1, 5, 9)]
        elif kind == 'taper': c.prism(rect(), z0, z1, cell, seed, top=.55); c.box((x, y, z1 + 8), (.7, .7, 16)); w, d = w * .5, d * .5
        elif kind == 'notch':
            for sx, sy, h in ((-1, -1, 0), (1, 1, -12), (1, -1, -26), (-1, 1, -7)): c.prism([(x + sx * w / 4 + i * w / 4.1, y + sy * d / 4 + j * d / 4.1) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], z0, z1 + h, cell, seed + h, fins=3, bands=9)
        if w and kind != 'taper': c.rooftop(x, y, z1, w, d, r)
        if strip:   # a few slim accents, not an outline on every edge
            for sx in (-1, 1): c.box((x + sx * (w or 1) * .5, y - (d or 1) * .5 - .5, z1 - 32), (.45, .45, 58), c.neon, strip)
    def build(c):
        m = bpy.data.meshes.new('towers'); m.from_pydata(c.v, [], c.f); u = m.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.array(c.uv, 'f').ravel())
        a = m.attributes.new('cell', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.array(c.cell, 'f').ravel()); a = m.attributes.new('seed', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.array(c.seed, 'f')); m.materials.append(FAC)
        COL.objects.link(bpy.data.objects.new('towers', m)); t = c.trim.object('trim', COL, TRIM); t.data.polygons.foreach_set('use_smooth', [False] * len(t.data.polygons)); return c.neon.object('city neon', COL, M['neon'])
C = City(); CYAN, VIOLET, PINK = (.10, .95, 1.4), (.55, .22, 1.7), (1.1, .16, .95)
q = .55 if FLY else 1.   # in flight the dragon has drained most of the windows
HX, HY, HW = 41, 186, 52
for a in [(-80, 68, 44, 42, 40, 'fin', .26), (-63, 126, 42, 44, 33, 'notch', .40), (-98, 200, 44, 44, 92, 'deco', .42, CYAN), (-47, 292, 44, 40, 66, 'round', .4), (-116, 300, 40, 40, 128, 'taper', .42),
          (86, 72, 46, 42, 34, 'slab', .28), (95, 132, 42, 42, 84, 'round', .36), (112, 218, 44, 50, 66, 'fin', .4, VIOLET), (100, 320, 46, 40, 128, 'deco', .4, PINK), (12, 400, 46, 40, 84, 'notch', .42),
          (-12, 560, 50, 50, 190, 'deco', .42, VIOLET), (-190, 330, 56, 44, 118, 'slab', .4), (-150, 420, 60, 50, 170, 'notch', .4, PINK), (200, 330, 56, 50, 120, 'taper', .36), (190, 460, 60, 50, 200, 'fin', .38, CYAN)]: C.tower(*a[:6], a[6] * q, *(a[7:] or (None,)))
for i in range(46): t = rnd.uniform(-.95, .95); y = rnd.uniform(470, 1100); C.tower(t * y * .85, y, rnd.uniform(34, 70), 40, rnd.uniform(.0, .17) * y + 8, rnd.choice(('fin', 'slab', 'deco', 'taper', 'round')), .42 * q, rnd.choice((None, None, CYAN, VIOLET, PINK)))
# The tallest tower, which carries the sign.
rect = lambda s: [(HX - HW * s / 2, HY - HW * s / 2), (HX + HW * s / 2, HY - HW * s / 2), (HX + HW * s / 2, HY + HW * s / 2), (HX - HW * s / 2, HY + HW * s / 2)]
for s_, a, b in ((1., -170, 79), (.78, 79, 91), (.5, 91, 104), (.24, 104, 116)): C.prism(rect(s_), a, b, (2.6, 3.6, .34 * q), 90 + s_, fins=2)
C.box((HX, HY, 134), (1, 1, 36))
F = HY - HW / 2   # front face
SX, SZ, SW, SH = HX, 41, 45, 60; C.box((SX, F - 1.2, SZ), (SW, 1.4, SH)); 
for x in (-1, 1): C.box((SX + x * (SW / 2 + .4), F - 1.6, SZ), (1., 2.6, SH + 2))
for z in (-1, 1): C.box((SX, F - 1.6, SZ + z * (SH / 2 + .4)), (SW + 2, 2.6, 1.))
fr = np.array((1., .42, .08)) * (.5 if FLY else 1.6)
for g in (1.2, 2.1): x, z = SW / 2 - g, SH / 2 - g; C.neon.tube([(SX - x, F - 2.2, SZ - z), (SX + x, F - 2.2, SZ - z), (SX + x, F - 2.2, SZ + z), (SX - x, F - 2.2, SZ + z)], .14, fr, 6, True)
# Railways threading between the buildings.
def railway(path, start, cars, seed):
    P, S = dragon.resample(catmull(path), 1.); T = np.gradient(P, axis=0); yaw = np.arctan2(T[:, 1], T[:, 0])
    for i in range(0, len(P) - 4, 4): C.box(P[i + 2] - (0, 0, 1.2), (4.6, 5.2, 1.), yaw=yaw[i + 2]); C.box(P[i + 2] - (0, 0, 2.6), (4.6, 2.2, 2.2), yaw=yaw[i + 2])
    for i in range(20, len(P), 46): C.box(P[i] - (0, 0, 80), (2.6, 2.6, 155), yaw=yaw[i])
    for k in range(cars):
        i = start + k * 18
        if i >= len(P): break
        C.box(P[i] + (0, 0, 1.5), (17, 3.3, 3.5), yaw=yaw[i]); t = np.array((math.cos(yaw[i]), math.sin(yaw[i]), 0)); nn = np.array((t[1], -t[0], 0))
        for j in range(8): C.box(P[i] + t * (j - 3.5) * 1.95 + nn * 1.68 + (0, 0, 2.), (1.45, .06, 1.25), C.neon, np.array((1., .62, .28)) * 2.6, yaw[i])
railway([(-120, 96, -13), (-60, 86, -12), (-10, 92, -9), (40, 108, -7), (110, 98, -6)], 62, 6, 1); railway([(-140, 262, 22), (-40, 252, 24), (20, 236, 25), (90, 250, 27), (160, 270, 28)], 60, 7, 2)
# Lettering.
def text(body, at, size, col, rot=(90, 0, 0), vertical=False, bold=.02, font=None):
    c = bpy.data.curves.new(body, 'FONT'); c.body = '\n'.join(body) if vertical else body; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.size = size; c.extrude = .05; c.offset = bold * size; c.space_line = .86; c.space_character = 1.12
    m = principled(body, (0, 0, 0), .4, 0, col, 1.); c.materials.append(m); o = bpy.data.objects.new(body, c); o.location = at; o.rotation_euler = [math.radians(a) for a in rot]; COL.objects.link(o); return o
text('NOCTURNE', (SX, F - 2.4, SZ - SH / 2 - 5.2), 6.6, tuple(np.array((1., .50, .12)) * (1.0 if FLY else 3.)))
def blade(word, x, y, z, w, h, col, size): C.box((x, y, z), (w, 1.6, h)); C.neon.tube([(x - w / 2 + .4, y - 1, z - h / 2 + .4), (x + w / 2 - .4, y - 1, z - h / 2 + .4), (x + w / 2 - .4, y - 1, z + h / 2 - .4), (x - w / 2 + .4, y - 1, z + h / 2 - .4)], .11, np.array(col) * 1.6, 6, True); text(word, (x, y - 1.1, z), size, tuple(np.array(col) * 2.2), vertical=True)
blade('LAIN', 69.5, 112, 27, 7, 29, PINK, 7.2)
BX, BY, BZ = -49, 102.3, 10; C.box((BX - 3.4, BY + .6, BZ), (27, .8, 14)); text('BIDU', (BX - 7.6, BY - .1, BZ + 2.2), 6.2, tuple(np.array(CYAN) * 2.2)); text('SOFTWORKS', (BX - 7.6, BY - .1, BZ - 3.4), 2.45, tuple(np.array(CYAN) * 1.8))
C.neon.tube([(BX + 5.5 + 3.4 * math.cos(t), BY - .2, BZ + 3.4 * math.sin(t)) for t in np.linspace(0, 6.283, 40, endpoint=False)], .2, np.array(CYAN) * 2.2, 6, True)
C.neon.tube([(BX + 5.5 + 5.2 * math.cos(t) + .9 * math.sin(t), BY - .4, BZ - 2.4 * math.cos(t) + 1.2 * math.sin(t)) for t in np.linspace(0, 6.283, 48, endpoint=False)], .14, np.array((.9, .8, 1.3)) * 1.8, 6, True)
if FLY:
    for i in range(110):   # sparks from the torn brackets
        cx, cz = rnd.choice(((SX - SW / 2, SZ + SH / 2), (SX - SW / 2, SZ - 8), (SX + SW / 2, SZ + 14), (SX - 6, SZ - SH / 2))); g = abs(rnd.gauss(0, 1)); p = np.array((cx + rnd.gauss(0, 2.2) * (1 + g), F - 3 - rnd.random() * 4, cz - g * 7 + rnd.random() * 2)); C.neon.tube([p, p + (rnd.gauss(0, .35), 0, -rnd.uniform(.4, 1.5))], [.10, .03], np.array((1., .62, .22)) * rnd.uniform(3, 9), 5)
CN = C.build()

# ---- the roof we stand on
R = Buf(); C2 = City(); C2.trim = R; E = 23.5
m = bpy.data.meshes.new('roof'); m.from_pydata([(-40, -6, 0), (40, -6, 0), (40, E, 0), (-40, E, 0)], [], [(0, 1, 2, 3)]); m.materials.append(ROOF); COL.objects.link(bpy.data.objects.new('roof', m))
C2.box((0, E + .2, .16), (80, .5, .42)); C2.box((0, E + .2, .43), (80, .7, .1))
for i in range(-26, 27): C2.box((i * 1.5, E + .2, .95), (.05, .05, 1.1))
for z in (.95, 1.48): C2.box((0, E + .2, z), (80, .06, .06))
C2.box((10.6, 15.5, 1.0), (3.6, 3., 2.)); C2.box((10.6, 15.5, 2.08), (3.8, 3.2, .16)); C2.box((14.8, 17, .8), (3., 2.6, 1.6)); C2.box((8.0, 18.5, .3), (.4, 9, .4)); C2.box((-12.6, 17, 2.4), (.22, .22, 4.8))
for dx in (-1.6, 1.6):
    for dy in (-1.2, 1.2): C2.box((-14.6 + dx, 18 + dy, 1.4), (.18, .18, 2.8))
R.tube([(-14.6, 18, 2.8), (-14.6, 18, 6.2)], 2.1, (1, 1, 1), 26); R.tube([(-14.6, 18, 6.2), (-14.6, 18, 7.3)], [2.3, .2], (1, 1, 1), 26)
for z in (3.4, 4.5, 5.6): R.tube([(-14.6 + 2.13 * math.cos(t), 18 + 2.13 * math.sin(t), z) for t in np.linspace(0, 6.283, 30, endpoint=False)], .05, (1, 1, 1), 5, True)
o = R.object('roof props', COL, DARK); o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
bpy.ops.import_scene.gltf(filepath=FIGURE)
coat = principled('coat', (.012, .013, .02), .42); FX, FY = (-.9 if FLY else 2.6, 12.4)
for o in [o for o in bpy.context.selected_objects]:
    if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(coat)
    if o.parent is None: o.location += Vector((FX, FY, 0)); 

# ---- the dragon
SIDE = (0, -1, 0); coil = [(a + 11, b, c) for a, b, c in [(32, 0, 43), (38.5, 0, 41.5), (41, 0, 35), (36, 0, 29.5), (28, 0, 28.5), (19.5, 0, 31), (14.6, 0, 40), (15.5, 0, 53), (23, 0, 62), (34, 0, 63.5), (43.5, 0, 57), (46.6, 0, 44), (45.6, 0, 29), (38, 0, 19.6), (26, 0, 17.6), (16, 0, 20.5)]]
def in_sign(bright, name, pulses=()):
    d = dragon.dragon(name, COL, M, coil, R=2.35, k=3.3, bright=bright, side=SIDE, head_dir=(-1, 0, -.10), head_up=(0, 0, 1), pulses=pulses, legs=((.27, .8), (.63, -.6)),
        pose=dict(jaw=1, eye='closed', wind=(-1, 0, -.25), whisker=[(2.45, .52, .02), (2.9, .9, .0), (2.9, 1.1, -.6), (2.3, 1.2, -1.0), (1.5, 1.2, -.9)]))
    for o in d['objects']:
        if o: o.scale.y = .30; o.location.y = F - 3.4
    d['P'] = d['P'] * (1, .3, 1) + (0, F - 3.4, 0); return d
if FLY:
    ghost = in_sign(.03, 'ghost')
    for o in ghost['objects']:
        if o and ('body' in o.name or 'head' in o.name): o.data.materials[0] = DARK
    PATH = [(-6, 40, 12.5), (-13.5, 46, 15.5), (-23.5, 57, 14.5), (-29, 75, 6), (-18, 93, -4), (8, 104, -6), (36, 118, -3), (62, 138, 16), (79, 166, 44), (78, 204, 56), (54, 228, 66), (22, 226, 74), (2, 204, 80), (8, 170, 82), (32, 152, 81), (58, 150, 84), (80, 160, 93), (92, 158, 104)]
    D = dragon.dragon('dragon', COL, M, PATH, R=2.45, k=3.7, bright=1.1, pulses=((.12, .03, .7), (.36, .035, .7), (.62, .04, .7)), head_dir=(.72, -.66, -.16), head_up=(.05, .1, 1), pose=dict(jaw=24, eye='open', look=(.05, -.45, -.18), wind=(-1, 0, .15), whisker=[(2.45, .52, .02), (2.55, .95, .28), (1.9, 1.45, .62), (.9, 1.7, .36), (-.2, 1.95, .8), (-1.5, 1.85, .55)]), legs=((.085, 1.), (.34, -.7)), toward=(0, -.9, 0))
else: D = in_sign(.50, 'asleep', ((.0, .06, .5),))
for i, (x, z, sz) in enumerate(() if FLY else ((32, 49.0, 2.6), (35.6, 52.0, 3.4), (40.4, 55.4, 4.4))): text('Z' if i else 'z', (x, F - 4, z), sz, tuple(np.array((1., .74, .40)) * 2.4), (90, 0, -0), bold=.0)
for o in D['objects']:
    if o: o.visible_shadow = False; o.visible_diffuse = False
CN.visible_diffuse = False
step = int(6 / .5); L = [(D['P'][i], float(D['lum'][i])) for i in range(4, len(D['P']) - 6, step)]
for p, l in L:
    d = bpy.data.lights.new('d', 'POINT'); d.energy = (19000 if FLY else 9000) * l; d.color = (1., .13, .06); d.shadow_soft_size = 2.3; o = bpy.data.objects.new('d', d); o.location = p if FLY else Vector(p) - Vector((0, 5, 0)); o.visible_glossy = False; o.visible_camera = False; COL.objects.link(o)
def area(at, to, size, power, col):
    d = bpy.data.lights.new('a', 'AREA'); d.energy = power; d.size = size; d.color = col; o = bpy.data.objects.new('a', d); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); o.visible_glossy = False; o.visible_camera = False; COL.objects.link(o)
area((0, 110, -75), (0, 125, 0), 60, 420000, (.12, .42, 1.)); area((-10, 270, -70), (0, 280, 0), 90, 800000, (.55, .16, 1.)); area((69, 104, 27), (86, 112, 24), 10, 22000, PINK); area((-62, 92, 10), (-63, 104, 8), 14, 16000, CYAN)
d = bpy.data.lights.new('moon', 'SUN'); d.energy = .55; d.color = (.50, .62, 1.); d.angle = .03; o = bpy.data.objects.new('moon', d); o.rotation_euler = Vector((.45, -.75, -.55)).to_track_quat('-Z', 'Y').to_euler(); COL.objects.link(o)

# ---- sky and camera
w = bpy.data.worlds.new('sky'); s.world = w; nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND'); g = G.__new__(G); g.t = nt; tc = g.n('ShaderNodeTexCoord').outputs['Generated']; sp = g.n('ShaderNodeSeparateXYZ'); g.set(sp.inputs[0], tc)
mp = g.n('ShaderNodeMapping'); g.set(mp.inputs[0], tc); mp.inputs['Scale'].default_value = (1, 1, 3.2); cl = g.noise(mp.outputs[0], 2.6, 6.); h = g.m('ADD', sp.outputs[2], g.m('MULTIPLY', g.m('SUBTRACT', cl, .5), .34))
g.set(bg.inputs[0], g.ramp(h, [(0, (.20, .085, .36)), (.75, (.008, .012, .05)), (.16, (.115, .060, .29)), (.38, (.030, .030, .13))])); bg.inputs[1].default_value = .95
MO = Vector((-268, 900, 452)); b = Buf(); b.ball(MO, 46, (1, 1, 1), 48); mm = principled('moonface', (0, 0, 0), 1, 0, (1, 1, 1), 1.); g = G(mm); g.set(g.b.inputs['Emission Color'], g.ramp(g.noise(g.n('ShaderNodeNewGeometry').outputs['Position'], .022, 4.), [(.40, (.40, .40, .72)), (.60, (.95, .92, 1.15))])); mo = b.object('moonface', COL, mm); mo.visible_diffuse = False
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); COL.objects.link(cam); cam.location = CAM; cam.rotation_euler = (math.radians(90 + TILT), 0, 0); cam.data.lens = LENS; cam.data.clip_end = 6000; s.camera = cam

# ---- render
s.render.engine = 'CYCLES'; c = s.cycles; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'CUDA'; p.get_devices()
for d in p.devices: d.use = d.type == 'CUDA'
c.device = 'GPU'; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.max_bounces = 5; c.diffuse_bounces = 1; c.glossy_bounces = 3; c.sample_clamp_indirect = 6; c.caustics_reflective = False
s.view_layers[0].use_pass_z = True; s.render.resolution_x, s.render.resolution_y = WIDTH, WIDTH * 9 // 16; s.view_settings.view_transform = 'Raw'
OUT = f'{HERE}/{SHOT}'; s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; s.render.filepath = OUT + '.exr'
np.savez(OUT + '_lights.npz', p=np.array([p for p, l in L]), l=np.array([l for p, l in L]), cam=np.array(CAM), tilt=TILT, lens=LENS, fly=FLY)
bpy.ops.render.render(write_still=True)
