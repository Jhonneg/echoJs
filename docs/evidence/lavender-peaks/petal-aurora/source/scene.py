# Lavender Peaks concept: the lavender's petals tear loose on the drop and become the aurora.
# build() makes a scene of its own from the Enchanted Lavender study; update(t) poses it at t seconds.
import bpy, math, re
import numpy as np
from pathlib import Path

ROOT = Path('/home/jonee/Work/echojs')
STUDY = ROOT/'docs/evidence/lavender-peaks/windflower-ridge/enchanted/enchanted-lavender.blend'
NAME = 'Lavender - Field to Aurora'
BEAT, DROP, END = .5, 6., 14.
ASPECT = 16/9
rng = np.random.default_rng(8)

clamp = lambda x: np.clip(x, 0, 1)
def ease(x):
    x = clamp(x); return x*x*(3-2*x)
def lerp(a, b, t): return a+(b-a)*t

# ---------------------------------------------------------------- shader nodes as arithmetic
class V:
    tree = None
    def __init__(s, sock): s.sock = sock
    @staticmethod
    def op(kind, *args, clamp=False):
        if all(not isinstance(a, V) for a in args):
            a = args
            return {'ADD': lambda: a[0]+a[1], 'SUBTRACT': lambda: a[0]-a[1], 'MULTIPLY': lambda: a[0]*a[1],
                    'DIVIDE': lambda: a[0]/a[1]}[kind]()
        n = V.tree.nodes.new('ShaderNodeMath'); n.operation = kind; n.use_clamp = clamp
        for i, a in enumerate(args):
            if isinstance(a, V): V.tree.links.new(a.sock, n.inputs[i])
            else: n.inputs[i].default_value = float(a)
        return V(n.outputs[0])
    def __add__(s, o): return V.op('ADD', s, o)
    def __sub__(s, o): return V.op('SUBTRACT', s, o)
    def __mul__(s, o): return V.op('MULTIPLY', s, o)
    def __truediv__(s, o): return V.op('DIVIDE', s, o)
    def __rsub__(s, o): return V.op('SUBTRACT', o, s)
    __radd__ = __add__; __rmul__ = __mul__
def vexp(x): return V.op('EXPONENT', x)
def vabs(x): return V.op('ABSOLUTE', x)
def vsin(x): return V.op('SINE', x)
def vpow(x, p): return V.op('POWER', x, p)
def vstep(a, b, x):
    t = V.op('MULTIPLY', x-a, 1/(b-a), clamp=True)
    return t*t*(3-2*t)
def add3(a, b): return [x+y for x, y in zip(a, b)]
def mul3(a, k): return [x*k for x in a]
def mix3(a, b, t): return [x*(1-t)+y*t for x, y in zip(a, b)]
def node(kind, **kw):
    n = V.tree.nodes.new(kind)
    for k, v in kw.items(): setattr(n, k, v)
    return n
def noise(x, y, w, detail=4, rough=.55):
    n = node('ShaderNodeTexNoise', noise_dimensions='4D')
    c = node('ShaderNodeCombineXYZ')
    for i, a in enumerate((x, y)):
        if isinstance(a, V): V.tree.links.new(a.sock, c.inputs[i])
        else: c.inputs[i].default_value = a
    V.tree.links.new(c.outputs[0], n.inputs['Vector'])
    if isinstance(w, V): V.tree.links.new(w.sock, n.inputs['W'])
    else: n.inputs['W'].default_value = w
    n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    return V(n.outputs[0])
def attribute(name):
    n = node('ShaderNodeAttribute', attribute_name=name)
    s = node('ShaderNodeSeparateColor'); V.tree.links.new(n.outputs['Color'], s.inputs[0])
    return [V(o) for o in s.outputs]
def screen():
    g = node('ShaderNodeNewGeometry'); s = node('ShaderNodeSeparateXYZ'); V.tree.links.new(g.outputs['Position'], s.inputs[0])
    x, y, z = [V(o) for o in s.outputs]
    return .5+x/y, .5+z/y*ASPECT, y

STATE = ['t', 'light', 'soft', 'build', 'opening', 'aurora', 'front', 'beat', 'river', 'headu', 'headv', 'charge']
def state(name):
    n = node('ShaderNodeGroup'); n.node_tree = bpy.data.node_groups['Lavender state']
    return V(n.outputs[name])
def make_state():
    old = bpy.data.node_groups.get('Lavender state')
    if old: bpy.data.node_groups.remove(old)
    g = bpy.data.node_groups.new('Lavender state', 'ShaderNodeTree'); out = g.nodes.new('NodeGroupOutput')
    for k in STATE:
        g.interface.new_socket(name=k, in_out='OUTPUT', socket_type='NodeSocketFloat')
        v = g.nodes.new('ShaderNodeValue'); v.name = k; g.links.new(v.outputs[0], out.inputs[k])
def material(name, color, alpha=None, additive=False):
    old = bpy.data.materials.get(name)
    if old: bpy.data.materials.remove(old)
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    V.tree = m.node_tree; V.tree.nodes.clear()
    rgb = color()
    em = node('ShaderNodeEmission'); c = node('ShaderNodeCombineColor')
    for i, a in enumerate(rgb):
        if isinstance(a, V): V.tree.links.new(a.sock, c.inputs[i])
        else: c.inputs[i].default_value = a
    V.tree.links.new(c.outputs[0], em.inputs['Color'])
    last = em.outputs[0]
    if additive or alpha:
        clear = node('ShaderNodeBsdfTransparent')
        if additive: j = node('ShaderNodeAddShader'); a, b = j.inputs
        else:
            j = node('ShaderNodeMixShader'); V.tree.links.new(alpha().sock, j.inputs[0]); a, b = j.inputs[1:]
        V.tree.links.new(clear.outputs[0], a); V.tree.links.new(last, b); last = j.outputs[0]
        m.surface_render_method = 'BLENDED'
    m.use_backface_culling = False
    V.tree.links.new(last, node('ShaderNodeOutputMaterial').inputs['Surface'])
    return m

# ---------------------------------------------------------------- meshes
def mesh_object(scene, name, points, tris, mat, color=False, uv=None):
    me = bpy.data.meshes.new(name); tris = np.asarray(tris, 'i').reshape(-1, 3)
    me.vertices.add(len(points)); me.vertices.foreach_set('co', np.asarray(points, 'f').ravel())
    me.loops.add(tris.size); me.loops.foreach_set('vertex_index', tris.ravel())
    me.polygons.add(len(tris)); me.polygons.foreach_set('loop_start', np.arange(len(tris), dtype='i')*3)
    me.update(calc_edges=True)
    if color: me.color_attributes.new('Glow', 'FLOAT_COLOR', 'POINT')
    if uv is not None:
        a = me.color_attributes.new('Along', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.c_[uv, np.zeros(len(uv)), np.ones(len(uv))].astype('f').ravel())
    me.materials.append(mat); ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    return ob
def pose(ob, points, color=None):
    me = ob.data; me.vertices.foreach_set('co', np.asarray(points, 'f').ravel())
    if color is not None:
        me.color_attributes['Glow'].data.foreach_set('color', np.c_[color, np.ones(len(color))].astype('f').ravel())
    me.update()
def world(u, v, y): return np.stack([(u-.5)*y, y, (v-.5)*y/ASPECT], -1)
def plate(scene, name, y, mat, pad=.06):
    a, b = -pad, 1+pad
    return mesh_object(scene, name, world(np.array([a, b, b, a]), np.array([a, a, b, b]), np.full(4, float(y))), [0, 1, 2, 0, 2, 3], mat)

# ---------------------------------------------------------------- the sky, painted as in the study but without its aurora and with wider banks
def paint_sky(w=2560, h=1440, slope=.40, centre=.372, gap=.245, pad=.06):
    text = (ROOT/'scripts/lavender-enchanted.py').read_text()
    ns = {'np': np, 'aspect': ASPECT, 'table': np.random.default_rng(16).uniform(-1, 1, (512, 512)).astype('f'),
          'moon_u': .329, 'moon_v': .243, 'radius': .055}
    exec(text[text.index('def clamp'):text.index('def project')], ns)
    body = text[text.index('def sky_color'):text.index('u, v, _, _ = read(sky_plane)')]
    def swap(a, b):
        nonlocal body
        assert body.count(a) == 1, a
        body = body.replace(a, b)
    swap('    rgb += tint((103, 23, 127), curtain*(.72+.43*brush(136*x, v*3)))\n', '')
    swap('v+.722*u-.484', f'v+{slope}*u-{centre}'); swap('bank - .158', f'bank - {gap}')
    swap('tint((109, 61, 77), reflected', 'tint((66, 38, 60), reflected'); swap('tint((147, 131, 85), np.exp(-abs(distance)*105)', 'tint((58, 48, 46), np.exp(-abs(distance)*80)')
    swap('ease((distance+.013)*44)', 'ease((distance+.016)*26)')
    swap('color = mix(rgb, cloud, cover)', 'color = cloud'); swap('return color, cover', 'return rgb, color, cover')
    exec(body, ns)
    u, vd = np.meshgrid(np.linspace(-pad, 1+pad, w), np.linspace(1+pad, -pad, h))
    clear, cloud, cover = ns['sky_color'](u, vd)
    lin = lambda c: np.power(clamp(c/255), 2.2)
    dither = rng.normal(0, .0012, clear.shape)
    def image(name, rgb, a):
        old = bpy.data.images.get(name)
        if old: bpy.data.images.remove(old)
        im = bpy.data.images.new(name, w, h, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
        im.pixels.foreach_set(np.dstack([rgb, a]).astype('f').ravel()); im.pack(); return im
    return image('Lavender clear sky', lin(clear)+dither, np.ones_like(u)), image('Lavender cloud banks', lin(cloud), cover)
def sample(image, u, v, pad=.06):
    n = node('ShaderNodeTexImage', image=image, extension='EXTEND'); c = node('ShaderNodeCombineXYZ')
    for i, a in enumerate(((u+pad)/(1+2*pad), (v+pad)/(1+2*pad))): V.tree.links.new(a.sock, c.inputs[i])
    V.tree.links.new(c.outputs[0], n.inputs['Vector'])
    s = node('ShaderNodeSeparateColor'); V.tree.links.new(n.outputs[0], s.inputs[0])
    return [V(o) for o in s.outputs], V(n.outputs[1])

# ---------------------------------------------------------------- the river's course: across the valley, up around the moon, along the hem
# u, height, distance
COURSE = np.array([[1.02, .30, 4.4], [.84, .345, 5.0], [.64, .375, 6.2], [.44, .375, 8.2], [.25, .39, 11], [.115, .475, 18],
                   [.075, .62, 60], [.135, .775, 140], [.26, .885, 178], [.40, .87, 186], [.51, .765, 186], [.62, .705, 186],
                   [.73, .735, 186], [.85, .765, 186], [.98, .80, 186], [1.10, .86, 186]])
def catmull(p, n=900):
    p = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); out = []
    for i in range(1, len(p)-2):
        t = np.linspace(0, 1, 60, endpoint=False)[:, None]; a, b, c, d = p[i-1:i+3]
        out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    q = np.vstack(out+[p[-2][None]]); s = np.r_[0, np.cumsum(np.hypot(np.diff(q[:, 0])*ASPECT, np.diff(q[:, 1])))]; s /= s[-1]
    g = np.linspace(0, 1, n); return np.stack([np.interp(g, s, q[:, k]) for k in range(3)], 1)
_c = COURSE.copy(); _c[:, 2] = np.log(_c[:, 2]); PATH = catmull(_c)
def course(s, t):
    g = np.linspace(0, 1, len(PATH)); u, v, d = [np.interp(s, g, PATH[:, k]) for k in range(3)]
    k = ease((s-.45)/.2)
    # The hem folds back on itself, slowly, as a curtain does.
    u = u+k*(.021*np.sin(38*s-1.1*t)+.009*np.sin(83*s+1.7*t))
    v = v+(1-k)*.010*np.sin(17*s-2.6*t)+k*(.014*np.sin(23*s-.9*t+1)+.006*np.sin(61*s+1.3*t))
    return u, v, np.exp(d)
def tall(s): return .02+.40*ease((s-.47)/.22)

# ---------------------------------------------------------------- the meadow, straight from the app's own plant data
SPECIES = [('Grass', 1.37, 0, 0), ('Oats', 1.08, .12, 0), ('Lavender', .79, .32, 1), ('Yarrow', .89, .22, 0), ('Crowns', .64, .36, 1), ('Drifts', 1.08, .19, 1)]
def read_meadow():
    raw = np.fromfile(ROOT/'public/models/windflower/flowers.bin', dtype=np.uint32); f = raw.view(np.float32); c = 0
    parts, tris, base = [], [], 0
    stem = np.array([[x, 0, z/4+e] for z in range(4) for x, e in ((-1, 0), (1, 0), (1, .25), (-1, .25))], 'f')
    st = np.array([[4*i, 4*i+1, 4*i+2, 4*i, 4*i+2, 4*i+3] for i in range(4)]).ravel()
    for name, bend, lag, lav in SPECIES:
        k, h = int(raw[c]), int(raw[c+1]); c += 2
        inst = f[c:c+16*k].reshape(k, 16).copy(); c += 16*k; pos, petal, idx = stem, np.tile([-1., 0, 0], (16, 1)), st
        if h:
            head = f[c:c+6*h].reshape(h, 6); c += 6*h; m = int(raw[c]); c += 1
            idx = np.r_[st, raw[c:c+m]]; c += m
            pos = np.vstack([stem, head[:, :3]]); petal = np.vstack([petal, head[:, 3:]])
        n = len(pos); I = np.repeat(inst, n, 0)
        parts.append(np.c_[np.tile(pos, (k, 1)), np.tile(petal, (k, 1)), I, np.full((k*n, 3), (bend, lag, lav))].astype('f'))
        tris.append((idx[None]+base+np.arange(k)[:, None]*n).ravel()); base += k*n
    return np.vstack(parts), np.concatenate(tris)

class Meadow:
    def __init__(m):
        a, m.tris = read_meadow()
        m.p, m.petal, m.root, m.stalk = a[:, :3], a[:, 3:6], a[:, 6:9], a[:, 9:13]
        base, tip, head, (m.bend, m.lag, m.lav) = a[:, 13:16], a[:, 16:19], a[:, 19:22], a[:, 22:].T
        m.stem = m.petal[:, 0] < 0; f = clamp(m.p[:, 2]); m.f = f
        m.paint = np.where(m.stem[:, None], base+(tip-base)*f[:, None], m.petal*head)
        q = m.p*m.stalk[:, :1]; t = m.p[:, 2]
        q[:, 0] = np.where(m.stem, m.p[:, 0]*m.stalk[:, 3]*(1-.76*t), q[:, 0])
        q[:, 0] += t*(m.stalk[:, 1]+(t-1)*(2*m.stalk[:, 1]-4*m.stalk[:, 2])); m.q = q
        m.seed = np.modf(np.abs(m.root*np.array([43.14, 21.73, 51.98])))[0]
        x, y, z = m.root.T; m.u, m.v = .5+x/y, .5+z/y*ASPECT
        # Light gathers at the viewer's feet first, then spreads up and across the slope in loose patches.
        m.order = clamp((y-3.1)/5.2)*.78+.16*(1-m.u)+.10*np.sin(3.1*x+2.2*y)*np.sin(2.3*y-1.1*x)
        m.edge = ease((m.paint[:, 2]-.02)/.48)
    def pose(m, t, s):
        x, y, z = m.root.T; f, sd = m.f, m.seed; ph = t*math.tau/23*2.1
        front = 4*ph-1.06*x+.46*y-m.lag-.28*f; swell = .5+.5*np.sin(ph-.74*y+.61*x)
        wind = (.112+.105*swell)*np.sin(front+.35*np.sin(2*ph+y)) + .054*np.sin(7*ph-3.16*x-1.28*y+.7*sd[:, 0]) + .024*np.sin(13*ph-6.3*x+2.05*y+3.2*sd[:, 1])
        # The stems draw back like a breath, whip over as the gust passes, then lean with the wind.
        breath = .34*s['build']**2; age = t-DROP-gust_delay(m.u, m.v); hit = age > 0; a = np.maximum(age, 0)
        whip = np.where(hit, -1.02*(1-np.exp(-a*13))*(np.exp(-a*1.05)*(.86+.14*np.cos(a*9))+.10), 0)
        shake = np.where(hit, .11*np.exp(-a*.7)*np.sin(a*23+6*sd[:, 0]+3*x), 0)
        lean = np.where(hit, breath*np.exp(-a*16), breath)
        ang = (wind*(.77+.39*sd[:, 2])+(whip+shake+lean)*(.8+.35*sd[:, 2]))*m.bend*f
        ca, sa = np.cos(ang), np.sin(ang); p = m.q.copy()
        p[:, 0], p[:, 2] = ca*m.q[:, 0]+sa*m.q[:, 2], -sa*m.q[:, 0]+ca*m.q[:, 2]
        light = lerp(np.array([.23, .24, .47]), 1, s['meadow']); c = m.paint*light
        charge = ease((s['build']*1.32-m.order)/.30)
        flare = np.where(hit, (1+1.1*np.exp(-a*6))*np.exp(-a*1.25)+.17+.20*s['pulse'], charge*(.88+.12*np.sin(5*t+9*sd[:, 0])))
        k = (flare*m.edge*(.55+.6*sd[:, 0]))[:, None]
        heads = (m.lav > 0) & ~m.stem
        c += np.where(heads[:, None], k*np.array([.62, .15, 1.12])+k**2*m.edge[:, None]**2*np.array([.75, .34, .42]), 0)
        grass = m.stem*f**2*flare*(.35+.65*sd[:, 1])
        c += grass[:, None]*np.array([.085, .018, .16])
        return m.root+p, c
def gust_delay(u, v): return .42*clamp(1.02-u)+.25*clamp((v+.2)/.8)

# ---------------------------------------------------------------- petals
SHAPE = np.array([[0, -.5], [.30, -.12], [.24, .30], [0, .5], [-.24, .30], [-.30, -.12]]); FAN = np.array([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5])
class Petals:
    N = 21000
    def __init__(m, meadow):
        n = m.N; heads = np.flatnonzero((meadow.lav > 0) & ~meadow.stem & (meadow.p[:, 2] > .45))
        # Choose flowers evenly over the picture instead of by vertex count, which favours the detailed crowns.
        u, v = meadow.u[heads], meadow.v[heads]; ok = (u > -.02) & (u < 1.04) & (v > -.12); heads, u, v = heads[ok], u[ok], v[ok]
        cell = (np.floor(u*14)*40+np.floor(v*22)).astype(int); _, inv, cnt = np.unique(cell, return_inverse=True, return_counts=True)
        pick = rng.choice(len(heads), n, p=(lambda w: w/w.sum())(1/cnt[inv])); m.i = heads[pick]
        m.r = rng.random((n, 9)); m.g = rng.normal(size=(n, 3)); m.order = meadow.order[m.i]
        m.hover = m.r[:, 0] < .16
        g = gust_delay(meadow.u[m.i], meadow.v[m.i])
        m.go = DROP+g+np.where(m.hover, .05, 0)+np.where(m.r[:, 1] < .42, .5*m.r[:, 2], .4+3.3*m.r[:, 2]**1.25)
        m.end = .50+.50*m.r[:, 3]**.9; m.time = 2.35+.9*m.r[:, 4]
        m.fall = m.r[:, 5] < .10
        pal = np.array([[.95, .22, .74], [.55, .17, .98], [.74, .34, 1.0], [1.0, .46, .72], [.36, .20, 1.0]]); m.tint = pal[(m.r[:, 6]*5).astype(int)]
    def pose(m, t, s, field):
        n = m.N; r, g = m.r, m.g
        p = field[m.i]; u0, v0, y0 = .5+p[:, 0]/p[:, 1], .5+p[:, 2]/p[:, 1]*ASPECT, p[:, 1]
        near = clamp(4.2/y0)
        lift = ease((s['build']*1.25-m.order-.25)/.55)*m.hover
        up = lift*(.018+.10*r[:, 7]**1.6)*near
        u0 = u0+lift*.014*np.sin(1.7*t+9*r[:, 2]); v0 = v0+up+lift*.007*np.sin(2.3*t+7*r[:, 3])
        def place(t):
            q = clamp((t-m.go)/m.time); w = ease((t-m.go)/.95); e = q*q*(2.35-1.35*q); d = .03+(m.end-.03)*e
            cu, cv, cy = course(d, t)
            spread = np.interp(d, [0, .12, .28, .42, .55, 1], [.085, .060, .040, .028, .017, .011])
            tw = 7*d+m.r[:, 8]*math.tau; rad = np.abs(g[:, 0])
            cu = cu+spread*(rad*np.cos(tw)*.75+.25*g[:, 1]); cv = cv+spread*(rad*np.sin(tw)*.9+.35*g[:, 2])
            # In the sky each petal climbs a ray and burns out.
            late = np.maximum(t-m.go-m.time, 0); cv = cv+tall(d)*clamp(late/3)*(.15+.75*r[:, 7])
            return lerp(u0, cu, w), lerp(v0, cv, w), np.exp(lerp(np.log(y0), np.log(cy), w)), q, late
        u, v, y, q, late = place(t); du, dv = [b-a for a, b in zip(place(t-1/48)[:2], (u, v))]
        speed = np.hypot(du*ASPECT, dv)*48; dirn = np.arctan2(dv, du*ASPECT); moving = ease(speed/.25)
        size = np.where(q > 0, np.interp(y, [3, 6, 14, 40, 120, 186], [.0088, .0066, .0048, .0036, .0028, .0024]), .0076*near)*(.55+.9*r[:, 5])
        shown = np.where(m.hover, ease(lift*3), 0); shown = np.where(t > m.go-.05, 1, shown)*np.where(late > 0, np.exp(-late*(.75+1.2*r[:, 4]))*(.62+.38*np.sin(9*t+40*r[:, 2])), 1)
        # A few drift back down over the field at the end.
        tf = (t-10.4-1.6*r[:, 1])/3.2; back = m.fall & (tf > 0)
        fu = .04+1.0*r[:, 2]+.05*np.sin(1.6*t+20*r[:, 3])-.05*tf; fv = 1.02+.12*r[:, 4]-tf*(.62+.42*r[:, 7]); fy = 3.4+6*r[:, 8]
        u, v, y = np.where(back, fu, u), np.where(back, fv, v), np.where(back, fy, y)
        size = np.where(back, .0135*clamp(4/fy)*(.6+.8*r[:, 5]), size); shown = np.where(back, ease(tf*5), shown); moving = np.where(back, 0, moving)
        roll = t*(1.5+3*r[:, 2])*np.where(r[:, 3] < .5, -1, 1)+20*r[:, 7]; ang = np.where(moving > .4, dirn-math.pi/2+.5*g[:, 1]*(1-moving*.6), roll)
        flip = .22+.78*np.abs(np.cos(t*(3+4*r[:, 6])+30*r[:, 4])); stretch = 1+moving*clamp(speed/1.4)*1.3
        P = SHAPE[None]*(size*shown)[:, None, None]; x = P[..., 0]*flip[:, None]/np.sqrt(stretch)[:, None]; z = P[..., 1]*stretch[:, None]
        ca, sa = np.cos(ang)[:, None], np.sin(ang)[:, None]
        pts = world(u[:, None]+(x*ca-z*sa)/ASPECT, v[:, None]+x*sa+z*ca, np.repeat(y[:, None], 6, 1))
        glow = np.where(back, .75, 1.0+1.1*ease((y-8)/60)+.5*(q > 0)*np.exp(-np.maximum(t-m.go, 0)*3))*(.55+.75*flip)
        c = (m.tint*glow[:, None])[:, None]*np.array([.62, .82, 1, 1.12, 1, .82])[None, :, None]
        return pts.reshape(-1, 3), c.reshape(-1, 3)
    def tris(m): return (FAN[None]+6*np.arange(m.N)[:, None]).ravel()

# ---------------------------------------------------------------- ribbons of light: the river's glow and the curtain it becomes
SN, HN = 1300, 14
def grid_tris(a, b):
    i = (np.arange(a-1)[:, None]*b+np.arange(b-1)[None]).ravel(); return np.stack([i, i+b, i+1, i+1, i+b, i+b+1], 1).ravel()
def curtain(t, back=False):
    s = np.linspace(.54 if back else .44, 1, SN); h = np.linspace(0, 1, HN)
    if back: u, v, y = course(s, .8*t+31); u, v = u+.05, v+.075+.02*np.sin(9*s)
    else: u, v, y = course(s, t)
    H = tall(s)*(1.15 if back else 1)
    U = u[:, None]+h[None]*.055*(H/.42)[:, None]; W = v[:, None]-.012+h[None]*H[:, None]
    return world(U, W, np.full_like(U, 188.5 if back else 187.)).reshape(-1, 3), np.c_[np.repeat(s, HN), np.tile(h, SN)]
def river(t):
    s = np.linspace(.0, .62, SN); h = np.linspace(-1, 1, HN); u, v, y = course(s, t); w = np.interp(s, [0, .12, .28, .45, .62], [.15, .085, .05, .034, .02])
    du, dv = np.gradient(u)*ASPECT, np.gradient(v); L = np.hypot(du, dv)+1e-9
    return world(u[:, None]-(dv/L*w/ASPECT)[:, None]*h, v[:, None]+(du/L*w)[:, None]*h, np.repeat(y[:, None], HN, 1)).reshape(-1, 3), np.c_[np.repeat(s, HN), np.tile(h*.5+.5, SN)]

# ---------------------------------------------------------------- the music's shape
def timeline(t):
    b = ease((t-1.6)/4.2); a = max(t-DROP, 0); on = t >= DROP; hold = b*(1-float(ease(a/.9))); beat = math.exp(-((t-DROP) % BEAT)*6.5) if on and t < 12.6 else 0
    settle = float(ease((t-11.2)/2.6)); op = float(ease(a/1.5))*(1-.12*settle)
    front = float(np.interp(a, [0, .55, 1.4, 2.3, 3.3, 4.2], [0, .10, .32, .56, .84, 1.05])) if on else 0
    return dict(t=t, build=float(b), glow=float(hold), opening=op, light=.27+.10*hold+(.70*float(ease(a/1.7))-.1*settle if on else 0),
        soft=.45, meadow=.30+.05*hold+(.52*float(ease(a/1.2)) if on else 0), aurora=float(ease((a-1.7)/1.9))*(1-.42*settle), front=front,
        beat=beat, pulse=beat*(1-settle), river=float(ease(a/.6)*(1-ease((a-4.0)/2.0))), charge=float(hold),
        headu=float(np.interp(min(front, 1), np.linspace(0, 1, len(PATH)), PATH[:, 0])), headv=float(np.interp(min(front, 1), np.linspace(0, 1, len(PATH)), PATH[:, 1])))

def build():
    old = bpy.data.scenes.get(NAME)
    if old:
        for o in list(old.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.scenes.remove(old)
    with bpy.data.libraries.load(str(STUDY), link=False) as (a, b): b.scenes = a.scenes[:1]
    sc = b.scenes[0]; sc.name = NAME; make_state()
    for n in ['Bent grass', 'Lavender spikes', 'Lavender | crowns', 'Lavender | distant drifts', 'Oat heads', 'Yarrow', 'Night | silver-edged cloud banks']:
        o = next(o for o in sc.objects if o.name.split('.')[0] == n); bpy.data.objects.remove(o, do_unlink=True)
    clear, banks = paint_sky()
    def silver():
        c = attribute('Twilight'); u, v, y = screen(); k = vstep(.10, .80, c[0]*.4+c[1]*.5+c[2]*.1); px, py = (u-.329)*ASPECT/.055, (v-.757)/.055
        lit = vstep(-1.25, .55, py*.62-px*.62); return mul3(mix3((.10, .13, .38), (.72, .78, 1.0), k), lit*.80+.16)
    pearl = next(o for o in sc.objects if o.name.startswith('Pearl')); pearl.data.materials.clear(); pearl.data.materials.append(material('Silver moon', silver))

    def land(distant):
        def color():
            c = attribute('Twilight'); u, v, y = screen(); L, t, au = state('light'), state('t'), state('aurora')
            shade = add3([x*k for x, k in zip(c, (.18, .21, .39))], (.004, .006, .026)); lit = mix3(shade, c, L)
            if not distant: return lit
            value = c[0]*.49+c[1]*.38+c[2]*.13; snow, haze = vstep(.32, .74, value), vstep(.034, .35, value)
            fog = vstep(.46, .72, noise(u*7-t*.035+y*.13, v*21+y*.31, t*.05))*vstep(.02, .30, value)*.30
            lit = mix3(lit, add3((.10, .09, .27), mul3((.27, .21, .34), L)), fog)
            # The aurora's colour falls on the snow and mist; the river's head lights the mist it flies over.
            top = 1-vabs(u-.62)*.55
            lit = add3(lit, mul3((.40, .13, .58), au*(haze*.42+snow*.55)*top*(.8+.35*state('beat'))))
            du, dv = (u-state('headu'))*1.5, (v-state('headv'))*2.4
            near = vexp((du*du+dv*dv)*-14.)
            under = vexp(vabs(v-.36-.02*vsin(u*11.-t*2.))*-13.)*vstep(.62, .12, 1-u)*.0
            along = vexp(vabs(v-.335+.24*(u-.38))*-15.)*V.op('MULTIPLY', (.66-u)*4., 1., clamp=True)*state('river')*vstep(.30, .02, 1-state('front'))
            return add3(lit, mul3((.62, .22, .82), (near*state('river')*1.0+along*.42)*(haze+.10)))
        return color
    for o in sc.objects:
        if o.type == 'MESH':
            base = o.name.split('.')[0]
            if base.startswith(('Amber', 'Pearl', 'Stars', 'Rising')): continue
            o.data.materials.clear(); o.data.materials.append(bpy.data.materials.get('Aurora fir') or material('Aurora fir', land(False)) if base.startswith('Fir') else bpy.data.materials.get('Aurora ridge') or material('Aurora ridge', land(True)))
    ground = next(o for o in sc.objects if o.name.startswith('Rising'))
    def soil():
        c = attribute('Twilight'); m = state('light'); u, v, y = screen()
        g = add3([x*k for x, k in zip(c, (.40, .40, .62))], (0, 0, .004)); return add3(mix3(g, c, m), mul3((.10, .02, .19), state('charge')*.28))
    ground.data.materials.clear(); ground.data.materials.append(material('Aurora soil', soil))

    plate(sc, 'Sky | clear', 205, material('Aurora clear sky', lambda: sample(clear, *screen()[:2])[0]))
    def drift():
        u, v, _ = screen(); t = state('t'); n, m = noise(u*5-t*.02, v*10, t*.05), noise(u*5+9, v*10+4, t*.05); return u+(n-.5)*.030, v+(m-.5)*.030
    def bank_color():
        c, _ = sample(banks, *drift()); u, v, _ = screen(); glow = vexp(vabs(v-.74)*-4.)*V.op('MULTIPLY', (u-.35)*2.2, 1., clamp=True)
        return add3(c, mul3((.13, .03, .20), state('aurora')*glow*(c[2]*2.0+.06)*(.8+.4*state('beat'))))
    plate(sc, 'Sky | banks', 184, material('Aurora banks', bank_color, alpha=lambda: sample(banks, *drift())[1]))

    # The closed clouds of the app's calm sky, ported from skyColor() in windflowerShaders.ts.
    def closed():
        u, v, _ = screen(); t = state('t'); px, py = (u-.329)*ASPECT, v-.757; op = state('opening')
        by = py-.41*px-.055*vsin(6*px)*op; x, y = px*5, by*10
        shape = noise(x-t*.10, y, t*.03, 5, .5); bill = noise(x*2.1+1.6*shape-t*.2, y*2.1+2.3*shape, 7+t*.04, 5, .5)
        shape, bill = (shape-.5)*1.45+.5, (bill-.5)*1.45+.5
        seam = by+.18*(shape-.5)+.085*(bill-.5); edge = vabs(seam)+.19*px*px*(1-op*.8)+.068*(bill-.5)
        return px, py, shape, bill, edge, op*.60, op, v
    def closed_color():
        px, py, shape, bill, edge, gap, op, v = closed(); part = vstep(0., .16, op); bd = state('build')
        r2 = px*px*.52+py*py*1.44; focus = vexp(V.op('SQRT', r2)*-2.8); de = vabs(edge-gap)
        rim = vexp(de*-48.)+.46*vexp(de*-12.); depth = .58*shape+.42*bill; folds = vstep(.38, .55, depth)-vstep(.55, .66, depth)
        c = mix3((.045, .055, .14), (.19, .19, .39), vstep(.24, .8, depth))
        c = add3(c, mul3((.052, .042, .11), folds*focus)); c = add3(c, mul3((.22, .16, .33), focus*(.42+.44*V.op('MAXIMUM', bd, op))))
        c = add3(c, mul3((.76, .55, .94), part*rim*focus*(.58+bill)))
        thin = 1-vstep(.30, .72, depth); behind = (1-part)*(.24+.98*thin); q = r2*1.1
        c = add3(c, mul3((.30, .25, .47), behind*vexp(q*-11.)*.62)); c = add3(c, mul3((.31, .24, .47), behind*vexp(q*-7.)*bd*.42)); c = add3(c, mul3((.26, .23, .28), behind*vexp(q*-40.)*(bd*.42+.22)))
        c = add3(c, mul3((.11, .10, .21), 1-vstep(.59, .78, v))); return [vpow(V.op('MAXIMUM', x, 0.), 2.2) for x in c]
    def closed_alpha():
        px, py, shape, bill, edge, gap, op, v = closed(); return 1-vstep(-.014, .014, gap-edge)*vstep(.01, .16, op)*1.
    plate(sc, 'Sky | closed clouds', 164, material('Aurora closed clouds', closed_color, alpha=closed_alpha))

    def rays(back):
        def color():
            s, h, _ = attribute('Along'); t = state('t'); shift = 40. if back else 0.
            fine = noise(s*170+shift, h*.35-t*.10, t*.35, 3, .6); broad = noise(s*34+shift, h*.25, t*.22, 2, .5)
            ray = vpow(vstep(.28, .78, fine), 1.5)*vstep(.24, .68, broad)*1.25+.12*broad
            hem = vstep(0., .055, h); body = vexp(h*-2.7)*hem; lit = vexp(vabs(h-.05)*-24.)*hem
            reach = V.op('MULTIPLY', (state('front')-s)*9., 1., clamp=True)*(vstep(.56, .70, s) if back else vstep(.50, .64, s))*(1-vstep(.94, 1., h))
            c = mix3((1.0, .20, .74), (.44, .16, 1.0), vstep(.04, .34, h)); c = mix3(c, (.06, .30, .85), vstep(.30, .90, h))
            swell = .78+.62*state('beat')*vexp(h*-1.6)
            k = (body*(ray*1.75+.10)+lit*(.30+.9*ray)*.80)*reach*swell*(state('aurora')*.85+.15*state('river'))
            return mul3(c, k*(.50 if back else 1.0))
        return color
    (p, uv), (q, uv2), (w, uv3) = curtain(0), curtain(0, True), river(0); G = grid_tris(SN, HN)
    obs = {'curtain': mesh_object(sc, 'Aurora | curtain', p, G, material('Aurora rays', rays(False), additive=True), uv=uv),
           'behind': mesh_object(sc, 'Aurora | curtain behind', q, G, material('Aurora rays behind', rays(True), additive=True), uv=uv2)}
    def flow():
        s, h, _ = attribute('Along'); t = state('t'); d = vabs(h-.5)*2
        thread = vstep(.40, .74, noise(s*11-t*2.3, h*7, t*.2, 3, .6)); soft = vexp(d*d*-4.6)*(1-vstep(.7, 1., d))
        front = V.op('MULTIPLY', (state('front')*1.02-s)*11., 1., clamp=True)*vstep(.0, .10, s)*(1-vstep(.52, .62, s))
        return mul3(mix3((.62, .16, .92), (1., .34, .82), thread), soft*(.10+.55*thread)*front*state('river')*.8)
    obs['river'] = mesh_object(sc, 'River | glow', w, G, material('River glow', flow, additive=True), uv=uv3)
    paint = material('Aurora petals', lambda: attribute('Glow'))
    meadow = Meadow(); petals = Petals(meadow)
    obs['field'] = mesh_object(sc, 'Meadow | living', meadow.q, meadow.tris, paint, color=True)
    obs['petals'] = mesh_object(sc, 'Petals | loose', np.zeros((petals.N*6, 3)), petals.tris(), paint, color=True)

    r = sc.render; r.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 24; sc.eevee.taa_samples = 4
    r.resolution_x, r.resolution_y, r.fps = 1920, 1080, 24; sc.frame_start, sc.frame_end = 1, round(END*24)
    r.film_transparent = False; sc.view_settings.view_transform = 'Standard'; r.use_motion_blur = False
    for g in bpy.data.node_groups:
        if g.name.startswith('Enchanted'):
            n = next(n for n in g.nodes if n.type == 'GLARE'); n.inputs['Threshold'].default_value = .70; n.inputs['Strength'].default_value = .50; n.inputs['Size'].default_value = .62
    return dict(scene=sc, meadow=meadow, petals=petals, ob=obs)

def update(rig, t):
    s = timeline(t); g = bpy.data.node_groups['Lavender state']
    for k in STATE: g.nodes[k].outputs[0].default_value = s['glow' if k == 'build' else k]
    field, color = rig['meadow'].pose(t, s); pose(rig['ob']['field'], field, color)
    pose(rig['ob']['petals'], *rig['petals'].pose(t, s, field))
    pose(rig['ob']['curtain'], curtain(t)[0]); pose(rig['ob']['behind'], curtain(t, True)[0]); pose(rig['ob']['river'], river(t)[0])
    rig['scene'].camera.data.lens = 36*(1+.035*float(ease(t/END)))
    return s
