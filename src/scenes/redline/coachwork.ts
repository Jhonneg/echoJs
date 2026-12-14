import parts from './coachwork.json' with { type: 'json' }
import wing from './wing.json' with { type: 'json' }
import { Facets, type Point } from './shapes.ts'

// Blender parts share the same millimetre coordinates and paint codes as the wing.
function add(g: Facets, mesh: typeof wing, transform: (x: number, y: number, z: number) => Point) {
  const points = mesh.vertices.map(([x, y, z]) => transform(x / 1000, y / 1000, z / 1000))
  for (const [color, a, b, c] of mesh.triangles) g.tri(color, points[a], points[b], points[c])
}

export function addCoachwork(g: Facets) {
  for (const side of [-1, 1]) {
    function fit(mesh: typeof wing, offset = 0, height = 0) {
      add(g, mesh, (x, y, z) => [side * (x + offset), y + height, z])
    }
    fit(parts.haunch)
    fit(parts.lip)
    for (const x of [0.473, 0.752]) fit(parts.lens, x, 0.675)
    for (const x of [0.476, 0.635]) fit(parts.tip, x, 0.248)
    for (const x of [0.106, 0.248, 0.795]) fit(parts.diffuser, x)
  }
  const firstWingVertex = g.positions.length / 3
  add(g, wing, (x, y, z) => [x, y, z])
  return firstWingVertex
}

export function wheelBuffers() {
  const wheel = new Facets()
  for (const part of [parts.wheel, parts.hub]) add(wheel, part, (x, y, z) => [x, y, z])
  for (let i = 0; i < 7; i++) {
    const angle = i * 2 * Math.PI / 7
    const c = Math.cos(angle), s = Math.sin(angle)
    add(wheel, parts.spoke, (x, y, z) => [x, y * c - z * s, y * s + z * c])
  }
  return wheel.buffers()
}
