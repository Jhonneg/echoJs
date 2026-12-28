# Sunlit Pass, the valley: far snowy ranges and a sea of cloud, painted bank by bank from the horizon to the edge of the field.
from layout import *
from sky import canvas, field, read, layer, children, heap, drag, blur, facing, live, PAD
def ranges(sc, paint):
    """Real little mountains far away: sharp cones cut by gullies, lit from the sun's side."""
    for name, y0, seed, foot, top, count in (('far', 178, 71, .455, .522, 30), ('near', 166, 74, .440, .494, 22)):
        r = np.random.default_rng(seed); w, h = 1700, 150; u, y = np.meshgrid(np.linspace(-.08, 1.08, w), np.linspace(y0-7, y0+5, h)); x = (u-.5)*y0
        base = (foot-.5)*y0/ASPECT; z = np.zeros_like(x); z0 = (top-foot)*y0/ASPECT
        for i in range(count):
            cx, cy = (-.1+1.2*(i+r.uniform(-.4, .4))/count-.5)*y0, y0+r.uniform(-3, 2); H = z0*r.uniform(.38, 1)**1.1; W = H*r.uniform(2.6, 4.2); dx, dy = x-cx, (y-cy)*1.3; a = np.arctan2(dy, dx); d = np.hypot(dx, dy)
            z = np.maximum(z, H*(1-(d/W)**.86*(1+.34*np.abs(np.sin(a*2.5+i))+.20*np.abs(np.sin(a*5.5+2*i)))))
        n = read(field(1.75, 31), x*.030, y*.06+.2*seed); z = np.maximum(z+z0*.085*n*ease(z/z0*3), 0)
        gx, gy = np.gradient(z, x[0, 1]-x[0, 0], axis=1), np.gradient(z, y[1, 0]-y[0, 0], axis=0); L = np.sqrt(1+gx**2+gy**2); lit = clamp(.42+(gx*.75-gy*-.25+.25)/L*.75)
        snow = ease((z/z0-.22+.10*n-.10*np.abs(gy))/.25); c = blend(np.broadcast_to(srgb(186, 169, 226), z.shape+(3,)), srgb(236, 208, 232), lit); c = blend(c, blend(np.broadcast_to(srgb(208, 194, 241), z.shape+(3,)), srgb(255, 240, 234), lit), snow)
        c = blend(c, srgb(250, 226, 233), (.24 if name == 'far' else .08)+.60*np.exp(-z/z0*4.5)); c = blend(c, srgb(255, 232, 218), .40*np.exp(-((u-SUN[0])/.13)**2))
        p = np.stack([(u-.5)*y, y, base+z], -1).reshape(-1, 3); ob = mesh_object(sc, f'Pass | {name} range', p, P.grid_tris(h, w), paint, color=True); A.pose(ob, p, c.reshape(-1, 3))

EDGE = lambda u: np.interp(u, *np.array(FIELD_EDGE).T)
def bank(sc, i, n, rng):
    """One bank of cumulus: heaps of round puffs carrying smaller puffs, lit across their real roundness."""
    q = i/(n-1); y = float(np.exp(np.interp(q, [0, 1], np.log([125, 44])))); size = .0098*(5.4**q); level = .463-.200*q**1.25; slope = .70*q**1.3; squash = lerp(.52, .74, q)
    rough, soft = field(1.75, 31), field(2.3, 32); ph = rng.random(4)
    swell = lambda u: level+.024*ease((np.asarray(u)-.36)/.34)*ease((q-.30)/.35)+slope*(EDGE(u)-.235)+size*(1-.45*ease((np.asarray(u)-.55)/.35))*(.72*read(soft, np.asarray(u)*(1.9-.7*q)+ph[0], np.full(np.shape(u), ph[1]))+.25*read(soft, np.asarray(u)*(3.2-1.6*q)+ph[2], np.full(np.shape(u), ph[3])))
    def crest(u):                                                                      # banks before a wooded ridge stay below its trees
        c = swell(u); ridge = RIDGE_2 if y < DEPTH['ridge2'] else RIDGE_1 if y < DEPTH['ridge1'] else None
        return c if ridge is None else lerp(c, np.minimum(c, skyline(ridge, u)-.050-.80*size), ease((np.asarray(u)-.52)/.12))
    e = np.linspace(-PAD, 1+PAD, 200); lo, hi = crest(e).min()-size*2-.075*(.3+q), crest(e).max()+size*1.7; box = (-PAD, 1+PAD, lo, hi); u, v = canvas(*box, 2150 if q < .75 else 1700); H, W = u.shape
    px = (1+2*PAD)*ASPECT/(W-1); X0 = -PAD*ASPECT
    puffs = []; cols = int((1+2*PAD)*ASPECT/(size*1.05))
    for row in range(5):
        a = X0+(np.arange(cols)+rng.uniform(-.5, 1.5, cols))*size*1.05; r = size*rng.uniform(.55, 1.25, cols); z = crest(a/ASPECT)-size*(.45+.62*row)*squash*1.15-size*.35*rng.random(cols)*row; keep = rng.random(cols) < (1 if row == 0 else .72)
        puffs.append(np.c_[a, z, r, np.full(cols, row*size*.75)][keep])
    D, C = heap(children(rng, np.vstack(puffs), squash, px), squash, (H, W), X0, lo, px)
    top = crest(u[0]); under = (top[None]-v)/size                                        # how far below the crest, in puffs
    C = np.maximum(ease(C*1.7), ease((under-.25)/.45)); D = np.where(D < -5, -size*.2+size*np.minimum(under, 3)*.3, D)
    # Drag the paint about a little so that no puff keeps a compass-drawn edge.
    g = .55/size*.075; wx = size*(.10*read(rough, u*g*1.8+.1, v*g+.2)); wz = size*squash*(.10*read(rough, u*g*1.8+.6, v*g+.5))
    D, C = drag(wx, wz, px, D, C); m = max(int(size*.035/px), 1); fine = blur(D, m); wide = blur(D, max(int(size*.17/px), 2)); C = blur(C, m)
    lit = lambda D: facing(D, px, np.minimum((SUN[0]-u)*ASPECT, 0)-.30*np.exp(-np.maximum(u-SUN[0], 0)/.2), np.full_like(u, .36))   # always a little from the left, so that every heap has a shaded flank
    light = clamp(.46+.24*lit(fine)+.48*lit(wide)); light = ease((light-.22)/.78); crease = clamp((wide-fine)/(size*.30))
    path = np.exp(-(((u-SUN[0]-.03*q)/(.055+.085*q))**2)); side = clamp(1.05-.55*np.abs(u-SUN[0])); full = lambda *k: np.broadcast_to(srgb(*k), u.shape+(3,))
    trough = ease((under-.10-.45*light)/1.25); light = light*(1-.72*trough)                # each heap is lit on top and sinks into lilac at its foot
    c = blend(blend(full(199, 182, 234), srgb(218, 190, 231), .60*path), blend(full(250, 226, 240), srgb(255, 231, 217), clamp(side*.35+path*.55)), light)
    c = blend(c, srgb(194, 177, 231), .30*crease*(1-.5*path)); c = blend(c, srgb(255, 244, 228), clamp(light-.62)*2.2*(.20*side+.34*path))
    c = blend(c, srgb(230, 212, 243), .40*ease((under-1.3)/2.0)); c = blend(c, srgb(249, 224, 234), .34*(1-q)**1.6)
    # The gust runs out over the clouds, from the field towards the sun: each bank swells and leans away as it passes, then sinks back.
    near = .62*(1-q); wave = lambda u: vexp(vpow(vabs((vabs(u-.62)*.55+near-(state('t')-8.05)*.62)*(1/.17)), 2.)*-1.)*vstep(8., 8.35, state('t'))*(1-vstep(9.7, 10.9, state('t')))*vstep(0., .3, live('gust'))
    # They also climb the slope as they drift to the right, so that the feet of the wooded ridges stay covered.
    speed = .0006+.0016*q
    def move(u, v): w = wave(u); return w*(-.50*size/ASPECT), w*(.74*size)+(V.op('SINE', state('t')*.42+i*1.9)-math.sin(i*1.9))*(.055*size)+state('t')*vstep(.26, .42, u)*(speed*.55+.00022)
    def tint(c, u, v):
        # The curtain lies faintly in the lit tops; the gathering light warms the path under the sun.
        top_ = vstep(.55, .95, c[1]); under_sun = vexp(vpow(vabs((u-SUN[0]-.03*q)*(1/(.075+.085*q))), 2.)*-1.); c = mix3(c, srgb(255, 236, 208), live('glow')*(under_sun*.26+.05))
        c = mix3(c, mix3(srgb(238, 176, 232), srgb(255, 190, 214), vexp(vabs(u-SUN[0]-.05)*-5.)), live('bloom')*(top_*.20+.09)*(1-vstep(.62, .92, u))); return mix3(c, srgb(255, 246, 240), wave(u)*.26)
    layer(sc, f'Pass | cloud bank {i:02d}', y, box, c, clamp(C), speed, roll=(size*1.25, 1.3*i, .06+.03*q), move=move, tint=tint, grow=size*1.1)
def wisps(sc, y, box, rise, seed, strength):
    """Thin torn mist that climbs the foot of a ridge."""
    u, v = canvas(*box, 1500); r = field(1.75, 31); s = field(2.3, 32); t = v-rise(u)
    n = .6*read(s, u*.75+seed, t*2.0+.3*seed)+.55*read(r, u*.55+.4+seed+.25*t, t*1.7+seed); a = ease((n-.15)/1.7)*np.exp(-((t)/.035)**2)*ease((u-box[0])/.08)
    layer(sc, f'Pass | wisps {y}', y, box, blend(np.broadcast_to(srgb(238, 220, 245), u.shape+(3,)), srgb(255, 234, 230), ease((t+.02)/.05)), strength*a, .0016, roll=(.030, seed*9, .08))
def add(sc, paint, s, shared):
    rng = np.random.default_rng(63); ranges(sc, paint); n = 9
    for i in range(n): bank(sc, i, n, rng)
    wisps(sc, 60.5, (.50, 1+PAD, .24, .62), lambda u: skyline(RIDGE_2, u)-.055, .13, .75); wisps(sc, 82.5, (.34, 1+PAD, .30, .70), lambda u: skyline(RIDGE_1, u)-.050, .47, .75)
