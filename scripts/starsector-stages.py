"""Concept stills of a possible fifth Starsector place, built in Blender. Not used by the app.

This file builds the Shell and holds the helpers for starsector-stage-ocean.py and starsector-stage-remnant.py.
  blender -b --factory-startup --python scripts/starsector-stages.py -- OUT.png 1920 128
Each place gets its own scene, so nothing already open is touched.
Camera at the origin looking along +Y with Z up. The cockpit is laid over the picture afterwards
by starsector-stage.html, so the subject sits above and to the right of the middle.
"""
import math
import random
import sys
import bpy
import bmesh
from mathutils import Vector, noise

FOV = math.radians(40)
HALF = math.tan(FOV / 2)


def spot(x, y, distance):
    """World point for a place on the picture, x and y from 0 to 1 from the top left."""
    return Vector(((x * 2 - 1) * HALF * 16 / 9 * distance, distance, (1 - y * 2) * HALF * distance))


def fresh(name):
    title = 'stage-' + name
    old = bpy.data.scenes.get(title)
    if old:
        for o in list(old.objects):
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.scenes.remove(old)
    s = bpy.data.scenes.new(title)
    s.render.engine = 'CYCLES'
    cam = bpy.data.objects.new(title + '-camera', bpy.data.cameras.new(title))
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.angle = FOV
    cam.data.clip_end = 5000
    cam.rotation_euler = (math.pi / 2, 0, 0)
    s.collection.objects.link(cam)
    s.camera = cam
    return s


def link(s, name, mesh, mat=None, at=(0, 0, 0)):
    o = bpy.data.objects.new(name, mesh)
    o.location = at
    if mat:
        mesh.materials.clear()
        mesh.materials.append(mat)
    s.collection.objects.link(o)
    return o


class Nodes:
    """Short helper for shader graphs."""

    def __init__(self, tree):
        self.t = tree
        tree.nodes.clear()

    def add(self, kind, inputs=None, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (inputs or {}).items():
            sock = n.inputs[k]
            if isinstance(v, bpy.types.NodeSocket):
                self.t.links.new(v, sock)
            else:
                sock.default_value = v
        return n

    def math(self, op, a, b=0.0, c=0.0, clamp=False):
        return self.add('ShaderNodeMath', {0: a, 1: b, 2: c}, operation=op, use_clamp=clamp).outputs[0]

    def noise(self, vector, scale, detail=6.0, rough=0.55, distort=0.0):
        return self.add('ShaderNodeTexNoise', {'Vector': vector, 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': distort}).outputs[0]

    def ramp(self, value, *stops, smooth=True):
        n = self.add('ShaderNodeValToRGB', {0: value})
        r = n.color_ramp
        r.interpolation = 'EASE' if smooth else 'LINEAR'
        while len(r.elements) < len(stops):
            r.elements.new(0.5)
        for e, (at, colour) in zip(r.elements, stops):
            e.position = at
            e.color = (*colour, 1) if isinstance(colour, tuple) else (colour, colour, colour, 1)
        return n.outputs[0]


def material(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    return m, Nodes(m.node_tree)


def glow_material(name, colour, strength):
    m, n = material(name)
    e = n.add('ShaderNodeEmission', {'Color': (*colour, 1), 'Strength': strength})
    n.t.links.new(e.outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Surface'])
    return m


def sky(s, dark, dust, glow_at, strength=1.0):
    """Stars and one bank of dust, brightest around glow_at."""
    w = bpy.data.worlds.get(s.name) or bpy.data.worlds.new(s.name)
    w.use_nodes = True
    s.world = w
    n = Nodes(w.node_tree)
    d = n.add('ShaderNodeTexCoord').outputs['Generated']
    colour = None
    for scale, size, power in ((420, 0.075, 4.0), (170, 0.055, 12.0), (62, 0.03, 40.0)):
        v = n.add('ShaderNodeTexVoronoi', {'Vector': d, 'Scale': float(scale)}, feature='F1')
        near = n.math('SUBTRACT', 1.0, n.math('DIVIDE', v.outputs['Distance'], size), clamp=True)
        pick = n.add('ShaderNodeSeparateColor', {0: v.outputs['Color']}).outputs
        bright = n.math('MULTIPLY', n.math('POWER', pick[0], 5.0), power)
        star = n.math('MULTIPLY', n.math('MULTIPLY', near, near), bright)
        colour = star if colour is None else n.math('ADD', colour, star)
    f = n.noise(d, 2.1, 9, 0.6, 0.6)
    g = n.noise(d, 5.5, 8, 0.62, 1.1)
    toward = n.add('ShaderNodeVectorMath', {0: d, 1: glow_at.normalized()}, operation='DOT_PRODUCT').outputs['Value']
    near = n.math('POWER', n.math('MAXIMUM', toward, 0.0), 9.0)
    bank = n.math('MULTIPLY', n.ramp(n.math('MULTIPLY', n.math('ADD', f, g), 0.5), (0.40, 0.0), (0.68, 1.0)), n.math('MULTIPLY_ADD', near, 0.9, 0.12))
    cloud = n.add('ShaderNodeMix', {0: bank, 6: (*dark, 1), 7: (*dust, 1)}, data_type='RGBA').outputs[2]
    a = n.add('ShaderNodeBackground', {0: cloud, 1: strength}).outputs[0]
    b = n.add('ShaderNodeBackground', {0: (0.86, 0.92, 1, 1), 1: n.math('MULTIPLY', colour, n.math('SUBTRACT', 1.0, n.math('MULTIPLY', bank, 0.6)))}).outputs[0]
    n.t.links.new(n.add('ShaderNodeAddShader', {0: a, 1: b}).outputs[0], n.add('ShaderNodeOutputWorld').inputs[0])


def halo(s, name, at, radius, colour, strength, power=3.0, squash=1.0):
    """A soft light in front of a bright point, as a lens would show it."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [], [(0, 1, 2, 3)])
    m, n = material(name)
    p = n.add('ShaderNodeTexCoord').outputs['Object']
    r = n.add('ShaderNodeVectorMath', {0: p}, operation='LENGTH').outputs['Value']
    fall = n.math('POWER', n.math('SUBTRACT', 1.0, r, clamp=True), power)
    e = n.add('ShaderNodeEmission', {0: (*colour, 1), 1: n.math('MULTIPLY', fall, strength)}).outputs[0]
    clear = n.add('ShaderNodeBsdfTransparent').outputs[0]
    n.t.links.new(n.add('ShaderNodeAddShader', {0: e, 1: clear}).outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Surface'])
    o = link(s, name, mesh, m, at)
    o.scale = (radius, 1, radius * squash)
    o.rotation_euler = Vector(at).to_track_quat('Y', 'Z').to_euler()
    for ray in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter', 'visible_shadow'):
        setattr(o, ray, False)
    return o


def bloom(s, threshold=1.6, strength=0.55):
    t = bpy.data.node_groups.new(s.name + '-bloom', 'CompositorNodeTree')
    t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    layer, glare, out = t.nodes.new('CompositorNodeRLayers'), t.nodes.new('CompositorNodeGlare'), t.nodes.new('NodeGroupOutput')
    layer.scene = s
    glare.inputs['Type'].default_value = 'Bloom'
    for key, value in (('Threshold', threshold), ('Strength', strength), ('Size', 0.62)):
        glare.inputs[key].default_value = value
    t.links.new(layer.outputs['Image'], glare.inputs['Image'])
    t.links.new(glare.outputs['Image'], out.inputs[0])
    s.compositing_node_group = t


def ball(name, radius, segments=96):
    mesh = bpy.data.meshes.new(name)
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=segments, v_segments=segments // 2, radius=radius)
    for f in b.faces:
        f.smooth = True
    b.to_mesh(mesh)
    b.free()
    return mesh


# ---------------------------------------------------------------- The Shell

def cells(levels):
    """Hexagon cells covering a unit sphere: the dual of an icosphere."""
    b = bmesh.new()
    bmesh.ops.create_icosphere(b, subdivisions=levels, radius=1)
    out = []
    for v in b.verts:
        n = v.co.normalized()
        side = n.orthogonal().normalized()
        up = n.cross(side)
        ring = sorted((f.calc_center_median().normalized() for f in v.link_faces), key=lambda c: math.atan2(c.dot(up), c.dot(side)))
        out.append((n.copy(), ring))
    b.free()
    return out


def steady(p):
    """Three noises as a vector. Blender's own noise_vector changes every time it starts."""
    return Vector((noise.noise(p), noise.noise(p + Vector((31.4, 7.9, 0))), noise.noise(p + Vector((0, 47.3, 19.1)))))


def prism(b, ring, centre, inner, outer, shrink):
    low = [b.verts.new((centre + (c - centre) * shrink) * inner) for c in ring]
    high = [b.verts.new((centre + (c - centre) * shrink) * outer) for c in ring]
    top = [b.verts.new((centre + (c - centre) * shrink * 0.9) * (outer * 1.006)) for c in ring]
    k = len(ring)
    b.faces.new(list(reversed(low)))
    b.faces.new(top)
    for i in range(k):
        j = (i + 1) % k
        b.faces.new((low[i], low[j], high[j], high[i]))
        b.faces.new((high[i], high[j], top[j], top[i]))


def build_shell(s):
    random.seed(7)
    at = spot(0.655, 0.335, 20)
    radius = 4.1
    sky(s, (0.0016, 0.002, 0.0034), (0.05, 0.085, 0.16), at + Vector((-3, 0, 1)))
    star = glow_material('stage-star', (1.0, 0.965, 0.92), 60)
    link(s, 'shell-star', ball('shell-star', 0.62), star, at)

    # Large plates of small panels. Light escapes along the seams, and some plates are missing.
    to_ship = (-at).normalized()
    mouth = (to_ship * 1.25 + Vector((0.8, 0, 0.42))).normalized()
    # Evenly spread plate centres, pushed about so the plates differ in size and shape.
    sites = []
    for i in range(34):
        z, turn = 1 - 2 * (i + 0.5) / 34, i * 2.39996
        flat = math.sqrt(1 - z * z)
        push = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))) * 0.13
        sites.append((Vector((flat * math.cos(turn), flat * math.sin(turn), z)) + push).normalized())
    open_plates = {i for i, q in enumerate(sites) if q.dot(mouth) > 0.72}
    panels, frame = bmesh.new(), bmesh.new()
    far, seams = [], bmesh.new()
    for n, ring in cells(6):
        bent = (n + 0.05 * steady(n * 4)).normalized()
        order = sorted(range(len(sites)), key=lambda k: -bent.dot(sites[k]))
        plate, other = order[0], order[1]
        seam = math.acos(min(1, bent.dot(sites[other]))) - math.acos(min(1, bent.dot(sites[plate])))
        ragged = noise.noise(n * 13 + Vector((11, 0, 2)))
        if plate in open_plates:
            # The edge of a missing plate is where building goes on.
            gone = other in open_plates or seam > 0.07 + 0.11 * ragged
            if gone and seam < 0.3 + 0.2 * ragged and other not in open_plates:
                far.append((n, ring))
        else:
            gone = seam < 0.027 or ragged > 0.66
            if gone:
                # Hot light just behind the gap.
                seams.faces.new([seams.verts.new(n * radius * 0.97 + (c - n) * radius * 1.08) for c in ring])
        if not gone:
            lift = 1 + 0.012 * noise.noise(sites[plate] * 7)
            prism(panels, ring, n, radius * 0.985 * lift, radius * lift, 0.95)
    for n, ring in far:
        # Only the frame stands where panels are still missing.
        vs = [frame.verts.new(c * radius * 0.985) for c in ring]
        frame.faces.new(vs)
    bmesh.ops.remove_doubles(frame, verts=frame.verts, dist=0.002)

    m, n = material('stage-panel')
    island = n.add('ShaderNodeNewGeometry').outputs['Random Per Island']
    p = n.add('ShaderNodeTexCoord').outputs['Object']
    etched = n.add('ShaderNodeTexVoronoi', {'Vector': p, 'Scale': 11.0}, feature='F1', distance='CHEBYCHEV')
    plate = n.add('ShaderNodeSeparateColor', {0: etched.outputs['Color']}).outputs[0]
    tone = n.ramp(n.math('MULTIPLY_ADD', plate, 0.35, n.math('MULTIPLY', island, 0.65)), (0.0, (0.012, 0.014, 0.019)), (1.0, (0.06, 0.066, 0.082)))
    # The inside is lit from close by, so its metal is darker.
    facing = n.add('ShaderNodeVectorMath', {0: p, 1: n.add('ShaderNodeNewGeometry').outputs['True Normal']}, operation='DOT_PRODUCT').outputs['Value']
    tone = n.add('ShaderNodeMix', {0: n.math('GREATER_THAN', facing, 0.0), 6: (0.02, 0.022, 0.027, 1), 7: tone}, data_type='RGBA').outputs[2]
    bump = n.add('ShaderNodeBump', {'Strength': 0.35, 'Distance': 0.02, 'Height': plate})
    shade = n.add('ShaderNodeBsdfPrincipled', {'Base Color': tone, 'Metallic': 0.75, 'Roughness': n.math('MULTIPLY_ADD', plate, 0.25, 0.34), 'Normal': bump.outputs[0]})
    n.t.links.new(shade.outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Surface'])
    mesh = bpy.data.meshes.new('shell-panels')
    panels.to_mesh(mesh)
    panels.free()
    link(s, 'shell-panels', mesh, m, at)

    hm = bpy.data.meshes.new('shell-seams')
    seams.to_mesh(hm)
    seams.free()
    # Seen from outside only. From within, a gap is a dark slit.
    seam, n = material('stage-seam')
    outside = n.add('ShaderNodeVectorMath', {0: n.add('ShaderNodeTexCoord').outputs['Object'], 1: n.add('ShaderNodeNewGeometry').outputs['Incoming']}, operation='DOT_PRODUCT').outputs['Value']
    hot = n.add('ShaderNodeEmission', {0: (0.62, 0.82, 1.0, 1), 1: 6.5}).outputs[0]
    both = n.add('ShaderNodeMixShader', {0: n.math('GREATER_THAN', outside, 0.0), 1: n.add('ShaderNodeBsdfTransparent').outputs[0], 2: hot})
    n.t.links.new(both.outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Surface'])
    lit = link(s, 'shell-seams', hm, seam, at)
    lit.visible_diffuse = lit.visible_glossy = False
    fm = bpy.data.meshes.new('shell-frame')
    frame.to_mesh(fm)
    frame.free()
    steel, n = material('stage-frame')
    shade = n.add('ShaderNodeBsdfPrincipled', {'Base Color': (0.16, 0.165, 0.18, 1), 'Metallic': 0.8, 'Roughness': 0.4})
    n.t.links.new(shade.outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Surface'])
    o = link(s, 'shell-frame', fm, steel, at)
    w = o.modifiers.new('wire', 'WIREFRAME')
    w.thickness = 0.008
    w.use_replace = True

    # Panels on their way in, and the small lights of the builders.
    loose = bmesh.new()
    stock = cells(6)
    for i in range(44):
        t = random.random()
        out = (mouth + Vector((random.uniform(-0.5, 0.5), random.uniform(-0.4, 0.4), random.uniform(-0.5, 0.5)))).normalized()
        centre = out * radius * (1.06 + 0.75 * t * t)
        c, ring = random.choice(stock)
        turn = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1))).normalized().to_track_quat('Z', 'Y')
        base = c.to_track_quat('Z', 'Y').inverted()
        flat = [turn @ (base @ (r - c)) * radius * 0.94 for r in ring]
        for up in (0.03, -0.03):
            f = [loose.verts.new(centre + v + turn @ Vector((0, 0, up))) for v in flat]
            loose.faces.new(f if up > 0 else list(reversed(f)))
    lm = bpy.data.meshes.new('shell-loose')
    loose.to_mesh(lm)
    loose.free()
    link(s, 'shell-loose', lm, m, at)
    lamps = bmesh.new()
    for i in range(150):
        out = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized()
        if out.dot(to_ship) < 0.02:
            continue
        bmesh.ops.create_icosphere(lamps, subdivisions=1, radius=random.choice((0.006, 0.008, 0.012)), matrix=__import__('mathutils').Matrix.Translation(out * radius * 1.012))
    dm = bpy.data.meshes.new('shell-lamps')
    lamps.to_mesh(dm)
    lamps.free()
    link(s, 'shell-lamps', dm, glow_material('stage-lamp', (1.0, 0.62, 0.28), 9), at)

    # Thin dust, so the light through the gaps shows as beams.
    dust, n = material('stage-dust')
    p = n.add('ShaderNodeTexCoord').outputs['Object']
    r = n.add('ShaderNodeVectorMath', {0: p}, operation='LENGTH').outputs['Value']
    thin = n.math('MULTIPLY', n.math('POWER', n.math('SUBTRACT', 1.0, n.math('DIVIDE', r, 9.0), clamp=True), 1.25), 0.02)
    v = n.add('ShaderNodeVolumeScatter', {'Color': (0.93, 0.96, 1, 1), 'Density': thin, 'Anisotropy': 0.25})
    # Hot gas inside, so every gap shines and not only those in line with the star.
    hot = n.math('MULTIPLY', n.math('POWER', n.math('SUBTRACT', 1.0, n.math('DIVIDE', r, 4.1), clamp=True), 2.4), 0.16)
    e = n.add('ShaderNodeEmission', {'Color': (0.9, 0.95, 1, 1), 'Strength': hot})
    v = n.add('ShaderNodeAddShader', {0: v.outputs[0], 1: e.outputs[0]})
    n.t.links.new(v.outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Volume'])
    link(s, 'shell-dust', ball('shell-dust', 9, 48), dust, at)

    # A far sun, just enough to find the dark side against the sky.
    sun = bpy.data.objects.new('shell-sun', bpy.data.lights.new('shell-sun', 'SUN'))
    sun.data.energy = 1.6
    sun.data.color = (0.66, 0.78, 1.0)
    sun.rotation_euler = Vector((0.72, 0.5, -0.5)).to_track_quat('-Z', 'Y').to_euler()
    s.collection.objects.link(sun)
    front = at + to_ship * (radius + 1)
    halo(s, 'shell-halo', front, 6.6, (0.62, 0.8, 1.0), 0.2, 2.6)
    bloom(s)


BUILDERS = {'shell': build_shell}


def build(name):
    s = fresh(name)
    BUILDERS[name](s)
    return s


def render(name, path, width=1920, samples=160):
    s = bpy.data.scenes['stage-' + name]
    prefs = bpy.context.preferences.addons['cycles'].preferences
    before = prefs.compute_device_type
    try:
        prefs.compute_device_type = 'OPTIX'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == 'OPTIX'
        s.cycles.device = 'GPU'
        s.cycles.samples = samples
        s.cycles.use_denoising = True
        s.cycles.max_bounces = 6
        s.cycles.volume_bounces = 0
        s.cycles.sample_clamp_indirect = 4
        s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = width, round(width * 9 / 16), 100
        s.view_settings.view_transform = 'AgX'
        for look in ('AgX - Medium High Contrast', 'Medium High Contrast'):
            try:
                s.view_settings.look = look
                break
            except TypeError:
                pass
        s.render.image_settings.file_format = 'PNG'
        s.render.filepath = path
        bpy.ops.render.render(write_still=True, scene=s.name)
    finally:
        prefs.compute_device_type = before


if __name__ == '__main__' and '--' in sys.argv:
    path, width, samples = sys.argv[sys.argv.index('--') + 1:]
    build('shell')
    render('shell', path, int(width), int(samples))
