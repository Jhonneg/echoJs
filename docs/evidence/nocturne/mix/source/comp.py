"""Plays a ten-second song through the light groups. usage: comp.py FROM TO STEP OUTDIR   (frames at 30 fps)"""
import os, sys, json, math; os.environ.setdefault('OPENBLAS_NUM_THREADS', '2'); HERE = os.path.dirname(os.path.abspath(__file__))
import numpy as np; from PIL import Image, ImageDraw, ImageFont, ImageFilter
A0, A1, ST, OUT = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; os.makedirs(OUT, exist_ok=True); FPS = 30
J = json.load(open(HERE + '/lights.json')); G, INFO = J['groups'], J['info']; I = {n: i for i, n in enumerate(G)}; aux = np.load(HERE + '/aux.npy'); Z = np.load(HERE + '/z.npy'); LG = np.load(HERE + '/lg.npy', mmap_mode='r'); TR = np.load(HERE + '/train.npy'); h, w = Z.shape; u = w / 1920
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# ---- the song: 120 beats a minute, groove 0-4 s, build 4-6.5 s, drop at 6.5 s
DROP = 6.5; KICK = [i * .5 for i in range(9)] + [4.5, 5.] + [DROP + i * .5 for i in range(7)]; SNARE = [.5, 1.5, 2.5, 3.5, 4.5, 5., 5.5, 5.75, 6., 6.125, 6.25, 6.375] + [7., 8., 9.]; HAT = [i * .25 for i in range(16)] + [4 + i * .125 for i in range(19)] + [DROP + i * .25 for i in range(14)]
last = lambda ev, t: max((e for e in ev if e <= t + 1e-6), default=-9.); count = lambda ev, t: sum(e <= t + 1e-6 for e in ev)
def hit(ev, t, decay, att=.035): a = t - last(ev, t); return smooth(0, att, a + .012) * math.exp(-max(0, a - att) / decay)
# ---- billboards: every ad belongs to one of ECHO's landscapes, and each snare hands one board to the next ad
import ads
START = ['redline', 'bloom', 'starsector', 'deadair', 'crimson']; SWAPS = [(.5, 3, 'delirium'), (1.5, 0, 'deadair'), (2.5, 1, 'lavender'), (3.5, 4, 'redline'), (4.5, 3, 'crimson'), (5., 1, 'delirium'), (5.5, 2, 'lavender'), (5.75, 4, 'bloom'), (6., 1, 'starsector'), (6.125, 3, 'redline'), (6.25, 4, 'crimson'), (6.375, 1, 'delirium'), (7., 1, 'starsector'), (8., 4, 'delirium'), (9., 0, 'bloom')]
now = list(START)
for e, k, n in SWAPS: assert e in SNARE and n not in now, (e, n); now[k] = n
def picture(name, k, t):
    A = INFO[f'SCR{k}']['aspect']; dt = t - DROP; pad = 1.
    m = dict(kick=hit(KICK, t, .16), snare=hit(SNARE, t, .16), mel=.5 + .4 * math.sin(math.pi * t), snares=count(SNARE, t), drop=dt if dt >= 0 else -1., hot=smooth(0, .12, dt) * math.exp(-max(0, dt - .5) / 1.1) if dt >= 0 else 0.)
    im = ads.ADS[name](A / pad, 480, t, m); im = im.resize((int(240 * pad * A / pad), int(240 * pad)), Image.LANCZOS); a = np.asarray(im, 'f')
    if pad < 1: a = np.vstack([a, np.repeat(a[-1:], 240 - len(a), 0)])
    return (a[::-1] / 255) ** 2.2 * 1.85
def sample(a, x, y):
    H, W = a.shape[:2]; x, y = np.clip(x, 0, 1) * (W - 1.001), np.clip(y, 0, 1) * (H - 1.001); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[:, None], (y - j)[:, None]
    return (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy
# ---- per-pixel facts
cov = aux[..., 3]; inv = 1 / np.maximum(cov, 1e-4); on = np.nonzero(cov.ravel() > 2e-3)[0]; f = aux.reshape(-1, 15)[on]; iv = inv.ravel()[on]; gid = np.rint(f[:, 4] * iv).astype(int).clip(0, len(G) - 1); P = f[:, 5] * iv; C0, C1 = f[:, 6] * iv, f[:, 7] * iv; Wp, Wl, Wt = f[:, 0], f[:, 1], f[:, 2] / np.maximum(f[:, 0], 1e-4); Nc = f[:, 9:12]
tilt = math.radians(J['tilt']); X, Y = np.meshgrid((np.arange(w) + .5) / w * 2 - 1, 1 - (np.arange(h) + .5) / h * 2); X = X * 18 / J['lens']; Y = Y * 18 / J['lens'] * h / w; D = np.stack([X, math.cos(tilt) - Y * math.sin(tilt), math.sin(tilt) + Y * math.cos(tilt)], -1); ln = np.linalg.norm(D, axis=-1); D /= ln[..., None]
tt = np.minimum(Z, 1500) * ln; Dz = D[..., 2]
def optical(d0, H): a = Dz / H; a = np.where(np.abs(a) < 1e-5, 1e-5, a); return d0 * math.exp(-J['cam'][2] / H) * (1 - np.exp(np.clip(-a * tt, -60, 20))) / a
T = np.exp(-np.clip(optical(.00085, 95.) + optical(.0010, 22.), 0, 30)); T = np.where((Z > 840) & ((Z > 5000) | (Y > .05)), np.maximum(T, .55), T)[..., None].astype('f'); low = np.clip(.5 - (3.6 + Dz * np.minimum(tt, 700)) / 130, 0, 1)[..., None]; FOG = (np.array((.050, .042, .20)) * (1 - low) + np.array((.10, .16, .52)) * low).astype('f') * (1 - T)
dist = (np.hypot(D[..., 0], D[..., 1]) * np.minimum(tt, 1400)).ravel()[on]
kind = np.array([INFO.get(n, {}).get('kind', 'neon') if n != 'base' else 'none' for n in G]); K = kind[gid]; win = np.nonzero(K == 'win')[0]; neo = np.nonzero(K == 'neon')[0]
CY, VI, PK, BL, MI = np.array(((.10, .85, 1.25), (.62, .28, 1.6), (1.3, .20, .95), (.22, .45, 1.6), (.12, 1.1, .75)))
def accent(n):
    if n == 'FAR': return BL
    b = n.rstrip('ab')
    if b == 'HERO': return CY
    return dict(HERO=CY, T0=BL, T1=VI, T2=CY, T3=VI, T4=PK, T5=PK, T6=PK, T7=VI, T8=CY, T9=MI, T10=PK, T11=BL).get(b, (CY, VI, PK)[int(b[1:]) % 3])
ACC = np.array([accent(n) if kind[i] == 'win' else (1, 1, 1) for i, n in enumerate(G)]); TOP = np.array([min(INFO.get(n, {}).get('top', 60), 150) / 100 for n in G]); far = np.array([1. if n == 'FAR' else smooth(150, 420, INFO[n]['y']) if kind[i] == 'win' else 0. for i, n in enumerate(G)])
EQ = np.array([n.rstrip('ab') in ('HERO', 'T0', 'T1', 'T6', 'T7', 'T10', 'T3') for n in G]); gw = gid[win]; vw, uw, room = P[win], C1[win], C0[win]; ky = np.unique(gw * 10 ** 8 + np.rint(uw * 100).astype(int).clip(0, 9999) * 10 ** 4 + np.rint((vw + 5) * 100).astype(int).clip(0, 9999), return_inverse=True)[1]; room = (np.bincount(ky, room) / np.bincount(ky))[ky]; bar = np.floor((uw * 100 + .41) / 7.9); TWR = np.array([sorted({m.rstrip('ab') for m in G}).index(n.rstrip('ab')) for n in G])[gw]; warm = np.stack([np.ones(len(win)), .50 + .36 * Wt[win], .16 + .5 * Wt[win]], -1); cool = np.stack([.45 * np.ones(len(win)), .6 - .2 * Wt[win], np.ones(len(win))], -1); tone = warm + (cool - warm) * smooth(.74, .80, Wt[win])[:, None]
sc = [(np.nonzero(gid == I[f'SCR{k}'])[0]) for k in range(6)]; START.append('cola')   # the sixth is the drinks machine, which never changes
basis = np.where(K[:, None] == 'win', Wp[:, None], Nc).astype('f'); lum = np.array((.2126, .7152, .0722)); bsum = np.bincount(gid, basis @ lum, len(G)) + 1e-6
roof = aux[..., 12] > .5; ry, rx = np.nonzero(roof); print('ready', flush=True)
def windows(t):
    b = smooth(4., 6.2, t) * (t < DROP); after = t >= DROP; dt = t - DROP; breath = smooth(6.28, 6.42, t) * (t < DROP)
    wake = (.62 if not after else .85 + .30 * smooth(0, 1.2, dt)) * (1 - .45 * b) * (1 - .55 * breath); wide = (.42 + .10 * math.sin(t)) if not after else .55 + .55 * smooth(.2, 2.2, dt)
    level = wake * (1 - far[gw]) + wide * far[gw] * (1 - .35 * b)
    c = (Wl[win] * level)[:, None] * tone
    # Melody: slow bars of lit rooms on the big faces.
    s = bar * 1.7 + TWR * .9; m = .5 + .27 * np.sin(2 * math.pi * t / 2. + s) + .20 * np.sin(2 * math.pi * t / 1.35 - s * 1.9); m = m * (1 - b) * (1 if not after else 1.32) + .1 * hit(KICK, t, .18); vt = np.clip((vw + .08) / (TOP[gw] + .08), 0, 1.3)
    fill = smooth(0, .035, m * .86 - vt) * EQ[gw] * (1 - smooth(0, .25, b)); c += (Wp[win] * fill * smooth(.90, .82, room) * (1.3 if after else 1.) * (.30 + .85 * smooth(m * .86 - .22, m * .86, vt)) * .8)[:, None] * ACC[gw]
    # Build: a line of light climbs every tower floor by floor.
    if b > 0: fr = -.08 + 1.12 * smooth(4., 6.3, t) ** 1.4; q_ = fr - vt; c += (Wp[win] * (q_ > 0) * (.24 + 1.5 * np.exp(-np.maximum(q_, 0) / .05)) * smooth(.95, .88, room) * (1 - .8 * breath))[:, None] * ACC[gw]
    # Drop: a ring of light rolls out from the roof to the horizon.
    for t0, amp in ((DROP, 2.3), (8.5, 1.)):
        if t >= t0: a = t - t0; R = 84 + 125 * a + 90 * a * a; x = (R - dist[win]) / (13 + .07 * R); c += (Wp[win] * amp * np.where(x > 0, np.exp(-x / 1.9), np.exp(-(x / .45) ** 2)))[:, None] * (ACC[gw] * .75 + .25)
    n = count(HAT, t); c += (Wp[win] * 1.5 * hit(HAT, t, .12) * np.clip((.5 - np.abs((room * 46 - (n * 17) % 46) % 46 - .5)) * 7, 0, 1) * (far[gw] < .5))[:, None] * np.array((1., .95, .9)); return c
def neons(t):
    g, p = gid[neo], P[neo]; k = np.ones(len(neo)); names = np.array(G); b = smooth(4., 6.4, t) * (t < DROP); dt = t - DROP; breath = 1 - .6 * smooth(6.28, 6.42, t) * (t < DROP); tk = last(KICK, t); big = 1. if t < DROP else 1.5; roll = hit([DROP], t, .5)
    for i in range(4): k[g == I[f'LAIN{i}']] = (.42 + 1.35 * hit([e + i * .065 for e in KICK], t, .17) + .5 * roll) * breath
    k[g == I['LAINF']] = .5 + .7 * hit(KICK, t, .25)
    k[g == I['BIDU']] = (.62 + .35 * b + .5 * roll) * breath; ang = 1.1 * t + (2.6 * max(0, min(t, DROP) - 4.) ** 2 + (max(0, dt) * 4.5)); m = g == I['RING']; k[m] = .35 + (1.8 + 1.5 * b) * np.exp(-(((p[m] - ang / 6.283) % 1) / .16))
    pos = (t - tk) / .40
    for i in range(6): m = g == I[f'STRIP{i}']; k[m] = (.16 + .30 * b * (p[m] < b * 1.05) + big * 2.0 * np.exp(-((p[m] - pos) / np.where(p[m] < pos, .20, .05)) ** 2) * max(0, 1 - pos * .45)) * breath
    n = count(HAT, t)
    for j in range(9):
        if f'HALO{j}' in I: m = g == I[f'HALO{j}']; k[m] = .30 + .25 * b + 1.7 * np.exp(-((((p[m] * 6 - n * .5 - min(1, (t - last(HAT, t)) / .06) * .5) % 1) - .5) / .16) ** 2)
    m = g == I['TWK']; k[m] = .5 + 1.6 * hit(HAT, t, .1) * (np.floor(p[m] * 5) == n % 5)
    # The dragon stays asleep: slow breathing, and a soft shimmer running down its body.
    br = .62 + .13 * math.sin(2 * math.pi * t / 3.2); m = g == I['DRAGON']; pd = (t - last(KICK[::2] + [DROP], t)) / .95; k[m] = br * (1 + (.55 + .7 * roll) * np.exp(-((p[m] - pd) / .09) ** 2)); k[g == I['FRAME']] = .7 + .12 * br
    lit = 1 - .35 * b
    # The alley answers the city: tubes on kicks, HOTEL on snares, string lights on hats, rooms on the melody.
    for i in range(5): on_ = hit([e + i * .05 for e in SNARE], t, .20); k[g == I[f'HOTEL{i}']] = ((.40 if i != 2 or math.sin(t * 9) + math.sin(t * 23.7) > -.9 else .10) + 1.0 * on_ + .5 * roll) * breath
    k[g == I['HOTELF']] = (.45 + .5 * hit(SNARE, t, .25) + .4 * roll) * breath
    m = g == I['TUBE']; a_ = (t - tk) / .30; k[m] = ((.16 if t < DROP else .34) + big * .75 * np.exp(-(((1 - p[m]) * 1.6 - a_) / .32) ** 2)) * breath * lit
    m = g == I['VTUBE']; k[m] = (.18 + (.5 if t < DROP else .9) * hit(HAT, t, .11) * (np.rint(p[m] * 14) % 3 == n % 3)) * breath
    m = g == I['BULB']; k[m] = (.50 + .9 * hit(HAT, t, .16) * ((np.rint(p[m] * 13) + n) % 4 == 0) + .5 * roll) * (1 - .5 * (1 - breath))
    mel = .5 + .5 * math.sin(math.pi * t); k[g == I['ROOMA']] = .50 + .10 * mel; k[g == I['ROOMB']] = .30 + .25 * (1 - mel) * lit; k[g == I['ROOMC']] = .30 + .3 * mel * lit; k[g == I['LAMP']] = 1.0; k[g == I['SHOP']] = .45 + .2 * mel * lit; k[g == I['VEND']] = .75
    if t < DROP:   # the alley sinks with the build and loses power for a moment before the drop
        dip = (1 - .30 * smooth(4.2, 6.2, t)) * (1 - .80 * smooth(6.24, 6.36, t))
        for q in ('ROOMA', 'ROOMB', 'ROOMC', 'LAMP', 'SHOP', 'VEND', 'BULB', 'TUBE', 'HOTELF', *(f'HOTEL{i}' for i in range(5))): k[g == I[q]] *= dip
    m = g == I['ZZZ']; k[m] = .15 + .95 * np.clip(np.sin(2 * math.pi * (t / 3.2 - p[m] * .28)), 0, 1); return k
def screens(t, k):
    q = sc[k]; mine = [(e, n) for e, b, n in SWAPS if b == k and e <= t + 1e-6]; x, y = C0[q], C1[q]; new = mine[-1][1] if mine else START[k]; a = t - mine[-1][0] if mine else 9.; breath = 1 - .65 * smooth(6.28, 6.42, t) * (t < DROP)
    c = sample(picture(new, k, t), x, y); wipe = 1.3 * a / .20; along = x * .8 + (1 - y) * .2
    if wipe < 1.3: old = mine[-2][1] if len(mine) > 1 else START[k]; c = np.where((along < wipe)[:, None], c, sample(picture(old, k, t), x, y)) + (np.exp(-((along - wipe) / .05) ** 2) * .7)[:, None]
    return c * (.72 + .30 * math.exp(-a / .3) + .06 * hit(KICK, t, .15) + (.22 * smooth(0, .1, t - DROP) * math.exp(-max(0, t - DROP) / .9) if t >= DROP else 0)) * (.92 + .08 * np.cos(y * 6.283 * 32))[:, None] * breath * f[q, 9:10]
def bloom(c):
    H, W = (h + 127) // 128 * 128, (w + 127) // 128 * 128; a = np.pad(np.minimum(c, 14), ((0, H - h), (0, W - w), (0, 0)), 'edge'); L = []
    def tap(a):
        for ax in (0, 1): p = np.pad(a, [(1, 1) if i == ax else (0, 0) for i in range(3)], 'edge'); s0, s1, s2 = [tuple(slice(i, i + a.shape[ax]) if j == ax else slice(None) for j in range(3)) for i in range(3)]; a = .25 * p[s0] + .5 * p[s1] + .25 * p[s2]
        return a
    for i in range(7): a = tap(a); a = a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 3).mean((1, 3)); L.append(a)
    G_ = (.07, .075, .06, .05, .045, .035, .03); acc = L[-1] * G_[-1]; mid = None
    for i in range(6, -1, -1):
        acc = tap(np.repeat(np.repeat(acc, 2, 0), 2, 1))
        if i: acc = acc + L[i - 1] * G_[i - 1]
        if i == 4: mid = L[3]
    return acc[:h, :w], mid
# ---- the two regulars, drawn as moving silhouettes: a cat on the drinks machine, a neighbour in headphones on the fire escape
def project(x, y, z):
    a = math.radians(J['yaw']); x, y = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a); z -= J['cam'][2]; dep = y * math.cos(tilt) + z * math.sin(tilt); up = z * math.cos(tilt) - y * math.sin(tilt); k = J['lens'] / 36 * w / dep; return w / 2 + x * k, h / 2 - up * k, k
def stamp(c, at, box, fn, rimL, rimR):
    S_ = 4; x, y, s = at; a, b, e, g = [int(v) for v in (x + box[0] * s, y - box[3] * s, x + box[2] * s, y - box[1] * s)]; im = Image.new('L', ((e - a) * S_, (g - b) * S_), 0); d = ImageDraw.Draw(im); P_ = lambda px, pz: ((x + px * s - a) * S_, (y - pz * s - b) * S_)
    def ball(px, pz, rx, rz): p, q = P_(px, pz); d.ellipse([p - rx * s * S_, q - rz * s * S_, p + rx * s * S_, q + rz * s * S_], fill=255)
    def limb(pts, r0, r1):
        for _ in range(3 * (len(pts) > 4)): pts = [pts[0]] + [(p[0] * a_ + q[0] * (1 - a_), p[1] * a_ + q[1] * (1 - a_)) for p, q in zip(pts, pts[1:]) for a_ in (.75, .25)] + [pts[-1]]   # round off the tail
        for (p0, p1), f0, f1 in zip(zip(pts, pts[1:]), np.linspace(0, 1, len(pts)), np.linspace(0, 1, len(pts))[1:]):
            for f in np.linspace(0, 1, 26): q = r0 + (r1 - r0) * (f0 + (f1 - f0) * f); ball(p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f, q, q)
    fn(ball, limb, lambda pts: d.polygon([P_(*p) for p in pts], fill=255)); m = np.asarray(im.resize((e - a, g - b), Image.BOX), 'f') / 255; o = max(1, round(1.6 * u)); sh = lambda k: np.clip(m - np.roll(m, k, 1), 0, 1)[..., None]
    c[b:g, a:e] = c[b:g, a:e] * (1 - m[..., None]) + m[..., None] * np.array((.006, .006, .014), 'f') + sh(o) * np.array(rimL, 'f') + sh(-o) * np.array(rimR, 'f')
def regulars(c, t):
    k = hit(KICK, t, .16); dt = t - DROP; wow = smooth(0, .12, dt) * math.exp(-max(0, dt) / .9) if dt >= 0 else 0.; beat = math.sin(math.pi * 2 * t)
    def cat(ball, limb, poly):
        lx = .015 * math.sin(math.pi * t); hz = .40 + .05 * wow - .018 * k; ball(0, .15, .13, .165); ball(-.01 + lx * .4, .29, .095, .13); ball(-.01 + lx, hz, .098, .084); [poly([(-.01 + lx + q * .092, hz + .02), (-.01 + lx + q * .074, hz + .150), (-.01 + lx + q * .014, hz + .07)]) for q in (-1, 1)]
        limb([(.08, .035), (.20, .025), (.29, .07 + .01 * beat), (.31 + .02 * beat, .17), (.31 + .06 * beat, .27), (.36 + .10 * beat, .34)], .032, .017)
    city = .10 + .16 * (dt >= 0) + .3 * wow; at = project(4.05, 8.86, 3.66); stamp(c, (at[0], at[1], at[2] * 1.18), (-.4, -.06, .7, .75), cat, (city * .5, city * .3, city), (city, city * .25, city * .9))
    def friend(ball, limb, poly):
        nod = .030 * k; ln = .02 * math.sin(math.pi * t); hx, hz = .10 + ln + nod, .92 - nod * .7 + .03 * wow; limb([(-.02, .11), (-.07, .36), (.02 + ln, .64)], .155, .125); limb([(.02 + ln, .66), (hx - .01, .82)], .060, .055); ball(hx, hz, .115, .135); ball(hx + .10, hz - .02, .025, .025)
        limb([(hx - .10, hz + .06), (hx - .03, hz + .158), (hx + .06, hz + .135)], .020, .020); ball(hx - .035, hz - .01, .055, .068)
        for q, ph in ((0., 0.), (.05, 1.6)): sw = .10 * math.sin(math.pi * t + ph); limb([(.0, .10), (.42 + q, .13)], .085, .068); limb([(.42 + q, .13), (.45 + q + sw * .6, -.26)], .055, .040); limb([(.45 + q + sw * .6, -.27), (.58 + q + sw * .7, -.29 + sw * .3)], .036, .030)
        up = .34 * wow; limb([(.03 + ln, .60), (.20, .40 + up), (.36, .24 + up * 2.2)], .050, .034)
    at = project(-3.05, 11.2, 5.10); stamp(c, at, (-.4, -.5, .95, 1.35), friend, (.55, .04, .24), (.16, .16, .42)); x, y = at[0] + (.065 + .02 * math.sin(math.pi * t) + .03 * k) * at[2], at[1] - (.91 - .02 * k + .03 * wow) * at[2]; gy, gx = np.mgrid[int(y) - 6:int(y) + 7, int(x) - 6:int(x) + 7]; c[int(y) - 6:int(y) + 7, int(x) - 6:int(x) + 7] += (np.exp(-((gx - x) ** 2 + (gy - y) ** 2) / (3.2 * u * u)) * (.8 + 1.6 * k))[..., None] * np.array((.1, 1.3, 1.6))
rg = np.random.default_rng(4); NR = 1500; rd, rxx, rph, ra, rs = 4 * 15 ** rg.random(NR), rg.random(NR) * 1.15, rg.random(NR), rg.uniform(.4, 1, NR), rg.uniform(.9, 1.1, NR); SH = [(-70, 150, 58, 26, 0, .6), (80, 230, 66, -30, 3, .4), (-20, 420, 96, 38, 5, .3), (60, 118, 46, -24, 1, .5)]; drops = [(rg.random() * 10.6 - .6, rg.integers(len(ry))) for _ in range(420)]
FONT = ImageFont.truetype('/usr/share/fonts/liberation/LiberationSans-Bold.ttf', int(19 * w / 1600)); BARH = int(60 * w / 1600) // 2 * 2
def frame(n):
    t = n / FPS; out = np.zeros((len(on), 3), 'f'); out[win] = windows(t); kn = neons(t); out[neo] = Nc[neo] * kn[:, None]
    for k in range(6): out[sc[k]] = screens(t, k) * (.42 if k in (0, 3) else .5 if k == 5 else 1.)
    wt = np.stack([np.bincount(gid, out[:, c], len(G)) for c in range(3)], -1); nb = np.stack([np.bincount(gid, basis[:, c], len(G)) for c in range(3)], -1)
    gain = np.where((kind == 'neon')[:, None], (wt @ lum / bsum)[:, None], wt / np.maximum(nb, 1e-6)).clip(0, 6); L = .85 if t < DROP else .85 + .25 * smooth(0, 1.5, t - DROP); L *= 1 - .25 * smooth(4, 6.4, t) * (t < DROP); gain[0] = L; gain[I['SCR4']] *= .5
    c = np.zeros((h, w, 3), 'f')
    for i in range(len(G)):
        if gain[i].max() > 1e-3: c += LG[i] * gain[i].astype('f')
    c.reshape(-1, 3)[on] += out
    # Wet roof: the reflections shiver, and drops leave small rings.
    dx = 2.2 * u * np.sin(ry / (9 * u) + t * 3.1 + np.sin(rx / (60 * u))) + 1.4 * u * np.sin(ry / (4.3 * u) - t * 4.7 + rx / (37 * u)); dy = 1.6 * u * np.sin(rx / (31 * u) + t * 2.3 + ry / (11 * u)); jy, jx = np.clip(ry + dy, 0, h - 1).astype(int), np.clip(rx + dx, 0, w - 1).astype(int); ok = roof[jy, jx]; src = c[np.where(ok, jy, ry), np.where(ok, jx, rx)]; c[ry, rx] = src
    for t0, q in drops:
        a = t - t0
        if 0 < a < .55:
            y0, x0 = ry[q], rx[q]; per = (y0 / h - .72) / .28; R = (3 + 34 * a) * u * (.35 + per); an = np.linspace(0, 6.283, 40, endpoint=False); yy, xx = (y0 + R * .28 * np.sin(an)).astype(int), (x0 + R * np.cos(an)).astype(int); o = (yy >= 0) & (yy < h) & (xx >= 0) & (xx < w); yy, xx = yy[o], xx[o]; o = roof[yy, xx]; c[yy[o], xx[o]] += .10 * (1 - a / .55) * np.array((.6, .75, 1.3)) + c[yy[o], xx[o]] * .35 * (1 - a / .55)
    # Trains slide along their tracks.
    cv = TR[..., 0]; m = np.nonzero(cv > .02); q = TR[m] / cv[m][:, None]; r2 = q[:, 1] > 5; s = (q[:, 1] - 10 * r2) * 100; pos = np.where(r2, 210 - 17 * t, -20 + 26 * t); L_ = np.where(r2, 7, 6) * 18; a = s - pos; body = (a > 0) & (a < L_); y = a % 18; bod = body & (y > .5) & (y < 17.5); wi = bod & ((y - 1.2) % 1.95 < 1.45) & (y > 1.2) & (y < 16.8) & (q[:, 2] > .42) & (q[:, 2] < .78); al = (cv[m] * bod)[:, None]; c[m] = c[m] * (1 - al) + al * (np.array((.012, .013, .03)) + wi[:, None] * np.array((1., .66, .32)) * 2.3)
    for x0, y0, z0, v, ph, sz in SH:   # air traffic
        px = (x0 + v * (t + ph) + 170) % 340 - 170; wy = math.radians(J['yaw']); px, y0, v = px * math.cos(wy) - y0 * math.sin(wy), px * math.sin(wy) + y0 * math.cos(wy), v; pz = z0 + 1.5 * math.sin(t * .8 + ph) - 3.6; dep = y0 * math.cos(tilt) + pz * math.sin(tilt); yy = (pz * math.cos(tilt) - y0 * math.sin(tilt)) / dep
        for off, col in ((0, (1., .95, .8)), (-math.copysign(5, v), (1.4, .15, .3))):
            cx, cy = ((px + off) / dep * J['lens'] / 18 + 1) / 2 * w, (1 - yy * J['lens'] / 18 * w / h) / 2 * h; ix, iy = int(cx), int(cy)
            if 2 < ix < w - 3 and 2 < iy < h - 3 and Z[iy, ix] > dep: gy, gx = np.mgrid[iy - 2:iy + 3, ix - 2:ix + 3]; c[iy - 2:iy + 3, ix - 2:ix + 3] += (4.5 * np.exp(-((gx + .5 - cx) ** 2 + (gy + .5 - cy) ** 2) / (1.1 * u)))[..., None] * np.array(col)
    fogk = L * (np.array((1., 1., 1.)) + .22 * hit([DROP], t, .9, .15) * np.array((1.2, .8, 1.6))); c = c * T + FOG * fogk.astype('f')
    regulars(c, t); gl, mid = bloom(c)
    # Rain, lit by whatever is glowing behind it.
    q = np.linspace(0, 1, 110)[None]; ylen = (330 / rd + 6)[:, None] * u; y = ((rph + rs * t * 7.5 / rd * 1.4) % 1)[:, None] * (h + 200 * u) - 100 * u + q * ylen; x = rxx[:, None] * w - (y / h) * .11 * h; a = (np.where(rd > 8, .15, .09) * ra)[:, None] * np.sin(q * math.pi) * (ylen / 110).clip(.12, 2.2) * .8; xi, yi, dd, aa = x.ravel(), y.ravel().astype(int), np.repeat(rd, 110), a.ravel(); o = (xi >= 0) & (xi < w - 1.01) & (yi >= 0) & (yi < h); xi, yi, dd, aa = xi[o], yi[o], dd[o], aa[o]; x0 = xi.astype(int); o = Z[yi, x0] > dd; xi, yi, aa, x0 = xi[o], yi[o], aa[o], x0[o]; fx = xi - x0; rn = np.bincount(yi * w + x0, aa * (1 - fx), h * w) + np.bincount(yi * w + x0 + 1, aa * fx, h * w); near = np.repeat(np.repeat(mid, 16, 0), 16, 1)[:h, :w]; c += gl + rn.reshape(h, w, 1).astype('f') * (np.array((.17, .22, .47), 'f') + near * 1.3)
    c *= 1.3; yv, xv = np.ogrid[0:h, 0:w]; c = np.maximum(c * (1 - .35 * ((xv / w - .5) ** 2 * 2.2 + (yv / h - .5) ** 2 * 1.6))[..., None], 0); c = c * (c + .006) / (c + .040); c = 1 - np.exp(-1.25 * c); l = (c @ lum)[..., None]; c = np.clip(l + (c - l) * 1.14, 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
    im = Image.fromarray((c * 255 + rg.random((h, w, 1))).clip(0, 255).astype('u1')); full = Image.new('RGB', (w, h + BARH), (8, 8, 16)); full.paste(im, (0, 0)); d = ImageDraw.Draw(full); k = w / 1600; yb = h + BARH // 2
    sec = 'GROOVE' if t < 4 else 'BUILD' if t < DROP else 'DROP'; d.text((24 * k, yb), sec, font=FONT, fill=(255, 255, 255), anchor='lm'); d.rectangle((140 * k, yb - 2 * k, 640 * k, yb + 2 * k), fill=(44, 44, 66)); d.rectangle((140 * k, yb - 2 * k, (140 + 50 * t) * k, yb + 2 * k), fill=(190, 190, 220)); [d.rectangle(((140 + 50 * e) * k - 1, yb - 8 * k, (140 + 50 * e) * k + 1, yb + 8 * k), fill=(120, 120, 150)) for e in (4, DROP)]
    for i, (nm, v, col) in enumerate((('KICK', hit(KICK, t, .14), (255, 90, 200)), ('SNARE', hit(SNARE, t, .14), (120, 255, 190)), ('HATS', hit(HAT, t, .07), (110, 225, 255)), ('MELODY', (.55 + .35 * math.sin(2 * math.pi * t / 2)) * (t < 4.2 or t >= DROP), (180, 130, 255)))): x = (760 + i * 205) * k; r = 9 * k; d.ellipse((x - r, yb - r, x + r, yb + r), fill=tuple(int(30 + (q - 30) * v) for q in col)); d.text((x + 20 * k, yb), nm, font=FONT, fill=tuple(int(120 + 120 * v) for _ in range(3)), anchor='lm')
    full.save(f'{OUT}/{n:04d}.png', compress_level=1)
for n in range(A0, A1, ST): frame(n)
