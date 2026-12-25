"""Pack the renders from dead-air-room.py into the pictures the scene loads.

python3 scripts/dead-air-pack.py RENDERS public/models/dead-air [wide|tall] [left|middle|right]

The four quarters of the screen become two pictures: `tint`, their sum, and `share`, how much of
it came from the first three. Shares are smooth, so they compress to almost nothing.
"""
from pathlib import Path
import subprocess
import sys

import numpy as np

source, target = Path(sys.argv[1]), Path(sys.argv[2])
target.mkdir(parents=True, exist_ok=True)


def load(name):
    size = subprocess.run(['magick', 'identify', '-format', '%w %h', source / f'{name}.png'], capture_output=True, text=True, check=True).stdout.split()
    data = subprocess.run(['magick', source / f'{name}.png', '-set', 'colorspace', 'sRGB', '-depth', '16', '-endian', 'LSB', 'rgb:-'], capture_output=True, check=True).stdout
    return (np.frombuffer(data, '<u2').reshape(int(size[1]), int(size[0]), 3).astype(np.float32) / 65535) ** 2


def save(name, picture, quality):
    h, w, _ = picture.shape
    data = (np.clip(picture, 0, 1) * 65535).astype('<u2').tobytes()
    path = target / f'{name}.webp'
    subprocess.run(['magick', '-size', f'{w}x{h}', '-depth', '16', '-endian', 'LSB', 'rgb:-', '-dither', 'FloydSteinberg', '-depth', '8',
                    '-quality', str(quality), '-define', 'webp:method=6', '-define', 'webp:use-sharp-yuv=1', path], input=data, check=True)
    print(path.name, f'{w}x{h}', round(path.stat().st_size / 1024), 'KB')


def blur(a, passes=3):
    for _ in range(passes):
        for axis in (0, 1): a = (np.roll(a, 1, axis) + a + np.roll(a, -1, axis)) / 3
    return a


for view in sys.argv[3:4] or ['wide', 'tall']:
    for eye in sys.argv[4:5] or ['middle', 'left', 'right']:
        name = f'{view}-{eye}'
        quarters = [load(f'{name}-{q}') for q in ('tl', 'tr', 'bl', 'br')]
        total = sum(quarters)
        save(f'{name}-tint', np.sqrt(total / 2), 86)
        light = [blur(q.mean(2)) + 2e-5 for q in quarters]
        save(f'{name}-share', np.stack([light[i] / sum(light) for i in range(3)], 2), 84)
        for lamp in ('street', 'lamps'): save(f'{name}-{lamp}', np.sqrt(load(f'{name}-{lamp}')), 84)
