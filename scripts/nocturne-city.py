"""Packs the approved Nocturne city concept for the live landscape.

    blender -b --factory-startup -P scripts/nocturne-city.py     public/models/nocturne-city/city.glb

The city itself is built by the concept source in docs/evidence/nocturne, so both stay the same city.
This script only keeps what can be seen from the roof (or in its wet reflection) and writes it small.
Meshes are Y-up metres; positions are 16-bit and share one scale per mesh. Custom attributes:
  facades  _CELL (bay, floor height, lit share), _SEED, _ACCENT rgb, _INFO (top/100 m, far 0-1, bars 0/1, tower number)
  neon, dragon, shell  _TINT (rgb / 4, position along the shape 0-1), _GROUP (index into extras.groups)
  screens  _SCREEN 0-4;  trains  _TRACK (metres along the line, height 0-1, line 0/1)
"""
import json, math, os, struct, sys

import numpy as np

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONCEPT = os.path.join(REPO, 'docs/evidence/nocturne/dragon/source')
OUT = os.path.join(REPO, 'public/models/nocturne-city')
EYE, SWAY = np.array((0, 0, 3.6)), 2.5  # where the camera stands on the roof, and how far it may move
ROOF_EDGE = 23.7
SIGN_FONT = os.path.join(REPO, 'src/scenes/neon-city/signs.woff2')
# Two of the concept's tower signs, in Japanese at the owner's request: Nocturne by its Japanese word and Lain by sound, which
# also means "rain". BIDU SOFTWORKS keeps its letters. After changing a character, run scripts/nocturne-signs.py first; its font shapes them.
SIGNS = (
    ("text('NOCTURNE', (SX, F - 2.2, SZ - SH / 2 - 3.6), 4.0,", "text('夜想曲', (SX, F - 2.2, SZ - SH / 2 - 4.), 5.2,"),
    ("enumerate('LAIN'): text(ch, (LX, LY - 1.1, LZ + 9.6 - i * 6.4), 7.4,", "enumerate('レイン'): text(ch, (LX, LY - 1.1, LZ + 8.6 - i * 8.6), 5.9,"),
    ("c.size = size;", "c.size = size; c.font = sign_font() if body[0] > 'z' else c.font;"),
    ("c.offset = bold * size;", "c.offset = 0. if body[0] > 'z' else bold * size;"),
)


def build_city():
    import bpy
    source = open(f'{CONCEPT}/city_music.py').read().split('# ---- render')[0]
    for old, new in (*SIGNS, ('models/nocturne/figure.glb', 'models/nocturne-city/figure.glb')):  # the figure has moved
        assert source.count(old) == 1, old
        source = source.replace(old, new)
    sys.argv = ['city', '--', 'train', '64', '1']
    scope = {'__file__': f'{CONCEPT}/city_music.py', '__name__': 'city'}
    scope['sign_font'] = lambda: bpy.data.fonts.load(SIGN_FONT, check_existing=True)
    exec(compile(source, 'city_music.py', 'exec'), scope)
    return scope


def read_mesh(o, names=()):
    """World-space triangles of one object: corner positions, vertex normals and the named attributes, all per corner."""
    m = o.data
    m.calc_loop_triangles()
    tris, loops = np.empty(len(m.loop_triangles) * 3, 'i'), np.empty(len(m.loop_triangles) * 3, 'i')
    m.loop_triangles.foreach_get('vertices', tris)
    m.loop_triangles.foreach_get('loops', loops)
    co, no = np.empty(len(m.vertices) * 3), np.empty(len(m.vertices) * 3)
    m.vertices.foreach_get('co', co)
    m.vertex_normals.foreach_get('vector', no)
    M = np.array(o.matrix_world)
    co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    no = no.reshape(-1, 3) @ np.linalg.inv(M[:3, :3])
    out = dict(position=co[tris], normal=(no / np.maximum(np.linalg.norm(no, axis=1, keepdims=True), 1e-9))[tris])
    for name in names:
        if name == 'uv':
            a = np.empty(len(m.loops) * 2); m.uv_layers['UVMap'].data.foreach_get('uv', a); out['uv'] = a.reshape(-1, 2)[loops]
            continue
        a = m.attributes[name]
        key, width = {'FLOAT': ('value', 1), 'FLOAT_VECTOR': ('vector', 3), 'FLOAT_COLOR': ('color', 4)}[a.data_type]
        v = np.empty(len(a.data) * width); a.data.foreach_get(key, v); out[name] = v.reshape(-1, width)[tris]
    return out


def components(P):
    """A number per triangle, equal for triangles that touch."""
    _, v = np.unique(np.rint(P * 1000).astype('i8'), axis=0, return_inverse=True)
    T = v.reshape(-1, 3); label = np.arange(v.max() + 1)
    while True:
        low = label[T].min(1); new = label.copy()
        for k in range(3): np.minimum.at(new, T[:, k], low)
        new = new[new]
        if (new == label).all(): return np.unique(label[T[:, 0]], return_inverse=True)[1]
        label = new


def face_outwards(m, sheets):
    """Turns shapes that were built inside out, and flat one-sided pieces that face away, so back faces can be dropped."""
    A = m['position'].reshape(-1, 3, 3); part = components(m['position']); n = part.max() + 1
    middle = np.stack([np.bincount(part, A.mean(1)[:, k], n) for k in range(3)], 1) / np.bincount(part, minlength=n)[:, None]
    B = A - middle[part][:, None]
    inside_out = np.bincount(part, (B[:, 0] * np.cross(B[:, 1], B[:, 2])).sum(1), n)[part] < 0
    area = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); whole = np.bincount(part, np.linalg.norm(area, axis=1), n)
    facing = np.stack([np.bincount(part, area[:, k], n) for k in range(3)], 1)  # near zero for a closed shape
    flat = sheets & (np.linalg.norm(facing, axis=1) > .3 * whole); away = (facing * (EYE - middle)).sum(1) < 0
    inside_out = np.where(flat[part], away[part], inside_out)
    for v in m.values(): q = v.reshape(len(A), 3, -1); q[inside_out] = q[inside_out][:, ::-1]
    q = m['normal'].reshape(-1, 3, 3); q[inside_out] *= -1
    return int(inside_out.sum())


def join(parts): return {k: np.concatenate([p[k] for p in parts]) for k in parts[0]}


def seen(P, two_sided=False):
    """Triangles that face the camera or its reflection anywhere it may move, and rise above the sight line over the roof's edge."""
    A = P.reshape(-1, 3, 3)
    n = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0])
    size = np.linalg.norm(n, axis=1)
    n = n / np.maximum(size, 1e-12)[:, None]
    faces = np.zeros(len(A), bool)
    for eye in (EYE, EYE * (1, 1, -1)): faces |= ((eye - A[:, 0]) * n).sum(1) + SWAY * np.abs(n).sum(1) > 0
    top = EYE[2] + SWAY
    line = top - top / (ROOF_EDGE - SWAY) * np.maximum(A[..., 1] - SWAY, 0)
    line = np.where(A[..., 1] < ROOF_EDGE + 1, -1, line)
    return (faces | two_sided) & (size > 1e-9) & (A[..., 2] > line).any(1)


def uncovered(trim, everything):
    """Trim pieces with at least one point in sight of the camera or its reflection; the rest stand behind other towers."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    P = np.concatenate([p for kind, p, _ in everything if kind in ('facade', 'trim')])
    tree = BVHTree.FromPolygons(P.tolist(), np.arange(len(P)).reshape(-1, 3).tolist(), all_triangles=True)
    s = SWAY; eyes = [Vector(EYE * (1, 1, m) + d) for m in (1, -1) for d in ((0, 0, 0), (s, 0, s), (-s, 0, s), (s, 0, -s), (-s, 0, -s), (s, s, 0), (-s, s, 0), (s / 2, s / 2, -.6), (-s / 2, s / 2, .6), (s / 2, 0, s / 2), (-s / 2, 0, -s / 2), (0, s, 0), (0, -s, 0))]
    part = components(trim); order = np.argsort(part, kind='stable'); edges = np.r_[0, np.cumsum(np.bincount(part))]; keep = np.zeros(len(part), bool)
    A = trim.reshape(-1, 3, 3)
    for a, b in zip(edges, edges[1:]):
        t = order[a:b]; points = np.concatenate([A[t].mean(1), np.unique(A[t].reshape(-1, 3), axis=0)])
        if len(points) > 60: points = points[::len(points) // 60 + 1]
        big = A[t][np.linalg.norm(np.ptp(A[t], axis=1), axis=1) > 10]  # tall fins may show only between two roofs
        if len(big): f = np.linspace(.04, .96, 24)[:, None, None, None]; points = np.concatenate([points, (big * (1 - f) + np.roll(big, 1, 1) * f).reshape(-1, 3)])
        for q in points.tolist():
            q = Vector(q)
            for eye in eyes:
                way = eye - q; far = way.length; way /= far
                if tree.ray_cast(q + way * .06, way, far)[0] is None: keep[t] = True; break
            if keep[t[0]]: break
    return keep


def slimmer(o, share):
    """The sign's dragon is about 25 m tall and 160 m away, so it needs far fewer triangles than the concept's."""
    import bpy
    d = o.modifiers.new('slim', 'DECIMATE'); d.ratio = share
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear(); o.data = m


class Glb:
    def __init__(g):
        g.bin = bytearray(); g.views, g.accessors, g.meshes, g.nodes, g.materials = [], [], [], [], []

    def view(g, data, target, stride=None):
        g.bin += b'\0' * (-len(g.bin) % 4)
        g.views.append(dict(buffer=0, byteOffset=len(g.bin), byteLength=len(data), target=target, **({'byteStride': stride} if stride else {})))
        g.bin += data
        return len(g.views) - 1

    def accessor(g, view, kind, count, width, offset=0, normalized=False, **bounds):
        g.accessors.append(dict(bufferView=view, componentType=kind, count=count, type=('SCALAR', 'VEC2', 'VEC3', 'VEC4')[width - 1],
                                **({'byteOffset': offset} if offset else {}), **({'normalized': True} if normalized else {}), **bounds))
        return len(g.accessors) - 1

    def mesh(g, name, position, material, packed=True, group=None, extras=None, **attributes):
        """attributes: NAME=(array per corner, 'f4' | 'u2' | 'i1'); the last two are stored normalized."""
        P = np.stack([position[:, 0], position[:, 2], -position[:, 1]], 1)
        low, scale = np.zeros(3), 1.
        if packed:
            low = P.min(0); scale = float((P.max(0) - low).max())
            P = np.rint((P - low) / scale * 65535).astype('u2')
        else: P = P.astype('f4')
        G = np.zeros(len(P), 'u1') if group is None else group.astype('u1')
        columns = [P, G[:, None]]
        ready = {}
        for key, (a, kind) in attributes.items():
            a = np.asarray(a, float).reshape(len(P), -1)
            if kind == 'u2': assert a.min() >= -1e-6 and a.max() <= 1 + 1e-6, (name, key, a.min(), a.max()); a = np.rint(a.clip(0, 1) * 65535).astype('u2')
            elif kind == 'i1': a = np.rint(a.clip(-1, 1) * 127).astype('i1')
            else: a = a.astype('f4')
            ready[key] = a; columns.append(a)
        rows = np.concatenate([np.ascontiguousarray(c).view('u1').reshape(len(P), -1) for c in columns], 1)
        keys = np.ascontiguousarray(rows).view(np.dtype((np.void, rows.shape[1]))).ravel()
        _, first, index = np.unique(keys, return_index=True, return_inverse=True)
        order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order))
        keep, index = first[order], rank[index.ravel()]
        T = index.reshape(-1, 3)
        T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]  # slivers that vanish at 16 bits
        start, count = len(g.bin), len(keep)
        P = P[keep]
        bounds = dict(min=P.min(0).tolist(), max=P.max(0).tolist())
        if packed:
            block = np.zeros((count, 8), 'u1'); block[:, :6] = np.ascontiguousarray(P).view('u1').reshape(count, 6); block[:, 6] = G[keep]
            v = g.view(block.tobytes(), 34962, 8)
            A = dict(POSITION=g.accessor(v, 5123, count, 3, normalized=True, **bounds))
            if group is not None: A['_GROUP'] = g.accessor(v, 5121, count, 1, 6)
        else: A = dict(POSITION=g.accessor(g.view(P.tobytes(), 34962), 5126, count, 3, **bounds))
        for key, a in ready.items():
            a = a[keep]; width = a.shape[1]
            if a.dtype == 'i1': a = np.concatenate([a, np.zeros((count, 4 - width), 'i1')], 1)
            kind = {'float32': 5126, 'uint16': 5123, 'int8': 5120}[a.dtype.name]
            A[key] = g.accessor(g.view(a.tobytes(), 34962, 4 if kind == 5120 else None), kind, count, width, normalized=kind != 5126)
        short = count <= 65535
        i = g.accessor(g.view(T.astype('u2' if short else 'u4').tobytes(), 34963), 5123 if short else 5125, T.size, 1)
        g.materials.append(dict(name=material))
        g.meshes.append(dict(name=name, primitives=[dict(attributes=A, indices=i, material=len(g.materials) - 1)], **({'extras': extras} if extras else {})))
        g.nodes.append(dict(name=name, mesh=len(g.meshes) - 1, **(dict(translation=low.tolist(), scale=[scale] * 3) if packed else {}), **({'extras': extras} if extras else {})))
        print(f'MESH {name}: {len(T)} triangles, {count} vertices, {(len(g.bin) - start) / 1024:.0f} KB', extras or '')

    def save(g, path, generator='scripts/nocturne-city.py'):
        g.bin += b'\0' * (-len(g.bin) % 4)
        j = json.dumps(dict(asset=dict(version='2.0', generator=generator), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'],
                            scene=0, scenes=[dict(nodes=list(range(len(g.nodes))))], nodes=g.nodes, meshes=g.meshes, materials=g.materials,
                            accessors=g.accessors, bufferViews=g.views, buffers=[dict(byteLength=len(g.bin))]), separators=(',', ':')).encode()
        j += b' ' * (-len(j) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(g.bin)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(g.bin), b'BIN\0') + g.bin)
        print('SAVED', path, os.path.getsize(path))


def facade_facts(groups, info):
    """What comp.py knows about each tower: its accent colour, height, distance and whether it shows melody bars."""
    cyan, violet, pink, blue, mint = ((.10, .85, 1.25), (.62, .28, 1.6), (1.3, .20, .95), (.22, .45, 1.6), (.12, 1.1, .75))
    own = dict(HERO=cyan, T0=blue, T1=violet, T2=cyan, T3=violet, T4=pink, T5=pink, T6=pink, T7=violet, T8=cyan, T9=mint, T10=pink, T11=blue)
    towers = sorted({n.rstrip('ab') for n in groups})
    facts = {}
    for n in groups:
        if info.get(n, {}).get('kind') != 'win': continue
        b = n.rstrip('ab')
        accent = blue if n == 'FAR' else own.get(b) or (cyan, violet, pink)[int(b[1:]) % 3]
        t = min(1, max(0, (info[n]['y'] - 150) / 270))
        far = 1. if n == 'FAR' else t * t * (3 - 2 * t)
        facts[n] = accent, (min(info[n]['top'], 150) / 100, far, float(b in ('HERO', 'T0', 'T1', 'T6', 'T7', 'T10', 'T3')), towers.index(b))
    return facts


def check_culling(everything):
    """Looks at the full city from several spots and reports any ray whose first hit was thrown away."""
    from mathutils.bvhtree import BVHTree
    P = np.concatenate([p for _, p, _ in everything]); keep = np.concatenate([k for _, _, k in everything])
    names = np.concatenate([np.full(len(k), i) for i, (_, _, k) in enumerate(everything)])
    tree = BVHTree.FromPolygons(P.tolist(), np.arange(len(P)).reshape(-1, 3).tolist(), all_triangles=True)
    inside = [n for n, _, _ in everything].index('dark'); rng = np.random.default_rng(1); misses, rays = {}, 0
    for k in range(60000):
        eye = EYE + rng.uniform(-SWAY, SWAY, 3)
        if k % 3 == 0: eye[2] *= -1
        aim = np.array((rng.uniform(-1.2, 1.2), 1, rng.uniform(-.3, .8)))
        if k % 2: aim = np.array((41 + rng.uniform(-14, 14), 157, 53 + rng.uniform(-18, 18))) - eye  # the sign
        if eye[2] < 0: # the reflection only sees what lies above the roof plane
            if aim[2] <= 0: continue
            eye = eye - aim * (eye[2] / aim[2]) * 1.0001
            if not (-40 < eye[0] < 40 and eye[1] < ROOF_EDGE): continue
        elif aim[2] < 0:
            cross = eye - aim * (eye[2] / aim[2])
            if -40 < cross[0] < 40 and cross[1] < ROOF_EDGE - .3: continue  # looking at the roof itself
        _, normal, hit, _ = tree.ray_cast(eye.tolist(), aim.tolist()); rays += 1
        if hit is not None and names[hit] == inside and normal.dot(aim.tolist()) > 0: continue  # began inside a roof prop
        if hit is not None and not keep[hit]: n = everything[names[hit]][0]; misses[n] = misses.get(n, 0) + 1
    print('CULLING', rays, 'rays; first hits on dropped triangles:', misses)


def export():
    import bpy
    c = build_city()
    bpy.context.view_layer.update()
    for o in c['D']['objects']:
        if o: slimmer(o, .30 if 'body' in o.name or 'head' in o.name else .42)
    groups = c['GROUPS']; facts = facade_facts(groups, c['INFO']); mats = {k: [] for k in ('facade', 'trim', 'dark', 'neon', 'dragon', 'shell', 'screen', 'train')}
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.data.materials: continue
        kind = o.data.materials[0].name.split('.')[0]
        if kind == 'facade':
            m = read_mesh(o, ('uv', 'cell', 'seed')); accent, info = facts[o.name]; n = len(m['position'])
            m['accent'], m['info'] = np.tile(accent, (n, 1)), np.tile(info, (n, 1))
        elif kind in ('neon', 'shell'):
            m = read_mesh(o, ('tint', 'gid', 'p')); name = groups[round(float(m['gid'][0, 0]))]
            if kind == 'neon' and name in ('DRAGON', 'ZZZ'): kind = 'dragon'
            m['name'] = np.full(len(m['position']), name)
        elif kind == 'screen': m = read_mesh(o, ('uv',)); m['screen'] = np.full(len(m['position']), int(o.name[3:]))
        elif kind == 'train':
            m = read_mesh(o, ('ts',)); line = int(m['ts'][0, 1] > 5); m['track'] = np.stack([(m['ts'][:, 1] - 10 * line) * 100, m['ts'][:, 2], np.full(len(m['ts']), line)], 1)
        elif kind in ('trim', 'dark'): m = read_mesh(o)
        else: continue
        mats[kind].append(m)
    city, everything = {}, []
    for kind, parts in mats.items():
        m = join(parts); turned = face_outwards(m, kind == 'shell') if kind in ('trim', 'dark', 'neon', 'dragon', 'shell') else 0
        k = seen(m['position'], kind in ('train', 'screen')); everything.append((kind, m['position'], k))
        city[kind] = m; print(f'CULL {kind}: {len(k)} -> {k.sum()} triangles, {turned} turned')
    i = [kind for kind, _, _ in everything].index('trim'); P, k = everything[i][1:]; k[np.nonzero(k)[0][~uncovered(P[np.repeat(k, 3)], everything)]] = False
    print('CULL trim behind towers ->', k.sum())
    for kind, _, k in everything: city[kind] = {a: v[np.repeat(k, 3)] for a, v in city[kind].items()}
    check_culling(everything)
    g = Glb()
    m = city['facade']; T = m['position'].reshape(-1, 3, 3); n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n = np.repeat(n / np.linalg.norm(n, axis=1)[:, None], 3, 0)
    up = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
    g.mesh('facades', m['position'], 'facade', packed=False, NORMAL=(up(n), 'f4'), TEXCOORD_0=(m['uv'], 'f4'), _CELL=(m['cell'], 'f4'), _SEED=(m['seed'], 'f4'), _ACCENT=(m['accent'], 'f4'), _INFO=(m['info'], 'f4'))
    g.mesh('trim', city['trim']['position'], 'trim'); g.mesh('props', city['dark']['position'], 'dark')
    for kind, name, material in (('neon', 'neon', 'neon'), ('dragon', 'dragon', 'neon'), ('shell', 'shell', 'shell')):
        m = city[kind]; used = [n for n in groups if n in set(m['name'])]
        extra = dict(NORMAL=(up(m['normal']), 'i1')) if kind == 'shell' else {}
        g.mesh(name, m['position'], material, group=np.array([used.index(n) for n in m['name']]), extras=dict(groups=used), _TINT=(np.concatenate([m['tint'][:, :3] / 4, m['p']], 1), 'u2'), **extra)
    m = city['screen']; g.mesh('screens', m['position'], 'screen', packed=False, TEXCOORD_0=(m['uv'], 'f4'), _SCREEN=(m['screen'], 'f4'))
    m = city['train']; g.mesh('trains', m['position'], 'train', packed=False, _TRACK=(m['track'], 'f4'))
    g.save(f'{OUT}/city.glb')


if __name__ == '__main__':  # nocturne-dragon.py borrows the writer
    os.makedirs(OUT, exist_ok=True)
    export()
