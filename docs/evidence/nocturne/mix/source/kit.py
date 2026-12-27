"""Street-level building blocks taken from the alley concept: worn surfaces, wet stone, boxes and pipes. Import after the scene is reset."""
import bpy, math, numpy as np; from mathutils import Matrix; from dragon import Buf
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
    n1 = g.bump(t.outputs['Fac'], g.m('MULTIPLY', stone, .9), -.03); n1 = g.bump(g.noise(p, 9., 5.), g.m('ADD', g.m('MULTIPLY', stone, .35), .012), .03, n1); g.set(g.b.inputs['Normal'], n1); g.b.inputs['Specular IOR Level'].default_value = .85; return m
def glowmat(col, k): m = bpy.data.materials.new('glow'); nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs[0]); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = k; return m, e
def picmat(path, k): m, e = glowmat((1, 1, 1), k); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); m.node_tree.links.new(t.outputs[0], e.inputs[0]); return m
BRICK, SHEET, SLAB = surface('brick', (.032, .027, .032), .48, 0, 'brick'), surface('sheet', (.035, .04, .05), .40, .35, 'sheet'), surface('slab', (.035, .038, .045), .46, 0, 'slab'); STEEL, INK = surface('steel', (.03, .034, .045), .36, .55), surface('ink', (.004, .004, .006), .6)
BUF = {}
def box(at, size, mat=STEEL, yaw=0., tilt=0.):
    b = BUF.setdefault(mat.name, (Buf(), mat))[0]; x, y, z = np.array(size) / 2; V = np.array([(i * x, j * y, k * z) for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)]); R = np.array(Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(tilt, 3, 'Y')); b.add(V @ R.T + np.array(at), [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], (1, 1, 1))
def tube(pts, r, mat=STEEL, sides=10): BUF.setdefault(mat.name + '~', (Buf(), mat))[0].tube(pts, r, (1, 1, 1), sides)
def flush(COL):
    for k, (b, m) in BUF.items():
        o = b.object(m.name, COL, m)
        if not k.endswith('~'): o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
