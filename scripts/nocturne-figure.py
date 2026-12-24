"""Build Nocturne's waiting figure: a person in a long coat under an umbrella, seen from behind.

Two pieces share one small ambient occlusion map: `figure-body` stands on the origin facing down the
street (negative Z), and `figure-umbrella` is authored around the hand that holds it, so the scene
can sway it (Figure.tsx places it at HAND). Modelled from scratch for a view of about 60 px.

Preview from the app camera, five metres away (Workbench, no bake or export):
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-figure.py -- --preview /tmp/figure.png
Bake and export from the repo:
  ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/nocturne-figure.py -- --out public/models/nocturne

Everything is in three.js metres (Y up).
"""
import sys
from math import cos, pi, sin
from pathlib import Path

ROOT = Path(globals().get('NB_ROOT') or Path(__file__).resolve().parents[1])
sys.path.insert(0, str(ROOT / 'scripts'))
sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__
from mathutils import Matrix, Vector  # noqa: E402
from nocturne_blender import Model, publish  # noqa: E402
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = Path(ARGS[ARGS.index('--out') + 1]) if '--out' in ARGS else None
PREVIEW = Path(ARGS[ARGS.index('--preview') + 1]) if '--preview' in ARGS else None

COAT, BELT, HAIR, SKIN, BOOT, TROUSER = 0x141a22, 0x0c1016, 0x0b0d12, 0x4a3a34, 0x0a0d11, 0x10151b
CLOTH, LINING, METAL = 0x17141f, 0x0e0d14, 0x3a434c
HAND = Vector((.15, 1.16, -.24))  # the grip on the umbrella; Figure.tsx FIGURE.hand
SIDES = 20


def ring(cx, y, cz, rx, rz, square=2.0, lean=0.0):
    """A closed outline at height y: an ellipse, or squarer as `square` grows."""
    points = []
    for k in range(SIDES):
        a = 2 * pi * k / SIDES
        c, s = cos(a), sin(a)
        x = rx * abs(c) ** (2 / square) * (1 if c >= 0 else -1)
        z = rz * abs(s) ** (2 / square) * (1 if s >= 0 else -1)
        points.append((cx + x, y + lean * x, cz + z))
    return points


def limb(m, points, radii, color, sides=10):
    """A tapering tube through `points`, one radius each."""
    rings = []
    for i, p in enumerate(points):
        a, b = Vector(points[max(i - 1, 0)]), Vector(points[min(i + 1, len(points) - 1)])
        t = (b - a).normalized()
        u = t.cross(Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((0, 1, 0))).normalized()
        v = t.cross(u)
        rings.append([Vector(p) + radii[i] * (cos(k * 2 * pi / sides) * u + sin(k * 2 * pi / sides) * v) for k in range(sides)])
    m.loft(rings, color)


def build_body():
    m = Model('figure-body')
    # Weight on the right leg; the left foot a little out and ahead.
    for x, z, knee in ((.085, .01, 0), (-.115, -.07, -.02)):
        limb(m, [(x, .5, 0), (x, .3, z + knee), (x, .1, z)], [.075, .062, .055], TROUSER)
        m.loft([ring(x, 0, z - .05, .052, .14, 2.6), ring(x, .05, z - .05, .054, .142, 2.6), ring(x, .09, z - .02, .053, .1),
                ring(x, .26, z, .062, .066)], BOOT)
    # A long coat: flared hem at mid-calf, belted waist, square shoulders.
    m.loft([ring(-.005, .37, .0, .262, .2), ring(-.005, .39, .0, .27, .208), ring(-.002, .62, .0, .243, .185), ring(0, .86, .0, .212, .163),
            ring(0, 1.0, .0, .188, .142), ring(0, 1.08, .0, .17, .125), ring(.0, 1.2, .0, .188, .132, 2.2), ring(0, 1.33, .0, .208, .135, 2.5),
            ring(0, 1.39, .0, .205, .122, 2.4), ring(0, 1.435, -.002, .165, .1, 2.2), ring(0, 1.475, -.005, .085, .07)], COAT)
    m.loft([ring(0, 1.055, 0, .183, .138), ring(0, 1.1, 0, .183, .138)], BELT)
    m.box((0, .64, .186), (.014, .52, .035), BELT, 0, (.095, 0, 0))  # back vent
    # Collar turned up against the rain, then neck and a short bob.
    m.loft([ring(0, 1.445, -.005, .095, .082), ring(0, 1.49, 0, .076, .072), ring(0, 1.535, .008, .088, .082), ring(0, 1.53, .0, .07, .062)], COAT)
    limb(m, [(0, 1.46, -.01), (0, 1.58, -.015)], [.055, .052], SKIN)
    m.loft([ring(0, 1.535, -.035, .05, .055), ring(0, 1.57, -.03, .072, .085), ring(0, 1.63, -.025, .08, .1), ring(0, 1.69, -.022, .076, .095),
            ring(0, 1.73, -.02, .045, .06)], SKIN)
    m.loft([ring(0, 1.55, .012, .07, .066), ring(0, 1.565, .012, .1, .09), ring(0, 1.6, .01, .106, .104), ring(0, 1.65, .006, .1, .108), ring(0, 1.7, .002, .088, .098),
            ring(0, 1.735, -.004, .066, .074), ring(0, 1.755, -.006, .024, .028)], HAIR)
    # Right arm raised to the handle, left hand in the coat pocket: both leave a gap at the waist.
    limb(m, [(.1, 1.4, 0), (.17, 1.378, 0), (.222, 1.32, .01), (.284, 1.17, .005), (.258, 1.14, -.09), (.17, 1.15, -.215)],
         [.045, .062, .066, .058, .054, .042], COAT)
    limb(m, [(.176, 1.15, -.21), (.14, 1.165, -.262)], [.036, .034], SKIN, 8)
    limb(m, [(-.1, 1.4, 0), (-.17, 1.378, 0), (-.226, 1.32, .01), (-.304, 1.14, .03), (-.28, 1.03, -.025), (-.205, .93, -.075)],
         [.045, .062, .066, .058, .054, .047], COAT)
    return m


def build_umbrella():
    """Eight cloth panels on a tilted shaft, around the hand at the origin."""
    m = Model('figure-umbrella')
    foot, top = Vector((.012, -.13, -.02)), Vector((-.115, .95, .13))
    axis = (top - foot).normalized()
    m.rod(foot, top + axis * .05, .009, METAL, 6)
    m.rod(foot, foot + axis * .13, .016, BELT, 8)
    m.rod(top + axis * .03, top + axis * .09, .012, METAL, 6, .005)
    side = axis.cross(Vector((0, 0, 1))).normalized()
    ahead = axis.cross(side)
    # Rings from the crown to the rim: radius out, drop down the shaft. Between ribs the cloth
    # pulls in, and the rim lifts, which gives the scalloped edge.
    profile = [(.02, 0), (.17, .022), (.32, .078), (.46, .165), (.57, .27)]
    count = 32

    def canopy(offset):
        rings = []
        for r, drop in profile:
            points = []
            for k in range(count):
                between = sin(pi * (k % 4) / 4)  # 0 on a rib, 1 midway
                t = r / .57
                rr = r * (1 - .075 * between * t * t)
                d = drop - .035 * between * t ** 3 + offset
                a = 2 * pi * k / count + pi / 8
                points.append(top - axis * d + rr * (cos(a) * side + sin(a) * ahead))
            rings.append(points)
        return rings
    outer, inner = canopy(0), canopy(.007)
    m.loft(outer + inner[::-1], CLOTH, cap_start=True, cap_end=True)
    for k in range(8):  # stretchers from the runner to the ribs, and the rib tips
        a = 2 * pi * k / 8 + pi / 8
        out = cos(a) * side + sin(a) * ahead
        m.rod(top - axis * .34, top - axis * .125 + out * .33, .004, METAL, 4, caps=False)
        tip = top - axis * .27 + out * .57
        m.rod(tip, tip + out * .022 - axis * .012, .006, METAL, 4)
    return m


body, umbrella = build_body(), build_umbrella()
publish('figure', [body, umbrella], [], {}, [((0, -.05, 0), (3, .1, 3), None)], ROOT / 'docs/evidence/nocturne/station/figure', 'ao-figure.jpg',
        OUT, PREVIEW, (800, 600, 700, 840), ao_size=256, copies={'figure-umbrella': [Matrix.Translation(HAND)]})
