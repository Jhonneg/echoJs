"""Turn the layered renders into plain arrays that several processes can share. blender -b -P unpack.py"""
import os, sys, json; HERE = os.path.dirname(os.path.abspath(__file__)); import numpy as np, OpenImageIO as oiio
def read(p):
    f = oiio.ImageInput.open(p); ch = {}; k = 0
    while f.seek_subimage(k, 0):
        sp = f.spec(); a = f.read_image(k, 0, 0, sp.nchannels, 'half')
        a = a.reshape(sp.height, sp.width, -1); [ch.__setitem__(n, a[..., i]) for i, n in enumerate(sp.channelnames)]; k += 1
    return ch
c = read(HERE + '/lights.exr'); J = json.load(open(HERE + '/lights.json')); key = {}
for n in c: key['.'.join(n.split('.')[-2:])] = n
print(sorted(key)[:14], len(key))
rgb = lambda n: np.stack([c[key[n + '.' + x]] if n + '.' + x in key else c[key[n + '.' + 'XYZ'['RGB'.index(x)]]] for x in 'RGB'], -1)
aux = np.concatenate([rgb(n) for n in 'WICNR'], -1).astype('f'); np.save(HERE + '/aux.npy', aux)
z = c[next(v for k, v in key.items() if k.startswith('Depth'))].astype('f'); np.save(HERE + '/z.npy', z)
G = J['groups']; h, w = z.shape; L = np.lib.format.open_memmap(HERE + '/lg.npy', 'w+', 'f2', (len(G), h, w, 3))
gid = np.rint(aux[..., 4] / np.maximum(aux[..., 3], 1e-4)).astype(int); cov = aux[..., 3] > 1e-3
for i, n in enumerate(G):
    a = rgb('Combined_' + n).astype('f'); m = cov & (gid == i)
    if n != 'base': d = aux[..., 0:1] + aux[..., 9:12]; a = np.maximum(a - d * m[..., None], 0)   # keep only the light it casts
    L[i] = np.minimum(a, 12)
L.flush()
if os.path.exists(HERE + '/train.exr'):
    t = read(HERE + '/train.exr'); q = lambda x, y: next(v for n, v in t.items() if n.endswith(('.T.' + x, '.T.' + y))); np.save(HERE + '/train.npy', np.stack([q('R', 'X'), q('G', 'Y'), q('B', 'Z')], -1).astype('f'))
