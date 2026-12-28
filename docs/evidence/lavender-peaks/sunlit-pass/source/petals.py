# The petals: they leave the lavender at the lower right, stream left over the sea of clouds, swing back to the mountain,
# climb its ridge to the summit, and curl off it into the sky, where they hang as a curtain of silk above the sun.
from layout import *
rng = np.random.default_rng(71)
# u, v, distance. The first ten points are the river, up to the top of the curl; the rest are the hem of the curtain.
RIVER = [[1.02, .195, 3.0], [.88, .290, 4.4], [.71, .355, 7.2], [.53, .388, 13], [.36, .392, 24], [.235, .420, 38], [.225, .478, 52], [.330, .515, 68],
         [.460, .553, 82], [.590, .643, 90], [.690, .752, 95], [.752, .848, 98], [.790, .920, 102], [.775, .962, 130]]
HEM = [[.715, .945, 190], [.640, .872, 214], [.545, .815, 215], [.445, .806, 215], [.345, .848, 215], [.245, .868, 215], [.150, .850, 215], [.050, .832, 215], [-.050, .850, 215], [-.13, .87, 215]]
def _path():
    c = np.array(RIVER+HEM, float); c[:, 2] = np.log(c[:, 2]); q = A.catmull(c); g = np.linspace(0, 1, len(q)); i = np.argmin(np.hypot((q[:, 0]-RIVER[-1][0])*ASPECT, q[:, 1]-RIVER[-1][1]))
    s = np.linspace(0, 1, 1400); g2 = np.interp(s, [0, .5, 1], [0, g[i], 1]); return np.stack([np.interp(g2, g, q[:, k]) for k in range(3)], 1)       # s = .5 is the top of the curl
PATH = _path(); G = np.linspace(0, 1, len(PATH)); near_u = lambda u, a, b: float(G[a:b][np.argmin(np.abs(PATH[a:b, 0]-u))])
TURN = float(G[:700][np.argmin(PATH[:700, 0])]); FOOT = near_u(.42, int(TURN*1400), 700)                                                  # the swing on the left, the foot of the climb
def course(s, t):
    u, v, d = [np.interp(s, G, PATH[:, k]) for k in range(3)]; k = ease((s-.50)/.16); climb = np.exp(-((s-.44)/.07)**2)
    # The hem folds back on itself slowly, as a curtain does; the river breathes a little, less where it follows the rock.
    return u+k*(.017*np.sin(34*s-1.1*t)+.007*np.sin(83*s+1.7*t)), v+(1-k)*(1-.6*climb)*.009*np.sin(24*s-2.6*t)+k*(.009*np.sin(23*s-.9*t+1)+.005*np.sin(61*s+1.3*t)), np.exp(d)
def tall(s): return .02+.44*ease((s-.50)/.17)
def silk(s, h, t, back=False):
    # Hanging silk: broad folds that double back over themselves, sweep sideways as they rise, and lift and drop the hem.
    u, v, _ = course(s, t); k = ease((s-.51)/.14); f = math.tau*(21*s+.95*np.sin(9*s+.4)+.24*np.sin(23*s))+.45*t+2.9*h**1.4+.8*h*np.sin(6*s+.2*t)
    if back: u, v, f = u-.030, v+.060+.018*np.sin(9*s+1), .80*f+2.1
    lean = h**1.5*(.075+.030*np.sin(11*s+.5*t))+.010*np.sin(3.4*h+16*s-.7*t)*ease(h*2)
    return u+k*(.020*(.85+.45*np.sin(13*s+1.1))*(1-.2*h)*np.sin(f)+lean), v-.012-k*.014*np.cos(f+.6)*(1-.6*h)+h*tall(s), f

TINT = np.array([srgb(182, 88, 210), srgb(172, 134, 236), srgb(222, 108, 190), srgb(244, 158, 208), srgb(148, 98, 226), srgb(206, 122, 226)])
# One petal: a point at the foot, a midrib and two soft edges, a rounded tip. Rows run along its length.
_z = np.array([-.28, .06, .34]); _w = np.array([.20, .31, .22])
LEAF = np.array([[0, -.5]]+[[e*w, z] for z, w in zip(_z, _w) for e in (-1, 0, 1)]+[[0, .5]]); EDGE = np.array([.10]+[.75, 0, .75]*3+[.95]); SIDE = np.array([0]+[-1, 0, 1]*3+[0])
LEAF_TRIS = np.array([0, 2, 1, 0, 3, 2]+[k for r in (1, 4) for e in (0, 1) for k in (r+e, r+e+1, r+e+4, r+e, r+e+4, r+e+3)]+[7, 8, 10, 8, 9, 10])
class Petals:
    N = 52000
    def __init__(m, field, points):
        # They come from the flowers at the centre and on the right, evenly over the picture rather than over the ground.
        n = m.N; idx = field.head; r = field.root[idx]; u, v = .5+r[:, 0]/r[:, 1], .5+r[:, 2]/r[:, 1]*ASPECT; ok = (u > .28) & (u < 1.02) & (v > -.35) & (field.p[idx, 2] > .6) & (r[:, 1] < 26); idx, u, v = idx[ok], u[ok], v[ok]
        cell = np.floor(u*16)*50+np.floor(v*40); _, inv, cnt = np.unique(cell, return_inverse=True, return_counts=True); w = ease((u-.26)/.40)/cnt[inv]
        m.i = idx[rng.choice(len(idx), n, p=w/w.sum())]; m.r = rng.random((n, 9)); m.g = rng.normal(size=(n, 3)); m.tint = TINT[(m.r[:, 6]*len(TINT)).astype(int)]
        # Three in four of the petals now leaving do so in wisps, each wisp streaming off one flower head, most of them close to us.
        m.late = m.r[:, 0] > .925; m.wisp = m.late & (m.r[:, 4] < .74); ry = field.root[idx, 1]; q = points[idx]; hv = .5+q[:, 2]/q[:, 1]*ASPECT; pick = lambda k, ok: idx[rng.choice(np.flatnonzero(ok), k, p=(w*ok)[ok]/w[ok].sum())]; heads = np.r_[pick(25, (ry < 3.6) & (u > .42) & (u < .97) & (hv > .10)), pick(9, (ry > 3.6) & (ry < 8) & (u > .36) & (u < .80) & (hv > .10))]; k = (m.r[:, 7]*34).astype(int)
        m.i = np.where(m.wisp, heads[k], m.i); m.own = np.where(m.wisp, rng.random(34)[k], m.r[:, 3])
    def pose(m, t, field, front=1.1):
        # Most petals hang in the curtain, a river feeds it, a few are only now leaving their flowers. All of them drift on with t.
        r, g = m.r, m.g; p = field[m.i]; u0, v0, y0 = .5+p[:, 0]/p[:, 1], .5+p[:, 2]/p[:, 1]*ASPECT, p[:, 1]
        sky, late = r[:, 0] < .64, m.late; flow = (r[:, 1]+.030*t) % 1
        # The river gathers slowly, thins over the clouds, and climbs the mountain as a narrow thread that lets the rock show.
        q = np.linspace(0, .60, 500); dens = np.interp(q, [0, .045, .13, TURN*.75, TURN, TURN+.05, FOOT, .46, .52, .60], [.03, .13, .62, .74, .95, .95, .60, .55, .95, .8]); cdf = np.cumsum(dens); cdf /= cdf[-1]; d = np.interp(flow, cdf, q)
        ends = ease(flow/.02)*ease((1-flow)/.05)
        # A petal just leaving its flower joins the river a little downstream of where it grew.
        c = np.linspace(0, TURN*.9, 200); join = np.interp(-(u0-.10-.20*m.own), -course(c, t)[0], c); d = np.where(late, join, d)
        # In the sky petals thread themselves on strands, crowded at the hem and sparse above.
        a = .490+.510*r[:, 1]; strand = np.round(a/.0032)*.0032; a = np.where(r[:, 2] < .86, strand+(a-strand)*.10, a); d = np.where(sky, a, d)
        cu, cv, cy = course(d, t); hi = np.where(sky, r[:, 7]**np.where(r[:, 8] < .8, 5., 1.7)*.92, 0); hu, hv, f = silk(d, hi, t); fold = .5+.5*np.cos(f-.5); hemmed = np.where(sky, ease((d-.49)/.10), 0); cu, cv = lerp(cu, hu, hemmed), lerp(cv, hv, hemmed)
        spread = np.interp(d, [0, .10, TURN*.8, TURN, FOOT, .45, .53, .60, 1], [.085, .058, .030, .025, .0165, .0120, .013, .012, .003]); tw = 7*d+r[:, 8]*math.tau; rad = np.abs(g[:, 0])
        u = cu+spread*(rad*np.cos(tw)*.75+.25*g[:, 1]); v = cv+spread*(1-.35*np.exp(-((d-.18)/.09)**2))*(rad*np.sin(tw)*.9+.35*g[:, 2]); y = cy*(1-.02*r[:, 5])
        # A leaving petal rises off its flower first, then bends over and is carried away; a wisp keeps together, loosening as it goes.
        w = np.where(late, ((r[:, 2]+.10*t) % 1)**1.15*.96, 1); wob = np.where(late, np.sin(w*math.pi), 0); loose = np.where(m.wisp, .0035+.0125*w, .016)*(late)
        u = lerp(u0, u, w**1.7)+wob*.022*np.sin(7*w+math.tau*m.own)+loose*g[:, 1]; v = lerp(v0, v, w**.80)+wob*(.030+.035*m.own)+loose*1.3*g[:, 2]; y = np.exp(lerp(np.log(y0*.96), np.log(y), w**1.5))
        a, b = course(d+.004, t)[:2]; dirn = np.arctan2(b-course(d, t)[1], (a-course(d, t)[0])*ASPECT)
        ang = np.where(hemmed > .5, -.20+.42*g[:, 1], dirn-math.pi/2+.55*g[:, 1]); flip = .25+.75*np.abs(np.cos(30*r[:, 4]+(.6+r[:, 5])*t))
        size = np.interp(y, [3, 6, 14, 34, 90, 215], [.0120, .0086, .0060, .0046, .0035, .0033])*(.50+.95*r[:, 5]**1.5)*np.where((r[:, 4] > .955) & (y < 30), 1.75, 1)*np.where(sky, .95-.55*ease(hi*2.5), np.where(late, 1, ends))*ease((front-d)/.06)
        # Curled along its length, turned about it, then tilted.
        S = LEAF[None]*size[:, None, None]; bend = (.55*g[:, 0])[:, None]*(LEAF[None, :, 1]**2-.08)*size[:, None]; X = S[..., 0]*flip[:, None]+bend; Z = S[..., 1]*1.30; ca, sa = np.cos(ang)[:, None], np.sin(ang)[:, None]
        pts = world(u[:, None]+(X*ca-Z*sa)/ASPECT, v[:, None]+X*sa+Z*ca, np.repeat(y[:, None], len(LEAF), 1))
        # Sunlight passes through the thin ones; edge-on petals stay deep.
        glow = np.exp(-np.hypot((u-SUN[0])*ASPECT, v-SUN[1])*3.0); lit = clamp((flip-.45)*1.4)*(.16+.70*glow)+.14*(r[:, 3] > .8); c = blend(blend(m.tint, srgb(255, 212, 230), lit), srgb(222, 178, 238), .08*ease((y-10)/120))
        # On the cloth they take its colours: orchid at the hem, violet, then periwinkle, paler as they rise.
        h = hi[:, None]; cloth = np.where(h < .35, lerp(srgb(204, 104, 204), srgb(164, 110, 226), clamp(h/.35)), lerp(srgb(164, 110, 226), srgb(142, 146, 240), clamp((h-.35)/.5)))
        c = blend(c, blend(blend(cloth, srgb(255, 190, 212), .55*np.exp(-(((u-SUN[0])*ASPECT)**2+(v-SUN[1])**2)*6)), srgb(255, 226, 240), .60*fold*(r[:, 4] > .35)), .80*hemmed)
        # The sun shines through the thin edges; one half of a turned petal is in its own shade.
        c = np.repeat(c[:, None], len(LEAF), 1); half = SIDE[None]*np.where(g[:, 0] > 0, 1, -1)[:, None]*(1-.5*flip)[:, None]; c = c*(1+.10*half-.05*(EDGE[None] < .2))[..., None]
        c = blend(c, srgb(255, 226, 240), EDGE[None]*(.26+.30*glow[:, None])*np.interp(y, [20, 80], [1, .35])[:, None]); return pts.reshape(-1, 3), c.reshape(-1, 3)

def cloth(back):
    def parts():
        a, h, fold = attribute('Along'); thick = attribute('Silk')[0]; t = state('t'); thread = vstep(.25, .75, noise(a*120+(40. if back else 0.), h*.7-t*.05, t*.2, 2, .5)); return a, h, fold, thick, thread, vexp(vpow(vabs(h-.03)*22., 2.)*-1.)
    def color():
        a, h, fold, thick, thread, hem = parts(); u, v, _ = A.screen(); c = mix3(srgb(214, 100, 204), srgb(154, 98, 230), vstep(.03, .42, h)); c = mix3(c, srgb(122, 130, 244), vstep(.25, .85, h))
        dx, dy = (u-SUN[0])*ASPECT, v-SUN[1]; near = vexp((dx*dx*.55+dy*dy)*-7.)
        # Sunlight comes through from the left: rose where the cloth is near the sun, pearl on every fold that turns to the light.
        c = mix3(c, srgb(255, 164, 190), near*.72); return mix3(c, srgb(255, 236, 246), V.op('MINIMUM', fold*(.24+.20*near)+hem*.08+thread*fold*.12, .60))
    def alpha():
        a, h, fold, thick, thread, hem = parts(); body = vexp(h*-.70)*vstep(0., .05, h)*(1-vstep(.62, 1., h))
        return V.op('MINIMUM', (body*(.50+.50*thick)*(1.06-.20*fold)*(.86+.24*thread)+hem*.14)*vstep(.50, .62, a)*vstep(0., .08, state('front')-a)*(.55 if back else 1.), .84)
    return color, alpha

def add(sc, paint, s, shared):
    if not s['bloom']: return
    t = s['t']; n, m = 1800, 44; tris = grid_tris(n, m); a, h = np.meshgrid(np.linspace(.49, 1, n), np.linspace(0, 1, m), indexing='ij')
    for back in (True, False):
        U, W, f = silk(a, h, t, back); tag = ' behind' if back else ''; col, al = cloth(back); uv = np.c_[a.ravel(), h.ravel()]
        o = mesh_object(sc, 'Curtain | cloth'+tag, world(U, W, np.full_like(U, DEPTH['curtain']+(2.5 if back else 1.))).reshape(-1, 3), tris, material('Pass cloth'+tag, col, alpha=al), uv=uv)
        # Seen edge-on, where a fold turns back, there is more silk to look through.
        thick = clamp(1.66/(np.abs(np.gradient(U, a[:, 0], axis=0))+.75)/2.2); g = np.exp(-(np.arange(-40, 41)/16)**2); thick = np.stack([np.convolve(np.pad(c, 40, 'edge'), g/g.sum(), 'valid') for c in thick.T], 1); silkiness = o.data.color_attributes.new('Silk', 'FLOAT_COLOR', 'POINT'); one = np.ones(n*m)
        silkiness.data.foreach_set('color', np.c_[thick.ravel(), one, one, one].astype('f').ravel()); o.data.color_attributes['Along'].data.foreach_set('color', np.c_[uv, (.5+.5*np.cos(f-.5)).ravel(), one].astype('f').ravel())
    # A breath of colour under the river, so that it reads as one stream.
    q = np.linspace(0, .60, A.SN); h = np.linspace(-1, 1, A.HN); u, v, y = course(q, t); w = np.interp(q, [0, .10, TURN, FOOT, .46, .60], [.11, .085, .055, .032, .025, .026]); tris = grid_tris(A.SN, A.HN); du, dv = np.gradient(u)*ASPECT, np.gradient(v); L = np.hypot(du, dv)+1e-9
    p = world(u[:, None]-(dv/L*w/ASPECT)[:, None]*h, v[:, None]+(du/L*w)[:, None]*h, np.repeat(y[:, None]*1.004, A.HN, 1)).reshape(-1, 3)
    def parts():
        a, h, _ = attribute('Along'); d = vabs(h-.5)*2; return a, d, vstep(.36, .72, noise(a*11-state('t')*.6, h*5, 2., 3, .6)), vexp(d*d*-22.)
    def tint(): a, d, th, core = parts(); return mix3(srgb(220, 146, 226), srgb(255, 230, 244), core*.45+th*.30)
    def flow(): a, d, th, core = parts(); return (vexp(d*d*-3.6)*(1-vstep(.7, 1., d))*(.16+.34*th)+core*.14)*vstep(.05, .18, a)*(1-vstep(.50, .60, a))*vstep(0., .06, state('front')-a)
    mesh_object(sc, 'River | tint', p, tris, material('Pass river', tint, alpha=flow), uv=np.c_[np.repeat(q, A.HN), np.tile(h*.5+.5, A.SN)])
    petals = shared['petals'] = Petals(shared['field'], shared['field_points']); p, c = petals.pose(t, shared['field_points'], s['front'])
    o = shared['petals_object'] = mesh_object(sc, 'Petals', p, (LEAF_TRIS[None]+len(LEAF)*np.arange(petals.N)[:, None]).ravel(), paint, color=True); A.pose(o, p, c)
