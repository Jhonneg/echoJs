"""Concept still of a possible fifth Starsector place: a dead star inside a torn green remnant. Not used by the app.

blender -b --factory-startup --python scripts/starsector-stage-remnant.py -- OUT.png [width] [samples]

The gas is a few crumpled, hollow sheets that only glow where they are seen edge-on, which is how
real remnants get thin, sharp, curved strands. Helpers come from starsector-stages.py, or from the
file named in STAGE_HELPERS.
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Matrix, Vector, noise

H = {'__name__': 'stages'}
_path = os.environ.get('STAGE_HELPERS') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'starsector-stages.py')
with open(_path) as _file:
    exec(compile(_file.read(), _path, 'exec'), H)
DISTANCE = 20


def steady(p):
    """Three noises as a vector. Blender's own noise_vector changes every time it starts."""
    return Vector((noise.noise(p), noise.noise(p + Vector((31.4, 7.9, 0))), noise.noise(p + Vector((0, 47.3, 19.1)))))


def sheet(name, radii, seed, folds, levels=9):
    """A crumpled hollow surface."""
    b = bmesh.new()
    bmesh.ops.create_icosphere(b, subdivisions=levels, radius=1)
    at = Vector((seed * 3.7, seed * 1.9, -seed * 2.3))
    for v in b.verts:
        n = v.co.normalized()
        bent = n * 1.25 + 0.45 * steady(n * 1.7 + at)
        big = noise.noise(bent * 1.1 + at)
        fold = 1 - 2 * abs(noise.noise(bent * 2.3 - at))
        small = noise.noise(bent * 6.1 + at * 2)
        r = 1 + folds * (0.55 * big + 0.2 * fold + 0.035 * small)
        v.co = Vector((n.x * radii[0], n.y * radii[1], n.z * radii[2])) * r
    for f in b.faces:
        f.smooth = True
    mesh = bpy.data.meshes.new(name)
    b.to_mesh(mesh)
    b.free()
    return mesh


def gas(name, seed, edge, body, strength, sharp, torn):
    """Light that adds up along the line of sight, bright where the sheet turns edge-on."""
    m, n = H['material'](name)
    p = n.add('ShaderNodeTexCoord').outputs['Object']
    p = n.add('ShaderNodeVectorMath', {0: p, 1: (seed * 5.0, seed * 3.0, seed * 7.0)}, operation='ADD').outputs[0]
    facing = n.add('ShaderNodeLayerWeight', {'Blend': 0.5}).outputs['Facing']
    # Fade the very last sliver, where single triangles would show as a dotted line.
    sliver = n.ramp(facing, (0.93, 1.0), (0.995, 0.0))
    rim = n.math('MULTIPLY', n.math('POWER', facing, sharp), sliver)
    veil = n.math('MULTIPLY', n.math('MULTIPLY', n.math('POWER', facing, 2.2), sliver), 0.12)
    patches = n.ramp(n.noise(p, 0.27, 5, 0.6, 0.5), (torn, 0.0), (torn + 0.13, 1.0))
    threads = n.ramp(n.noise(p, 1.5, 8, 0.66, 1.6), (0.36, 0.12), (0.66, 1.0))
    light = n.math('MULTIPLY', n.math('MULTIPLY', n.math('ADD', rim, veil), patches), n.math('MULTIPLY', threads, strength))
    colour = n.add('ShaderNodeMix', {0: n.math('MULTIPLY', rim, threads), 6: (*body, 1), 7: (*edge, 1)}, data_type='RGBA').outputs[2]
    e = n.add('ShaderNodeEmission', {0: colour, 1: light}).outputs[0]
    clear = n.add('ShaderNodeBsdfTransparent').outputs[0]
    n.t.links.new(n.add('ShaderNodeAddShader', {0: e, 1: clear}).outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Surface'])
    return m


def beam(s, name, at, angle, length, spread, strength):
    """One narrow beam on a card facing the ship. It widens and fades with distance."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(0, 0, -1), (1, 0, -1), (1, 0, 1), (0, 0, 1)], [], [(0, 1, 2, 3)])
    m, n = H['material'](name)
    p = n.add('ShaderNodeSeparateXYZ', {0: n.add('ShaderNodeTexCoord').outputs['Object']}).outputs
    width = n.math('MULTIPLY_ADD', p[0], 0.72, 0.045)
    across = n.math('ABSOLUTE', n.math('DIVIDE', p[2], width))
    soft = n.math('EXPONENT', n.math('MULTIPLY', n.math('MULTIPLY', across, across), -3.2))
    core = n.math('EXPONENT', n.math('MULTIPLY', across, -11.0))
    fade = n.math('POWER', n.math('SUBTRACT', 1.0, p[0], clamp=True), 1.7)
    near = n.math('ADD', 0.5, n.math('EXPONENT', n.math('MULTIPLY', p[0], -9.0)))
    stretched = n.add('ShaderNodeCombineXYZ', {0: n.math('MULTIPLY', p[0], 1.6), 1: 0.0, 2: n.math('MULTIPLY', n.math('DIVIDE', p[2], width), 2.6)}).outputs[0]
    grain = n.math('MULTIPLY_ADD', n.noise(stretched, 3.0, 4), 0.9, 0.55)
    light = n.math('MULTIPLY', n.math('MULTIPLY_ADD', soft, 0.42, core), n.math('MULTIPLY', n.math('MULTIPLY', fade, near), n.math('MULTIPLY', grain, strength)))
    e = n.add('ShaderNodeEmission', {0: (0.78, 0.92, 1, 1), 1: light}).outputs[0]
    clear = n.add('ShaderNodeBsdfTransparent').outputs[0]
    n.t.links.new(n.add('ShaderNodeAddShader', {0: e, 1: clear}).outputs[0], n.add('ShaderNodeOutputMaterial').inputs['Surface'])
    o = H['link'](s, name, mesh, m, at)
    o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(-angle, 4, 'Y') @ Matrix.Diagonal((length, 1, spread, 1))
    return o


def spikes(s, at, reach):
    for i, (long, strength) in enumerate(((1.0, 3.0), (0.55, 2.0))):
        o = H['halo'](s, f'remnant-spike-{i}', at, reach * long, (0.85, 0.96, 1), strength, 5, 0.02)
        if i:
            o.scale = (reach * 0.02, 1, reach * long)


def build_remnant(s):
    at = H['spot'](0.63, 0.31, DISTANCE)
    s.cycles.transparent_max_bounces = 64
    H['sky'](s, (0.0012, 0.006, 0.014), (0.008, 0.085, 0.088), at + Vector((-5, 0, -1)))
    mint, green, deep = (0.24, 1.0, 0.5), (0.012, 0.66, 0.27), (0.002, 0.2, 0.15)
    middle = at + Vector((-1.7, 0.5, 0.35))
    for name, radii, seed, folds, levels, look in (
        ('remnant-outer', (9.6, 6.0, 5.2), 1.0, 0.62, 9, (mint, green, 9.5, 7.5, 0.44)),
        ('remnant-inner', (6.4, 4.6, 3.6), 2.6, 0.6, 9, ((0.3, 1.0, 0.85), (0.01, 0.55, 0.5), 6.0, 7.0, 0.48)),
        ('remnant-far', (13.5, 7.0, 7.4), 4.3, 0.7, 9, (green, deep, 5.0, 4.5, 0.45)),
    ):
        o = H['link'](s, name, sheet(name, radii, seed, folds, levels), gas(name, seed, *look), middle)
        o.rotation_euler = (0, 0.16, 0)
    near = at * ((DISTANCE - 7.5) / DISTANCE)
    scale = near.length / at.length
    lean = math.radians(124)
    beam(s, 'remnant-beam-up', near, lean, 13 * scale, 0.72 * scale, 8.5)
    beam(s, 'remnant-beam-down', near, lean + math.pi, 13 * scale, 0.72 * scale, 8.5)
    H['link'](s, 'remnant-star', H['ball']('remnant-star', 0.11 * scale, 48), H['glow_material']('remnant-star', (1, 1, 1), 60), near)
    front = near * 0.99
    H['halo'](s, 'remnant-glare', front, 1.5 * scale, (0.85, 0.95, 1), 12, 8)
    spikes(s, front * 0.995, 2.6 * scale)
    H['halo'](s, 'remnant-halo', front * 0.99, 3.8 * scale, (0.45, 0.9, 1), 0.34, 3.8)


def build(name='remnant'):
    s = H['fresh'](name)
    build_remnant(s)
    return s


def render(name, path, width=1920, samples=160):
    H['render'](name, path, width, samples)


if __name__ == '__main__' and bpy.app.background and '--' in sys.argv:
    asked = sys.argv[sys.argv.index('--') + 1:]
    build('remnant')
    render('remnant', asked[0], *(int(x) for x in asked[1:3]))
