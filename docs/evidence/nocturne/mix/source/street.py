"""Nocturne as a raised alley that opens onto the neon city. Every light is its own group; comp.py animates them.
usage: blender -b -P street.py -- lights|train WIDTH SAMPLES
The saved video used "lights 1600 440" and "train 1600 16", then "blender -b -P unpack.py", then
"python3 comp.py 0 300 1 frames" and ffmpeg at 30 fps. Output lands beside the scripts."""
import sys, os, math, random; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import bpy, numpy as np, dragon, post
from dragon import Buf, catmull, norm
from mathutils import Vector, Matrix
SHOT, WIDTH, SPP = sys.argv[sys.argv.index('--') + 1:][:3]; WIDTH, SPP = int(WIDTH), int(SPP); FLY = False; TRAIN = SHOT == 'train'; GROUPS = ['base']; INFO = {}
FIGURE = os.path.abspath(HERE + '/../../../../../public/models/nocturne/figure.glb')
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; COL = s.collection; M = dragon.materials(); rnd = random.Random(11)
def gid(name, **info):
    if name not in GROUPS: GROUPS.append(name); INFO[name] = info
    return GROUPS.index(name)
CAM, TILT, YAW, LENS = Vector((0, 0, 3.6)), 8., 5., 21; import kit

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
def aov(g, name, x, y=0., z=0.):
    n = g.n('ShaderNodeOutputAOV'); n.aov_name = name
    if hasattr(x, 'type') and x.type == 'RGBA': g.set(n.inputs['Color'], x); return
    c = g.n('ShaderNodeCombineXYZ'); [g.set(c.inputs[i], v) for i, v in enumerate((x, y, z))]; g.set(n.inputs['Color'], c.outputs[0])
def attr(g, name, out='Fac'): a = g.n('ShaderNodeAttribute'); a.attribute_name = name; return a.outputs[out]
def scaled(g, col, k): n = g.n('ShaderNodeVectorMath'); n.operation = 'SCALE'; g.set(n.inputs[0], col); g.set(n.inputs['Scale'], k); return n.outputs[0]
def vecaov(g, name, v): n = g.n('ShaderNodeOutputAOV'); n.aov_name = name; g.set(n.inputs['Color'], v)
def tag(ob, group, p=0.):
    n = len(ob.data.vertices); a = ob.data.attributes.new('gid', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.full(n, gid(group), 'f')); a = ob.data.attributes.new('p', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.broadcast_to(np.asarray(p, 'f'), (n,)).copy()); ob.lightgroup = group; return ob
def verts(ob): a = np.empty(len(ob.data.vertices) * 3, 'f'); ob.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def neon(group, fill, pf=None, **info): gid(group, **info); b = Buf(); fill(b); o = b.object(group, COL, M['neon']); return tag(o, group, 0. if pf is None else pf(verts(o)))
for k in ('neon', 'shell'):
    g = G.__new__(G); g.t = M[k].node_tree; aov(g, 'I', 1., attr(g, 'gid'), attr(g, 'p'))
    if k == 'neon': vecaov(g, 'N', attr(g, 'tint', 'Color'))
    else: mr = next(n for n in g.t.nodes if n.type == 'MAP_RANGE'); vecaov(g, 'N', scaled(g, attr(g, 'tint', 'Color'), mr.outputs[0]))
SCRM = bpy.data.materials.new('screen'); SCRM.node_tree.nodes.clear(); g = G.__new__(G); g.t = SCRM.node_tree; e_ = g.n('ShaderNodeEmission'); g.t.links.new(e_.outputs[0], g.n('ShaderNodeOutputMaterial').inputs[0]); e_.inputs[0].default_value = (1, 1, 1, 1)
aov(g, 'I', 1., attr(g, 'gid'), 0.); aov(g, 'N', 1., 1., 1.); uv_ = g.n('ShaderNodeUVMap').outputs[0]; vecaov(g, 'C', uv_)
def facade():
    """Windows in metres of wall: `cell` holds bay width, floor height and the share of lit rooms; `seed` differs per tower."""
    m = principled('facade', (.016, .02, .042), .4); g = G(m); uv = g.n('ShaderNodeUVMap').outputs[0]; sp = g.n('ShaderNodeSeparateXYZ'); g.set(sp.inputs[0], uv)
    a = g.n('ShaderNodeAttribute'); a.attribute_name = 'cell'; c = g.n('ShaderNodeSeparateXYZ'); g.set(c.inputs[0], a.outputs['Vector']); sd = g.n('ShaderNodeAttribute'); sd.attribute_name = 'seed'; seed = sd.outputs['Fac']
    x, y = g.m('DIVIDE', sp.outputs[0], c.outputs[0]), g.m('DIVIDE', sp.outputs[1], c.outputs[1]); ix, iy, fx, fy = g.m('FLOOR', x), g.m('FLOOR', y), g.m('FRACT', x), g.m('FRACT', y)
    box = g.m('MULTIPLY', g.m('LESS_THAN', g.m('ABSOLUTE', g.m('SUBTRACT', fx, .5)), .37), g.m('LESS_THAN', g.m('ABSOLUTE', g.m('SUBTRACT', fy, .52)), .30))
    room = g.white(ix, iy, seed); floor = g.white(3.3, iy, g.m('ADD', seed, 7.7)); block = g.white(g.m('FLOOR', g.m('DIVIDE', ix, 4.)), iy, g.m('ADD', seed, 3.1))
    share = g.m('MULTIPLY', c.outputs[2], g.m('ADD', g.m('MULTIPLY', floor, 1.1), g.m('MULTIPLY', g.m('GREATER_THAN', block, .72), .9))); lit = g.m('MULTIPLY', g.m('LESS_THAN', room, share), box)
    tone = g.white(ix, iy, g.m('ADD', seed, 21.))
    inside = g.m('ADD', .35, g.m('MULTIPLY', fy, .9)); level = g.m('ADD', .25, g.m('MULTIPLY', g.m('POWER', g.white(ix, iy, g.m('ADD', seed, 40.)), 2.), 1.5)); pot = g.m('MULTIPLY', box, g.m('MULTIPLY', inside, g.m('MULTIPLY', level, 1.15)))
    g.b.inputs['Emission Color'].default_value = (1, 1, 1, 1); g.set(g.b.inputs['Emission Strength'], pot)
    aov(g, 'W', pot, g.m('MULTIPLY', pot, lit), g.m('MULTIPLY', pot, tone)); aov(g, 'I', 1., attr(g, 'gid'), g.m('SUBTRACT', g.m('MULTIPLY', g.m('ADD', iy, .5), g.m('DIVIDE', c.outputs[1], 100.)), 3.)); aov(g, 'C', room, g.m('MULTIPLY', ix, g.m('DIVIDE', c.outputs[0], 100.)), 0.)
    g.set(g.b.inputs['Roughness'], g.m('SUBTRACT', .46, g.m('MULTIPLY', box, .36))); return m
def wet_roof():
    m = principled('roof', (.018, .02, .03), .3); g = G(m); p = g.n('ShaderNodeNewGeometry').outputs['Position']
    n = g.noise(p, .22, 4.); mr = g.n('ShaderNodeMapRange'); g.set(mr.inputs[0], n); mr.inputs[1].default_value = .44; mr.inputs[2].default_value = .56; mr.inputs[3].default_value = .035; mr.inputs[4].default_value = .30
    g.set(g.b.inputs['Roughness'], mr.outputs[0]); bp = g.n('ShaderNodeBump'); g.set(bp.inputs['Height'], g.noise(p, 3.2, 3.)); bp.inputs['Strength'].default_value = .10; bp.inputs['Distance'].default_value = .06; g.set(g.b.inputs['Normal'], bp.outputs[0])
    g.b.inputs['Specular IOR Level'].default_value = .9; aov(g, 'R', 1.); return m
FAC, ROOF, TRIM, DARK = facade(), wet_roof(), principled('trim', (.022, .026, .05), .42, .3), principled('dark', (.012, .013, .02), .3, .2)

# ---- towers
class City:
    def __init__(c): c.v, c.f, c.uv, c.cell, c.seed, c.g, c.cur = [], [], [], [], [], [], 'base'; c.trim, c.neon = Buf(), Buf(); c.k = 0; c.name = 'FAR'; c.strips = []; c.rings = []
    def quad(c, q, uv, cell, seed): i = len(c.v); c.v += q; c.f.append((i, i + 1, i + 2, i + 3)); c.uv += uv; c.cell += [cell] * 4; c.seed += [seed] * 4; c.g.append(c.cur)
    def box(c, at, size, buf=None, col=(1, 1, 1), yaw=0.):
        x, y, z = (np.array(size) / 2); V = np.array([(i * x, j * y, k * z) for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)]); r = np.array(Matrix.Rotation(yaw, 3, 'Z')); (buf or c.trim).add(V @ r.T + np.array(at), [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], col)
    def prism(c, pts, z0, z1, cell, seed, top=None, fins=0, bands=0):
        """Walls from outline `pts` (counter-clockwise); `top` scales the upper outline for tapered towers."""
        P = np.array(pts, float); ctr = P.mean(0); Q = ctr + (P - ctr) * (top or 1.); n = len(P); u = 0.
        for i in range(n):
            a, b = P[i], P[(i + 1) % n]; a2, b2 = Q[i], Q[(i + 1) % n]; L = np.linalg.norm(b - a); bays = max(1, round(L / cell[0])); w = bays * cell[0]
            cuts = [z0, z1] if top or c.name == 'FAR' or not z0 < 30 < z1 else [z0, 30, z1]
            for lo, hi in zip(cuts, cuts[1:]):
                c.cur = c.name if c.name == 'FAR' else c.name + ('b' if (lo + hi) / 2 > 30 or lo >= 30 else 'a'); gid(c.cur, kind='win', x=float(ctr[0]), y=float(ctr[1]), top=float(z1))
                if len(cuts) == 2: c.quad([(*a, z0), (*b, z0), (*b2, z1), (*a2, z1)], [(u, z0 + 300), (u + w, z0 + 300), (u + w, z1 + 300), (u, z1 + 300)], cell, seed)
                else: c.quad([(*a, lo), (*b, lo), (*b, hi), (*a, hi)], [(u, lo + 300), (u + w, lo + 300), (u + w, hi + 300), (u, hi + 300)], cell, seed)
            u += w + cell[0] * 7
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
        elif kind == 'round': c.prism([(x + w / 2 * math.cos(t), y + d / 2 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)], z0, z1, (w * math.pi / 28 / 1.5, cell[1], lit), seed, bands=4); c.rings.append((x, y, w, d, z1)) if c.name != 'FAR' else None
        elif kind == 'taper': c.prism(rect(), z0, z1, cell, seed, top=.55); c.box((x, y, z1 + 8), (.7, .7, 16)); w, d = w * .5, d * .5
        elif kind == 'notch':
            for sx, sy, h in ((-1, -1, 0), (1, 1, -12), (1, -1, -26), (-1, 1, -7)): c.prism([(x + sx * w / 4 + i * w / 4.1, y + sy * d / 4 + j * d / 4.1) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], z0, z1 + h, cell, seed + h, fins=3, bands=9)
        if w and kind != 'taper': c.rooftop(x, y, z1, w, d, r)
        if strip:   # a few slim accents, not an outline on every edge
            [c.strips.append((x + sx * (w or 26) * .5, y - (d or 26) * .5 - .7, z1 - 64, z1 - 2, strip)) for sx in (-1, 1)]
    def build(c):
        F_ = np.array(c.f); V_ = np.array(c.v, 'f'); U_ = np.array(c.uv, 'f'); ce, se = np.array(c.cell, 'f'), np.array(c.seed, 'f'); gs = np.array(c.g)
        for name in dict.fromkeys(c.g):
            k = np.nonzero(gs == name)[0]; ix = F_[k].ravel(); m = bpy.data.meshes.new(name); m.from_pydata(V_[ix].tolist(), [], [tuple(range(i * 4, i * 4 + 4)) for i in range(len(k))]); u = m.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', U_[ix].ravel())
            a = m.attributes.new('cell', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', ce[ix].ravel()); a = m.attributes.new('seed', 'FLOAT', 'POINT'); a.data.foreach_set('value', se[ix]); m.materials.append(FAC); ob = bpy.data.objects.new(name, m); COL.objects.link(ob); tag(ob, name)
        t = c.trim.object('trim', COL, TRIM); t.data.polygons.foreach_set('use_smooth', [False] * len(t.data.polygons)); gid('TWK', kind='neon'); o = c.neon.object('TWK', COL, M['neon']); v = verts(o); return tag(o, 'TWK', np.repeat(np.random.default_rng(2).random(len(v) // 40 + 1), 40)[:len(v)])
C = City(); CYAN, VIOLET, PINK = (.10, .95, 1.4), (.55, .22, 1.7), (1.1, .16, .95)
q = .55 if FLY else 1.   # in flight the dragon has drained most of the windows
HX, HY, HW = 41, 186, 52
for a in [(-80, 68, 44, 42, 40, 'fin', .26), (-63, 126, 42, 44, 33, 'notch', .40), (-98, 200, 44, 44, 92, 'deco', .42, CYAN), (-47, 292, 44, 40, 66, 'round', .4), (-2, 292, 38, 34, 38, 'slab', .4), (-116, 300, 40, 40, 128, 'taper', .42),
          (86, 72, 46, 42, 34, 'slab', .28), (95, 132, 42, 42, 84, 'round', .36), (112, 218, 44, 50, 66, 'fin', .4, VIOLET), (100, 320, 46, 40, 128, 'deco', .4, PINK), (12, 400, 46, 40, 84, 'notch', .42),
          (-12, 560, 50, 50, 190, 'deco', .42, VIOLET), (-190, 330, 56, 44, 118, 'slab', .4), (-150, 420, 60, 50, 170, 'notch', .4, PINK), (200, 330, 56, 50, 120, 'taper', .36), (190, 460, 60, 50, 200, 'fin', .38, CYAN)]: C.name = f'T{C.k}'; C.tower(*a[:6], a[6] * q, *(a[7:] or (None,)))
C.name = 'FAR'
for i in range(46): t = rnd.uniform(-.95, .95); y = rnd.uniform(470, 1100); C.tower(t * y * .85, y, rnd.uniform(34, 70), 40, rnd.uniform(.0, .17) * y + 8, rnd.choice(('fin', 'slab', 'deco', 'taper', 'round')), .42 * q, rnd.choice((None, None, CYAN, VIOLET, PINK)))
# The tallest tower, which carries the sign.
rect = lambda s: [(HX - HW * s / 2, HY - HW * s / 2), (HX + HW * s / 2, HY - HW * s / 2), (HX + HW * s / 2, HY + HW * s / 2), (HX - HW * s / 2, HY + HW * s / 2)]
C.name = 'HERO'
for s_, a, b in ((1., -170, 79), (.78, 79, 91), (.5, 91, 104), (.24, 104, 116)): C.prism(rect(s_), a, b, (2.6, 3.6, .34 * q), 90 + s_, fins=2)
C.box((HX, HY, 134), (1, 1, 36))
F = HY - HW / 2   # front face
SX, SZ, SW, SH = HX, 53, 25, 33; C.box((SX, F - 1.2, SZ), (SW, 1.4, SH));
for x in (-1, 1): C.box((SX + x * (SW / 2 + .3), F - 1.4, SZ), (.6, 2., SH + 1.2))
for z in (-1, 1): C.box((SX, F - 1.6, SZ + z * (SH / 2 + .3)), (SW + 1.2, 2., .6))
fr = np.array((1., .42, .08)) * 1.6
neon('FRAME', lambda b: [b.tube([(SX - x, F - 2.2, SZ - z), (SX + x, F - 2.2, SZ - z), (SX + x, F - 2.2, SZ + z), (SX - x, F - 2.2, SZ + z)], .10, fr, 6, True) for x, z in ((SW / 2 - .7, SH / 2 - .7), (SW / 2 - 1.3, SH / 2 - 1.3))])
# Railways threading between the buildings.
def railway(path, start, cars, seed):
    P, S = dragon.resample(catmull(path), 1.); T = np.gradient(P, axis=0); yaw = np.arctan2(T[:, 1], T[:, 0])
    for i in range(0, len(P) - 4, 4): C.box(P[i + 2] - (0, 0, 1.2), (4.6, 5.2, 1.), yaw=yaw[i + 2]); C.box(P[i + 2] - (0, 0, 2.6), (4.6, 2.2, 2.2), yaw=yaw[i + 2])
    for i in range(20, len(P), 46): C.box(P[i] - (0, 0, 80), (2.6, 2.6, 155), yaw=yaw[i])
    if TRAIN:
        o = np.array((0, 0, .1)); nn = np.stack([T[:, 1], -T[:, 0], 0 * T[:, 0]], 1); a, b = P + nn * 1.7 + (0, 0, -.2), P + nn * 1.7 + (0, 0, 3.6); n = len(P); m = bpy.data.meshes.new('train'); m.from_pydata(np.vstack([a, b]).tolist(), [], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)])
        t_ = m.attributes.new('ts', 'FLOAT_VECTOR', 'POINT'); t_.data.foreach_set('vector', np.stack([np.ones(2 * n), np.tile(S, 2) / 100 + 10 * (seed - 1), np.repeat((0., 1.), n)], 1).astype('f').ravel()); mt = principled('train', (.01, .01, .02), .5); g = G(mt); vecaov(g, 'T', attr(g, 'ts', 'Vector')); m.materials.append(mt); COL.objects.link(bpy.data.objects.new('train', m))
    for k in range(cars):
        i = start + k * 18
        if i >= len(P): break
        if True: continue
        C.box(P[i] + (0, 0, 1.5), (17, 3.3, 3.5), yaw=yaw[i]); t = np.array((math.cos(yaw[i]), math.sin(yaw[i]), 0)); nn = np.array((t[1], -t[0], 0))
        for j in range(8): C.box(P[i] + t * (j - 3.5) * 1.95 + nn * 1.68 + (0, 0, 2.), (1.45, .06, 1.25), C.neon, np.array((1., .62, .28)) * 2.6, yaw[i])
railway([(-120, 96, -13), (-60, 86, -12), (-10, 92, -9), (40, 108, -7), (110, 98, -6)], 62, 6, 1); railway([(-140, 262, 22), (-40, 252, 24), (20, 236, 25), (90, 250, 27), (160, 270, 28)], 60, 7, 2)
# Lettering.
def text(body, at, size, col, rot=(90, 0, 0), vertical=False, bold=.02, group='FRAME', p=0.):
    c = bpy.data.curves.new(body, 'FONT'); c.body = '\n'.join(body) if vertical else body; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.size = size; c.extrude = .05; c.offset = bold * size; c.space_line = .86; c.space_character = 1.12; t_ = bpy.data.objects.new('t', c); me = bpy.data.meshes.new_from_object(t_); o = bpy.data.objects.new(body, me); o.location = at; o.rotation_euler = [math.radians(a) for a in rot]; COL.objects.link(o)
    me.materials.clear(); me.materials.append(M['neon']); a = me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.tile((*col, 1.), len(me.vertices)).astype('f')); gid(group, kind='neon'); return tag(o, group, p)
text('NOCTURNE', (SX, F - 2.2, SZ - SH / 2 - 3.6), 4.0, (3., 1.5, .36))
LX, LY, LZ = 69.5, 112, 27; C.box((LX, LY, LZ), (7, 1.6, 29))
neon('LAINF', lambda b: b.tube([(LX - 3.1, LY - 1, LZ - 14.1), (LX + 3.1, LY - 1, LZ - 14.1), (LX + 3.1, LY - 1, LZ + 14.1), (LX - 3.1, LY - 1, LZ + 14.1)], .11, np.array(PINK) * 1.6, 6, True))
for i, ch in enumerate('LAIN'): text(ch, (LX, LY - 1.1, LZ + 9.6 - i * 6.4), 7.4, tuple(np.array(PINK) * 2.2), group=f'LAIN{i}')
BX, BY, BZ = -49, 102.3, 10; C.box((BX - 3.4, BY + .6, BZ), (27, .8, 14)); text('BIDU', (BX - 7.6, BY - .1, BZ + 2.2), 6.2, tuple(np.array(CYAN) * 2.2), group='BIDU'); text('SOFTWORKS', (BX - 7.6, BY - .1, BZ - 3.4), 2.45, tuple(np.array(CYAN) * 1.8), group='BIDU')
PX = BX + 5.5; neon('BIDU', lambda b: b.tube([(PX + 3.4 * math.cos(t), BY - .2, BZ + 3.4 * math.sin(t)) for t in np.linspace(0, 6.283, 40, endpoint=False)], .2, np.array(CYAN) * 2.2, 6, True))
rp = [(PX + 5.2 * math.cos(t) + .9 * math.sin(t), BY - .4, BZ - 2.4 * math.cos(t) + 1.2 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 72, endpoint=False)]
neon('RING', lambda b: b.tube(rp, .15, np.array((.9, .8, 1.3)) * 1.8, 6, True), lambda v: np.repeat(np.arange(72) / 72, 6))
# Edge strips on the nearest towers, in six stacked pieces so a pulse can climb and light the roof as it goes.
S6 = [(-57.6, 47.5, -8, 40, CYAN), (-57.6, 89.4, -8, 40, CYAN), (-41.6, 103.4, -8, 31, VIOLET), (62.6, 93.4, -8, 32, PINK), (14.6, F - .5, -4, 78, CYAN), (67.4, F - .5, -4, 78, CYAN), (15.0, 382, -4, 82, VIOLET)] + [(x, y, a, b, c) for x, y, a, b, c in C.strips if y < 620]
for k in range(6):
    def fill(b, k=k):
        for x, y, a, z, c in S6: h = (z - a) / 6; w_ = .34 + y * .0011; C.box((x, y, a + h * (k + .5)), (w_, w_, h * .985), b, np.array(c) * 1.7)
    def pf(v, k=k): i = np.arange(len(v)) // 8; a = np.array([s_[2] for s_ in S6])[i]; z = np.array([s_[3] for s_ in S6])[i]; return (v[:, 2] - a) / (z - a)
    neon(f'STRIP{k}', fill, pf)
for j, (x, y, w, d, z1) in enumerate(C.rings):
    neon(f'HALO{j}', lambda b: [b.tube([(x + (w / 2 + .9) * math.cos(t), y + (d / 2 + .9) * math.sin(t), z1 - g_) for t in np.linspace(0, 2 * math.pi, 96, endpoint=False)], .22 + y * .0004, np.array(VIOLET if x < 0 else CYAN) * 1.6, 5, True) for g_ in (1, 5, 9)], lambda v: np.tile(np.repeat(np.arange(96) / 96, 5), 3))
# Billboards. Their pictures are painted in later from these coordinates.
def screen(k, at, u, v, e=.5):
    at, u, v = (np.array(q_, float) for q_ in (at, u, v)); n = norm(np.cross(u, v)); name = f'SCR{k}'; gid(name, kind='screen', aspect=float(np.linalg.norm(u) / np.linalg.norm(v)))
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(at + a * u + b * v + n * .3 * e) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))], [], [(0, 1, 2, 3)]); l = m.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); m.materials.append(SCRM); o = bpy.data.objects.new(name, m); COL.objects.link(o); tag(o, name)
    U_, V_ = norm(u), norm(v); q_ = [at - (U_ + V_) * e, at + u + (U_ - V_) * e, at + u + v + (U_ + V_) * e, at + v + (V_ - U_) * e]; b = np.array(q_); C.trim.add(np.vstack([b - n * 2.4 * e, b]), [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], (1, 1, 1))
FZ = 1.7; WX = -4.6
screen(0, (WX + .10, 6.95, FZ + 1.05), (0, 1.15, 0), (0, 0, 1.55), .05); screen(1, (-19, 271, 42), (34, 0, 0), (0, 0, 22)); screen(2, (24, F - 1.4, 8), (34, 0, 0), (0, 0, 17)); screen(3, (WX + .10, 8.40, FZ + 1.05), (0, 1.15, 0), (0, 0, 1.55), .05); screen(4, (-68, 268, 71), (40, 0, 0), (0, 0, 25)); screen(5, (3.62, 8.70, FZ + .78), (.98, -.16, 0), (0, 0, .82), .03)
for x in (-62, -48, -34): C.box((x, 269.5, 69), (.6, .6, 6))
for x in (-14, -2, 10): C.box((x, 272.5, 40), (.6, .6, 5))
if FLY:
    for i in range(110):   # sparks from the torn brackets
        cx, cz = rnd.choice(((SX - SW / 2, SZ + SH / 2), (SX - SW / 2, SZ - 8), (SX + SW / 2, SZ + 14), (SX - 6, SZ - SH / 2))); g = abs(rnd.gauss(0, 1)); p = np.array((cx + rnd.gauss(0, 2.2) * (1 + g), F - 3 - rnd.random() * 4, cz - g * 7 + rnd.random() * 2)); C.neon.tube([p, p + (rnd.gauss(0, .35), 0, -rnd.uniform(.4, 1.5))], [.10, .03], np.array((1., .62, .22)) * rnd.uniform(3, 9), 5)
CN = C.build()

# ---- the raised alley we stand in: one tall wall, one low shop, and the city past the railing
from math import pi; K_ = kit; box, tube = K_.box, K_.tube; SHEET, SLAB, BRICK, STEEL, INK = K_.SHEET, K_.SLAB, K_.BRICK, K_.STEEL, K_.INK; E = 14.; WARM, MAG = np.array((1., .50, .17)), np.array((1.2, .06, .42)); Zf = lambda p: (p[0], p[1], p[2] + FZ)
gm = K_.ground(); g = G.__new__(G); g.t = gm.node_tree; aov(g, 'R', 1.); m = bpy.data.meshes.new('g'); m.from_pydata([(-9, -4, FZ), (14, -4, FZ), (14, E, FZ), (-9, E, FZ)], [], [(0, 1, 2, 3)]); m.materials.append(gm); COL.objects.link(bpy.data.objects.new('g', m))
box(Zf((WX - 2.5, 4.4, 8)), (5, 17.2, 16), BRICK); box(Zf((WX - 2.4, 4.4, .25)), (5, 17.3, .5), SLAB); box(Zf((WX - 2.4, 4.4, 3.15)), (5.05, 17.3, .22), SLAB); box(Zf((WX - 2.4, 4.4, 6.75)), (5.05, 17.3, .22), SLAB)
box((2, E + .15, FZ - 1.), (30, .4, 2.3), SLAB); [box((2, E + .15, FZ + z), (30, .07, .07)) for z in (.62, 1.12)]; [box((x, E + .15, FZ + .6), (.07, .07, 1.1)) for x in np.arange(-4.4, 13, 1.3)]; box((-4.0, 7, FZ + .05), (1.1, 13.6, .10), SLAB)
box(Zf((9.0, 3.6, 1.35)), (6.2, 8.6, 2.7), SHEET); box(Zf((9.0, 3.6, 2.76)), (6.4, 8.8, .14)); neon('SHOP', lambda b: C.box((5.88, 6.75, FZ + 1.45), (.05, 1.5, 1.1), b, np.array((.25, .95, 1.2)) * 1.1)); [box((5.84, y, FZ + 1.45), (.08, .06, 1.2)) for y in (6.0, 6.5, 7.0, 7.5)]; [box((5.84, 6.75, FZ + z), (.08, 1.6, .08)) for z in (.9, 2.0)]
box(Zf((7.6, 5.9, 3.2)), (1.3, 1.1, .8))
# drinks machine
yw = -.162; box(Zf((4.17, 9.02, .98)), (1.12, .74, 1.94), STEEL, yw); neon('VEND', lambda b: (C.box(Zf((4.10, 8.63, 1.74)), (.98, .05, .17), b, (1.0, 1.25, 1.4), yw), [C.box(Zf((3.78 + i * .14, 8.68 - i * .023, .62)), (.07, .04, .05), b, WARM * 2.2, yw) for i in range(5)])); box(Zf((4.10, 8.63, .33)), (.7, .05, .22), INK, yw)
# windows: a warm one with a plant on the sill, and an upstairs neighbour's
def pane(y0, y1, z0, z1, nx, group, col):
    neon(group, lambda b: C.box((WX + .02, (y0 + y1) / 2, FZ + (z0 + z1) / 2), (.05, y1 - y0, z1 - z0), b, col)); [box((WX + .07, y0 + (y1 - y0) * i / nx, FZ + (z0 + z1) / 2), (.08, .11 if i in (0, nx) else .05, z1 - z0 + .1)) for i in range(nx + 1)]; [box((WX + .07, (y0 + y1) / 2, FZ + z), (.08, y1 - y0 + .1, .11)) for z in (z0, z1)]; box((WX + .16, (y0 + y1) / 2, FZ + z0 - .08), (.32, y1 - y0 + .3, .07))
pane(10.1, 12.3, 1.0, 2.5, 3, 'ROOMA', WARM * 1.5); pane(7.2, 9.0, 4.0, 5.9, 2, 'ROOMB', WARM * 1.1); pane(10.6, 12.2, 7.3, 9.2, 2, 'ROOMC', np.array((.25, .9, 1.2)) * .8)
for dy, h_, l_ in ((0, .5, -.25), (.06, .62, .05), (-.05, .55, .3), (.02, .42, .55)): tube(catmull([(WX + .16, 11.8 + dy, FZ + 1.16), (WX + .18, 11.8 + dy + l_ * .4, FZ + 1.16 + h_ * .7), (WX + .2, 11.8 + dy + l_, FZ + 1.16 + h_)], 5), np.linspace(.03, .008, 11), INK, 6)
box((WX + .16, 11.8, FZ + 1.09), (.2, .24, .2), INK)
# hotel sign, its letters and the tubes along the wall
hx, hy = WX + .56, 9.55; box((hx, hy + .12, FZ + 5.0), (.98, .18, 3.5)); [box((WX + .1, hy + .12, FZ + z), (.4, .08, .08)) for z in (3.6, 6.4)]
neon('HOTELF', lambda b: b.tube([(hx - .42, hy, FZ + 3.32), (hx + .42, hy, FZ + 3.32), (hx + .42, hy, FZ + 6.68), (hx - .42, hy, FZ + 6.68)], .022, MAG * 1.8, 6, True))
for i, ch in enumerate('HOTEL'): text(ch, (hx, hy - .02, FZ + 6.24 - i * .62), .62, tuple(MAG * 2.0), group=f'HOTEL{i}')
neon('TUBE', lambda b: [C.box((WX + .10, y, FZ + z), (.05, .06, l), b, MAG * 1.7) for y, z, l in ((6.72, 1.9, 2.0), (9.80, 1.8, 2.0), (12.75, 1.8, 2.2))] + [C.box((5.84, 7.86, FZ + 1.4), (.05, .06, 2.2), b, MAG * 1.7)], lambda v: v[:, 1] / 14)
neon('VTUBE', lambda b: [C.box((WX + .10, y, FZ + z), (.04, .04, l), b, np.array((.55, .22, 1.7)) * 1.5) for y, z, l in ((10.2, 5.2, 2.8), (12.85, 5.0, 3.0), (6.9, 5.0, 3.0))] + [C.box((5.78, 5.6, FZ + 2.72), (.04, 4.6, .04), b, np.array((.55, .22, 1.7)) * 1.5)], lambda v: np.floor(v[:, 1]) / 14)
neon('LAMP', lambda b: C.box((WX + .34, 8.35, FZ + 2.98), (.10, 2.3, .04), b, (1.15, 1.35, 1.5))); box((WX + .28, 8.35, FZ + 3.03), (.36, 2.5, .06))
# string lights from the wall to a pole
tube([Zf((6.75, 8.3, 0)), Zf((6.75, 8.3, 6.6))], [.09, .06]); box(Zf((6.75, 8.3, 6.0)), (1.3, .08, .08)); A_, B_ = np.array((WX, 11.5, FZ + 6.9)), np.array((6.75, 8.3, FZ + 6.3)); qq = np.linspace(0, 1, 40)[:, None]; sag = lambda q, k: A_ * (1 - q) + B_ * q - np.array((0, 0, k)) * 4 * q * (1 - q); tube(sag(qq, .75), .012, INK, 5); [tube(np.array(a_) * (1 - qq) + np.array(b_) * qq - np.array((0, 0, k)) * 4 * qq * (1 - qq), .016, INK, 5) for a_, b_, k in (((WX, 9, FZ + 8.6), (7.3, 8.3, FZ + 6.0), .9), ((WX, 12, FZ + 8.0), (6.2, 8.3, FZ + 6.0), .6))]
NB = 13; neon('BULB', lambda b: [b.ball(sag(np.array([(i + .7) / (NB + .4)]), .75) - (0, 0, .09), .055, WARM * 2.4, 8) for i in range(NB)], lambda v: np.repeat(np.arange(NB) / NB, len(v) // NB))
# pipes, a cooler and clutter
for y, r_ in ((6.55, .08), (9.98, .06), (12.95, .05)): tube([(WX + .12, y, FZ), (WX + .12, y, FZ + 15)], r_); [box((WX + .12, y, FZ + z), (r_ * 3, r_ * 2.8, .07)) for z in np.arange(1, 13, 1.9)]
box((WX + .32, 8.2, FZ + 7.4), (.62, 1.1, .8)); [box((WX + .64, 8.2, FZ + 7.1 + i * .1), (.03, .96, .045)) for i in range(7)]
for x, y, z, sz, yaw_ in ((-3.75, 12.9, .5, (.8, .75, .8), .1), (-3.7, 12.0, .38, (.6, .6, .55), -.2), (5.45, 7.3, .3, (.6, .7, .6), .2), (5.3, 8.1, .24, (.5, .5, .48), -.3)): box(Zf((x, y, z)), sz, STEEL, yaw_)
# fire escape
PX0, PX1, PY0, PY1, PZ = WX, WX + 1.95, 10.75, 12.75, FZ + 3.35; box(((PX0 + PX1) / 2, (PY0 + PY1) / 2, PZ), (PX1 - PX0, PY1 - PY0, .07)); [box((PX1, (PY0 + PY1) / 2, PZ + z), (.045, PY1 - PY0, .045)) for z in (.5, .95)]; [box((x, PY1, PZ + z), (.045, .045, .045)) for x in (PX1,) for z in (.95,)]; [box(((PX0 + PX1) / 2, PY1, PZ + z), (PX1 - PX0, .045, .045)) for z in (.5, .95)]; [box((PX1, y, PZ + .48), (.035, .035, .95)) for y in np.linspace(PY0, PY1, 6)]; [box((x, PY1, PZ + .48), (.035, .035, .95)) for x in np.linspace(PX0, PX1, 4)]
[tube([(x, PY1 - .1, PZ), (x, PY1 - .1, PZ + 9)], .02) for x in (WX + .35, WX + .75)]; [tube([(WX + .35, PY1 - .1, PZ + z), (WX + .75, PY1 - .1, PZ + z)], .014) for z in np.arange(.3, 9, .3)]
# the umbrella figure (the cat and the neighbour are drawn moving, in comp.py)
bpy.ops.import_scene.gltf(filepath=FIGURE); coat = principled('coat', (.012, .013, .02), .42)
for o in list(bpy.context.selected_objects):
    if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(coat)
    if o.parent is None: o.location += Vector((.25, 9.7, FZ))
kit.flush(COL)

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
else:
    K = .54; D = in_sign(.62, 'asleep'); P0, _ = dragon.resample(catmull(coil), .5); from mathutils.kdtree import KDTree
    kd = KDTree(len(P0)); [kd.insert(q_, i) for i, q_ in enumerate(P0)]; kd.balance(); gid('DRAGON', kind='neon')
    for o in D['objects']:
        if not o: continue
        v = verts(o); p = np.array([kd.find(q_)[1] for q_ in v]) / len(P0) if 'head' not in o.name and 'face' not in o.name else 0.; tag(o, 'DRAGON', p); o.scale = (K, .30 * K, K); o.location = (SX * (1 - K), F - 2.9, SZ - 41 * K)
    D['P'] = (D['P'] - (SX, F, 41)) * (K, 1, K) + (SX, F, SZ)
for i, (x, z, sz) in enumerate(() if FLY else ((32, 49.0, 2.6), (35.6, 52.0, 3.4), (40.4, 55.4, 4.4))): text('Z' if i else 'z', (SX + (x - SX) * K, F - 3.2, SZ + (z - 41) * K), sz * K, tuple(np.array((1., .74, .40)) * 2.4), (90, 0, -0), bold=.0, group='ZZZ', p=i / 2)
for o in D['objects']:
    if o: o.visible_shadow = False; o.visible_diffuse = False
step = int(6 / .5); L = [(D['P'][i], float(D['lum'][i])) for i in range(4, len(D['P']) - 6, step)]
for p, l in L:
    d = bpy.data.lights.new('d', 'POINT'); d.energy = (19000 if FLY else 2600) * l; d.color = (1., .13, .06); d.shadow_soft_size = 2.3; o = bpy.data.objects.new('d', d); o.location = p if FLY else Vector(p) - Vector((0, 5, 0)); o.visible_glossy = False; o.visible_camera = False; o.lightgroup = 'DRAGON'; COL.objects.link(o)
def area(at, to, size, power, col, group='base'):
    d = bpy.data.lights.new('a', 'AREA'); d.energy = power; d.size = size; d.color = col; o = bpy.data.objects.new('a', d); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); o.visible_glossy = False; o.visible_camera = False; o.lightgroup = group; COL.objects.link(o)
area((0, 110, -75), (0, 125, 0), 60, 420000, (.12, .42, 1.)); area((-10, 270, -70), (0, 280, 0), 90, 800000, (.55, .16, 1.)); area((69, 104, 27), (86, 112, 24), 10, 22000, PINK, 'LAINF'); area((-62, 92, 10), (-63, 104, 8), 14, 16000, CYAN, 'BIDU')
d = bpy.data.lights.new('moon', 'SUN'); d.energy = .55; d.color = (.50, .62, 1.); d.angle = .03; o = bpy.data.objects.new('moon', d); o.rotation_euler = Vector((.45, -.75, -.55)).to_track_quat('-Z', 'Y').to_euler(); o.lightgroup = 'base'; COL.objects.link(o); s_ = None

# ---- sky and camera
w = bpy.data.worlds.new('sky'); s.world = w; nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND'); g = G.__new__(G); g.t = nt; tc = g.n('ShaderNodeTexCoord').outputs['Generated']; sp = g.n('ShaderNodeSeparateXYZ'); g.set(sp.inputs[0], tc)
mp = g.n('ShaderNodeMapping'); g.set(mp.inputs[0], tc); mp.inputs['Scale'].default_value = (1, 1, 3.2); cl = g.noise(mp.outputs[0], 2.6, 6.); h = g.m('ADD', sp.outputs[2], g.m('MULTIPLY', g.m('SUBTRACT', cl, .5), .34))
g.set(bg.inputs[0], g.ramp(h, [(0, (.20, .085, .36)), (.75, (.008, .012, .05)), (.16, (.115, .060, .29)), (.38, (.030, .030, .13))])); bg.inputs[1].default_value = .95
MO = Vector((-268, 900, 452)); b = Buf(); b.ball(MO, 46, (1, 1, 1), 48); mm = principled('moonface', (0, 0, 0), 1, 0, (1, 1, 1), 1.); g = G(mm); g.set(g.b.inputs['Emission Color'], g.ramp(g.noise(g.n('ShaderNodeNewGeometry').outputs['Position'], .022, 4.), [(.40, (.40, .40, .72)), (.60, (.95, .92, 1.15))])); mo = b.object('moonface', COL, mm); mo.visible_diffuse = False; mo.lightgroup = 'base'; w.lightgroup = 'base'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); COL.objects.link(cam); cam.location = CAM; cam.rotation_euler = (math.radians(90 + TILT), 0, math.radians(-YAW)); cam.data.lens = LENS; cam.data.clip_end = 6000; s.camera = cam

# ---- render
s.render.engine = 'CYCLES'; c = s.cycles; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'CUDA'; p.get_devices()
for d in p.devices: d.use = d.type == 'CUDA'
c.device = 'GPU'; c.samples = SPP; c.use_adaptive_sampling = False; c.use_denoising = False; c.use_auto_tile = True; c.tile_size = 1024; c.max_bounces = 5; c.diffuse_bounces = 1; c.glossy_bounces = 3; c.sample_clamp_indirect = 6; c.caustics_reflective = False
s.view_layers[0].use_pass_z = True; s.render.resolution_x, s.render.resolution_y = WIDTH, WIDTH * 9 // 16; s.view_settings.view_transform = 'Raw'
OUT = f'{HERE}/{SHOT}'; s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; s.render.filepath = OUT + '.exr'
import json
vl = s.view_layers[0]
for n in (('T',) if TRAIN else ('W', 'I', 'C', 'N', 'R')): a = vl.aovs.add(); a.name = n; a.type = 'COLOR'
if not TRAIN:
    for n in GROUPS: vl.lightgroups.add(name=n)
    json.dump(dict(groups=GROUPS, info=INFO, cam=list(CAM), tilt=TILT, yaw=YAW, lens=LENS), open(f'{HERE}/lights.json', 'w'))
print('GROUPS', len(GROUPS)); bpy.ops.render.render(write_still=True)
