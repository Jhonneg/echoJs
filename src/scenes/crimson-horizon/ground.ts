// The valley: sharp mountains either side of a floor cut into slabs that fit together exactly.
// z is metres along the valley. The floor and its cracks repeat every PERIOD metres; the mountains
// never do. Pure numbers only, shared by the terrain worker, the scene and scripts/crimson-slabs.ts,
// which breaks the same slabs in Blender. Changing a shape here means running that script again.
import { gradientNoise as noise } from './noise.ts'

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
export const random = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
const ROWS = 16, ROW = 8.4
export const PERIOD = ROWS * ROW
/** Chunks divide the period, so the floor in every third chunk is the same. */
export const CHUNK_LENGTH = PERIOD / 3
export const HALF_WIDTH = 150
export const PIT_DEPTH = 11
const around = (z: number) => ((z % PERIOD) + PERIOD) % PERIOD
// Noise that joins up with itself: the last 40 m fade into what comes before the start.
function loop(x: number, z: number, fx: number, fz: number, seed: number, ox = 0) {
  const v = around(z), t = smooth(PERIOD - 40, PERIOD, v), a = noise(x * fx + ox, v * fz, seed)
  return t ? a * (1 - t) + noise(x * fx + ox, (v - PERIOD) * fz, seed) * t : a
}
export const floorHeight = (x: number, z: number) => .45 * loop(x, z, .06, .045, 41) + .16 * loop(x, z, .21, .17, 43)

function ridges(x: number, z: number, seed: number) {
  let weight = 1, amplitude = 1, sum = 0, total = 0
  for (let octave = 0; octave < 7; octave++) {
    const r = (1 - Math.abs(noise(x, z, seed + octave * 1013))) ** 2 * weight
    sum += r * amplitude; total += amplitude
    weight = Math.max(0, Math.min(1, r * 2.1))
    amplitude *= .5
    const turned = x * 1.72 + z * 1.06; z = z * 1.72 - x * 1.06; x = turned
  }
  return sum / total
}
/** What the banks and mountains add to the floor. Nothing within 25 m of the middle. */
export function rise(x: number, z: number) {
  const d = Math.abs(x)
  if (d < 25) return 0
  const half = 28 + 3 * noise(z * .02, 3.1, 97), seed = x < 0 ? 3157 : 9283, bank = smooth(half + 1, half + 34, d)
  const talus = 1.5 * smooth(half - 3, half + 9, d) * (1 + noise(x * .2, z * .2, 88))
  if (!bank) return talus
  const wx = x + 5 * noise(x * .03, z * .03, seed + 11), wz = z + 6 * noise(x * .027 + 8, z * .027, seed + 29)
  const tall = 9 + 19 * smooth(0, 60, d - half) + 8 * noise(z * .024, x < 0 ? 1.7 : 9.3, seed + 37)
  return talus + bank * ridges(52 + wx * .016 + 2.7, wz * .019 + 7.2, seed) ** 1.35 * tall * 2.05
}

type Point = [number, number]
/** Three numbers a vertex in `position` (from the slab's own middle, y up, -z ahead) and `normal`.
 * `part` is 0 on top and grows to 1 underneath; `edge` is metres to the rim. */
export interface Shape { position: Float32Array, normal: Float32Array, part: Float32Array, edge: Float32Array, index: Uint16Array }
export interface Cell { x: number, z: number, y: number, radius: number, thick: number, outer: boolean, outline: Point[] }

// Moving a point by noise that depends only on where it is keeps shared edges identical.
const tear = ([x, z]: Point): Point => [
  x + 1.5 * loop(x, z, .22, .22, 5) + .55 * loop(x, z, .8, .8, 6) + .2 * loop(x, z, 2.4, 2.4, 7),
  z + 1.5 * loop(x, z, .22, .22, 8, 9) + .55 * loop(x, z, .8, .8, 9, 9) + .2 * loop(x, z, 2.4, 2.4, 10, 9)]

/** One period of the floor. `outer` slabs stay put and hold the banks. */
export function createCells(): Cell[] {
  const r = random(4127), seeds: { p: Point, outer: boolean, copy: boolean }[] = [], cells: Cell[] = []
  for (let j = 0; j < ROWS; j++) for (let i = -6; i <= 6; i++) {
    const z = (j + .5 + .75 * (r() - .5)) * ROW, x = (i + (j % 2 ? .25 : -.25) + .75 * (r() - .5)) * 6.6
    if (r() < .16) continue // merges into its neighbours, for a few much larger slabs
    seeds.push({ p: [x, z], outer: Math.abs(i) >= 4, copy: false })
  }
  for (const s of [...seeds]) for (const k of [-1, 1]) if (k < 0 ? s.p[1] > PERIOD - 40 : s.p[1] < 40) seeds.push({ p: [s.p[0], s.p[1] + k * PERIOD], outer: s.outer, copy: true })
  for (const s of seeds) {
    if (s.copy || Math.abs(s.p[0]) > 33) continue
    // Everything nearer to this seed than to any other.
    let poly: Point[] = [[s.p[0] - 16, s.p[1] - 18], [s.p[0] + 16, s.p[1] - 18], [s.p[0] + 16, s.p[1] + 18], [s.p[0] - 16, s.p[1] + 18]]
    for (const o of seeds) {
      if (o === s) continue
      const mx = (s.p[0] + o.p[0]) / 2, mz = (s.p[1] + o.p[1]) / 2, nx = o.p[0] - s.p[0], nz = o.p[1] - s.p[1], next: Point[] = []
      const side = (q: Point) => (q[0] - mx) * nx + (q[1] - mz) * nz
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], da = side(a), db = side(b)
        if (da <= 0) next.push(a)
        if (da * db < 0) { const t = da / (da - db); next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) }
      }
      poly = next
      if (!poly.length) break
    }
    if (poly.length < 3) continue
    const outline: Point[] = []
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .4))
      for (let k = 0; k < n; k++) outline.push(tear([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]))
    }
    const x = outline.reduce((v, q) => v + q[0], 0) / outline.length, z = outline.reduce((v, q) => v + q[1], 0) / outline.length
    const radius = outline.reduce((v, q) => v + Math.hypot(q[0] - x, q[1] - z), 0) / outline.length
    cells.push({ x, z, y: floorHeight(x, z), radius, thick: 1.5 + radius * .3 + r() * 1.1, outer: s.outer, outline })
    for (let k = 0; k < 6; k++) r()
  }
  return cells
}

// How far in, and how far down as a share of the thickness, each ring of a slab's broken side sits.
const SIDE: Point[] = [[1, 0], [.99, .05], [.985, .16], [.965, .28], [.97, .4], [.93, .5], [.9, .6], [.86, .68], [.76, .76], [.64, .82], [.5, .88], [.34, .95], [.17, .99], [0, 1]]
export const WHOLE = SIDE.length
/** A cut slab: a top that follows the ground exactly, and as many rings of its side as asked for. */
export function cutSlab(cell: Cell, top: number, sides: number): Shape {
  const { outline, x: cx, z: cz, y: y0, thick } = cell, n = outline.length, position: number[] = [], part: number[] = [], edge: number[] = [], index: number[] = []
  const ring = (scale: number, drop: number, p: number, rough: number) => {
    for (const [x, z] of outline) {
      const dx = x - cx, dz = z - cz, px = cx + dx * scale, pz = cz + dz * scale
      const facet = Math.abs(noise(px * .5 + drop * .25, pz * .5 + drop * .6, 31)) * 2.2 - .7
      const lump = rough ? rough * (facet + .45 * noise(px * 1.4, pz * 1.4 + drop * 1.3, 32) + .2 * noise(px * 3.6 + drop, pz * 3.6, 33)) : 0
      const k = scale * (1 + lump * .11)
      position.push(dx * k, floorHeight(px, pz) - y0 - drop - lump * .75, -dz * k)
      part.push(p); edge.push(Math.hypot(dx, dz) * (1 - scale))
    }
  }
  for (let i = 0; i <= top; i++) ring((i / top) ** .8 * .993, 0, 0, 0)
  ring(1, .07, 0, 0) // a worn lip
  for (const [scale, drop] of SIDE.slice(0, sides)) ring(scale, Math.max(.07, drop * thick), Math.max(.02, drop), smooth(.03, .5, drop))
  const count = position.length / 3
  // The first ring is a single point, so its inner triangles would have no size.
  for (let j = 0; j < count / n - 1; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n
    if (j) index.push(a, b, c)
    index.push(b, d, c)
  }
  const normal = vertexNormals(position, index)
  let down = 0
  for (let i = n; i < n * top; i++) if (normal[i * 3 + 1] < 0) down++
  if (down > n * (top - 1) / 2) {
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
    for (let i = 0; i < normal.length; i++) normal[i] = -normal[i]
  }
  // The top takes the ground's own slope, so neighbouring slabs match.
  for (let i = 0; i < n * (top + 1); i++) {
    const x = cx + position[i * 3], z = cz - position[i * 3 + 2]
    const sx = (floorHeight(x - .3, z) - floorHeight(x + .3, z)) / .6, sz = (floorHeight(x, z + .3) - floorHeight(x, z - .3)) / .6, length = Math.hypot(sx, 1, sz)
    normal[i * 3] = sx / length; normal[i * 3 + 1] = 1 / length; normal[i * 3 + 2] = sz / length
  }
  return { position: new Float32Array(position), normal, part: new Float32Array(part), edge: new Float32Array(edge), index: new Uint16Array(index) }
}
function vertexNormals(p: ArrayLike<number>, index: ArrayLike<number>) {
  const normal = new Float32Array(p.length)
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    for (const k of [a, b, c]) { normal[k] += nx; normal[k + 1] += ny; normal[k + 2] += nz }
  }
  for (let i = 0; i < normal.length; i += 3) {
    const length = Math.hypot(normal[i], normal[i + 1], normal[i + 2])
    if (length > 1e-9) for (let k = 0; k < 3; k++) normal[i + k] /= length
    else normal[i + 1] = -1
  }
  return normal
}

function inside(poly: Point[], x: number, z: number) {
  let yes = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > z) !== (poly[j][1] > z) && x < (poly[j][0] - poly[i][0]) * (z - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) yes = !yes
  return yes
}

/** Everything the terrain worker needs, worked out once. */
export function createGround() {
  const cells = createCells(), fixed = cells.filter(c => c.outer).map(cell => ({ cell, shape: cutSlab(cell, 4, 10) }))
  // The mesh is finest where the ground opens. Everything beyond the slabs grows coarser.
  const xs: number[] = []
  for (let x = 0; x < HALF_WIDTH; x += .7 + Math.max(0, x - 34) * .014) xs.push(x)
  xs.push(HALF_WIDTH)
  const columns = [...xs.slice(1).reverse().map(x => -x), ...xs], rows = Math.round(CHUNK_LENGTH / .7), width = columns.length, dz = CHUNK_LENGTH / rows
  // The ground can open under every slab that can rise.
  const holes = new Uint8Array(width * rows * 3)
  for (const c of cells) if (!c.outer) for (const k of [-1, 0, 1]) {
    const reach = c.radius * 1.9, middle = c.z + k * PERIOD
    for (let j = Math.max(0, Math.ceil((middle - reach) / dz)); j < Math.min(rows * 3, (middle + reach) / dz); j++)
      for (let i = 0; i < width; i++) if (Math.abs(columns[i] - c.x) < reach && !holes[j * width + i] && inside(c.outline, columns[i], j * dz - k * PERIOD)) holes[j * width + i] = 1
  }
  const hole = (i: number, j: number) => holes[((j + rows * 3) % (rows * 3)) * width + i]
  return {
    cells,
    /** One chunk of ground with the fixed slabs whose middles lie in it. z runs from 0 to -CHUNK_LENGTH. */
    chunk(index: number): TerrainData {
      const start = index * CHUNK_LENGTH, third = ((index % 3) + 3) % 3, height = new Float64Array(width * (rows + 3))
      for (let j = -1; j <= rows + 1; j++) for (let i = 0; i < width; i++) height[(j + 1) * width + i] = floorHeight(columns[i], start + j * dz) + rise(columns[i], start + j * dz)
      const mine = fixed.filter(({ cell }) => cell.z >= third * CHUNK_LENGTH && cell.z < (third + 1) * CHUNK_LENGTH)
      const ground = width * (rows + 1), count = ground + mine.reduce((n, m) => n + m.shape.part.length, 0)
      const position = new Float32Array(count * 3), normal = new Float32Array(count * 3)
      // part (-1 for plain ground), metres to a slab's rim, and whether the ground here can drop away.
      const detail = new Float32Array(count * 3), index32: number[] = []
      for (let j = 0; j <= rows; j++) for (let i = 0; i < width; i++) {
        const k = j * width + i, at = k + width, l = Math.max(0, i - 1), r = Math.min(width - 1, i + 1), row = at - i
        const sx = (height[row + r] - height[row + l]) / (columns[r] - columns[l]), sz = (height[at + width] - height[at - width]) / (2 * dz), length = Math.hypot(sx, 1, sz)
        position.set([columns[i], height[at] - .07, -j * dz], k * 3); normal.set([-sx / length, 1 / length, sz / length], k * 3)
        // Close the slivers left between neighbours.
        const J = third * rows + j, open = hole(i, J) || (i && i < width - 1 && hole(i - 1, J) && hole(i + 1, J)) || (hole(i, J - 1) && hole(i, J + 1))
        detail.set([-1, 9, open ? 1 : 0], k * 3)
        if (i < width - 1 && j < rows) { const b = k + 1, c = k + width, d = c + 1; if ((i + j) % 2) index32.push(k, b, d, k, d, c); else index32.push(k, b, c, b, d, c) }
      }
      let at = ground
      for (const { cell, shape } of mine) {
        for (const v of shape.index) index32.push(at + v)
        for (let v = 0; v < shape.part.length; v++, at++) {
          const x = cell.x + shape.position[v * 3], z = cell.z - third * CHUNK_LENGTH - shape.position[v * 3 + 2]
          position.set([x, cell.y + shape.position[v * 3 + 1] + rise(x, start + z), -z], at * 3)
          normal.set(shape.normal.subarray(v * 3, v * 3 + 3), at * 3); detail.set([shape.part[v], shape.edge[v], 0], at * 3)
        }
      }
      return { position, normal, detail, index: new Uint32Array(index32) }
    },
  }
}
export interface TerrainData { position: Float32Array, normal: Float32Array, detail: Float32Array, index: Uint32Array }
