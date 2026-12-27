"""Paint the lit windows: frosted glass with people moving behind it. Saves PNG files next to this script."""
import math, random; from PIL import Image, ImageDraw, ImageFilter; import numpy as np; from people import joints; import ads
def person(d, x, y, h, pose, lean=0., c=0):
    J = joints(pose, lean); T = lambda p: (x + p[0] * h, y - p[1] * h)
    for a, b, r0, r1 in J['limbs']:
        (ax, ay), (bx, by) = T(a), T(b); n = max(2, int(math.hypot(bx - ax, by - ay) / 2))
        for i in range(n + 1): t = i / n; r = (r0 + (r1 - r0) * t) * h; d.ellipse([ax + (bx - ax) * t - r, ay + (by - ay) * t - r, ax + (bx - ax) * t + r, ay + (by - ay) * t + r], fill=c)
    hx, hy = T(J['head']); r = .066 * h; d.ellipse([hx - r * .88, hy - r * 1.12, hx + r * .88, hy + r * 1.12], fill=c)
def window(name, W, H, col, folk, extra=None, soft=5, seed=1, spots=()):
    m = Image.new('L', (W, H), 255); d = ImageDraw.Draw(m); [person(d, x * W, H * y, h * H, p, l, c) for x, y, h, p, l, c in folk]; extra and extra(d, W, H)
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(soft)), 'f') / 255; yy, xx = np.mgrid[0:H, 0:W]; g = .42 + .4 * (1 - yy / H); r = random.Random(seed)
    for sx, sy, s, a in spots: g = g + a * np.exp(-(((xx / W - sx) * W / H) ** 2 + (yy / H - sy) ** 2) / s ** 2)
    n = np.asarray(Image.fromarray((np.random.default_rng(seed).random((H // 40 + 2, W // 40 + 2)) * 255).astype('u1')).resize((W, H), Image.BICUBIC), 'f') / 255
    v = g * (.95 + .10 * n) * (.05 + .95 * m); a = np.stack([np.clip(v * c + .55 * np.clip(v - .75, 0, 1), 0, 1) for c in col], -1); Image.fromarray((a ** (1 / 2.2) * 255).astype('u1')).save(name)
CY, MG, VI = (.02, .80, 1.), (1., .02, .30), (.55, .22, 1.)
window('w_dance.png', 1000, 720, CY, [(.13, 1.16, .86, 'up', .10, 0), (.31, 1.22, .92, 'sway', -.12, 0), (.50, 1.14, .84, 'one', .08, 0), (.69, 1.2, .95, 'up', -.08, 0), (.87, 1.17, .85, 'wave', .12, 0)], spots=((.3, .15, .4, .5), (.75, .2, .35, .45)))
window('w_solo.png', 1000, 720, CY, [(.60, 1.2, .95, 'stand', .04, 0)], spots=((.62, .3, .5, .3),))
def decks(d, W, H): d.rectangle([W * .10, H * .74, W * .90, H], fill=0); d.rectangle([W * .16, H * .70, W * .40, H * .74], fill=0); d.rectangle([W * .60, H * .70, W * .84, H * .74], fill=0)
window('w_dj.png', 640, 900, MG, [(.5, 1.10, .80, 'dj', .10, 0)], decks, 4, 3, ((.5, .35, .33, .75),))
window('w_low.png', 1000, 520, CY, [(.10, 1.75, 1.5, 'sway', .1, 0), (.34, 1.7, 1.45, 'clap', -.1, 0), (.62, 1.78, 1.55, 'up', .1, 0), (.88, 1.7, 1.45, 'sway', -.1, 0)], soft=7, spots=((.5, .2, .5, .5),))
window('w_plain.png', 900, 700, CY, [(.72, 1.3, .9, 'one', .1, 40)], soft=12, seed=5, spots=((.3, .4, .6, .3),))
m = dict(kick=.4, snare=.2, mel=.6, snares=1, drop=-1., hot=0.)
for n in ('bloom', 'redline', 'crimson', 'deadair', 'cola', 'lavender'): ads.ADS[n](.74 if n != 'cola' else 1.3, 600, 2.3, m).save(f'ad_{n}.png')
S = Image.new('RGB', (1500, 700)); x = 0
for i, n in enumerate(('w_dance', 'w_solo', 'w_dj', 'w_low', 'w_plain')): im = Image.open(n + '.png'); im.thumbnail((480, 340)); S.paste(im, (i % 3 * 500, i // 3 * 350))
S.save('paint_sheet.png')
