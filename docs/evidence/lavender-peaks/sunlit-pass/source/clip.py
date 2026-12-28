# blender -b --factory-startup --python clip.py -- OUT_DIR SCALE% SECONDS          single moments: "0,4.5,9"
# blender -b --factory-startup --python clip.py -- OUT_DIR SCALE% FIRST:LAST[:STEP]  frames, skipping any already drawn
# Optional fourth argument: a comma list of parts (sky,sea,mountain,field,petals).
import sys, os, time, importlib
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parent))
import timeline
from layout import *
for k in ('glow', 'charge', 'bloom', 'tail', 'settle', 'beat', 'gust'):
    if k not in A.STATE: A.STATE.append(k)
import build as B
def update(rig, t):
    s = timeline.at(t)
    for k in A.STATE: rig['nodes'][k].outputs[0].default_value = s.get(k, 0.)
    for part in rig['parts']:                         # each part may export animate(shared, s); field runs before petals
        m = importlib.import_module(part)
        if hasattr(m, 'animate'): m.animate(rig['shared'], s)
def rig(parts=B.PARTS):
    shared = {}; sc = B.build(True, parts, shared=shared); return dict(scene=sc, shared=shared, parts=parts, nodes=bpy.data.node_groups['Lavender state'].nodes)
if __name__ == '__main__':
    out, scale, when, *rest = sys.argv[sys.argv.index('--')+1:]; r = rig(rest[0].split(',') if rest else B.PARTS); sc = r['scene']; sc.render.resolution_percentage = int(scale); sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.compression = 5; os.makedirs(out, exist_ok=True)
    if ':' in when: q = [int(x) for x in when.split(':')]; frames = [(f'{f:04d}', f/timeline.FPS) for f in range(q[0], q[1], *q[2:])]
    else: frames = [(f't{float(x):05.2f}', float(x)) for x in when.split(',')]
    for name, t in frames:
        path = f'{out}/{name}.png'
        if ':' in when and os.path.exists(path): continue
        a = time.time(); update(r, t); b = time.time(); sc.render.filepath = path; bpy.ops.render.render(write_still=True, scene=sc.name); print('FRAME', name, 'pose', round(b-a, 1), 'render', round(time.time()-b, 1), flush=True)
    print('CLIP DONE')
