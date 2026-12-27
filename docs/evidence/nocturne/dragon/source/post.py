"""Atmosphere, glow and tone curve, applied to Blender's linear render."""
import bpy, numpy as np
def load(path):
    im = bpy.data.images.load(path, check_existing=False); im.colorspace_settings.name = 'Non-Color'; w, h = im.size
    a = np.empty(w * h * im.channels, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, -1); bpy.data.images.remove(im); return a
def blur(a, s):
    """Gaussian blur; large radii run on a reduced copy."""
    h, w = a.shape[:2]; d = max(1, int(s / 4)); 
    if d > 1:
        H, W = -(-h // d), -(-w // d); p = np.pad(a, ((0, H * d - h), (0, W * d - w), (0, 0)), 'edge'); q = blur(p.reshape(H, d, W, d, -1).mean((1, 3)), s / d)
        y, x = (np.arange(h) + .5) / d - .5, (np.arange(w) + .5) / d - .5
        for ax, c, n in ((0, y, H), (1, x, W)):
            c = np.clip(c, 0, n - 1); i = np.floor(c).astype(int); j = np.minimum(i + 1, n - 1); g = (c - i).reshape((-1, 1, 1) if ax == 0 else (1, -1, 1)); q = np.take(q, i, ax) * (1 - g) + np.take(q, j, ax) * g
        return q
    r = int(3 * s + 1); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    for ax in (0, 1):
        p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(3)], 'edge'); a = sum(k[i] * np.take(p, range(i, i + a.shape[ax]), ax) for i in range(2 * r + 1))
    return a
def finish(rgb, out, glow=1., exposure=1., vignette=.35, sat=1.):
    h, w = rgb.shape[:2]; u = w / 1920; b = np.clip(rgb, 0, 14.)
    c = rgb + glow * sum(g * blur(b, s * u) for s, g in ((3, .10), (9, .07), (28, .055), (90, .045), (240, .03)))
    c *= exposure; y, x = np.mgrid[0:h, 0:w]; c = c * (1 - vignette * ((x / w - .5) ** 2 * 2.2 + (y / h - .5) ** 2 * 1.6))[..., None]
    c = np.maximum(c, 0); c = c * (c + .006) / (c + .040); c = 1 - np.exp(-1.25 * c); l = c @ np.array((.2126, .7152, .0722)); c = np.clip(l[..., None] + (c - l[..., None]) * sat, 0, 1)
    c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); c = np.clip(c + (np.random.default_rng(1).random(c.shape) - .5) / 255, 0, 1)
    im = bpy.data.images.new('out', w, h); im.colorspace_settings.name = 'sRGB'; im.pixels.foreach_set(np.dstack([c, np.ones((h, w))]).astype('f').ravel()); im.filepath_raw = out; im.file_format = 'PNG'; im.save()
