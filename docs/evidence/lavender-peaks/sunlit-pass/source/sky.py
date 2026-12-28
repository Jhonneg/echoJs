# Sunlit Pass, the sky: pale lilac and rose, long painted streaks, a cream sun in broken cloud and soft beams across the air.
from layout import *
from scene import screen
PAD = .06
_n = {}
def field(power, seed, size=1024):
    """A repeating sheet of cloud-like noise without any lattice in it, one unit across, spread about 1."""
    if (power, seed) not in _n:
        r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(size)[:, None], np.fft.rfftfreq(size)[None])*size; f[0, 0] = 1
        a = np.where((f >= 2), f**-power, 0)*np.exp(2j*np.pi*r.random(f.shape)); z = np.fft.irfft2(a, (size, size)); _n[power, seed] = (z/z.std()).astype('f')
    return _n[power, seed]
def read(z, x, y):
    n = z.shape[0]; x, y = x*n, y*n; i, j = np.floor(x), np.floor(y); a, b = (x-i).astype('f'), (y-j).astype('f'); i, j = i.astype('i4') & (n-1), j.astype('i4') & (n-1); I, J = (i+1) & (n-1), (j+1) & (n-1)
    return (1-b)*((1-a)*z[j, i]+a*z[j, I])+b*((1-a)*z[J, i]+a*z[J, I])
def canvas(u0, u1, v0, v1, w):
    h = max(int(w*(v1-v0)/((u1-u0)*ASPECT)), 8); return np.meshgrid(np.linspace(u0, u1, w, dtype='f'), np.linspace(v0, v1, h, dtype='f'))
def ramp(d, stops, cols): cols = np.array([srgb(*c) for c in cols]); return np.stack([np.interp(d, stops, cols[:, k]) for k in range(3)], -1)
def live(name):
    """A value that only the clip drives; in the two stills it is absent and rests at 0."""
    g = bpy.data.node_groups['Lavender state']
    if name in g.nodes: return state(name)
    n = A.node('ShaderNodeValue'); n.outputs[0].default_value = 0; return V(n.outputs[0])
def rolling(x, y, size, seed, rate):
    """How far the paint at (x, y) has been carried since the start by slow eddies as large as a few puffs: nothing at t = 0."""
    out = []
    for w in (state('t')*rate+seed, seed):
        n = noise(x*(ASPECT/(3.2*size)), y*(1/(3.2*size)), w, 1.5, .5).sock.node; q = A.node('ShaderNodeSeparateColor'); V.tree.links.new(n.outputs[1], q.inputs[0]); out.append([V(o) for o in q.outputs[:2]])
    (a, b), (c, d) = out; return (a-c)*(size/ASPECT), (b-d)*size
def layer(sc, name, y, box, rgb, a=None, drift=0., alpha=None, roll=None, move=None, tint=None, grow=0.):
    """Hang a painted picture at distance y over the screen box (u0, u1, v0, v1). It drifts to the right by `drift` a second;
    roll = (puff size, seed, rate) turns its shapes over slowly, move(u, v) shifts it further and tint(rgb, u, v) lights it."""
    old = bpy.data.images.get(name)
    if old: bpy.data.images.remove(old)
    h, w = rgb.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
    px = np.ones((h, w, 4), 'f'); px[..., :3] = rgb+np.random.default_rng(5).normal(0, .0016, (h, w, 1)); px[..., 3] = 1 if a is None else a; im.pixels.foreach_set(px.ravel()); im.update()
    u0, u1, v0, v1 = box; made = []
    def tex():
        if made: return made[0]
        u, v, _ = screen(); x, z = u-state('t')*drift, v
        if roll: a_, b_ = rolling(x, z, *roll); x, z = x-a_, z-b_
        if move: a_, b_ = move(u, v); x, z = x-a_, z-b_
        n = A.node('ShaderNodeTexImage', image=im, extension='EXTEND'); c = A.node('ShaderNodeCombineXYZ')
        for i, q in enumerate(((x-u0)/(u1-u0), (z-v0)/(v1-v0))): V.tree.links.new(q.sock, c.inputs[i])
        V.tree.links.new(c.outputs[0], n.inputs['Vector']); made.append((n, u, v)); return made[0]
    def color():
        n, u, v = tex(); s = A.node('ShaderNodeSeparateColor'); V.tree.links.new(n.outputs[0], s.inputs[0]); c = [V(o) for o in s.outputs]; return tint(c, u, v) if tint else c
    def cover():
        n, u, v = tex(); q = V(n.outputs[1]); return q*alpha(u, v) if alpha else q
    m = material(name, color, None if a is None else cover)
    return mesh_object(sc, name, world(np.array([u0, u1, u1, u0]), np.array([v0, v0, v1+grow, v1+grow]), np.full(4, float(y))), [0, 1, 2, 0, 2, 3], m)

def children(rng, heaps, squash, px, plan=((7, (.34, .60)), (3, (.30, .55)))):
    """Smaller puffs budding from the upper face of each larger one. A puff is (across, height, radius, nearness), in frame heights."""
    out = [heaps]; last = heaps
    for count, scale in plan:
        m = np.repeat(last, count, 0); a = rng.uniform(-.25, math.pi+.25, len(m)); k = rng.uniform(.62, .98, len(m)); r = m[:, 2]*rng.uniform(*scale, len(m)); m = np.c_[m[:, 0]+np.cos(a)*k*m[:, 2], m[:, 1]+np.sin(a)*k*m[:, 2]*squash, r, m[:, 3]+m[:, 2]*np.sqrt(np.maximum(1-k*k, 0))*.8]
        last = m[m[:, 2] > 1.6*px]; out.append(last)
    return np.vstack(out)
def heap(puffs, squash, shape, X0, lo, px):
    """Pile the puffs up: how near the surface is at each point, and how solid the cloud is there."""
    H, W = shape; D = np.full(shape, -9., 'f'); C = np.zeros(shape, 'f')
    for x, z, r, f in puffs:
        a, b = int((x-r-X0)/px), int((x+r-X0)/px)+2; c, d = int((z-r*squash-lo)/px), int((z+r*squash-lo)/px)+2; a, c = max(a, 0), max(c, 0)
        if a >= W or c >= H or b <= 0 or d <= 0: continue
        t = 1-((X0+np.arange(a, min(b, W))*px-x)[None]/r)**2-((lo+np.arange(c, min(d, H))*px-z)[:, None]/(r*squash))**2; w = np.maximum(t, 0); S = (slice(c, min(d, H)), slice(a, min(b, W)))
        D[S] = np.where(t > 0, np.maximum(D[S], f+r*np.sqrt(w)), D[S]); C[S] = np.maximum(C[S], np.minimum(w*2.6, 1))
    return D, C
def drag(wx, wz, px, *pictures):
    H, W = wx.shape; j = np.clip((np.arange(H)[:, None]+wz/px).astype(int), 0, H-1); k = np.clip((np.arange(W)[None]+wx/px).astype(int), 0, W-1); return [p[j, k] for p in pictures]
def blur(a, m):
    for ax in (0, 1):
        for _ in range(2):
            s = np.cumsum(np.concatenate([np.repeat(a.take([0], ax), m+1, ax), a, np.repeat(a.take([-1], ax), m, ax)], ax), ax, dtype='f8'); a = ((s.take(range(2*m+1, s.shape[ax]), ax)-s.take(range(0, s.shape[ax]-2*m-1), ax))/(2*m+1)).astype('f')
    return a
def facing(D, px, sx, sz, front=.12):
    """How squarely the surface D faces a light in direction (sx, sz), a little in front of the picture."""
    gz, gx = np.gradient(D, px); return (-gx*sx-gz*sz+front)/(np.sqrt(1+gx**2+gz**2)*np.sqrt(sx**2+sz**2+front**2))

def add(sc, paint, s, shared):
    rough, soft = field(1.75, 31), field(2.3, 32); y = DEPTH
    away = lambda u, v: np.hypot((u-SUN[0])*ASPECT, v-SUN[1])
    # ---- the air: cream by the sun, rose along the horizon, lilac above
    box = (-PAD, 1+PAD, .38, 1+PAD); u, v = canvas(*box, 2300)
    wob = .018*read(soft, u*.5, v*.4)
    base = ramp(v+wob-.05*(u-.4), [.42, .52, .64, .78, .92, 1.06], [(252, 224, 222), (249, 214, 226), (243, 209, 235), (232, 206, 244), (218, 203, 247), (208, 197, 247)])
    d = np.maximum(away(u, v)+.7*wob, 0)
    c = blend(base, srgb(255, 226, 210), .85*np.exp(-(d/.20)**1.5)); c = blend(c, srgb(255, 238, 216), .55*np.exp(-(d/.10)**2))
    # ---- long streaks, swept up to the right as one brush would leave them
    lift = v-.30*np.maximum(u-.10, 0)**1.35-.05*np.sin(5.2*u+.6)+.012*read(soft, u*.45+.3, v*.5)
    curl = lift+.022*read(rough, u*.55+.2, v*.9); fine = read(rough, u*.40+.12, curl*4.2); body = read(soft, u*.42+.55, curl*2.6+.2); hair = read(rough, u*.26+.7, curl*11+.4)
    calm = 1-.45*ease((v-.74)/.06)*(1-ease((u-.62)/.12))
    k = ease((body*.55+fine*.42+hair*.30-.15)/1.25)*ease((v-.56)/.14)*calm
    layer(sc, 'Pass | sky', y['sky'], box, c); streak = blend(np.broadcast_to(srgb(255, 216, 226), c.shape), srgb(255, 232, 220), np.exp(-d/.30))
    edge = ease((body*.55+fine*.42+hair*.30-.70)/.9)*ease((v-.62)/.14)*calm
    # The streaks hang in front of the air, so that they can drift without taking the sun's glow along.
    k, edge = (.80*k*(1-.55*edge))[..., None], (.55*edge)[..., None]; a = k+edge; layer(sc, 'Pass | streaks', y['sky']-6, box, (streak*k+srgb(255, 242, 238)*edge)/np.maximum(a, 1e-4), a[..., 0], .0011, roll=(.075, 3.1, .035))
    # The sun's halo: it warms while the light gathers in the lavender, and breathes a little on the beat.
    def halo():
        u, v, _ = screen(); du, dv = (u-SUN[0])*ASPECT, v-SUN[1]; r2 = du*du+dv*dv; return vexp(r2*-26.)*(live('glow')*.30+live('beat')*.055)+vexp(r2*-5.)*(live('glow')*.13+live('beat')*.012)
    A.plate(sc, 'Pass | halo', y['sky']-14, material('Pass | halo', lambda: list(srgb(255, 231, 208)), alpha=halo))
    # ---- the sun
    ang = np.linspace(0, math.tau, 129)[:-1]; pts = np.vstack([world(SUN[0], SUN[1], y['sun']), world(SUN[0]+SUN_R*np.cos(ang)/ASPECT, SUN[1]+SUN_R*np.sin(ang), np.full(128, float(y['sun'])))]); i = np.arange(128)
    ob = mesh_object(sc, 'Pass | sun', pts, np.c_[np.zeros(128, int), i+1, (i+1) % 128+1], paint, color=True); q = np.r_[[-1.], np.sin(ang)]*.5+.5
    A.pose(ob, pts, blend(srgb(255, 249, 226), srgb(255, 252, 238), q))
    # ---- broken cloud streaming away from it
    box = (-PAD, .64, .53, .82); u, v = canvas(*box, 1800); px = (box[1]-box[0])*ASPECT/(u.shape[1]-1); X0 = box[0]*ASPECT; rng = np.random.default_rng(44); squash = .56
    # each drift: across from, to, height at both ends, thickness, how many heaps
    drifts = [(-.10, .152, .716, .690, .046, 60), (-.10, .095, .668, .664, .026, 44), (.040, .135, .738, .722, .017, 20), (.208, .345, .700, .694, .040, 40), (.290, .445, .676, .652, .036, 44), (.225, .330, .655, .648, .013, 26),
              (.390, .490, .640, .626, .018, 30)]
    heaps = []
    for a, b, va, vb, thick, count in drifts:
        g = np.sort(rng.random(count)); lump = .62+.55*np.abs(np.sin(g*9.+rng.uniform(0, 6)))*rng.uniform(.6, 1.1, count); full = np.sqrt(np.sin(np.pi*clamp(g*.94+.03)))*lump
        heaps.append(np.c_[(a+(b-a)*g)*ASPECT, va+(vb-va)*g+thick*full*rng.uniform(-.45, .75, count), thick*full*rng.uniform(.55, 1.05, count), thick*rng.random(count)])
    D, C = heap(children(rng, np.vstack(heaps), squash, px), squash, u.shape, X0, box[2], px); D = np.where(D < -5, -.01, D)
    wx = .0055*read(rough, u*3.2, v*3.+.2)+.0050*read(rough, u*1.6+.4, v*11+.5); wz = .0030*read(rough, u*3.2+.5, v*3.+.7)+.0014*read(rough, u*11+.3, v*9+.1); D, C = drag(wx, wz, px, D, C)
    d = away(u, v); sx, sz = (SUN[0]-u)*ASPECT, SUN[1]-v+.05; l = np.hypot(sx, sz)+.02; sx, sz = sx/l, sz/l
    light = .55*facing(blur(D, 2), px, sx, sz)+.45*facing(blur(D, 11), px, sx, sz); light = ease((light+.35)/1.15); near = np.exp(-d/.20)
    # torn ends and undersides, combed out by the wind
    comb = read(rough, u*2.2+.3, v*8+.6); ends = ease((u-.02)/.10)*ease((.60-u)/.16)*ease((np.abs(u-SUN[0]))/.05); solid = blur(C, 2); wide = blur(C, 13)
    cover = solid*ease((wide*1.60+.50*comb-.46)/.62); veil = ease((blur(C, 34)*1.7+.55*comb-.40)/1.0)*.66*(1-ease((v-.770)/.03))
    c = blend(np.broadcast_to(srgb(212, 184, 228), u.shape+(3,)), srgb(251, 219, 231), light); c = blend(c, srgb(255, 228, 212), clamp(near*(.15+1.05*light)))
    rim = clamp((1-wide)*1.9-.20)*clamp(.20+1.1*light)*(.60+1.5*near); c = blend(c, srgb(255, 243, 230), clamp(rim))
    alpha = np.maximum(cover*.95, veil); c = blend(blend(np.broadcast_to(srgb(243, 208, 228), u.shape+(3,)), srgb(255, 232, 218), near), c, ease(cover*1.6))
    # one thin wisp drawn across the lower face of the sun
    line = .642-.05*(u-SUN[0])+.0022*read(rough, u*1.8, v*.5+.2); thread = ease((np.exp(-((v-line)/.0060)**2)+.45*np.exp(-((v-line-.013)/.0035)**2)*ease((u-.17)/.05)+.16*comb-.28)/.7)*np.exp(-((u-SUN[0]-.012)/.062)**4)*.80
    c = blend(c, blend(np.broadcast_to(srgb(247, 206, 214), u.shape+(3,)), srgb(255, 236, 214), ease((v-line+.002)/.006)), clamp(thread*1.3)); alpha = np.maximum(alpha, thread)
    alpha = alpha*ease((v-.53)/.03)*ease((.82-v)/.02)*ease((.64-u)/.05)
    layer(sc, 'Pass | broken cloud', y['clouds'], box, c, alpha, .0008, roll=(.030, 7.7, .055), tint=lambda c, u, v: mix3(c, srgb(255, 230, 206), live('glow')*.14))
    # ---- beams, from the gap in the cloud down to the right, in the air before the mountain
    box = (-PAD, 1+PAD, .22, .70); u, v = canvas(*box, 1100); X, Z = (u-SUN[0])*ASPECT, SUN[1]-v; r = np.hypot(X, Z); th = np.degrees(np.arctan2(Z, X))
    b = sum(k*np.exp(-((th-t)/w)**2) for t, w, k in ((13.5, 2.6, .80), (22.5, 3.4, 1.), (35, 3.6, .72), (49, 3.2, .42)))+.16*np.exp(-((th-26)/22)**2)
    b = b*(1+.07*read(soft, th/60+.2, r*.02+.3))*ease((r-.050)/.11)*np.exp(-r/.80)*(1-ease((r-.55)/.60))*ease((v-.30)/.14)
    # They turn a little about the sun, thicken and thin one by one, and gain some strength while the light gathers.
    def swing(u, v): k = V.op('SINE', state('t')*.21)*.020; return (v-SUN[1])*(-1/ASPECT)*k, (u-SUN[0])*ASPECT*k
    def shine(u, v):
        th = V.op('ARCTAN2', SUN[1]-v, (u-SUN[0])*ASPECT); return (1+(noise(th*5., 0., state('t')*.10+4., 1, .5)-noise(th*5., 0., 4., 1, .5))*1.5)*(1+live('glow')*.32+live('beat')*.03)
    layer(sc, 'Pass | sunbeams', 59, box, np.broadcast_to(srgb(255, 240, 218), u.shape+(3,)), clamp(.78*b), alpha=shine, move=swing)
