# Breaks up the slabs of Crimson Horizon's valley floor and bakes its stone texture.
# scripts/crimson-slabs.ts writes the shapes first and says how to run this.
#   ... -- <work folder> <part> <parts>     sculpts every <parts>th slab
#   ... -- <work folder> join <output>      joins the parts into slabs.bin and bakes stone.jpg (needs ImageMagick)
import bpy, json, numpy as np, os, struct, subprocess, sys
from mathutils.kdtree import KDTree
ARGS = sys.argv[sys.argv.index('--') + 1:]; WORK = ARGS[0]
FACES, VOXEL = 1300, .145

def near(p, q):
    """The nearest q for every p: its index and distance."""
    q = np.c_[q, np.zeros(len(q))] if q.shape[1] == 2 else q; p = np.c_[p, np.zeros(len(p))] if p.shape[1] == 2 else p
    tree = KDTree(len(q))
    for i, v in enumerate(q.tolist()): tree.insert(v, i)
    tree.balance(); a = np.array([tree.find(v)[1:] for v in p.tolist()]); return a[:, 0].astype(int), a[:, 1]

def broken(p, rng, size, lift, tilt, lo, hi):
    """Offsets that leave flat faces meeting in sharp creases."""
    n = max(8, int(np.prod((hi - lo) / size) * 1.1)); q = rng.uniform(lo, hi, (n, 3)); i, _ = near(p * [1, 1, 1.35], q * [1, 1, 1.35])
    t = rng.normal(0, tilt, (n, 3)); return rng.uniform(-lift, lift, n)[i] + ((p - q[i]) * t[i]).sum(1)

def sculpt(c, scene, layer):
    rng = np.random.default_rng(1000 + c['i']); n = len(c['outline']); rings = c['rings']
    b = np.array(c['position'], float).reshape(-1, 3); b = np.c_[b[:, 0], -b[:, 2], b[:, 1]]  # z up
    line = np.array(c['outline'], float); line = np.c_[line[:, 0], -line[:, 1]]; t = np.linspace(0, 1, 10, endpoint=False)[None, :, None]
    rim_line = (line[:, None] * (1 - t) + np.roll(line, -1, 0)[:, None] * t).reshape(-1, 2)
    base = bpy.data.meshes.new('base'); base.from_pydata(b.tolist(), [], np.array(c['index']).reshape(-1, 3).tolist()); base.validate()
    ob = bpy.data.objects.new(f"slab_{c['i']:03d}", base); scene.collection.objects.link(ob)
    r = ob.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = VOXEL
    layer.update(); m = bpy.data.meshes.new_from_object(ob.evaluated_get(layer.depsgraph)); ob.modifiers.clear(); ob.data = m
    p = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', p); p = p.reshape(-1, 3); nr = np.empty(p.size); m.vertices.foreach_get('normal', nr); nr = nr.reshape(-1, 3)
    top = b[:n * rings]; i, _ = near(p[:, :2], top[::2, :2]); depth = top[::2][i, 2] - p[:, 2]; _, rim = near(p[:, :2], top[-n:, :2])
    k = np.clip(depth / c['thick'], 0, 1); side = np.clip((depth - .12) / .35, 0, 1); lo, hi = p.min(0) - .3, p.max(0) + .3
    # Ledges: each bed of rock stands out or sits back by its own amount.
    cut = np.sort(rng.uniform(0, 1, 7)); step = rng.uniform(-.34, .22, 9)[np.searchsorted(cut, k + .05 * np.sin(p[:, 0] * .9 + c['i']) + .04 * np.sin(p[:, 1] * 1.3))]
    flat = nr * [1, 1, .25]; flat /= np.linalg.norm(flat, axis=1)[:, None] + 1e-6
    p = p + flat * ((step * (1 - np.clip((k - .6) / .3, 0, 1)) + broken(p, rng, 1.5, .24, .225, lo, hi) + broken(p, rng, .55, .0525, .13, lo, hi)) * side)[:, None]
    # Blocks hanging from the underside, cut off flat.
    under = np.clip((k - .45) / .4, 0, 1) * np.clip((-nr[:, 2] + .1) / .5, 0, 1); q = rng.uniform(lo, hi, (max(10, int(c['radius'] ** 2 * 1.6)), 3))
    j, _ = near(p[:, :2], q[:, :2]); p[:, 2] -= under * (rng.random(len(q)) ** 2.2 * 1.9)[j]
    # Chips out of the upper edge.
    p[:, 2] -= np.clip(1 - rim / .55, 0, 1) * (1 - side) * np.clip(broken(p, rng, .7, .16, .09, lo, hi), 0, .3)
    m.vertices.foreach_set('co', p.ravel()); m.update()
    # The glowing line on the rim needs more points than the flat top it borders.
    group = ob.vertex_groups.new(name='rim'); weight = np.where((rim < .55) & (depth < .3), .15, 1.)
    for w in (.15, 1.): group.add(np.flatnonzero(weight == w).tolist(), w, 'REPLACE')
    d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, FACES / (len(m.polygons) * 2)); d.use_collapse_triangulate = True; d.vertex_group = 'rim'
    layer.update(); m = bpy.data.meshes.new_from_object(ob.evaluated_get(layer.depsgraph))
    m.shade_smooth(); m.set_sharp_from_angle(angle=1.); m.calc_loop_triangles()
    v = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    i, _ = near(v[:, :2], top[:, :2]); depth = top[i, 2] - v[:, 2]; _, rim = near(v[:, :2], rim_line); part = np.where(depth < .13, 0, np.clip(depth / c['thick'], .03, 1.25))
    L = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('loops', L); W = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', W)
    C = np.empty(len(m.loops) * 3); m.corner_normals.foreach_get('vector', C); C = C.reshape(-1, 3)[L]; w = W[L]
    # Corners that share a place and a direction become one vertex.
    corner = np.c_[np.round(v[w][:, [0, 2, 1]] * [1000, 1000, -1000]), np.round(C[:, [0, 2, 1]] * [127, 127, -127]), np.round(part[w] * 200), np.round(np.minimum(rim[w], 2.5) * 100)].astype(int)
    corner, index = np.unique(corner, axis=0, return_inverse=True)
    return corner, index.ravel()

def stone(out):
    """Seamless stone: red and green are its slope, blue its tone. A spectrum of noise wraps by itself, and the cracks measure distance around the edges."""
    N = 1024; rng = np.random.default_rng(7); fx = np.fft.fftfreq(N) * N; k = np.hypot(*np.meshgrid(fx, fx)); k[0, 0] = 1
    def noise(beta, lo=0, hi=1e9):
        a = np.where((k >= lo) & (k <= hi), k ** -beta, 0); a[0, 0] = 0; h = np.fft.ifft2(a * np.exp(2j * np.pi * rng.random((N, N)))).real; return h / h.std()
    def plates(count):
        s = N // count; gx, gy = np.meshgrid(np.arange(count), np.arange(count)); q = (np.stack([gx, gy], -1) + rng.random((count, count, 2))) * s; tone = rng.random((count, count))
        y, x = np.mgrid[:N, :N].astype(float); x = x + noise(1.6, 1, 60) * s * .09; y = y + noise(1.6, 1, 60) * s * .09
        cx, cy = np.floor(x / s).astype(int), np.floor(y / s).astype(int); a = np.full((N, N), 1e9); b = a.copy(); pick = np.zeros((N, N))
        for j in range(-2, 3):
            for i in range(-2, 3):
                X, Y = cx + i, cy + j; p = q[Y % count, X % count]; d = np.hypot(p[..., 0] + (X - X % count) * s - x, p[..., 1] + (Y - Y % count) * s - y); closer = d < a
                b = np.where(closer, a, np.minimum(b, d)); pick = np.where(closer, tone[Y % count, X % count], pick); a = np.where(closer, d, a)
        return (b - a) / s, pick
    e1, t1 = plates(7); e2, t2 = plates(26); worn = noise(1.9, 1, 200) * 2.2; worn = np.floor(worn) + np.clip((worn - np.floor(worn)) / .35, 0, 1)
    h = .34 * worn / 2.2 + .55 * (t1 - .5) + .22 * (t2 - .5) + .10 * noise(1.1, 20, 500) - .55 * np.exp(-(e1 / .05) ** 1.1) - .22 * np.exp(-(e2 / .10) ** 1.1) * (noise(1.5, 1, 8) > -.2)
    h = (h - h.mean()) / h.std(); low = np.fft.ifft2(np.fft.fft2(h) * np.exp(-(k / 22) ** 2)).real
    slope = lambda axis: np.clip(.5 + (np.roll(h, -1, axis) - np.roll(h, 1, axis)) * .55, 0, 1)
    tone = np.clip(.62 + .42 * (h - low), 0, 1) * 1.45 * (1 + .8 * (np.clip(.5 + h * .17, 0, 1) - .5))
    pixels = np.round(np.stack([slope(1), slope(0), np.clip(tone / 2, 0, 1)], -1) * 255).astype(np.uint8)
    # Row 0 is v = 0. Browsers flip pictures on the way to the card, so store it upside down.
    subprocess.run(['magick', '-size', f'{N}x{N}', '-depth', '8', 'rgb:-', '-flip', '-sampling-factor', '4:4:4', '-quality', '76', os.path.join(out, 'stone.jpg')], input=pixels.tobytes(), check=True)

if ARGS[1] == 'join':
    out = ARGS[2]; os.makedirs(out, exist_ok=True); table, vertices, indices, at, start = [], [], [], 0, 0
    parts = sorted(f for f in os.listdir(WORK) if f.startswith('part') and f.endswith('.npz'))
    slabs = sorted(((int(name[1:]), data[name], data['f' + name[1:]]) for data in (np.load(os.path.join(WORK, f)) for f in parts) for name in data.files if name[0] == 'v'), key=lambda s: s[0])
    cells = {c['i']: c for c in json.load(open(os.path.join(WORK, 'cells.json')))}
    for i, v, f in slabs:
        table.append([i, round(cells[i]['x'], 3), round(cells[i]['z'], 3), at, len(v), start, len(f)]); vertices.append(v); indices.append(f); at += len(v); start += len(f)
    v = np.concatenate(vertices); f = np.concatenate(indices); head = json.dumps(table, separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 4) % 4)
    # Position in millimetres, then normal, part (of 200) and metres to the rim (of 100), each group on its own so it compresses better.
    body = v[:, :3].astype('<i2').tobytes(); body += b'\0' * (-len(body) % 4); body += v[:, 3:6].astype('i1').tobytes() + v[:, 6:8].astype('u1').tobytes(); body += b'\0' * (-len(body) % 4)
    open(os.path.join(out, 'slabs.bin'), 'wb').write(struct.pack('<I', len(head)) + head + body + f.astype('<u2').tobytes())
    stone(out); print(len(table), 'slabs', len(v), 'vertices', len(f) // 3, 'triangles')
else:
    part, parts = int(ARGS[1]), int(ARGS[2]); scene = bpy.data.scenes.new('Crimson slabs'); layer = scene.view_layers[0]; done = {}
    for c in json.load(open(os.path.join(WORK, 'cells.json')))[part::parts]: done[f"v{c['i']}"], done[f"f{c['i']}"] = sculpt(c, scene, layer)
    np.savez(os.path.join(WORK, f'part{part}.npz'), **done); print(len(done) // 2, 'slabs in part', part)
