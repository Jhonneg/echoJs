"""The alley with every family of lights rendered on its own, for comp.py to animate.
usage: blender -b -P layers.py -- WIDTH SAMPLES LAYER,LAYER,..."""
import sys, os, math, random; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True; os.makedirs(HERE + "/lg", exist_ok=True)
import bpy, numpy as np
from dragon import Buf, catmull, norm
from people import joints
from mathutils import Vector, Matrix
WIDTH, SPP, WANT = sys.argv[sys.argv.index('--') + 1:][:3]; WIDTH, SPP, WANT, SHOT = int(WIDTH), int(SPP), WANT.split(','), 'drop'; EMIT = []; LAMP = []; CUR = 'base'; GIDS = ['none']; WIN = []; FIGURE = os.path.abspath(HERE + '/../../../../../public/models/nocturne/figure.glb')
# How bright each family of lights is, and how far the club door is open, at three moments of a song.
S = dict(quiet=dict(bass=.035, mids=.022, treble=.03, bridge=.0, dj=.012, door=.05, room=1.1, sky=.8, vend=.7),
         groove=dict(bass=1., mids=.85, treble=.6, bridge=.45, dj=.8, door=.27, room=1., sky=.9, vend=.8),
         drop=dict(bass=1.15, mids=1.1, treble=1.2, bridge=1.2, dj=1.2, door=.97, room=.62, sky=.7, vend=.8))[SHOT]
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; COL = s.collection; rnd = random.Random(5)
CYAN, MAG, VIO = np.array((.0, .72, 1.)), np.array((1., .0, .13)), np.array((.45, .13, 1.)); XL, XR, GY = -3.6, 3.6, 24.
class G:
    def __init__(g, m): g.t = m.node_tree; g.b = next(n for n in g.t.nodes if n.type == 'BSDF_PRINCIPLED')
    def n(g, k): return g.t.nodes.new(k)
    def set(g, a, v): g.t.links.new(v, a) if hasattr(v, 'links') else setattr(a, 'default_value', v)
    def m(g, op, a, b=0., c=0.):
        n = g.n('ShaderNodeMath'); n.operation = op; [g.set(n.inputs[i], v) for i, v in enumerate((a, b, c))]; return n.outputs[0]
    def pos(g, scale=(1, 1, 1), rot=(0, 0, 0)): n = g.n('ShaderNodeMapping'); g.set(n.inputs[0], g.n('ShaderNodeNewGeometry').outputs['Position']); n.inputs['Scale'].default_value = scale; n.inputs['Rotation'].default_value = rot; return n.outputs[0]
    def noise(g, v, sc, det=5.): n = g.n('ShaderNodeTexNoise'); g.set(n.inputs['Vector'], v); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; return n.outputs[0]
    def rng(g, x, a, b, c, d): n = g.n('ShaderNodeMapRange'); g.set(n.inputs[0], x); [setattr(n.inputs[i + 1], 'default_value', v) for i, v in enumerate((a, b, c, d))]; return n.outputs[0]
    def bump(g, h, k, dist, prev=None):
        n = g.n('ShaderNodeBump'); g.set(n.inputs['Height'], h); g.set(n.inputs['Strength'], k); n.inputs['Distance'].default_value = dist
        if prev: g.set(n.inputs['Normal'], prev)
        return n.outputs[0]
    def tint(g, x, a, b): n = g.n('ShaderNodeValToRGB'); g.set(n.inputs[0], x); e = n.color_ramp.elements; e[0].color = (*a, 1); e[1].color = (*b, 1); return n.outputs[0]
def surface(name, base, rough, metal=0., kind='plain'):
    m = bpy.data.materials.new(name); g = G(m); b = g.b; b.inputs['Metallic'].default_value = metal; p = g.pos(); grime = g.noise(p, 1.3, 8.); run = g.noise(g.pos((3.2, 3.2, .22)), 1.6, 5.)
    g.set(b.inputs['Base Color'], g.tint(g.m('MULTIPLY', g.m('ADD', grime, run), .5), tuple(.35 * c for c in base), tuple(1.5 * c for c in base))); g.set(b.inputs['Roughness'], g.rng(run, .35, .65, rough - .16, rough + .16)); nb = g.bump(g.noise(p, 14., 6.), .25, .02)
    if kind == 'brick':
        t = g.n('ShaderNodeTexBrick'); c = g.n('ShaderNodeSeparateXYZ'); g.set(c.inputs[0], p); k = g.n('ShaderNodeCombineXYZ'); g.set(k.inputs[0], g.m('ADD', c.outputs[0], c.outputs[1])); g.set(k.inputs[1], c.outputs[2]); g.set(t.inputs['Vector'], k.outputs[0]); t.inputs['Scale'].default_value = 1.; t.inputs['Brick Width'].default_value = .30; t.inputs['Row Height'].default_value = .10; t.inputs['Mortar Size'].default_value = .010
        nb = g.bump(t.outputs['Fac'], .9, -.012, nb)
    if kind == 'sheet': c = g.n('ShaderNodeSeparateXYZ'); g.set(c.inputs[0], p); nb = g.bump(g.m('SINE', g.m('MULTIPLY', g.m('ADD', c.outputs[0], c.outputs[1]), 36.)), .8, .03, nb)
    if kind == 'slab':
        c = g.n('ShaderNodeSeparateXYZ'); g.set(c.inputs[0], p); f = lambda v, w: g.m('LESS_THAN', g.m('ABSOLUTE', g.m('SUBTRACT', g.m('FRACT', g.m('DIVIDE', v, w)), .5)), .492); nb = g.bump(g.m('MULTIPLY', f(g.m('ADD', c.outputs[0], c.outputs[1]), 2.4), f(c.outputs[2], 1.5)), .9, .03, nb)
    g.set(b.inputs['Normal'], nb); return m
def ground():
    """Worn stone setts with standing water in the low spots."""
    m = bpy.data.materials.new('ground'); g = G(m); p = g.pos(); w = g.n('ShaderNodeVectorMath'); w.operation = 'ADD'; ns = g.n('ShaderNodeTexNoise'); g.set(ns.inputs['Vector'], p); ns.inputs['Scale'].default_value = 1.7; sc = g.n('ShaderNodeVectorMath'); sc.operation = 'SCALE'; g.set(sc.inputs[0], ns.outputs['Color']); sc.inputs['Scale'].default_value = .10; g.set(w.inputs[0], p); g.set(w.inputs[1], sc.outputs[0])
    t = g.n('ShaderNodeTexBrick'); g.set(t.inputs['Vector'], w.outputs[0]); t.inputs['Scale'].default_value = 1.; t.inputs['Brick Width'].default_value = .52; t.inputs['Row Height'].default_value = .30; t.inputs['Mortar Size'].default_value = .022; t.inputs['Mortar Smooth'].default_value = .6
    pool = g.rng(g.noise(p, .55, 3.), .44, .53, 0., 1.); stone = g.m('SUBTRACT', 1., pool); g.set(g.b.inputs['Base Color'], g.tint(g.noise(p, 5., 6.), (.006, .008, .012), (.030, .036, .05))); g.set(g.b.inputs['Roughness'], g.m('ADD', .035, g.m('MULTIPLY', stone, g.rng(g.noise(p, 3., 5.), .3, .7, .12, .34))))
    n1 = g.bump(t.outputs['Fac'], g.m('MULTIPLY', stone, .9), -.03); n1 = g.bump(g.noise(p, 9., 5.), g.m('ADD', g.m('MULTIPLY', stone, .35), .012), .03, n1); g.set(g.b.inputs['Normal'], n1); o = g.n('ShaderNodeOutputAOV'); o.aov_name = 'R'; o.inputs['Color'].default_value = (1, 1, 1, 1); g.b.inputs['Specular IOR Level'].default_value = .85; return m
def grp(n): global CUR; CUR = n
def gidof(n):
    if n not in GIDS: GIDS.append(n)
    return GIDS.index(n)
def aovs(m, gid):
    g = G.__new__(G); g.t = m.node_tree; c = g.n('ShaderNodeCombineXYZ'); c.inputs[0].default_value = 1; c.inputs[1].default_value = gid; o = g.n('ShaderNodeOutputAOV'); o.aov_name = 'I'; g.set(o.inputs['Color'], c.outputs[0]); o = g.n('ShaderNodeOutputAOV'); o.aov_name = 'Q'; g.set(o.inputs['Color'], g.n('ShaderNodeNewGeometry').outputs['Position'])
def glowmat(col, k, gid=None):
    m, e = glowmat0(col, k); EMIT.append((e, k, CUR)); aovs(m, gidof(gid or CUR)); return m, e
def glowmat0(col, k): m = bpy.data.materials.new('glow'); nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs[0]); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = k; return m, e
def picmat(path, k): m, e = glowmat((1, 1, 1), k); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); m.node_tree.links.new(t.outputs[0], e.inputs[0]); return m
BRICK, SHEET, SLAB = surface('brick', (.032, .027, .032), .48, 0, 'brick'), surface('sheet', (.035, .04, .05), .40, .35, 'sheet'), surface('slab', (.035, .038, .045), .46, 0, 'slab'); STEEL, INK = surface('steel', (.03, .034, .045), .36, .55), surface('ink', (.004, .004, .006), .6)
BUF = {}
def box(at, size, mat=STEEL, yaw=0., tilt=0.):
    b = BUF.setdefault(mat.name, (Buf(), mat))[0]; x, y, z = np.array(size) / 2; V = np.array([(i * x, j * y, k * z) for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)]); R = np.array(Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(tilt, 3, 'Y')); b.add(V @ R.T + np.array(at), [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], (1, 1, 1))
def tube(pts, r, mat=STEEL, sides=10): BUF.setdefault(mat.name + '~', (Buf(), mat))[0].tube(pts, r, (1, 1, 1), sides)
def light(at, size, col, k, yaw=0., tilt=0.):
    m, _ = glowmat(tuple(col), k); b = Buf(); keep = BUF.get(m.name); BUF[m.name] = (b, m); box(at, size, m, yaw, tilt); o = b.object('light', COL, m); del BUF[m.name]; o.data.polygons.foreach_set('use_smooth', [False] * 6); return o
def quad(pts, mat): me = bpy.data.meshes.new('q'); me.from_pydata(pts, [], [(0, 1, 2, 3)]); l = me.uv_layers.new(); l.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(mat); o = bpy.data.objects.new('q', me); COL.objects.link(o); return o

# ---- the shell
gm = bpy.data.meshes.new('g'); gm.from_pydata([(-9, -4, 0), (9, -4, 0), (9, GY + 12, 0), (-9, GY + 12, 0)], [], [(0, 1, 2, 3)]); gm.materials.append(ground()); COL.objects.link(bpy.data.objects.new('g', gm))
def wall(side, y0, y1, h, x, mat, depth=3.): box((x + side * depth / 2, (y0 + y1) / 2, h / 2), (depth, y1 - y0, h), mat)
wall(-1, -4, 4.6, 13, XL, SLAB); wall(-1, 4.6, 15.6, 17, XL, BRICK); wall(-1, 15.6, GY + 1, 12, XL + 1.5, SLAB, 4.5); wall(1, -4, 6.4, 15, XR, SHEET); wall(1, 6.4, 13.4, 12, XR, SLAB); wall(1, 13.4, GY + 1, 18, XR - .3, BRICK, 3.3)
for x, z, w in ((XL + .10, 3.75, .22), (XR - .10, 3.95, .2)): box((x, 8, z), (w, 24, .16)); box((x, 8, z + .25), (w * .5, 24, .06))
for sx in (-1, 1): box((sx * 3.25, 10, .07), (.75, 28, .14), SLAB); box((sx * 2.86, 10, .012), (.10, 28, .03), INK)
# ---- windows
def window(side, y0, y1, z0, z1, pic, k, nx, nz):
    x = XL + .03 if side < 0 else XR - .03; P = [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)] if side < 0 else [(x, y1, z0), (x, y0, z0), (x, y0, z1), (x, y1, z1)]; n = f'win{len(WIN)}'; WIN.append((side, y0, y1, z0, z1)); quad(P, glowmat((.05, .82, 1.), k * .62, n)[0]); xx = x - side * .04
    for i in range(nx + 1): box((xx, y0 + (y1 - y0) * i / nx, (z0 + z1) / 2), (.09, .13 if i in (0, nx) else .055, z1 - z0 + .13))
    for i in range(nz + 1): box((xx, (y0 + y1) / 2, z0 + (z1 - z0) * i / nz), (.09, y1 - y0 + .13, .13 if i in (0, nz) else .055))
    box((xx - side * .08, (y0 + y1) / 2, z0 - .1), (.26, y1 - y0 + .4, .09))
qt = SHOT == 'quiet'; W = 5.2
grp('w1'); window(-1, 5.3, 10.3, 4.35, 7.95, '', W, 5, 3); grp('w2'); window(-1, 6.2, 9.6, 1.25, 3.05, '', W * .85, 1, 1); grp('w3'); window(-1, 11.6, 14.4, 4.6, 7.4, '', W * .7, 3, 3); window(-1, 5.6, 9.8, 9.4, 12.2, '', W * .35, 4, 3)
window(1, 9.6, 12.6, 5.0, 8.0, '', W * .75, 4, 3); window(1, 14.4, 17.6, 6.8, 9.6, '', W * .5, 4, 3); grp('dj')
# The DJ's window faces us, above the drinks machine, where the left wall steps in.
quad([(-3.35, 15.57, 3.7), (-1.5 - .75, 15.57, 3.7), (-2.25, 15.57, 6.1), (-3.35, 15.57, 6.1)], glowmat((1., .06, .34), 5.2)[0])
for x in (-3.4, -2.8, -2.2): box((x, 15.53, 4.9), (.08, .09, 2.55))
for z in (3.65, 4.9, 6.15): box((-2.8, 15.53, z), (1.28, .09, .08))
# ---- signs and strips
from math import pi
grp('sign'); SX, SY = 2.72, 8.4; box((SX, SY + .14, 3.95), (1.10, .22, 5.0)); light((SX, SY, 3.95), (.98, .05, 4.86), MAG, 3.4 * S['bass']); box((3.35, SY + .15, 5.7), (.5, .1, .1)); box((3.35, SY + .15, 2.3), (.5, .1, .1))
c = bpy.data.curves.new('t', 'FONT'); c.body = '\n'.join('NOCTURNE'); c.align_x = c.align_y = 'CENTER'; c.size = .66; c.space_line = .87; c.extrude = .02; c.offset = .012; c.materials.append(glowmat((.012, .0, .004), 1.)[0]); o = bpy.data.objects.new('t', c); o.location = (SX, SY - .05, 3.93); o.rotation_euler = (pi / 2, 0, 0); COL.objects.link(o)
grp('strips')
for side, y, z, h, k in ((1, 13.2, 3.1, 2.6, 1.), (-1, 11.0, 2.6, 2.2, .9), (1, 18.6, 3.0, 2.4, .8), (-1, 19.6, 3.1, 2.2, .7)): x = (XL if y < 15.6 or side > 0 else XL + 1.5) if side < 0 else XR - (.3 if y > 13.4 else 0); box((x - side * .10, y, z), (.2, .34, h + .2)); light((x - side * .22, y, z), (.05, .20, h), MAG, 5. * k * S['bass'])
grp('violet')
for x, y, z0, z1 in ((XL + .26, 5.0, 4.2, 6.9), (XR - .20, 9.35, .5, 2.6), (XR - .20, 9.35, 6.7, 9.6), (XR - .52, 13.55, .4, 3.0), (XR - .52, 13.55, 7.4, 10.4), (XL + 1.72, 15.45, 6.8, 9.6), (XL + .26, 10.95, 4.6, 6.6)): light((x, y, (z0 + z1) / 2), (.03, .03, z1 - z0), VIO, 5. * S['treble'])
for y in (16.8, 21.2): light((XL + 1.58, y, 2.75), (.05, 1.3, .05), VIO, 8. * S['treble'])
# ---- crossing
grp('bridge')
B0, B1 = np.array((XL, 11.2, 5.05)), np.array((XR, 13.0, 5.75)); d = B1 - B0; L = np.linalg.norm(d); yaw = math.atan2(d[1], d[0]); tl = -math.asin(d[2] / L); mid = (B0 + B1) / 2; nn = np.array((-math.sin(yaw), math.cos(yaw), 0)); at = lambda t, n=0., z=0.: B0 + d * t + nn * n + np.array((0, 0, z))
box(mid, (L, 1.5, .12), STEEL, yaw, tl)
for q in (-.75, .75):
    box(mid + nn * q + (0, 0, -.12), (L, .12, .46), STEEL, yaw, tl); [box(mid + nn * q + (0, 0, z), (L, .05, .05), STEEL, yaw, tl) for z in (.45, .8, 1.15)]; [box(at(t, q, .6), (.05, .05, 1.15), STEEL, yaw) for t in np.linspace(.02, .98, 11)]
for t in np.linspace(.08, .92, 8): box(at(t, 0, -.2), (.08, 1.5, .2), STEEL, yaw)
for t in (.27, .70): box(at(t, -.62, -.40), (1.5, .24, .10), STEEL, yaw, tl); light(at(t, -.62, -.47), (1.36, .14, .05), MAG, 9. * S['bridge'], yaw, tl)
grp('base')
# ---- pipes, cables, vents and clutter
for x, y, r in ((XL + .16, 4.95, .085), (XL + .14, 10.8, .07), (XL + .14, 11.15, .05), (XR - .16, 6.15, .10), (XR - .14, 9.25, .06), (XR - .45, 14.0, .09), (XL + 1.66, 17.9, .07)): tube([(x, y, .1), (x, y, 13)], r); [box((x, y, z), (r * 2.8, r * 3, .07)) for z in np.arange(1, 12, 1.9)]
for z, r in ((3.3, .07), (3.48, .045), (8.5, .09)): tube([(XL + .15, -3, z), (XL + .15, 15.4, z)], r)
tube([(XR - .15, -3, 8.7), (XR - .15, 13.2, 8.7)], .08)
for a, b, sg in (((XL, 6, 10.5), (XR, 9, 9.4), 1.3), ((XL, 7.5, 11.2), (XR, 8, 10.6), 1.7), ((XL, 9, 9.2), (XR, 14, 9.8), 1.1), ((XL, 15, 9.6), (XR, 17, 10.4), 1.2), ((XL, 3, 9.8), (XR, 5.4, 8.6), 1.0)): q = np.linspace(0, 1, 22)[:, None]; tube(np.array(a) * (1 - q) + np.array(b) * q - np.array((0, 0, sg)) * 4 * q * (1 - q), .022, INK, 5)
def unit(side, y, z, w=1.1, h=.85):
    x = (XL if y < 15.6 else XL + 1.5) if side < 0 else XR - (.3 if y > 13.4 else 0); box((x - side * .3, y, z), (.6, w, h)); [box((x - side * .615, y, z - h / 2 + .1 + i * (h - .2) / 6), (.03, w - .14, .05), STEEL, 0, side * .5) for i in range(7)]; box((x - side * .3, y, z - h / 2 - .06), (.5, w * .8, .05))
for a in ((1, 5.3, 2.3, 1.2, 1.0), (1, 10.8, 2.7), (-1, 13.2, 3.0), (1, 15.6, 3.9), (1, 5.0, 6.2), (-1, 11.0, 8.6), (1, 20.4, 5.0), (-1, 20.8, 5.2)): unit(*a)
def shutter(side, y0, y1, h): x = XL if side < 0 else XR; [box((x - side * .03, (y0 + y1) / 2, z), (.08, y1 - y0, .075), STEEL, 0, side * .35) for z in np.arange(.2, h, .105)]; [box((x - side * .08, y, h / 2), (.18, .14, h + .2)) for y in (y0, y1)]; box((x - side * .14, (y0 + y1) / 2, h + .12), (.32, y1 - y0 + .2, .34))
shutter(1, 10.0, 12.6, 2.2)
box((XR - .05, 7.35, 1.15), (.12, 1.15, 2.3)); box((XR - .14, 7.35, 2.38), (.3, 1.35, .10)); box((XR - .13, 6.95, 1.1), (.06, .05, .28), INK)
for i, n in enumerate(('bloom', 'crimson', 'deadair', 'redline')):   # tour posters: ECHO's other landscapes
    x0 = XL + .04; ya, za = 2.75 + i % 2 * .94, .62 + i // 2 * 1.26; m = principled = bpy.data.materials.new('poster'); g = G(m); t = g.n('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{HERE}/ad_{n}.png'); g.set(g.b.inputs['Base Color'], t.outputs[0]); g.b.inputs['Roughness'].default_value = .35; g.set(g.b.inputs['Emission Color'], t.outputs[0]); g.b.inputs['Emission Strength'].default_value = .035
    quad([(x0, ya, za), (x0, ya + .86, za), (x0, ya + .86, za + 1.18), (x0, ya, za + 1.18)], m)
box((XL + .22, 3.65, 3.28), (.36, 1.7, .07)); light((XL + .26, 3.65, 3.23), (.12, 1.5, .03), CYAN * .5 + .5, 2.2)
# BIDU Cola machine
grp('vend')
VX, VY = -2.72, 15.05; box((VX, VY + .1, 1.0), (1.1, .8, 1.95)); quad([(VX - .47, VY - .31, .95), (VX + .47, VY - .31, .95), (VX + .47, VY - .31, 1.68), (VX - .47, VY - .31, 1.68)], picmat(HERE + '/ad_cola.png', 1.5 * S['vend'])); light((VX, VY - .30, 1.83), (.98, .04, .16), CYAN * .6 + .4, 3. * S['vend']); box((VX, VY - .31, .38), (.7, .05, .22), INK)
[light((VX - .3 + i * .15, VY - .31, .76), (.07, .03, .05), (1., .5, .1), 3.) for i in range(5)]
grp('base')
for x, y, z, sz, yw in ((2.52, 7.25, .43, (.85, .7, .6), .2), (3.1, 6.6, .40, (.7, .7, .55), -.15), (3.0, 7.5, .92, (.55, .5, .36), .5), (-3.0, 12.2, .55, (.85, .7, .95), .1), (-3.0, 13.2, .45, (.7, .7, .75), -.2), (2.7, 16.0, .5, (.8, .8, .8), .3)): box((x, y, z), sz, STEEL, yw)
# ---- the club door
DX, DW, DH = .55, 4.3, 3.7; x0, x1 = XL + 1.5, XR - .3
box(((x0 - 3 + DX - DW / 2) / 2, GY + .4, 7), (DX - DW / 2 - x0 + 3, .8, 14), SLAB); box(((x1 + 3 + DX + DW / 2) / 2, GY + .4, 7), (x1 + 3 - DX - DW / 2, .8, 14), SLAB); box((DX, GY + .4, DH + 5), (DW + .1, .8, 10), SLAB); op = S['door'] * DH
door = Buf()
for z in np.arange(0, DH + .02, .11): V = np.array([(i_ * DW / 2 + DX, j_ * .025 + GY + .12, z + .055 + k_ * .056) for k_ in (-1, 1) for j_ in (-1, 1) for i_ in (-1, 1)]); door.add(V, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], (1, 1, 1))
V = np.array([(i_ * DW / 2 + DX, j_ * .06 + GY + .10, .02 + k_ * .045) for k_ in (-1, 1) for j_ in (-1, 1) for i_ in (-1, 1)]); door.add(V, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], (1, 1, 1)); DOOR = door.object('door', COL, STEEL); DOOR.data.polygons.foreach_set('use_smooth', [False] * len(DOOR.data.polygons)); grp('strips')
[box((DX + q * (DW / 2 + .08), GY - .06, DH / 2), (.18, .3, DH)) for q in (-1, 1)]; box((DX, GY - .12, DH + .22), (DW + .5, .5, .42)); light((DX, GY - .40, DH + .22), (DW + .2, .05, .07), MAG, 5. * S['bass'] + .4)
grp('room'); RM = S['room']; bx = np.array((0., 0., 0.)); [box(*a) for a in (((DX, GY + 10.2, 3), (12, .3, 7), INK), ((DX - 5.5, GY + 5.4, 3), (.3, 9.4, 7), INK), ((DX + 5.5, GY + 5.4, 3), (.3, 9.4, 7), INK), ((DX, GY + 5.4, 6), (12, 9.4, .3), INK))]
light((DX - 1.6, GY + 9.9, 2.6), (3.0, .05, 4.4), CYAN * .95 + .03, 11 * RM); light((DX + 1.6, GY + 9.9, 2.6), (3.0, .05, 4.4), MAG * .95 + .03, 11 * RM); light((DX, GY + 9.8, 2.9), (1.0, .05, 4.6), (1., .55, .85), 11 * RM)
P = Buf(); poses = ('up', 'one', 'sway', 'wave', 'up', 'clap', 'one', 'sway', 'up', 'wave', 'one')
for i in range(15):
    J = joints(poses[i % 11], rnd.uniform(-.14, .14)); h = rnd.uniform(1.62, 1.86); px = DX - 2.35 + (i * .618 % 1) * 4.7; py = GY + 1.0 + (i % 5) * .9 + rnd.uniform(-.2, .2); T = lambda q: (px + q[0] * h, py, q[1] * h); [P.tube([T(a), T(b)], [r0 * h, r1 * h], (1, 1, 1), 8) for a, b, r0, r1 in J['limbs']]; [P.ball(T(q), r0 * h * 1., (1, 1, 1), 8) for a, b, r0, r1 in J['limbs'] for q in (a, b)]; P.ball(T(J['head']), (.058 * h, .062 * h, .075 * h), (1, 1, 1), 12)
CROWD = P.object('crowd', COL, INK); CROWDPOS = []
def spot(at, to, power, col, ang, r=.05): l = bpy.data.lights.new('s', 'SPOT'); l.energy = power; l.color = tuple(np.clip(col, 0, 1)); l.spot_size = math.radians(ang); l.spot_blend = .25; l.shadow_soft_size = r; o = bpy.data.objects.new('s', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); COL.objects.link(o); LAMP.append((l, power, CUR))
if SHOT != 'quiet':
    for i, (x, tx, tz, cc) in enumerate(((-1.9, -2.9, 1.6, CYAN), (-.9, -1.2, 3.8, MAG), (0, .9, 5.4, CYAN), (.9, 2.0, 3.6, MAG), (1.9, 3.3, 1.8, CYAN), (0., -2.2, .1, MAG), (-1.4, 2.9, 5.0, CYAN), (1.4, -2.9, 4.6, MAG))): grp(f'beam{i}'); spot((DX + x, GY + 8.8, 4.6 - .35 * (i % 2)), (tx, 6, tz), 38000, cc * .92 + .05, 7)
grp('base')
# ---- the listener on the bridge and the one in the rain
J = joints('rest', -.06); h = 1.72; bp = at(.44, .25, .08); Q = Buf(); T = lambda q: (bp[0] + q[0] * h, bp[1], bp[2] + q[1] * h); [Q.tube([T(a), T(b)], [r0 * h, r1 * h], (1, 1, 1), 8) for a, b, r0, r1 in J['limbs']]; Q.ball(T(J['head']), (.06 * h, .064 * h, .075 * h), (1, 1, 1), 12); Q.object('watcher', COL, INK)
bpy.ops.import_scene.gltf(filepath=FIGURE)
for o in list(bpy.context.selected_objects):
    if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(surface('coat', (.012, .013, .018), .4))
    if o.parent is None: o.location += Vector((-.62, 10.2, 0))
# ---- sky, far towers and air
w = bpy.data.worlds.new('w'); s.world = w; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.006, .045, .10, 1); bg.inputs[1].default_value = .55 * S['sky']
for x, y, wd, h in ((3.5, 62, 9, 46), (-7, 74, 11, 38), (13, 80, 12, 60), (-1, 100, 10, 70)):
    box((x, y, h / 2), (wd, 6, h), INK)
    for i in range(70):
        if rnd.random() < .42: light((x - wd / 2 + .8 + rnd.randrange(int(wd / 1.1)) * 1.1, y - 3.05, 10 + rnd.randrange(int((h - 11) / 1.7)) * 1.7), (.62, .04, .9), CYAN * .9 + .05, rnd.uniform(.5, 2.2) * (.5 + .5 * S['mids']))
def area(at, to, size, power, col): l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = col; o = bpy.data.objects.new('a', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = False; COL.objects.link(o); LAMP.append((l, power, CUR))
area((1, GY - 1, 17), (0, 9, 2), 6, 900 * S['sky'], (.10, .42, 1.)); area((-1.5, -2.5, 7), (0, 7, 2), 4, 50, (.16, .34, .9))
for b, m in BUF.values(): o = b.object(m.name, COL, m); m.name[0] and (o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons)) if len(o.data.polygons) and o.data.vertices and not any(b is v[0] and k.endswith('~') for k, v in BUF.items()) else None)
v = bpy.data.materials.new('air'); nt = v.node_tree; nt.nodes.clear(); vs = nt.nodes.new('ShaderNodeVolumeScatter'); vs.inputs['Color'].default_value = (.75, .85, 1, 1); vs.inputs['Density'].default_value = .021; vs.inputs['Anisotropy'].default_value = .45; nt.links.new(vs.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs['Volume'])
me = bpy.data.meshes.new('air'); b = Buf(); a0, a1 = np.array((-14, 2.2, -.5)), np.array((18, 110, 60)); V = [(x, y, z) for z in (a0[2], a1[2]) for y in (a0[1], a1[1]) for x in (a0[0], a1[0])]; me.from_pydata(V, [], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]); me.materials.append(v); AIR = bpy.data.objects.new('air', me); COL.objects.link(AIR)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); COL.objects.link(cam); s.camera = cam; cam.location = (-.75, -.6, 1.62); cam.data.lens = 24; cam.rotation_euler = (math.radians(90 + 6.5), 0, math.radians(4.5)); cam.data.clip_end = 400
s.render.engine = 'CYCLES'; c = s.cycles; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'CUDA'; p.get_devices()
for d_ in p.devices: d_.use = d_.type == 'CUDA'
c.device = 'GPU'; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .015; c.use_denoising = True; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.volume_bounces = 0; c.sample_clamp_indirect = 4; c.sample_clamp_direct = 30; c.caustics_reflective = False
s.render.resolution_x, s.render.resolution_y = WIDTH, WIDTH * 9 // 16; s.view_settings.view_transform = 'Raw'; import json, time
glo = [(n.inputs['Emission Strength'], .035) for m in bpy.data.materials if m.name.startswith('poster') for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED']; sky = bg.inputs[1].default_value
card = quad([(DX - DW / 2, GY + .2, 0), (DX + DW / 2, GY + .2, 0), (DX + DW / 2, GY + .2, DH), (DX - DW / 2, GY + .2, DH)], glowmat0((1, 1, 1), 1.)[0]); card.hide_render = True
def light_only(name):
    for e, k, g_ in EMIT: e.inputs[1].default_value = k if g_ == name else 0.
    for l, k, g_ in LAMP: l.energy = k if g_ == name else 0.
    for q, k in glo: q.default_value = k if name == 'base' else 0.
    bg.inputs[1].default_value = sky if name == 'base' else 0.
def shoot(path): s.render.filepath = path; t0 = time.time(); bpy.ops.render.render(write_still=True); print('LAYER', os.path.basename(path), round(time.time() - t0, 1), flush=True)
for name in WANT:
    group, op, crowd, air = name, .04, True, True; s.render.image_settings.media_type = 'IMAGE'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGB'; card.hide_render = True; c.samples = SPP
    if name.startswith('room'): group, op = 'room', float(name[4:]) / 100
    if name.startswith('beam'): op = .97
    if name == 'clean': group, op, crowd = 'room', .97, False
    if name == 'mask': group, op, crowd, air = 'nothing', 1.0, False, False; card.hide_render = False; c.samples = 24; c.max_bounces = 0
    if name == 'ids':
        group, op, crowd, air = 'nothing', 1.0, False, False; c.samples = 16; c.use_denoising = False; vl = s.view_layers[0]; vl.use_pass_z = True
        for n in 'IQR': a = vl.aovs.add(); a.name = n; a.type = 'COLOR'
        s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
        json.dump(dict(gids=GIDS, win=WIN, cam=list(cam.location), rot=[list(v_) for v_ in cam.rotation_euler.to_matrix()], lens=24, door=[DX, DW, DH, GY]), open(HERE + '/lg/info.json', 'w'))
    light_only(group); DOOR.location.z = op * DH; CROWD.hide_render = not crowd; AIR.hide_render = not air; shoot(f'{HERE}/lg/{name}.exr'); c.use_denoising = True; c.max_bounces = 5
