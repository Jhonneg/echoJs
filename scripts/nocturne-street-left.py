"""Build NB03: the left side of Nocturne's street as a baked glTF model.

The ORBIT shop's roller shutter and canopy, and the vending cabinet beside it. Lights stay in code
(Street.tsx, NeonAds.tsx): this script fits unlit steel around them, inside the footprint of the
boxes it replaces, and checks from the camera that none is hidden more than before.

Preview from the app camera (Workbench, no bake or export):
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-street-left.py -- --preview /tmp/left.png [cabinet]
Bake and export from the repo:
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-street-left.py -- --out public/models/nocturne

Everything is in three.js world metres (Y up): Street.tsx sits outside the stretched street group.
"""
import sys
from math import cos, pi, tan
from pathlib import Path

ROOT = Path(globals().get('NB_ROOT') or Path(__file__).resolve().parents[1])
sys.path.insert(0, str(ROOT / 'scripts'))
sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__
from nocturne_blender import Model, bar, c_section, i_section, publish  # noqa: E402
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = Path(ARGS[ARGS.index('--out') + 1]) if '--out' in ARGS else None
PREVIEW = Path(ARGS[ARGS.index('--preview') + 1]) if '--preview' in ARGS else None
CROPS = {'orbit': (0, 250, 900, 1100), 'cabinet': (440, 780, 320, 420)}  # as in verify-nocturne-models.ts

# Street.tsx palette, plus the old slat blue, a lighter panel tone and bolts.
STEEL, DARK, TRIM, BLACK, SLAT = 0x374968, 0x101729, 0x798caa, 0x070b14, 0x253047
PANEL, BOLT = 0x18223a, 0x4d5e7c
SHOP_Z, CAB_Z = -1.18, -4.42
TILT = -0.16  # canopy pitch, falling towards the street
WALL = -5.4  # inner face of the left-hand buildings: 3 m inside the 1.8x street group
SHELVES = [1.14 + i * .34 for i in range(3)]
PRODUCTS = [(y, CAB_Z + (j - 2.5) * .18) for y in SHELVES for j in range(6)]


def roof(x):
    """Centre line of the old canopy slab at street x."""
    return 3.64 + (x + 4.12) * tan(TILT)


def slat_tint(center, normal):
    if normal.x < -0.5 or abs(normal.z) > 0.5:
        return DARK  # back and ends, never seen
    return STEEL if int((center.y - .30) / ((3.315 - .30) / 29)) % 5 == 0 else SLAT


# ---------------------------------------------------------------- the model

def build_shutter(m):
    m.box((-4.58, 1.82, SHOP_Z), (0.39, 3.46, 4.6), DARK, 0.01)  # shop front behind the curtain
    # Roller curtain: 29 shallow slats with grooves between them, behind the ORBIT plane. A deeper
    # profile caught the shop light in bright bands that competed with the sign.
    pitch, outline = (3.315 - .30) / 29, []
    for i in range(29):
        y = .30 + i * pitch
        outline += [(y, 4.3125), (y + .12 * pitch, 4.305), (y + .3 * pitch, 4.30), (y + .7 * pitch, 4.30), (y + .88 * pitch, 4.305)]
    outline += [(3.315, 4.3125), (3.315, 4.345), (.30, 4.345)]
    bar(m, outline, (0, 0, SHOP_Z), 4.08, (0, -pi / 2, 0), slat_tint)
    for z in (0.88, -3.24):
        m.box((-4.32, 1.8075, z), (.08, 3.015, .04), PANEL, 0.004)  # guide rails
    m.box((-4.30, .33, SHOP_Z), (.07, .06, 4.10), STEEL, 0.005)  # bottom bar, behind the cyan strip
    m.box((-4.28, .32, SHOP_Z), (.05, .04, .08), BOLT, 0.004)  # floor lock
    for z in (-2.4, 0.0):
        for dz in (-.08, .08):
            m.rod((-4.265, .42, z + dz), (-4.235, .42, z + dz), .008, TRIM, 6)
        m.rod((-4.235, .42, z - .08), (-4.235, .42, z + .08), .01, TRIM, 8)
    # Shutter box under the header; the canopy's underside strip hangs from its front edge.
    m.box((-4.295, 3.3795, SHOP_Z), (.19, .129, 4.16), STEEL, 0.006)
    for z in (0.9, -3.26):
        m.box((-4.295, 3.3795, z), (.2, .14, .02), PANEL, 0.003)


def build_canopy(m):
    # Posts on base plates, a header beam across them, and the braces up to the rafters.
    for z in (0.98, -3.34):
        m.box((-4.30, 1.882, z), (.30, 3.124, .14), TRIM, 0.012)
        m.box((-4.375, .31, z), (.21, .02, .24), STEEL, 0.003)
        for dz in (-.08, .08):
            m.rivet((-4.42, .32, z + dz), (0, 1, 0), .012, BOLT)
        bar(m, i_section(.085, .10), (-3.93, 2.92, z), 1.52, (0, 0, .73), STEEL)
        m.box((-3.37, 3.47, z), (.12, .02, .12), STEEL, 0.002)
    bar(m, i_section(.2, .14), (-4.30, 3.544, SHOP_Z), 4.48, (0, -pi / 2, 0), STEEL)
    # Sheet roof on channel rafters, wall to fascia; two rafters sit on the brace lines.
    length = (5.38 - 3.265) / cos(TILT)
    for z in (1.30, 0.98, -0.20, -1.38, -2.56, -3.34, -3.66):
        x = (-5.38 - 3.265) / 2
        bar(m, [(a, z - .025 + b) for a, b in c_section(.12, .05)], (x, roof(x) + .035, 0), length, (0, 0, TILT), STEEL)
    x = (-5.38 - 3.092) / 2
    sheet = (5.38 - 3.092) / cos(TILT)
    m.box((x, roof(x) + .105, SHOP_Z), (sheet, .02, 5.06), lambda c, n: DARK if n.y < -0.5 else STEEL, 0.003, (0, 0, TILT))
    # Standing seams run out over the fascia, as the old ribs did.
    x = (-5.38 - 3.10) / 2
    for i in range(22):
        m.box((x, roof(x) + .135, 1.14 - i * .22), (sheet + .01, .04, .03), TRIM, 0.004, (0, 0, TILT))
    m.box((-5.355, roof(-5.355) + .02, SHOP_Z), (.05, .16, 5.06), STEEL, 0.004)  # wall ledger
    for z in (0.6, -1.18, -2.96):
        m.rivet((-5.33, roof(-5.33) + .02, z), (1, 0, 0), .012, BOLT)
    # Fascia channel carrying the cyan strip, with a box gutter and an outlet at the far end.
    bar(m, [(a, -0.085 + b) for a, b in c_section(.29, .17)], (-3.18, 3.35, SHOP_Z), 5.18, (0, -pi / 2, 0), DARK)
    bar(m, [(b, -a) for a, b in c_section(.10, .06)], (-3.22, 3.495, SHOP_Z), 5.18, (0, -pi / 2, 0), STEEL)
    m.rod((-3.22, 3.50, -3.72), (-3.22, 3.36, -3.72), .028, STEEL, 10)


def build_cabinet(m):
    m.box((-4.84, 1.35, CAB_Z), (1.06, 2.1, 1.47), DARK, 0.025)
    m.box((-4.7, 2.43, CAB_Z), (1.08, .12, 1.66), STEEL, 0.01)
    for side in (-1, 1):
        m.box((-4.25, 1.42, CAB_Z + side * .68), (.14, 1.92, .1), STEEL, 0.01)
    # Display: dark backing, a bezel, and shelves with price rails under the lit products.
    m.box((-4.29, 1.61, CAB_Z), (.05, 1.18, 1.18), BLACK)
    for y in (1.005, 2.215):
        m.box((-4.26, y, CAB_Z), (.10, .03, 1.26), PANEL, 0.004)
    m.box((-4.26, 2.305, CAB_Z), (.10, .13, 1.40), DARK, 0.004)  # header behind the cyan strip
    for y in SHELVES:
        m.box((-4.235, y + .019, CAB_Z), (.12, .012, 1.18), STEEL)
        m.box((-4.172, y, CAB_Z), (.016, .05, 1.18), TRIM, 0.003)
    for y, z in PRODUCTS:
        m.box((-4.22, y + .23, z), (.085, .04, .08), TRIM, 0.006)
    # Delivery bay: a recess, a flap swung in, its frame and the tray.
    m.box((-4.30, .77, CAB_Z), (.04, .28, .77), BLACK)
    m.box((-4.245, .84, CAB_Z), (.012, .16, .74), PANEL, 0.002, (0, 0, -.35))
    m.box((-4.27, .92, CAB_Z), (.08, .02, .80), PANEL, 0.003)
    m.box((-4.2, .64, CAB_Z), (.15, .045, .8), STEEL, 0.004)
    # Coin and keypad panel around the amber light.
    m.box((-4.278, .8975, CAB_Z - .5), (.065, .195, .16), PANEL, 0.005)
    for k in range(6):
        m.box((-4.243, .835 + (k // 3) * .03, CAB_Z - .54 + (k % 3) * .04), (.006, .02, .028), BOLT)
    # Plinth with vent slots, louvres on the side facing the street, and the feed to the wall.
    m.box((-4.23, .39, CAB_Z), (.17, .18, 1.48), STEEL, 0.006)
    for k in range(4):
        m.box((-4.144, .39, CAB_Z - .45 + k * .3), (.004, .04, .2), BLACK)
    for k in range(5):
        m.box((-4.84, 1.9 + k * .07, -3.682), (.5, .025, .012), PANEL, 0.003)
    m.rod((-5.2, 2.49, -3.9), (-5.2, 2.75, -3.9), .014, BLACK, 8)
    m.rod((-5.2, 2.75, -3.9), (-5.34, 2.75, -3.9), .014, BLACK, 8)
    m.box((-5.37, 2.75, -3.9), (.06, .14, .1), STEEL, 0.004)


def build():
    m = Model('street-left-structure')
    build_shutter(m)
    build_canopy(m)
    build_cabinet(m)
    return m


# ---------------------------------------------------------------- guides from Street.tsx

def old_parts():
    """The left-side boxes this model replaces, as (centre, size, rotation)."""
    parts = [((-4.58, 1.82, SHOP_Z), (0.39, 3.46, 4.6), None), ((-4.12, 3.64, SHOP_Z), (1.98, 0.23, 5.06), (0, 0, TILT)),
             ((-3.18, 3.35, SHOP_Z), (0.17, 0.29, 5.18), None)]
    parts += [((-4.34, 0.35 + i * 0.103, SHOP_Z), (0.085, 0.098, 4.08), (0, 0, -0.23)) for i in range(29)]
    parts += [((-4.1, 3.76, 1.14 - i * 0.22), (1.98, 0.058, 0.05), (0, 0, TILT)) for i in range(22)]
    for z in (0.98, -3.34):
        parts += [((-4.3, 1.77, z), (0.32, 3.3, 0.16), None), ((-3.93, 2.92, z), (1.52, 0.085, 0.12), (0, 0, 0.73))]
    parts += [((-4.84, 1.35, CAB_Z), (1.06, 2.1, 1.47), None), ((-4.29, 1.61, CAB_Z), (.05, 1.18, 1.18), None),
              ((-4.27, .77, CAB_Z), (.1, .28, .77), None), ((-4.2, .64, CAB_Z), (.15, .045, .8), None),
              ((-4.7, 2.43, CAB_Z), (1.08, .12, 1.66), None), ((-4.23, .39, CAB_Z), (.17, .18, 1.48), None)]
    parts += [((-4.25, 1.42, CAB_Z + side * .68), (.14, 1.92, .1), None) for side in (-1, 1)]
    parts += [((-4.22, y, CAB_Z), (.14, .05, 1.18), None) for y in SHELVES]
    parts += [((-4.22, y + .23, z), (.085, .04, .08), None) for y, z in PRODUCTS]
    return parts


def lamps():
    """Code-driven lights on and around the left side, grouped for the visibility check."""
    pavement = [((-4.04, .245, 1.34 - i * .72), (.068, .078, .61), None) for i in range(40) if -7.5 < 1.34 - i * .72 < 1.5]
    pavement += [((-4.075, .17, z), (.03, .038, .66), None) for z in (1, -3.56)] + [((-4.37, .38, -5.7), (.058, .075, 1.4), None)]
    return {
        'canopy strips': [((-4.14, 3.28, SHOP_Z), (.13, .07, 4.23), None), ((-3.09, 3.37, SHOP_Z), (.03, .042, 4.92), None),
                          ((-4.22, .31, SHOP_Z), (.07, .038, 4.23), None)],
        'ORBIT sign': [((-4.04, 1.84, -1.17), (.002, 2.29, 3.12), None)],
        'cabinet lights': [((-4.22, y + .13, z), (.1, .16, .088), None) for y, z in PRODUCTS]
                          + [((-4.18, 2.32, CAB_Z), (.04, .042, 1.24), None), ((-4.22, .93, CAB_Z - .5), (.05, .04, .13), None)],
        'pavement lamps': pavement,
    }


def context():
    """Neighbours that shade the model: the building face, the raised pavement and the nearest pillar."""
    return [((WALL - .3, 6, -10), (.6, 12, 28), None), ((-4.72, .15, -10), (1.26, .3, 28), None),
            ((-5.274, 4, -3.4), (.504, 8, .45), None)]


publish('street-left', build(), old_parts(), lamps(), context(), ROOT / 'docs/evidence/nocturne/nb03', 'ao-street.jpg',
        OUT, PREVIEW, CROPS[ARGS[-1]] if PREVIEW and ARGS[-1] in CROPS else CROPS['orbit'])
