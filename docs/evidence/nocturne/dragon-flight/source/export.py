"""The concept's dragon on a straight spine (head at 0 facing +X, tail along -X), as raw arrays the page can bend."""
import sys, json, struct
sys.path.insert(0, '/home/jonee/Work/echojs/docs/evidence/nocturne/dragon/source'); sys.dont_write_bytecode = True
import bpy, numpy as np, dragon
from dragon import catmull, resample
bpy.ops.wm.read_factory_settings(use_empty=True); COL = bpy.context.scene.collection; M = dragon.materials()
coil = [(a + 11, b, c) for a, b, c in [(32, 0, 43), (38.5, 0, 41.5), (41, 0, 35), (36, 0, 29.5), (28, 0, 28.5), (19.5, 0, 31), (14.6, 0, 40), (15.5, 0, 53), (23, 0, 62), (34, 0, 63.5), (43.5, 0, 57), (46.6, 0, 44), (45.6, 0, 29), (38, 0, 19.6), (26, 0, 17.6), (16, 0, 20.5)]]
P, S = resample(catmull(coil), .5); L = float(S[-1]); print('LENGTH', L)
W = [(2.45, .52, .02), (2.55, .95, .28), (1.9, 1.45, .62), (.9, 1.7, .36), (-.2, 1.95, .8), (-1.5, 1.85, .55)]
d = dragon.dragon('dragon', COL, M, [(-L * i / 8, 0, 0) for i in range(9)], R=2.35, k=3.7, bright=1., head_dir=(1, 0, 0), head_up=(0, 0, 1), pose=dict(jaw=20, eye='open', look=(.1, 0, 0), wind=(-1, 0, .12), whisker=W), legs=((.13, 1.), (.5, -.7)))
out = {}
for o in d['objects']:
    kind = 'shell' if 'body' in o.name or 'head' in o.name else 'neon'; share = {'dragon body': .5, 'dragon tubes': .45, 'dragon head': .3, 'dragon face': .5}.get(o.name)
    if share: m = o.modifiers.new('s', 'DECIMATE'); m.ratio = share
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m.calc_loop_triangles(); n = len(m.vertices)
    co, no, c = np.empty(n * 3), np.empty(n * 3), np.empty(n * 4); m.vertices.foreach_get('co', co); m.vertex_normals.foreach_get('vector', no); m.attributes['tint'].data.foreach_get('color', c)
    t = np.empty(len(m.loop_triangles) * 3, 'i'); m.loop_triangles.foreach_get('vertices', t); print(o.name, n, len(t) // 3)
    out.setdefault(kind, []).append((np.hstack([co.reshape(-1, 3), no.reshape(-1, 3), c.reshape(-1, 4)[:, :3]]), t))
blob = b''; head = dict(length=L, coil=[list(p) for p in P[::2]], parts={})
for kind, parts in out.items():
    v = np.concatenate([p[0] for p in parts]).astype('<f4'); k = np.cumsum([0] + [len(p[0]) for p in parts[:-1]]); t = np.concatenate([p[1] + a for p, a in zip(parts, k)]).astype('<u4')
    head['parts'][kind] = dict(at=len(blob), vertices=len(v), index=len(blob) + v.nbytes, count=len(t)); blob += v.tobytes() + t.tobytes()
h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); open(sys.argv[-1], 'wb').write(struct.pack('<I', len(h)) + h + blob)
