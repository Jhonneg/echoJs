"""Build the RL07 detail meshes in an isolated Blender scene.

Run ALSOFT_DRIVERS=null blender -b -noaudio --factory-startup -P scripts/redline-car.py from the repo.
The browser mirrors and repeats these parts in the existing car batch.
"""
import bpy
import json
from math import cos, sin, tau
from pathlib import Path

scene = bpy.data.scenes.new("ECHO • Redline coachwork")
parts, objects = {}, {}
ink, carbon, violet, alloy, honey = 0x100D1B, 0x251D32, 0x554056, 0xB88773, 0xFFCE87
# Negative swatches use the car's selected enamel. Dimensions are millimetres.


def loft(key, rings, colors, *, caps=None, open_edge=False):
    """Stitch cross sections and preserve the face swatches through tessellation."""
    n = len(rings[0])
    faces, tints = [], []
    for j in range(len(rings) - 1):
        for i in range(n - int(open_edge)):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b+n, a+n))
            tints.append(colors[j][i] if isinstance(colors[j], list) else colors[j])
    if caps:
        faces.extend([list(reversed(range(n))), list(range(len(rings)*n-n, len(rings)*n))])
        tints.extend(caps)
    mesh = bpy.data.meshes.new(key)
    mesh.from_pydata([(x/1000, -z/1000, y/1000) for ring in rings for x,y,z in ring], [], faces)
    if mesh.validate():
        raise ValueError(key)
    mesh.update()
    mesh.calc_loop_triangles()
    obj = bpy.data.objects.new(key, mesh)
    scene.collection.objects.link(obj)
    vertices = [[round(v.co.x*1000), round(v.co.z*1000), round(-v.co.y*1000)] for v in mesh.vertices]
    triangles = [[tints[t.polygon_index], *t.vertices] for t in mesh.loop_triangles]
    parts[key] = dict(vertices=vertices, triangles=triangles)
    objects[key] = obj


# Shoulder crease flows from the glass to the upturned lip, then
# folds around the lamp recess. The central deck clears the moving wing.
def haunch(z, inner, shoulder, outer, h):
    return [(inner,h-35,z), (inner+26,h-3,z), (shoulder,h,z),
            (outer-28,h-36,z), (outer,h-106,z), (outer-5,min(775,h-130),z)]


loft("haunch", [haunch(*s) for s in [
    (690,694,865,967,943), (1100,744,924,1021,976),
    (1610,783,965,1058,991), (1960,812,957,1051,958),
    (2100,854,959,1035,947), (2180,914,950,1000,867)]],
    [[-0.54,-1.12,-1.57,-0.85,-0.46]]*5, open_edge=True)

loft("lip", [[(x,y+rise,z-sweep) for y,z in [
    (876,2070), (940,2070), (961,2170), (952,2216), (904,2222), (875,2192)]]
    for x,rise,sweep in [(0,0,0),(750,0,0),(930,15,6),(1000,7,34)]],
    [[-0.9,-1.18,-1.76,-0.82,carbon,ink]]*3, caps=(ink,-0.8))

# Recessed octagonal lens with a luminous perimeter and dark ruby centre.
def lens(w,h,c,z):
    return [(x,y,z) for x,y in [(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),
                               (w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c)]]


loft("lens", [lens(*r) for r in [
    (138,110,29,2196),(135,106,29,2221),(121,92,24,2228),
    (111,82,21,2235),(90,58,16,2235),(80,47,15,2229)]],
    [carbon,0x710F27,0xFC2826,[0xFF5332,0xFF7541,0xFF4826,0xFF8D54,
     0xFFDC94,0xFF9254,0xFF4826,0xFF6837],0xE8211B], caps=(ink,0x710B22))

# Tapered fins under the bumper and a rolled, double-wall exhaust outlet.
loft("diffuser", [[(x,y,z) for y,z in [
    (293,2090),(276,2245),(202,2270),(153,2200),(153,2050)]]
    for x in (-12,12)], [[carbon,violet,carbon,ink,ink]], caps=(ink,carbon))


def circle(count):
    return [tau*i/count for i in range(count)]


loft("tip", [[(r*cos(a),r*sin(a),z) for a in circle(20)]
    for r,z in [(66,2180),(76,2290),(72,2316),(58,2320),(52,2306),(52,2240)]],
    [[0x744452]*10+[carbon]*10,[alloy]*10+[violet]*10,[0xFFE7BE]*10+[0xCD9371]*10,
     violet,0x231425], caps=(ink,0x080613))

# Wheel in axle space. A dished rim, sidewall bevels and two tread channels.
loft("wheel", [[(x,r*cos(a),r*sin(a)) for a in circle(32)] for x,r in [
    (-187,299),(-164,338),(-140,346),(-66,346),(-58,340),(-50,346),
    (50,346),(58,340),(66,346),(140,346),(164,338),(187,299),
    (188,239),(196,229),(181,208),(165,201)]],
    [ink,carbon,ink,0x070510,ink,0x151120,0x070510,ink,ink,carbon,
     0x211A2B,ink,alloy,honey,violet], caps=(ink,0x161122))
loft("spoke", [[(x,y,z) for y,z in [(26,-21),(203,-3),(215,18),(190,32),(31,16)]]
    for x in (169,193)], [[violet,alloy,honey,carbon,violet]], caps=(carbon,0x895E55))
loft("hub", [[(x,r*cos(a),r*sin(a)) for a in circle(12)]
    for x,r in [(170,61),(195,56),(201,36)]], [violet,honey], caps=(ink,carbon))

# Stage the reusable parts in their fitted positions for inspection in Blender.
for key,position in {
    "lens": (.752,0,.675), "tip": (.635,0,.248),
    "diffuser": (.108,0,0), "wheel": (.847,-1.64,.346),
    "hub": (.847,-1.64,.346), "spoke": (.847,-1.64,.346),
}.items():
    objects[key].location = position

if bpy.app.background:
    Path("src/scenes/redline/coachwork.json").write_text(json.dumps(parts, separators=(",", ":"))+"\n")
print({key: len(part["triangles"]) for key, part in parts.items()})
