# The snowy massif and the two wooded ridges in front of it, as real surfaces with painted light.
# The massif is a network of ridgelines: a crest that follows SKYLINE, spurs that run down towards us, and spurs on those spurs.
# Every point takes the highest ridge flank above it, which gives knife edges and gullies. Snow then fills the hollows.
from layout import *
from sky import live
LIGHT = np.array([-.86, -.06, .46]); LIGHT = LIGHT/np.linalg.norm(LIGHT)
lift = lambda v, y: (v-.5)*y/ASPECT                          # height in metres of a point seen at v
seen = lambda h, y: .5+h/y*ASPECT
def soft(a, r):                                             # wide, even blur, three box passes on each axis
    for axis in (0, 1):
        for _ in range(3):
            b = np.moveaxis(a, axis, 0); n = len(b); c = np.cumsum(np.concatenate([np.repeat(b[:1], r+1, 0), b, np.repeat(b[-1:], r, 0)]), 0)
            a = np.moveaxis((c[2*r+1:]-c[:n])/(2*r+1), 0, axis)
    return a
def slabs(x, y, wide, long, seed):                          # broken rock: each cell is its own tilted slab, returns height and a tone for the slab
    r = np.random.default_rng(seed).random((5, 128, 128)); x, y = x/wide, y/long; i, j = np.floor(x).astype(int), np.floor(y).astype(int); best = np.full(x.shape, 9.); h = np.zeros(x.shape); tone = np.zeros(x.shape)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            p, q = (i+a) % 128, (j+b) % 128; dx, dy = x-i-a-r[0, q, p], y-j-b-r[1, q, p]; d = dx*dx+dy*dy; m = d < best
            best = np.where(m, d, best); h = np.where(m, (r[2, q, p]-.5)*1.5*dx+(r[3, q, p]-.35)*1.1*dy+(r[4, q, p]-.5)*.7, h); tone = np.where(m, r[4, q, p], tone)
    return h, tone
def cracks(x, y, h, s, seed):                               # thin dark joints that run down the rock, and the pale ledges that cross them
    a = x+.35*y+.22*s*brush(x*1.1/s, y*1.1/s+seed); line = lambda f, g, w, k: np.exp(-(lattice(a*f/s+k, (y*.5+h*.8)*g/s+k)/w)**2)
    joint = np.maximum(line(1.5, .42, .085, seed), .75*line(3.4, .9, .11, seed+20)); ledge = ease((lattice(a*.9/s+seed, (h*1.7+.35*x)/s*1.5+seed)+.4*lattice(a*2.6/s, h*5/s)-.28)*3); return joint, ledge
def slope(h, u, y):                                         # surface normal of a grid over (u, distance)
    du = np.gradient(h, u[:, 0], axis=0); dy = np.gradient(h, y[0], axis=1); n = np.stack([-du/y, -(dy-du*(u-.5)/y), np.ones_like(h)], -1); return n/np.linalg.norm(n, axis=-1, keepdims=True)
def shade(h, u, y, low):                                    # 0 where another part of the mountain stands between a point and the sun on the left
    x = (u-.5)*y; k = h+x*low; return ease(1-(np.maximum.accumulate(k, 0)-k)/.55)
def flank(H, X, Y, u, y, a, b, left, right, reach):          # raise the ground to the two flanks of one ridgeline piece
    x0, x1 = min(a[0], b[0])-reach, max(a[0], b[0])+reach; y0, y1 = min(a[1], b[1])-reach, max(a[1], b[1])+reach
    j0, j1 = np.searchsorted(-y, -y1), np.searchsorted(-y, -y0)
    if j1-j0 < 2: return
    yy = np.clip([y0, y1], y[-1], y[0]); us = [x0/yy[0], x0/yy[1], x1/yy[0], x1/yy[1]]; i0, i1 = np.searchsorted(u, .5+min(us)), np.searchsorted(u, .5+max(us))
    if i1-i0 < 2: return
    s = np.s_[i0:i1, j0:j1]; dx, dy = b[0]-a[0], b[1]-a[1]; px, py = X[s]-a[0], Y[s]-a[1]; t = clamp((px*dx+py*dy)/(dx*dx+dy*dy)); ex, ey = px-t*dx, py-t*dy
    d = np.sqrt(ex*ex+ey*ey); H[s] = np.maximum(H[s], a[2]+t*(b[2]-a[2])-d*np.where(ex < 0, left, right))

LEFT = [(.10, .22), (.20, .325), (.255, .392)]                # the crest goes on down to the left until the clouds take it
def massif(sc, paint):
    rng = np.random.default_rng(71); n, m = 1560, 500; far, near = 140., 97.
    u, y = np.linspace(.13, 1.07, n), np.linspace(far, near, m); U, Y = np.meshgrid(u, y, indexing='ij'); X = (U-.5)*Y
    wx = X+.55*brush(X*.20, Y*.20)+.16*brush(X*.8+9, Y*.8); wy = Y+.55*brush(X*.20+40, Y*.20)+.16*brush(X*.8+70, Y*.8)
    # Heads of the spurs: towers on the crest, bigger towards the summit.
    heads = np.array([.318, .352, .385, .418, .452, .487, .522, .560, .600, .640, .682, .722, .758, .795, .838, .885, .930, .975, 1.015, 1.06]); heads[:13] += rng.uniform(-.015, .015, 13)
    cu = np.unique(np.r_[np.linspace(.12, 1.08, 190), heads]); tower = np.max([clamp(1-np.abs(cu-c)/w)*a for c, w, a in zip(heads, np.r_[rng.uniform(.010, .026, 13), .03, .02, .016, .03, .016, .016, .02], np.r_[rng.uniform(.004, .034, 13), .012, .014, .016, .016, .016, .012, .012])], 0)
    tower *= .30+.70*ease((cu-.46)/.10); cv = skyline(LEFT+SKYLINE, cu)+tower-.012+.006*brush(cu*60, cu*0+3); cy = 136.5+1.3*brush(cu*9, cu*0+8); crest = np.stack([(cu-.5)*cy, cy, lift(cv, cy)], -1); join = ease((cu-.45)/.12)                # the low left end is one broad-backed ridge
    pieces = [(crest[i], crest[i+1], .42+.83*join[i], .42+1.03*join[i], 13.+14*(1-join[i])) for i in range(len(cu)-1)]
    def spur(path, level):
        for a, b in zip(path[:-1], path[1:]): pieces.append((a, b, *((1.05, 1.60, 11.) if level == 0 else (1.25, 1.75, 4.5) if level == 1 else (1.5, 1.9, 1.8))))
        if level == 2: return
        side = 1; walk = rng.uniform(.5, 2.)
        seg = np.diff(path, axis=0); size = np.hypot(seg[:, 0], seg[:, 1]); total = size.sum(); at = np.r_[0, np.cumsum(size)]
        while walk < total:
            p = np.array([np.interp(walk, at, path[:, k]) for k in range(3)]); i = min(np.searchsorted(at, walk), len(seg))-1; d = seg[i, :2]/size[i]; ang = side*rng.uniform(.65, 1.15); c, s_ = np.cos(ang), np.sin(ang); d = np.array([c*d[0]-s_*d[1], s_*d[0]+c*d[1]])
            L = rng.uniform(3.5, 8) if level == 0 else rng.uniform(.9, 2.4); k = 4; f = np.linspace(0, 1, k)[:, None]; q = p[None, :2]+d*L*f+rng.normal(0, .06*L, (k, 2))*f; fall = rng.uniform(.85, 1.15)*(1 if level == 0 else 1.15)
            spur(np.c_[q, p[2]-.05-fall*L*f[:, 0]**.9], level+1); side = -side; walk += rng.uniform(1.5, 3.4) if level == 0 else rng.uniform(.6, 1.4)
    drawn = {13: [(.795, 136.5, .872), (.787, 131, .800), (.768, 125, .722), (.742, 118, .640), (.705, 110, .545), (.665, 101, .435)], 16: [(.930, 136.5, .800), (.917, 130, .722), (.895, 122, .640), (.880, 113, .555), (.86, 103, .46)]}
    drawn2 = [[(.795, 136, .868), (.822, 130.5, .782), (.838, 124, .700), (.836, 117, .628), (.822, 109, .535), (.81, 101, .45)], [(.930, 136, .795), (.962, 130, .712), (.99, 122, .640), (1.01, 112, .55), (1.02, 102, .47)]]
    for k, c in enumerate(heads):
        if k in drawn: paths = [drawn[k]]
        else:
            top = np.interp(c, cu, cv)-.014*(1-ease((c-.44)/.12)); f = np.linspace(0, 1, 7); stop = rng.uniform(100, 116); lean = rng.uniform(-.10, -.015) if k < 13 else rng.uniform(-.03, .02)
            paths = [np.c_[c+lean*f+rng.normal(0, .004, 7)*f, 136.5+(stop-136.5)*f, top-.004-(top-.37)*f**.86*(1+rng.normal(0, .03, 7)*f)]]
        for p in paths+([drawn2[0]] if k == 13 else [drawn2[1]] if k == 16 else []):
            p = np.array(p, float); spur(np.stack([(p[:, 0]-.5)*p[:, 1], p[:, 1], lift(p[:, 2], p[:, 1])], -1), 0)
    H = np.full(U.shape, -14.)
    for a, b, l, r, reach in pieces: flank(H, wx, wy, u, y, a, b, l, r, reach)
    big, tone = slabs(X+.35*Y+.3*brush(X*.7, Y*.7), Y, 1.5, 4.2, 5); small, tone2 = slabs(X+.35*Y+.15*brush(X*2, Y*2), Y, .60, 1.9, 6); H = H+.60*big+.20*small+.05*brush(X*1.9, Y*1.9)
    # Settle the finished skyline on the drawn one while its broken edge stays.
    top = seen(H, Y).max(1); want = skyline(LEFT+SKYLINE, u); gap = soft(np.repeat((want-top)[:, None], 3, 1), 26)[:, 1]; H += gap[:, None]*Y/ASPECT*ease((Y-100)/25)
    v = seen(H, Y); wide = soft(H, 17); fine = soft(H, 3)
    # Snow lies in the hollows and on the gentle ground, thinning out lower down.
    high = ease((v-.47-.035*brush(X*.35, Y*.35))/.17); drift = wide+.16-.85*(1-high)+.15*brush(X*1.0+.55*Y, Y*.22); bed = soft(np.maximum(H, drift), 2); ground = slope(wide, U, Y)
    snow = ease((drift-H+.06)/.20)*ease(high*3)*ease((ground[..., 2]-.42)/.16); H = H*(1-snow)+bed*snow; N = slope(H, U, Y); Ns = slope(soft(H, 2), U, Y); snow = np.maximum(snow, ease((N[..., 2]-.70)/.10)*ease(high*2-.35))
    # Light: low sun from the left. The two layers of normals keep the broad planes readable under the broken rock.
    lam = .55*(N@LIGHT)+.45*(ground@LIGHT); sun = ease((lam-.40)/.26)*(.10+.90*shade(H, U, Y, .42)); lamS = .7*(Ns@LIGHT)+.3*(ground@LIGHT); sunS = ease((lamS-.42)/.26)*(.08+.92*shade(H, U, Y, .42))
    hollow = clamp((wide-H)*.75); edge = clamp((H-fine)*3.2); streak = brush(X*2.6+.5*Y, Y*.55+H*.9)
    rock = blend(np.broadcast_to(srgb(146, 130, 192), U.shape+(3,)), srgb(176, 154, 206), clamp(.5+.55*(N[..., 0]*-.6+N[..., 2]*.8)-.3+.35*(tone-.5)))
    rock = blend(rock, blend(np.broadcast_to(srgb(232, 182, 194), U.shape+(3,)), srgb(252, 212, 198), clamp(.5+.6*(tone2-.5)+.25*streak)), sun*.94); rock = blend(rock, srgb(116, 102, 172), hollow*.62*(1-.55*sun)); rock = blend(rock, srgb(255, 226, 208), edge*(.12+.55*sun)); joint, ledge = cracks(X, Y, H, 1., 4.); rock = blend(rock, srgb(255, 224, 206), ledge*(.05+.30*sun)); rock = blend(rock, srgb(128, 108, 172), joint*(.30+.26*sun)); rock = rock*(1+.05*streak)[..., None]
    ice = blend(np.broadcast_to(srgb(190, 180, 230), U.shape+(3,)), srgb(216, 204, 240), clamp(Ns[..., 2]*1.5-.65)); ice = blend(ice, blend(np.broadcast_to(srgb(252, 222, 218), U.shape+(3,)), srgb(254, 238, 223), clamp(sunS*1.4-.4)), sunS*.96); ice = blend(ice, srgb(174, 160, 218), hollow*.30*(1-sunS)); ice = ice*(1+.014*streak)[..., None]
    C = blend(rock, ice, snow)
    meadow = (1-ease(high*2.2))*ease((N[..., 2]-.55)/.2); C = blend(C, blend(np.broadcast_to(srgb(170, 150, 206), U.shape+(3,)), srgb(246, 208, 204), sun), meadow*.7)
    warm = np.exp(-((U-.30)/.30)**2); air = blend(np.broadcast_to(srgb(226, 204, 238), U.shape+(3,)), srgb(250, 219, 222), warm); C = blend(C, air, clamp(.10+.16*warm+.60*(1-ease((v-.35-.05*(U-.3))/.17))))
    P = np.stack([X, Y, H], -1).reshape(-1, 3); ob = mesh_object(sc, 'Massif', P, grid_tris(n, m), paint, color=True); A.pose(ob, P, C.reshape(-1, 3))

# ------------------------------------------------------------ pines: tiers of drooping boughs, lit on the side of the sun
def pines(sc, paint, name, p, tall, look, light, fade, rng, tiers):
    k = len(p); f = np.linspace(0, 1, tiers)[None]; girth = rng.uniform(.19, .34, (k, 1)); jig = lambda a: rng.uniform(1-a, 1+a, (k, tiers)); thin = 1-.55*(rng.random((k, tiers)) < .12)      # a missing bough here and there
    base = .09+.80*f+rng.normal(0, .014, (k, tiers)); wing = girth*(1-f)**rng.uniform(.65, 1.1, (k, 1))+.014; tip = base+(.21-.09*f); L, R = wing*jig(.30)*thin, wing*jig(.30)*thin[:, ::-1]; droop = .035+.04*(1-f); zero = np.zeros((k, tiers)); lean = rng.normal(-.01, .035, (k, 1))
    # each tier: a left half (top, end of the bough, notch, inner bough, middle) and the same on the right
    dx = np.stack([zero, -L, -L*.66, -L*.40, zero, zero, R, R*.66, R*.40, zero], -1); dl, dr = droop*jig(.4), droop*jig(.4)
    dz = np.stack([tip, base-dl, base+.012, base-.6*dl-.012, base+.004, tip, base-dr, base+.012, base-.6*dr-.012, base+.004], -1); dx = dx+lean[..., None]*dz
    q = np.empty((k, tiers, 10, 3)); T = tall[:, None, None]; q[..., 0] = p[:, 0, None, None]+dx*T; q[..., 1] = p[:, 1, None, None]-.03*(1-f[..., None])*T; q[..., 2] = p[:, 2, None, None]+(dz-.10)*T
    # Each tier starts in the shadow of the one above and brightens towards its ends, most on the side of the sun.
    glow = np.array([.10, 1., .72, .88, .30, 0, .34, .16, .24, .05])[None, None]*(.60+.40*f[..., None])*light[:, None, None]; C = blend(np.broadcast_to(srgb(*look['pine'][0]), q.shape), srgb(*look['pine'][1]), rng.random((k, 1, 1))); C = blend(C, srgb(*look['pine'][2]), clamp(glow))
    C = blend(C, srgb(*look['air'][0]), clamp(fade[:, None, None]+.16*(1-f[..., None]))); tri = np.array([0, 1, 2, 0, 2, 3, 0, 3, 4, 5, 7, 6, 5, 8, 7, 5, 9, 8]); tris = (tri[None]+10*np.arange(k*tiers)[:, None]).ravel()
    q = q.reshape(-1, 3); ob = mesh_object(sc, name, q, tris, paint, color=True); A.pose(ob, q, C.reshape(-1, 3))

def wooded(sc, paint, name, line, y0, deep, tall, count, look, seed, foot, tiers):
    rng = np.random.default_rng(seed); n, m = 1020, 270; start = line[3][0]; u, y = np.linspace(start-.05, 1.07, n), np.linspace(y0+.6, y0-deep, m); U, Y = np.meshgrid(u, y, indexing='ij'); X = (U-.5)*Y; s = y0/84; full = lambda *c: np.broadcast_to(srgb(*c), U.shape+(3,))
    top = skyline(line, u); top = soft(np.repeat(top[:, None], 3, 1), 22)[:, 1]+.0075*brush(u*13+seed, u*0+2)+.0022*brush(u*60, u*0+5); down = np.maximum(y0-Y, 0)
    w = X+.7*s*brush(X*.12+seed, Y*.12); rib = 1-np.abs(np.sin(w*.42/s+.10*Y+.8*brush(X*.10, Y*.10+seed)))          # low spurs with rounded gullies between them
    B = lift(top[:, None], y0)-(.40*down+.022*down**2)+(1.5*rib+.5*brush(X*.4/s, Y*.4/s+seed))*s*ease(down/(4*s))+.10*s*brush(X*1.4/s, Y*1.4/s)-ease((Y-y0)*2)*.8
    # Outcrops: short broken ridgelines with spurs of their own, built like the massif so that their faces slope and catch light.
    H = B.copy(); wx = X+.22*s*brush(X*.7/s, Y*.7/s)+.07*s*brush(X*2.6/s+9, Y*2.6/s); wy = Y+.22*s*brush(X*.7/s+40, Y*.7/s)+.07*s*brush(X*2.6/s+70, Y*2.6/s)
    def crop(q, d, long, high, level):
        k = 7 if level == 0 else 4; f = np.linspace(0, 1, k); path = q+d*long*f[:, None]+rng.normal(0, .05*long, (k, 2))*f[:, None]; i = np.clip(np.searchsorted(u, .5+path[:, 0]/path[:, 1]), 0, n-1); j = np.clip(np.searchsorted(-y, -path[:, 1]), 0, m-1)
        z = B[i, j]+high*(np.sin(np.pi*(.22+.74*f))*rng.uniform(.62, 1.15, k) if level == 0 else 1-f*1.05)
        for a in range(k-1): flank(H, wx, wy, u, y, (*path[a], z[a]), (*path[a+1], z[a+1]), 1.25 if level == 0 else 1.45, 1.6 if level == 0 else 1.8, (3.4 if level == 0 else 1.6)*s)
        if level == 0:
            for a in range(1, k-1):
                for side in (-1, 1):
                    g = side*rng.uniform(.7, 1.3); c, r = np.cos(g), np.sin(g); crop(path[a], np.array([c*d[0]-r*d[1], r*d[0]+c*d[1]]), rng.uniform(.8, 2.0)*s, max(z[a]-B[i[a], j[a]], .1)*.92, 1)
    for a in np.linspace(start+.13, 1.05, 16)+rng.uniform(-.018, .018, 16):
        for _ in range(rng.integers(1, 3)):
            yy = y0-rng.random()**1.2*.62*deep-.3; g = rng.uniform(-.95, .75); crop(np.array([(a+rng.uniform(-.012, .012)-.5)*yy, yy]), np.array([np.sin(g), -np.cos(g)]), rng.uniform(2.2, 5.5)*s, rng.uniform(.7, 1.9)*s, 0)
    crag = ease((H-B)/(.22*s)); big, tone = slabs(X+.35*Y, Y, .75*s, 1.5*s, seed+1); small, tone2 = slabs(X+.35*Y, Y+.2*X, .32*s, .62*s, seed+2); H = H+crag*s*(.34*big+.17*small)
    v = seen(H, Y); N = slope(H, U, Y); g = slope(soft(H, 7), U, Y); lam = .60*(N@LIGHT)+.40*(g@LIGHT); sun = ease((lam-.43)/.24)*(.10+.90*shade(H, U, Y, .46)); hollow = clamp((soft(H, 9)-H)*2.4/s); dab = brush(X*2.2/s, Y*2.6/s); tuft = brush(X*6/s, Y*5/s+H*3)
    # Grass: warm where the sun reaches it, with darker heath in patches and small tufts.
    heath = ease((brush(X*.5/s+seed, Y*.6/s)+.35*dab-.05)*1.6); grass = blend(full(*look['grass'][0]), full(*look['grass'][1]), clamp(sun*(.80+.22*dab))); grass = blend(grass, full(*look['heath']), heath*(.80-.25*sun))*(1+.085*tuft+.03*dab)[..., None]
    joint, ledge = cracks(X, Y, H, .50*s, seed+3.); rock = blend(full(*look['rock'][0]), srgb(176, 154, 206), clamp(.22+.45*(tone-.5)-.4*N[..., 0])); rock = blend(rock, blend(full(*look['rock'][1]), srgb(252, 214, 200), clamp(.4+.8*(tone2-.5)+.3*dab)), sun*.94)
    rock = blend(rock, srgb(*look['deep']), hollow*.85*(1-.40*sun)); rock = blend(rock, srgb(255, 226, 210), ledge*(.05+.32*sun)); rock = blend(rock, srgb(*look['deep']), joint*(.62+.12*sun)); rock = blend(rock, srgb(255, 228, 212), clamp((H-soft(H, 3))*5/s)*(.12+.55*sun))
    wood = ease((brush(X*.20/s+seed*7, Y*.30/s+4)+.55*brush(X*.62/s, Y*.8/s+seed)+.10)*1.7)*(1-.9*crag); C = blend(grass, srgb(*look['deep']), wood*.50*(1-.4*sun)); C = blend(C, rock, clamp(crag*1.6-.3))
    warm = np.exp(-((U-start)/.22)**2); air = blend(full(*look['air'][0]), srgb(*look['air'][1]), warm); sink = clamp(look['haze']+.75*(1-ease((v-foot-.30*(U-.7))/.10))+.22*warm); C = blend(C, air, sink)
    P = np.stack([X, Y, H], -1); ob = mesh_object(sc, name, P.reshape(-1, 3), grid_tris(n, m), paint, color=True); A.pose(ob, P.reshape(-1, 3), C.reshape(-1, 3))
    # Pines stand in groves of one age each, thin out at their edges, and leave clearings and rock open.
    i, j = rng.integers(0, n, count), (rng.random(count)**1.25*(m-14)).astype(int)+8; r = rng.random(count); keep = (wood[i, j]*r**.8 > .34) | ((r < .07) & (crag[i, j] < .5)); keep &= u[i] > start+.075+.06*rng.random(count); keep &= v[i, j]+tall/y0*ASPECT > np.maximum(skyline(FIELD_EDGE, u[i])-.006, foot+.045-.35*np.maximum(u[i]-line[4][0], -.02)); i, j = i[keep], j[keep]
    age = clamp(.5+.75*brush(X[i, j]*.33/s+seed, Y[i, j]*.45/s)); edge = .45+.55*wood[i, j]; size = tall*(.26+(.34+.62*age)*edge*rng.uniform(.45, 1.25, len(i))); order = np.argsort(-size); taken = np.zeros(((n+m)//6+2, m//6+1), int); ok = np.zeros(len(i), bool)
    for q in order:                                         # one trunk to a small patch of ground, the taller first
        a = ((i[q]+j[q]//6)//6, j[q]//6)
        if not taken[a]: taken[a] += 1; ok[q] = True
    i, j, size = i[ok], j[ok], size[ok]; print('  ', name, len(i), 'pines'); pines(sc, paint, name+' pines', P[i, j], size, look, clamp(.42+.62*sun[i, j])*rng.uniform(.70, 1.12, len(i)), sink[i, j]*.88, rng, tiers)

def mist(sc, name, y, line, wide, strong, color, seed):       # wisps that hug the foot of a ridge; the line is (u, v) points
    n, m = 90, 60; u, v = np.meshgrid(np.linspace(.22, 1.07, n), np.linspace(.22, .72, m), indexing='ij'); d = v-skyline(line, u); env = np.exp(-(d/np.where(d > 0, wide, wide*2.4))**2)*ease((u-.24)/.16)*strong
    p = world(u, v, np.full_like(u, float(y))).reshape(-1, 3)
    def alpha():
        a, b, _ = A.screen(); t = state('t'); c = b-a*.36; w = noise(a*4.2-t*.018, c*13+seed, t*.040+seed, 5, .58); w2 = noise(a*11-t*.060, c*34+seed*2, t*.055+seed, 4, .6); return attribute('Glow')[0]*vstep(.34, .68, w*.72+w2*.28)
    ob = mesh_object(sc, name, p, grid_tris(n, m), material(name, lambda: list(srgb(*color)), alpha=alpha), color=True); A.pose(ob, p, np.repeat(env.reshape(-1, 1), 3, 1))

FAR = dict(grass=[(186, 164, 212), (253, 222, 194)], heath=(172, 146, 196), rock=[(146, 129, 192), (232, 184, 192)], deep=(118, 102, 176), air=[(224, 200, 234), (250, 217, 222)], pine=[(126, 112, 182), (142, 124, 190), (232, 184, 192)], haze=.14)
NEAR = dict(grass=[(176, 152, 206), (253, 219, 186)], heath=(160, 132, 186), rock=[(134, 116, 184), (230, 180, 188)], deep=(108, 92, 168), air=[(220, 194, 230), (247, 210, 220)], pine=[(112, 98, 172), (130, 111, 180), (236, 178, 184)], haze=.04)
def add(sc, paint, s, shared):
    # While the curtain hangs, the snow takes a little of its orchid, more towards the summit and on the side that faces it.
    def snow():
        c = attribute('Glow'); u, v, _ = A.screen(); return mix3(c, srgb(246, 178, 226), live('bloom')*vstep(.50, .85, c[1])*vstep(.48, .86, v)*(1-vstep(.80, .98, u)*.6)*.24)
    massif(sc, material('Pass massif', snow))
    mist(sc, 'Mist under the massif', 95, [(.25, .42), (.45, .425), (.65, .475), (.85, .555), (1.07, .635)], .045, .80, (249, 228, 236), 3)
    wooded(sc, paint, 'Far ridge', [(.12, .20), (.22, .285), (.32, .360)]+RIDGE_1, DEPTH['ridge1'], 15, 1.60, 11000, FAR, 31, .375, 7)
    mist(sc, 'Mist between the ridges', 67, [(.25, .37), (.50, .375), (.65, .395), (.85, .465), (1.07, .54)], .040, .85, (246, 222, 236), 7)
    wooded(sc, paint, 'Near ridge', [(.32, .20), (.42, .272), (.50, .322)]+RIDGE_2, DEPTH['ridge2'], 13, 1.90, 7000, NEAR, 47, .315, 9)
    mist(sc, 'Mist under the near ridge', 47, [(.25, .32), (.55, .325), (.75, .345), (.9, .385), (1.07, .43)], .030, .75, (243, 218, 236), 11)
