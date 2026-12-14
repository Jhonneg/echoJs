"""Run in Blender's Python console. Save the printed JSON as redline/wing.json."""
import bpy
import json

# Author a deployed wing in its own scene. Millimetres in the car's local
# frame, before the shell shader compresses the body height.
scene = bpy.data.scenes.new("ECHO • Redline wing")
vertices, triangles = [], []
paint, rim, carbon, shadow, bronze = -0.92, -1.55, 0x281D35, 0x110E20, 0xAC6456


def loft(name, sections, finishes, cap):
    if sections[0][0][0] > sections[-1][0][0]:
        sections.reverse()
    count = len(finishes)
    faces = [tuple(reversed(range(count)))]
    colors = [cap]
    for row in range(len(sections) - 1):
        for i in range(count):
            a = row * count + i
            b = row * count + (i + 1) % count
            faces.append((a, b, b + count, a + count))
            colors.append(finishes[i])
    faces.append(tuple(range((len(sections) - 1) * count, len(sections) * count)))
    colors.append(cap)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x / 1000, -z / 1000, y / 1000)
                      for section in sections for x, y, z in section], [], faces)
    if mesh.validate():
        raise ValueError(name)
    mesh.update()
    scene.collection.objects.link(bpy.data.objects.new(name, mesh))
    mesh.calc_loop_triangles()
    offset = len(vertices)
    for v in mesh.vertices:
        x, y, z = v.co
        vertices.append([round(c * 1000) for c in (x, z, -y)])
    for tri in mesh.loop_triangles:
        triangles.append([colors[tri.polygon_index], *(offset + i for i in tri.vertices)])


# Swept shoulders, shallow central dip, sunlit bevel and dark trailing edge.
def blade(x, rise, sweep):
    return [(x, y + rise, z + sweep) for y, z in [
        (1372, 1780), (1396, 1810), (1410, 2005),
        (1401, 2040), (1362, 2040), (1358, 1830)]]


loft("Airfoil", [blade(x, rise, sweep) for x, rise, sweep in [
    (-940, 32, 40), (-790, 8, 22), (-520, 0, 0),
    (520, 0, 0), (790, 8, 22), (940, 32, 40)]],
    [rim, paint, rim, carbon, shadow, carbon], shadow)
for side in (-1, 1):
    loft("End fence", [[(side * x, y, z) for y, z in [
        (1370, 1820), (1442, 1880), (1450, 2090), (1362, 2075)]]
        for x in (927, 962)], [paint, rim, paint, shadow], carbon)
    loft("Sliding strut", [[(side * x, y, z) for y, z in [
        (880, 1810), (1368, 1880), (1368, 2010), (880, 1990)]]
        for x in (533, 605)], [shadow, carbon, bronze, shadow], carbon)

print(json.dumps(dict(vertices=vertices, triangles=triangles), separators=(',', ':')))
