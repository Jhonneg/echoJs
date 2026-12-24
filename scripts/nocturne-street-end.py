"""Build NB04: the end of Nocturne's street and the cables across it, as a baked glTF model.

The end wall, a small station entrance under it (which replaced the old barred gate) and the
service shaft above it, plus seven overhead cables (the four that were tubes in
ArchitectureDetails.tsx and three new spans beyond the bridge). Lights stay in code
(Atmosphere.tsx's doorway light and sign, the shaft's cyan panes): this script fits unlit
structure around them and reports how much of each the camera sees. "Before" is the old gate.

The structure is baked (AO, 512 px: the end sits 57 m away in heavy fog); the cables are a second
object with vertex colour only.

Preview from the app camera (Workbench, no bake or export):
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-street-end.py -- --preview /tmp/end.png [cables]
Bake and export from the repo:
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-street-end.py -- --out public/models/nocturne

Everything is in three.js world metres (Y up). The old boxes sat in the 1.8x stretched street
group; their x values are multiplied out here.
"""
import sys
from math import asin, atan2, cos, pi, radians, sin
from pathlib import Path

ROOT = Path(globals().get('NB_ROOT') or Path(__file__).resolve().parents[1])
sys.path.insert(0, str(ROOT / 'scripts'))
sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__
from mathutils import Matrix, Vector  # noqa: E402
from nocturne_blender import Model, bar, c_section, euler, i_section, publish  # noqa: E402
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = Path(ARGS[ARGS.index('--out') + 1]) if '--out' in ARGS else None
PREVIEW = Path(ARGS[ARGS.index('--preview') + 1]) if '--preview' in ARGS else None
CROPS = {'gate': (960, 700, 420, 400), 'cables': (780, 600, 760, 520)}  # as in verify-nocturne-models.ts

S = 1.8  # STREET_SCALE
# The old end-wall, post and steel colours (NocturneScene.tsx, ArchitectureDetails.tsx), plus seams,
# concrete, cable black and bolts.
WALL, POST, STEEL, FRAME, RECESS = 0x141e27, 0x283640, 0x343e46, 0x222c34, 0x090e13
SEAM, CONCRETE, CABLE, NOSING, CERAMIC = 0x1b2731, 0x1f2a33, 0x0b1015, 0x56616a, 0x4a4e52
FACE = -51.5  # front of the end wall
SHAFT_X = 1.05 * S
WINDOWS = (6.45, 8.85, 11.25)  # spatial.ts GATE_WINDOWS
BARS = [S * (-1.02 + i * .226) for i in range(10)]
STREET_WALL = 5.4  # inner faces of the buildings
# The station entrance (metres). Atmosphere.tsx's lit panels use the same numbers: effects.ts DOORWAY.
STEP, FLOOR, SCREEN, DOOR = .17, .34, -51.2, 1.18  # step height, landing height, glazed front z, door jamb x
SIGN = (0, 4.42, 2.9, .5)  # centre x, y, width, height of the lit face
# Existing spans (ArchitectureDetails.tsx) and three new ones beyond the bridge, anchored clear of
# the side walls' windows and neon. Seen from the camera, each new span's low middle falls above
# the shaft, or in the dark bands between its windows, or just above the entrance's sign.
# (left height, lowest, right height, z at the middle, radius, skew)
OLD_SPANS = [(8.29, 8.12, 8.55, -1.05, .031, .6), (8.79, 8.44, 9.02, -1.25, .018, .6), (8.94, 8.41, 8.62, -.84, .022, .6),
             (5.68, 4.42, 5.22, -21, .032, .6)]
SPANS = OLD_SPANS + [(5.35, 4.75, 5.5, -12.4, .034, .4), (6.2, 5.37, 5.9, -32.6, .036, .4), (7.5, 7.05, 7.35, -32.9, .02, .4),
                     (5.3, 4.45, 5.5, -42.6, .04, .4)]
ANCHOR = 5.08  # where a cable meets its insulator; the old tubes ended at 5.22


def i_column(m, at, height, depth, width, color):
    """An I-column standing on `at` (x, y0, z): flanges facing the street, web running back."""
    section = [(w, d) for d, w in i_section(depth, width, .022, .014)]
    m.prism(section, 0, height, color, matrix=_column(at))


def _column(at):
    """Place a prism extruded along x so that it stands up the y axis from `at`."""
    return Matrix.Translation(at) @ euler((0, 0, pi / 2))


# ---------------------------------------------------------------- the model

def build_wall(m):
    m.box((0, 9, -52), (27, 18, 1), WALL)
    # Plinth, a ledge at the shaft's foot and vertical seams, kept off the entrance and the shaft.
    for side in (-1, 1):
        m.box((side * 4.1, .25, FACE + .05), (3.2, .5, .1), CONCRETE)
        m.box((side * 4.1 if side < 0 else 4.8, 4.92, FACE + .06), (2.6 if side < 0 else 1.4, .12, .12), SEAM)
    for x in (-4.3, -2.95, 4.65):
        m.box((x, 8.25, FACE + .02), (.05, 15.5, .04), SEAM)
    # Two pipes up the left of the wall and one on the right, on saddle brackets.
    for x, r, z in ((-3.5, .07, FACE + .13), (-3.78, .045, FACE + .1), (4.95, .06, FACE + .12)):
        m.rod((x, .55, z), (x, 15.6, z), r, STEEL, 8, caps=False)
        for y in (1.6, 4.1, 6.6, 9.1, 11.6, 14.1):
            m.box((x, y, FACE + .04), (r * 2 + .1, .06, .1), FRAME)
    m.box((-3.6, .9, FACE + .14), (.6, .7, .26), STEEL)  # meter box where the pipes come down
    m.box((-3.6, .9, FACE + .275), (.52, .6, .02), FRAME)


def build_entrance(m):
    """A small station entrance in front of the wall: steps, a canopy on two piers, glazed screens
    either side of two open doors, ticket barriers and the frame of a lit sign."""
    # Two steps up to a landing, each with a paler nosing that catches the door light.
    for width, top, front in ((6.6, STEP, -48.9), (5.9, FLOOR, -49.3)):
        m.box((0, top - STEP / 2, (front + FACE) / 2), (width, STEP, front - FACE), CONCRETE)
        m.box((0, top - .02, front + .012), (width, .04, .03), NOSING)
    for side in (-1, 1):
        x = side * 2.55
        m.box((x, (FLOOR + 3.7) / 2, -50.3), (.32, 3.7 - FLOOR, .32), POST, .03)
        m.box((x, FLOOR + .11, -50.3), (.42, .22, .42), STEEL, .02)
        m.box((x, 3.62, -50.3), (.44, .1, .44), STEEL)
    # Canopy: a slab with a deep front lip, ribs under it and a downpipe at the left.
    m.box((0, 3.82, -50.28), (6.7, .12, 2.44), STEEL)
    m.box((0, 3.84, -49.05), (6.78, .3, .07), FRAME, .015)
    for side in (-1, 1):
        m.box((side * 3.36, 3.84, -50.28), (.07, .24, 2.4), FRAME)
    for x in (-2.1, -.7, .7, 2.1):
        m.box((x, 3.72, -50.28), (.07, .09, 2.3), FRAME)
    m.rod((-3.2, .1, FACE + .1), (-3.2, 3.78, FACE + .1), .045, STEEL, 8, caps=False)
    # The glazed front: outer jambs, door jambs, a head, a transom and one rail across each screen.
    for side in (-1, 1):
        m.box((side * 2.1, (FLOOR + 3.62) / 2, SCREEN), (.2, 3.62 - FLOOR, .16), POST)
        m.box((side * DOOR, (FLOOR + 3.62) / 2, SCREEN), (.1, 3.62 - FLOOR, .16), POST)
        m.box((side * 1.62, 1.22, SCREEN), (.82, .07, .1), STEEL)
        m.box((side * 1.62, FLOOR + .2, SCREEN), (.82, .4, .1), STEEL)
    m.box((0, 3.62, SCREEN), (4.4, .16, .2), POST)
    m.box((0, 2.82, SCREEN), (4.2, .09, .12), POST)
    for side in (-1, 1):
        door_leaf(m, side)
    for x in (-.42, .42):  # ticket barriers just inside
        m.box((x, FLOOR + .5, -51.12), (.15, 1.0, .3), RECESS, .02)
    # Sign frame standing on the canopy; its lit face is in Atmosphere.tsx.
    x, y, w, h = SIGN
    m.box((x, y, -49.42), (w + .16, h + .16, .14), RECESS)
    for dy in (-1, 1):
        m.box((x, y + dy * (h / 2 + .04), -49.32), (w + .16, .08, .16), FRAME)
    for dx in (-1, 1):
        m.box((x + dx * (w / 2 + .04), y, -49.32), (.08, h + .16, .16), FRAME)
        m.box((x + dx * 1.1, 3.95, -49.42), (.08, .2, .08), STEEL)
    # Marks on the sign: a roundel and a line of blocks, too far off to be letters.
    m.rod((x - w / 2 + .3, y, -49.32), (x - w / 2 + .3, y, -49.25), .17, RECESS, 12)
    for k, width in enumerate((.34, .2, .42, .28)):
        m.box((x - .62 + sum((.34, .2, .42, .28)[:k]) + k * .13 + width / 2, y, -49.28), (width, .2, .05), RECESS)


def door_leaf(m, side):
    """A glazed leaf hinged on the door jamb and folded back in front of the side screen."""
    turn = radians(118)  # from closed, swinging out to the street
    along = Vector((-side * cos(turn), 0, sin(turn)))
    hinge = Vector((side * DOOR, 0, SCREEN + .1))
    rotation = (0, atan2(-along.z, along.x), 0)
    width, low, high = 1.08, FLOOR + .03, 2.74

    def part(u, y, size, color):
        at = hinge + along * u
        m.box((at.x, y, at.z), size, color, 0, rotation)
    for u in (.05, width - .05):
        part(u, (low + high) / 2, (.1, high - low, .05), STEEL)
    part(width / 2, high - .06, (width, .12, .05), STEEL)
    part(width / 2, low + .17, (width, .34, .05), STEEL)
    part(width / 2, 1.38, (width, .05, .09), NOSING)  # push bar


def build_shaft(m):
    m.box((SHAFT_X, 10.9, -51.26), (2.32 * S, 12.6, .55), FRAME)
    # Channel columns either side, flanges turned outwards.
    for side in (-1, 1):
        section = [(-side * o, d) for d, o in c_section(.24, .234, .02, .02)]
        m.prism(section, 0, 12.6, STEEL, matrix=_column((SHAFT_X + side * 1.881, 4.6, -50.9)))
    for h in WINDOWS:
        m.box((SHAFT_X, h, -50.94), (1.85 * S, 2.05, .12), RECESS)
        m.box((SHAFT_X, h + 1.07, -50.81), (3.6, .14, .32), STEEL)  # head
        m.box((SHAFT_X, h - 1.07, -50.79), (3.7, .1, .38), STEEL)  # sill
        m.box((SHAFT_X, h - 1.13, -50.61), (3.7, .03, .02), STEEL)  # drip
        for side in (-1, 1):
            m.box((SHAFT_X + side * 1.715, h, -50.88), (.1, 2.05, .2), STEEL)  # jambs
        for dx in (-.504, .504):
            m.box((SHAFT_X + dx, h, -50.83), (.12, 1.88, .1), FRAME)  # mullions between the panes
        for dy in (-.31, .31):
            m.box((SHAFT_X, h + dy, -50.83), (3.2, .07, .1), FRAME)
    # A ladder up the left of the shaft, from above the entrance to the top window.
    for x in (-.75, -.35):
        m.box((x, 9.95, -51.25), (.05, 10.1, .05), STEEL)
        for y in (5.4, 8.4, 11.4, 14.4):
            m.box((x, y, -51.37), (.04, .04, .2), STEEL)
    for k in range(15):
        y = 5.1 + k * .68
        m.rod((-.75, y, -51.25), (-.35, y, -51.25), .018, STEEL, 4, caps=False)


# ---------------------------------------------------------------- cables

def tube(m, points, radius, color=CABLE, sides=7):
    """A tube through `points`, its rings turned to each step's direction.

    Seven sides: at six, neighbouring faces meet at the 60 degree sharp-edge limit and every ring
    splits on export."""
    rings = []
    for i, p in enumerate(points):
        a, b = points[max(i - 1, 0)], points[min(i + 1, len(points) - 1)]
        t = (Vector(b) - Vector(a)).normalized()
        ref = Vector((0, 0, 1)) if abs(t.y) > .9 else Vector((0, 1, 0))
        u = t.cross(ref).normalized()
        v = t.cross(u)
        rings.append([Vector(p) + radius * (cos(k * 2 * pi / sides) * u + sin(k * 2 * pi / sides) * v) for k in range(sides)])
    m.loft(rings, color)


def span(left, low, right, z, skew, samples=20):
    """A hanging cable between the walls: lowest at the middle of the street, as the old tubes."""
    points = []
    for i in range(samples + 1):
        x = -ANCHOR + 2 * ANCHOR * i / samples
        end = left if x < 0 else right
        points.append((x, low + (end - low) * (x / ANCHOR) ** 2, z + skew * -x / ANCHOR))
    return points


def anchor(m, side, y, z):
    """Wall plate, arm and a three-disc insulator, ending where the cable starts."""
    wall = side * STREET_WALL
    m.box((wall - side * .015, y, z), (.03, .22, .16), FRAME)
    m.rod((wall - side * .03, y, z), (side * 5.24, y, z), .02, STEEL, 4, caps=False)
    for k in range(2):
        x = side * (5.205 - k * .06)
        m.rod((x + side * .018, y, z), (x - side * .018, y, z), .045, CERAMIC, 6)
    m.rod((side * 5.15, y, z), (side * ANCHOR, y, z), .012, STEEL, 4, caps=False)


def junction_box(m, side, y, z):
    x = side * (STREET_WALL - .08)
    m.box((x, y, z), (.16, .4, .3), STEEL)
    m.box((x - side * .085, y + .17, z), (.02, .04, .32), FRAME)
    m.rod((x, y - .2, z), (x, .9, z), .025, STEEL, 4, caps=False)  # conduit down the wall


def build_cables(m):
    for left, low, right, z, radius, skew in SPANS:
        tube(m, span(left, low, right, z, skew), radius)
        anchor(m, -1, left, z + skew)
        anchor(m, 1, right, z - skew)
    # Drop lines from two of the new spans down the walls into junction boxes.
    for side, top, z, box_y in ((1, 5.9, -33.0, 3.3), (-1, 5.3, -42.2, 3.0)):
        x0 = side * ANCHOR
        drop = [(x0, top, z), (side * 5.13, top - .35, z), (side * 5.2, top - 1.2, z), (side * 5.24, box_y + .6, z),
                (side * 5.25, box_y + .2, z)]
        tube(m, drop, .022)
        junction_box(m, side, box_y, z)


def build():
    m = Model('street-end-structure')
    build_wall(m)
    build_entrance(m)
    build_shaft(m)
    cables = Model('street-end-cables')
    build_cables(cables)
    return m, cables


# ---------------------------------------------------------------- guides from the old code

def old_parts():
    """The boxes this model replaces, as (centre, size, rotation), in world metres."""
    parts = [((0, 9, -52), (27, 18, 1), None), ((0, 4, -51.2), (2.8 * S, .2, .3), None)]
    parts += [((side * 1.3 * S, 2, -51.2), (.18 * S, 4, .3), None) for side in (-1, 1)]
    parts += [((x, 1.9, -51.25), (.075 * S, 3.65, .055), None) for x in BARS]
    parts += [((SHAFT_X, 10.9, -51.26), (2.32 * S, 12.6, .55), None)]
    parts += [((SHAFT_X + side * 1.11 * S, 10.9, -50.9), (.13 * S, 12.6, .24), None) for side in (-1, 1)]
    for h in WINDOWS:
        parts += [((SHAFT_X, h, -50.94), (1.85 * S, 2.05, .12), None)]
        parts += [((SHAFT_X, h + dy, -50.81), (2 * S, .12, .32), None) for dy in (-1.06, 1.06)]
    for left, low, right, z, radius, skew in OLD_SPANS:  # brackets, and the tubes as chains of boxes
        parts += [((side * 2.9 * S, y, z - side * .6), (.24 * S, .14, .2), None) for side, y in ((-1, left), (1, right))]
        points = [Vector(p) for p in span(left, low, right, z, skew, 40)]
        for a, b in zip(points, points[1:]):
            d = b - a
            parts.append(((a + b) / 2, (d.length, 2 * radius, 2 * radius), (0, atan2(-d.z, d.x), asin(d.y / d.length))))
    return parts


def lamps():
    """Code-driven lights at the street end and on the walls the cables cross."""
    side_windows = []
    for side in (-1, 1):
        for bay in range(5):
            z = -2 - bay * 10 + (-2 if side == 1 else 0)
            window_z = z + (2.1 if side == -1 else -1.9)
            side_windows += [((side * 2.92 * S, 5.56 + row * .64, window_z - 1.12 + column * .75), (.08 * S, .54, .63), None)
                             for column in range(4) for row in range(3)]
    return {
        'doorway light': [((0, 1.98, -51.4), (4.1, 3.28, .18), None)],
        'sign light': [((SIGN[0], SIGN[1], -49.32), (SIGN[2], SIGN[3], .04), None)],
        'shaft windows': [((SHAFT_X + dx * S, h + dy, -50.84), (.43 * S, .5, .06), None)
                          for h in WINDOWS for dx in (-.56, 0, .56) for dy in (-.62, 0, .62)],
        'side windows': side_windows,
        'side panels': [((side * 2.62 * S, 4.75, z + 3), (.05 * S, .5, 1.35), None)  # beside each light fixture
                        for side in (-1, 1) for z in ((-13, -29, -44) if side < 0 else (-3, -18, -34))],
    }


def context():
    """Buildings, pillars and floor: they shade the model and can hide the lights."""
    parts = [((side * (STREET_WALL + 3), 4.05, -23), (6, 8.1, 60), None) for side in (-1, 1)]
    parts += [((0, -.15, -23), (12, .3, 64), None)]
    parts += [((side * 2.93 * S, 4, 6.6 - k * 10), (.28 * S, 8, .45), None) for side in (-1, 1) for k in range(6)]
    return parts


structure, cables = build()
publish('street-end', structure, old_parts(), lamps(), context(), ROOT / 'docs/evidence/nocturne/station/entrance', 'ao-street-end.jpg',
        OUT, PREVIEW, CROPS[ARGS[-1]] if PREVIEW and ARGS[-1] in CROPS else CROPS['gate'], extra=cables,
        steps={'doorway light': 40, 'sign light': 40, 'shaft windows': 8}, ao_size=512)
