# The lavender slope: a hillside climbing to the right, loose drifts of lavender with paths of pale golden grass between them,
# and large, detailed flowers close to the viewer at the lower right.
from concurrent.futures import ThreadPoolExecutor
from layout import *
import timeline as TL
rng = np.random.default_rng(47)
FAR = 38.
F = lambda *c: srgb(*c).astype('f')
MIST = F(238, 218, 242)
GLOW, NOTE, HALO, SHEEN = F(255, 208, 206), F(255, 241, 223), F(255, 190, 212), F(246, 216, 240)    # the gathered light, a flower lit by a note and its neighbours, and the pale side of plants turned by the wind

# ------------------------------------------------------------ the hillside
def ground(x, y):
    # Seen from the camera the slope ends along FIELD_EDGE; flowers stand on it, so the soil ends a little lower.
    u = .5+x/y; v = skyline(FIELD_EDGE, u)-.021-1.42*ASPECT*(1/y-1/FAR); roll = .10*np.sin(.42*x+.30*y+.6)*np.minimum(1, y/9)+.05*np.sin(.9*x-.5*y)
    return (v-.5)*y/ASPECT+roll*(1-ease((y-22)/14))-.012*np.maximum(y-FAR, 0)**2
# Three paths wind away from the viewer to the edge of the clouds: distance, and where the middle of the path is on screen.
PATHS = [np.array([(2.5, .50), (4, .43), (5.5, .40), (7.5, .455), (10, .42), (14, .325), (19, .335), (27, .265), (40, .215)]), np.array([(3.2, .80), (5, .70), (7, .655), (10, .705), (14, .640), (19, .585), (27, .595), (40, .530)]),
         np.array([(3, .235), (5, .165), (8, .205), (12, .125), (18, .150), (27, .090), (40, .080)])]
def path(x, y):
    # 1 in the middle of a path, falling softly to 0 at its ragged edges.
    out = 0; u = .5+x/y; wobble = 1+.30*brush(x*1.3+3, y*.9)
    for p, wide in zip(PATHS, (1, 1, .62)): s = np.log(y); c = np.interp(s, np.log(p[:, 0]), p[:, 1]); c = (c+np.interp(s-.10, np.log(p[:, 0]), p[:, 1])+np.interp(s+.10, np.log(p[:, 0]), p[:, 1]))/3; w = (.17+.029*y)*wide*wobble; out = np.maximum(out, 1-ease((np.abs(u-c)*y/w-.65)/.6))
    return out
def drift(x, y):
    # 1 inside a drift of lavender, 0 on a path or a clearing. Drifts are long, slanting up the slope, wide enough to be seen at a low angle.
    a, b = x/(1+.10*y), 1.75*np.log(y); d = brush(a*.95+.5*b+11, b*1.2-.30*a+5)+.12*brush(x*1.5, y*1.1); u = .5+x/y; opening = np.exp(-((u-.86)/.17)**2-((np.log(y)-np.log(4.3))/.32)**2)
    return ease((d+.62)/.34)*(1-path(x, y))*(1-.62*opening)

def mound(x, y): return ease(.5+.62*brush(x*.50+.12*y+2, y*.30-.06*x+9))     # plants grow taller and shorter in waves a few metres wide

# ------------------------------------------------------------ flowers, built in units of their own height
SUNWARD = np.array([-.72, -.28, .63])
def unit(a): return a/np.linalg.norm(a)
def shade(n): return float(clamp(.5+.55*np.dot(unit(n), SUNWARD)))
class Shape:
    def __init__(m): m.P, m.L, m.T = [], [], []
    def add(m, P, L, T): b = len(m.P); m.P += [list(p) for p in P]; m.L += list(L); m.T += [b+i for i in T]
    def done(m): return np.array(m.P), np.array(m.L, float), np.array(m.T)
def calyx(S, c, up, size, wide, lit, fine):
    # A slim ribbed tube, narrow at the stem and slightly flared at its toothed mouth; `lit` is the light on this side of the head.
    side = unit(np.array([up[2], 0, -up[0]])+1e-6); front = np.array([0, -1., 0]); rows = [(.20, .62), (.55, .98), (.86, 1.)] if fine else [(.32, .85), (.80, 1.)]; cols = (-1, -.5, 0, .5, 1) if fine else (-1, 0, 1); m = len(cols)
    P, L = [c], [.02]
    for a, w in rows:
        for j, e in enumerate(cols):
            n = side*e*1.1+front*(1-.8*abs(e))+up*.25; rib = .72 if fine and j % 2 else 1.; P.append(c+up*size*a+side*e*wide*w+front*wide*.8*w*(1-e*e)); L.append((.42*shade(n)+.68*lit)*(.26+.84*a)*rib)
    k = len(rows); P.append(c+up*size); L.append(min(.25+.80*lit, 1)); T = [i for j in range(1, m) for i in (0, j, j+1)]
    for r in range(k-1):
        for j in range(m-1): i = 1+m*r+j; T += [i, i+m, i+1, i+1, i+m, i+m+1]
    i = 1+m*(k-1); T += [q for j in range(m-1) for q in (i+j, m*k+1, i+j+1)]; S.add(P, clamp(np.array(L)), T)
def floret(S, c, n, r, g, fine):
    # An open flower with five rounded petals: two tall ones above, three below, around a dark throat.
    n = unit(n); a = unit(np.cross([0, 0, 1.], n)+1e-6); b = np.cross(n, a); spin = g.normal()*.22; light = shade(n+np.array([.9*n[0], 0, 0]))
    out = [(.42, .27), (.80, .37), (1.02, .19)] if fine else [(.80, .40)]
    for k, (ang, size) in enumerate(((.95, 1.05), (2.19, 1.05), (3.52, .88), (4.71, .98), (5.90, .88))):
        d = math.cos(ang+spin)*a+math.sin(ang+spin)*b; e = np.cross(n, d); P, L = [c+n*r*.02*k], [1.05]; s = size*r*g.uniform(.90, 1.08); base = 1.42+.30*light+.14*np.dot(d, SUNWARD)+g.uniform(-.05, .05)
        for q, w in out: P.append(c+d*s*q+e*s*w+n*r*(.24*q+.02*k)); L.append(base+.16*(q-.6))
        if not fine: P.append(c+d*s*1.05+n*r*.26); L.append(base+.10)
        for q, w in out[::-1]: P.append(c+d*s*q-e*s*w+n*r*(.24*q+.02*k)); L.append(base+.16*(q-.6)-.05)
        S.add(P, clamp(np.array(L)-1)+1, [i for j in range(1, len(P)-1) for i in (0, j, j+1)])
    if fine: S.add([c+n*r*.13+a*r*.11*math.cos(t)+b*r*.11*math.sin(t) for t in np.arange(5)*math.tau/5], [1.04]*5, [0, 1, 2, 0, 2, 3, 0, 3, 4])
def lavender(detail, seed):
    # A slender spike of stacked whorls on a visible stem: apart at the foot, closer and smaller towards the pointed top.
    g = np.random.default_rng(seed); S = Shape()
    if detail == 4:
        z, w, l = [], [], []
        for k in range(5): a = .62+.072*k; f = 1-.16*k; z += [a, a+.030]; w += [.007, .034*f]; l += [.20, .55+.08*k]
        z.append(1.); w.append(.002); l.append(.95); n = len(z); return np.array([[e*b, 0, a] for a, b in zip(z, w) for e in (-1, 1)]), clamp(np.repeat(l, 2)*np.tile([1.2, .65], n)), np.array([2*i+j for i in range(n-1) for j in (0, 1, 3, 0, 3, 2)])
    n = (11, 9, 7, 5)[detail]; lo = g.uniform(.575, .625); gap = np.r_[1.75, np.linspace(1.10, .62, n-2)]; levels = lo+np.r_[0, np.cumsum(gap)]/gap.sum()*(.968-lo)
    size, wide, R = (.045, .046, .042, .062)[detail], (.0068, .0080, .0092, .0165)[detail], (.0085, .0085, .008, .007)[detail]
    for k, z in enumerate(levels):
        s = k/(n-1); full = .78 if k == 0 else 1-.66*clamp((s-.15)/.85)**1.35; count = max(int(round((15, 9, 5, 3)[detail]*(.40+.60*full))), 2)
        ring = np.arange(count)*math.tau/count+k*1.1+g.uniform(-.16, .16, count)
        for a in ring[np.argsort(-np.sin(ring))]:
            if math.sin(a) > (.80 if detail == 0 else .40): a = -a
            o = clamp((.74-.42*s)+g.uniform(-.12, .12)); around = np.array([math.cos(a), math.sin(a), 0]); up = np.r_[around[:2]*o, math.sqrt(1-min(o, .95)**2)]; c = around*R*(.5+.5*full)+[0, 0, z-.012+g.uniform(-.004, .004)]
            lit = float(clamp(.50-.66*math.cos(a)+.20*s+g.uniform(-.09, .09))); k_ = (.50+.50*full)*g.uniform(.88, 1.10)
            if detail < 2: calyx(S, c, up, size*k_, wide*(.45+.55*k_), lit, detail == 0)
            else: e = unit(np.array([up[2], 0, -up[0]])+1e-6); q = size*k_; w = wide*(.4+.6*k_); S.add([c, c+up*q*.55-e*w, c+up*q, c+up*q*.55+e*w], [.05, .20+.70*lit, .30+.70*lit, .10+.50*lit], [0, 1, 2, 0, 2, 3])
        # Open florets sit at the mouths of the calyxes: a few on most whorls, none on some.
        m = 0 if s > .86 else g.choice(((1, 2, 3, 4), (0, 1, 2, 3), (0, 0, 1, 1), (0, 0, 0, 1))[detail], p=(.25, .30, .30, .15))
        for a in g.permutation(np.linspace(math.pi*.96, math.pi*2.04, 5))[:m]+g.uniform(-.2, .2, m):
            d = np.array([math.cos(a), math.sin(a), 0]); c = d*(R+size*.62*full)+np.array([0, -.004, z+size*g.uniform(.35, .70)]); f = (.0168, .0172, .0125, .016)[detail]*(.70+.30*full)*g.uniform(.86, 1.10)
            if detail < 2: floret(S, c, d*.75+np.array([-.10, -.62, .34]), f, g, detail == 0)
            else: S.add([c+[-f, 0, .25*f], c+[-.45*f, 0, f], c+[.5*f, 0, .95*f], c+[f, 0, .1*f], c+[0, 0, -.9*f]], [1.75, 1.85, 1.72, 1.5, 1.45], [0, 1, 2, 0, 2, 3, 0, 3, 4])
    return S.done()
def ribbon(S, pts, w, l0, l1):
    # A flat tapering strip along a curve in the picture plane.
    pts = np.array(pts, float); d = np.gradient(pts, axis=0); e = np.stack([d[:, 1], -d[:, 0]], 1); e /= np.linalg.norm(e, axis=1)[:, None]; w = np.broadcast_to(w, len(pts))[:, None]; a, b = pts-e*w, pts+e*w
    P = np.stack([np.c_[a[:, 0], np.zeros(len(a)), a[:, 1]], np.c_[b[:, 0], np.zeros(len(a)), b[:, 1]]], 1).reshape(-1, 3); l = np.linspace(l0, l1, len(pts)); S.add(P, np.stack([l, l*.8], 1).ravel(), [2*i+j for i in range(len(pts)-1) for j in (0, 1, 3, 0, 3, 2)])
def oat(detail, seed):
    # A feathery grass head: the stem bows over downwind and fine spikelets with awns hang along its last third.
    g = np.random.default_rng(seed); S = Shape(); bow = g.uniform(.30, .46); q = np.linspace(0, 1, 14 if detail == 0 else 8); C = lambda q: np.stack([bow*q**3.0, q-(.20*bow+.10)*clamp((q-.55)/.45)**2.2*.9], -1)
    ribbon(S, C(q), np.linspace(.0036, .0012, len(q)), .10, .75); n = (34, 12)[detail]
    for i in range(n):
        q = .60+.40*(i+.5)/n; c = C(q); d = unit(C(q+.01)-c); e = (-1 if i % 2 else 1); a = e*g.uniform(.16, .42)*(1.15-.6*(q-.6)/.4); d = np.array([d[0]*math.cos(a)-d[1]*math.sin(a), d[0]*math.sin(a)+d[1]*math.cos(a)]); k = np.array([-d[1], d[0]]); l = (.052, .090)[detail]*g.uniform(.8, 1.15)*(1-.35*(q-.6)/.4); w = l*(.085, .13)[detail]; y = g.uniform(-.004, .004); p = lambda f, s: [*(c+d*l*f+k*w*s)][:1]+[y]+[(c+d*l*f+k*w*s)[1]]; t = g.uniform(.72, 1.)
        S.add([p(.05, 0), p(.42, 1), p(1, 0), p(.42, -1)], [t*.60, t, t*.95, t*.72], [0, 1, 2, 0, 2, 3])
        if detail == 0: S.add([p(.9, .22), p(.9, -.22), p(1.75, 0)], [t*.9, t*.9, 1.], [0, 1, 2])
    return S.done()
def yarrow(detail, seed):
    # A flat, slightly domed cluster of small cream flowers on branching stalks.
    g = np.random.default_rng(seed); S = Shape(); ribbon(S, [(0, 0), (.004, .4), (0, .86)], (.0046, .0042, .0036), -1., -.9); n = (19, 8)[detail]; k = np.arange(n); r = np.sqrt((k+.5)/n); a = k*2.39996+g.uniform(-.2, .2, n)
    x, y = .125*r*np.cos(a), .125*r*np.sin(a); z = .985-.030*r**2+.27*y+g.uniform(-.006, .006, n)
    if detail == 0:
        for i in range(0, n, 2): ribbon(S, [(0, .84), (x[i]*.55, .905), (x[i], z[i]-.012)], .0018, -.9, -.8)
    for i in np.argsort(-y):
        c = np.array([x[i], y[i], z[i]]); f = (.027, .046)[detail]*g.uniform(.85, 1.1); spin = g.uniform(0, 2); m = 5
        for b in range(m):
            t = spin+b*math.tau/m; d = np.array([math.cos(t), -.15, .78*math.sin(t)]); e = np.array([-math.sin(t), 0, .78*math.cos(t)]); l = .80+.16*float(np.dot(d, SUNWARD))-.10*(y[i] < -.04)
            S.add([c, c+d*f*.62+e*f*.36, c+d*f*.98+e*f*.20, c+d*f*.98-e*f*.20, c+d*f*.62-e*f*.36], [l*.86, l, l+.08, l+.06, l*.95], [0, 1, 2, 0, 2, 3, 0, 3, 4])
        if detail == 0: S.add([c+np.array([math.cos(t)*f*.24, -.004, math.sin(t)*f*.20]) for t in np.arange(5)*math.tau/5], [2.]*5, [0, 1, 2, 0, 2, 3, 0, 3, 4])
    return S.done()
def strip(n): z = np.repeat(np.arange(n+1)/n, 2); return np.c_[np.tile([-1., 1.], n+1), 0*z, z], np.tile([1., .7], n+1), np.array([2*i+j for i in range(n) for j in (0, 1, 3, 0, 3, 2)])

HEAD, STEM, GRASS, LEAF, YARROW, OAT = range(6)
# Large flowers placed by eye: where the tip stands on screen (u, v), how far away, how tall, how much it leans.
HEROES = [(.952, .458, 2.10, .88, .10), (.886, .378, 2.20, .86, .14), (.818, .330, 2.45, .86, .05), (.752, .262, 2.60, .84, .13), (.694, .212, 2.75, .80, .04), (.922, .205, 1.98, .72, .15), (.853, .160, 2.05, .70, .02),
          (.786, .125, 2.25, .70, .15), (1.012, .285, 2.15, .78, .07), (.986, .110, 1.95, .62, -.03), (.634, .145, 2.90, .74, .11), (.572, .085, 3.00, .70, .02), (.722, .060, 2.45, .62, .09), (.895, .035, 1.95, .58, .10),
          (.040, .160, 2.95, .72, .08), (.092, .105, 2.85, .68, .15), (.148, .060, 2.95, .64, .02)]
OATS = [(.565, .405, 3.0, 1.15), (.475, .335, 3.1, 1.05), (.700, .425, 2.9, 1.15), (.845, .470, 2.9, 1.10), (.395, .262, 3.0, .95), (.640, .335, 2.5, .95), (.300, .215, 3.1, .90), (.520, .235, 2.6, .85), (.185, .185, 3.0, .85), (.770, .400, 3.3, 1.05), (.930, .480, 3.2, 1.10), (.075, .225, 3.4, .95)]
YARROWS = [(.575, .118, 2.4, .62), (.610, .080, 2.3, .60), (.965, .200, 2.0, .60), (.330, .085, 2.8, .60), (.365, .060, 2.7, .55), (.690, .190, 3.0, .70), (.245, .110, 3.2, .60), (.835, .060, 2.0, .55), (.460, .045, 2.6, .55)]
class Field:
    def __init__(m):
        parts, tris, m.X, m.Y = [], [], [], []; base = own = 0
        def plant(shape, kind, rt, hh, ln, aw=None, cl=None, qq=None):
            nonlocal base, own
            P, val, T = shape; k, nv = len(rt), len(P)
            if not k: return
            I = np.repeat(np.arange(k), nv); z = np.zeros(k); aw, qq, cl = z if aw is None else aw, z if qq is None else qq, rng.random(k) if cl is None else cl; kinds = np.broadcast_to(kind, nv)
            parts.append(np.c_[np.tile(P, (k, 1)), np.tile(val, k), np.tile(kinds, k), rt[I], hh[I], ln[I], cl[I], rng.random(k)[I], qq[I], aw[I], I+own].astype('f')); tris.append((T[None]+base+nv*np.arange(k)[:, None]).ravel()); base += nv*k; own += k; m.X.append(rt[:, 0]); m.Y.append(rt[:, 1])
        def flower(d, seed):
            hp, hl, ht = lavender(d, seed); sp, sl, st = strip((6, 4, 2, 1, 1)[d]); return (np.vstack([sp*[1, 1, .97], hp]), np.r_[sl, hl], np.r_[st, ht+len(sp)]), np.r_[np.full(len(sp), STEM), np.full(len(hp), HEAD)]
        def spread(n, near, far, power, wide=.56): y = near*(far/near)**(rng.random(n)**power); x = rng.uniform(-wide, wide, n)*(y+.5); return x, y
        # ---- clumps of lavender, only where the drifts lie
        x, y, yy = [], [], 3.15
        while yy < FAR+1:
            gap = .40+.0085*yy; xx = np.arange(-.57*yy-.4, .57*yy+.4, gap); xx = xx+rng.uniform(-.35, .35, len(xx))*gap; x.append(xx); y.append(yy+rng.uniform(-.4, .4, len(xx))*gap); yy += gap*.92
        x, y = np.concatenate(x), np.maximum(np.concatenate(y), 3.0); keep = drift(x, y); ok = rng.random(len(x)) < .05+.95*keep; x, y, keep = x[ok], y[ok], keep[ok]
        count = (np.interp(y, [3, 5, 9, 16, 26, 38], [32, 28, 19, 18, 16, 14])*(.45+.65*keep)).astype(int); i = np.repeat(np.arange(len(x)), count); n = len(i); a, q = rng.uniform(0, math.tau, n), rng.random(n)**.58; big = .82+.36*rng.random(len(x)); hue = rng.random(len(x)); tilt = rng.normal(0, .06, (len(x), 2))
        wide = .20+.004*y[i]; rx, ry = x[i]+wide*np.cos(a)*q*big[i], np.maximum(y[i]+wide*np.sin(a)*q*big[i], 2.9); h = (.57-.10*q**2+.085*clamp(rng.normal(size=n)*.5+.5)*2-.085+.13*(rng.random(n) < .10))*big[i]*np.interp(ry, [3, 9, 24, 40], [1, 1.10, 1.05, .85])*(.70+.48*mound(rx, ry))
        fan = q*np.interp(ry, [14, 32], [.42, .24]); lean = np.cos(a)*fan+tilt[i, 0]+.07+.06*rng.normal(size=n); away = np.sin(a)*fan+tilt[i, 1]; root = np.c_[rx, ry, ground(rx, ry)]
        near = 1+np.digitize(ry, [6.0, 13, 22]); pick = rng.integers(0, 12, n)
        for d, v in ((1, 4), (2, 4), (3, 3), (4, 1)):
            for j in range(v): shape, kind = flower(d, 10*d+j); k = np.flatnonzero((near == d) & (pick % v == j)); plant(shape, kind, root[k], h[k], lean[k], away[k], hue[i][k], q[k])
        # ---- the large ones, hung from the place their tips should have on screen
        def hung(u, v, y, h, lean): a = lean; return np.stack([(u-.5)*y-h*np.sin(a), y, (v-.5)*y/ASPECT-h*np.cos(a)], -1)
        H = np.array(HEROES); k = 28; fu = np.r_[rng.uniform(.56, 1.04, 20), rng.uniform(-.03, .40, 8)]; top = np.r_[.03+.12*ease((fu[:20]-.42)/.62), .02+.05*rng.random(8)]-.08*rng.random(k); H = np.r_[H, np.c_[fu, top, rng.uniform(2.5, 3.2, k), rng.uniform(.60, .74, k), .08+.07*rng.normal(size=k)]]
        rt = hung(*H.T)
        for j in range(6): shape, kind = flower(0, 100+j); k = np.arange(len(H)) % 6 == j; plant(shape, kind, rt[k], H[k, 3], H[k, 4], qq=np.full(k.sum(), .15))
        # ---- grasses with feathery heads and cream yarrow
        O = np.array(OATS); rt = hung(O[:, 0]-.30*O[:, 3]/O[:, 2], O[:, 1], O[:, 2], O[:, 3], np.full(len(O), .10))
        for j in range(4): shape = oat(0, 200+j); plant(shape, OAT, rt[j::4], O[j::4, 3], np.full(len(rt[j::4]), .10))
        ox, oy = spread(1000, 3.4, 26, .9); ok = rng.random(len(ox)) < .10+.55*(1-drift(ox, oy)); ox, oy = ox[ok], oy[ok]; k = len(ox); rt = np.c_[ox, oy, ground(ox, oy)]; hh = rng.uniform(.52, .80, k); ln = .10+.10*rng.normal(size=k)
        for j in range(4): shape = oat(1 if j else 0, 210+j); idx = np.flatnonzero((oy < 5.5) if j == 0 else (oy >= 5.5) & (np.arange(k) % 3 == j-1)); plant(shape, OAT, rt[idx], hh[idx], ln[idx])
        W = np.array(YARROWS); rt = hung(W[:, 0], W[:, 1], W[:, 2], W[:, 3], 0*W[:, 0]+.05)
        for j in range(3): plant(yarrow(0, 300+j), YARROW, rt[j::3], W[j::3, 3], np.full(len(rt[j::3]), .05))
        wx, wy = spread(70, 3.6, 15, .9); wx, wy = [np.repeat(w, 3)+rng.normal(0, .13, 210) for w in (wx, wy)]; wy = np.maximum(wy, 3.3); plant(yarrow(1, 310), YARROW, np.c_[wx, wy, ground(wx, wy)], rng.uniform(.38, .52, 210), .08*rng.normal(size=210))
        # ---- grass on the paths, silvery leaves at the foot of the clumps
        gx, gy = spread(66000, 2.6, FAR, .80); d = drift(gx, gy); ok = rng.random(len(gx)) < 1-.72*d; gx, gy, d = gx[ok], gy[ok], d[ok]; k = len(gx); hh = rng.uniform(.13, .34, k)*np.interp(gy, [3, 12, 38], [1.2, 1.0, 1.0])*(1-.25*d); ln = .30+.34*rng.normal(size=k)
        for lo, hi, seg in ((0, 7, 4), (7, 16, 2), (16, 99, 1)): idx = np.flatnonzero((gy >= lo) & (gy < hi)); plant(strip(seg), GRASS, np.c_[gx, gy, ground(gx, gy)][idx], hh[idx], ln[idx], cl=d[idx])
        foot = np.flatnonzero(y < 20); j = np.repeat(foot, np.interp(y[foot], [3, 20], [34, 8]).astype(int)); k = len(j); bx, by = x[j]+rng.normal(0, .13, k), np.maximum(y[j]+rng.normal(0, .13, k), 2.8); plant(strip(2), LEAF, np.c_[bx, by, ground(bx, by)], rng.uniform(.16, .36, k), .55*rng.normal(size=k)+.08)
        k = 230; bu = rng.uniform(-.04, 1.04, k); by = rng.uniform(2.1, 3.3, k); bt = -.05+.20*rng.random(k)**1.5+.15*ease((bu-.45)/.5)*rng.random(k); bh = rng.uniform(.45, .75, k); ln = .28+.24*rng.normal(size=k); plant(strip(7), GRASS, hung(bu, bt, by, bh, ln*.62), bh, ln, cl=.4*rng.random(k), qq=np.full(k, .5))
        d = np.vstack(parts); m.tris = np.concatenate(tris); m.p, val, m.kind = d[:, :3], d[:, 3], d[:, 4].astype(int); m.val = val; m.lum = np.where(m.kind == HEAD, val, -m.kind); m.root, m.h, m.lean, m.clump, m.seed, m.q, m.away = d[:, 5:8], d[:, 8], d[:, 9], d[:, 10], d[:, 11], d[:, 12], d[:, 13]
        m.own = d[:, 14].astype(int); m.X, m.Y = np.concatenate(m.X), np.concatenate(m.Y); m.head = np.flatnonzero(m.kind == HEAD)
        thin = np.interp(m.Y, [1.8, 3, 5, 17, 40], [.0040, .0030, .0030, .0062, .0125]).astype('f')[m.own]; g = m.kind == GRASS; f = clamp(m.p[:, 2]); m.thin = np.isin(m.kind, (STEM, GRASS, LEAF)); m.width = thin*np.where(g, (1.05-f**1.5)*np.where(m.q > .3, 1.9, 1.), np.where(m.kind == LEAF, 1.9*(1.04-f**2), 1-.35*f))
    # ------------------------------------------------------------ movement: everything that never changes is worked out once
    def prepare(m):
        f = clamp(m.p[:, 2]).astype('f'); r = m.p[:, 2]*m.h; back = m.away*(f*(.62+.38*f)); tip = ease((f-.35)/.65).astype('f'); X, Y = m.X, m.Y
        w = (m.p[:, 0]*np.where(m.thin, m.width, m.h)).astype('f'); up = (r*np.cos(back)).astype('f'); x, y, z = [np.ascontiguousarray(c, 'f') for c in m.root.T]
        P = np.empty((len(f), 3), 'f'); P[:, 1] = y+m.p[:, 1]*m.h+r*np.sin(back); m.points = P; m.color = np.ones((len(f), 4), 'f')
        m.still = dict(x=x, z=z, w=w, up=up, b=(f*(.62+.38*f)).astype('f')); first = np.flatnonzero(np.r_[True, m.own[1:] != m.own[:-1]]); m.sway = m.lean[first].astype(float); m.r1 = m.seed[first].astype(float); m.r2 = (m.r1*97.3) % 1
        # Where each plant's top stands on screen, how far that is below the edge of the clouds, and how long the wind takes to reach it.
        u = .5+X/Y; top = .5+(z[first]+m.h[first]*.9)/Y*ASPECT; m.u = u; m.below = skyline(FIELD_EDGE, u)+.030-top; far = clamp(np.log(Y/3)/math.log(FAR/3)); m.reach = clamp(.62*(1-u)+.55*far+.07*brush(X*.35+1, Y*.22+8)+.04)
        m.climb = clamp(1-m.below/.36)+.09*brush(X*.55+5, Y*.30+2)                      # 0 at the viewer's feet, 1 at the far edge: the way the light spreads
        # How much of the light each vertex takes: the flower heads most, and there the parts that already face the sun.
        l = clamp(m.val/1.2); haze = 1-.45*ease((Y-14)/22); k = m.kind; m.takes = (np.where(k == HEAD, .04+.96*ease(l*1.25-.12)*(.45+.55*tip), np.where(k == YARROW, .25*(m.val > 0), np.where(k == OAT, .45*l, .22*tip)))*haze[m.own]).astype('f'); m.rings = (np.where(k == HEAD, .62+.38*ease(l*1.3), np.where(k == YARROW, .3*(m.val > 0), .10*tip))*(1-.25*ease((Y-14)/22))[m.own]).astype('f'); m.shine = (tip*np.where(k == HEAD, .55+.45*l, .85)*haze[m.own]).astype('f'); m.base = {}
        # The clip's clock as tables, so that a plant can be a moment behind the music.
        q = m.clock = np.arange(-2, TL.END+1, 1/96); v = [TL.at(a) for a in q]; m.table = {k: np.array([e[k] for e in v]) for k in ('gust', 'charge', 'glow')}; m.table['most'] = np.maximum.accumulate(m.table['glow'])
        # Each note is a short crooked stroke across the heads. Higher notes lie farther up the slope; the phrase wanders from side to side.
        m.notes = []
        for i, (at, pitch, loud) in enumerate(TL.NOTES):
            p = clamp((pitch-64)/28); g = np.random.default_rng(900+i); m.notes.append((at, loud, .39+.32*math.sin(1.27*i+3.6)*(.72+.28*math.cos(.31*i))+g.uniform(-.04, .04), lerp(.215, .048, p)+g.uniform(-.010, .010), g.uniform(.14, .22), g.uniform(-.16, .16), g.uniform(0, 9)))
    def wind(m, t):
        # Every kick sends one bend across the slope, from the near right to the far left. A tight pulse when the kicks come quickly.
        bend, crest = np.zeros(len(m.X)), np.zeros(len(m.X)); m.steady = .45+.55*ease((m.Y-3.)/5)     # tall flowers close by sway less, since they sweep over so much of the picture
        for at, gain in zip(TL.KICKS, TL.KICK_GAIN):
            if not -.1 < t-at < 3.6: continue
            calm = at < TL.BUILD or at >= TL.SETTLE; off = .55 if at >= TL.DROP and at % 1 else 1.; tight = 1. if calm else .72
            q = (t-at-1.45*m.reach-.24)/tight; hump = np.exp(-(q/np.where(q < 0, .15, .30))**2); amp = (.26 if calm else .21 if at < TL.DROP else .105*(.25+.75*float(ease((at-9.)/3.5))))*gain*off*(1. if calm or at < TL.DROP else m.steady)
            bend += amp*(hump-.24*np.exp(-((q-.78)/.26)**2)); crest += hump*gain*off*(.75 if calm else .55 if at < TL.DROP else .38)
        return bend, crest
    def lines(m, t):
        light, halo = np.zeros(len(m.X)), np.zeros(len(m.X)); catch = .22+.78*ease((m.Y-3.1)/.8)           # the large flowers by the viewer only catch a little of it
        for at, loud, u0, low, half, slope, k in m.notes:
            if not 0 < t-at < 1.9: continue
            e = (m.u-u0)/half; i = np.flatnonzero((np.abs(e) < 1.25) & (np.abs(m.below-low) < .075)); e = e[i]; d = m.below[i]-low-slope*half*e-.012*np.sin(3.1*e+k)-.006*np.sin(7.3*e+2*k)
            q = t-at-.07*(e+1.25)-.05*m.r2[i]; g = loud*(1-ease((np.abs(e)-.55)/.70))*ease(q/.10)*np.exp(-np.maximum(q-.10, 0)/.46); light[i] += g*np.exp(-(d/.021)**2)*(.30+.70*ease((m.r1[i]-.10)/.4)); halo[i] += g*np.exp(-(d/.046)**2)
        return (1-np.exp(-8.*light))*catch, .85*(1-np.exp(-4.*halo))*catch
    def pose(m, t, s, music=False):
        # The same breeze and gusts as in the first daytime study; in the clip the field also plays the music.
        if not hasattr(m, 'still'): m.prepare()
        X, Y = m.X, m.Y; breeze = .10*np.sin(1.15*X+.55*Y-1.9*t+1.2*np.sin(.35*Y))+.05*np.sin(3.1*X-2.*Y-4.*t+6*m.r1); ripple = .75+.25*np.sin(2.2*X+.8*Y-7*t)
        if music:
            ripple = .82+.18*np.sin(1.3*X+.5*Y-3.*t)             # one long push with slow swells in it: quick ones made the nearest flowers flicker
            read = lambda k, late=0.: np.interp(t-late, m.clock, m.table[k]); front = .55*m.reach; hold = read('charge', front); gust = read('gust', front); bend, crest = m.wind(t)
            ang = breeze*(1-.85*hold)-.52*gust*ripple-bend*(1-.7*hold)+.17*hold*(.8+.4*m.r2)
            most = float(read('most')); lit = ease((most*1.34-m.climb)/.30)*float(read('glow'))/max(most, 1e-6); edge = np.exp(-((most*1.34-m.climb-.10)/.085)**2)*float(read('glow')); glow = np.minimum(lit*(.66+.14*np.sin(2.3*t+math.tau*m.r2))+.42*edge, 1)
            less = 1 if t < TL.DROP else 1-.22*float(ease((t-TL.DROP)/1.)); notes, halo = [v*less for v in m.lines(t)]; light = glow; sheen = np.minimum(.20*crest+.10*gust*ripple, .30)
        else: ang = breeze-.50*s['gust']*ripple; light = sheen = notes = halo = None
        ang = ang+m.sway; ang = 1.05*np.tanh(ang/1.05); ang = ang.astype('f'); bloom = float(s['bloom'])
        for k in (0, 1):
            if k not in m.base and (bloom < 1 if k == 0 else bloom > 0): x, y, _ = m.root.T; m.base[k] = m.paint(x, y, clamp(m.p[:, 2]), dict(bloom=float(k))).astype('f')
        if light is not None: light, sheen, notes, halo = [v.astype('f') for v in (light, sheen, notes, halo)]
        q = m.still; P, C = m.points, m.color; N = len(P); step = 90000
        def work(i):
            c = slice(i, min(i+step, N)); own = m.own[c]; a = ang[own]*q['b'][c]; ca, sa = np.cos(a), np.sin(a); w, up = q['w'][c], q['up'][c]; P[c, 0] = q['x'][c]+w*ca+up*sa; P[c, 2] = q['z'][c]-w*sa+up*ca
            if bloom <= 0: col = m.base[0][c].copy()
            elif bloom >= 1: col = m.base[1][c].copy()
            else: col = m.base[0][c]; col = col+(m.base[1][c]-col)*np.float32(bloom)
            if light is not None: col += (SHEEN-col)*(sheen[own]*m.shine[c])[:, None]; col += (GLOW-col)*(light[own]*m.takes[c])[:, None]; ring = m.rings[c]; col += (HALO-col)*(halo[own]*ring)[:, None]; col += (NOTE-col)*(notes[own]*ring)[:, None]
            C[c, :3] = col
        with ThreadPoolExecutor(4) as pool: list(pool.map(work, range(0, N, step)))
        return P, C[:, :3]
    def paint(m, x, y, f, s):
        flat = lambda c: np.broadcast_to(c, x.shape+(3,)); each = lambda v: np.asarray(v).astype('f')[m.own]; bloom = s['bloom']; l = m.val; X, Y = m.X, m.Y; tip = ease((f-.35)/.65)
        dark, mid, light = [a+(b-a)*np.float32(bloom) for a, b in ((F(94, 64, 172), F(92, 54, 158)), (F(158, 110, 222), F(156, 100, 206)), (F(226, 180, 246), F(230, 170, 234)))]
        c = blend(blend(flat(dark), mid, ease(l*1.8)), light, ease(l*1.8-.80)*(.80+.20*m.seed)); c = blend(c, F(255, 212, 218), .72*ease((l-.50)/.42)*(l <= 1))     # the sunny side turns warm, the other keeps its lilac shade
        open_ = blend(blend(flat(F(132, 92, 190)), F(206, 170, 240), ease((l-1.02)/.34)), F(253, 232, 249), ease((l-1.42)/.46)); c = np.where((l > 1)[:, None], open_, c)
        tint = brush(X*.20+7, Y*.13); c = blend(c, F(214, 140, 212), .24*each(clamp(tint))+.10*m.seed); c = blend(c, F(130, 124, 222), .30*each(clamp(-tint))+.10*(1-m.clump)); c = c*((1.08-.26*m.q**2-.16*clamp(-m.away*1.5)*(1-.3*tip))*(.82+.30*m.seed)*each(.80+.32*mound(X, Y))*(.70+.30*ease((f-.52)/.34)))[:, None]
        stem = blend(flat(F(112, 104, 156)), F(164, 154, 192), ease(f*1.3))*(.80+.25*l)[:, None]; leaf = blend(flat(F(104, 98, 152)), F(172, 162, 204), f*(.5+.5*m.seed))*(.84+.18*l)[:, None]
        grass = blend(blend(flat(F(130, 116, 164)), F(212, 188, 188), ease(f*1.7)), F(255, 230, 196), ease(f*1.6-.40)*(.45+.55*m.seed))*(.88+.13*l)[:, None]
        yar = np.where((l < 0)[:, None], F(150, 146, 172), np.where((l > 1.5)[:, None], F(238, 206, 150), blend(flat(F(212, 190, 216)), F(255, 250, 238), ease((l-.55)/.40)))); oats = blend(blend(flat(F(150, 132, 168)), F(222, 194, 186), ease(l*1.6)), F(255, 236, 206), ease(l*2-1))
        k = m.kind[:, None]; c = np.where(k == STEM, stem, np.where(k == GRASS, grass, np.where(k == LEAF, leaf, np.where(k == YARROW, yar, np.where(k == OAT, oats, c)))))
        # The sun stands to the left: that side of every flower head glows warm, the far side stays in lilac shade.
        side = ease(.5-m.p[:, 0]/.052); head = (m.kind == HEAD)[:, None]; c = np.where(head, blend(c*(.90+.10*side)[:, None], F(255, 216, 212), .24*ease(side*1.5-.60)*ease(l*2.2-.25)), c)
        # Low sun from the far left: it rakes along the slope, warms the tops, and lies in slow patches.
        u = .5+X/Y; rake = (1-.62*ease((u-.05)/.95))*ease((Y-2.5)/9); patch = ease(.5+.75*brush(X*.33+4, Y*.20)); warm = each(.34*rake+.22*patch*ease((Y-2)/7))*(.22+.78*tip)
        c = np.where(np.isin(m.kind, (HEAD, STEM, LEAF))[:, None], blend(c, F(250, 204, 240), warm*.62), blend(c, F(255, 228, 208), warm)); c = c*(1-each(.16*(1-patch)*np.exp(-Y/20)))[:, None]*(.80+.20*ease(f*1.8))[:, None]
        c = blend(c, F(232, 208, 240), each(.13*ease((Y-3.2)/2.2)))     # a little haze behind the nearest flowers, so they stand clear
        return blend(c, MIST, each(.22*ease((Y-7)/22)+.50*ease((Y-20)/19)))
def soil(sc, paint):
    a, b = 420, 300; u, y = np.meshgrid(np.linspace(-.62, .62, a), np.r_[1.0, np.geomspace(1.4, 45, b-1)], indexing='ij'); X = u*(y+.4); Z = ground(X, y)-.01; d = drift(X, y); fleck = brush(X*5, y*2.2)
    c = blend(np.broadcast_to(F(214, 190, 190), X.shape+(3,)), F(244, 218, 198), clamp(.5+.6*fleck)); c = blend(c, blend(np.broadcast_to(F(128, 100, 184), X.shape+(3,)), F(150, 128, 190), clamp(.5+.5*fleck)), .88*d); c = c*(.80+.20*ease((y-2.5)/6))[..., None]
    c = blend(c, F(255, 226, 214), .26*(1-.62*ease((.5+u-.05)/.95))*ease((y-3)/9)); c = blend(c, MIST, .34*ease((y-6)/24)+.46*ease((y-20)/19)); p = np.stack([X, y, Z], -1).reshape(-1, 3)
    ob = mesh_object(sc, 'Field | ground', p, grid_tris(a, b), paint, color=True); A.pose(ob, p, c.reshape(-1, 3)); return ob
def add(sc, paint, s, shared):
    soil(sc, paint); field = Field(); P, C = field.pose(s['t'], s); ob = mesh_object(sc, 'Field | lavender', P, field.tris, paint, color=True); A.pose(ob, P, C); shared.update(field=field, field_points=P, field_object=ob)
    # Mist lies along the far edge, so the last flowers melt into the clouds below.
    def edge(width, k):
        def alpha():
            u, v, _ = A.screen(); w = noise(u*6-state('t')*.015, v*11+k, 3., 3, .5); d = v-(u*.093+u*u*.060+.2405)-.016*(w-.5); return vexp(vpow(vabs(d*(1/width)), 2.)*-1.)*(.34+.62*w)
        return alpha
    A.plate(sc, 'Field | far mist', 30, material('Field far mist', lambda: list(srgb(243, 224, 243)), alpha=edge(.022, 0.))); A.plate(sc, 'Field | near mist', 17, material('Field near mist', lambda: list(srgb(246, 226, 240)), alpha=lambda: edge(.030, 5.)()*.42))

def animate(shared, s):
    field = shared['field']; P, _ = field.pose(s['t'], s, music=True); me = shared['field_object'].data
    me.vertices.foreach_set('co', P.ravel()); me.color_attributes['Glow'].data.foreach_set('color', field.color.ravel()); me.update(); shared['field_points'] = P
