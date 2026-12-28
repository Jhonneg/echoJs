# blender -b --factory-startup --python stills.py -- OUT_DIR SCALE% t1 t2 ...
import sys, time, bpy
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); import scene as S
out, scale, *times = sys.argv[sys.argv.index('--')+1:]
t0 = time.time(); rig = S.build(); sc = rig['scene']; print('BUILD', round(time.time()-t0, 1))
bpy.context.window.scene = sc if bpy.context.window else None
sc.render.resolution_percentage = int(scale); sc.render.image_settings.file_format = 'PNG'
for t in map(float, times):
    t0 = time.time(); S.update(rig, t); a = time.time()-t0; sc.render.filepath = f'{out}/t{t:05.2f}.png'
    bpy.ops.render.render(write_still=True, scene=sc.name); print('FRAME', t, 'pose', round(a, 2), 'total', round(time.time()-t0, 2))
