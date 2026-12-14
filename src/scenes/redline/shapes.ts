export type Point = [number, number, number]

// Flat facets with baked illustration colours. Negative red selects a
// paint swatch in the car shader instead of a fixed colour.
export class Facets {
  positions: number[] = []
  colors: number[] = []
  anchors: number[] = []
  anchor = 0
  blade = 0
  period = 500

  tri(color: number, ...points: [Point, Point, Point]) {
    for (const p of points) {
      this.positions.push(...p)
      if (color < 0) this.colors.push(color, 0, 0)
      else this.colors.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255)
      this.anchors.push(this.anchor, this.blade, this.period)
    }
  }

  quad(color: number, a: Point, b: Point, c: Point, d: Point) {
    this.tri(color, a, b, c)
    this.tri(color, a, c, d)
  }

  box(x: number, y: number, z: number, w: number, h: number, l: number, face: number, top = face, side = face) {
    const a = x - w / 2,
      b = x + w / 2,
      c = y - h / 2,
      d = y + h / 2,
      e = z - l / 2,
      f = z + l / 2
    this.quad(face, [a, c, f], [b, c, f], [b, d, f], [a, d, f])
    this.quad(face, [a, c, e], [b, c, e], [b, d, e], [a, d, e])
    this.quad(top, [a, d, e], [b, d, e], [b, d, f], [a, d, f])
    this.quad(side, [a, c, e], [b, c, e], [b, c, f], [a, c, f])
    for (const u of [a, b]) this.quad(side, [u, c, e], [u, d, e], [u, d, f], [u, c, f])
  }

  buffers() {
    return {
      position: new Float32Array(this.positions),
      tint: new Float32Array(this.colors),
      link: new Float32Array(this.anchors),
    }
  }
}
