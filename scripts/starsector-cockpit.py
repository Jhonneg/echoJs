"""Build SC01: Starsector's cockpit hull as a glTF model with contact shading in its vertex colours.

The cockpit is drawn by cockpit.ts in "frame space": a point (x, y) of the screen at depth d sits at
(x d, y d, -d), and hullVertex stretches x to the screen's aspect. This script reads cockpit.ts's
drawing calls (airframe's recorder) and rebuilds every unlit one:
- plain plates gain a 45 degree chamfer ring, set back from their face, inside their outline;
- walls, beams, stripes and rocker bodies are kept exactly;
- details are added on surfaces: bolts on the struts and the joint collars.
Lights and glass (lamp != 0) are left out: they stay in code (airframeLights) and draw with the hull.

Checks, both against cockpit.ts's own triangles:
- footprint: every new vertex lies on screen inside the old cockpit, so the view never shrinks;
- lights: each light and glass triangle is as visible from the pilot's eye as before.

Preview at three aspects (Workbench, vertex colour, form only: the app's shader is not reproduced):
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/starsector-cockpit.py -- --preview /tmp/sc01
Bake and export from the repo:
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/starsector-cockpit.py -- --out public/models/starsector
"""
import json
import subprocess
import sys
from math import cos, pi, radians, sin, tan
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(globals().get('SC_ROOT') or Path(__file__).resolve().parents[1])
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = Path(ARGS[ARGS.index('--out') + 1]) if '--out' in ARGS else None
PREVIEW = Path(ARGS[ARGS.index('--preview') + 1]) if '--preview' in ARGS else None
EVIDENCE = ROOT / 'docs/evidence/starsector/sc01'

CONV = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # three (x,y,z) -> Blender (x,-z,y)
FOV = 58  # StarsectorScene.tsx
HALF = tan(radians(FOV) / 2)
BAKE_ASPECT = 1.6  # contact shading is baked with the hull stretched for a 16:10 screen
SPLIT = float(ARGS[ARGS.index('--split') + 1]) if '--split' in ARGS else .15  # longest baked edge, half-heights
CHAMFER = .006  # screen half-heights: about 2 px at 720 p
BOLT, STEEL, EDGE = 0x3d4a66, 0x26324e, 0x657895  # cockpit.ts steel and edge, and a bolt tone between

JS = """import { airframe } from './src/scenes/starsector/cockpit.ts'
const calls = []
const frame = airframe(call => calls.push(call))
console.log(JSON.stringify({ calls, positions: [...frame.positions], finishes: [...frame.finishes] }))"""


def source():
    run = subprocess.run(['node', '--input-type=module', '-e', JS], cwd=ROOT, capture_output=True, text=True, check=True)
    return json.loads(run.stdout)


def at(p, depth):
    """A screen point at a depth, in frame space (three.js axes, before the shader's stretch)."""
    return Vector((p[0] * depth, p[1] * depth, -depth))


def rgba(color):
    """cockpit.ts uses its hex colours as raw 0-1 values; keep them so in the model."""
    return ((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, 1.0)


class Hull:
    """Triangles in frame space with a colour per face."""

    def __init__(self):
        self.bm = bmesh.new()
        self.color = self.bm.loops.layers.float_color.new('Color')

    def tri(self, a, b, c, color):
        face = self.bm.faces.new([self.bm.verts.new(p) for p in (a, b, c)])
        for loop in face.loops:
            loop[self.color] = rgba(color)

    def fan(self, points, depth, color):
        """cockpit.ts plate(): a fan from the first point."""
        for i in range(2, len(points)):
            self.tri(at(points[0], depth), at(points[i - 1], depth), at(points[i], depth), color)

    def walls(self, a, z0, b, z1, color):
        """cockpit.ts walls(), triangle for triangle."""
        for i in range(len(a)):
            j = (i + 1) % len(a)
            self.tri(at(a[i], z0), at(a[j], z0), at(b[j], z1), color)
            self.tri(at(a[i], z0), at(b[j], z1), at(b[i], z1), color)

    def beam(self, start, end, z0, z1, width):
        """cockpit.ts beam(): four strips with a raised crown."""
        (x, y), (u, v) = start, end
        inv = width / ((u - x) ** 2 + (v - y) ** 2) ** .5

        def section(p, t):
            return (p[0] + (v - y) * inv * t, p[1] - (u - x) * inv * t)
        offsets, relief = [-1, -.86, -.46, .65, 1], [0, .03, .075, .075, 0]
        for i, color in enumerate((EDGE, STEEL, 0x10182d, 0x060817)):
            corners = []
            for k in (0, 1, 2, 2, 1, 3):
                j = i + (k % 2)
                end_depth = z0 if k < 2 else z1
                corners.append(at(section(start if k < 2 else end, offsets[j]), end_depth - relief[j]))
            self.tri(*corners[:3], color)
            self.tri(*corners[3:], color)

    def bolt(self, centre, depth, radius, rise, color=BOLT):
        """A six-sided dome facing the pilot: its base sits on the surface, its top `rise` nearer."""
        ring = [at((centre[0] + radius * cos(k * pi / 3), centre[1] + radius * sin(k * pi / 3)), depth) for k in range(6)]
        top = at(centre, depth - rise)
        for k in range(6):
            self.tri(ring[k], ring[(k + 1) % 6], top, color)


def inset(points, width):
    """The outline moved inwards by `width` (screen units), mitred and clamped."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
    turn = 1 if area > 0 else -1  # inward normal of a counter-clockwise edge is its left
    out = []
    n = len(points)
    for i in range(n):
        p, a, b = Vector(points[i]), Vector(points[i - 1]), Vector(points[(i + 1) % n])
        normals = []
        for e in (p - a, b - p):
            e.normalize()
            normals.append(Vector((-e.y, e.x)) * turn)
        m = normals[0] + normals[1]
        if m.length < 1e-6:
            m = normals[0]
        m.normalize()
        length = min(width / max(m.dot(normals[0]), 1e-3), 3 * width)
        out.append(tuple(p + m * length))
    return out


def chamfered(hull, points, depth, color):
    """A plate whose face keeps its depth and whose rim slopes back at 45 degrees to the old outline."""
    inner = inset(points, CHAMFER)
    back = depth + CHAMFER * depth  # 45 degrees in frame space
    hull.fan(inner, depth, color)
    for i in range(len(points)):
        j = (i + 1) % len(points)
        hull.tri(at(inner[i], depth), at(points[i], back), at(points[j], back), color)
        hull.tri(at(inner[i], depth), at(points[j], back), at(inner[j], depth), color)


def details(hull, calls):
    """Bolts along the three main struts on each side and around each joint collar's face."""
    for call in calls:
        if call['kind'] == 'beam' and call['width'] >= .04:
            (x, y), (u, v) = call['start'], call['end']
            inv = call['width'] / ((u - x) ** 2 + (v - y) ** 2) ** .5
            count = max(3, round(((u - x) ** 2 + (v - y) ** 2) ** .5 / .09))
            for k in range(count):
                t = (k + .5) / count
                # On the steel strip (offsets -0.86 to -0.46), whose relief rises from 0.03 to 0.075.
                px, py = x + (u - x) * t + (v - y) * inv * -.66, y + (v - y) * t - (u - x) * inv * -.66
                depth = call['z0'] + (call['z1'] - call['z0']) * t - .0525
                hull.bolt((px, py), depth, call['width'] * .13, .006)
        if call['kind'] == 'plate' and not call['part'] and call['lamp'] == 0 and len(call['points']) == 5 \
                and abs(call['depth'] - 1.09) < 1e-6:
            # Each joint collar's face: a bolt inside every corner.
            pts = [Vector(p) for p in call['points']]
            centre = sum(pts, Vector((0, 0))) / 5
            for p in pts:
                q = p.lerp(centre, .28)
                hull.bolt(tuple(q), 1.089, .0045, .004)


def build(calls):
    hull = Hull()
    for call in calls:
        if call['kind'] == 'beam':
            hull.beam(call['start'], call['end'], call['z0'], call['z1'], call['width'])
        elif call['kind'] == 'walls':
            hull.walls(call['a'], call['z0'], call['b'], call['z1'], call['color'])
        elif call['lamp'] == 0:
            if call['part']:
                hull.fan(call['points'], call['depth'], call['color'])
            else:
                chamfered(hull, call['points'], call['depth'], call['color'])
    details(hull, calls)
    return hull


# ---------------------------------------------------------------- checks against cockpit.ts

def triangles(data, keep):
    p, f = data['positions'], data['finishes']
    tris = []
    for v in range(0, len(f) // 4, 3):
        if keep(f[v * 4 + 3]):
            tris.append([Vector(p[(v + k) * 3:(v + k) * 3 + 3]) for k in range(3)])
    return tris


def tree(tris):
    verts = [v for t in tris for v in t]
    return BVHTree.FromPolygons(verts, [[3 * i, 3 * i + 1, 3 * i + 2] for i in range(len(tris))], epsilon=0.0)


def screen(v):
    return Vector((v.x / -v.z, v.y / -v.z, 0))


def footprint(bm, old):
    """Largest distance, in screen half-heights, from a new vertex to the old cockpit's screen area."""
    flat = tree([[screen(v) for v in t] for t in old])
    worst = 0.0
    for v in bm.verts:
        hit = flat.find_nearest(screen(v.co))
        worst = max(worst, hit[3] if hit[0] is not None else 1.0)
    return worst


EYES = [Vector((dx, dy, 0)) for dx, dy in ((0, 0), (-.02, 0), (.02, 0), (0, -.015), (0, .015))]


def visible(lights, blocker):
    """Share of sample points on the light triangles that each eye position sees past `blocker`."""
    seen = total = 0
    for a, b, c in lights:
        for u, v in ((1 / 3, 1 / 3), (.6, .2), (.2, .6), (.2, .2)):
            point = a + (b - a) * u + (c - a) * v
            for eye in EYES:
                ray = eye - point
                hit = blocker.ray_cast(point + ray.normalized() * 1e-4, ray.normalized(), ray.length - 2e-4)
                total += 1
                seen += hit[0] is None
    return round(seen / total, 4)


# ---------------------------------------------------------------- object, bake, preview, export

def to_object(hull, name, aspect):
    mesh = bpy.data.meshes.new(name)
    bmesh.ops.remove_doubles(hull.bm, verts=hull.bm.verts, dist=1e-7)
    bmesh.ops.dissolve_degenerate(hull.bm, dist=1e-7, edges=hull.bm.edges)
    hull.bm.to_mesh(mesh)
    mesh.validate()
    mesh.color_attributes.active_color = mesh.color_attributes['Color']
    mesh.color_attributes.render_color_index = mesh.color_attributes.active_color_index
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = CONV @ Matrix.Diagonal((HALF * aspect, HALF, 1, 1))  # as the app draws it
    return obj


def camera(scene, width, height):
    data = bpy.data.cameras.new('pilot')
    data.sensor_fit, data.angle_y, data.clip_start = 'VERTICAL', radians(FOV), .05
    cam = bpy.data.objects.new('pilot', data)
    scene.collection.objects.link(cam)
    cam.matrix_world = CONV  # at the origin, looking down three.js -Z
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = width, height


def preview(hull_data, folder):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    shading = scene.display.shading
    shading.light, shading.show_cavity = 'STUDIO', True
    choices = [i.identifier for i in shading.bl_rna.properties['color_type'].enum_items]
    shading.color_type = next(c for c in ('ATTRIBUTE', 'VERTEX') if c in choices)
    folder.mkdir(parents=True, exist_ok=True)
    for name, (w, h) in {'4x3': (960, 720), '16x10': (1152, 720), '21x9': (1680, 720)}.items():
        for obj in list(scene.objects):
            bpy.data.objects.remove(obj)
        hull = build(hull_data)
        to_object(hull, 'cockpit', w / h)
        camera(scene, w, h)
        scene.render.filepath = str(folder / f'preview-{name}.png')
        bpy.ops.render.render(write_still=True)


def bake(obj):
    """Contact shading into a point colour layer, then multiplied into the face colours."""
    scene = bpy.context.scene
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    # Edges longer than SPLIT screen half-heights carry too few vertices for shading to
    # vary across big panels: split them. (Mesh coordinates are frame space, three.js axes; the
    # object's matrix holds the stretch and the turn into Blender's axes.)
    def span(e):
        a, b = (v.co for v in e.verts)
        return ((a.x / -a.z - b.x / -b.z) * BAKE_ASPECT, a.y / -a.z - b.y / -b.z)
    for _ in range(6):
        long = [e for e in bm.edges if Vector(span(e)).length > SPLIT]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=False)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    # Triangulating split faces can repeat a triangle over the same three corners: keep one.
    bm.verts.index_update()
    seen, twins = set(), []
    for f in bm.faces:
        key = frozenset(v.index for v in f.verts)
        if key in seen:
            twins.append(f)
        seen.add(key)
    bmesh.ops.delete(bm, geom=twins, context='FACES_ONLY')
    bm.to_mesh(obj.data)
    bm.free()
    assert not obj.data.validate(), 'split hull is not a valid mesh'
    ao = obj.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT')
    obj.data.color_attributes.active_color = ao
    obj.data.materials.append(bpy.data.materials.new('cockpit'))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples, scene.cycles.device = 512, 'CPU'
    if scene.world is None:
        scene.world = bpy.data.worlds.new('cockpit')
    scene.world.light_settings.distance = .05
    scene.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type='AO')
    colors, shade = obj.data.color_attributes['Color'], obj.data.color_attributes['AO']
    # Sampling noise differs vertex to vertex and shows as blotchy triangles on wide panels:
    # average each vertex with its neighbours, twice.
    ao = [c.color[0] for c in shade.data]
    near = [[] for _ in ao]
    for e in obj.data.edges:
        a, b = e.vertices
        near[a].append(b)
        near[b].append(a)
    for _ in range(2):
        ao = [(ao[v] + sum(ao[n] for n in near[v]) / len(near[v])) / 2 if near[v] else ao[v] for v in range(len(ao))]
    for loop in obj.data.loops:
        k = .45 + .55 * ao[loop.vertex_index]
        c = colors.data[loop.index].color
        colors.data[loop.index].color = (c[0] * k, c[1] * k, c[2] * k, 1)
    obj.data.color_attributes.remove(shade)
    obj.data.color_attributes.active_color = obj.data.color_attributes['Color']


def export(obj, folder):
    # Frame space, unstretched (the app's shader stretches it), written into the vertices so the
    # file's positions are three.js frame coordinates with no node transform.
    obj.matrix_world = Matrix.Identity(4)
    obj.data.transform(CONV)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / 'cockpit.glb'
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True, export_apply=True,
                              export_normals=False, export_texcoords=False, export_vertex_color='ACTIVE',
                              export_all_vertex_colors=False, export_materials='NONE', export_yup=True,
                              export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
    return path.stat().st_size


def main():
    data = source()
    calls = data['calls']
    old_hull = triangles(data, lambda lamp: lamp == 0)
    lights = triangles(data, lambda lamp: lamp != 0)
    old_all = old_hull + lights
    hull = build(calls)
    report = {
        'footprint': round(footprint(hull.bm, old_all), 5),
        'lights visible': {'before': visible(lights, tree(old_hull))},
    }
    new_tris = [[v.co.copy() for v in f.verts] for f in hull.bm.faces]
    report['lights visible']['after'] = visible(lights, tree(new_tris))
    report['triangles'] = {'before': len(old_hull), 'after': len(new_tris)}
    print(json.dumps(report, indent=1))
    if PREVIEW:
        preview(calls, PREVIEW)
        return
    if not OUT:
        return
    for obj in list(bpy.context.scene.objects):
        bpy.data.objects.remove(obj)
    obj = to_object(hull, 'cockpit-hull', BAKE_ASPECT)
    bake(obj)
    report['triangles']['exported'] = len(obj.data.polygons)
    report['vertices exported'] = len(obj.data.vertices)
    report['bytes'] = export(obj, OUT)
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    (EVIDENCE / 'blender-report.json').write_text(json.dumps(report, indent=1) + '\n')
    print('cockpit exported', report['bytes'], 'bytes')


main()
