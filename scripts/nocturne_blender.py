"""Shared Blender helpers for Nocturne's baked models (NB01 crossing, NB02-NB05 street).

Geometry is authored in three.js coordinates (metres, Y up) with a colour per face and converted on
output. Runs inside Blender: imported by scripts/nocturne-*.py.
"""
import bpy
import bmesh
import json
from math import cos, pi, sin, radians
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

CONV = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # three (x,y,z) -> Blender (x,-z,y)
STEEL, RIVET = 0x343e46, 0x3e4a55


def linear(color):
    """three.js hex colours are sRGB; vertex colours and glTF factors are linear."""
    c = [((color >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def three_matrix(values):
    """A column-major three.js Matrix4 as a mathutils Matrix."""
    return Matrix([values[i::4] for i in range(4)])


def euler(rotation):
    return Euler(rotation, 'ZYX').to_matrix().to_4x4()  # three.js 'XYZ' order


class Model:
    """One exported mesh, accumulated in three.js coordinates with a colour per face."""

    def __init__(self, name):
        self.name, self.bm = name, bmesh.new()
        self.color = self.bm.loops.layers.float_color.new('Color')

    def add(self, part, matrix=None, color=STEEL):
        if matrix is not None:
            bmesh.ops.transform(part, matrix=matrix, verts=part.verts)
        part.normal_update()
        mapped = {v: self.bm.verts.new(v.co) for v in part.verts}
        for face in part.faces:
            new = self.bm.faces.new([mapped[v] for v in face.verts])
            new.smooth = True
            tint = linear(color(face.calc_center_median(), face.normal) if callable(color) else color)
            for loop in new.loops:
                loop[self.color] = tint
        part.free()

    def box(self, at, size, color, bevel=0.0, rotation=None, segments=1):
        part = bmesh.new()
        bmesh.ops.create_cube(part, size=1.0)
        bmesh.ops.scale(part, vec=size, verts=part.verts)
        if bevel:
            bmesh.ops.bevel(part, geom=part.edges[:], offset=bevel, segments=segments, profile=0.5,
                            affect='EDGES', clamp_overlap=True)
        self.add(part, Matrix.Translation(at) @ (euler(rotation) if rotation else Matrix()), color)

    def rod(self, a, b, radius, color, segments=12, end_radius=None, caps=True):
        a, b = Vector(a), Vector(b)
        part = bmesh.new()
        bmesh.ops.create_cone(part, cap_ends=caps, cap_tris=False, segments=segments, radius1=radius,
                              radius2=end_radius or radius, depth=(b - a).length)
        turn = Vector((0, 0, 1)).rotation_difference((b - a).normalized()).to_matrix().to_4x4()
        self.add(part, Matrix.Translation((a + b) / 2) @ turn, color)

    def prism(self, section, x0, x1, color, bevel=0.0, matrix=None):
        """Extrude a (y, z) outline along x, then place it with matrix."""
        part = bmesh.new()
        face = part.faces.new([part.verts.new((x0, y, z)) for y, z in section])
        moved = bmesh.ops.extrude_face_region(part, geom=[face])['geom']
        bmesh.ops.translate(part, vec=(x1 - x0, 0, 0), verts=[v for v in moved if isinstance(v, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(part, faces=part.faces)
        if bevel:
            bmesh.ops.bevel(part, geom=part.edges[:], offset=bevel, segments=1, affect='EDGES', clamp_overlap=True)
        self.add(part, matrix, color)

    def plate(self, outline, z0, z1, color, bevel=0.0):
        """Extrude an (x, y) outline along z."""
        part = bmesh.new()
        face = part.faces.new([part.verts.new((x, y, z0)) for x, y in outline])
        moved = bmesh.ops.extrude_face_region(part, geom=[face])['geom']
        bmesh.ops.translate(part, vec=(0, 0, z1 - z0), verts=[v for v in moved if isinstance(v, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(part, faces=part.faces)
        if bevel:
            bmesh.ops.bevel(part, geom=part.edges[:], offset=bevel, segments=1, affect='EDGES', clamp_overlap=True)
        self.add(part, None, color)

    def rivet(self, at, normal, radius=0.011, color=RIVET):
        """A six-sided dome without a base: seven vertices, six triangles."""
        part = bmesh.new()
        ring = [part.verts.new((radius * cos(i * radians(60)), radius * sin(i * radians(60)), 0)) for i in range(6)]
        top = part.verts.new((0, 0, radius * 0.55))
        for i in range(6):
            part.faces.new((ring[i], ring[(i + 1) % 6], top))
        turn = Vector((0, 0, 1)).rotation_difference(Vector(normal)).to_matrix().to_4x4()
        self.add(part, Matrix.Translation(at) @ turn, color)

    def loft(self, rings, color, cap_start=True, cap_end=True):
        """Join closed rings of equal length, in order."""
        part = bmesh.new()
        verts = [[part.verts.new(p) for p in ring] for ring in rings]
        n = len(rings[0])
        for a, b in zip(verts, verts[1:]):
            for i in range(n):
                part.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        if cap_start:
            part.faces.new(verts[0])
        if cap_end:
            part.faces.new(verts[-1])
        bmesh.ops.recalc_face_normals(part, faces=part.faces)
        self.add(part, None, color)


def box_matrix(at, size, rz=0.0):
    return Matrix.Translation(at) @ euler((0, 0, rz)) @ Matrix.Diagonal((*size, 1))


def unit_box():
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    return bm


def to_object(model, collection, matrix=None):
    mesh = bpy.data.meshes.new(model.name)
    bmesh.ops.transform(model.bm, matrix=CONV, verts=model.bm.verts)
    model.bm.to_mesh(mesh)
    model.bm.free()
    # Chamfers stay smooth and read as rounded edges; area-weighted normals keep large faces flat
    # without splitting vertices on export.
    mesh.set_sharp_from_angle(angle=radians(60))
    obj = bpy.data.objects.new(model.name, mesh)
    collection.objects.link(obj)
    weights = obj.modifiers.new('weighted normals', 'WEIGHTED_NORMAL')
    weights.mode, weights.weight, weights.keep_sharp = 'FACE_AREA', 100, True
    # Apply into the mesh so linked copies (the three cars) share one exported mesh.
    depsgraph = bpy.context.evaluated_depsgraph_get()
    applied = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), preserve_all_data_layers=True, depsgraph=depsgraph)
    obj.modifiers.clear()
    obj.data = applied
    bpy.data.meshes.remove(mesh)
    applied.name = model.name
    if matrix is not None:
        obj.matrix_world = CONV @ matrix @ CONV.inverted()
    return obj


def boxes_object(name, matrices, collection, color=(1, .1, .3, 1)):
    bm = bmesh.new()
    for matrix in matrices:
        part = unit_box()
        bmesh.ops.transform(part, matrix=CONV @ matrix, verts=part.verts)
        mapped = {v: bm.verts.new(v.co) for v in part.verts}
        for face in part.faces:
            bm.faces.new([mapped[v] for v in face.verts])
        part.free()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.color = color
    collection.objects.link(obj)
    return obj


def bvh(objects):
    """World-space BVH over the given mesh objects (Blender coordinates)."""
    verts, polys = [], []
    for obj in objects:
        base = len(verts)
        verts += [obj.matrix_world @ v.co for v in obj.data.vertices]
        polys += [[base + i for i in p.vertices] for p in obj.data.polygons]
    return BVHTree.FromPolygons(verts, polys, epsilon=0.0)


def visible_fraction(boxes, blockers, cameras, steps=4):
    """Share of front-facing sample points on each box that each camera position can see."""
    hidden = seen = 0
    for matrix in boxes:
        world = CONV @ matrix
        for axis in range(3):
            for sign in (-1, 1):
                normal = (world.to_3x3() @ Vector([sign if i == axis else 0 for i in range(3)])).normalized()
                others = [i for i in range(3) if i != axis]
                for a in range(steps):
                    for b in range(steps):
                        local = [0.0, 0.0, 0.0]
                        local[axis] = 0.5 * sign
                        local[others[0]] = (a + 0.5) / steps - 0.5
                        local[others[1]] = (b + 0.5) / steps - 0.5
                        point = world @ Vector(local)
                        for camera in cameras:
                            eye = CONV @ camera
                            if normal.dot(eye - point) <= 0:
                                continue
                            direction = (point - eye)
                            hit = blockers.ray_cast(eye, direction.normalized(), direction.length - 0.004)
                            seen += 1
                            hidden += hit[0] is not None
    return round(1 - hidden / seen, 4) if seen else None


def ao_material(name, image, roughness, metalness):
    group = bpy.data.node_groups.get('glTF Material Output')
    if group is None:
        group = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        group.interface.new_socket(name='Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True  # exported as single-sided
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metalness
    color = nodes.new('ShaderNodeVertexColor')
    color.layer_name = 'Color'
    links.new(color.outputs['Color'], bsdf.inputs['Base Color'])
    if image is not None:
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = image
        split = nodes.new('ShaderNodeSeparateColor')
        settings = nodes.new('ShaderNodeGroup')
        settings.node_tree = group
        links.new(tex.outputs['Color'], split.inputs['Color'])
        links.new(split.outputs['Red'], settings.inputs['Occlusion'])
        nodes.active = tex
    return mat


def select_only(objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def unwrap(objects):
    select_only(objects)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=radians(60), island_margin=0.004, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')


def bake(objects, image, distance, occluders):
    """Bake contact shading; only the given occluders are visible to the rays."""
    bpy.context.scene.world.light_settings.distance = distance
    for obj in bpy.context.scene.objects:
        obj.hide_render = obj not in objects and obj not in occluders
    select_only(objects)
    for obj in objects:
        node = obj.active_material.node_tree.nodes.active
        assert node.type == 'TEX_IMAGE' and node.image == image
    bpy.ops.object.bake(type='AO', margin=6, margin_type='EXTEND', use_clear=True)
    image.pack()


def to_object_copy(source, collection, matrix, name):
    obj = bpy.data.objects.new(name, source.data)
    collection.objects.link(obj)
    obj.matrix_world = CONV @ matrix @ CONV.inverted()
    return obj


# ---------------------------------------------------------------- sections and guides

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


def part_matrix(at, size, rotation):
    return Matrix.Translation(at) @ (euler(rotation) if rotation else Matrix()) @ Matrix.Diagonal((*size, 1))


def boxes(name, parts, color):
    """A Model of plain boxes given as (centre, size, rotation)."""
    m = Model(name)
    for at, size, rotation in parts:
        m.box(at, size, color, 0.0, rotation)
    return m


# ---------------------------------------------------------------- street pilots: preview, check, bake, export

CAMERA_PITCH, CAMERA_FOV = 0.261, 66  # skyline.ts CITY_VIEW
CAMERAS = [Vector((x, 1.2 + y, 5)) for x, y in ((0, 0), (-0.4, 0), (0.4, 0), (0, -0.21), (0, 0.21))]


def app_camera(scene, width, height):
    data = bpy.data.cameras.new('app-camera')
    data.sensor_fit, data.angle_y = 'VERTICAL', CAMERA_FOV * pi / 180
    camera = bpy.data.objects.new('app-camera', data)
    scene.collection.objects.link(camera)
    # Blender cameras look down local -Z with +Y up, as three.js cameras do.
    camera.matrix_world = CONV @ Matrix.Translation((0, 1.2, 5)) @ euler((CAMERA_PITCH, 0, 0))
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = width, height
    return camera


def preview(scene, path, crop):
    """A Workbench frame from the app camera, cropped to (x, y, width, height) of a 2304x1440 view."""
    scene.render.engine = 'BLENDER_WORKBENCH'
    shading = scene.display.shading
    shading.light = 'STUDIO'
    choices = [i.identifier for i in shading.bl_rna.properties['color_type'].enum_items]
    shading.color_type = next(c for c in ('VERTEX', 'ATTRIBUTE') if c in choices)
    shading.show_cavity = True
    scene.render.film_transparent = False
    scene.world.color = (0.02, 0.025, 0.05)
    app_camera(scene, 2304, 1440)
    x, y, width, height = crop
    scene.render.use_border = True
    scene.render.use_crop_to_border = True
    scene.render.border_min_x, scene.render.border_max_x = x / 2304, (x + width) / 2304
    scene.render.border_min_y, scene.render.border_max_y = 1 - (y + height) / 1440, 1 - y / 1440
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def publish(file, model, old_parts, lamp_groups, context_parts, evidence, ao_name, out=None, preview_path=None, crop=None,
            extra=None, steps=None, ao_size=1024, copies=None):
    """Check light visibility against the old boxes, then preview, or bake and export `file`.glb.

    The baked object is `file`-structure; the AO map is copied to evidence/`ao_name`. `extra`, if
    given, is a second Model exported beside it with vertex colour only (no bake, no UVs). `steps` maps
    a lamp group to a finer sampling grid per face than the default 4 x 4. `ao_size` is the AO map's side.

    `model` may be a list of Models sharing one material and AO map. `copies` maps a Model's name to
    three.js placement matrices: that Model is authored around its own origin, baked at the first
    placement, and repeated at the others as linked copies that share its mesh and AO."""
    scene = bpy.context.scene
    for obj in list(scene.objects):
        bpy.data.objects.remove(obj)
    if scene.world is None:
        scene.world = bpy.data.worlds.new(file)
    models = bpy.data.collections.new('models')
    guides = bpy.data.collections.new('guides')
    scene.collection.children.link(models)
    scene.collection.children.link(guides)

    originals, placed = [], []
    for unit in model if isinstance(model, list) else [model]:
        at = (copies or {}).get(unit.name, [None])
        source = to_object(unit, models, at[0])
        originals.append(source)
        placed += [source] + [to_object_copy(source, models, matrix, f'{source.name}-{k}') for k, matrix in enumerate(at[1:], 2)]
    loose = to_object(extra, models) if extra else None
    lamp_object = to_object(boxes('guide-lamps', [p for parts in lamp_groups.values() for p in parts], 0xff3070), guides)
    neighbours = to_object(boxes('guide-context', context_parts, 0x2a3040), guides)
    old = to_object(boxes('guide-old-structure', old_parts, 0x806020), guides)
    old.hide_render = True
    bpy.context.view_layer.update()

    before, after = bvh([old, neighbours]), bvh([*placed, neighbours])
    both = bvh([*placed, loose, neighbours]) if loose else None
    report = {'visibility': {}, 'meshes': {}}
    for name, parts in lamp_groups.items():
        lamps_at, n = [part_matrix(*p) for p in parts], (steps or {}).get(name, 4)
        report['visibility'][name] = {'before': visible_fraction(lamps_at, before, CAMERAS, n),
                                      'after': visible_fraction(lamps_at, after, CAMERAS, n)}
        if both:
            report['visibility'][name][f'after with {loose.name}'] = visible_fraction(lamps_at, both, CAMERAS, n)
    for obj in originals + ([loose] if loose else []):
        report['meshes'][obj.name] = {'vertices': len(obj.data.vertices),
                                      'triangles': sum(len(p.vertices) - 2 for p in obj.data.polygons)}
        if copies and obj.name in copies:
            report['meshes'][obj.name]['placements'] = len(copies[obj.name])
    if copies:
        report['triangles placed'] = sum(sum(len(p.vertices) - 2 for p in obj.data.polygons) for obj in placed)
    print(json.dumps(report, indent=1))

    if preview_path:
        preview(scene, preview_path, crop)
        return report
    if not out:
        return report
    bpy.data.objects.remove(old)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 128
    scene.cycles.device = 'CPU'
    image = bpy.data.images.new(f'{file}-ao', ao_size, ao_size, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    material = ao_material(file, image, 0.46, 0.29)
    for obj in originals:
        obj.data.materials.append(material)
    unwrap(originals)
    bake(originals, image, 0.3, [neighbours, lamp_object])
    if loose:
        loose.data.materials.append(ao_material(f'{file}-plain', None, 0.8, 0.2))
    out.mkdir(parents=True, exist_ok=True)
    select_only(placed + ([loose] if loose else []))
    bpy.ops.export_scene.gltf(filepath=str(out / f'{file}.glb'), export_format='GLB', use_selection=True,
                              export_apply=True, export_texcoords=True, export_normals=True,
                              export_vertex_color='MATERIAL', export_image_format='JPEG', export_jpeg_quality=72,
                              export_yup=True, export_materials='EXPORT', export_animations=False,
                              export_cameras=False, export_lights=False, export_extras=False)
    report['bytes'] = (out / f'{file}.glb').stat().st_size
    evidence.mkdir(parents=True, exist_ok=True)
    (evidence / 'blender-report.json').write_text(json.dumps(report, indent=1) + '\n')
    image.filepath_raw = str(evidence / ao_name)
    image.file_format = 'JPEG'
    image.save(quality=88)
    print(file, 'exported', report['bytes'], 'bytes')
    return report
