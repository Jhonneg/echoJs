"""One set of poses, used both for painted window silhouettes and for the solid crowd. Height 1, feet at 0."""
import math
def joints(pose, lean=0.):
    P = dict(rest=((-70, -118), (-110, -62)), stand=((-100, -84), (-80, -96)), up=((62, 84), (118, 96)), one=((-120, 70), (112, 94)), wave=((40, 100), (150, 60)), sway=((-140, 20), (-30, 150)), dj=((-62, 8), (-128, 60)), clap=((50, 118), (130, 62)))[pose]
    s = math.sin(lean); J = dict(hip=(0, .50), neck=(s * .33, .83), head=(s * .42, .925)); sh = {1: (.092 + s * .30, .80), -1: (-.092 + s * .30, .80)}; J['limbs'] = []
    for side, (a, b) in zip((1, -1), P):
        x, y = sh[side]; e = (x + .165 * math.cos(math.radians(a)), y + .165 * math.sin(math.radians(a))); h = (e[0] + .165 * math.cos(math.radians(b)), e[1] + .165 * math.sin(math.radians(b))); J['limbs'] += [((x, y), e, .036, .029), (e, h, .029, .022), (h, (h[0] + .03 * math.cos(math.radians(b)), h[1] + .03 * math.sin(math.radians(b))), .028, .018)]
        k = (side * .095 + s * .1, .27); f = (side * .10, .03); J['limbs'] += [((side * .055, .50), k, .058, .042), (k, f, .042, .028), (f, (f[0] + side * .05, .015), .028, .02)]
    J['limbs'] += [((-.055 + s * .02, .52), (-.072 + s * .28, .775), .046, .056), ((.055 + s * .02, .52), (.072 + s * .28, .775), .046, .056), ((0, .52), (s * .3, .78), .066, .066), ((s * .33, .80), (s * .40, .90), .034, .034)]; return J
