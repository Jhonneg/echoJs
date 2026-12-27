"""Packs Nocturne's flying dragon: awake, on a straight spine, for the page to bend along its route.

    blender -b --factory-startup -P scripts/nocturne-dragon.py     public/models/nocturne-city/dragon.glb

It is the concept's dragon (docs/evidence/nocturne/dragon/source/dragon.py) in the coil of the sign in city_music.py,
as neon tubes: long lines run down its body, every other row of scales is left out, and the page draws the skin as glass.
The nose points to +X from 0, the tail runs along -X, the back is up. Both meshes carry _TINT (rgb / 8) and
_GROUP: 0 steady, 1 tubes across the body, 2 the crest on its back, 3 the long lines, 4 the crest's streak, 5 claws; when they rush past, the page clears 1, dims 2 and 5 and shows 4.
Extras on both: `length` of the spine in metres and `coil`, its curve in the sign as [across, up], nose first.
"""
import importlib.util, os, sys

import bpy
import numpy as np

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(REPO, 'docs/evidence/nocturne/dragon/source'))
import dragon
spec = importlib.util.spec_from_file_location('nocturne_city', os.path.join(REPO, 'scripts/nocturne-city.py'))
city = importlib.util.module_from_spec(spec); spec.loader.exec_module(city)

COIL = [(43, 43), (49.5, 41.5), (52, 35), (47, 29.5), (39, 28.5), (30.5, 31), (25.6, 40), (26.5, 53), (34, 62), (45, 63.5), (54.5, 57), (57.6, 44), (56.6, 29), (49, 19.6), (37, 17.6), (27, 20.5)]
WHISKERS = [(2.45, .52, .02), (2.55, .95, .28), (1.9, 1.45, .62), (.9, 1.7, .36), (-.2, 1.95, .8), (-1.5, 1.85, .55)]
KEEP = {'dragon body': .5, 'dragon tubes': .45, 'dragon head': .3, 'dragon face': .5}  # share of the triangles
# Tubes along the body: degrees from the top of its back, colour, thickness in metres, how far out in body widths
# (proud of the tubes across, which would cut them as they pass), and part. The last is the crest's streak.
LINES = [(sign * at, colour, thick, 1.08, 3) for sign in (1, -1) for at, colour, thick in ((30, dragon.HOT, .085), (76, dragon.HOT, .085), (122, dragon.GOLD, .10))] + [(0, dragon.GOLD, .07, 1.85, 4)]
STIFF = 5  # metres; a triangle longer than this can't follow a bend

bpy.ops.wm.read_factory_settings(use_empty=True)
curve, along = dragon.resample(dragon.catmull([(x, 0, z) for x, z in COIL]), .5); length = float(along[-1])
made = dragon.dragon('dragon', bpy.context.scene.collection, dragon.materials(), [(-length * i / 8, 0, 0) for i in range(9)], R=2.35, k=3.7, bright=1., head_dir=(1, 0, 0), head_up=(0, 0, 1),
                     pose=dict(jaw=20, eye='open', look=(.1, 0, 0), wind=(-1, 0, .12), whisker=WHISKERS), legs=((.13, 1.), (.5, -.7)))
parts = {'shell': [], 'neon': []}
for o in made['objects']:
    if o.name in KEEP: o.modifiers.new('slim', 'DECIMATE').ratio = KEEP[o.name]
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m.calc_loop_triangles(); n = len(m.vertices)
    at, normal, tint, corner = np.empty(n * 3), np.empty(n * 3), np.empty(n * 4), np.empty(len(m.loop_triangles) * 3, 'i')
    m.vertices.foreach_get('co', at); m.vertex_normals.foreach_get('vector', normal); m.attributes['tint'].data.foreach_get('color', tint); m.loop_triangles.foreach_get('vertices', corner)
    at, normal, tint = at.reshape(-1, 3)[corner], normal.reshape(-1, 3)[corner], tint.reshape(-1, 4)[corner, :3]
    bends = np.repeat(np.ptp(at[:, 0].reshape(-1, 3), axis=1) < STIFF, 3); at, normal, tint = at[bends], normal[bends], tint[bends]
    shell = 'body' in o.name or 'head' in o.name
    if o.name == 'dragon tubes':  # the plain red rows of scales lie between the hot ones
        rows = np.repeat(~np.all(np.isclose((tint / np.maximum(tint[:, :1], 1e-6)).reshape(-1, 3, 3), dragon.RED, atol=.004), axis=(1, 2)), 3); at, normal, tint = at[rows], normal[rows], tint[rows]
    crest, claw = (tint[:, 1] > .2 * tint[:, 0]) & (at[:, 2] > .4), tint[:, 1] > .7 * tint[:, 0]
    kind = np.where((at[:, 0] > -2) | (at[:, 0] < 2 - length), 0, np.where(claw, 5, np.where(crest, 2, 1)))
    parts['shell' if shell else 'neon'].append(dict(position=at, normal=normal, tint=tint, kind=kind)); print(o.name, len(at) // 3, 'triangles,', int((~bends).sum()) // 3, 'too stiff')
for degrees, colour, thick, away, part in LINES:
    sides, ring = 6, np.arange(3, len(made['P']) - 3, 3); turn, lean = np.arange(sides) * 2 * np.pi / sides, np.radians(degrees)
    out, r = np.array((0, np.sin(lean), np.cos(lean))), made['r'][ring]; across = np.cross((1, 0, 0), out)
    normals = np.cos(turn)[:, None] * out + np.sin(turn)[:, None] * across
    P = made['P'][ring][:, None] + (r * away)[:, None, None] * out + (thick * (.35 + .65 * r / 2.35))[:, None, None] * normals
    quads = np.array([((i, q), (i + 1, q), (i + 1, (q + 1) % sides), (i, q), (i + 1, (q + 1) % sides), (i, (q + 1) % sides)) for i in range(len(ring) - 1) for q in range(sides)]).reshape(-1, 2)
    parts['neon'].append(dict(position=P[quads[:, 0], quads[:, 1]], normal=normals[quads[:, 1]], tint=np.tile(np.array(colour) * 3.8, (len(quads), 1)), kind=np.full(len(quads), part)))
g, extras = city.Glb(), dict(length=round(length, 3), coil=[[round(float(p[0]), 3), round(float(p[2]), 3)] for p in curve[::2]])
for name, some in parts.items():
    m = city.join(some); up = np.stack([m['normal'][:, 0], m['normal'][:, 2], -m['normal'][:, 1]], 1)
    g.mesh(name, m['position'], name, group=m['kind'], extras=extras, NORMAL=(up, 'i1'), _TINT=(np.concatenate([m['tint'] / 8, np.zeros((len(up), 1))], 1), 'u2'))
g.save(os.path.join(city.OUT, 'dragon.glb'), 'scripts/nocturne-dragon.py')
