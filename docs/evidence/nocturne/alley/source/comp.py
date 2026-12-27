"""Plays the ten-second song through the alley. usage: comp.py FROM TO STEP OUTDIR   (30 fps)
First: python3 paint.py ; blender -b -P layers.py -- 1600 72 ids,mask,base,sign,strips,bridge,w1,w2,w3,dj,violet,vend,room04,room12,room22,room50,room97,clean,beam0..beam7 (each named) ; blender -b -P unpack.py"""
import os, sys, json, math; os.environ.setdefault('OPENBLAS_NUM_THREADS', '2'); H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter; from people import joints; import random
A0, A1, ST, OUT = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; os.makedirs(OUT, exist_ok=True); FPS = 30
J = json.load(open(H + '/lg/info.json')); N = json.load(open(H + '/lg/names.json')); L = np.load(H + '/lg/L.npy', mmap_mode='r'); ID = np.load(H + '/lg/ids.npy'); MASK = np.load(H + '/lg/mask.npy'); h, w = MASK.shape; u = w / 1920; Z = ID[..., 7]; lum = np.array((.2126, .7152, .0722))
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# ---- the same song as the city preview: groove 0-4 s, build 4-6.5 s, drop at 6.5 s
DROP = 6.5; KICK = [i * .5 for i in range(9)] + [4.5, 5.] + [DROP + i * .5 for i in range(7)]; SNARE = [.5, 1.5, 2.5, 3.5, 4.5, 5., 5.5, 5.75, 6., 6.125, 6.25, 6.375] + [7., 8., 9.]; HAT = [i * .25 for i in range(16)] + [4 + i * .125 for i in range(19)] + [DROP + i * .25 for i in range(14)]
last = lambda ev, t: max((e for e in ev if e <= t + 1e-6), default=-9.); count = lambda ev, t: sum(e <= t + 1e-6 for e in ev)
def hit(ev, t, decay, att=.035): a = t - last(ev, t); return float(smooth(0, att, a + .012)) * math.exp(-max(0, a - att) / decay)
# ---- the door: hangs low in the groove, rattles nearly shut in the build, flies up on the drop
def door(t):
    if t < 4.: return .185 + .030 * hit(KICK, t, .16)
    if t < DROP: b = (t - 4) / 2.5; return .185 - .125 * float(smooth(0, .85, b)) + .010 * b * math.sin(t * 71) * (.4 + hit(SNARE, t, .1)) - .035 * float(smooth(6.28, 6.42, t))
    a = (t - DROP) / .34; return .03 + .94 * (1 - (1 - min(1, a)) ** 3) + .02 * math.exp(-max(0, a - 1) * 2.) * math.sin(max(0, a - 1) * 9)
OPS = [4, 12, 22, 50, 97]
def around(op):
    o = np.clip(op * 100, 4, 97); i = min(3, max(0, np.searchsorted(OPS, o, 'right') - 1)); f = (o - OPS[i]) / (OPS[i + 1] - OPS[i]); g = np.zeros(5); g[i] = 1 - f; g[i + 1] = f; return g * (min(1, op / .04) if op < .04 else 1)
# ---- camera helpers
R = np.array(J['rot']); C = np.array(J['cam']); K = J['lens'] / 36 * w
def project(p): q = (np.asarray(p, float) - C) @ R; return w / 2 + K * q[..., 0] / -q[..., 2], h / 2 - K * q[..., 1] / -q[..., 2], -q[..., 2]
X, Y = np.meshgrid(np.arange(w) + .5 - w / 2, h / 2 - np.arange(h) - .5); RAY = np.stack([X / K, Y / K, -np.ones_like(X)], -1) @ R.T
DX, DW, DH, GY = J['door']; tdoor = (GY + .12 - C[1]) / RAY[..., 1]; dz = C[2] + RAY[..., 2] * tdoor; dx_ = C[0] + RAY[..., 0] * tdoor; inside = (np.abs(dx_ - DX) < DW / 2 + .06) & (dz > -.03) & (dz < DH + .06); MASK = np.clip(MASK, 0, 1) * inside; m_y, m_x = np.nonzero(MASK > .01); bx0, bx1, by0, by1 = m_x.min() - 2, m_x.max() + 3, m_y.min() - 2, m_y.max() + 3
# ---- moving people, drawn as silhouettes
def mix(a, b, f): q = lambda p, r: tuple(x + (y - x) * f for x, y in zip(p, r)); return dict(head=q(a['head'], b['head']), limbs=[(q(l[0], m[0]), q(l[1], m[1]), l[2], l[3]) for l, m in zip(a['limbs'], b['limbs'])])
MOVES = (('sway', 'one'), ('up', 'clap'), ('wave', 'sway'), ('one', 'up'), ('clap', 'wave'))
def dancer(i, t):
    """Poses change on the beat; hands rise through the build, and everyone jumps together after the drop."""
    b = float(smooth(4.6, 6.3, t)) * (t < DROP); hot = t >= DROP; ph = t * 2 + (i % 3) * .5 * (not hot); f = float(smooth(.0, .45, ph % 1)); k = int(ph) + i; mv = MOVES[(i * 7 + int(ph) // 8) % 5]; ln = .11 * math.sin(math.pi * ph + i); A, B = joints(mv[k % 2], ln), joints(mv[(k + 1) % 2], -ln); P = mix(A, B, f)
    own = joints(('up', 'wave', 'one', 'clap')[i % 4], ln + .10 * math.sin(i * 2.4))
    if hot: P = mix(P, own, .45 + .25 * math.sin(i * 1.7 + t))
    if b: P = mix(P, own, b)
    return P, (.050 if hot else .018) * abs(math.sin(math.pi * (t * 2 + (0 if hot else i * .3)))) * (1 - b)
def draw(d, P, X0, Y0, sx, sy, c, up=0.):
    T = lambda p: (X0 + p[0] * sx, Y0 - (p[1] + up) * sy)
    for a, b, r0, r1 in P['limbs']:
        (ax, ay), (qx, qy) = T(a), T(b); n = max(2, int(math.hypot(qx - ax, qy - ay) / max(1.5, r1 * sy * .5)))
        for j in range(n + 1): f = j / n; r = r0 + (r1 - r0) * f; d.ellipse([ax + (qx - ax) * f - r * sx, ay + (qy - ay) * f - r * sy, ax + (qx - ax) * f + r * sx, ay + (qy - ay) * f + r * sy], fill=c)
    x, y = T(P['head']); d.ellipse([x - .060 * sx, y - .075 * sy, x + .060 * sx, y + .075 * sy], fill=c)
def pane(kind, t):
    """What shows through one window: 1 is clear glass, 0 a solid shadow."""
    W_, H_ = dict(big=(420, 300), low=(420, 230), dj=(200, 280)).get(kind, (300, 230)); im = Image.new('L', (W_, H_), 255); d = ImageDraw.Draw(im)
    if kind == 'dj':
        bob = .018 * abs(math.sin(math.pi * t * 2)); P = mix(joints('dj', .08 + .06 * math.sin(math.pi * t * 2)), joints('up' if t >= DROP else 'dj', 0), .6 * float(t >= DROP) * float(smooth(0, .2, t - DROP)) * (.5 + .5 * math.cos(math.pi * (t - DROP)))); draw(d, P, 100, 312, 225, 225, 12, bob); d.rectangle([20, 208, 180, 280], fill=12); d.rectangle([32, 197, 80, 208], fill=12); d.rectangle([120, 197, 168, 208], fill=12); bl = 1.6
    elif kind == 'big': [draw(d, *(lambda q: (q[0], x * W_, H_ * (1.50 + .05 * (i % 2)), H_ * .98, H_ * .98, 14, q[1]))(dancer(i, t))) for i, x in enumerate((.10, .37, .64, .90))]; bl = 2.
    elif kind == 'low': [draw(d, *(lambda q: (q[0], x * W_, H_ * (1.66 + .09 * (i % 2)), H_ * 1.28, H_ * 1.28, 14, q[1]))(dancer(i + 5, t))) for i, x in enumerate((.17, .52, .85))]; bl = 2.6
    else: i = 11 + int(kind); [draw(d, *(lambda q: (q[0], x * W_, H_ * 1.4, H_ * 1.1, H_ * 1.1, 60, q[1]))(dancer(i + j, t))) for j, x in enumerate((.3, .72))]; bl = 4.
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(bl)), 'f') / 255; yy, xx = np.mgrid[0:H_, 0:W_]; return (a * (.74 + .34 * np.exp(-((xx / W_ - .5 - .3 * math.sin(t * 1.3)) ** 2 + (yy / H_ - .25) ** 2) / .12)))[::-1]
def sample(a, x, y): q, W_ = a.shape; x, y = np.clip(x, 0, 1) * (W_ - 1.001), np.clip(y, 0, 1) * (q - 1.001); i, j = x.astype(int), y.astype(int); fx, fy = x - i, y - j; return (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy
# ---- which pixels belong to which light
cov = ID[..., 0]; gid = np.rint(ID[..., 1] / np.maximum(cov, 1e-4)).astype(int); pos = ID[..., 3:6] / np.maximum(cov, 1e-4)[..., None]; E = {}
for n, name in enumerate(J['gids']): q = np.nonzero((gid == n) & (cov > .01)); E[name] = (q, np.minimum(1, cov[q] * 6), pos[q])
PANES = []
for i, (side, y0, y1, z0, z1) in enumerate(J['win']): q, c_, p = E[f'win{i}']; U = (p[:, 1] - y0) / (y1 - y0); PANES.append((q, c_, U if side < 0 else 1 - U, (p[:, 2] - z0) / (z1 - z0), ('big', 'low', '2', '3', '4', '5')[i], ('w1', 'w2', 'w3', 'w3', 'w3', 'w3')[i]))
q, c_, p = E['dj']; PANES.append((q, c_, (p[:, 0] + 3.35) / 1.1, (p[:, 2] - 3.7) / 2.4, 'dj', 'dj')); I = {n: i for i, n in enumerate(N)}
rg = np.random.default_rng(6); rr = random.Random(5); CROWD = sorted([(DX - 2.35 + (i * .618 % 1) * 4.7, GY + 1.0 + (i % 5) * .9 + rr.uniform(-.2, .2), rr.uniform(1.62, 1.86), i) for i in range(17)], key=lambda q: -q[1])
def crowd(t):
    S = 3; im = Image.new('L', ((bx1 - bx0) * S, (by1 - by0) * S), 0); d = ImageDraw.Draw(im)
    for x, y, hh, i in CROWD: P, up = dancer(i, t); px, py, dep = project((x, y, 0)); s = K / dep * hh * S; draw(d, P, (px - bx0) * S, (py - by0) * S, s, s, 255, up)
    return np.asarray(im.resize((bx1 - bx0, by1 - by0), Image.BOX), 'f') / 255
def cat(c, t):
    S = 4; x, y, dep = project((-3.27, 7.35, 1.18)); s = K / dep; a, b, e, g = [int(v) for v in (x - .35 * s, y - .8 * s, x + .6 * s, y + .12 * s)]; im = Image.new('L', ((e - a) * S, (g - b) * S), 0); d = ImageDraw.Draw(im); T = lambda px, pz: ((x + px * s - a) * S, (y - pz * s - b) * S); B = lambda px, pz, rx, rz: d.ellipse([T(px - rx, 0)[0], T(0, pz + rz)[1], T(px + rx, 0)[0], T(0, pz - rz)[1]], fill=255)
    nod = .018 * hit(KICK, t, .16); lx = .02 * math.sin(math.pi * t); up = .05 * float(smooth(0, .12, t - DROP)) * math.exp(-max(0, t - DROP) / .8) if t >= DROP else 0
    B(0, .16, .14, .18); B(-.03 + lx * .4, .32, .105, .13); hx, hz = -.05 + lx, .47 + up - nod; B(hx, hz, .098, .085); [d.polygon([T(hx + q * .092, hz + .02), T(hx + q * .075, hz + .16), T(hx + q * .015, hz + .07)], fill=255) for q in (-1, 1)]; B(-.08, .12, .035, .13); B(-.02, .12, .035, .13)
    sw = math.sin(math.pi * 2 * t) * .10; pts = [T(.1 + .30 * f, .03 + .02 * f + .36 * f ** 3 + sw * f ** 2 * .4) if f < .75 else T(.325 + (f - .75) * (.10 + sw * 1.6), .20 + (f - .75) * 1.0 + sw * .22) for f in np.linspace(0, 1, 140)]; [d.ellipse([px - r, py - r, px + r, py + r], fill=255) for (px, py), r in zip(pts, np.linspace(.030, .017, 140) * s * S)]
    m = np.asarray(im.resize((e - a, g - b), Image.BOX), 'f')[..., None] / 255; c[b:g, a:e] = c[b:g, a:e] * (1 - m) + m * np.array((.004, .010, .014), 'f')
def bloom(c):
    HH, WW = (h + 127) // 128 * 128, (w + 127) // 128 * 128; a = np.pad(np.minimum(c, 14), ((0, HH - h), (0, WW - w), (0, 0)), 'edge'); Q = []
    def tap(a):
        for ax in (0, 1): p = np.pad(a, [(1, 1) if i == ax else (0, 0) for i in range(3)], 'edge'); s0, s1, s2 = [tuple(slice(i, i + a.shape[ax]) if j == ax else slice(None) for j in range(3)) for i in range(3)]; a = .25 * p[s0] + .5 * p[s1] + .25 * p[s2]
        return a
    for i in range(7): a = tap(a); a = a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 3).mean((1, 3)); Q.append(a)
    g = (.06, .065, .05, .045, .04, .032, .026); acc = Q[-1] * g[-1]
    for i in range(6, -1, -1):
        acc = tap(np.repeat(np.repeat(acc, 2, 0), 2, 1))
        if i: acc = acc + Q[i - 1] * g[i - 1]
    return acc[:h, :w], Q[3]
NR = 1500; rd, rx_, rph, ra, rs = 2.5 * 12 ** rg.random(NR), rg.random(NR) * 1.12, rg.random(NR), rg.uniform(.4, 1, NR), rg.uniform(.9, 1.1, NR); wet = ID[..., 6] > .5; ry, rx = np.nonzero(wet); drops = [(rg.random() * 10.6 - .6, rg.integers(len(ry))) for _ in range(420)]
FONT = ImageFont.truetype('/usr/share/fonts/liberation/LiberationSans-Bold.ttf', int(19 * w / 1600)); BARH = int(60 * w / 1600) // 2 * 2
def frame(n):
    t = n / FPS; hot = t >= DROP; dt = t - DROP; b = float(smooth(4., 6.3, t)) * (not hot); dark = 1 - .80 * float(smooth(6.26, 6.42, t)) * (not hot); k = hit(KICK, t, .17); sn = hit(SNARE, t, .16); op = door(t); burst = math.exp(-max(0, dt) / .5) if hot else 0
    mel = .5 + .5 * math.sin(2 * math.pi * t / 2)
    # How strongly each family shines. The groove is held back so the drop has somewhere to go.
    g = dict(base=.95 - .15 * b, vend=1. * (1 - .3 * (sn > .6) * b), sign=((.56 + .30 * k + .16 * burst) if hot else (.10 + .36 * k) * (1 - .75 * b)) * dark, strips=((.55 + .7 * k) if hot else (.08 + .30 * k) * (1 - .5 * b) + .10 * b * sn) * dark, bridge=((.35 + .85 * sn + .4 * burst) if hot else .02 + .30 * sn * (1 - .4 * b)) * dark,
        w1=((1. + .2 * k) if hot else .27 + .13 * mel - .10 * b) * dark, w2=((1. + .2 * k) if hot else .34 + .10 * (1 - mel) - .14 * b) * dark, w3=((.9 + .2 * sn) if hot else .10 + .10 * mel - .04 * b) * dark, dj=((1.05 + .35 * k) if hot else .22 + .16 * k + .15 * b) * dark, violet=1.)
    rm = ((.95 + .30 * k + .35 * burst) if hot else (.75 + .40 * k) * (1 - .2 * b) + .9 * b * (.35 + .65 * sn)) * (dark * .7 + .3); W = np.zeros(len(N)); rel = {}
    for n_, v in g.items(): W[I[n_]] = v
    for i, v in enumerate(around(op)): W[I[f'room{OPS[i]:02d}']] = v * rm
    # Treble: the violet tubes take turns.
    q, c_, p = E['violet']; hc = count(HAT, t); tube = np.floor(p[:, 1] * 3.1 + p[:, 2] / 4.2).astype(int); v = (.22 if hot else .07) + (1.5 if hot else .75) * hit(HAT, t, .11) * ((tube + hc) % 3 == 0); W[I['violet']] = v.mean() * dark; ex = [(q, c_ * (v * dark - W[I['violet']]), 'violet')]
    # Bass: a wave runs down the NOCTURNE sign and out along the wall lights.
    q, c_, p = E['sign']; d = (6.4 - p[:, 2]) / 4.9; a = (t - last(KICK, t)) / .30; v = W[I['sign']] * (1 + (.75 if not hot else .35) * np.exp(-((d - a) / .20) ** 2) - (.25 if not hot else .10)); ex.append((q, c_ * (v - W[I['sign']]), 'sign'))
    q, c_, p = E['strips']; a = (t - last(KICK, t)) / .34; v = W[I['strips']] * (.65 + 1.2 * np.exp(-(((24 - p[:, 1]) / 13 - a) / .28) ** 2)); ex.append((q, c_ * (v - W[I['strips']]), 'strips'))
    # Mids: the dancers in the windows.
    for q, c_, U, V, kind, fam in PANES: pic = pane(kind, t); m = float(pic.mean()); W[I[fam]] = g[fam] * (m if fam != 'w3' else .8); ex.append((q, c_ * (g[fam] * sample(pic, U, V) - W[I[fam]]), fam))
    if hot:   # Club lights take turns, one per beat. Only these three of the eight clear the door frame.
        for i, (n_, v) in enumerate((('beam5', 1.), ('beam0', 2.6), ('beam4', 2.4))): W[I[n_]] = v * float(smooth(.10, .32, dt)) * (.15 + 1. * max(0, math.cos(math.pi * (((dt * 2 - i - .6 + 1.5) % 3) - 1.5) / 1.7)) ** 2 + .35 * burst)
    c = np.zeros((h, w, 3), 'f')
    for i in range(len(N)):
        if W[i] > 1e-4: c += L[i] * np.float32(W[i])
    for q, dv, fam in ex: c[q] += L[I[fam]][q] * dv[:, None].astype('f')
    c = np.maximum(c, 0)
    # The doorway itself, with an exact shutter edge and a moving crowd behind it.
    bb = (slice(by0, by1), slice(bx0, bx1)); px = K / (GY + .7); vis = np.clip((op * DH - dz[bb]) * px + .5, 0, 1) * MASK[bb]; shut = sum(L[I[n_]][bb] * np.float32(W[I[n_]]) for n_ in g if n_ in I and W[I[n_]] > 1e-4) + L[I['room04']][bb] * np.float32(rm); back = L[I['clean']][bb] * np.float32(rm); cr = crowd(t)[..., None]; back = back * (1 - .985 * cr) ** 2.2 + cr * np.array((.050, .012, .030), 'f') * rm + sum((L[I[f'beam{i}']][bb] * np.float32(W[I[f'beam{i}']]) for i in range(8)), 0 * back) * .5
    ms = MASK[bb][..., None]; c[bb] = c[bb] * (1 - ms) + (shut * (1 - vis[..., None] / np.maximum(ms, 1e-3)) + back * vis[..., None] / np.maximum(ms, 1e-3)) * ms
    cat(c, t)
    # Wet stone: reflections shiver and drops leave rings.
    dx = 1.7 * u * np.sin(ry / (9 * u) + t * 3.1 + np.sin(rx / (60 * u))) + 1.1 * u * np.sin(ry / (4.3 * u) - t * 4.7 + rx / (37 * u)); dy = 1.2 * u * np.sin(rx / (31 * u) + t * 2.3 + ry / (11 * u)); jy, jx = np.clip(ry + dy, 0, h - 1).astype(int), np.clip(rx + dx, 0, w - 1).astype(int); ok = wet[jy, jx]; c[ry, rx] = c[np.where(ok, jy, ry), np.where(ok, jx, rx)]
    for t0, i in drops:
        a = t - t0
        if 0 < a < .55:
            y0, x0 = ry[i], rx[i]; per = max(.05, (y0 / h - .66) / .34); r = (3 + 40 * a) * u * (.25 + per); an = np.linspace(0, 6.283, 44, endpoint=False); yy, xx = (y0 + r * .32 * np.sin(an)).astype(int), (x0 + r * np.cos(an)).astype(int); o = (yy >= 0) & (yy < h) & (xx >= 0) & (xx < w); yy, xx = yy[o], xx[o]; o = wet[yy, xx]; c[yy[o], xx[o]] += (1 - a / .55) * (np.array((.010, .018, .035)) + c[yy[o], xx[o]] * .55)
    gl, mid = bloom(c); q = np.linspace(0, 1, 150)[None]; ylen = (430 / rd + 9)[:, None] * u * .8; y = ((rph + rs * t * 9 / rd) % 1)[:, None] * (h + 240 * u) - 120 * u + q * ylen; x = rx_[:, None] * w - (y / h) * .09 * h; a = (np.where(rd > 6, .16, .10) * ra)[:, None] * np.sin(q * math.pi) * (ylen / 150) * .75; xi, yi, dd, aa = x.ravel(), y.ravel().astype(int), np.repeat(rd, 150), a.ravel(); o = (xi >= 0) & (xi < w - 1.01) & (yi >= 0) & (yi < h); xi, yi, dd, aa = xi[o], yi[o], dd[o], aa[o]; x0 = xi.astype(int); o = Z[yi, x0] > dd; xi, yi, aa, x0 = xi[o], yi[o], aa[o], x0[o]; fx = xi - x0; rn = np.bincount(yi * w + x0, aa * (1 - fx), h * w) + np.bincount(yi * w + x0 + 1, aa * fx, h * w)
    c = c + gl + rn.reshape(h, w, 1).astype('f') * (np.array((.02, .05, .10), 'f') + np.repeat(np.repeat(mid, 16, 0), 16, 1)[:h, :w] * 1.5); c = c * 1.6; yv, xv = np.ogrid[0:h, 0:w]; c = np.maximum(c * (1 - .45 * ((xv / w - .5) ** 2 * 2.2 + (yv / h - .5) ** 2 * 1.6))[..., None], 0); c = c * (c + .006) / (c + .040); c = 1 - np.exp(-1.25 * c); l = (c @ lum)[..., None]; c = np.clip(l + (c - l) * 1.05, 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
    im = Image.fromarray((c * 255 + rg.random((h, w, 1))).clip(0, 255).astype('u1')); full = Image.new('RGB', (w, h + BARH), (8, 8, 16)); full.paste(im, (0, 0)); d = ImageDraw.Draw(full); s = w / 1600; yb = h + BARH // 2; sec = 'GROOVE' if t < 4 else 'BUILD' if t < DROP else 'DROP'; d.text((24 * s, yb), sec, font=FONT, fill=(255, 255, 255), anchor='lm'); d.rectangle((140 * s, yb - 2 * s, 640 * s, yb + 2 * s), fill=(44, 44, 66)); d.rectangle((140 * s, yb - 2 * s, (140 + 50 * t) * s, yb + 2 * s), fill=(190, 190, 220)); [d.rectangle(((140 + 50 * e) * s - 1, yb - 8 * s, (140 + 50 * e) * s + 1, yb + 8 * s), fill=(120, 120, 150)) for e in (4, DROP)]
    for i, (nm, v, col) in enumerate((('KICK', hit(KICK, t, .14), (255, 90, 200)), ('SNARE', hit(SNARE, t, .14), (120, 255, 190)), ('HATS', hit(HAT, t, .07), (110, 225, 255)), ('MELODY', (.55 + .35 * math.sin(2 * math.pi * t / 2)) * (t < 4.2 or hot), (180, 130, 255)))): x = (760 + i * 205) * s; r = 9 * s; d.ellipse((x - r, yb - r, x + r, yb + r), fill=tuple(int(30 + (q - 30) * v) for q in col)); d.text((x + 20 * s, yb), nm, font=FONT, fill=tuple(int(120 + 120 * v) for _ in range(3)), anchor='lm')
    full.save(f'{OUT}/{n:04d}.png', compress_level=1)
for n in range(A0, A1, ST): frame(n)
