"""Build NB02: the right side of Nocturne's street as a baked glTF model.

The service stairs and landing, the freight door and its canopy, and the NOVA blade case with its
wall brackets. Lights stay in code (Street.tsx, NeonAds.tsx): this script fits unlit steel around
them, inside the footprint of the boxes it replaces, and checks from the camera that none is
hidden more than before.

Preview from the app camera (Workbench, no bake or export):
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-street.py -- --preview /tmp/street.png
Bake and export from the repo:
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-street.py -- --out public/models/nocturne

Everything is in three.js world metres (Y up): Street.tsx sits outside the stretched street group.
"""
import bpy
import json
import sys
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from mathutils import Matrix, Vector

ROOT = Path(globals().get('NB_ROOT') or Path(__file__).resolve().parents[1])
sys.path.insert(0, str(ROOT / 'scripts'))
from nocturne_blender import (CONV, Model, ao_material, bake, bvh, euler, select_only,  # noqa: E402
                              to_object, unwrap, visible_fraction)
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = Path(ARGS[ARGS.index('--out') + 1]) if '--out' in ARGS else None
PREVIEW = Path(ARGS[ARGS.index('--preview') + 1]) if '--preview' in ARGS else None

# Street.tsx palette, plus a lighter panel tone and a worn nosing for the new parts.
STEEL, DARK, TRIM, BLACK = 0x374968, 0x101729, 0x798caa, 0x070b14
PANEL, NOSING, BOLT = 0x18223a, 0x52648a, 0x4d5e7c
BX, BY, BZ = 3.75, 4.26, -1.77  # NOVA blade (NeonAds.tsx)
FOOT, LANDING, DECK, STEPS = -2.3, -5.96, 4.94, 21
RISE, RUN = (DECK - .3) / STEPS, (FOOT - LANDING) / STEPS
SLOPE = atan2(RISE, RUN)
STAIR = hypot(DECK - .3, FOOT - LANDING)
UP = Vector((0, sin(SLOPE), -cos(SLOPE)))  # along the stairs, foot to landing
WALL = 5.4  # inner face of the right-hand buildings: 3 m inside the 1.8x street group
CAMERA_PITCH, CAMERA_FOV = 0.261, 66


# ---------------------------------------------------------------- sections

def i_section(depth, width, flange=.012, web=.008):
    """(depth, width) outline of an I beam, centred."""
    d, w, t = depth / 2, width / 2, web / 2
    return [(-d, -w), (-d, w), (-d + flange, w), (-d + flange, t), (d - flange, t), (d - flange, w), (d, w), (d, -w),
            (d - flange, -w), (d - flange, -t), (-d + flange, -t), (-d + flange, -w)]


def c_section(depth, width, flange=.012, web=.012):
    """(depth, out) outline of a channel: the web at out = 0, flanges reaching out to `width`."""
    d = depth / 2
    return [(-d, 0), (d, 0), (d, width), (d - flange, width), (d - flange, web), (-d + flange, web), (-d + flange, width),
            (-d, width)]


def bar(m, section, centre, length, rotation, color):
    """Extrude a (local y, local z) section along local x, centred on `centre`, turned by `rotation`."""
    m.prism(section, -length / 2, length / 2, color, matrix=Matrix.Translation(centre) @ euler(rotation))


def underside(color, below=BLACK):
    return lambda center, normal: below if normal.y < -0.5 else color


# ---------------------------------------------------------------- the model

def build_freight(m):
    # Surround and its cap. Bolts only where the door, jambs and canopy leave the face visible.
    m.box((4.64, 1.74, -0.12), (0.49, 3.32, 2.47), STEEL, 0.01)
    m.box((4.62, 3.415, -0.12), (0.55, 0.03, 2.53), STEEL, 0.005)
    for z in (-1.28, 1.04):
        for y in (0.45, 1.25, 2.05, 2.85):
            m.rivet((4.395, y, z), (-1, 0, 0), 0.012, BOLT)
    # Channel jambs, web to the street.
    for z in (-1.08, 0.84):
        bar(m, [(0.105 - b, a) for a, b in c_section(0.15, 0.21)], (4.28, 1.56, z), 2.93, (0, 0, pi / 2), TRIM)
    # Two leaves with raised stiles and rails, a meeting astragal, kick plates and pull handles.
    m.box((4.375, 1.53, -0.12), (0.08, 2.83, 1.83), DARK, 0.004)
    for z0, z1 in ((-1.035, -0.12), (-0.12, 0.795)):
        zc, width = (z0 + z1) / 2, z1 - z0
        for z in (z0 + 0.035, z1 - 0.035):
            m.box((4.3275, 1.53, z), (0.015, 2.83, 0.07), PANEL, 0.003)
        for y in (0.15, 1.05, 2.91):
            m.box((4.3275, y, zc), (0.015, 0.07, width - 0.14), PANEL, 0.003)
        m.box((4.329, 0.33, zc), (0.01, 0.3, width - 0.16), STEEL, 0.002)
        grip = z1 - 0.13 if z1 < 0 else z0 + 0.13
        m.rod((4.295, 1.0, grip), (4.295, 1.42, grip), 0.012, TRIM, 8)
        for y in (1.04, 1.38):
            m.rod((4.295, y, grip), (4.335, y, grip), 0.008, TRIM, 6)
    m.box((4.316, 1.53, -0.12), (0.012, 2.8, 0.05), STEEL, 0.002)
    # Louvre in the left leaf: the old blades in a frame.
    for i in range(9):
        m.box((4.27, 1.25 + i * 0.1, -0.48), (0.08, 0.055, 0.64), STEEL, 0.006, (0, 0, 0.41))
    for y in (1.17, 2.13):
        m.box((4.3175, y, -0.48), (0.035, 0.04, 0.72), PANEL, 0.003)
    for z in (-0.82, -0.14):
        m.box((4.3175, 1.65, z), (0.035, 1.0, 0.04), PANEL, 0.003)
    # Canopy: a hood bolted to the surround, open underneath, with the amber lamp under a cap.
    m.box((4.10, 3.29, 0.09), (0.62, 0.02, 2.17), underside(STEEL), 0.003, (0, 0, 0.05))
    m.box((3.81, 3.205, 0.09), (0.02, 0.21, 2.19), STEEL, 0.003)
    m.box((3.83, 3.31, 0.09), (0.06, 0.015, 2.19), TRIM, 0.003)
    for z in (-0.9875, 1.1675):
        m.box((4.10, 3.205, z), (0.60, 0.21, 0.015), underside(STEEL), 0.002)
    m.box((4.04, 3.135, 0.09), (0.19, 0.03, 1.85), BLACK, 0.003)


def build_blade(m):
    # Case: a shell with a raised rim around the sign face, bolted, with caps top and bottom.
    m.box((BX, BY, -1.78), (0.85, 3.54, 0.27), DARK, 0.012)
    for x in (3.36, 4.14):
        m.box((x, BY, -1.63), (0.07, 3.54, 0.03), PANEL, 0.004)
        for k in range(8):
            m.rivet((x, 2.72 + k * 0.445, -1.615), (0, 0, 1), 0.011, BOLT)
    for y in (2.5275, 5.9925):
        m.box((BX, y, -1.63), (0.71, 0.075, 0.03), PANEL, 0.004)
    for y in (2.475, 6.045):
        m.box((BX, y, -1.775), (0.88, 0.03, 0.33), STEEL, 0.004)
    # Feed: a junction box under the case and conduit to the wall.
    m.rod((3.95, 2.46, -1.78), (3.95, 2.40, -1.78), 0.02, STEEL, 8)
    m.box((3.95, 2.30, -1.78), (0.16, 0.2, 0.12), STEEL, 0.008)
    m.rod((4.03, 2.25, -1.78), (5.36, 2.25, -1.78), 0.016, STEEL, 8)
    m.rod((5.36, 2.25, -1.78), (5.36, 0.30, -1.78), 0.016, STEEL, 8)
    for y in (0.8, 1.6):
        m.box((5.38, y, -1.78), (0.03, 0.04, 0.05), BOLT)
    # Cantilevers: I-beam arms from the case to bolted wall plates, each with a knee strut.
    for y in (2.86, 5.51):
        bar(m, i_section(0.13, 0.12), (4.7775, y, BZ), 1.205, (0, 0, 0), STEEL)
        m.box((4.1825, y, -1.78), (0.015, 0.2, 0.27), STEEL, 0.002)
        m.box((5.39, y - 0.05, BZ), (0.02, 0.36, 0.26), STEEL, 0.003)
        for dy in (-0.17, 0.07):
            for dz in (-0.09, 0.09):
                m.rivet((5.38, y + dy, BZ + dz), (-1, 0, 0), 0.011, BOLT)
        m.rod((5.375, y - 0.5, BZ), (4.62, y - 0.068, BZ), 0.02, STEEL, 8)


def build_stairs(m):
    for i in range(STEPS):
        z, y = FOOT - (i + .5) * RUN, .3 + (i + 1) * RISE
        m.box((4.5425, y - .0125, z), (.911, .025, RUN + .04), STEEL, 0.003)
        m.box((4.5425, y - .03, z + (RUN + .04) / 2 - .01), (.911, .06, .02), NOSING, 0.003)
        m.box((4.5425, y - .0125 - RISE / 2, z + RUN / 2), (.911, RISE - .025, .012), DARK)
        if i % 4 == 0:
            m.box((4.11, y + .33, z), (.05, 1.12, .05), STEEL, 0.004)
    # Channel stringers. The street side keeps its web flush for the step lamps.
    line = Vector((0, (DECK + .3) / 2 - .06, (FOOT + LANDING) / 2))
    bar(m, [(a, 4.075 + b) for a, b in c_section(0.27, 0.07)], line, STAIR, (SLOPE, pi / 2, 0), STEEL)
    bar(m, [(a, 5.01 - b) for a, b in c_section(0.27, 0.07)], line, STAIR, (SLOPE, pi / 2, 0), STEEL)
    # Handrail and mid rail on the old lines (raised 1 m and 0.5 m), meeting the landing guard.
    for rise, radius, color in ((1.0, 0.025, TRIM), (0.5, 0.016, STEEL)):
        middle = Vector((4.11, (DECK + .3) / 2 + rise, (FOOT + LANDING) / 2))
        m.rod(middle - UP * STAIR / 2, middle + UP * STAIR / 2, radius, color, 10)
    m.box((4.5425, .31, FOOT + .03), (1.0, .02, .28), STEEL, 0.003)
    for x in (4.14, 4.94):
        for dz in (-0.07, 0.09):
            m.rivet((x, .32, FOOT + .03 + dz), (0, 1, 0), 0.012, BOLT)


def build_landing(m):
    # Plate over the bridge girder's end, an edge angle, and the channel beams that carry it.
    m.box((4.67, 4.9625, -6.49), (1.29, .025, 1.08), STEEL, 0.004)
    m.box((4.035, 4.935, -6.49), (.02, .08, 1.08), STEEL, 0.002)
    bar(m, [(a, -5.95 - b) for a, b in c_section(0.25, 0.08)], (4.67, 4.825, 0), 1.29, (0, 0, 0), STEEL)
    bar(m, [(a, 5.312 - b) for a, b in c_section(0.25, 0.08)], (0, 4.825, -6.49), 1.08, (0, pi / 2, 0), STEEL)
    for x in (4.35, 4.65):
        m.box((x, 4.88, -6.13), (.05, .14, .34), STEEL)  # joists back to the girder
    m.box((5.05, 4.88, -6.49), (.05, .14, 1.08), STEEL)
    m.box((5.37, 4.85, -6.49), (.06, .2, 1.0), STEEL, 0.003)  # ledger on the wall
    for z in (-6.85, -6.13):
        m.rivet((5.34, 4.85, z), (-1, 0, 0), 0.012, BOLT)
    # Guard: a post and two rails running into the stair rails.
    m.box((4.11, 5.47, -6.99), (.05, 1.0, .05), STEEL, 0.004)
    m.rod((4.11, 5.94, -7.0), (4.11, 5.94, -5.963), 0.025, TRIM, 10)
    m.rod((4.11, 5.44, -7.0), (4.11, 5.44, -5.963), 0.016, STEEL, 10)
    # Wide-flange column on a bolted base plate, a cap plate, and the knee brace to the wall.
    bar(m, [(b, a) for a, b in i_section(0.27, 0.23, 0.014, 0.01)], (4.13, 2.51, -6.21), 4.42, (0, 0, pi / 2), STEEL)
    m.box((4.13, .3125, -6.21), (.27, .025, .37), STEEL, 0.003)
    for dx in (-0.1, 0.1):
        for dz in (-0.15, 0.15):
            m.rivet((4.13 + dx, .325, -6.21 + dz), (0, 1, 0), 0.013, BOLT)
    m.box((4.13, 4.69, -6.21), (.27, .02, .33), STEEL, 0.002)
    bar(m, i_section(0.15, 0.12), (4.63, 4.12, -6.21), 1.52, (0, 0, .8), STEEL)


def build():
    m = Model('street-right-structure')
    build_freight(m)
    build_blade(m)
    build_stairs(m)
    build_landing(m)
    return m


# ---------------------------------------------------------------- guides from Street.tsx

def old_parts():
    """The right-side boxes this model replaces, as (centre, size, rotation)."""
    parts = [((4.64, 1.74, -0.12), (0.49, 3.32, 2.47), None), ((4.37, 1.53, -0.12), (0.09, 2.83, 1.83), None),
             ((4.18, 3.21, 0.09), (0.76, 0.18, 2.17), None), ((BX, BY, BZ), (0.85, 3.54, 0.29), None)]
    parts += [((4.74, y, BZ), (1.22, .13, .15), None) for y in (2.86, 5.51)]
    parts += [((4.28, 1.56, z), (0.21, 2.93, 0.15), None) for z in (-1.08, 0.84)]
    parts += [((4.27, 1.25 + i * 0.1, -0.48), (0.08, 0.055, 0.64), (0, 0, 0.41)) for i in range(9)]
    for i in range(STEPS):
        z, y = FOOT - (i + .5) * RUN, .3 + (i + 1) * RISE
        parts += [((4.55, y - .04, z), (.92, .08, RUN + .07), None), ((4.55, y - RISE / 2, z + RUN / 2), (.9, RISE, .04), None)]
        if i % 4 == 0:
            parts.append(((4.1, y + .34, z), (.06, 1.14, .06), None))
    for offset in (-.06, .5, 1):
        parts.append(((4.1, (DECK + .3) / 2 + offset, (FOOT + LANDING) / 2), (.09, .27 if offset < 0 else .065, STAIR),
                      (SLOPE, 0, 0)))
    parts += [((4.67, DECK - .12, -6.16), (1.29, .24, .42), None), ((4.67, DECK - .015, -6.69), (1.29, .03, .68), None),
              ((5.06, DECK - .12, -6.7), (.42, .24, .68), None), ((4.1, DECK + .48, -6.99), (.08, 1.04, .08), None),
              ((4.1, DECK + 1, -6.48), (.08, .065, 1.1), None), ((4.1, DECK + .5, -6.48), (.08, .065, 1.1), None),
              ((4.13, 2.51, -6.21), (.23, 4.42, .27), None), ((4.63, 4.12, -6.21), (1.52, .15, .22), (0, 0, .8))]
    return parts


def lamps():
    """Code-driven lights on and around the right side, grouped for the visibility check."""
    steps = []
    for i in range(0, STEPS, 4):
        z, y = FOOT - (i + .5) * RUN, .3 + (i + 1) * RISE
        steps.append(((4.055, y - .07, z), (.04, .06, .11), None))
    pavement = [((4.04, .245, 1.34 - i * .72), (.068, .078, .61), None) for i in range(40) if -7.5 < 1.34 - i * .72 < 1.5]
    pavement += [((4.075, .17, z), (.03, .038, .66), None) for z in (1, -3.56)] + [((4.37, .38, -5.7), (.058, .075, 1.4), None)]
    return {
        'stair lamps': steps,
        'door lamp': [((4.04, 3.08, 0.09), (0.15, 0.077, 1.75), None)],
        'NOVA face': [((BX, BY, BZ + .163), (.71, 3.39, .025), None), ((BX, BY, BZ + .21), (.65, 2.33, .002), None)],
        'NOVA strips': [((BX - .44, BY, BZ + .02), (.032, 3.47, .13), None)]
                       + [((BX, BY - 1.32 + i * .29, BZ + .19), (.54, .078, .023), (0, 0, .75)) for i in (0, 9)],
        'pavement lamps': pavement,
    }


def context():
    """Neighbours that shade the model: the building face, the raised pavement and the NB01 girder."""
    return [((WALL + .3, 6, -10), (.6, 12, 28), None), ((4.72, .15, -10), (1.26, .3, 28), None),
            ((0, 4.77, -6.625), (9.7, .36, .65), None)]


def matrix(at, size, rotation):
    return Matrix.Translation(at) @ (euler(rotation) if rotation else Matrix()) @ Matrix.Diagonal((*size, 1))


def boxes(name, parts, color):
    m = Model(name)
    for at, size, rotation in parts:
        m.box(at, size, color, 0.0, rotation)
    return m


# ---------------------------------------------------------------- Blender

def app_camera(scene, width, height):
    data = bpy.data.cameras.new('nb02-app-camera')
    data.sensor_fit, data.angle_y = 'VERTICAL', CAMERA_FOV * pi / 180
    camera = bpy.data.objects.new('nb02-app-camera', data)
    scene.collection.objects.link(camera)
    # Blender cameras look down local -Z with +Y up, as three.js cameras do.
    camera.matrix_world = CONV @ Matrix.Translation((0, 1.2, 5)) @ euler((CAMERA_PITCH, 0, 0))
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = width, height
    return camera


def preview(scene, path):
    """Workbench frames from the app camera: the whole view and the right-hand detail crop."""
    scene.render.engine = 'BLENDER_WORKBENCH'
    shading = scene.display.shading
    shading.light = 'STUDIO'
    choices = [i.identifier for i in shading.bl_rna.properties['color_type'].enum_items]
    shading.color_type = next(c for c in ('VERTEX', 'ATTRIBUTE') if c in choices)
    shading.show_cavity = True
    scene.render.film_transparent = False
    scene.world.color = (0.02, 0.025, 0.05)
    app_camera(scene, 2304, 1440)
    scene.render.use_border = True
    scene.render.use_crop_to_border = True
    scene.render.border_min_x, scene.render.border_max_x = 1400 / 2304, 1.0
    scene.render.border_min_y, scene.render.border_max_y = 1 - 1400 / 1440, 1 - 160 / 1440
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def main():
    scene = bpy.context.scene
    for obj in list(scene.objects):
        bpy.data.objects.remove(obj)
    if scene.world is None:
        scene.world = bpy.data.worlds.new('NB02')
    models = bpy.data.collections.new('nb02-models')
    guides = bpy.data.collections.new('nb02-guides')
    scene.collection.children.link(models)
    scene.collection.children.link(guides)

    structure = to_object(build(), models)
    groups = lamps()
    lamp_object = to_object(boxes('guide-lamps', [p for parts in groups.values() for p in parts], 0xff3070), guides)
    neighbours = to_object(boxes('guide-context', context(), 0x2a3040), guides)
    old = to_object(boxes('guide-old-structure', old_parts(), 0x806020), guides)
    old.hide_render = True
    bpy.context.view_layer.update()

    cameras = [Vector((x, 1.2 + y, 5)) for x, y in ((0, 0), (-0.4, 0), (0.4, 0), (0, -0.21), (0, 0.21))]
    before, after = bvh([old, neighbours]), bvh([structure, neighbours])
    report = {'visibility': {}, 'meshes': {}}
    for name, parts in groups.items():
        boxes_at = [matrix(*p) for p in parts]
        report['visibility'][name] = {'before': visible_fraction(boxes_at, before, cameras),
                                      'after': visible_fraction(boxes_at, after, cameras)}
    report['meshes'][structure.name] = {'vertices': len(structure.data.vertices),
                                        'triangles': sum(len(p.vertices) - 2 for p in structure.data.polygons)}
    print(json.dumps(report, indent=1))

    if PREVIEW:
        preview(scene, PREVIEW)
        return report
    if not OUT:
        return report
    bpy.data.objects.remove(old)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 128
    scene.cycles.device = 'CPU'
    image = bpy.data.images.new('street-right-ao', 1024, 1024, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    structure.data.materials.append(ao_material('street-right', image, 0.46, 0.29))
    unwrap([structure])
    bake([structure], image, 0.3, [neighbours, lamp_object])
    OUT.mkdir(parents=True, exist_ok=True)
    select_only([structure])
    bpy.ops.export_scene.gltf(filepath=str(OUT / 'street-right.glb'), export_format='GLB', use_selection=True,
                              export_apply=True, export_texcoords=True, export_normals=True,
                              export_vertex_color='MATERIAL', export_image_format='JPEG', export_jpeg_quality=72,
                              export_yup=True, export_materials='EXPORT', export_animations=False,
                              export_cameras=False, export_lights=False, export_extras=False)
    report['bytes'] = (OUT / 'street-right.glb').stat().st_size
    evidence = ROOT / 'docs/evidence/nocturne/nb02'
    evidence.mkdir(parents=True, exist_ok=True)
    (evidence / 'blender-report.json').write_text(json.dumps(report, indent=1) + '\n')
    image.filepath_raw = str(evidence / 'ao-street.jpg')
    image.file_format = 'JPEG'
    image.save(quality=88)
    print('NB02 exported', report['bytes'], 'bytes')
    return report


main()
