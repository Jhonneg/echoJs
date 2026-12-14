"""Build NB01: Nocturne's railway bridge, track and train as baked glTF models.

Bake and export from the repo:
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-crossing.py -- --out public/models/nocturne
Preview in a running Blender (builds an isolated scene, no bake or export):
  exec(open('scripts/nocturne-crossing.py').read(), {'NB_ROOT': '/path/to/echojs'})

Everything is authored in three.js coordinates (metres, Y up) and converted on output.
The bridge is in world space, the track in the crossing group's frame and the train in
the moving train group's frame (see Crossing.tsx). Lights stay in code: the generator only
fits structure around them and checks from the camera that none is hidden more than before.
"""
import bpy
import bmesh
import json
import sys
from math import cos, sin, radians
from pathlib import Path
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(globals().get('NB_ROOT') or Path(__file__).resolve().parents[1])
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = Path(ARGS[ARGS.index('--out') + 1]) if '--out' in ARGS else None
GUIDES = json.loads((ROOT / 'scripts/nocturne-crossing-guides.json').read_text())
CONV = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # three (x,y,z) -> Blender (x,-z,y)
CAMERA = Vector((0, 1.2, 5))

STEEL, BEAM, RAIL, FRAME, DECK, RIVET = 0x343e46, 0x445360, 0x52616c, 0x222c34, 0x26313a, 0x3e4a55
METAL, CHARCOAL, TRIM, SEAT = 0x405374, 0x11172b, 0x93afc9, 0x332339
RUBBER, BOGIE, ROOF_UNIT, GUSSET = 0x1a2030, 0x161c28, 0x4a5a78, 0x354865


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


# ---------------------------------------------------------------- bridge (world space)

CHEVRON_GAPS = [0.0] + [s * (0.35 + 0.34 * k) for k in range(13) for s in (-1, 1)]


def i_section(y0, y1, z0, flange=0.08, thickness=0.03, web=0.011):
    return [(y0, z0 - flange), (y0, z0 + flange), (y0 + thickness, z0 + flange), (y0 + thickness, z0 + web),
            (y1 - thickness, z0 + web), (y1 - thickness, z0 + flange), (y1, z0 + flange), (y1, z0 - flange),
            (y1 - thickness, z0 - flange), (y1 - thickness, z0 - web), (y0 + thickness, z0 - web), (y0 + thickness, z0 - flange)]


def build_bridge():
    m = Model('crossing-bridge')
    # Deck plate on two edge girders; the underside stays open between the stringers so the
    # music-lit ribs (kept in code) read as floor beams beneath it.
    m.box((0, 4.905, -8.0), (11.52, 0.07, 2.10), DECK, 0.008)
    for web_z, inward in ((-6.9625, -1), (-9.0375, 1)):
        m.box((0, 4.685, web_z), (11.52, 0.37, 0.025), STEEL, 0.004)
        m.box((0, 4.515, web_z + inward * 0.1), (11.52, 0.03, 0.22), STEEL, 0.006)
        for x in [0.63 * (2 * k + 1) for k in range(-5, 4)]:
            m.box((x, 4.69, web_z + inward * 0.05), (0.014, 0.33, 0.075), STEEL, 0.003)
    # Three riveted stringers with web stiffeners between the ribs.
    for z0 in (-8.7, -8.0, -7.3):
        m.prism(i_section(4.235, 4.87, z0), -5.62, 5.62, BEAM, 0.004)
        for x in [0.63 * (2 * k + 1) for k in range(-4, 4)]:
            for side in (-1, 1):
                m.box((x, 4.5525, z0 + side * 0.0435), (0.012, 0.575, 0.065), BEAM, 0.002)
        for k in range(-17, 18) if z0 > -8.5 else ():  # the rear stringer sits behind the ribs
            x = k * 0.315
            if abs(x - round(x / 1.26) * 1.26) < 0.12:
                continue
            for dz in (-0.045, 0.045):
                m.rivet((x, 4.235, z0 + dz), (0, -1, 0))
    # The signal girder carries the chevrons (kept in code) in a channel between its flanges.
    m.box((0, 4.93, -6.625), (9.70, 0.04, 0.65), STEEL, 0.006)
    m.box((0, 4.57, -6.66), (9.70, 0.035, 0.58), STEEL, 0.006)
    m.box((0, 4.75, -6.405), (9.70, 0.325, 0.04), FRAME, 0.004)
    for x in [0.0] + [s * (0.35 + 0.34 * k) for k in (2, 5, 8, 11) for s in (-1, 1)]:
        m.box((x, 4.75, -6.36), (0.016, 0.325, 0.05), STEEL, 0.003)
    for side in (-1, 1):
        m.box((side * 4.86, 4.75, -6.625), (0.02, 0.40, 0.66), STEEL, 0.004)
    for k in range(-28, 29):
        for z in (-6.42, -6.88):
            m.rivet((k * 0.17, 4.5525, z), (0, -1, 0))
    for x in CHEVRON_GAPS:
        for y in (4.602, 4.898):
            m.rivet((x, y, -6.385), (0, 0, 1), 0.009)
        m.rivet((x, 4.91, -6.34), (0, -1, 0), 0.009)
    # Railings keep the old posts, rail heights and outer-bay bracing.
    for z, front in ((-7.04, True), (-8.96, False)):
        for y, radius in ((5.15, 0.030), (5.55, 0.030), (6.0, 0.045)):
            m.rod((-5.58, y, z), (5.58, y, z), radius, RAIL, 12)
        for x in (-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4):
            m.box((x, 4.99, z), (0.30 if front else 0.18, 0.10, 0.16 if front else 0.18), STEEL, 0.015)
            m.rod((x, 5.04, z), (x, 6.06, z), 0.042, RAIL, 10 if front else 8)
            m.rod((x, 6.06, z), (x, 6.085, z), 0.05, RAIL, 10 if front else 8)
            if front:
                for y, radius in ((5.15, 0.030), (5.55, 0.030), (6.0, 0.045)):
                    m.rod((x - 0.06, y, z), (x + 0.06, y, z), radius + 0.014, RAIL, 10)
                m.box((x, 5.2, z + 0.045), (0.20, 0.24, 0.018), FRAME, 0.004)
                for dx in (-0.07, 0.07):
                    m.rivet((x + dx, 5.28, z + 0.054), (0, 0, 1), 0.01)
        if front:
            for side in (-1, 1):
                m.rod((side * 3.68, 5.06, z - 0.02), (side * 5.32, 5.96, z - 0.02), 0.022, STEEL, 8)
    # Bearings on corbels at the walls.
    for side in (-1, 1):
        m.box((side * 5.2, 4.02, -8.0), (0.5, 0.36, 1.7), FRAME, 0.02)
        for z0 in (-8.7, -8.0, -7.3):
            m.box((side * 5.3, 4.2175, z0), (0.34, 0.035, 0.26), STEEL, 0.006)
        for z in (-8.6, -7.4):
            m.box((side * 5.0, 3.78, z), (0.10, 0.14, 0.10), STEEL, 0.01)
    return m


# ---------------------------------------------------------------- track (crossing frame)

# A 100 x 120 mm channel, web to the street and open to the deck, as a (y, z) outline.
CHANNEL = [(-0.05, 1.235), (0.05, 1.235), (0.05, 1.115), (0.038, 1.115), (0.038, 1.223), (-0.038, 1.223),
           (-0.038, 1.115), (-0.05, 1.115)]


def build_track():
    m = Model('crossing-track')
    for z0 in (-0.58, 0.58):
        rail = [(-0.005, z0 - 0.06), (-0.005, z0 + 0.06), (0.012, z0 + 0.06), (0.012, z0 + 0.009), (0.085, z0 + 0.009),
                (0.085, z0 + 0.033), (0.125, z0 + 0.033), (0.125, z0 - 0.033), (0.085, z0 - 0.033), (0.085, z0 - 0.009),
                (0.012, z0 - 0.009), (0.012, z0 - 0.06)]
        m.prism(rail, -6.5, 6.5, TRIM)  # the deck hides the rail tops from the street, so no sleepers
    # The trestle keeps its posts and alternating diagonals at the old positions.
    for i in range(-6, 7):
        m.box((i, -0.34, 1.225), (0.13, 0.82, 0.02), METAL, 0.004)  # the back flange and bars face the deck
        m.box((i, -0.34, 1.15), (0.014, 0.82, 0.13), METAL, 0.002)
        # The zigzag meets odd posts at the top and even posts at the bottom; only those joints carry a plate.
        joint, away = (0.018, -1) if i % 2 else (-0.678, 1)
        m.plate([(i - 0.08, joint - away * 0.05), (i + 0.08, joint - away * 0.05),
                 (i + 0.19, joint + away * 0.12), (i - 0.19, joint + away * 0.12)], 1.235, 1.247, GUSSET)
        m.rivet((i, joint - away * 0.02, 1.247), (0, 0, 1), 0.01)
        for s in (0.08, 0.15):
            for side in (-1, 1):
                m.rivet((i + side * 0.808 * s, joint + away * 0.59 * s, 1.247), (0, 0, 1), 0.01)
        if i < 6:
            # Channels, open to the deck: their flanges catch the magenta spill from below as the old boxes did.
            turn = (0.94 if i % 2 else -0.94) + radians(90)
            m.prism(CHANNEL, -0.59, 0.59, METAL, matrix=Matrix.Translation((i + 0.5, -0.33, 0)) @ euler((0, 0, turn)))
    return m


# ---------------------------------------------------------------- train (train frame)

def car_section():
    half = [(0.0, 0.615), (0.93, 0.615), (0.962, 0.64), (0.965, 0.70), (0.965, 0.74), (0.965, 1.74),
            (0.958, 1.775), (0.935, 1.84), (0.88, 1.93), (0.78, 2.01), (0.62, 2.065), (0.32, 2.10)]
    return half + [(0.0, 2.11)] + [(-z, y) for z, y in reversed(half[1:])]


def car_tint(center, normal):
    if 0.74 < center.y < 1.74 and abs(normal.z) > 0.5:
        return CHARCOAL
    return TRIM if center.y > 1.97 else METAL


def build_car():
    """One car centred on x = 0; the three cars share this mesh."""
    m = Model('crossing-train-car')
    m.loft([[(x, y, z) for z, y in car_section()] for x in (-3.98, 3.98)], car_tint)
    for j in range(10):
        u = -3.46 + j * 0.76
        for dy in (-0.3625, 0.3625):
            m.box((u, 1.23 + dy, 0.9935), (0.71, 0.035, 0.057), RUBBER, 0.006)
        for dx in (-0.3375, 0.3375):
            m.box((u + dx, 1.23, 0.9935), (0.035, 0.69, 0.057), RUBBER, 0.006)
        if j < 9:
            m.box((u + 0.38, 1.23, 0.99), (0.06, 0.78, 0.05), METAL, 0.008)
        if j % 3 != 1:
            m.box((u + 0.09, 0.97, 1.03), (0.21, 0.24, 0.015), SEAT, 0.02, segments=3)
    m.rod((-3.95, 0.68, 0.975), (3.95, 0.68, 0.975), 0.018, TRIM, 8)
    m.rod((-3.97, 1.845, 0.94), (3.97, 1.845, 0.94), 0.016, METAL, 8)
    # Skirt: full depth between the bogies, upper band only above them.
    m.prism([(0.615, 0.975), (0.40, 0.95), (0.40, 0.90), (0.615, 0.90)], -3.94, 3.94, CHARCOAL, 0.004)
    m.prism([(0.40, 0.95), (0.10, 0.92), (0.10, 0.85), (0.40, 0.90)], -1.8, 1.8, CHARCOAL, 0.004)
    for xb in (-2.85, 2.85):
        m.box((xb, 0.33, 0.78), (2.2, 0.16, 0.09), BOGIE, 0.01)
        for dx in (-0.6, 0.6):
            m.rod((xb + dx, 0.335, 0.66), (xb + dx, 0.335, 0.78), 0.21, BOGIE, 16)
            m.box((xb + dx, 0.335, 0.86), (0.2, 0.16, 0.12), BOGIE, 0.01)
            m.rod((xb + dx, 0.42, 0.82), (xb + dx, 0.56, 0.82), 0.05, BOGIE, 8)
    for x in (-2.0, 2.0):
        m.box((x, 2.19, 0), (1.6, 0.18, 1.0), ROOF_UNIT, 0.05, segments=3)
        for dx in (-0.4, 0.4):
            m.rod((x + dx, 2.28, 0), (x + dx, 2.31, 0), 0.22, ROOF_UNIT, 16)
    m.box((-4.05, 1.32, 0), (0.14, 1.5, 1.25), BOGIE, 0.01)
    for dx in (-0.045, 0, 0.045):
        m.box((-4.05 + dx, 1.32, 0), (0.02, 1.54, 1.29), RUBBER, 0.005)
    return m


def cab_ring(x, half_width, top, bottom, corner=0.2, base=0.05, steps=4):
    pts = []
    for sx, sy, cz, cy, r, start in ((1, 1, half_width - corner, top - corner, corner, 0),
                                     (-1, 1, -half_width + corner, top - corner, corner, 90),
                                     (-1, -1, -half_width + base, bottom + base, base, 180),
                                     (1, -1, half_width - base, bottom + base, base, 270)):
        for k in range(steps + 1):
            a = radians(start + 90 * k / steps)
            pts.append((x, cy + r * sin(a), cz + r * cos(a)))
    return pts


def cab_tint(center, normal):
    # Seen from the street, the old cab read as a dark raked windscreen over a pale cowling and a dark bumper.
    if center.x > -1.45 and center.y > 1.05:
        return CHARCOAL  # wraparound windscreen
    if center.x > -1.05 and center.y > 0.45:
        return TRIM  # cowling, carrying the headlamp strips
    return CHARCOAL if center.y < 0.45 else METAL


def build_cab():
    m = Model('crossing-train-cab')
    sections = [(-1.61, .965, 2.11, .10), (-1.35, .955, 2.06, .10), (-1.10, .94, 1.80, .10), (-0.85, .925, 1.50, .10),
                (-0.60, .91, 1.18, .10), (-0.40, .90, 1.04, .10), (-0.20, .90, .99, .12), (-0.12, .90, .975, .14),
                (-0.06, .89, .95, .17), (-0.035, .86, .92, .20)]
    m.loft([cab_ring(*s) for s in sections], cab_tint)
    m.box((-0.03, 0.30, 0), (0.06, 0.12, 1.4), CHARCOAL, 0.01)
    # A lowered pantograph on the leading car breaks the roofline against the skyline.
    x = -5.55
    m.box((x, 2.14, 0), (1.0, 0.04, 0.7), 0x2c3446, 0.008)
    for dx in (-0.45, 0.45):
        for dz in (-0.3, 0.3):
            m.rod((x + dx, 2.11, dz), (x + dx, 2.2, dz), 0.03, 0x8a94a6, 8)
    m.rod((x - 0.45, 2.22, 0), (x + 0.35, 2.36, 0), 0.025, 0x2c3446, 8)
    m.rod((x + 0.35, 2.36, 0), (x - 0.25, 2.42, 0), 0.02, 0x2c3446, 8)
    m.rod((x - 0.25, 2.43, -0.45), (x - 0.25, 2.43, 0.45), 0.02, 0x2c3446, 8)
    for dz in (-0.45, 0.45):
        m.rod((x - 0.25, 2.43, dz), (x - 0.25, 2.39, dz * 1.15), 0.015, 0x2c3446, 6)
    return m


# ---------------------------------------------------------------- guides from the code

def crossing_lamps():
    """Train-frame lamp boxes from Crossing.tsx: (centre, size, z rotation)."""
    lamps = []
    for car in range(3):
        x = -5.55 - car * 8.1
        lamps += [((x, .57, 1), (7.93, .07, .03), 0), ((x, 1.78, .96), (7.8, .035, .03), 0)]
        for j in range(10):
            u = x - 3.46 + j * .76
            lamps += [((u, 1.23, 1), (.63, .68, .027), 0), ((u, 1.49, 1.02), (.61, .09, .02), 0)]
    lamps += [((-.4, .86, .915), (.73, .13, .06), 0), ((-.93, 1.54, .92), (1.33, .07, .05), -.88)]
    lamps += [((-.025, .82, z), (.08, .26, .39), 0) for z in (-.65, .65)]
    return lamps


def crossing_old_train():
    parts = []
    for car in range(3):
        x = -5.55 - car * 8.1
        parts += [((x, 1.13, 0), (7.96, 1.81, 1.9), 0), ((x, 1.95, 0), (7.95, .4, 1.57), 0), ((x, 1.24, .96), (7.92, 1, .05), 0),
                  ((x, .35, 0), (7.88, .53, 1.96), 0), ((x, 2.18, 0), (5, .17, 1.08), 0), ((x, .68, .96), (7.9, .055, .08), 0)]
        for j in range(10):
            u = x - 3.46 + j * .76
            parts.append(((u + .31, 1.17, 1.03), (.05, 1.03, .05), 0))
            if j % 3 != 1:
                parts.append(((u + .09, .97, 1.03), (.21, .24, .03), 0))
    parts += [((-1.07, .78, 0), (1.12, 1.09, 1.87), 0), ((-.48, .45, 0), (.95, .51, 1.84), 0)]
    return parts


def box_matrix(at, size, rz=0.0):
    return Matrix.Translation(at) @ euler((0, 0, rz)) @ Matrix.Diagonal((*size, 1))


def old_bridge_profiles():
    """The stretched bridgeBeam and bridgeRail profiles, approximated from industrialGeometry.ts."""
    m = Model('old-profiles')
    for z in (-8.7, -8, -7.3):
        m.prism(i_section(4.235, 4.525, z, 0.08, 0.029, 0.017), -5.49, 5.49, BEAM)
    for z in (-8.96, -7.04):
        for y, r in ((5.15, .032), (5.55, .032), (6.0, .047)):
            m.rod((-5.58, y, z), (5.58, y, z), r, RAIL)
        for x in range(-3, 4):
            m.box((x * 1.8, 5.47, z), (0.076 * 1.8, 1.06, 0.084), RAIL)
    return m


# ---------------------------------------------------------------- Blender plumbing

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


def main():
    if OUT:  # headless factory startup: reuse the only scene
        scene = bpy.context.scene
        for obj in list(scene.objects):
            bpy.data.objects.remove(obj)
    else:  # a live session: build beside the user's scenes, never inside them
        for name in ('nb01-models', 'nb01-guides'):
            old = bpy.data.collections.get(name)
            if old:
                for obj in list(old.objects):
                    bpy.data.objects.remove(obj)
                bpy.data.collections.remove(old)
        if bpy.data.scenes.get('ECHO • Nocturne crossing'):
            bpy.data.scenes.remove(bpy.data.scenes['ECHO • Nocturne crossing'])
        scene = bpy.data.scenes.new('ECHO • Nocturne crossing')
        bpy.context.window.scene = scene
    if scene.world is None:
        scene.world = bpy.data.worlds.new('NB01')
    models = bpy.data.collections.new('nb01-models')
    guides = bpy.data.collections.new('nb01-guides')
    scene.collection.children.link(models)
    scene.collection.children.link(guides)

    crossing = three_matrix(GUIDES['crossing'])
    bridge = to_object(build_bridge(), models)
    track = to_object(build_track(), models, crossing)
    car_mesh = build_car()
    cars = [to_object(car_mesh, models, crossing @ Matrix.Translation((-5.55, 0, 0)))]
    cab = to_object(build_cab(), models, crossing)

    emitter = [three_matrix(d['matrix']) for d in GUIDES['emitters']]
    housing = [three_matrix(d['matrix']) for d in GUIDES['housings']]
    walls = [Matrix.Translation([(a + b) / 2 for a, b in zip(*d['box'])]) @ Matrix.Diagonal((*[b - a for a, b in zip(*d['box'])], 1))
              for d in GUIDES['context'] if 'box' in d and d['name'] != 'nocturne-haze-bridge']
    old_boxes = [three_matrix(d['matrix']) for d in GUIDES['replaced'] if d['name'] not in ('nocturne-bridgeBeam', 'nocturne-bridgeRail', 'deck')]
    deck = next(d for d in GUIDES['replaced'] if d['name'] == 'deck')
    old_boxes.append(Matrix.Translation([(a + b) / 2 for a, b in zip(*deck['box'])])
                     @ Matrix.Diagonal((*[b - a for a, b in zip(*deck['box'])], 1)))
    lamps_at = crossing @ Matrix.Translation((4.5, 0, 0))
    train_lamps = [lamps_at @ box_matrix(*lamp) for lamp in crossing_lamps()]
    old_train = [lamps_at @ box_matrix(*part) for part in crossing_old_train()]

    lamp_objects = [boxes_object('guide-emitters', emitter, guides),
                    boxes_object('guide-housings', housing, guides, (.2, .2, .2, 1)),
                    boxes_object('guide-walls', walls, guides, (.1, .1, .12, 1))]
    old = [boxes_object('guide-old-structure', old_boxes, guides, (.5, .5, .1, 1)),
           to_object(old_bridge_profiles(), guides), boxes_object('guide-old-train', old_train, guides, (.5, .5, .1, 1))]
    train_glass = boxes_object('guide-train-lamps', train_lamps, guides, (1, .6, .1, 1))
    for obj in old:
        obj.hide_render = True

    # Train in the review position for the visibility check, matching the browser capture.
    carriage = [to_object_copy(cars[0], models, crossing @ Matrix.Translation((4.5 - 5.55 - k * 8.1, 0, 0)), f'check-car-{k}')
                for k in range(3)]
    check_cab = to_object_copy(cab, models, lamps_at, 'check-cab')
    bpy.context.view_layer.update()
    cameras = [Vector((x, 1.2 + y, 5)) for x, y in ((0, 0), (-0.4, 0), (0.4, 0), (0, -0.21), (0, 0.21))]
    before = bvh([old[0], old[1], lamp_objects[1], lamp_objects[2], old[2]])
    after = bvh([bridge, track, *carriage, check_cab, lamp_objects[1], lamp_objects[2]])
    groups = {'ribs': [m for d, m in zip(GUIDES['emitters'], emitter) if d['name'] == 'nocturne-steel-rib'],
              'bridge segments': [m for d, m in zip(GUIDES['emitters'], emitter) if d['name'].startswith('nocturne-bridge')],
              'chevrons': [m for d, m in zip(GUIDES['emitters'], emitter) if d['name'] == 'chevron'],
              'train lamps': train_lamps}
    report = {'visibility': {}, 'meshes': {}}
    for name, boxes in groups.items():
        # Only the train body can hide its own lamps; drop the shell from the "before" set for other groups.
        report['visibility'][name] = {'before': visible_fraction(boxes, before, cameras), 'after': visible_fraction(boxes, after, cameras)}
    for obj in carriage + [check_cab]:
        bpy.data.objects.remove(obj)
    for obj in (bridge, track, cars[0], cab):
        report['meshes'][obj.name] = {'vertices': len(obj.data.vertices),
                                      'triangles': sum(len(p.vertices) - 2 for p in obj.data.polygons)}
    print(json.dumps(report, indent=1))

    if not OUT:
        return report
    for obj in old + [train_glass]:
        bpy.data.objects.remove(obj)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 128
    scene.cycles.device = 'CPU'
    images = {}
    for key, size in (('bridge', 1024), ('track', 512), ('train', 1024)):
        images[key] = bpy.data.images.new(f'crossing-{key}-ao', size, size, alpha=False)
        images[key].colorspace_settings.name = 'Non-Color'
    bridge.data.materials.append(ao_material('crossing-bridge', images['bridge'], 0.6, 0.45))
    track.data.materials.append(ao_material('crossing-track', images['track'], 0.46, 0.29))
    train_material = ao_material('crossing-train', images['train'], 0.46, 0.29)
    cars[0].data.materials.append(train_material)
    cab.data.materials.append(train_material)
    unwrap([bridge])
    unwrap([track])
    unwrap([cars[0], cab])
    # Bridge contact shading includes the ribs, lights and walls that stay in code. The train
    # only passes over the bridge, so neither shades the other.
    fixed = lamp_objects
    bake([bridge], images['bridge'], 0.6, [track, *fixed])
    bake([track], images['track'], 0.4, [bridge, *fixed])
    neighbours = [to_object_copy(cars[0], models, crossing @ Matrix.Translation((-5.55 - 8.1, 0, 0)), 'bake-neighbour')]
    glass = boxes_object('bake-train-lamps', [crossing @ box_matrix(*lamp) for lamp in crossing_lamps()], guides)
    bpy.context.view_layer.update()
    bake([cars[0], cab], images['train'], 0.35, [*neighbours, glass])
    for obj in neighbours + [glass]:
        bpy.data.objects.remove(obj)
    # Export each piece in its own frame: the bridge in world space, the rest under the crossing group.
    for obj in (track, cab):
        obj.matrix_world = Matrix()
    cars[0].matrix_world = CONV @ Matrix.Translation((-5.55, 0, 0)) @ CONV.inverted()
    cars[0].name = 'crossing-train-car-0'
    for k in (1, 2):
        cars.append(to_object_copy(cars[0], models, Matrix.Translation((-5.55 - k * 8.1, 0, 0)), f'crossing-train-car-{k}'))
    OUT.mkdir(parents=True, exist_ok=True)
    select_only([bridge, track, cab, *cars])
    bpy.ops.export_scene.gltf(filepath=str(OUT / 'crossing.glb'), export_format='GLB', use_selection=True,
                              export_apply=True, export_texcoords=True, export_normals=True,
                              export_vertex_color='MATERIAL', export_image_format='JPEG', export_jpeg_quality=72,
                              export_yup=True, export_materials='EXPORT', export_animations=False,
                              export_cameras=False, export_lights=False, export_extras=False)
    report['bytes'] = (OUT / 'crossing.glb').stat().st_size
    evidence = ROOT / 'docs/evidence/nocturne/nb01'
    evidence.mkdir(parents=True, exist_ok=True)
    (evidence / 'blender-report.json').write_text(json.dumps(report, indent=1) + '\n')
    for key, image in images.items():
        image.filepath_raw = str(evidence / f'ao-{key}.jpg')
        image.file_format = 'JPEG'
        image.save(quality=88)
    print('NB01 exported', report['bytes'], 'bytes')
    return report


def to_object_copy(source, collection, matrix, name):
    obj = bpy.data.objects.new(name, source.data)
    collection.objects.link(obj)
    obj.matrix_world = CONV @ matrix @ CONV.inverted()
    return obj


main()
