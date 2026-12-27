"""Rain, glow and tone. usage: blender -b -P finish.py -- SHOT"""
import sys, os, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import numpy as np, OpenImageIO as oiio, post
SHOT = sys.argv[sys.argv.index('--') + 1]; f = oiio.ImageInput.open(f'{HERE}/{SHOT}.exr'); ch = {}; k = 0
while f.seek_subimage(k, 0): sp = f.spec(); a = f.read_image(k, 0, 0, sp.nchannels, 'float').reshape(sp.height, sp.width, -1); [ch.__setitem__(n, a[..., i]) for i, n in enumerate(sp.channelnames)]; k += 1
c = np.stack([next(v for n, v in ch.items() if n.endswith('Combined.' + x)) for x in 'RGB'], -1)[::-1].copy(); z = next(v for n, v in ch.items() if 'Depth' in n)[::-1]; h, w = z.shape; u = w / 1920
r = np.random.default_rng(6); lit = post.blur(np.clip(c, 0, 5), 34 * u); rain = np.zeros_like(c)
for _ in range(2400):
    d = 2.5 * 12 ** r.random(); x0, y0 = r.random() * w * 1.1, r.random() * h; L = (430 / d + 9) * u; q = np.linspace(0, 1, int(L * 1.5) + 3); xs, ys = x0 - q * L * .09, y0 + q * L; al = (.20 if d > 6 else .12) * np.sin(q * math.pi) * r.uniform(.4, 1); wd = max(.6, 5 / d) * u
    for dx in (-1, 0, 1): i, j = (xs + dx).astype(int), ys.astype(int); g = np.clip(wd * .75 + .5 - np.abs(np.floor(xs) + dx + .5 - xs), 0, 1); o = (i >= 0) & (i < w) & (j >= 0) & (j < h); i, j, g, aa = i[o], j[o], g[o], al[o]; s = z[j, i] > d; rain[j[s], i[s]] += ((aa * g)[:, None] * (np.array((.02, .05, .10)) + lit[j, i] * 1.5))[s]
post.finish(c + rain, f'{HERE}/{SHOT}.png', glow=.9, exposure=1.6, vignette=.45, sat=1.05)
