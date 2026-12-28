# Paints the background of the daytime Lavender Peaks for the browser, from the Blender study of the same landscape.
#   blender -b --factory-startup --python scripts/lavender-day-backdrop.py -- SCRATCH_DIR [paint,render,pack]
# paint: cloud strips, streaks and the clouds beside the sun, straight from numpy. render: massif, two wooded ridges, far ranges.
# pack: WebP files in public/models/lavender-day. In every file the lower half holds the transparency of the upper half, because
# WebP stores a real alpha channel without loss and that is several times larger. Both halves are sRGB, so the browser decodes them alike.
import sys, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT/'docs/evidence/lavender-peaks/sunlit-pass/source'))
import build as B
from layout import *
import sky, sea, mountain
from sky import field, read, children, heap, drag, blur, facing
args = sys.argv[sys.argv.index('--')+1:]
out = Path(args[0]); steps = (args[1] if len(args) > 1 else 'paint,render,pack').split(','); out.mkdir(parents=True, exist_ok=True)
PAD = .06
encode = lambda c: np.where(c <= .0031308, c*12.92, 1.055*np.maximum(c, 1e-6)**(1/2.4)-.055)
def scene():
    sc = B.build(False, []); return sc, bpy.data.materials['Pass paint'], dict.fromkeys(A.STATE, 0.)

def strip(size, squash, wide, W, seed):
    """A bank of cumulus that repeats every `wide` screen widths: round puffs carrying smaller puffs, lit from the left.
    From 3.2 puffs below its mean crest to 2.4 above it. Position-dependent warmth is added in the shader."""
    rng = np.random.default_rng(seed); rough, soft = field(1.75, 31), field(2.3, 32); Ph = wide*ASPECT; px = Ph/W; lo, hi = -3.2*size, 2.4*size; H = round((hi-lo)/px); M = 160
    x = (np.arange(-M, W+M))*px; z = lo+(np.arange(H)+.5)*px; X, Z = [q.astype('f') for q in np.meshgrid(x, z)]; q = X/Ph; ph = rng.random(4)
    crest = lambda a: size*(.62*read(soft, np.asarray(a)/Ph*2+ph[0], np.full(np.shape(a), ph[1]))+.25*read(soft, np.asarray(a)/Ph*4+ph[2], np.full(np.shape(a), ph[3])))
    cols = round(Ph/(size*1.05)); puffs = []
    for row in range(6):
        a = (np.arange(cols)+rng.uniform(-.5, 1.5, cols))*Ph/cols; r = size*rng.uniform(.55, 1.25, cols); keep = rng.random(cols) < (1 if row == 0 else .72)
        puffs.append(np.c_[a, crest(a)-size*(.45+.62*row)*squash*1.15-size*.35*rng.random(cols)*row, r, np.full(cols, row*size*.75)][keep])
    puffs = children(rng, np.vstack(puffs), squash, px); puffs = np.vstack([puffs+[k*Ph, 0, 0, 0] for k in (-1, 0, 1)])
    D, C = heap(puffs, squash, X.shape, x[0], lo, px); top = crest(X[0]); under = (top[None]-Z)/size
    C = np.maximum(ease(C*1.7), ease((under-.25)/.45)); D = np.where(D < -5, -size*.2+size*np.minimum(under, 3)*.3, D)
    wx = size*.10*read(rough, q*2+.1, Z/Ph*2+.2); wz = size*squash*.10*read(rough, q*2+.6, Z/Ph*2+.5)
    D, C = drag(wx, wz, px, D, C); m = max(int(size*.035/px), 1); fine = blur(D, m); broad = blur(D, max(int(size*.17/px), 2)); C = blur(C, m)
    lit = lambda D: facing(D, px, np.full_like(X, -.45), np.full_like(X, .36)); light = clamp(.46+.24*lit(fine)+.48*lit(broad)); light = ease((light-.22)/.78); crease = clamp((broad-fine)/(size*.30))
    trough = ease((under-.10-.45*light)/1.25); light = light*(1-.72*trough); full = lambda *k: np.broadcast_to(srgb(*k), X.shape+(3,))
    c = blend(full(199, 182, 234), blend(full(250, 226, 240), srgb(255, 231, 217), .25), light); c = blend(c, srgb(194, 177, 231), .30*crease); c = blend(c, srgb(255, 244, 228), clamp(light-.62)*.30); c = blend(c, srgb(230, 212, 243), .40*ease((under-1.3)/2.0))
    return c[:, M:-M], clamp(C)[:, M:-M]

def save(name, rgb, a): np.savez(out/f'{name}.npz', rgb=np.asarray(rgb, 'f4'), a=np.asarray(a, 'f4'))      # rows from the bottom up, linear light
if 'paint' in steps:
    sc, paint, s = scene(); got = {}
    sky.layer = lambda sc, name, y, box, rgb, a=None, *_, **__: got.__setitem__(name, (box, rgb, a)); sky.add(sc, paint, s, {})
    box, rgb, a = got['Pass | streaks']; v = np.linspace(box[2], box[3], len(a)); k = v > .56; save('streaks', rgb[k], a[k]); print('BOX streaks', box, v[k][0], rgb.shape)
    box, rgb, a = got['Pass | broken cloud']; save('clouds', rgb, a); print('BOX clouds', box, rgb.shape)
    W, rows, info = 2560, [], []
    for size, squash, wide, seed in ((.0529, .74, 1.35, 3), (.0347, .69, 1.35, 5), (.0228, .63, 1.35, 7), (.0121, .55, 1.25, 11)):
        c, a = strip(size, squash, wide, W, seed); g = 8; rows.append((np.concatenate([c[:1]]*g+[c]+[c[-1:]]*g), np.concatenate([a[:1]]*g+[a]+[0*a[-1:]]*g))); info.append((size, wide, len(a), g)); print('STRIP', size, wide, c.shape)
    c, a = [np.concatenate([r[k] for r in rows]) for k in (0, 1)]; n = -len(a) % 8; c, a = np.pad(c, ((0, n), (0, 0), (0, 0)), 'edge'), np.pad(a, ((0, n), (0, 0))); save('sea', c, a); at = 0
    for size, wide, h, g in info: print(f'ATLAS size {size} wide {wide} v0 {(at+g)/len(a):.5f} v1 {(at+g+h)/len(a):.5f}'); at += h+2*g
if 'render' in steps:
    sc, paint, s = scene(); mountain.add(sc, paint, s, {}); sea.ranges(sc, paint); r = sc.render; r.film_transparent = True; r.resolution_x, r.resolution_y = 2868, 1613; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.compression = 5; sc.camera.data.lens = 36/(1+2*PAD); sc.eevee.taa_render_samples = 64
    group = lambda n: 'ranges' if 'range' in n else 'near' if 'ear ridge' in n else 'far' if 'Far ridge' in n or 'between' in n else 'massif'
    for name in ('massif', 'far', 'near', 'ranges'):
        for o in sc.objects:
            if o.type == 'MESH': o.hide_render = group(o.name) != name
        r.filepath = str(out/f'{name}.png'); bpy.ops.render.render(write_still=True, scene=sc.name); print('RENDERED', name)
if 'pack' in steps:
    dest = ROOT/'public/models/lavender-day'; dest.mkdir(parents=True, exist_ok=True)
    def fill(c, a):
        """Carry the paint outwards under the transparent parts, so that no edge picks up a fringe."""
        known = a > .5; w = known.astype('f'); res = c.copy()
        for m in (2, 6, 20, 60, 200):
            near = blur(w, m); f = np.stack([blur(c[..., k]*w, m) for k in range(3)], -1)/np.maximum(near, 1e-4)[..., None]; new = ~known & (near > .002); res[new] = f[new]; known |= new
        res[~known] = c[w > 0].mean(0); return res
    def shrink(p, w):
        """Area average to a new width, along both sides."""
        for ax, n in ((1, w), (0, round(p.shape[0]*w/p.shape[1]/4)*4)):
            shape = [-1 if k == ax else 1 for k in range(p.ndim)]; e = np.linspace(0, p.shape[ax], n+1); total = np.concatenate([0*p.take([0], ax), np.cumsum(p, ax, dtype='f8')], ax); i = np.minimum(e.astype(int), p.shape[ax]-1); f = (e-i).reshape(shape)
            p = (np.diff(total.take(i, ax)*(1-f)+total.take(i+1, ax)*f, axis=ax)/np.diff(e).reshape(shape)).astype('f')
        return p
    def write(name, rgb, a, w, quality):
        if w != a.shape[1]: b = shrink(a, w); rgb, a = shrink(rgb*(a[..., None]+1e-3), w)/(b+1e-3)[..., None], b
        h = a.shape[0]//4*4; w = a.shape[1]//4*4; p = np.concatenate([encode(rgb[:h, :w])[::-1], np.repeat(encode(a[:h, :w, None]), 3, 2)[::-1]]); b = (clamp(p)*255+.5).astype('u1'); f = dest/f'backdrop-{name}.webp'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{2*h}', '-i', '-', '-c:v', 'libwebp', '-quality', str(quality), '-compression_level', '6', str(f)], input=b.tobytes(), check=True); print('PACKED', f.name, f'{w}x{2*h}', f.stat().st_size//1024, 'KB')
    for name, w, quality in (('streaks', 1536, 88), ('clouds', 1800, 92), ('sea', 2560, 92)): d = np.load(out/f'{name}.npz'); write(name, d['rgb'], d['a'], w, quality)
    for name, (u0, u1, v0, v1), w, quality in (('massif', (.30, 1.06, .34, .90), None, 93), ('far', (.48, 1.06, .32, .72), None, 93), ('near', (.54, 1.06, .26, .60), None, 93), ('ranges', (-.06, .74, .43, .54), None, 92)):
        im = bpy.data.images.load(str(out/f'{name}.png')); im.colorspace_settings.name = 'Non-Color'; W, H = im.size; p = np.empty(W*H*4, 'f'); im.pixels.foreach_get(p); p = p.reshape(H, W, 4); at = lambda q, n: round((q+PAD)/(1+2*PAD)*n)
        p = p[at(v0, H):at(v1, H), at(u0, W):at(u1, W)]; e = p[..., :3]; lin = np.where(e <= .04045, e/12.92, ((e+.055)/1.055)**2.4); write(name, fill(lin, p[..., 3]), p[..., 3], w or lin.shape[1], quality)
