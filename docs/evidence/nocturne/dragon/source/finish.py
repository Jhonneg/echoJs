"""Fog, light hanging in the wet air, rain and glow. usage: blender -b -P finish.py -- asleep|flight"""
import sys, os, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import numpy as np, OpenImageIO as oiio, post
SHOT = sys.argv[sys.argv.index('--') + 1]; f = oiio.ImageInput.open(f'{HERE}/{SHOT}.exr'); chans = {}; k = 0
while f.seek_subimage(k, 0):
    sp = f.spec(); a = f.read_image(k, 0, 0, sp.nchannels, 'float').reshape(sp.height, sp.width, -1)
    for i, n in enumerate(sp.channelnames): chans[n] = a[..., i]
    k += 1
pick = lambda e: next(v for n, v in chans.items() if n.endswith(e)); rgb = np.stack([pick('Combined.' + x) for x in 'RGB'], -1)[::-1]; z = pick('Depth.Z' if any(n.endswith('Depth.Z') for n in chans) else '.Z')[::-1]
h, w = z.shape; N = np.load(f'{HERE}/{SHOT}_lights.npz'); cam, tilt, lens, fly = N['cam'], math.radians(float(N['tilt'])), float(N['lens']), bool(N['fly'])
X, Y = np.meshgrid((np.arange(w) + .5) / w * 2 - 1, (np.arange(h) + .5) / h * 2 - 1); X = X * 18 / lens; Y = Y * 18 / lens * h / w
D = np.stack([X, math.cos(tilt) - Y * math.sin(tilt), math.sin(tilt) + Y * math.cos(tilt)], -1); ln = np.linalg.norm(D, axis=-1); D /= ln[..., None]; sky = z > 5000; t = np.minimum(z, 1500) * ln
# Height fog: thick over the streets, thin at roof level.
def optical(d0, H, z0=0.): a = D[..., 2] / H; a = np.where(np.abs(a) < 1e-5, 1e-5, a); return d0 * math.exp(-(cam[2] - z0) / H) * (1 - np.exp(np.clip(-a * t, -60, 20))) / a
T = np.exp(-np.clip(optical(.00085, 95.) + optical(.0010, 22.), 0, 30)); T = np.where(z > 840, np.where(sky | (Y > .05), np.maximum(T, .55), T), T)
low = np.clip(.5 - (cam[2] + D[..., 2] * np.minimum(t, 700)) / 130, 0, 1)[..., None]; fog = np.array((.050, .042, .20)) * (1 - low) + np.array((.10, .16, .52)) * low
c = rgb * T[..., None] + fog * (1 - T[..., None]) * (.8 if fly else 1.)
# Light from the dragon caught by the damp air, integrated along each ray up to the first surface.
air = np.zeros((h, w))
for p, l in zip(N['p'], N['l']):
    v = p - cam; b = D @ v; d = np.sqrt(np.maximum(v @ v - b * b, 0) + 9.); air += l * (np.arctan((t - b) / d) + np.arctan(b / d)) / d
c += air[..., None] * np.array((1., .16, .10)) * (.0085 if fly else .007)
# Rain: short streaks at random depths, hidden behind nearer surfaces and lit by the air around them.
r = np.random.default_rng(4); n = 2600; u = w / 1920; amb = np.array((.30, .40, .85)); lit = post.blur(np.clip(c, 0, 4), 26 * u); rain = np.zeros_like(c)
for _ in range(n):
    dep = 4 * (60 / 4) ** r.random(); x0, y0 = r.random() * w * 1.1, r.random() * h; L = 620 / dep * u + 8 * u; m = int(L * 1.5) + 2; q = np.linspace(0, 1, m); xs, ys = x0 - q * L * .13, y0 + q * L; a = (.16 if dep > 8 else .10) * np.sin(q * math.pi) * r.uniform(.4, 1); wd = max(.6, 7 / dep) * u
    for dx in range(-1, 2):
        i, j = (xs + dx).astype(int), ys.astype(int); g = np.clip(wd * .75 + .5 - np.abs(np.floor(xs) + dx + .5 - xs), 0, 1); ok = (i >= 0) & (i < w) & (j >= 0) & (j < h); i, j, g, aa = i[ok], j[ok], g[ok], a[ok]; see = z[j, i] > dep; rain[j[see], i[see]] += ((aa * g)[:, None] * (amb * .55 + lit[j, i] * 1.3))[see]
c += rain; post.finish(c, f'{HERE}/{SHOT}.png', glow=1., exposure=1.3, sat=1.14)
