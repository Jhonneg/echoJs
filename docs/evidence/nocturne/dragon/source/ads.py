"""Billboard ads for ECHO's own landscapes. Each one answers the music the way its landscape does.
Coordinates: the picture is 100 units high and 100 * aspect wide."""
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
LIB = '/usr/share/fonts/liberation/LiberationSans-'; MONO = '/usr/share/fonts/TTF/JetBrainsMonoNerdFont-Bold.ttf'; _f = {}
def font(path, px):
    k = (path, int(px)); _f[k] = _f.get(k) or ImageFont.truetype(path, max(6, int(px))); return _f[k]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
class Ad:
    def __init__(s, A, H, stops):
        s.A, s.H, s.k = A, H, H / 100; s.W = int(H * A); s.cx = A * 50; y = np.linspace(0, 1, H); p, c = zip(*[(a, [int(h[i:i + 2], 16) for i in (1, 3, 5)]) for a, h in stops]); c = np.array(c)
        g = np.stack([np.interp(y, p, c[:, i]) for i in range(3)], -1); s.im = Image.fromarray(np.repeat(g[:, None], s.W, 1).astype('u1')); s.d = ImageDraw.Draw(s.im)
    def P(s, pts): return [(x * s.k, y * s.k) for x, y in pts]
    def poly(s, pts, c): s.d.polygon(s.P(pts), fill=c)
    def line(s, pts, c, w): s.d.line(s.P(pts), fill=c, width=max(1, round(w * s.k)), joint='curve')
    def disc(s, x, y, r, c, ry=None): ry = ry or r; s.d.ellipse([(x - r) * s.k, (y - ry) * s.k, (x + r) * s.k, (y + ry) * s.k], fill=c)
    def rect(s, x0, y0, x1, y1, c, r=0): s.d.rounded_rectangle([x0 * s.k, y0 * s.k, x1 * s.k, y1 * s.k], r * s.k, fill=c)
    def glow(s, fn, blur, amt=1.):
        o = Image.new('RGB', s.im.size); keep = s.im, s.d; s.im, s.d = o, ImageDraw.Draw(o); fn(); o = s.im; s.im, s.d = keep; o = o.resize((s.W // 4, s.H // 4)).filter(ImageFilter.GaussianBlur(blur * s.k / 4)).resize((s.W, s.H), Image.BILINEAR)
        a = np.asarray(s.im, 'f') + np.asarray(o, 'f') * amt; s.im = Image.fromarray(a.clip(0, 255).astype('u1')); s.d = ImageDraw.Draw(s.im)
    def text(s, t, y, size, c, x=None, face=LIB + 'Bold.ttf', track=0., shadow=None, wide=.90):
        size *= s.k; f = font(face, size); tr = track * size; w = sum(f.getlength(q) for q in t) + tr * (len(t) - 1)
        if w > s.W * wide: q = s.W * wide / w; size *= q; f = font(face, size); tr = track * size; w = sum(f.getlength(q) for q in t) + tr * (len(t) - 1)
        for off, col in (((.045 * size, shadow),) if shadow else ()) + ((0, c),):
            px = (s.cx if x is None else x) * s.k - w / 2 + off
            for q in t: s.d.text((px, y * s.k + off), q, font=f, fill=col, anchor='lm'); px += f.getlength(q) + tr

def starsector(A, H, t, m):
    a = Ad(A, H, [(0, '#040820'), (1, '#16246e')]); r = random.Random(3); j = m['drop'] >= 0; jump = math.exp(-((m['drop'] - .55) / .55) ** 2) if j else 0.
    for _ in range(70):
        an, q = r.uniform(0, 6.283), (r.random() + t * (.03 + .5 * jump)) % 1; q0 = 6 + q ** 1.3 * 95; q1 = q0 + 1.2 + jump * 34; a.line([(a.cx + math.cos(an) * q0, 42 + math.sin(an) * q0), (a.cx + math.cos(an) * q1, 42 + math.sin(an) * q1)], ('#9fe8ff', '#ffffff', '#b7a2ff')[r.randrange(3)], .7 + .8 * jump)
    pr = 25 * (1 - .75 * jump); cx, cy = a.cx, 40; ring = lambda f, lo, hi: [(cx + pr * f * (math.cos(q) * .97 + .0 * math.sin(q)), cy + pr * f * (math.sin(q) * .27 - math.cos(q) * .24)) for q in np.linspace(lo, hi, 40)]; vesper = m['drop'] > .55
    cols = ('#8a5cff', '#c79bff', '#6a3ee0') if vesper else ('#ffb14a', '#ffd98a', '#e0782a')
    for f, w in ((2.0, 1.5), (1.75, 2.6)): a.line(ring(f, math.pi, 2 * math.pi), cols[1], w * pr / 25)
    a.disc(cx, cy, pr, cols[0]); 
    for i, (y0, h) in enumerate(((-.62, .16), (-.22, .20), (.22, .14), (.55, .16))): ys = np.linspace(y0, y0 + h, 5); a.poly([(cx - pr * math.sqrt(1 - y * y), cy + pr * y) for y in ys] + [(cx + pr * math.sqrt(1 - y * y), cy + pr * y) for y in ys[::-1]], cols[1 + i % 2])
    for f, w in ((2.0, 1.5), (1.75, 2.6)): a.line(ring(f, 0, math.pi), cols[1], w * pr / 25)
    if jump > .05: a.rect(0, 68, 100 * A, 100, '#101a58')
    a.text('STARSECTOR', 79, 17, '#8ff2ff', face=MONO); a.text('NEXT STOP: ' + ('VESPER' if vesper else 'AURELIA'), 93, 8.5, '#ffffff', face=MONO); return a.im
def redline(A, H, t, m):
    a = Ad(A, H, [(0, '#42105e'), (.32, '#e8385c'), (.56, '#ffa23c'), (.57, '#a8661a'), (1, '#c98520')]); s = 19 * (1 + .13 * m['kick'] + .15 * m['hot']); cx = a.cx
    a.glow(lambda: a.disc(cx, 44, s * 1.25, '#ff8a3a'), 7, .8); a.disc(cx, 44, s, '#fff0a0'); a.rect(0, 57, 100 * A, 100, '#b0701c'); r = random.Random(1)
    for i in range(12): x = i * A * 10 - 6; h = r.uniform(3, 9); a.poly([(x - 9, 57), (x + 4, 57 - h), (x + 16, 57)], '#7a2450')
    a.poly([(cx - 2.5, 57), (cx + 2.5, 57), (cx + 62, 100), (cx - 62, 100)], '#2a1838'); go = t * 1.6 + 2.2 * max(0, m['drop'])
    for i in range(5): z = ((i - go) % 5) / 5; y = lambda q: 57 + 43 / (1 + 5 * q); y0, y1 = y(z), y(min(1, z + .09)); w = lambda y_: (y_ - 57) * .035; a.poly([(cx - w(y0), y0), (cx + w(y0), y0), (cx + w(y1), y1), (cx - w(y1), y1)], '#ffd24a')
    b = 73 + 1.6 * m['kick']; 
    if m['hot'] > .02: [a.poly([(cx + q * 13, b + 13), (cx + q * 19, b + 13), (cx + q * 60, 101), (cx + q * 42, 101)], '#ff2a3a') for q in (-1, 1)]
    a.poly([(cx - 14, b), (cx + 14, b), (cx + 18, b + 10), (cx - 18, b + 10)], '#ff4a3a'); a.poly([(cx - 11, b + 1.6), (cx + 11, b + 1.6), (cx + 14, b + 8.4), (cx - 14, b + 8.4)], '#240a1c'); [a.line([(cx - 12 - i, b + 3.4 + i * 2.2), (cx + 12 + i, b + 3.4 + i * 2.2)], '#7a2030', .6) for i in range(3)]
    a.rect(cx - 21, b + 9, cx + 21, b + 20, '#e02432', 2); a.rect(cx - 19, b + 11, cx + 19, b + 16, '#2a0812', 1); [a.rect(cx + q * 13.5 - 4.6, b + 11.8, cx + q * 13.5 + 4.6, b + 15.2, '#ff8a80' if m['kick'] + m['hot'] > .35 else '#ff3a3a', .6) for q in (-1, 1)]; a.rect(cx - 5.5, b + 16.4, cx + 5.5, b + 20, '#fff2c0', .5); a.text('JONEE', b + 18.3, 3.4, '#301020'); [a.disc(cx + q * x, b + 20.5, 1.5, '#ffd070' if m['kick'] > .4 else '#908090') for q in (-1, 1) for x in (10, 14)]
    a.text('REDLINE', 13, 20, '#ffffff', face=LIB + 'BoldItalic.ttf', shadow='#c01848'); return a.im
def bloom(A, H, t, m):
    a = Ad(A, H, [(0, '#1c1a4c'), (.6, '#9a78c8'), (.64, '#e8c0e4'), (.65, '#54407e'), (1, '#2a2050')]); cx, W = a.cx, 100 * A; s = .55 + .5 * m['kick'] + .9 * m['hot']
    def aur():
        for i, c in enumerate(('#2affb0', '#ff70d8', '#3fd8ff')): up = [(x, 14 + 11 * i + 7 * math.sin(x * .045 + t * (1.1 + m['hot']) + i * 2)) for x in np.linspace(0, W, 24)]; a.poly(up + [(x, y + 15) for x, y in up[::-1]], c)
    a.glow(aur, 4, s); r = random.Random(5)
    for c, h0, off in (('#7f69ac', 26, 0), ('#c9b4e2', 18, 11)): a.poly([(0, 64)] + [(x + off, 64 - h0 * (.25 + .75 * abs((x + off - cx) / (W / 2)) ** .8) * r.uniform(.55, 1)) for x in np.linspace(-5, W + 5, 15)] + [(W, 64)], c)
    y = 1.8 * math.sin(t * 1.5) - 3.5 * m['hot']; a.rect(cx - 8, 14 + y, cx + 8, 60 + y, '#17142c'); a.rect(cx + 4, 14 + y, cx + 8, 60 + y, '#322a52'); a.glow(lambda: a.rect(cx - 2.4, 18 + y, cx + .4, 56 + y, '#ffe8ff'), 2.4, .6 + 1.2 * m['kick']); a.rect(cx - 1.7, 18 + y, cx - .3, 56 + y, '#ffffff')
    a.rect(cx - 7, 67 - y, cx + 7, 78, '#241c44'); [a.line([(cx - 16 - 4 * i, 68 + i * 4 + math.sin(t * 3 + i)), (cx + 16 + 4 * i, 68 + i * 4 + math.sin(t * 3 + i))], '#a98ad0', .7) for i in range(3)]
    a.text('BLOOM', 88, 19, '#ffffff', track=.34); return a.im
def lavender(A, H, t, m):
    a = Ad(A, H, [(0, '#141048'), (.7, '#7a62cc'), (1, '#b69af0')]); cx, W = a.cx, 100 * A; a.glow(lambda: a.disc(cx, 36, 24, '#e8dcff'), 7, .45 + .3 * m['mel']); a.disc(cx, 36, 21, '#fff6dc')
    r = random.Random(8); a.poly([(0, 66)] + [(x, 62 - r.uniform(2, 15)) for x in np.linspace(-4, W + 4, 14)] + [(W, 66)], '#4c3c9c')
    # The cloud whale: a sleeping ridge until the drop, then it leaps in front of the moon.
    q = m['drop'] / 2.6 if m['drop'] >= 0 else -1.; up = 0 <= q <= 1; an = math.radians(-46 + 92 * q) if up else 0.; ox, oy = (cx - 30 + 60 * q, 70 - 44 * math.sin(math.pi * q)) if up else (cx, 66 + 1.2 * math.sin(t * 1.6))
    body = [(27, -1), (25, -6), (17, -9), (5, -10), (-8, -7), (-18, -2), (-25, -1), (-32, -8), (-31, -1), (-36, 4), (-26, 3), (-14, 5), (-3, 8), (9, 9), (20, 6)]; T = lambda p: [(ox + x * math.cos(an) - y * math.sin(an), oy + x * math.sin(an) + y * math.cos(an)) for x, y in p]
    B = np.array(body + body[:2], float); sp = []
    for i in range(len(body)): p0, p1, p2, p3 = [np.array(body[(i + j) % len(body)], float) for j in (-1, 0, 1, 2)]; sp += [tuple(.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)) for u in (0, .25, .5, .75)]
    if q <= 1: a.poly(T(sp), '#3a2a8c'); a.poly(T([(24, 2), (12, 3.5), (0, 4.5), (2, 7.5), (10, 8.4), (20, 5.6)]), '#c9b8ff'); a.poly(T([(8, 4), (0, 15), (-4, 14), (2, 4)]), '#2c1f72'); p = T([(19, -.5)])[0]; a.disc(*p, 1.1, '#ffd070' if up else '#8a74d8')
    for i in range(15): x = i * W / 13 - 4; a.disc(x + 2 * math.sin(t * .7 + i), 72 + 2.5 * math.sin(i * 2.1), 9 + 2 * math.sin(i * 1.3), '#e6dcff')
    a.rect(0, 74, W, 100, '#c4b2f6'); a.text('LAVENDER PEAKS', 87, 15, '#140848', wide=.94); return a.im
def crimson(A, H, t, m):
    a = Ad(A, H, [(0, '#16031a'), (.6, '#7a0c34'), (1, '#1c0410')]); cx, W = a.cx, 100 * A; hot = max(m['hot'], .55 if m['drop'] > .3 else 0); s = 21 * (1 + .10 * m['kick'])
    stars = [(cx - 44, 14), (cx - 33, 8), (cx - 25, 17), (cx + 25, 12), (cx + 35, 19), (cx + 45, 9)]; [a.line(q, '#c05a80', .6) for q in (stars[:3], stars[3:])]; [a.disc(x, y, 1.1, '#ffd8e4') for x, y in stars]
    a.glow(lambda: a.disc(cx, 42, s * 1.12, '#ff2850'), 6, .7 + .8 * hot); a.disc(cx, 42, s, '#ff4a6c'); 
    if hot > .1:
        for i in range(4): a.line([(cx + q * math.cos(q * .17 + i * 1.57 + t * .8), 42 + q * math.sin(q * .17 + i * 1.57 + t * .8)) for q in np.linspace(2, s * .93, 14)], '#ffd0d8', 2.4 * min(1, hot + .3))
    a.disc(cx + 34 * hot * (1 if hot < .98 else 1.), 42 - 10 * hot, s * .93 * (1 - hot) if hot < .97 else .01, '#1c0412')
    for q in (-1, 1): a.poly([(cx + q * 5, 66), (cx + q * 22, 50), (cx + q * 34, 54), (cx + q * 52, 30), (cx + q * W, 20), (cx + q * W, 100), (cx + q * 5, 100)], '#4c0a22'); a.poly([(cx + q * 8, 72), (cx + q * 34, 60), (cx + q * W, 44), (cx + q * W, 100), (cx, 100)], '#2a0514')
    v = '#%02x%02x%02x' % tuple(int(q) for q in (150 + 105 * m['kick'], 20 + 90 * m['kick'], 50 + 80 * m['kick'])); [a.line([(cx, 64), (cx + dx * .3, 72), (cx + dx * .55, 79), (cx + dx, 101)], v, 1.6) for dx in (-34, -4, 28)]
    a.rect(0, 77, W, 100, '#1a0310'); a.text('CRIMSON HORIZON', 88, 14, '#ff9ab4', wide=.92); return a.im
def delirium(A, H, t, m):
    a = Ad(A, H, [(0, '#0c0636'), (.4, '#5a18a8'), (.62, '#ff62c0'), (.63, '#7a2ab8'), (1, '#2a0c5c')]); cx, W = a.cx, 100 * A; arc = [(x, 30 - 15 * math.sin(math.pi * (x / W * .8 + .1))) for x in np.linspace(-2, W + 2, 40)]; g = .7 + .6 * m['hot'] + .3 * m['kick']
    a.glow(lambda: a.line(arc, '#5a78ff', 5), 3, g); a.line(arc, '#d8e4ff', 1.5); i = int((t * .4 + m['hot'] * .3) % 1 * 39); a.glow(lambda: a.disc(*arc[i], 5, '#ffffff'), 3, 1.); a.disc(*arc[i], 1.8, '#ffffff'); r = random.Random(4)
    for k in range(13):
        x = W * .08 + k * 3.7; h = r.uniform(5, 13) * (1.7 if k in (5, 7) else 1); a.rect(x, 63 - h, x + 3, 63, '#2c0f66'); a.rect(x, 64, x + 3, 64 + h * .5, '#a040c8')
        for y in np.arange(63 - h + 1.4, 62, 2.4):
            if r.random() < .5 + .5 * m['mel']: a.rect(x + .7, y, x + 2.2, y + 1.1, '#ffd8ff')
    px = W * .82; a.line([(px + 7, 80), (px + 3, 58), (px, 36)], '#140626', 2.6)
    for an in (-165, -140, -100, -55, -25, 5, 180): c, s_ = math.cos(math.radians(an)), math.sin(math.radians(an)); sw = 1.2 * math.sin(t * 2 + an); a.poly([(px, 35), (px + c * 10, 33 + s_ * 7), (px + c * 21, 41 + s_ * 6 + sw), (px + c * 11, 37 + s_ * 6)], '#140626')
    a.rect(0, 76, W, 100, '#1e0848'); a.text('DELIRIUM', 84.5, 14, '#ff9ae0', track=.12); a.text('WISH YOU WERE HERE', 95, 7, '#ffffff'); return a.im
def deadair(A, H, t, m):
    a = Ad(A, H, [(0, '#0c1420'), (.72, '#142430'), (.73, '#3a2016'), (1, '#1c0e0c')]); cx = a.cx - 6; ch = m['snares'] % 3; c = ('#36e0ff', '#ff4ab0', '#ffd23a')[ch]
    if m['hot'] > .02: a.glow(lambda: [a.poly([(cx, 38), (cx + 150 * math.cos(q + t), 38 + 150 * math.sin(q + t)), (cx + 150 * math.cos(q + t + .16), 38 + 150 * math.sin(q + t + .16))], ('#ff4ab0', '#36e0ff')[i % 2]) for i, q in enumerate(np.linspace(0, 6.283, 10, endpoint=False))], 1.5, .9 * m['hot'])
    a.line([(cx, 12), (cx - 10, 2)], '#a0a8b0', 1); a.line([(cx, 12), (cx + 10, 2)], '#a0a8b0', 1); a.glow(lambda: a.rect(cx - 27, 12, cx + 27, 58, c, 4), 6, .5 + .4 * m['kick']); a.rect(cx - 30, 10, cx + 30, 62, '#7a4a2c', 4); a.rect(cx - 25, 14, cx + 25, 54, '#101426', 5)
    if ch == 0:   # DJ stage
        [a.poly([(cx + q * 22, 16), (cx + q * 22 + x, 54), (cx + q * 22 + x + 4, 54)], '#3a58ff') for q in (-1, 1) for x in (-26 * q, -12 * q)]; a.disc(cx, 32, 5, '#36e0ff'); a.rect(cx - 13, 38, cx + 13, 46, '#ff4ab0', 1); [a.disc(cx - 20 + i * 8, 53 - 3 * m['kick'] * (i % 2), 4, '#0a0c18') for i in range(6)]
    elif ch == 1:  # the news
        a.rect(cx - 24, 15, cx + 24, 53, '#6a2ac0', 4); a.disc(cx, 27, 9.4, '#2a1420', 9.8); a.rect(cx - 9.4, 27, cx + 9.4, 38, '#2a1420', 2); a.disc(cx, 28, 6.2, '#ffc89a', 7); a.poly([(cx - 6.4, 27), (cx - 3, 20), (cx + 6.4, 21), (cx + 6.4, 25)], '#2a1420'); [a.disc(cx + q * 2.5, 28.5, .9, '#2a1420') for q in (-1, 1)]; a.disc(cx, 32, 1.8, '#d83050', 1 + m['mel']); a.poly([(cx - 12, 46), (cx - 7, 35), (cx + 7, 35), (cx + 12, 46)], '#ffd23a'); a.rect(cx - 25, 43, cx + 25, 53, '#ffffff', 1); a.text('CAT: NO COMMENT', 48.2, 5.4, '#c01840', x=cx, wide=.44)
    else: [a.rect(cx - 24 + i * 6.9, 16, cx - 24 + (i + 1) * 6.9, 53, q) for i, q in enumerate(('#ffffff', '#ffe23a', '#3affe8', '#3aff5a', '#ff4af0', '#ff3a3a', '#3a4aff'))]
    x = cx + 40; tw = 5 * math.sin(math.pi * 2 * t); a.line([(x + 5, 73), (x + 12, 74), (x + 15, 66 + tw * .4), (x + 13 + tw * .6, 60)], '#ff9a4a', 2.6); a.disc(x, 66, 8, '#ff9a4a', 11); a.disc(x, 51, 6.6, '#ff9a4a'); [a.poly([(x + q * 6.3, 50), (x + q * 5.6, 40.5), (x + q * 1, 46)], '#ff9a4a') for q in (-1, 1)]; [a.line([(x - 4, y), (x + 4, y)], '#b85a20', 1.4) for y in (59, 64, 69)]
    a.text('DEAD AIR', 85, 16, '#ffffff', track=.06); a.text('ONLY ON ECHO TV', 96, 6.6, '#ffe23a'); return a.im
def cola(A, H, t, m):
    a = Ad(A, H, [(0, '#cc340c'), (1, '#a81634')]); cx = a.cx; x = cx - 19 - 4 * (A - 1.3)
    for i in range(14): q = i * 6.283 / 14 + t * .35; a.poly([(x, 46), (x + 200 * math.cos(q), 46 + 200 * math.sin(q)), (x + 200 * math.cos(q + .224), 46 + 200 * math.sin(q + .224))], '#f0841a')
    an = math.radians(-12 + 5 * math.sin(t * math.pi) + 8 * m['kick']); R = lambda p: [(x + u * math.cos(an) - v * math.sin(an), 46 + u * math.sin(an) + v * math.cos(an)) for u, v in p]; ring = lambda lo, hi: [(x + 23 * math.cos(q), 46 + 6 * math.sin(q) - 4 * math.cos(q)) for q in np.linspace(lo, hi, 24)]
    a.line(ring(math.pi, 2 * math.pi), '#7af4ff', 2.4); a.poly(R([(-12, -29), (-9, -33), (9, -33), (12, -29), (12, 29), (9, 33), (-9, 33), (-12, 29)]), '#2c22b4'); a.poly(R([(-9, -33), (9, -33), (12, -29), (-12, -29)]), '#d8e0f0'); a.poly(R([(-12, 18), (12, 12), (12, 29), (9, 33), (-9, 33), (-12, 29)]), '#ff2a44')
    for i, ch in enumerate('BIDU'): p = R([(0, -20 + i * 11.5)])[0]; a.text(ch, p[1], 12.5, '#ffffff', x=p[0])
    a.line(ring(0, math.pi), '#7af4ff', 2.4); q = -t * 5 - 4 * m['hot']; a.disc(x + 23 * math.cos(q), 46 + 6 * math.sin(q) - 4 * math.cos(q), 2.6, '#ffffff')
    X = cx + 24 + 4 * (A - 1.3); a.text('BIDU', 25, 21, '#ffffff', x=X, shadow='#2c22b4', wide=.42); a.text('COLA', 45, 18, '#fff2a0', x=X, shadow='#2c22b4', wide=.40); g = 14 * (1 + .1 * m['snare']); a.poly([(X + (g if i % 2 else g * .8) * math.cos(i * 6.283 / 28), 74 + (g if i % 2 else g * .8) * math.sin(i * 6.283 / 28)) for i in range(28)], '#22d8f0'); a.text('99¢', 74.5, 13, '#1c1270', x=X)
    return a.im
ADS = dict(starsector=starsector, redline=redline, bloom=bloom, lavender=lavender, crimson=crimson, delirium=delirium, deadair=deadair, cola=cola)
if __name__ == '__main__':
    base = dict(kick=.5, snare=.3, mel=.6, snares=1, drop=-1., hot=0.); S = Image.new('RGB', (1600, 1230)); drop = {**base, 'drop': .9, 'hot': .7, 'snares': 0}
    for i, f in enumerate(ADS.values()): S.paste(f(1.36, 512, 2.3, base).resize((394, 290), Image.LANCZOS), (i % 4 * 400, i // 4 * 296)); S.paste(f(2., 512, 7.4, drop).resize((394, 197), Image.LANCZOS), (i % 4 * 400, 600 + i // 4 * 203)); S.paste(f(1.05, 512, 2.3, base).resize((197, 188), Image.LANCZOS), (i * 200, 1020))
    S.save('ads.png')
