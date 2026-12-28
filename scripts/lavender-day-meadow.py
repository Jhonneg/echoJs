"""Bake the painted slope and export the swaying plants of the daytime Lavender Peaks from the Sunlit Pass study.

blender -b --factory-startup --python-exit-code 1 --python scripts/lavender-day-meadow.py -- [plate] [plants]

Writes public/models/lavender-day/meadow-slope.webp (the ground, its grass and everything beyond about eight metres, with alpha)
and meadow-plants.bin (instances and shapes, read by src/scenes/lavender-day/meadowGeometry.ts).
"""
import inspect, sys
from pathlib import Path
from struct import pack
sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'docs/evidence/lavender-peaks/sunlit-pass/source'))
import field as F
from layout import *

OUT = ROOT/'public/models/lavender-day'; OUT.mkdir(parents=True, exist_ok=True)
PAINTED, LIVE = 7.6, 13.      # lavender beyond PAINTED is in the painting; plants up to LIVE sway. Between them the two overlap.
PAD, TOP, WIDTH = .04, .46, 2240

def plate():
    import build as B
    whole = F.Field
    class Painted(whole):
        def __init__(m):
            super().__init__(); keep = (m.Y[m.own] > np.where(np.isin(m.own, m.own[np.isin(m.kind, (F.OAT, F.YARROW))]), LIVE, PAINTED)) | np.isin(m.kind, (F.GRASS, F.LEAF)) & (m.Y[m.own] > 3.4)
            t = m.tris.reshape(-1, 3); m.tris = t[keep[t[:, 0]]].ravel()
    F.Field = Painted; sc = B.build(False, ['field']); F.Field = whole
    r = sc.render; r.film_transparent = True; sc.camera.data.lens = 36/(1+2*PAD); r.resolution_x, r.resolution_y = WIDTH, round(WIDTH*9/16); r.resolution_percentage = 100
    r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 0, (TOP+PAD)/(1+2*PAD)
    s = r.image_settings; s.file_format = 'WEBP'; s.color_mode = 'RGBA'; s.quality = 82; r.filepath = str(OUT/'meadow-slope.webp'); bpy.ops.render.render(write_still=True, scene=sc.name)

# ------------------------------------------------------------ lighter flowers for the same places
def spike(detail, seed):
    # Stacked whorls of folded calyxes, two facets each, with a few open florets: the shape of field.py's lavender at a fraction of its size.
    g = np.random.default_rng(seed); S = F.Shape()
    n, most, R, size, wide, flowers = {1: (9, 6, .0092, .048, .0122, 5), 2: (8, 4, .0092, .052, .0140, 4), 3: (6, 3, .0085, .066, .0165, 2), 4: (5, 2, .0070, .082, .0190, 0)}[detail]
    lo = g.uniform(.585, .625); gap = np.r_[1.6, np.linspace(1.10, .66, n-2)]; levels = lo+np.r_[0, np.cumsum(gap)]/gap.sum()*(.960-lo)
    for k, z in enumerate(levels):
        s = k/(n-1); full = .80 if k == 0 else 1-.62*clamp((s-.15)/.85)**1.35; count = max(int(round(most*(.42+.58*full))), 2)
        # Spread around the half of the stem that faces the viewer.
        ring = np.linspace(math.pi*1.02, math.pi*1.98, count)+g.uniform(-.14, .14, count) if detail > 1 else np.arange(count)*math.tau/count*.72+math.pi*1.14+k*.3
        for a in ring[np.argsort(-np.sin(ring))]:
            o = clamp((.78-.44*s)+g.uniform(-.10, .10)); round_ = np.array([math.cos(a), math.sin(a), 0]); up = np.r_[round_[:2]*o, math.sqrt(1-min(o, .95)**2)]; c = round_*R*(.5+.5*full)+[0, 0, z-.012+g.uniform(-.004, .004)]
            lit = float(clamp(.50-.60*math.cos(a)+.20*s+g.uniform(-.09, .09))); e = F.unit(np.array([up[2], 0, -up[0]])+1e-6); q = size*(.50+.50*full)*g.uniform(.9, 1.1); w = wide*(.45+.55*full); front = np.array([0, -w*.8, 0])
            if detail == 1: S.add([c, c+up*q*.62-e*w, c+up*q*.62+front, c+up*q*.62+e*w, c+up*q], [.05, .28+.66*lit, .22+.62*lit, .08+.46*lit, min(.28+.78*lit, 1)], [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3])
            else: S.add([c, c+up*q*.6-e*w, c+up*q, c+up*q*.6+e*w], [.05, .20+.70*lit, .30+.70*lit, .10+.48*lit], [0, 1, 2, 0, 2, 3])
    for i in range(flowers):
        k = int((i+.5)/flowers*(n-1)); a = math.pi*(1.08+.84*g.random()); full = 1-.4*k/n; d = np.array([math.cos(a), math.sin(a), 0]); c = d*(R+size*.60*full)+np.array([0, -.004, levels[k]+size*g.uniform(.35, .70)]); r = {1: .0165, 2: .0145, 3: .0145}[detail]*g.uniform(.86, 1.10)
        if detail == 1: F.floret(S, c, d*.75+np.array([-.10, -.62, .34]), r, g, False)
        else: S.add([c+[-r, 0, .25*r], c+[-.45*r, 0, r], c+[.5*r, 0, .95*r], c+[r, 0, .1*r], c+[0, 0, -.9*r]], [1.75, 1.85, 1.72, 1.5, 1.45], [0, 1, 2, 0, 2, 3, 0, 3, 4])
    return S.done()

def live_field():
    # The same planting, seeds and all, with those lighter shapes and with bands of detail that suit them.
    source = inspect.getsource(F.Field)
    for a, b in [('[6.0, 13, 22]', '[3.8, 6.2, 8.8]'), ('((1, 4), (2, 4), (3, 3), (4, 1))', '((1, 4), (2, 5), (3, 5), (4, 4))'),
                 ('for j in range(6): shape, kind = flower(0, 100+j); k = np.arange(len(H)) % 6 == j; plant(shape, kind, rt[k], H[k, 3], H[k, 4], qq=np.full(k.sum(), .15))',
                  'for j in range(8): shape, kind = flower(0 if j < 4 else 1, 100+j); at = np.arange(len(H)); k = (at % 4 == j % 4) & ((at < 8) == (j < 4)); plant(shape, kind, rt[k], H[k, 3], H[k, 4], qq=np.full(k.sum(), .15))'),
                 ('strip((6, 4, 2, 1, 1)[d])', 'strip((6, 3, 2, 1, 1)[d])'), ('((0, 7, 4), (7, 16, 2), (16, 99, 1))', '((0, 6, 3), (6, 16, 1))'), ('strip(7), GRASS', 'strip(6), GRASS')]:
        assert source.count(a) == 1, a; source = source.replace(a, b)
    space = dict(vars(F)); space['rng'] = np.random.default_rng(47); space['lavender'] = lambda d, seed: F.lavender(0, seed) if d == 0 else spike(d, seed); exec(source, space); return space['Field']()

NAMES = {F.HEAD: 'lavender', F.GRASS: 'grass', F.LEAF: 'leaves', F.YARROW: 'yarrow', F.OAT: 'oats'}
def plants():
    m = live_field(); g = np.random.default_rng(8); own = m.own; first = np.flatnonzero(np.r_[True, own[1:] != own[:-1]]); size = np.diff(np.r_[first, len(own)])
    x, y, _ = m.root.T; f = clamp(m.p[:, 2]); color = m.paint(x, y, f, dict(bloom=0.)); t = m.tris.reshape(-1, 3); tn = np.bincount(own[t[:, 0]], minlength=len(first)); tf = np.r_[0, np.cumsum(tn)]
    # Every call to plant() used one shape: the same vertices, values and triangles in every copy.
    same = np.r_[False, [bool(size[i] == size[i-1] and tn[i] == tn[i-1] and np.array_equal(m.p[first[i]:first[i]+size[i]], m.p[first[i-1]:first[i-1]+size[i-1]]) and np.array_equal(m.kind[first[i]:first[i]+size[i]], m.kind[first[i-1]:first[i-1]+size[i-1]])) for i in range(1, len(first))]]
    starts = np.flatnonzero(~same); groups = [np.arange(a, b) for a, b in zip(starts, np.r_[starts[1:], len(first)])]; out, total, count, verts = [], 0, 0, 0; tally = {}
    for group in groups:
        k0 = first[group[0]]; nv = size[group[0]]; kd = m.kind[k0:k0+nv]; kind = next(k for k in (F.YARROW, F.OAT, F.HEAD, F.LEAF, F.GRASS) if (kd == k).any()); Y = m.Y[group]
        # Thin the crowd where the painting already shows it.
        share = np.ones(len(group))
        if kind == F.GRASS and nv < 14: share = np.interp(Y, [2.6, 5, 9, 12.5], [.80, .62, .40, .12])
        elif kind == F.LEAF: share = np.interp(Y, [3, 6, 11], [.62, .34, 0])
        elif kind == F.HEAD: share = np.where((nv > 2000) | (m.h[first[group]] > .55) & (Y < 3.3), 1, np.interp(Y, [3.0, 3.8, 6.2, 7.6, 10, LIVE], [.86, .80, .79, .75, .46, .08]))
        elif kind in (F.OAT, F.YARROW): share = np.ones(len(Y))
        group = group[(g.random(len(group)) < share) & (Y < LIVE) & (np.abs(m.X[group]) < .55*Y+1.2*m.h[first[group]])]      # and none that never reach the picture
        if not len(group): continue
        group = g.permutation(group); k0 = first[group[0]]; at = first[group][:, None]+np.arange(nv); C = color[at]; T = C.mean(0); mean = T.mean(0); var = ((T-mean)**2).mean(0)+1e-9
        # One paint per shape. Each plant scales it and lifts it, which carries its own hue, light and haze.
        slope = np.clip(((C-C.mean(1, keepdims=True))*(T-mean)).mean(1)/var, 0, 2); lift = C.mean(1)-slope*mean
        P = m.p[k0:k0+nv].astype(float).copy(); thin = m.thin[k0:k0+nv]; val = m.val[k0:k0+nv]; l = clamp(val/1.2); kd = m.kind[k0:k0+nv]; ff = clamp(P[:, 2]); tip = ease((ff-.35)/.65)
        base = np.interp(m.Y[own[k0]], [1.8, 3, 5, 17, 40], [.0040, .0030, .0030, .0062, .0125]); P[thin, 0] *= m.width[k0:k0+nv][thin]/base/2.5       # in shares of the plant's stem width, times 2.5
        takes = np.where(kd == F.HEAD, .04+.96*ease(l*1.25-.12)*(.45+.55*tip), np.where(kd == F.YARROW, .25*(val > 0), np.where(kd == F.OAT, .45*l, .22*tip)))
        rings = np.where(kd == F.HEAD, .62+.38*ease(l*1.3), np.where(kd == F.YARROW, .3*(val > 0), .10*tip)); shine = tip*np.where(kd == F.HEAD, .55+.45*l, .85)
        i = first[group]; tri = t[tf[group[0]]:tf[group[0]]+tn[group[0]]]-k0; n = len(group)
        assert tri.min() >= 0 and tri.max() < nv and T.max() <= 1.001, (tri.min(), tri.max(), nv, T.max())
        assert np.abs(P).max() <= 1.1 and m.h[i].max() < 2 and np.abs(m.lean[i]).max() < 2.4 and np.abs(m.away[i]).max() < 2.4, (np.abs(P).max(0), m.h[i].max(), np.abs(m.lean[i]).max(), np.abs(m.away[i]).max())
        places = np.c_[m.root[i]/16, m.h[i]/2]; unit8 = lambda q: np.round(clamp(q)*255).astype('u1'); coat = np.c_[unit8(slope/2), unit8((m.lean[i]+2.4)/4.8), unit8((lift+.25)/1.25), unit8((m.away[i]+2.4)/4.8)]
        assert np.abs(places).max() < 1
        shape = np.c_[P/1.1, np.where(thin, 1., 0.)]; paint = np.c_[unit8(np.sqrt(clamp(T))), unit8(takes), unit8(rings), unit8(shine), unit8((kd == F.HEAD)*1.), 0*unit8(takes)]
        name = NAMES[kind]; whole = 1 if name == 'lavender' and nv > 2000 else 0
        out.append(pack('<5I', list(NAMES.values()).index(name), n, nv, len(tri)*3, whole)+np.round(places*32767).astype('<i2').tobytes()+coat.tobytes()+np.round(shape*32767).astype('<i2').tobytes()+paint.tobytes()+tri.astype('<u2').tobytes()+(b'\0\0' if len(tri) % 2 else b''))
        err = np.abs(np.clip(T*slope[:, None]+lift[:, None], 0, 1)-C).mean(); q = tally.setdefault((name, bool(whole)), [0, 0, 0]); q[0] += n; q[1] += n*len(tri); q[2] += 1; total += n*len(tri); count += n; verts += nv
        print(f'  {name} {n} plants, {nv} vertices, {len(tri)} triangles, y {m.Y[group].min():.1f}-{m.Y[group].max():.1f}, paint error {err:.4f}')
    data = pack('<I', len(out))+b''.join(out); (OUT/'meadow-plants.bin').write_bytes(data)
    print('PLANTS', count, 'TRIANGLES', total, 'TEMPLATE VERTICES', verts, 'BYTES', len(data), tally)

what = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['plate', 'plants']
if 'plants' in what: plants()
if 'plate' in what: plate()
print('MEADOW DONE')
