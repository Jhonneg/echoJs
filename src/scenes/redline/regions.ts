import { LOOP } from './drive.ts'
import { Facets, type Point } from './shapes.ts'

// Metres along the loop. The unmarked stretch on both sides of zero is Golden Plains.
export const canyon = [930, 2080] as const
export const lake = [2190, 3270] as const
export const pass = [3380, 4450] as const

// Sample at the world position for roadside details and at the car for the sky.
export const regionShader = `
float zone(float s,float start,float end){
  return smoothstep(start-110.,start+110.,s)*(1.-smoothstep(end-110.,end+110.,s));
}
vec3 regions(float metres){
  float s=mod(metres,${LOOP}.);
  return vec3(zone(s,${canyon[0]}.,${canyon[1]}.),
              zone(s,${lake[0]}.,${lake[1]}.),
              zone(s,${pass[0]}.,${pass[1]}.));
}
`

// Build sandstone out of uneven, concentric shelves. Each tower has one
// anchor so all of its faces recycle together beyond the horizon.
function mesa(g: Facets, x: number, height: number, width: number, random: () => number) {
  const sides = 11
  const crown = 0.81 + Math.sin(x * 5.1) * 0.36
  const slope = 0.085 * Math.cos(x)
  const corners = Array.from({ length: sides }, (_, i) => {
    const a = (i + random() * 0.4) * Math.PI * 2 / sides
    const radius = width * (0.64 + random() * 0.36)
    return { x: Math.cos(a) * radius, z: Math.sin(a) * radius, y: random() * 0.05 }
  })
  // Recess part of each face to leave ribs of harder sandstone. Keep the
  // original footprint and random sequence so neighbouring landmarks stay put.
  const outline = corners.flatMap((p, i) => {
    const q = corners[(i + 1) % sides]
    const t = 0.22 + p.y * 10
    const scale = 0.72 + q.y * 5
    return [p, {
      x: (p.x + t * (q.x - p.x)) * scale,
      z: (p.z + t * (q.z - p.z)) * scale,
      y: (p.y + q.y) / 2,
    }]
  })
  function ring(y: number, radius: number): Point[] {
    const r = radius * (1 + Math.max(y, 0) * (crown - 1))
    return outline.map((p, i) => {
      const notch = y > 0.8 && i % 5 === 0 ? (y - 0.8) * 0.55 : 0
      const h = y + p.y + y * slope * p.x / width - notch
      return [x + r * p.x, height * h, p.z * r]
    })
  }
  let lower = ring(-0.15, 1)
  const ledge = 0.29 + Math.sin(width * 3) * 0.13
  const upperLedge = 0.65 + Math.sin(x) * 0.11
  // Talus, recessed beds, sunlit shelves and an overhanging cap.
  for (const [y, radius, shade, light] of [
    [ledge - 0.06, 0.72, 0x692340, 0xda5430],
    [ledge, 0.68, 0x983845, 0xff9746],
    [ledge + 0.025, 0.54, 0xb5463e, 0xffb55d],
    [ledge + 0.055, 0.52, 0x411835, 0xa13832],
    [upperLedge, 0.48, 0x622043, 0xec6036],
    [upperLedge + 0.024, 0.5, 0x3b1530, 0xb43d31],
    [upperLedge + 0.055, 0.46, 0x9a3241, 0xff8441],
    [0.9, 0.42, 0x501733, 0xe05230],
    [0.926, 0.45, 0x36132b, 0xa53328],
    [0.99, 0.44, 0x80233c, 0xff783c],
    [1, 0.41, 0xb74742, 0xffb758],
  ]) {
    const upper = ring(y, radius)
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length
      const dx = outline[j].x - outline[i].x
      const dz = outline[j].z - outline[i].z
      // Light from the horizon and the open side of the canyon.
      const sunward = (dx - Math.sign(x) * dz) / Math.hypot(dx, dz)
      const face = sunward > 0.32
        ? light - (sunward > 1 ? 0 : 0x200d08)
        : shade - (sunward > -0.45 ? 0 : 0x200d08)
      g.quad(face, lower[i], lower[j], upper[j], upper[i])
    }
    lower = upper
  }
  for (let i = 0; i < lower.length; i++) {
    g.tri(0xeb6942, lower[i], lower[(i + 1) % lower.length], [x, height, 0])
  }
}

// A broken apron of fallen slabs bridges the open scrub and the cliff base.
function talus(g: Facets, side: number, width: number) {
  for (let i = 0; i < 9; i++) {
    const size = 0.5 + 0.5 * Math.sin(g.anchor * 5 + i * 8.3)
    const radius = 0.58 + size * 3.1
    const x = side * (10 + radius + width * (0.42 + 0.35 * Math.cos(i * 2 + g.anchor))) - 1.9
    const z = (i - 4) * 4.5 + 2 * Math.sin(g.anchor + i * 5)
    const h = radius * (0.47 + 0.28 * Math.sin(i * 4 + width))
    const a: Point = [x - side * radius, -0.4, z + radius * 0.3]
    const b: Point = [x + side * radius * 0.45, -0.4, z + radius]
    const c: Point = [x + side * radius, -0.4, z - radius * 0.7]
    const d: Point = [x - side * radius * 0.52, -0.4, z - radius]
    const p: Point = [x - side * radius * 0.75, h * 0.63, z]
    const q: Point = [x + side * radius * 0.26, h * (0.4 + size * 0.45), z + radius * 0.6]
    const r: Point = [x + side * radius * 0.52, h, z - radius * 0.35]
    g.quad(0x702338, a, b, q, p)
    g.quad(0x49182f, b, c, r, q)
    g.tri(0xda5833, a, p, d)
    g.tri(0xa13833, d, r, c)
    g.tri(0xec743b, p, q, r)
    g.tri(0xffa452, p, r, d)
  }
}

// The sun sits behind the trees, so their faces stay in shadow and the boughs
// that reach toward the road catch the light.
function trunk(g: Facets, x: number, h: number, width: number) {
  const toRoad = -Math.sign(x)
  g.quad(0x221326, [x - width, -0.3, 0], [x + width, -0.3, 0], [x + width * 0.25, h, 0], [x - width * 0.25, h, 0])
  g.tri(0x8a4250, [x + toRoad * width, -0.3, 0.02], [x + toRoad * width * 0.45, -0.3, 0.02], [x + toRoad * width * 0.25, h, 0.02])
}

type Growth = { tiers: number; boughs: number; spread: number; droop: number; bare: number }
const spruce: Growth = { tiers: 7, boughs: 7, spread: 0.15, droop: 0.055, bare: 0.1 }
const fir: Growth = { tiers: 5, boughs: 7, spread: 0.23, droop: 0.02, bare: 0.07 }
const sapling: Growth = { tiers: 3, boughs: 6, spread: 0.27, droop: 0.03, bare: 0.02 }
const distant: Growth = { tiers: 4, boughs: 5, spread: 0.18, droop: 0.04, bare: 0.1 }

function conifer(g: Facets, x: number, h: number, growth: Growth, random: () => number) {
  const { tiers, boughs, bare } = growth
  // Keep the lowest boughs behind the fence.
  const spread = Math.min(h * growth.spread * (0.8 + random() * 0.4), Math.abs(x + 1.9) - 7)
  const lean = (random() - 0.5) * h * 0.035
  trunk(g, x, h * 0.6, h * 0.013 + 0.04)
  const step = (1 - bare) / (tiers + 0.6)
  for (let tier = 0; tier < tiers; tier++) {
    const base = bare + tier * step
    const radius = spread * (1 - (tier / tiers) ** 1.25 * 0.86) * (0.84 + random() * 0.32)
    const centre = x + lean * base
    const crown: Point = [x + lean * Math.min(1, base + step * 1.65), h * Math.min(1, base + step * 1.65), 0]
    const turn = random() * Math.PI
    for (let i = 0; i < boughs; i++) {
      const a = turn + (i + random() * 0.35) * 2 * Math.PI / boughs
      const half = Math.PI / boughs * 1.08
      const reach = radius * (0.72 + random() * 0.38)
      const tip: Point = [centre + Math.cos(a) * reach, h * (base - growth.droop * (0.6 + random() * 0.8)), Math.sin(a) * reach]
      const fold = (at: number): Point =>
        [centre + Math.cos(at) * radius * 0.5, h * (base + step * 0.2), Math.sin(at) * radius * 0.5]
      const towardRoad = -Math.sign(x) * Math.cos(a)
      g.tri(towardRoad > 0.5 ? 0x3d2850 : 0x1b1833, fold(a - half), tip, crown)
      g.tri(towardRoad > 0.72 ? 0xa84d5a : towardRoad > 0.1 ? 0x30244a : 0x15142b, tip, fold(a + half), crown)
    }
  }
}

// A dead trunk with a few broken branches.
function snag(g: Facets, x: number, h: number, random: () => number) {
  trunk(g, x, h, h * 0.02 + 0.05)
  for (let i = 0; i < 6; i++) {
    const y = h * (0.35 + i * 0.1)
    const side = i % 2 ? 1 : -1
    const reach = h * (0.17 - i * 0.017) * (0.6 + random() * 0.6)
    g.tri(side * x < 0 ? 0x8a4250 : 0x2b1a30, [x, y - 0.09, 0], [x, y + 0.09, 0], [x + side * reach, y + reach * 0.4, reach * (random() - 0.5)])
  }
}

// Upright leaves around a dark heart, taller than the grass.
function shrub(g: Facets, x: number, size: number, random: () => number) {
  for (let i = 0; i < 7; i++) {
    const a = (i + random() * 0.7) * 2 * Math.PI / 7
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const reach = size * (0.35 + random() * 0.55)
    const w = size * 0.29
    const root: Point = [x + c * size * 0.12, -0.15, d * size * 0.12]
    const tip: Point = [x + c * reach, size * (1.15 - reach / size * 0.6), d * reach]
    const y = size * 0.42
    const [u, v] = [x + c * reach * 0.62, d * reach * 0.62]
    const lit = -Math.sign(x) * c > 0.3
    g.tri(0x261a38, root, [u - d * w, y, v + c * w], tip)
    g.tri(lit ? 0x74405c : 0x3c2847, root, tip, [u + d * w, y, v - c * w])
  }
}

function boulder(g: Facets, x: number, size: number, random: () => number) {
  const sides = 6
  const foot: Point[] = [], brow: Point[] = []
  for (let i = 0; i < sides; i++) {
    const a = (i + random() * 0.5) * 2 * Math.PI / sides
    const r = size * (0.8 + random() * 0.35)
    foot.push([x + Math.cos(a) * r, -0.2, Math.sin(a) * r])
    brow.push([x + Math.cos(a) * r * 0.62, size * (0.45 + random() * 0.3), Math.sin(a) * r * 0.62])
  }
  const top: Point = [x, size * 0.78, 0]
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    const towardRoad = -Math.sign(x) * (foot[i][0] + foot[j][0] - 2 * x) / size
    g.quad(towardRoad > 0.7 ? 0x8d4c63 : 0x33243f, foot[i], foot[j], brow[j], brow[i])
    g.tri(towardRoad > 0 ? 0xc9788a : 0x6a4868, brow[i], brow[j], top)
  }
}

// A fallen trunk lying at an angle, with a pale cut end toward the car.
function log(g: Facets, x: number, length: number, random: () => number) {
  const angle = (random() - 0.5) * 2
  const [c, d] = [Math.sin(angle) * length / 2, Math.cos(angle) * length / 2]
  const r = 0.3 + random() * 0.2
  const ring = (end: number) => Array.from({ length: 6 }, (_, i): Point => {
    const a = i * Math.PI / 3
    return [x + end * c + Math.cos(a) * r * Math.cos(angle), r * 0.7 + Math.sin(a) * r, end * d - Math.cos(a) * r * Math.sin(angle)]
  })
  const near = ring(1), far = ring(-1)
  const shades = [0x5c3350, 0x9a5264, 0x5c3350, 0x2a1930, 0x1d1428, 0x2a1930]
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6
    g.quad(shades[i], near[i], near[j], far[j], far[i])
    g.tri(i < 3 ? 0xb87468 : 0x8d5059, near[i], near[j], [x + c, r * 0.7, d])
  }
}

// Groves and clearings alternate along the pass, out of step on the two sides.
function growthAt(s: number, side: number) {
  return 0.5 + 0.5 * Math.sin(s * 0.047 + side * 1.4) * Math.sin(s * 0.019 + side)
}

function forest(g: Facets, side: number, random: () => number) {
  const place = (s: number, scatter: number) => g.anchor = Math.min(s + random() * scatter, pass[1] - 0.01)
  for (let s = pass[0]; s < pass[1];) {
    const dense = growthAt(s, side)
    place(s, 4)
    // Small trees stand near the road and tall ones behind them, so the peaks stay in view.
    const depth = random() ** 0.8
    const x = side * (10 + depth * 21) - 1.9
    const h = (6 + 13 * depth) * (0.68 + random() * 0.6)
    const kind = random()
    if (kind < 0.07) snag(g, x, h * 0.75, random)
    else if (kind < 0.24) conifer(g, x, 2.2 + random() * 2.4, sapling, random)
    else conifer(g, x, h, kind < 0.72 ? spruce : fir, random)
    s += 2.4 + random() * 3 + (1 - dense) * 6
  }
  for (let s = pass[0]; s < pass[1]; s += 1.4 + random() * 1.8) {
    place(s, 2)
    const depth = random()
    const x = side * (9.4 + depth * 32) - 1.9
    const kind = random()
    if (kind < 0.13) boulder(g, x, 0.4 + random() ** 2 * 1.05, random)
    else if (kind < 0.18) log(g, side * (12.5 + depth * 26) - 1.9, 3 + random() * 4, random)
    else shrub(g, x, 0.8 + random() * 0.8 + depth * 0.9, random)
  }
}

function sail(g: Facets, x: number, h: number) {
  const w = Math.sign(x) * h * 0.42
  g.quad(0x361932, [x - w, 0.7, 0], [x + w, 0.7, 0], [x + w * 0.7, -0.3, 0], [x - w * 0.75, -0.3, 0])
  g.tri(0xffd798, [x, h, 0], [x, 1, 0], [x - w * 0.88, 1.5, 0])
  g.tri(0xdc5964, [x + w * 0.05, h * 0.86, 0], [x + w * 0.07, 1, 0], [x + w * 0.74, 1, 0])
}

export function addLandmarks(g: Facets, low: boolean) {
  const sails: number[] = []
  let seed = 285
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  g.period = LOOP
  for (const side of [-1, 1]) {
    for (let s = canyon[0]; s < canyon[1]; s += 28 + random() * 36) {
      g.anchor = s
      const width = 9 + random() * 22
      const x = (12 + width + random() * 30) * side - 1.9
      mesa(g, x, 14 + random() * 32, width, random)
      g.anchor += Math.min(14, (canyon[1] - s) * 0.5)
      mesa(g, x * 0.65, 5 + random() * 19, width * 0.42, random)
      talus(g, side, width)
    }
    for (let s = lake[0] + 90; s < lake[1] - 40; s += 150 + random() * 160) {
      g.anchor = s + random() * Math.min(55, lake[1] - s)
      const x = side * (34 + random() * 56)
      const height = 7 + random() * 8
      sail(g, x, height)
      sails.push(x, g.anchor, height)
    }
  }
  for (const side of [-1, 1]) forest(g, side, random)
  // Low omits only the outer stand so near tree positions survive preset changes.
  if (!low) {
    for (const side of [-1, 1]) {
      for (let s = pass[0]; s < pass[1]; s += 3 + random() * 5) {
        g.anchor = s + random() * Math.min(4, pass[1] - s)
        conifer(g, side * (35 + random() * 23) - 1.9, 11 + random() * 15, distant, random)
      }
    }
  }
  return new Float32Array(sails)
}
