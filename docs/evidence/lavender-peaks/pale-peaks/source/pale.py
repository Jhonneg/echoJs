# Lavender Peaks by day: pale layered peaks, a cream sun and a lavender field whose petals become the aurora.
# Reuses the node, mesh and curve helpers of the first concept in ../../petal-aurora/source/scene.py.
import bpy, math, sys
import numpy as np
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/'petal-aurora/source'))
import scene as A
from scene import V, clamp, ease, lerp, vstep, vexp, vabs, vpow, mix3, add3, mul3, noise, attribute, state, material, mesh_object, world, grid_tris, ASPECT, ROOT

NAME = 'Lavender - Pale Peaks'
SUN, SUN_R = (.482, .700), .100
rng = np.random.default_rng(21)
def srgb(*c):
    c = np.asarray(c, float)/255; return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
def blend(a, b, t): return a+(b-a)*np.asarray(t)[..., None]
_t = np.random.default_rng(16).uniform(-1, 1, (512, 512))
def lattice(x, y):
    i, j = np.floor(x).astype(int), np.floor(y).astype(int); a, b = ease(x-i), ease(y-j); i, j = i % 511, j % 511
    return (1-b)*((1-a)*_t[j, i]+a*_t[j, i+1])+b*((1-a)*_t[j+1, i]+a*_t[j+1, i+1])
def brush(x, y): return lattice(x, y)+.48*lattice(2.1*x+24, 2.2*y)+.22*lattice(4.6*x, 4*y+48)

# ------------------------------------------------------------ sky: the art's lilac, warming to cream around the sun
def sky_paint(u, v, warm):
    d = np.hypot((u-SUN[0])*ASPECT*.80, (v-SUN[1]+.03)*1.02); d = d+.020*brush(u*3, v*4)+.008*brush(u*9, v*12)
    stops = [0, .10, .18, .30, .46, .68, .95, 1.3]
    cols = np.array([srgb(255, 240, 219), srgb(254, 236, 218), srgb(252, 232, 226), srgb(246, 223, 238), srgb(233, 211, 246), srgb(218, 199, 247), srgb(204, 189, 245), srgb(192, 181, 242)])
    if warm: cols = np.array([srgb(255, 236, 204), srgb(255, 229, 202), srgb(255, 224, 214), srgb(249, 214, 230), srgb(236, 202, 242), srgb(219, 193, 246), srgb(203, 185, 245), srgb(190, 178, 242)])
    c = np.stack([np.interp(d, stops, cols[:, k]) for k in range(3)], -1)
    # Long, barely-there veils of high cloud, combed by one wind.
    y = v+.16*u+.02*np.sin(7*u); veil = ease((brush(u*2.2, y*12)+.30*brush(u*7, y*30)-.10)*.60)*ease((v-.52)*4)
    c = blend(c, srgb(255, 238, 242), veil*.42*np.exp(-((d-.42)/.42)**2)); c = blend(c, srgb(236, 214, 250), veil*.30)
    # The faint sponge marks of the art's paper.
    c = blend(c, srgb(243, 226, 252), .16*ease((brush(u*26+3, v*20)+.6*brush(u*70, v*52)-.25)*1.1))
    return c*(1+.008*brush(u*60, v*60))[..., None]   # paper grain
def sky_image(warm, w=2400, h=1350, pad=.06):
    u, v = np.meshgrid(np.linspace(-pad, 1+pad, w), np.linspace(-pad, 1+pad, h)); c = sky_paint(u, v, warm)+rng.normal(0, .0016, (h, w, 1))
    n = 'Pale sky'; old = bpy.data.images.get(n)
    if old: bpy.data.images.remove(old)
    im = bpy.data.images.new(n, w, h, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
    im.pixels.foreach_set(np.dstack([c, np.ones((h, w))]).astype('f').ravel()); im.pack(); return im

# ------------------------------------------------------------ ridges: distance, foot of the mist, outline (across, height), crest colour, foot colour, tree height
RIDGES = [
    (165, .480, [(-.07, .655), (-.02, .648), (.02, .612), (.055, .562), (.095, .528), (.14, .488), (.19, .478), (.25, .502), (.30, .512), (.35, .492), (.42, .462), (.66, .455), (.74, .492), (.80, .520), (.85, .532), (.89, .560), (.925, .622), (.952, .682), (.978, .702), (1.0, .690), (1.03, .640), (1.07, .585)], (188, 173, 236), (229, 208, 243), .0075),
    (135, .465, [(-.07, .43), (.28, .44), (.345, .462), (.380, .515), (.400, .578), (.418, .602), (.436, .597), (.452, .578), (.468, .580), (.482, .622), (.497, .690), (.513, .752), (.531, .796), (.550, .850), (.571, .870), (.589, .862), (.602, .822), (.616, .756), (.636, .682), (.648, .625), (.668, .568), (.700, .525), (.745, .500), (.80, .470), (.90, .45), (1.07, .44)], (184, 172, 234), (232, 206, 242), .0115),
    (108, .450, [(-.07, .555), (-.02, .540), (.02, .492), (.07, .458), (.13, .452), (.175, .478), (.208, .532), (.235, .562), (.262, .576), (.290, .572), (.318, .548), (.342, .520), (.375, .478), (.43, .455), (.60, .44), (.72, .452), (.790, .492), (.828, .528), (.852, .582), (.874, .610), (.893, .611), (.915, .582), (.945, .536), (.985, .512), (1.03, .498), (1.07, .495)], (179, 163, 228), (232, 201, 238), .0112),
    (86, .435, [(-.07, .462), (.04, .455), (.085, .485), (.112, .540), (.133, .572), (.150, .577), (.168, .556), (.192, .503), (.235, .462), (.32, .445), (.385, .470), (.418, .522), (.440, .590), (.458, .624), (.474, .627), (.490, .602), (.508, .558), (.535, .524), (.575, .496), (.62, .468), (.69, .446), (.80, .44), (.93, .452), (1.0, .492), (1.07, .515)], (165, 149, 220), (228, 194, 234), .0128),
    (68, .418, [(-.07, .43), (.10, .425), (.165, .440), (.200, .478), (.228, .496), (.262, .500), (.279, .538), (.296, .566), (.316, .568), (.334, .542), (.352, .496), (.392, .458), (.45, .43), (.57, .42), (.625, .440), (.652, .480), (.672, .492), (.688, .548), (.704, .602), (.720, .628), (.735, .625), (.752, .588), (.776, .530), (.812, .484), (.87, .452), (.94, .440), (1.07, .445)], (151, 136, 212), (218, 184, 229), .0148),
    (54, .392, [(-.07, .545), (-.02, .535), (.015, .512), (.042, .468), (.082, .436), (.14, .418), (.20, .420), (.27, .408), (.36, .402), (.420, .418), (.462, .448), (.494, .466), (.520, .463), (.556, .438), (.61, .416), (.70, .405), (.80, .414), (.865, .436), (.910, .446), (.945, .474), (.975, .522), (1.01, .548), (1.07, .565)], (136, 123, 203), (208, 173, 223), .0168)]
def outline(points, u):
    # Monotone cubic through the drawn points, so tops stay round and feet stay concave without overshooting.
    x, y = np.array(points).T; h = np.diff(x); d = np.diff(y)/h; m = np.zeros(len(x)); a, b = 2*h[1:]+h[:-1], h[1:]+2*h[:-1]
    same = d[1:]*d[:-1] > 0; m[1:-1][same] = ((a+b)[same])/(a[same]/d[:-1][same]+b[same]/d[1:][same]); m[0], m[-1] = d[0], d[-1]
    i = np.clip(np.searchsorted(x, u)-1, 0, len(h)-1); t = clamp((u-x[i])/h[i]); w = h[i]
    return y[i]*(1+2*t)*(1-t)**2+m[i]*w*t*(1-t)**2+y[i+1]*t*t*(3-2*t)+m[i+1]*w*t*t*(t-1)
def crest(layer, u):
    v = sum(w*outline(RIDGES[layer][2], u+o) for o, w in ((-.013, .16), (-.0065, .22), (0, .24), (.0065, .22), (.013, .16)))   # no corners
    return v+.0062*brush(u*15+31*layer, np.full_like(u, 3.+layer))+.0022*brush(u*62+layer*9, np.full_like(u, 8.))
def ridge_color(layer, u, v, top, warm):
    y, foot, _, hi, lo, _ = RIDGES[layer]; hi, lo = srgb(*hi), srgb(*lo); depth = np.maximum(top-v, 0); rise = np.maximum(top-foot, .02)
    wander = brush(u*7+layer*3, v*6+layer); fall = ease(depth*(1+.16*wander)/(.075+.78*rise)); c = blend(np.broadcast_to(hi, u.shape+(3,)), lo, fall**.80)
    # Broad ribs run down from the crest. The side towards the sun is warm, the other cool, and both melt into the mist.
    e = .010; slope = (crest(layer, u+e)-crest(layer, u-e))/(2*e); side = np.tanh(slope*np.tanh((u-SUN[0])/.10)*.55)
    near = np.exp(-np.hypot((u-SUN[0])*ASPECT, v-SUN[1])*2.0); lean = u*(30-2*layer)-np.tanh(slope*.6)*depth*13; ribs = lattice(lean+layer*7, depth*7+layer)+.45*lattice(lean*2.3+9, depth*13+layer*5)
    c = blend(c, srgb(255, 222, 222), clamp(side*.55+.30*ribs)*(1-fall)*(.13+.62*near)*(1.2 if warm else 1)); c = blend(c, hi*.90, clamp(-side*.35-.55*ribs)*(1-fall)*.34)
    # Sponged paint: soft-edged flecks, paler and deeper than the wash, as on the original picture.
    s = 1+.10*layer; fleck = brush(u*96/s+layer*13, v*66/s)+.8*brush(u*230/s, v*160/s+layer); c = blend(c, blend(hi, lo, .62), .26*ease((fleck-.15)*1.7)*(1-.5*fall)); c = blend(c, hi*.94, .24*ease((-fleck-.20)*1.7)*(1-.75*fall))
    c = blend(c, srgb(255, 218, 226), np.exp(-depth*105)*near**1.6*.80)       # a thin lit edge around the sun
    return c*(1+.010*brush(u*95+layer, v*80))[..., None]
def conifer(u, v, h, y):
    # Three jagged tiers, as (u, v) triangles in units of the tree's height.
    P = np.array([[-.06, -.25], [.06, -.25], [0, 1.], [-.21, .02], [.21, .0], [0, .62], [-.155, .30], [.165, .28], [0, .86]]); k = len(u)
    du = P[None, :, 0]*h[:, None]*(.8+.5*rng.random((k, 1))); dv = P[None, :, 1]*h[:, None]
    return world(u[:, None]+du/ASPECT, v[:, None]+dv, np.full((k, 9), float(y))).reshape(-1, 3), (np.arange(9)[None]+9*np.arange(k)[:, None]).ravel(), np.repeat(v, 9), np.repeat(u, 9), du.ravel()
def ridges(sc, paint, warm):
    n, m = 1800, 120
    for L, (y, foot, _, hi, lo, tree) in enumerate(RIDGES):
        u = np.linspace(-.06, 1.06, n); top = crest(L, u); f = np.linspace(0, 1, m)**1.25
        U = np.repeat(u[:, None], m, 1); T = np.repeat(top[:, None], m, 1); W = T-f[None]*(T-.27); P = world(U, W, np.full_like(U, float(y))).reshape(-1, 3)
        ob = mesh_object(sc, f'Ridge {L+1}', P, grid_tris(n, m), paint, color=True); A.pose(ob, P, ridge_color(L, U, W, T, warm).reshape(-1, 3))
        # A fine uneven fringe on the crest: mostly low trees, a taller one here and there, thinning out in places.
        k = int(1.12/(tree*.15)); a = rng.uniform(-.05, 1.05, k); stand = .62+.38*np.tanh(1.6*brush(a*34, a*0+L)+.5); ha = tree*(.32+.62*rng.random(k)**2.4)*stand; ta = crest(L, a)-ha*.12
        # Groves gather in patches down the slopes and sink into the mist.
        g = int(k*8.0); b = rng.uniform(-.05, 1.05, g); tb = crest(L, b); down = .004+rng.random(g)**1.35*(.02+.62*np.maximum(tb-foot, 0)); vb = tb-down
        keep = brush(b*17+L*5, vb*22+L)+.5*brush(b*48, vb*60) > .12+.42*rng.random(g); b, tb, down = b[keep], tb[keep], down[keep]
        uu, vv, hh = np.r_[a, b], np.r_[ta, tb-down], np.r_[ha, tree*(.34+.34*rng.random(len(b)))]; o = np.argsort(-vv); uu, vv, hh = uu[o], vv[o], hh[o]
        p, tris, pv, pu, du = conifer(uu, vv, hh+.0008, y-.4); ct = crest(L, pu); c = ridge_color(L, pu, np.minimum(pv, ct), ct, warm); sunk = ease((ct-pv)/(.03+.60*np.maximum(ct-foot, 0)))
        lit = np.where((du > 0) == (SUN[0] > pu), .965, .835); c = c*lerp(lit, 1, sunk*.80)[:, None]
        # Later trees stand a little nearer so each overlaps the one above it.
        p *= (1-np.repeat(np.arange(len(uu)), 9)/len(uu)*.004)[:, None]
        t = mesh_object(sc, f'Trees {L+1}', p, tris, paint, color=True); A.pose(t, p, c)
        def mist(L=L, foot=foot):
            def alpha():
                uu, vv, _ = A.screen(); t = state('t'); w = noise(uu*3.4+L*7-t*.02, vv*13+L*3, t*.03+L, 4, .55); rise = (noise(uu*5.+L*4, 2.+L, t*.02, 2, .5)-.5)*.055
                band = vexp(vpow(vabs(vv-(foot+.006)-rise)*(1/(.044+.003*L)), 2.)*-1.); return band*(.16+.62*vstep(.36, .70, w))*(.80-.05*L)
            return alpha
        col = srgb(*((252, 231, 237) if L < 3 else (243, 219, 242)))
        A.plate(sc, f'Mist {L+1}', y-1.5, material(f'Pale mist {L+1}', lambda col=col: list(col), alpha=mist()))

# ------------------------------------------------------------ the field: loose rows of lavender falling away towards the valley
def ground(x, y): return -1.16-.046*y+.055*np.sin(.55*x+.31*y)+.10*np.sin(.13*y+.9)*np.minimum(1, y/12)+.0009*x*x-.0016*np.maximum(y-34, 0)**2
def row_x(r, y): return r*1.10+.30*np.sin(.16*y+.5*r*.2)+.0042*y*y*.35
def spike(detail, seed):
    # A lavender head, seen from the front: separated whorls of small round buds on a bare stem, with a few pale florets open.
    P, L, T = [], [], []; g = np.random.default_rng(seed); n = (8, 6, 4, 0)[detail]
    if detail == 3:         # far away: a bumpy silhouette
        z = np.linspace(.70, 1, 6); w = np.array([.014, .040, .030, .040, .026, .004])
        P = [[e*b, 0, a] for a, b in zip(z, w) for e in (-1, 1)]; L = np.repeat([.15, .45, .40, .62, .72, .85], 2); T = [2*i+j for i in range(5) for j in (0, 1, 3, 0, 3, 2)]
        return np.array(P), np.array(L), np.array(T)
    levels = np.r_[.635+.02*g.random(), .715+.265*(np.arange(n-1)/(n-2))**.90]
    for k, z in enumerate(levels):
        s = k/(n-1); R = .0215*(.70 if k == 0 else 1-.70*max(s-.25, 0)**1.3); size = (.047, .058, .088)[detail]*(.80 if k == 0 else 1-.25*s); wide = (.0106, .0150, .027)[detail]*(1-.22*s); count = (8, 5, 3)[detail]-(k in (0, n-1))
        for a in np.arange(count)*math.tau/count+k*.9+g.uniform(-.25, .25, count):
            if math.sin(a) > .55 and detail: a += math.pi     # nothing behind the stem needs drawing at a distance
            if math.sin(a) > .80: continue
            out = .56-.30*s+g.uniform(-.12, .12); c = np.array([math.cos(a)*R, math.sin(a)*R, z+g.uniform(-.004, .004)]); t = np.array([-math.sin(a), math.cos(a), 0]); up = np.array([math.cos(a)*out, math.sin(a)*out, math.sqrt(1-min(out, .95)**2)]); b = len(P)
            lit = .22+.20*abs(math.cos(a))+.30*s
            if detail == 0: # a bud: narrow at the stem, round at the tip
                P += [c-up*size*.35, c+up*size*.12+t*wide*.80, c+up*size*.46+t*wide*.78, c+up*size*.70, c+up*size*.46-t*wide*.78, c+up*size*.12-t*wide*.80]; L += [.0, lit*.75, lit+.10, lit+.26, lit+.02, lit*.55]; T += [b, b+1, b+5, b+1, b+2, b+5, b+2, b+4, b+5, b+2, b+3, b+4]
            else: P += [c-up*size*.40, c+up*size*.18+t*wide, c+up*size*.62, c+up*size*.18-t*wide]; L += [.04, lit*.95, lit+.30, lit*.70]; T += [b, b+1, b+2, b, b+2, b+3]
        if detail < 2 and g.random() < (.62, .20)[detail]:      # an open floret: two pale lobes above, one below
            for a in g.uniform(math.pi*1.02, math.pi*1.98, (2, 1)[detail]):
                c = np.array([math.cos(a)*R*1.75, math.sin(a)*R*1.75, z+.016]); f = (.0105, .013)[detail]*(1-.2*s); b = len(P)
                P += [c, c+[-f, 0, f*.55], c+[-f*.35, 0, f*1.15], c+[f*.35, 0, f*1.15], c+[f, 0, f*.55], c+[0, 0, -f*.95]]; L += [.60, .90, .97, .97, .90, .80]; T += [b, b+1, b+2, b, b+3, b+4, b, b+5, b+1, b, b+4, b+5]
    return np.array(P), clamp(np.array(L)), np.array(T)
class Field:
    def __init__(m):
        def stalk(n): return np.array([[x, 0, (z+e)/n] for z in range(n) for x, e in ((-1, 0), (1, 0), (1, 1), (-1, 1))], 'f'), np.array([[4*i, 4*i+1, 4*i+2, 4*i, 4*i+2, 4*i+3] for i in range(n)]).ravel()
        x, y = [], []
        for row in range(-34, 35):
            yy = np.arange(2.3, 47, .50); yy = yy+rng.uniform(-.13, .13, len(yy)); xx = row_x(row, yy)+rng.normal(0, .06, len(yy)); ok = np.abs(xx) < .58*yy+.7; x.append(xx[ok]); y.append(yy[ok])
        x, y = np.concatenate(x), np.concatenate(y); tilt = rng.normal(0, .07, (len(x), 2)); big = .86+.30*rng.random(len(x)); hue = rng.random(len(x))
        # Every clump is a soft dome: stems rise from a small crown and fan out, the outer ones shorter and lower.
        count = np.interp(y, [2, 7, 16, 28, 46], [40, 40, 30, 18, 12]).astype(int); i = np.repeat(np.arange(len(x)), count); n = len(i); a, q = rng.uniform(0, math.tau, n), rng.random(n)**.58
        size = big[i]; rx, ry = x[i]+.15*np.cos(a)*q*size, y[i]+.15*np.sin(a)*q*size; h = (.60-.10*q**2+.060*rng.normal(size=n)+.07*(rng.random(n) < .10))*size*np.interp(ry, [2, 46], [1, 1.10])
        fan = q*np.interp(ry, [16, 32], [.54, .26]); lean, away = np.cos(a)*fan+tilt[i, 0]+.05*rng.normal(size=n), np.sin(a)*fan+tilt[i, 1]
        # A few taller stems lean in at the lower corners.
        k = 14; side = np.arange(k) < 8; e = rng.random(k); fu = np.where(side, 1.01-.17*e, -.01+.13*e); fy = rng.uniform(2.3, 3.0, k); tall = np.where(side, .30-.75*(1.01-fu), .22-.7*(fu+.01))+.035*rng.normal(size=k); fx = (fu-.5)*fy; fz = np.full(k, -1.18); fh = np.maximum((tall-.5)/ASPECT*fy-fz, .2)
        root = np.r_[np.c_[rx, ry, ground(rx, ry)], np.c_[fx, fy, fz]]; h = np.r_[h, fh]; lean = np.r_[lean, .10*rng.normal(size=k)-.10*np.sign(fu-.5)]; away = np.r_[away, np.zeros(k)]; clump = np.r_[hue[i], rng.random(k)]; q = np.r_[q, .4*rng.random(k)]
        parts, tris, base, own = [], [], 0, 0; m.X, m.Y = [], []
        def plant(shape, rt, hh, ln, aw, cl, qq):
            nonlocal base, own
            P, lum, T = shape; k, nv = len(rt), len(P); I = np.repeat(np.arange(k), nv); P = np.tile(P, (k, 1)).astype('f'); P[:, 0] *= np.where(rng.random(k) < .5, -1, 1)[I]
            parts.append(np.c_[P, np.tile(lum, k), rt[I], hh[I], ln[I], cl[I], rng.random(k)[I], qq[I], aw[I], I+own].astype('f')); tris.append((T[None]+base+nv*np.arange(k)[:, None]).ravel()); base += nv*k; own += k; m.X.append(rt[:, 0]); m.Y.append(rt[:, 1])
        near = np.digitize(root[:, 1], [7.5, 17, 29]); pick = rng.integers(0, 3, len(root))
        for g in range(4):
            sp, st = stalk((4, 2, 1, 1)[g])
            for v in range((3, 3, 2, 1)[g]):
                hp, hl, tr = spike(g, 10*g+v); w = (1.0, 1.08, 1.20, 1.45)[g]; idx = np.flatnonzero((near == g) & (pick % (3, 3, 2, 1)[g] == v))
                plant((np.vstack([sp, hp*[w, w, 1]]), np.r_[np.full(len(sp), -1.), hl], np.r_[st, tr+len(sp)]), root[idx], h[idx], lean[idx], away[idx], clump[idx], q[idx])
        # Silvery leaves fill the foot of every clump, then fine pale grass between the rows.
        foot = np.flatnonzero(y < 26); own_ = np.repeat(foot, np.interp(y[foot], [2, 26], [34, 7]).astype(int)); k = len(own_); bx, by = x[own_]+rng.normal(0, .10, k), y[own_]+rng.normal(0, .10, k); sp, st = stalk(2); sp = sp*[1.8, 1, 1]
        plant((sp, np.full(len(sp), -3.), st), np.c_[bx, by, ground(bx, by)], .17+.17*rng.random(k), .75*rng.normal(size=k), np.zeros(k), rng.random(k), np.zeros(k))
        k = 11000; gy = 1.9+34*rng.random(k)**1.6; gx = rng.uniform(-.62, .62, k)*(gy+.6); sp, st = stalk(2)
        plant((sp, np.full(len(sp), -2.), st), np.c_[gx, gy, ground(gx, gy)], .05+.10*rng.random(k), .4*rng.normal(size=k), np.zeros(k), rng.random(k), np.zeros(k))
        d = np.vstack(parts); m.tris = np.concatenate(tris); m.p, m.lum, m.root, m.h, m.lean, m.clump, m.seed, m.q, m.away = d[:, :3], d[:, 3], d[:, 4:7], d[:, 7], d[:, 8], d[:, 9], d[:, 10], d[:, 11], d[:, 12]
        m.own = d[:, 13].astype(int); m.X, m.Y = np.concatenate(m.X), np.concatenate(m.Y); m.head = np.flatnonzero(m.lum >= 0)
    def pose(m, t, s):
        x, y, z = m.root.T; f = clamp(m.p[:, 2]); X, Y = m.X, m.Y; wave = (.10*np.sin(1.15*X+.55*Y-1.9*t+1.2*np.sin(.35*Y))-.50*s['gust']*(.75+.25*np.sin(2.2*X+.8*Y-7*t))).astype('f')[m.own]
        ang = (wave+.05*np.sin(3.1*x-2.*y-4.*t+6*m.seed)+m.lean)*f*(.62+.38*f); back = m.away*f*(.62+.38*f)
        r = m.p[:, 2]*m.h; w = np.where(m.lum < 0, m.p[:, 0]*np.interp(y, [1, 5, 17, 46], [.0021, .0027, .0060, .011]).astype('f')*(1-.45*f), m.p[:, 0]*m.h)
        ca, sa = np.cos(ang), np.sin(ang); up = r*np.cos(back); P = np.stack([x+w*ca+up*sa, y+m.p[:, 1]*m.h+r*np.sin(back), z-w*sa+up*ca], -1)
        P[:, 2] = np.where(m.lum == -2, P[:, 2]-.01, P[:, 2])
        return P, m.paint(x, y, f, s, P)
    def paint(m, x, y, f, s, P):
        F = lambda *c: srgb(*c).astype('f'); flat = lambda c: np.broadcast_to(c, x.shape+(3,)); each = lambda v: v.astype('f')[m.own]
        bloom = s['bloom']; k = m.lum; tip = ease((f-.35)/.65); X, Y = m.X, m.Y
        dark, mid, light = F(98, 78, 176), F(160, 129, 223), F(233, 207, 251)
        if bloom: dark, mid, light = F(104, 68, 180), F(164, 106, 216), F(238, 192, 247)
        c = blend(blend(flat(dark), mid, ease(k*2)), light, ease(k*1.7-.70)*(.60+.40*m.seed))
        drift = brush(X*.20+7, Y*.13); c = blend(c, F(208, 134, 214), .26*each(clamp(drift))+.12*m.seed); c = blend(c, F(128, 122, 222), .34*each(clamp(-drift))+.14*(1-m.clump))
        c = blend(c, F(252, 228, 247), .55*(k > .93)); inside = 1.05-.24*m.q**2-.16*clamp(-m.away*1.5)*(1-.3*tip); c = c*(inside*(.90+.10*ease((f-.62)/.3)))[:, None]     # crowns of the domes are lit, their near sides fall into shade
        stem = blend(flat(F(98, 96, 150)), F(156, 164, 182), ease(f*1.35)); leaf = blend(flat(F(98, 96, 150)), F(160, 164, 190), f*(.5+.5*m.seed)); grass = blend(flat(F(118, 108, 168)), F(196, 184, 210), f*(.4+.6*m.seed))
        c = np.where((k == -1)[:, None], stem, np.where((k == -2)[:, None], grass, np.where((k == -3)[:, None], leaf, c)))
        # Sunlight lies along the field under the sun and in slow patches; distance softens everything into the mist.
        lane = np.exp(-((.5+X/Y-SUN[0]-.02)/.17)**2)*ease((Y-4)/14); patch = ease(.5+.75*brush(X*.33+4, Y*.20))
        c = blend(c, F(255, 226, 224), each(.44*lane+.20*patch*ease((Y-3)/8))*(.30+.70*tip)); c = c*each(1-.20*(1-patch)*np.exp(-Y/22))[:, None]
        return blend(c, F(227, 203, 241), each(.42*ease((Y-6)/26)+.40*ease((Y-22)/22)))
def soil(sc, paint):
    u, y = np.meshgrid(np.linspace(-.66, .66, 260), np.r_[1.0, np.geomspace(1.4, 52, 240)], indexing='ij'); X = u*(y+.5); Z = ground(X, y)-.015; p = np.stack([X, y, Z], -1).reshape(-1, 3)
    c = blend(np.broadcast_to(srgb(112, 100, 164), X.shape+(3,)), srgb(142, 126, 184), .5+.5*brush(X*2, y*1.3)); c = blend(c, srgb(227, 203, 241), .34*ease((y-6)/26)+.60*ease((y-22)/22))
    ob = mesh_object(sc, 'Field | ground', p, grid_tris(260, 241), paint, color=True); A.pose(ob, p, c.reshape(-1, 3)); return ob

# ------------------------------------------------------------ the petals' course and the curtain they hang as
A.COURSE = np.array([[.98, .24, 3.2], [.86, .335, 4.4], [.69, .395, 6.8], [.50, .405, 11], [.31, .405, 19], [.175, .455, 34], [.125, .56, 50],
                     [.155, .70, 90], [.245, .835, 130], [.365, .900, 150], [.49, .905, 152], [.60, .845, 152], [.70, .750, 152], [.795, .690, 152], [.89, .695, 152], [.985, .755, 152], [1.10, .84, 152]])
_c = A.COURSE.copy(); _c[:, 2] = np.log(_c[:, 2]); A.PATH = A.catmull(_c)
A.tall = lambda s: .02+.40*ease((s-.50)/.20)
def hang(s, t, back=False):
    # The hem of a hanging cloth: it doubles back on itself in soft folds, and dips where a fold swings towards the viewer.
    u, v, _ = A.course(s, t); k = ease((s-.50)/.13)*(1.25 if back else 1); f = math.tau*(27*s+.55*np.sin(11*s+.4)+.22*np.sin(31*s))+.55*t+(2.1 if back else 0)
    if back: u, v = u+.030, v+.070+.018*np.sin(9*s+1)
    big = .78+.42*np.sin(15*s+1.1); return u+k*big*.0078*np.sin(f), v-k*(big*.0095*np.cos(f+.5)+.012*np.sin(math.tau*7.3*s+.55*t)), .5+.5*np.cos(f-.35)*k
def sway(s, h, t):
    # The cloth hangs in a breeze: each strand leans, and bends a little more the higher it goes.
    return h*(.050+.022*np.sin(17*s+.7*t))+.011*np.sin(4.2*h+24*s-.9*t)*ease(h*2.5)
PETAL = [srgb(150, 70, 204), srgb(184, 76, 196), srgb(116, 78, 210), srgb(208, 106, 204), srgb(166, 96, 226)]
class Petals:
    N = 44000
    def __init__(m, field):
        n = m.N; idx = field.head; r = field.root[idx]; u, v = .5+r[:, 0]/r[:, 1], .5+r[:, 2]/r[:, 1]*ASPECT; ok = (u > -.02) & (u < 1.02) & (v > -.35) & (field.p[idx, 2] > .6) & (r[:, 1] < 22); idx, u, v = idx[ok], u[ok], v[ok]
        cell = np.floor(u*16)*50+np.floor(v*40); _, inv, cnt = np.unique(cell, return_inverse=True, return_counts=True); w = 1/cnt[inv]
        m.i = idx[rng.choice(len(idx), n, p=w/w.sum())]; m.r = rng.random((n, 9)); m.g = rng.normal(size=(n, 3)); m.tint = np.array(PETAL)[(m.r[:, 6]*5).astype(int)]
    def pose(m, t, field):
        # Still: the whole journey at once. Most petals hang in the curtain, a river feeds it, a few are only now leaving their flowers.
        r, g = m.r, m.g; p = field[m.i]; u0, v0, y0 = .5+p[:, 0]/p[:, 1], .5+p[:, 2]/p[:, 1]*ASPECT, p[:, 1]
        sky, late = r[:, 0] < .71, r[:, 0] > .95
        # The river gathers slowly, thins where it passes the middle ridges and thickens again on the climb.
        q = np.linspace(0, .60, 400); dens = ease((q+.02)/.13)*(1-.60*np.exp(-((q-.205)/.075)**2))*(1-.25*ease((q-.45)/.15)); cdf = np.cumsum(dens); cdf /= cdf[-1]; d = np.interp(r[:, 1], cdf, q)
        # A petal just leaving its flower joins the river a little downstream of where it grew.
        near = A.course(np.linspace(0, .36, 200), t)[0]; join = np.interp(-(u0-.10-.10*r[:, 3]), -near, np.linspace(0, .36, 200)); d = np.where(late, join, d)
        # In the sky petals thread themselves on strands, crowded at the hem and sparse above.
        a = .485+.515*r[:, 1]; strand = np.round(a/.0032)*.0032; a = np.where(r[:, 2] < .86, strand+(a-strand)*.10, a); d = np.where(sky, a, d)
        cu, cv, cy = A.course(d, t); hu, hv, fold = hang(d, t)
        spread = np.interp(d, [0, .12, .28, .42, .55, 1], [.100, .066, .040, .029, .016, .003]); tw = 7*d+r[:, 8]*math.tau; rad = np.abs(g[:, 0]); flat = 1-.35*np.exp(-((d-.205)/.09)**2)
        H = A.tall(d); up = np.where(sky, r[:, 7]**2.3*H*.92, 0); hemmed = np.where(sky, ease((d-.485)/.10), 0); cu, cv = lerp(cu, hu, hemmed), lerp(cv, hv, hemmed)
        u = cu+spread*(rad*np.cos(tw)*.75+.25*g[:, 1])+hemmed*sway(d, up/np.maximum(H, .01), t); v = cv+spread*flat*(rad*np.sin(tw)*.9+.35*g[:, 2])+up; y = cy*(1-.02*r[:, 5])
        w = np.where(late, r[:, 2]**1.4*.9, 1); arc = np.where(late, np.sin(w*math.pi)*.035, 0); u, v, y = lerp(u0, u, ease(w)), lerp(v0, v, w)+arc, np.exp(lerp(np.log(y0), np.log(y), w))
        a, b = A.course(d+.004, t)[:2]; dirn = np.arctan2(b-A.course(d, t)[1], (a-A.course(d, t)[0])*ASPECT)
        ang = np.where(hemmed > .5, -.20+.42*g[:, 1], dirn-math.pi/2+.55*g[:, 1]); flip = .25+.75*np.abs(np.cos(30*r[:, 4])); size = np.interp(y, [3, 6, 14, 34, 90, 152], [.0120, .0086, .0062, .0050, .0040, .0033])*(.55+.9*r[:, 5])*np.where(sky, 1-.55*up/np.maximum(H, .01), 1)
        P = A.SHAPE[None]*size[:, None, None]; X = P[..., 0]*flip[:, None]; Z = P[..., 1]*1.25; ca, sa = np.cos(ang)[:, None], np.sin(ang)[:, None]
        pts = world(u[:, None]+(X*ca-Z*sa)/ASPECT, v[:, None]+X*sa+Z*ca, np.repeat(y[:, None], 6, 1))
        # Sunlight passes through the thin ones; edge-on petals stay deep.
        glow = np.exp(-np.hypot((u-SUN[0])*ASPECT, v-SUN[1])*3.2); lit = clamp((flip-.55)*1.5)*(.20+.75*glow)+.16*(r[:, 3] > .8)
        c = blend(m.tint, srgb(255, 200, 230), lit); c = blend(c, srgb(214, 178, 240), .30*ease((y-10)/140))
        # On the cloth they take its colours: orchid at the hem, violet, then periwinkle, paler as they rise.
        hi = (up/np.maximum(H, .01))[:, None]; cloth = np.where(hi < .35, lerp(srgb(196, 84, 200), srgb(138, 88, 222), clamp(hi/.35)), lerp(srgb(138, 88, 222), srgb(124, 132, 238), clamp((hi-.35)/.5)))
        c = blend(c, blend(cloth, srgb(255, 222, 238), .60*fold*(r[:, 4] > .35)), .80*hemmed)
        return pts.reshape(-1, 3), np.repeat(c, 6, 0)*np.tile([.86, .95, 1.04, 1.08, 1.0, .92], m.N)[:, None]

def build(bloom):
    old = bpy.data.scenes.get(NAME+(' | aurora' if bloom else ' | calm'))
    if old:
        for o in list(old.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.scenes.remove(old)
    sc = bpy.data.scenes.new(NAME+(' | aurora' if bloom else ' | calm')); A.make_state(); g = bpy.data.node_groups['Lavender state']
    s = dict.fromkeys(A.STATE, 0.); s.update(t=10. if bloom else 0., gust=.55 if bloom else 0., bloom=bloom, aurora=1., front=1.1, river=1.)
    for k in A.STATE: g.nodes[k].outputs[0].default_value = s[k]
    cam = bpy.data.cameras.new('Pale | 36 mm'); cam.lens = 36; cam.clip_end = 500; co = bpy.data.objects.new('Pale | 36 mm', cam); co.rotation_euler = (math.pi/2, 0, 0); sc.collection.objects.link(co); sc.camera = co
    paint = material('Pale paint', lambda: attribute('Glow')); im = sky_image(bloom)
    A.plate(sc, 'Sky', 210, material('Pale sky', lambda: A.sample(im, *A.screen()[:2])[0]))
    def sun_shape():
        u, v, _ = A.screen(); a, b = (u-SUN[0])*ASPECT, v-SUN[1]; r = V.op('SQRT', a*a+b*b); return r, 1-vstep(SUN_R-.0028, SUN_R+.0028, r)
    def sun_color(): return mix3(srgb(255, 236, 214), srgb(255, 253, 242), sun_shape()[1])
    def sun_alpha():
        r, disc = sun_shape(); return V.op('MAXIMUM', disc, vexp((r-SUN_R)*-13.)*(.60 if bloom else .52)+vexp((r-SUN_R)*-4.5)*.22)
    A.plate(sc, 'Sun', 200, material('Pale sun', sun_color, alpha=sun_alpha))
    ridges(sc, paint, bloom); soil(sc, paint); field = Field(); P, C = field.pose(s['t'], s)
    ob = mesh_object(sc, 'Field | lavender', P, field.tris, paint, color=True); A.pose(ob, P, C)
    # Morning mist lies where the far rows meet the first hills.
    def edge_mist():
        u, v, _ = A.screen(); w = noise(u*5-state('t')*.015, v*9, 3., 3, .5); return vexp(vpow(vabs(v-.408-.012*(w-.5))*(1/.026), 2.)*-1.)*(.50+.55*w)
    A.plate(sc, 'Mist | field edge', 24, material('Pale edge mist', lambda: list(srgb(240, 217, 242)), alpha=edge_mist))
    if bloom:
        def veil(back):
            def parts():
                a, h, fold = attribute('Along'); t = state('t'); k = 40. if back else 0.; ray = noise(a*260+k, h*.5-t*.08, t*.3, 2, .5); soft = noise(a*46+k, h*.8, t*.2, 2, .5); return a, h, fold, vstep(.25, .75, ray), vstep(.25, .75, soft)
            def color():
                a, h, fold, ray, soft = parts(); u, v, _ = A.screen(); c = mix3(srgb(204, 78, 204), srgb(142, 78, 226), vstep(.02, .30, h)); c = mix3(c, srgb(112, 120, 240), vstep(.22, .74, h))
                dx, dy = (u-SUN[0])*ASPECT, v-SUN[1]; near = vexp((dx*dx+dy*dy)*-5.); hem = vexp(vpow(vabs(h-.035)*30., 2.)*-1.)
                # Folds that turn to the sun let it through; the rest keep their colour.
                return mix3(c, srgb(255, 226, 240), V.op('MINIMUM', fold*(.13+.42*near)+hem*.26+ray*fold*.10, .92))
            def alpha():
                a, h, fold, ray, soft = parts(); body = vexp(h*-1.05)*vstep(0., .06, h)*(1-vstep(.45, 1., h)); hem = vexp(vpow(vabs(h-.035)*30., 2.)*-1.)
                return V.op('MINIMUM', (body*(.60+.62*ray+.22*soft)*(1-.16*fold)+hem*.16)*vstep(.485, .62, a)*(.38 if back else 1.), .85)
            return color, alpha
        G = grid_tris(A.SN, A.HN)
        for back in (True, False):
            along = np.linspace(.475, 1, A.SN); h = np.linspace(0, 1, A.HN); hu, hv, fold = hang(along, s['t'], back); rise = h[None]*A.tall(along)[:, None]
            U, W = hu[:, None]+sway(along[:, None], h[None], s['t']), hv[:, None]-.012+rise; col, al = veil(back); uv = np.c_[np.repeat(along, A.HN), np.tile(h, A.SN)]
            o = mesh_object(sc, 'Aurora | veil'+(' behind' if back else ''), world(U, W, np.full_like(U, 153.5 if back else 152.5)).reshape(-1, 3), G, material('Petal veil'+(' behind' if back else ''), col, alpha=al), uv=uv)
            o.data.color_attributes['Along'].data.foreach_set('color', np.c_[uv, np.repeat(fold, A.HN), np.ones(len(uv))].astype('f').ravel())
        p, uv = A.river(s['t'])
        def flow():
            a, h, _ = attribute('Along'); d = vabs(h-.5)*2; th = vstep(.36, .72, noise(a*11-state('t')*2.3, h*7, 2., 3, .6)); return vexp(d*d*-4.2)*(1-vstep(.7, 1., d))*(.10+.34*th)*vstep(.02, .14, a)*(1-vstep(.50, .62, a))
        mesh_object(sc, 'River | tint', p, G, material('Petal river', lambda: list(srgb(186, 88, 206)), alpha=flow), uv=uv)
        petals = Petals(field); p, c = petals.pose(s['t'], P); o = mesh_object(sc, 'Petals', p, (A.FAN[None]+6*np.arange(petals.N)[:, None]).ravel(), paint, color=True); A.pose(o, p, c)
    r = sc.render; r.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 48; r.resolution_x, r.resolution_y, r.fps = 1920, 1080, 24; sc.view_settings.view_transform = 'Standard'; r.use_motion_blur = False
    return sc
