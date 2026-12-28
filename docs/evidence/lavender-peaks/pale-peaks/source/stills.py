# blender -b --factory-startup --python stills.py -- OUT_DIR SCALE% calm|aurora
import sys, time, bpy
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); import pale
out, scale, which = sys.argv[sys.argv.index('--')+1:]
t = time.time(); sc = pale.build(which == 'aurora'); print('BUILD', round(time.time()-t, 1), sum(len(o.data.vertices) for o in sc.objects if o.type == 'MESH'))
sc.render.resolution_percentage = int(scale); sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f'{out}/{which}.png'
bpy.ops.render.render(write_still=True, scene=sc.name); print('DONE', which, round(time.time()-t, 1))
