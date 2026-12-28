# blender -b --factory-startup --python build.py -- OUT_DIR SCALE% calm|aurora [part,part,...]     parts: sky sea mountain field petals (default: all)
import sys, time, traceback, importlib
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parent))
from layout import *
PARTS = ['sky', 'sea', 'mountain', 'field', 'petals']
def build(bloom, parts=PARTS, strict=True, shared=None):
    name = NAME+(' | aurora' if bloom else ' | calm'); old = bpy.data.scenes.get(name)
    if old:
        for o in list(old.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.scenes.remove(old)
    sc = bpy.data.scenes.new(name); A.make_state(); nodes = bpy.data.node_groups['Lavender state'].nodes
    s = dict.fromkeys(A.STATE, 0.); s.update(t=10. if bloom else 0., gust=.55 if bloom else 0., bloom=bloom, aurora=1. if bloom else 0., front=1.1, river=1.)
    for k in A.STATE: nodes[k].outputs[0].default_value = s[k]
    cam = bpy.data.cameras.new('Pass | 36 mm'); cam.lens = 36; cam.clip_end = 800; co = bpy.data.objects.new('Pass | 36 mm', cam); co.rotation_euler = (math.pi/2, 0, 0); sc.collection.objects.link(co); sc.camera = co
    paint = material('Pass paint', lambda: attribute('Glow')); shared = {} if shared is None else shared
    for part in parts:
        t = time.time()
        try: importlib.import_module(part).add(sc, paint, s, shared); print('PART', part, round(time.time()-t, 1))
        except Exception:
            if strict: raise
            print('PART', part, 'skipped:', traceback.format_exc().strip().splitlines()[-1])
    r = sc.render; r.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 48; r.resolution_x, r.resolution_y, r.fps = 1920, 1080, 24; sc.view_settings.view_transform = 'Standard'; r.use_motion_blur = False
    return sc
if __name__ == '__main__':
    out, scale, which, *rest = sys.argv[sys.argv.index('--')+1:]; t = time.time()
    sc = build(which == 'aurora', rest[0].split(',') if rest else PARTS, strict=False); print('BUILD', round(time.time()-t, 1), sum(len(o.data.vertices) for o in sc.objects if o.type == 'MESH'))
    sc.render.resolution_percentage = int(scale); sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f'{out}/{which}.png'
    bpy.ops.render.render(write_still=True, scene=sc.name); print('DONE', which, round(time.time()-t, 1))
