"""Cuts the Japanese font for Nocturne's billboards and tower signs down to the characters they use.

    uv run --no-project --with 'fonttools[woff]' python scripts/nocturne-signs.py     src/scenes/neon-city/signs.woff2

Run it again after changing any text in src/scenes/neon-city/adArt.ts, or the signs in scripts/nocturne-city.py. The source is Noto Sans CJK JP Black
(SIL Open Font License 1.1), here from the Arch package noto-fonts-cjk-vf.
"""
import os
from io import BytesIO
from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont
from fontTools.varLib.instancer import instantiateVariableFont

SCENE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src/scenes/neon-city')
SOURCE = '/usr/share/fonts/noto-cjk/NotoSansCJK-VF.otf.ttc'

used = set()
for path in (os.path.join(SCENE, 'adArt.ts'), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nocturne-city.py')):
    with open(path, encoding='utf-8') as f:
        used |= {c for c in f.read() if 0x3000 <= ord(c) <= 0x9FFF}
used |= set(' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ')

font = next(f for f in TTCollection(SOURCE).fonts if f['name'].getDebugName(1).startswith('Noto Sans CJK JP'))
options = subset.Options()
options.layout_features, options.name_IDs = [], [0, 13, 14]  # keep the copyright and licence
cutter = subset.Subsetter(options)
cutter.populate(text=''.join(used))
cutter.subset(font)
small = BytesIO()
font.save(small)
small.seek(0)
font = instantiateVariableFont(TTFont(small), {'wght': 900})
for i, name in ((1, 'Nocturne Signs'), (2, 'Regular'), (4, 'Nocturne Signs'), (6, 'NocturneSigns-Regular')):
    font['name'].setName(name, i, 3, 1, 0x409)
missing = used - {chr(c) for c in font.getBestCmap()}
assert not missing, missing
font.flavor = 'woff2'
font.save(os.path.join(SCENE, 'signs.woff2'))
print(len(used), 'characters,', os.path.getsize(os.path.join(SCENE, 'signs.woff2')), 'bytes')
