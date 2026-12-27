"""blender -b -P unpack.py : turn the layers into arrays several processes can share."""
import os, json, numpy as np, OpenImageIO as oiio; H = os.path.dirname(os.path.abspath(__file__)) + '/lg/'
def one(n): f = oiio.ImageInput.open(H + n + '.exr'); s = f.spec(); return np.asarray(f.read_image(0, 0, 0, 3, 'float')).reshape(s.height, s.width, 3)
N = ['base', 'sign', 'strips', 'bridge', 'w1', 'w2', 'w3', 'dj', 'violet', 'vend', 'room04', 'room12', 'room22', 'room50', 'room97', 'clean'] + [f'beam{i}' for i in range(8)]; a = one('base'); L = np.lib.format.open_memmap(H + 'L.npy', 'w+', 'f4', (len(N), *a.shape))
for i, n in enumerate(N): L[i] = np.clip(one(n), 0, 14)
L.flush(); json.dump(N, open(H + 'names.json', 'w')); np.save(H + 'mask.npy', one('mask')[..., 0])
f = oiio.ImageInput.open(H + 'ids.exr'); ch = {}; k = 0
while f.seek_subimage(k, 0): sp = f.spec(); q = np.asarray(f.read_image(k, 0, 0, sp.nchannels, 'float')).reshape(sp.height, sp.width, -1); [ch.__setitem__(n, q[..., i]) for i, n in enumerate(sp.channelnames)]; k += 1
g = lambda n: np.stack([next(v for c, v in ch.items() if c.endswith((f'.{n}.{x}', f'.{n}.{y}'))) for x, y in zip('RGB', 'XYZ')], -1)
np.save(H + 'ids.npy', np.concatenate([g('I'), g('Q'), g('R')[..., :1], next(v for c, v in ch.items() if 'Depth' in c)[..., None]], -1).astype('f'))
