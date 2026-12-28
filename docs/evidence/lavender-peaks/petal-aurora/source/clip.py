# blender -b --factory-startup --python clip.py -- OUT_DIR part parts   (renders its share of the frames, skipping any already done)
import sys, os, bpy
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); import scene as S
out, part, parts = sys.argv[sys.argv.index('--')+1:]
rig = S.build(); sc = rig['scene']; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.compression = 5
total = round(S.END*24)
for f in range(int(part), total, int(parts)):
    path = f'{out}/{f:04d}.png'
    if os.path.exists(path): continue
    S.update(rig, f/24); sc.render.filepath = path; bpy.ops.render.render(write_still=True, scene=sc.name)
print('PART DONE', part)
