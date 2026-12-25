import { BufferGeometry, Float32BufferAttribute, PlaneGeometry } from 'three'

// Each section is a rounded rectangle measured on the approved front elevation.
// Stitching the sections makes the metal lip, recessed bezel and control relief.
// UVs stay on the same part of the artwork at every viewing angle.
type Section = [left: number, top: number, right: number, bottom: number, radius: number, depth: number]

function shell(sections: Section[], cap = false) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const steps = 20
  const count = 4 * (steps + 1)
  function vertex(x: number, y: number, z: number) {
    positions.push(x - 836, 470 - y, z)
    uv.push(x / 1672, 1 - y / 941)
  }
  for (const [left, top, right, bottom, r, z] of sections) {
    const offset = positions.length / 3
    for (let corner = 0; corner < 4; corner++) {
      const x = corner === 0 || corner === 3 ? right - r : left + r
      const y = corner < 2 ? bottom - r : top + r
      for (let i = 0; i <= steps; i++) {
        const a = (corner + i / steps) * Math.PI / 2
        vertex(x + r * Math.cos(a), y + r * Math.sin(a), z)
      }
    }
    if (offset) {
      for (let i = 0; i < count; i++) {
        const a = offset + i, b = offset + (i + 1) % count
        indices.push(a - count, a, b, a - count, b, b - count)
      }
    }
  }
  if (cap) {
    const [l,t,r,b,,z] = sections[sections.length - 1]
    const center = positions.length / 3
    vertex((l+r)/2, (t+b)/2, z)
    for (let i = 0; i < count; i++) {
      indices.push(center, center - count + (i + 1) % count, center - count + i)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function faceplate() {
  return shell([
    [420,196,1252,730,21,-62],
    [420,196,1252,730,21,-12],
    [422,198,1250,728,20,-5],
    [427,203,1245,723,18,0],
    [438,213,1073,712,31,0],
    [445,221,1065,705,26,5],
    [451,226,1059,699,24,4],
    [466,237,1044,688,56,-12],
    [475,246,1036,679,74,-30],
  ])
}

export function controlPanel() {
  return shell([[1090,209,1241,717,9,0], [1093,212,1238,714,7,4]], true)
}

export function badge() {
  return shell([[1098,218,1231,275,4,4], [1100,220,1229,273,3,10]], true)
}

export function dial(y: number) {
  const ring = (r: number, depth: number): Section =>
    [1166-r, y-r, 1166+r, y+r, r, depth]
  return shell([ring(56,4), ring(54,9), ring(33,9), ring(31,29), ring(26,33)], true)
}

// The broadcast is a strictly planar insert. Only the clear cover bows out.
export function screen() {
  const plane = new PlaneGeometry(574, 446)
  const uv = plane.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (468 + uv.getX(i) * 574) / 1672, 1 - (686 - uv.getY(i) * 446) / 941)
  }
  return plane.translate(-81, 7, -32)
}

export function glass() {
  const pane = new PlaneGeometry(574, 446, 48, 36)
  const p = pane.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / 287, v = p.getY(i) / 223
    p.setZ(i, -31 + 29 * (1 - u*u) * (1 - v*v))
  }
  pane.translate(-81, 7, 0)
  pane.computeVertexNormals()
  return pane
}
