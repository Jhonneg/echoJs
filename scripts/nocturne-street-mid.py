"""Build NB05: the ground floor of Nocturne's mid-street walls, and the pillars and beams, as a baked glTF model.

Seven units repeat down both sides of the street: a shutter door and a leaf door, a louvred vent, a
junction box, the conduit run, a pillar and a beam. Each unit is one mesh, baked once into a shared
AO map and placed as linked copies (turned half a turn for the left side). Lights stay in code
(ArchitectureDetails.tsx, Street.tsx): this script keeps each part inside the envelope of the
boxes and profiles it replaces and checks from the camera that no light is hidden more than before.

The old parts sat in the 1.8x stretched street group, so they stood out from the wall 1.8 times
their drawn depth. The units keep that on-screen depth.

Preview from the app camera (Workbench, no bake or export):
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-street-mid.py -- --preview /tmp/mid.png [right]
Bake and export from the repo:
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-street-mid.py -- --out public/models/nocturne

Units are authored for the right-hand wall (inner face at x = 5.4 world metres) around z = 0.
"""
import sys
from math import floor, pi
from pathlib import Path

ROOT = Path(globals().get('NB_ROOT') or Path(__file__).resolve().parents[1])
sys.path.insert(0, str(ROOT / 'scripts'))
sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__
from mathutils import Matrix  # noqa: E402
from nocturne_blender import Model, bar, euler, i_section, publish  # noqa: E402
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = Path(ARGS[ARGS.index('--out') + 1]) if '--out' in ARGS else None
PREVIEW = Path(ARGS[ARGS.index('--preview') + 1]) if '--preview' in ARGS else None
CROPS = {'left': (560, 600, 440, 560), 'right': (1320, 600, 440, 560)}  # as in verify-nocturne-models.ts

S = 1.8  # STREET_SCALE
# ArchitectureDetails.tsx finishes, and NocturneScene.tsx's pillar colour.
STEEL, FRAME, RECESS, JAMB, SLAT = 0x343e46, 0x222c34, 0x090e13, 0x485661, 0x374656
VENT, BLADE, BOX, PILLAR, BOLT = 0x46515b, 0x414d59, 0x3a4753, 0x1a242c, 0x3e4a55
BAYS = range(5)
FIXTURES = {1: (-3, -18, -34), -1: (-13, -29, -44)}  # light fixture z on each side
NAME = 'street-mid-structure'


def bay_z(side, bay):
    return -2 - bay * 10 + (-2 if side == 1 else 0)


def place(side, z):
    """Right-hand units stand as authored; left-hand ones turn half a turn about the vertical."""
    return Matrix.Translation((0, 0, z)) @ (euler((0, pi, 0)) if side < 0 else Matrix())


# ---------------------------------------------------------------- units

def door_frame(m):
    """Jambs, header, sill, the dark opening, hinges and a latch; the old door's envelope."""
    for zc in (-.94, .94):
        m.box((5.075, 1.53, zc), (.65, 3.06, .16), JAMB)  # folded jamb, front at 4.75
        m.box((4.735, 1.53, zc), (.038, 3.02, .19), JAMB)  # its face plate
        for y in (.27, 1.55, 2.93):
            m.rivet((4.716, y, zc), (-1, 0, 0), .02, BOLT)
    m.box((5.075, 3.16, 0), (.65, .2, 2.06), STEEL)  # header
    m.box((4.733, 3.235, 0), (.034, .05, 2.06), STEEL)  # its drip edge
    m.box((4.70, 3.17, 0), (.03, .035, 1.82), FRAME)  # header seam
    m.box((5.22, .08, 0), (.36, .16, 1.7), FRAME)  # sill
    m.box((5.337, 1.5, 0), (.108, 3.0, 1.7), RECESS)  # the dark opening
    # Hinges on the jamb at +z (mirrored by the turn on the left), a latch at -z.
    for y in (.55, 1.55, 2.65):
        m.box((4.70, y, .94), (.054, .25, .16), FRAME)
        m.rod((4.645, y - .1, .87), (4.645, y + .1, .87), .028, STEEL, 6)
    m.box((5.11, 1.35, -.52), (.045, .38, .15), STEEL)
    for y in (1.27, 1.49):
        m.rod((5.09, y, -.52), (4.97, y, -.52), .012, STEEL, 4, caps=False)
    m.rod((4.97, 1.25, -.52), (4.97, 1.51, -.52), .016, STEEL, 6)


def shutter_door():
    m = Model(f'{NAME}-shutter-door')
    door_frame(m)
    # A curtain of 13 slats with shallow grooves, in the old slats' depth (x 5.13 to 5.225).
    pitch, outline = (2.795 - .205) / 13, []
    for i in range(13):
        y = .205 + i * pitch
        outline += [(y, -5.16), (y + .12 * pitch, -5.15), (y + .3 * pitch, -5.135), (y + .7 * pitch, -5.135),
                    (y + .88 * pitch, -5.15)]
    outline += [(2.795, -5.16), (2.795, -5.225), (.205, -5.225)]
    bar(m, outline, (0, 0, 0), 1.62, (0, -pi / 2, 0), lambda c, n: FRAME if n.x > .5 else SLAT)
    m.box((5.16, .23, 0), (.08, .06, 1.64), STEEL)  # bottom bar
    m.box((5.27, 2.93, 0), (.26, .26, 1.72), STEEL)  # roller box under the header
    for side in (-1, 1):
        m.box((5.2, 1.5, side * .835), (.12, 2.62, .05), FRAME)  # guide rails
    return m


def leaf_door():
    m = Model(f'{NAME}-leaf-door')
    door_frame(m)
    m.box((5.30, 1.5, 0), (.05, 2.72, 1.53), FRAME)  # leaf
    for y in (.8, 2.1):
        m.box((5.262, y, 0), (.026, 1.06, 1.31), STEEL)  # raised panels
        m.box((5.241, y, 0), (.016, .93, 1.18), FRAME)
    m.box((5.25, .22, 0), (.05, .2, 1.47), STEEL)  # kick plate, behind the low neon strips
    return m


def vent():
    """A louvred hood on a deep case; its blades stand proud of the case as the old ones did."""
    m = Model(f'{NAME}-vent')
    m.box((5.075, 1.6, 0), (.63, 1.3, 1.5), VENT, .03)
    m.box((4.735, 1.6, 0), (.072, 1.1, 1.3), RECESS)
    for side in (-1, 1):
        m.box((4.605, 1.6, side * .655), (.39, 1.19, .047), VENT)  # cheeks
        m.box((4.887, 1.6, side * .75), (.081, 1.24, .068), STEEL)  # folded seams
        for y in (-.51, 0, .51):
            m.rivet((4.887, 1.6 + y, side * .784), (0, 0, side), .03, BOLT)
        m.box((4.671, 1.6, side * .70), (.126, 1.3, .065), STEEL)  # rim
        for y in (1.06, 2.14):
            m.rivet((4.59, y, side * .69), (-1, 0, 0), .02, BOLT)
    for y in (.98, 2.22):
        m.box((4.671, y, 0), (.162, .065, 1.47), STEEL)
    # Blades: the old folded profile, in world metres.
    blade = [(-.105, -.058), (-.105, -.008), (.068, .053), (.068, .078), (.083, .078), (.083, .041), (-.089, -.02),
             (-.089, -.058)]
    for k in range(7):
        y0 = 1.12 + k * .16
        bar(m, [(y0 + y, -(2.561 + x) * S) for x, y in blade], (0, 0, 0), 1.26, (0, -pi / 2, 0), BLADE)
    return m


def junction_box():
    m = Model(f'{NAME}-junction')
    m.box((5.13, 3.75, 0), (.54, .62, .48), BOX, .02)
    m.box((4.85, 3.75, 0), (.02, .55, .41), RECESS)  # gasket
    m.box((4.814, 3.75, 0), (.045, .5, .36), STEEL)  # lid
    m.box((4.78, 3.72, .11), (.054, .13, .045), FRAME)  # latch
    for y in (3.57, 3.93):
        m.box((4.81, y, -.21), (.081, .09, .07), STEEL)  # hinge tabs
    m.box((5.166, 4.13, 0), (.144, .18, .08), STEEL)  # feed into the conduit
    return m


def conduit():
    m = Model(f'{NAME}-conduit')
    m.box((5.22, 4.1, 0), (.2, .11, 8.7), STEEL)  # trunking along the wall
    m.box((5.12, 4.1, 0), (.004, .03, 8.7), FRAME)  # lid seam
    for dz in (-2.9, 0, 2.9):
        m.box((5.21, 4.1, dz), (.23, .13, .08), FRAME)  # joint covers
    # Saddles stay clear of the violet strips' offsets from each bay on either side (0.3, 1.3, 1.7,
    # 2.3 and 3.3 m), whichever way the unit is turned.
    for dz in (-3.8, -.8, .8, 3.8):
        m.box((5.247, 4.1, dz), (.306, .27, .11), FRAME)  # saddles
        m.box((5.08, 4.1, dz), (.063, .15, .09), STEEL)
    return m


def pillar():
    """An I-column with its flange to the street, a base plate and knee braces up to the beam."""
    m = Model(f'{NAME}-pillar')
    column = Matrix.Translation((5.274, 0, 0)) @ euler((0, 0, pi / 2))
    m.prism(i_section(.504, .45, .03, .02), 0, 7.46, PILLAR, matrix=column)
    m.box((5.2, .015, 0), (.5, .03, .6), STEEL)
    for dz in (-.22, .22):
        m.box((5.0, .045, dz), (.05, .03, .05), BOLT)
        # Braces sit deeper than the violet strips (x 5.06 to 5.13) so they never cross their line of sight.
        m.rod((5.19, 7.0, dz), (5.19, 7.46, dz * 2.8), .025, PILLAR, 6)
    m.box((5.274, 7.45, 0), (.5, .02, .45), STEEL)  # cap plate under the beam
    return m


def beam():
    m = Model(f'{NAME}-beam')
    bar(m, i_section(.28, .5, .025, .015), (5.18, 7.6, 0), 9.8, (0, -pi / 2, 0), PILLAR)
    for dz in (-4.89, 4.89):
        m.box((5.18, 7.6, dz), (.5, .28, .02), STEEL)  # end plates
    for dz in (-2.45, 2.45):
        m.box((5.18, 7.6, dz), (.015, .23, .02), PILLAR)  # web stiffeners (hidden by the flange edge)
    return m


def units():
    """Each unit and its placements; the first placement is where its AO is baked."""
    doors = {'shutter': [], 'leaf': []}
    vents, boxes_, runs = [], [], []
    for side in (1, -1):
        for bay in BAYS:
            z = bay_z(side, bay)
            doors['shutter' if bay % 2 == 0 else 'leaf'].append(place(side, z))
            vents.append(place(side, z + 3.1))
            boxes_.append(place(side, z + 2.8))
            runs.append(place(side, z))
    pillars = [place(side, 2 - k * 10 + 4.6) for side in (1, -1) for k in range(6)]
    beams = [place(side, 2 - k * 10) for side in (1, -1) for k in range(6)]
    # Bake each at a right-hand bay well inside the street, with pavement and wall around it.
    order = lambda placements, k: placements[k:] + placements[:k]  # noqa: E731
    made = [(shutter_door(), order(doors['shutter'], 1)), (leaf_door(), doors['leaf']), (vent(), order(vents, 1)),
            (junction_box(), order(boxes_, 1)), (conduit(), order(runs, 1)), (pillar(), order(pillars, 2)),
            (beam(), order(beams, 2))]
    return [m for m, _ in made], {m.name: placements for m, placements in made}


# ---------------------------------------------------------------- guides from the old code

def old_parts():
    """The boxes and profiles this model replaces, as boxes (centre, size, rotation) in world metres."""
    parts = []

    def wall(side, depth, y, z, size):
        parts.append(((side * (3 - depth) * S, y, z), (size[0] * S, size[1], size[2]), None))

    def profile(side, x0, x1, depth, y, z, size_yz):
        """A profile at wallProfile depth, its local x extent [x0, x1] facing the wall."""
        lo, hi = (3 - depth + x0) * S, (3 - depth + x1) * S
        parts.append(((side * (lo + hi) / 2, y, z), (hi - lo, *size_yz), None))

    for side in (-1, 1):
        for bay in BAYS:
            z = bay_z(side, bay)
            wall(side, .035, 1.5, z, (.06, 3, 1.7))
            for edge in (-.94, .94):
                profile(side, -.19, .19, .19, 1.55, z + edge, (3.1, .23))
            wall(side, .19, 3.16, z, (.38, .2, 2.06))
            wall(side, .1, .08, z, (.2, .16, 1.7))
            wall(side, .12, 1.35, z - side * .52, (.12, .35, .055))
            if bay % 2 == 0:
                for slat in range(13):
                    if bay < 3:
                        profile(side, -.04, .013, .11, .3 + slat * .2, z, (.184, 1.62))
                    else:
                        wall(side, .075, .3 + slat * .2, z, (.08, .055, 1.6))
            vent_z = z + 3.1
            profile(side, -.369, .175, .18, 1.6, vent_z, (1.3, 1.6))  # case and its cheeks
            wall(side, .37, 1.6, vent_z, (.04, 1.1, 1.3))
            for slat in range(7):
                y = 1.12 + slat * .16
                if bay < 3:
                    profile(side, -.105, .083, .439, y, vent_z, (.136, 1.28))
                else:
                    wall(side, .4, y, vent_z, (.12, .07, 1.3))
            profile(side, -.15, .15, .15, 3.75, z + 2.8, (.62, .48))
            wall(side, .1, 4.1, z, (.13, .11, 8.7))
            if bay < 3:
                wall(side, .052, 1.5, z, (.025, 2.72, 1.53))
                if bay % 2 == 1:
                    for y in (.8, 2.1):
                        wall(side, .078, y, z, (.025, 1.06, 1.31))
                        wall(side, .094, y, z, (.018, .93, 1.18))
                for y in (.55, 1.55, 2.65):
                    wall(side, .39, y, z + side * .94, (.03, .25, .16))
                    wall(side, .42, y, z + side * .94, (.065, .18, .055))
                wall(side, .161, 1.35, z - side * .52, (.025, .38, .15))
                wall(side, .18, 1.25, z - side * .52, (.012, .055, .035))
                for y in (1.34, 1.49):
                    wall(side, .21, y, z - side * .52, (.13, .035, .045))
                wall(side, .27, 1.415, z - side * .52, (.035, .19, .045))
                wall(side, .12, .23, z, (.035, .22, 1.47))
                wall(side, .396, 3.17, z, (.018, .035, 1.82))
                for edge in (-.94, .94):
                    for y in (.27, 2.93):
                        wall(side, .395, y, z + edge, (.04, .065, .065))
                for edge in (-.7, .7):
                    wall(side, .405, 1.6, vent_z + edge, (.07, 1.3, .065))
                for y in (.98, 2.22):
                    wall(side, .405, y, vent_z, (.09, .065, 1.47))
                wall(side, .307, 3.75, z + 2.8, (.018, .55, .41))
                wall(side, .326, 3.75, z + 2.8, (.025, .5, .36))
                wall(side, .35, 3.72, z + 2.91, (.03, .13, .045))
                for y in (3.57, 3.93):
                    wall(side, .33, y, z + 2.59, (.045, .09, .07))
                wall(side, .13, 4.13, z + 2.8, (.08, .18, .08))
                for dz in (-3.7, -1.8, .6, 3.8):
                    wall(side, .085, 4.1, z + dz, (.17, .27, .11))
                    wall(side, .18, 4.1, z + dz, (.035, .15, .09))
        for k in range(6):
            z = 2 - k * 10
            parts.append(((side * 2.93 * S, 4, z + 4.6), (.28 * S, 8, .45), None))
            parts.append(((side * 2.88 * S, 7.6, z), (.3 * S, .28, 9.8), None))
    return parts


def lamps():
    """Code-driven lights on and beside the mid-street walls."""
    groups = {name: [] for name in ('wall windows', 'magenta panels', 'violet strips', 'violet accents', 'low strips',
                                    'cyan details', 'ledge windows', 'pavement lamps')}
    for side in (-1, 1):
        for bay in BAYS:
            window_z = bay_z(side, bay) + (2.1 if side == -1 else -1.9)
            groups['wall windows'] += [((side * 2.92 * S, 5.56 + row * .64, window_z - 1.12 + column * .75),
                                        (.08 * S, .54, .63), None) for column in range(4) for row in range(3)]
        for z in FIXTURES[side]:
            groups['magenta panels'].append(((side * 2.54 * S, 2.75, z), (.06 * S, 2.95, .96), None))
            groups['violet strips'].append(((side * 2.83 * S, 5.9, z - 1.3), (.04 * S, 5, .09), None))
            tilt = (1 if z % 2 == 0 else -1) * side * .6
            groups['violet accents'].append(((side * 2.85 * S, 8.35, z + 1.6), (.04 * S, 1.35, .09), (tilt, 0, 0)))
            groups['low strips'].append(((side * 2.87 * S, .32, z), (.04 * S, .045, 2.1), None))
            groups['cyan details'].append(((side * 2.62 * S, 4.75, z + 3), (.05 * S, .5, 1.35), None))
        for z in (-5.7, -10.9, -17.3, -27.1):
            groups['pavement lamps'].append(((side * 4.37, .38, z), (.058, .075, 1.4), None))
            groups['ledge windows'] += [((side * 5.03, 7.13, z - 1.18 + j * .47), (.074, .67, .34), None)
                                        for j in range(6) if (j + floor(z)) % 4 != 0]
        groups['pavement lamps'] += [((side * 4.075, .17, 1 - i * 1.14), (.03, .038, .66), None) for i in range(0, 26, 4)]
    return groups


def context():
    """Building faces, raised pavement, curbs, ledges and the floor: they shade the units and can hide lights."""
    parts = [((side * 8.4, 4.05, -23), (6, 8.1, 60), None) for side in (-1, 1)]
    parts += [((0, -.15, -23), (12, .3, 64), None)]
    for side in (-1, 1):
        parts.append(((side * 2.85 * S, .12, -23), (.3 * S, .24, 60), None))
        parts += [((side * 4.72, .151, 1 - i * 1.14), (1.26, .3, 1.12), None) for i in range(26)]
        parts += [((side * 4.77, 6.48, z), (1.36, .2, 3.53), None) for z in (-5.7, -10.9, -17.3, -27.1)]
    return parts


models, copies = units()
publish('street-mid', models, old_parts(), lamps(), context(), ROOT / 'docs/evidence/nocturne/nb05', 'ao-street-mid.jpg',
        OUT, PREVIEW, CROPS[ARGS[-1]] if PREVIEW and ARGS[-1] in CROPS else CROPS['left'], copies=copies)
