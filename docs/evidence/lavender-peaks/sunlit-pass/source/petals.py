# The petals: they leave the lavender at the lower right, stream left over the sea of clouds, swing back to the mountain,
# climb its ridge to the summit, and curl off it into the sky, where they hang as a curtain of silk above the sun.
from layout import *
import timeline as T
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
def _folds():
    # Folds of uneven width and depth: some broad, some narrow, a few so shallow that they merge into their neighbour.
    g = np.random.default_rng(8); w = np.exp(.52*g.normal(size=13)); x = .47+.56*np.r_[0, np.cumsum(w)]/w.sum(); amp = np.array([1.25, .75, 1.45, .35, 1.1, 1.5, .55, .95, 1.4, .30, 1.2, .8, 1.3, 1.])
    k = np.exp(-(np.arange(-30, 31)/13)**2); k /= k.sum(); smooth = lambda y: np.convolve(np.pad(y, 30, 'edge'), k, 'valid'); return smooth(np.interp(G, x, np.arange(14)*math.tau)), smooth(np.interp(G, x+.01, amp))
FOLD, DEEP = _folds()
def silk(s, h, t, back=False, swell=0.):
    # Hanging silk: broad folds that double back over themselves, sweep sideways as they rise, and lift and drop the hem.
    u, v, _ = course(s, t); k = ease((s-.51)/.14); f = np.interp(s, G, FOLD)+.55*np.sin(.40*t+5*s)+.20*t+2.9*h**1.4+.8*h*np.sin(6*s+.2*t); deep = np.interp(s, G, DEEP)
    if back: u, v, f = u-.030, v+.060+.018*np.sin(9*s+1), .80*f+2.1
    lean = h**1.5*(.075+.030*np.sin(11*s+.5*t))+.010*np.sin(3.4*h+16*s-.7*t)*ease(h*2)
    return u+k*(.021*deep*(1+.10*swell)*(1-.2*h)*np.sin(f)+lean), v-.012-k*(.014*deep*np.cos(f+.6)*(1-.6*h)+.0035*swell)+h*tall(s), f

# ------------------------------------------------------------ how a petal travels
# Distance along course() against seconds since it left: the first ones ride the front of the gust, later ones the steady stream behind it.
AGE = np.linspace(0, 14, 1401)
def _rides():
    # Speeds are set as length on screen (in frame heights), so that nothing rushes where the path runs close to us.
    k = np.exp(-(np.arange(-24, 25)/11)**2); k /= k.sum(); smooth = lambda y: np.convolve(np.r_[2*y[0]-y[24:0:-1], y, y[-1]+(y[-1]-y[-2])*np.arange(1, 25)], k, 'valid')
    long = np.r_[0, np.cumsum(np.hypot(np.diff(PATH[:, 0])*ASPECT, np.diff(PATH[:, 1])))]; at = lambda q: np.interp(q, G, long); keep = lambda y: np.r_[0, np.cumsum(np.maximum(np.diff(y), 1e-5))]
    def ride(times, places): y = smooth(np.interp(AGE, times, at(np.array(places)))); y += np.maximum(AGE-times[-1], 0)*.45; y = keep(y); return np.interp(y, long, G)+np.maximum(y-long[-1], 0)*.4
    return ride([0, .2, 1.35, 2.35, 3.15, 4.7], [0, .02, .29, .50, .72, 1.]), ride([0, .25, 1.75, 2.95, 4.2, 5.8], [0, .02, .275, .50, .70, 1.])
GUST, STEADY = _rides()
LAST = 14.45                                                 # nothing leaves the field after this
TURNED = np.unwrap(np.arctan2(np.gradient(PATH[:, 1]), np.gradient(PATH[:, 0])*ASPECT)); TURNED = np.convolve(np.pad(TURNED, 50, 'edge'), np.ones(101)/101, 'valid')      # which way the path runs
CLIP = 13.                                                   # the moment of the clip that the still shows

TINT = np.array([srgb(182, 88, 210), srgb(172, 134, 236), srgb(222, 108, 190), srgb(244, 158, 208), srgb(148, 98, 226), srgb(206, 122, 226)])
# One petal: a point at the foot, a midrib and two soft edges, a rounded tip. Rows run along its length.
_z = np.array([-.28, .06, .34]); _w = np.array([.20, .31, .22])
LEAF = np.array([[0, -.5]]+[[e*w, z] for z, w in zip(_z, _w) for e in (-1, 0, 1)]+[[0, .5]]); EDGE = np.array([.10]+[.75, 0, .75]*3+[.95]); SIDE = np.array([0]+[-1, 0, 1]*3+[0])
LEAF_TRIS = np.array([0, 2, 1, 0, 3, 2]+[k for r in (1, 4) for e in (0, 1) for k in (r+e, r+e+1, r+e+4, r+e, r+e+4, r+e+3)]+[7, 8, 10, 8, 9, 10])
class Petals:
    N = 54000; BURST = 21000; LOOSE = 1900
    def __init__(m, field, points):
        # They come from the flowers at the centre and on the right, evenly over the picture rather than over the ground.
        n = m.N; idx = field.head; r = field.root[idx]; u, v = .5+r[:, 0]/r[:, 1], .5+r[:, 2]/r[:, 1]*ASPECT; ok = (u > .28) & (u < 1.02) & (v > -.35) & (field.p[idx, 2] > .6) & (r[:, 1] < 26); idx, u, v = idx[ok], u[ok], v[ok]
        cell = np.floor(u*16)*50+np.floor(v*40); _, inv, cnt = np.unique(cell, return_inverse=True, return_counts=True); w = ease((u-.26)/.40)/cnt[inv]*(1-.50*np.exp(-((u-.74)/.13)**2))
        m.i = idx[rng.choice(len(idx), n, p=w/w.sum())]; m.r = r = rng.random((n, 9)); m.g = g = rng.normal(size=(n, 3)); m.tint = TINT[(r[:, 6]*len(TINT)).astype(int)]
        # When each leaves: a burst with the gust, then a steady stream until LAST.
        k = np.arange(n); burst = k < m.BURST; m.loose = k < m.LOOSE; e = rng.random(n); m.leave = np.where(burst, T.DROP+.02+1.7*e**1.25, T.DROP+1.2+(LAST-T.DROP-1.2)*e); m.leave[m.loose] = T.DROP+.01+.28*e[m.loose]
        # In the stream many go in wisps, each wisp streaming off one flower head, most of them close to us.
        m.wisp = ~burst & (r[:, 4] < .115); ry = field.root[idx, 1]; q = points[idx]; hv = .5+q[:, 2]/q[:, 1]*ASPECT; pick = lambda k, ok: idx[rng.choice(np.flatnonzero(ok), k, p=(w*ok)[ok]/w[ok].sum())]; heads = np.r_[pick(25, (ry < 3.6) & (u > .42) & (u < .97) & (hv > .10)), pick(9, (ry > 3.6) & (ry < 8) & (u > .36) & (u < .80) & (hv > .10))]; j = (r[:, 7]*34).astype(int)
        m.i = np.where(m.wisp, heads[j], m.i); m.own = np.where(m.wisp, rng.random(34)[j], r[:, 3])
        # Some work loose during the build and hover over the flowers; a dozen have been drifting there from the start.
        few = 13; low = rng.choice(idx[(ry > 4) & (ry < 13) & (u > .45) & (u < .98)], few); m.i[:few] = low; m.up = np.where(m.loose, T.BUILD+.1+3.75*rng.random(n)**.55, 99.); m.up[:few] = -3+3.2*rng.random(few); m.few = k < few
        m.rest = (field.root[m.i]+np.c_[0*m.r[:, :2], field.p[m.i, 2]*field.h[m.i]]).astype('f')
        # Where each ends up: on strands of the curtain, crowded at the hem and sparse above. The last to leave stay near the summit.
        a = r[:, 1]**np.where(m.leave > 12, 1.5, 1.); a = .492+.508*a*(1-.45*ease((m.leave-11.6)/2.4)); strand = np.round(a/.0032)*.0032; m.a = np.where(r[:, 2] < .86, strand+(a-strand)*.10, a); m.hi = rng.random(n)**np.where(r[:, 8] < .8, 5., 1.7)*.92
        rp = field.root[m.i]; c = np.linspace(0, TURN*.9, 200); m.join = np.interp(-(.5+rp[:, 0]/rp[:, 1]-.10-.20*m.own), -course(c, 0)[0], c); m.pace = np.where(burst, .86+.26*rng.random(n), .94+.12*rng.random(n)); m.late = ease((m.leave-T.DROP-.5)/1.3)
        m.lift = np.where(burst, .75+.45*rng.random(n), np.where(m.wisp, 1.5+.8*rng.random(n), .85+.55*rng.random(n)))
        # The way down. The cloth frays from the top and the ends, and lets its petals go in that order.
        x = np.linspace(0, 12, 500); arrive = m.leave+np.where(m.late > .5, np.interp(m.a, STEADY, AGE), np.interp(m.a, GUST, AGE))/m.pace; ends = np.minimum((1.02-m.a)/.14, 1)
        m.fall = np.maximum(15.9+2.55*(.32*ease(1-m.hi*1.6)+.12*ends+.56*rng.random(n)), arrive+.1); far = rng.random(n) < .24; life = np.where(far, 9., .9+1.2*rng.random(n)); stay = rng.random(n) < .012
        m.end = np.where(stay, 99., np.minimum(m.fall+life, 19.1+.85*rng.random(n))); m.drop = np.where(far, .19+.13*rng.random(n), .09+.09*rng.random(n)); m.sway = rng.random((n, 3))
        m.yland = 5+27*rng.random(n)**.8; m.base = LEAF.astype('f')
    def pose(m, t, field, swell=0.):
        r, g = m.r, m.g; p = field[m.i]; on = np.flatnonzero((t > np.minimum(m.leave, m.up)-.01) & (t < m.end)); out = np.zeros((m.N, len(LEAF), 3), 'f'); out[..., 1] = -5; tone = np.zeros((m.N, len(LEAF), 3), 'f')
        if not len(on): return out.reshape(-1, 3), tone.reshape(-1, 3)
        r, g, p, rest, own, wisp, up, leave, a, hi0, few = [q[on] for q in (r, g, p, m.rest, m.own, m.wisp, m.up, m.leave, m.a, m.hi, m.few)]
        age = np.maximum(t-leave, 0); w = np.clip(age/m.lift[on], 0, 1); w = w*w*(3-2*w)
        # ---- on the flower, or hovering just above it
        free = ease((t-up)/1.3); o = p+(rest-p)*np.maximum(free, w)[:, None]; s = np.maximum(t-up, 0); y0 = o[:, 1]
        rise = free*(.05+.30*r[:, 5])*np.interp(y0, [2, 5, 14], [.55, 1, 1.9])+.045*free*np.sin(1.1*s+6*own); drift = free*(.10*np.sin(.75*s+6*r[:, 3])-np.where(few, .16*s, .035*s))
        u0, v0 = .5+(o[:, 0]+drift)/y0, .5+(o[:, 2]+rise)/y0*ASPECT
        # ---- along the course, slowing as it nears its own place on the curtain
        x = age*m.pace[on]; ride = lerp(np.interp(x, AGE, GUST), np.interp(x, AGE, STEADY), m.late[on]); ride = ride+m.join[on]*np.exp(-ride/.25); d = a-.016*np.logaddexp(0, (a-ride)/.016); d = np.maximum(d, 0)
        cu, cv, cy = course(d, t); hemmed = ease((d-.49)/.10); hi = hi0*ease((d-.50)/np.minimum(a-.485, .12)); hu, hv, f = silk(d, hi, t, swell=swell); fold = .5+.5*np.cos(f-.5); cu, cv = lerp(cu, hu, hemmed), lerp(cv, hv, hemmed)
        spread = np.interp(d, [0, .10, TURN*.8, TURN, FOOT, .45, .53, .60, 1], [.074, .052, .026, .021, .0155, .0120, .013, .009, .003])*(1+.55*(1-m.late[on])*(1-hemmed)); tw = 7*d+r[:, 8]*math.tau; rad = np.abs(g[:, 0])
        u = cu+spread*(rad*np.cos(tw)*.75+.25*g[:, 1]); v = cv+spread*(1-.35*np.exp(-((d-.18)/.09)**2))*(rad*np.sin(tw)*.9+.35*g[:, 2]); y = cy*(1-.02*r[:, 5])
        # ---- a leaving petal rises off its flower first, then bends over and is carried away; a wisp keeps together, loosening as it goes
        wob = np.sin(w*math.pi)*w; loose = np.where(wisp, .0035+.0125*w, .016)*ease(w*3)*(1-ease((d-.05)/.17))
        u = lerp(u0, u, w**1.25)+wob*.022*np.sin(7*w+math.tau*own)+loose*g[:, 1]; v = lerp(v0, v, w**1.15)+wob*(.030+.035*own)+loose*1.3*g[:, 2]; y = np.exp(lerp(np.log(y0*.96), np.log(y), w**1.5))
        # ---- coming down: off the cloth, forward past the mountain, onto the lavender
        q = np.maximum(t-m.fall[on], 0); down = q > 0; sw = m.sway[on]; sink = m.drop[on]*(q-.9*(1-np.exp(-q/.9))); yl = m.yland[on]; near = ease(q/1.3)
        u = u+near*(.012+.018*sw[:, 0])*np.sin((1.3+.9*sw[:, 1])*q+6.3*sw[:, 2])*np.minimum(q, 1)-.012*q*near; bed = skyline(FIELD_EDGE, u)-1.42*ASPECT*(1/yl-1/38.)+.40*ASPECT/yl; v2 = v-sink; v2 = bed+.012*np.logaddexp(0, np.minimum((v2-bed)/.012, 500)); v = np.where(down, lerp(v, v2, np.minimum(q*4, 1)), v); y = np.exp(lerp(np.log(y), np.log(yl), near))
        # ---- how it is turned: along the stream, or hanging from the cloth, or loose in the air
        ang = np.interp(d, G, TURNED)-math.pi/2+.55*g[:, 1]; HANG = TURNED[int(.54*len(G))]-math.pi/2; HANG = -.20+math.tau*np.round((HANG+.20)/math.tau)
        ang = lerp(TURNED[0]-math.pi/2+2.2*(r[:, 0]-.5)*2+.35*np.sin(.8*t+6*own), ang, w); ang = lerp(ang, HANG+.42*g[:, 1], hemmed)+near*.9*np.sin(1.4*q+6.3*sw[:, 2]); ca, sa = np.cos(ang).astype('f')[:, None], np.sin(ang).astype('f')[:, None]
        flip = .25+.75*np.sqrt(np.cos(30*r[:, 4]+(.6+r[:, 5])*t+9*d)**2+.01)/1.005
        size = np.interp(y, [3, 6, 14, 34, 90, 215], [.0120, .0086, .0060, .0046, .0035, .0033])*(.50+.95*r[:, 5]**1.5)*np.where((r[:, 4] > .955) & ~m.loose[on], 1+.75*ease((40-y)/20), 1)*lerp(1, .95-.55*ease(hi*2.5), hemmed*(1-near))
        size = size*np.where(m.loose[on], ease((t-up)/.7), ease(age/.45))*ease((m.end[on]-t)/.8)
        # Curled along its length, turned about it, then tilted.
        size, flip = size.astype('f'), flip.astype('f'); S = m.base[None]*size[:, None, None]; bend = (.55*g[:, 0]).astype('f')[:, None]*(m.base[None, :, 1]**2-.08)*size[:, None]; X = S[..., 0]*flip[:, None]+bend; Z = S[..., 1]*1.30
        U, W, Y = u.astype('f')[:, None]+(X*ca-Z*sa)/np.float32(ASPECT), v.astype('f')[:, None]+X*sa+Z*ca, y.astype('f')[:, None]; out[on] = np.stack([(U-.5)*Y, np.broadcast_to(Y, U.shape), (W-.5)*Y/np.float32(ASPECT)], -1)
        # Sunlight passes through the thin ones; edge-on petals stay deep.
        glow = np.exp(-np.hypot((u-SUN[0])*ASPECT, v-SUN[1])*3.0); lit = clamp((flip-.45)*1.4)*(.16+.70*glow)+.14*(r[:, 3] > .8); c = blend(blend(m.tint[on], srgb(255, 212, 230), lit), srgb(222, 178, 238), .08*ease((y-10)/120))
        # On the cloth they take its colours: orchid at the hem, violet, then periwinkle, paler as they rise.
        h = hi[:, None]; cloth = np.where(h < .35, lerp(srgb(204, 104, 204), srgb(164, 110, 226), clamp(h/.35)), lerp(srgb(164, 110, 226), srgb(142, 146, 240), clamp((h-.35)/.5)))
        c = blend(c, blend(blend(cloth, srgb(255, 190, 212), .55*np.exp(-(((u-SUN[0])*ASPECT)**2+(v-SUN[1])**2)*6)), srgb(255, 226, 240), .60*fold*(r[:, 4] > .35)), .80*hemmed*(1-.5*near))
        # The sun shines through the thin edges; one half of a turned petal is in its own shade.
        c = np.repeat(c.astype('f')[:, None], len(LEAF), 1); half = SIDE[None]*np.where(g[:, 0] > 0, 1, -1)[:, None]*(1-.5*flip)[:, None]; c = c*(1+.10*half-.05*(EDGE[None] < .2)).astype('f')[..., None]
        tone[on] = blend(c, srgb(255, 226, 240).astype('f'), (EDGE[None]*(.26+.30*glow[:, None])*np.interp(y, [20, 80], [1, .35])[:, None]).astype('f')); return out.reshape(-1, 3), tone.reshape(-1, 3)

# ------------------------------------------------------------ the cloth and the breath of colour under the river
now = lambda k: state(k) if k in A.STATE else 0.               # the stills know nothing of the clip's clock
def cloth(back):
    def parts():
        a, h, fold = attribute('Along'); thick = attribute('Silk')[0]; t = state('t'); thread = vstep(.25, .75, noise(a*120+(40. if back else 0.), h*.7-t*.05, t*.2, 2, .5)); return a, h, fold, thick, thread, vexp(vpow(vabs(h-.03)*22., 2.)*-1.)
    def color():
        a, h, fold, thick, thread, hem = parts(); u, v, _ = A.screen(); c = mix3(srgb(214, 100, 204), srgb(154, 98, 230), vstep(.03, .42, h)); c = mix3(c, srgb(122, 130, 244), vstep(.25, .85, h))
        dx, dy = (u-SUN[0])*ASPECT, v-SUN[1]; near = vexp((dx*dx*.55+dy*dy)*-7.)
        # Sunlight comes through from the left: rose where the cloth is near the sun, pearl on every fold that turns to the light.
        c = mix3(c, srgb(255, 164, 190), near*.72); return mix3(c, srgb(255, 236, 246), V.op('MINIMUM', fold*(.24+.20*near)+hem*.08+thread*fold*.12, .60))
    def alpha():
        a, h, fold, thick, thread, hem = parts(); body = vexp(h*-.70)*vstep(0., .05, h)*(1-vstep(.62, 1., h)); fray = noise(a*13+(7. if back else 0.), h*2.6, 1., 4, .62)
        # It opens along a ragged edge behind the first petals, and later frays from the top and the ends down to the hem.
        opened = vstep(0., .17, state('front')-a-.01+(fray-.5)*.16+h*.05); left = (1-h)*.50+(1-vstep(.84, 1., a))*.12+fray*.55; k = vpow(now('settle')+0., .50)*1.90-.75 if 'settle' in A.STATE else -.75; stays = vstep(0., .55, left-k)
        return V.op('MINIMUM', (body*(.50+.50*thick)*(1.06-.20*fold)*(.86+.24*thread)+hem*.14)*vstep(.50, .62, a)*opened*stays*(1+now('beat')*.04)*(.55 if back else 1.), .84)
    return color, alpha
ALONG, UP = np.meshgrid(np.linspace(.49, 1, 1800), np.linspace(0, 1, 44), indexing='ij')
def hung(t, back, swell):
    a, h = ALONG, UP; U, W, f = silk(a, h, t, back, swell); one = np.ones(a.size)
    # Seen edge-on, where a fold turns back, there is more silk to look through.
    thick = clamp(1.66/(np.abs(np.gradient(U, a[:, 0], axis=0))+.75)/2.2); pad = np.pad(thick, ((40, 40), (0, 0)), 'edge'); box = lambda x, n: np.cumsum(np.r_[0*x[:1], x], 0)[n:]-np.cumsum(np.r_[0*x[:1], x], 0)[:-n]
    thick = box(box(box(pad, 27)/27, 27)/27, 29)/29                                                                            # three running means: a soft blur along the cloth
    return world(U, W, np.full_like(U, DEPTH['curtain']+(2.5 if back else 1.))).reshape(-1, 3), np.c_[thick.ravel(), one, one, one].astype('f'), np.c_[a.ravel(), h.ravel(), (.5+.5*np.cos(f-.5)).ravel(), one].astype('f')
def drape(o, P, thick, along):
    o.data.color_attributes['Silk'].data.foreach_set('color', thick.ravel()); o.data.color_attributes['Along'].data.foreach_set('color', along.ravel()); A.pose(o, P)
RQ, RH = np.linspace(0, .60, A.SN), np.linspace(-1, 1, A.HN)
def breath(t):
    q, h = RQ, RH; u, v, y = course(q, t); w = np.interp(q, [0, .10, TURN, FOOT, .46, .60], [.11, .085, .055, .032, .025, .026]); du, dv = np.gradient(u)*ASPECT, np.gradient(v); L = np.hypot(du, dv)+1e-9
    return world(u[:, None]-(dv/L*w/ASPECT)[:, None]*h, v[:, None]+(du/L*w)[:, None]*h, np.repeat(y[:, None]*1.004, A.HN, 1)).reshape(-1, 3)

def add(sc, paint, s, shared):
    if not s['bloom']: return
    t = s['t'] if 'settle' in s else CLIP; shared['curtain'] = []; tris = grid_tris(1800, 44)
    for back in (True, False):
        P, thick, along = hung(t, back, 0.); tag = ' behind' if back else ''; col, al = cloth(back); o = mesh_object(sc, 'Curtain | cloth'+tag, P, tris, material('Pass cloth'+tag, col, alpha=al), uv=along[:, :2])
        o.data.color_attributes.new('Silk', 'FLOAT_COLOR', 'POINT'); drape(o, P, thick, along); shared['curtain'].append((o, back))
    # A breath of colour under the river, so that it reads as one stream.
    def parts():
        a, h, _ = attribute('Along'); d = vabs(h-.5)*2; return a, d, vstep(.36, .72, noise(a*11-state('t')*.6, h*5, 2., 3, .6)), vexp(d*d*-22.)
    def tint(): a, d, th, core = parts(); return mix3(srgb(220, 146, 226), srgb(255, 230, 244), core*.45+th*.30)
    def flow(): a, d, th, core = parts(); return (vexp(d*d*-3.6)*(1-vstep(.7, 1., d))*(.16+.34*th)+core*.14)*vstep(.05, .18, a)*(1-vstep(.50, .60, a))*vstep(0., .09, state('front')-a-.02+(th-.5)*.03)*vstep(0., .10, a-now('tail'))
    shared['river'] = mesh_object(sc, 'River | tint', breath(t), grid_tris(A.SN, A.HN), material('Pass river', tint, alpha=flow), uv=np.c_[np.repeat(RQ, A.HN), np.tile(RH*.5+.5, A.SN)])
    petals = shared['petals'] = Petals(shared['field'], shared['field_points']); p, c = petals.pose(t, shared['field_points'])
    leaf = material('Pass petals', lambda: attribute('Glow'), alpha=lambda: V(A.node('ShaderNodeAttribute', attribute_name='Glow').outputs['Alpha'])); leaf.surface_render_method = 'DITHERED'
    o = shared['petals_object'] = mesh_object(sc, 'Petals', p, (LEAF_TRIS[None]+len(LEAF)*np.arange(petals.N)[:, None]).ravel(), leaf, color=True); A.pose(o, p, c)

SHUTTER = .65/T.FPS                                             # how long each picture is exposed
def blurred(petals, t, field, swell):
    # Motion blur: a petal is drawn out along the way it travels while the shutter is open, and turns as much clearer as it grows longer.
    P, C = petals.pose(t, field, swell); flat = lambda q: np.stack([q[..., 0]/q[..., 1]*ASPECT, q[..., 2]/q[..., 1]*ASPECT], -1); k = len(LEAF); p = P.reshape(-1, k, 3).copy(); clear = np.ones(len(p), 'f')
    a, b = [petals.pose(t+e*SHUTTER/2, field, swell)[0].reshape(-1, k, 3) for e in (-1, 1)]; on = np.flatnonzero((p[:, 0, 1] > 0) & (a[:, 0, 1] > 0) & (b[:, 0, 1] > 0))
    q = flat(p[on]); go = flat(b[on]).mean(1)-flat(a[on]).mean(1); far = np.hypot(*go.T)+1e-9; e = go/far[:, None]; along = ((q-q.mean(1, keepdims=True))*e[:, None]).sum(-1); half = np.abs(along).max(1)+1e-6
    q = q+e[:, None]*(along/half[:, None]*far[:, None]/2)[..., None]; y = p[on][..., 1]; p[on] = np.stack([q[..., 0]*y/ASPECT, y, q[..., 1]*y/ASPECT], -1); clear[on] = np.maximum(2*half/(2*half+far), .08)
    return p.reshape(-1, 3), np.c_[C, np.repeat(clear, k)].astype('f')

def animate(shared, s):
    # The curtain breathes with the kicks, softer and slower than the kicks themselves.
    t = s['t']; swell = T.pulse(t, T.KICKS, T.KICK_GAIN, .16, .30)*float(ease((t-11.5)/1.5))*(1-s.get('settle', 0.))
    P, C = blurred(shared['petals'], t, shared['field_points'], swell); shared['petals_object'].data.color_attributes['Glow'].data.foreach_set('color', C.ravel()); A.pose(shared['petals_object'], P)
    A.pose(shared['river'], breath(t))
    if s['front'] > .45 and s.get('settle', 0.) < .97:
        for o, back in shared['curtain']: drape(o, *hung(t, back, swell))
