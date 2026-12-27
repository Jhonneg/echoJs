"""A neon dragon built along a spine curve: a dim glass body wrapped in bright tubes. Metres, Z up."""
import bpy, math, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

RED, HOT, GOLD, AMBER, CREAM = (1., .035, .05), (1., .10, .06), (1., .46, .07), (1., .24, .03), (1., .78, .48)

class Buf:
    """Collects geometry with one colour per vertex, so a whole dragon is a few objects."""
    def __init__(s): s.v, s.f, s.c, s.n = [], [], [], 0
    def add(s, v, f, c):
        v = np.asarray(v, float); s.v.append(v); s.f += [tuple(i + s.n for i in q) for q in f]
        c = np.asarray(c, float); s.c.append(np.broadcast_to(c, (len(v), 3)) if c.ndim == 1 else c); s.n += len(v)
    def tube(s, pts, r, c, sides=6, closed=False):
        P = np.asarray(pts, float); n = len(P)
        if n < 2: return
        r = np.broadcast_to(np.asarray(r, float), (n,))
        T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
        u = np.cross(T[0], (0, 0, 1.) if abs(T[0][2]) < .9 else (1., 0, 0)); u /= np.linalg.norm(u)
        a = np.arange(sides) * 2 * math.pi / sides; V = []
        for i in range(n):
            u = u - T[i] * u.dot(T[i]); u /= np.linalg.norm(u) + 1e-9; w = np.cross(T[i], u)
            V.append(P[i] + r[i] * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
        F = [(i * sides + k, i * sides + (k + 1) % sides, ((i + 1) % n) * sides + (k + 1) % sides, ((i + 1) % n) * sides + k)
             for i in range(n if closed else n - 1) for k in range(sides)]
        if not closed: F += [tuple(range(sides))[::-1], tuple((n - 1) * sides + k for k in range(sides))]
        c = np.asarray(c, float)
        s.add(np.concatenate(V), F, c if c.ndim == 1 else np.repeat(c, sides, 0))
    def ball(s, at, r, c, seg=20, rot=None):
        r = np.broadcast_to(np.asarray(r, float), (3,)); V, F = [], []
        for i in range(seg // 2 + 1):
            t = math.pi * i / (seg // 2)
            for k in range(seg): p = 2 * math.pi * k / seg; V.append((math.sin(t) * math.cos(p), math.sin(t) * math.sin(p), math.cos(t)))
        V = np.array(V) * r
        if rot is not None: V = V @ np.array(rot).T
        for i in range(seg // 2):
            for k in range(seg): F.append((i * seg + k, (i + 1) * seg + k, (i + 1) * seg + (k + 1) % seg, i * seg + (k + 1) % seg))
        s.add(V + np.asarray(at, float), F, c)
    def object(s, name, col, mat):
        if not s.n: return None
        m = bpy.data.meshes.new(name); V = np.concatenate(s.v)
        m.from_pydata(V.tolist(), [], s.f); m.update()
        a = m.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.concatenate([np.concatenate(s.c), np.ones((s.n, 1))], 1).astype('f').ravel())
        m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); m.materials.append(mat)
        o = bpy.data.objects.new(name, m); col.objects.link(o); return o

def catmull(P, per=24):
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1:i + 3]; t = np.linspace(0, 1, per, endpoint=False)[:, None]
        out.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    return np.vstack(out + [P[-1:]])

def resample(P, step):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(4, int(d[-1] / step)); s = np.linspace(0, d[-1], n)
    return np.stack([np.interp(s, d, P[:, k]) for k in range(3)], 1), s

def norm(v): return v / (np.linalg.norm(v) + 1e-9)

def materials():
    M = {}
    m = bpy.data.materials.new('neon'); nt = m.node_tree; nt.nodes.clear()
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'tint'; e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(at.outputs['Color'], e.inputs[0]); e.inputs[1].default_value = 1; nt.links.new(e.outputs[0], o.inputs[0]); M['neon'] = m; M['neon_e'] = e
    # The body: dark lacquer that glows towards its edges, like gas inside a glass tube.
    m = bpy.data.materials.new('shell'); nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'tint'; lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .16; mr.inputs[4].default_value = 1.
    nt.links.new(lw.outputs['Facing'], mr.inputs[0]); nt.links.new(at.outputs['Color'], b.inputs['Emission Color']); nt.links.new(mr.outputs[0], b.inputs['Emission Strength'])
    b.inputs['Base Color'].default_value = (.05, .006, .012, 1); b.inputs['Roughness'].default_value = .28; M['shell'] = m
    m = bpy.data.materials.new('ink'); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (.004, .002, .004, 1); b.inputs['Roughness'].default_value = .12; M['ink'] = m
    return M

def remeshed(parts, voxel):
    """Fuse overlapping ellipsoids into one smooth skin."""
    b = Buf()
    for at, r, eul in parts: b.ball(at, r, (1, 1, 1), 24, Matrix(Matrix.Rotation(math.radians(eul[0]), 3, 'Y') @ Matrix.Rotation(math.radians(eul[1]), 3, 'Z')) if eul else None)
    tmp = bpy.data.materials.new('t'); o = b.object('tmp', bpy.context.scene.collection, tmp)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = .6; s.iterations = 9
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh()
    V = np.array([v.co[:] for v in m.vertices]); F = [tuple(p.vertices) for p in m.polygons]
    e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.materials.remove(tmp); return V, F

def lock(shell, neon, base, d0, d1, length, w, c, lum, bend=None):
    """One flame-shaped lock of mane: a curling, tapering blade with a bright line down it."""
    t = np.linspace(0, 1, 12)[:, None]; d0, d1 = norm(np.array(d0, float)), norm(np.array(d1, float))
    P = np.asarray(base) + length * (d0 * (t - .5 * t ** 2) + d1 * .62 * t ** 2 + (0 if bend is None else np.array(bend) * np.sin(t * math.pi * 1.4) * .12))
    r = .62 * w * (np.sin(np.clip(t[:, 0] * .78 + .2, 0, 1) * math.pi) ** .9) + .004 * length
    shell.tube(P, r, np.array(c) * lum * .42, 8); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    e = d0 - T * (T @ d0)[:, None]; e /= np.linalg.norm(e, axis=1, keepdims=True) + 1e-9
    neon.tube(P[1:] + e[1:] * r[1:, None], np.maximum(r[1:] * .2, .006 * length), np.array(c) * lum * 3.2, 5)

def head(M4, k, pose, bright, seed=3):
    """Local axes: +X along the snout, +Z up. `k` converts head units to metres."""
    rnd = random.Random(seed); sh, ne, ink = Buf(), Buf(), Buf(); jaw = math.radians(pose.get('jaw', 20)); L = bright
    J = lambda p: (.15 + (p[0] - .15) * math.cos(jaw) + (p[2] + .35) * math.sin(jaw), p[1], -.35 - (p[0] - .15) * math.sin(jaw) + (p[2] + .35) * math.cos(jaw))
    up = [((0, 0, .12), (1.12, .92, .80), None), ((-.7, 0, -.05), (.9, .74, .70), None), ((1.25, 0, .02), (1.2, .56, .36), (3, 0)),
          ((2.25, 0, .10), (.46, .54, .33), None), ((2.42, .27, .24), (.23, .2, .19), None), ((2.42, -.27, .24), (.23, .2, .19), None)]
    for q in (1, -1): up += [((.35, q * .62, -.20), (.66, .38, .42), None), ((.78, q * .50, .66), (.52, .22, .19), (-14, q * 12)), ((1.55, q * .36, -.10), (.7, .22, .22), None)]
    low = [(J((1.0, 0, -.62)), (1.15, .46, .17), (math.degrees(jaw), 0)), (J((2.0, 0, -.60)), (.34, .38, .22), None), (J((.2, 0, -.52)), (.6, .62, .3), None)]
    V1, F1 = remeshed(up, .055); V2, F2 = remeshed(low, .055)
    for V, F in ((V1, F1), (V2, F2)):
        # Warm the muzzle and brows slightly so the face reads against the red.
        c = np.array(RED) * L * .62 + np.clip((V[:, :1] - 1.4) / 1.4, 0, 1) * np.array((.22, .10, .02)) * L; sh.add(V, F, c)
    bv = BVHTree.FromPolygons(V1.tolist(), F1); bj = BVHTree.FromPolygons(V2.tolist(), F2)
    def on(pts, tree=bv, lift=.03): 
        out = []
        for p in catmull(pts, 7):
            loc, n, _, _ = tree.find_nearest(Vector(p)); out.append(np.array(loc) + np.array(n) * lift)
        return out
    for q in (1, -1):
        ne.tube(on([(.15, q * .9, -.30), (.8, q * .78, -.36), (1.5, q * .55, -.22), (2.1, q * .55, -.16), (2.6, q * .30, -.10), (2.75, 0, -.08)]), .034, np.array(GOLD) * 4 * L)   # upper lip
        ne.tube(on([J((.25, q * .7, -.42)), J((1.0, q * .5, -.50)), J((1.8, q * .42, -.44)), J((2.3, q * .2, -.42)), J((2.4, 0, -.42))], bj), .032, np.array(GOLD) * 4 * L)       # lower lip
        ne.tube(on([(.38, q * .75, .62), (.7, q * .62, .86), (1.1, q * .48, .72), (1.42, q * .34, .46)]), .046, np.array(GOLD) * 5 * L)                                           # brow
        ne.tube(on([(1.35, q * .16, .5), (1.8, q * .20, .42), (2.2, q * .34, .5), (2.62, q * .42, .3), (2.6, q * .2, .2), (2.45, q * .16, .36)]), .030, np.array(HOT) * 4 * L)     # nostril scroll
        ne.tube(on([(.1, q * .8, .05), (-.15, q * .85, -.2), (.1, q * .9, -.45), (.45, q * .9, -.35)]), .030, np.array(HOT) * 4 * L)                                               # cheek
        # Eyes: large and round, for charm rather than menace.
        e = np.array((.86, q * .60, .36)); out = norm(np.array((.55, q * .95, .22))); a = norm(np.cross((0, 0, 1.), out)); b = np.cross(out, a)
        ring = [e + out * .17 + .27 * (math.cos(t) * a + math.sin(t) * b) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)]
        if pose.get('eye', 'open') == 'open':
            sh.ball(e, .29, (0, 0, 0)); ne.ball(e + out * .045, .265, np.array(CREAM) * 2.2 * L)
            look = norm(out + np.array(pose.get('look', (0, 0, 0)), float)); ink.ball(e + look * .19, .155, (0, 0, 0)); ne.ball(e + look * .30 + b * .06 + a * .05, .038, (6, 6, 6))
            ne.tube(ring, .028, np.array(AMBER) * 4 * L, closed=True)
        else:
            sh.ball(e, .28, np.array(RED) * .6 * L)
            ne.tube([e + out * .24 + .27 * (math.cos(t) * a + (math.sin(t) * .62 + .18) * b) for t in np.linspace(math.pi * 1.05, math.pi * 1.95, 14)], .042, np.array(CREAM) * 5 * L)
        # Antlers.
        h = np.array((.02, q * .42, .80)); A = catmull([h, h + (-.45, q * .22, .55), h + (-1.15, q * .40, .92), h + (-1.75, q * .34, 1.50)], 8); ne.tube(A, np.linspace(.085, .03, len(A)), np.array(GOLD) * 2.6 * L)
        for i, d in ((8, (-.05, q * .30, .62)), (15, (-.62, q * .42, .18))):
            B = catmull([A[i], A[i] + np.array(d) * .55, A[i] + np.array(d) * 1. + (-.1, 0, .12)], 6); ne.tube(B, np.linspace(.06, .025, len(B)), np.array(GOLD) * 2.6 * L)
        # Ears, whiskers and teeth.
        lock(sh, ne, (-.25, q * .85, .35), (-.4, q * 1., .35), (-1, q * .5, .2), .95, .17, HOT, L)
        W = pose.get('whisker', [(2.45, q * .52, .02), (2.75, q * 1.15, .15), (2.2, q * 1.85, .55), (1.1, q * 2.15, .35), (0, q * 2.35, .75), (-1.3, q * 2.2, .55)])
        W = catmull([(x, y if q > 0 or 'whisker' not in pose else -y, z) for x, y, z in W], 10); ne.tube(W, np.linspace(.055, .015, len(W)), np.array(GOLD) * 4 * L)
        for x, s in ((2.32, .30), (1.95, .15), (1.7, .13), (1.45, .12), (1.2, .11)):
            y = q * (.40 if x > 2 else .47); ne.tube([(x, y, -.16), (x + .01, y, -.16 - s * .5), (x - .03, y * .97, -.18 - s)], [.075 * (1.2 if s > .2 else .8), .05, .008], np.array(CREAM) * 1.5 * L, 7)
        for x, s in ((2.05, .2), (1.65, .11), (1.35, .1)):
            p = J((x, q * .33, -.46)); ne.tube([p, (p[0] + .02, p[1], p[2] + s)], [.055, .008], np.array(CREAM) * 1.5 * L, 7)
    if jaw > .2:
        T = catmull([J((.4, 0, -.38)), J((1.2, 0, -.34)), J((1.9, .05, -.26)), J((2.25, .1, -.36))], 7); sh.tube(T, .19 * np.sin(np.linspace(.9, 2.9, len(T))) + .02, np.array((1, .16, .2)) * 1.1 * L, 10)
    # Mane, sweeping back, and a small beard.
    back = norm(np.array(pose.get('wind', (-1, 0, .1)), float))
    for ringi, (x, n, ln, r) in enumerate(((-.25, 11, 1.35, .82), (-.75, 13, 1.75, .78), (-1.25, 11, 1.9, .7))):
        for i in range(n):
            t = math.radians(-125 + 250 * (i + .5 * (ringi % 2)) / (n - 1)); d = np.array((0, math.sin(t), math.cos(t)))
            lock(sh, ne, np.array((x, 0, 0)) + d * r * (.92, .92, .92)[ringi], d * .8 + back * .6, back + d * .18 + np.array((0, 0, rnd.uniform(-.1, .25))), ln * rnd.uniform(.8, 1.2), .17, (GOLD, AMBER, HOT)[ringi], L, d * rnd.choice((-1, 1)))
    for i in range(5): p = np.array(J((1.9 - .16 * abs(i - 2), (i - 2) * .13, -.78))); lock(sh, ne, p, (-.1, 0, -1), back + np.array((0, 0, -.5)), .75 - .12 * abs(i - 2), .1, GOLD, L)
    R, t = np.array(M4.to_3x3()), np.array(M4.translation)
    for b in (sh, ne, ink): b.v = [(v * k) @ R.T + t for v in b.v]
    return sh, ne, ink

def dragon(name, col, M, spine, R=2.6, k=3.5, bright=1., pulses=(), side=None, up0=(0, 0, 1), head_dir=None, head_up=None, pose=None, legs=True, seed=1, toward=(0, 0, 0)):
    """`side` fixes the body sideways direction (used when it lies flat in its sign)."""
    P, S = resample(catmull(spine), .5); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); f = S / S[-1]
    U = np.zeros_like(P); u = norm(np.array(up0, float))
    for i in range(n):
        if side is not None: u = norm(np.cross(np.array(side, float), T[i])) * (1 if side is not None else 1)
        else: u = u - T[i] * u.dot(T[i]); w = np.array((0, 0, 1.)) + np.array(toward); w = w - T[i] * T[i].dot(w); u = norm(norm(u) + .035 * w)
        U[i] = u
    W = np.cross(T, U)
    r = R * np.interp(f, [0, .05, .25, .6, .9, 1], [.72, .74, 1, .95, .42, .10])
    lum = bright * (np.ones(n) + sum((a * np.exp(-((f - c) / w) ** 2) for c, w, a in pulses), np.zeros(n))); sh, ne = Buf(), Buf()
    sides = 28; a = np.arange(sides) * 2 * math.pi / sides
    skin = lambda i, t, h=1.: P[i] + r[i] * h * (math.cos(t) * U[i] + math.sin(t) * W[i])
    V = np.concatenate([[skin(i, t) for t in a] for i in range(n)]); belly = np.clip(-np.cos(a) - .55, 0, 1) * 1.6
    C = np.concatenate([lum[i] * .38 * (np.array(RED) + belly[:, None] * np.array((.1, .22, .03))) for i in range(n)])
    sh.add(V, [(i * sides + q, (i + 1) * sides + q, (i + 1) * sides + (q + 1) % sides, i * sides + (q + 1) % sides) for i in range(n - 1) for q in range(sides)], C)
    # Scales: rows of scalloped tubes over the back, plates across the belly.
    at, row = 2., 0
    while at < S[-1] - 1.5:
        i = int(np.searchsorted(S, at)); rr = r[i]; N = 7; off = .5 * (row % 2); pts = []
        for q in np.linspace(-N / 2, N / 2, N * 7 + 1):
            t = q / N * math.radians(236); sc = abs(math.sin((q + off) * math.pi)) ** .7; j = min(n - 1, max(0, int(i + sc * rr * .42 / .5)))
            x = min(n - 1, i + sc * rr * .42 / (S[1] - S[0])); j = int(x); g = x - j; jj = min(n - 1, j + 1); pts.append(skin(j, t, 1.02) * (1 - g) + skin(jj, t, 1.02) * g)
        ne.tube(pts, max(.028, .030 * rr), np.array(HOT if row % 2 else RED) * lum[i] * 3.4, 5)
        if row % 2 == 0: ne.tube([skin(i, t, 1.02) for t in np.linspace(math.radians(126), math.radians(234), 9)], .034 * rr, np.array(GOLD) * lum[i] * 2.4, 5)
        at += max(.45, .50 * rr); row += 1
    for t in (122, -122): ne.tube([skin(i, math.radians(t), 1.03) for i in range(4, n - 2, 2)], .045 * r[4:n - 2:2] + .01, np.array(GOLD)[None] * lum[4:n - 2:2, None] * 3.6, 6)
    # Flame crest along the spine.
    at = 3.
    while at < S[-1] - 3:
        i = int(np.searchsorted(S, at)); h = r[i] * (1.05 + .25 * math.sin(at * 1.7)) + .15; w = 1.05 * r[i] + .25; j = min(n - 1, int(np.searchsorted(S, at + w)))
        b0, b1 = skin(i, 0, .97), skin(j, 0, .97); tip = b1 + U[j] * h + T[j] * h * .75
        c0, c1 = b0 + U[i] * h * .75 + T[i] * w * .15, b1 + U[j] * h * .22 + T[j] * .02
        q = np.linspace(0, 1, 9)[:, None]; e0 = (1 - q) ** 2 * b0 + 2 * q * (1 - q) * c0 + q ** 2 * tip; e1 = (1 - q) ** 2 * tip + 2 * q * (1 - q) * c1 + q ** 2 * b1
        ne.tube(np.vstack([e0, e1[1:]]), .040 * r[i] + .012, np.array(GOLD) * lum[i] * 3.6, 5)
        sh.add(np.vstack([e0, e1[::-1]]), [(m, m + 1, m + 10, m + 9) for m in range(8)], np.array(AMBER) * lum[i] * .45); at += w * .98
    rnd = random.Random(seed)
    for i in range(9):   # tail flame
        t = 2 * math.pi * i / 9; d = math.cos(t) * U[-1] + math.sin(t) * W[-1]; lock(sh, ne, P[-1 - i % 3], T[-1] + d * .8, T[-1] + d * (.05 + .3 * (i % 2)), R * (2.4 + .9 * rnd.random()), R * .20, (GOLD, AMBER, HOT)[i % 3], lum[-1], d)
    if legs:
        for fr, reach in ((.17, 1.), (.52, -.75)) if legs is True else legs:
            i = int(fr * n)
            for q in (1, -1) if side is None else (1,):
                F, D, O = -T[i] * reach, -U[i], W[i] * q; hip = P[i] + O * r[i] * .75 + D * r[i] * .35
                knee = hip + R * (O * 1.0 + D * .85 - F * .7); ank = knee + R * (O * .15 + D * .55 + F * 1.7); X = catmull([hip, knee, ank], 8)
                rr = R * np.interp(np.linspace(0, 1, len(X)), [0, .25, .55, 1], [.62, .56, .36, .25]); sh.tube(X, rr, np.array(RED) * lum[i] * .6, 14)
                for z in range(2, len(X) - 1, 2):
                    tt = norm(X[z + 1] - X[z - 1]); e1 = norm(np.cross(tt, O + .01)); e2 = np.cross(tt, e1); ne.tube([X[z] + rr[z] * 1.03 * (math.cos(g) * e1 + math.sin(g) * e2) for g in np.linspace(0, 2 * math.pi, 14, endpoint=False)], .034 * R, np.array(HOT) * lum[i] * 3, 5, True)
                lock(sh, ne, knee, -F + O * .3, -F - D * .5, R * 1.5, R * .2, GOLD, lum[i]); sh.ball(ank, R * .34, np.array(RED) * lum[i] * .6)
                for g in (-34, 0, 34, 160):
                    d = norm(F * math.cos(math.radians(g)) + O * math.sin(math.radians(g)) + D * .15); m1 = ank + d * R * .62 - D * R * .12; tip = ank + d * R * 1.05 + D * R * .28
                    sh.tube([ank, m1], [R * .19, R * .15], np.array(RED) * lum[i] * .7, 9); ne.tube(catmull([m1, m1 + d * R * .22, tip], 4), np.linspace(R * .12, R * .01, 9), np.array(CREAM) * lum[i] * 1.8, 7)
    hd = norm(np.array(head_dir, float)) if head_dir is not None else -T[0]; hu = np.array(head_up, float) if head_up is not None else U[0]; hu = norm(hu - hd * hu.dot(hd)); hw = np.cross(hu, hd)
    H = Matrix([[hd[c], hw[c], hu[c], P[0][c] + hd[c] * k * .6] for c in range(3)] + [[0, 0, 0, 1]])
    hs, hn, hi = head(H, k, pose or {}, lum[0], seed + 2)
    out = [sh.object(name + ' body', col, M['shell']), ne.object(name + ' tubes', col, M['neon']), hs.object(name + ' head', col, M['shell']), hn.object(name + ' face', col, M['neon']), hi.object(name + ' pupils', col, M['ink'])]
    return dict(objects=out, P=P, S=S, f=f, lum=lum, r=r, H=H)
