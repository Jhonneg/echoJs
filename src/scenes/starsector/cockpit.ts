// Sculpted in the camera frustum. Each station lies at a different physical
// depth. The authored points use half-frame units to keep the glass clear
// across aspect ratios. All the hull plates and illuminated inlays share a draw.
type Point = [number, number]
const black = 0x060817,
  steel = 0x26324e,
  edge = 0x657895,
  deep = 0x10182d
const display: Point[] = [
  [-0.188, -0.811],
  [-0.157, -0.546],
  [0.157, -0.546],
  [0.188, -0.811],
]
// Camera travel at unit depth in viewport heights. Limit sideways motion
// on tall screens so the pilot never leans past the canopy frame.
export const cockpitView = {
  horizontal: (aspect: number) => 0.024 * Math.min(1, aspect),
  vertical: 0.016,
  mapDepth: 0.94,
  mapCenter: 0.5 - (display[0][1] + display[1][1]) / 4,
}
// The route map on the console screen, in CSS pixels from the screen's centre: the ring's centre
// and radii, the front place's radius, and the size and height of the line of names.
// Tall phones have a screen narrower than two names, so there the second name goes below.
const longestNames = 21 // GLACIALIS → THE ABYSS, THE ABYSS → THE SHELL
export function routeLayout(width: number, height: number) {
  const half = height * 0.066
  if (width >= 620 || width > height) {
    const side = Math.min(width, height)
    const label = Math.max(8, Math.min(side * 0.0138, (width * 0.166) / (longestNames * 0.61)))
    const rx = width * 0.066
    // The places reach about 0.4 of ry beyond the ring, above and below. Centre the ring and
    // the names together.
    const line = label * 1.17
    const ry = Math.min((half * 1.84 - line) / 2.8, side * 0.033, rx * 0.3)
    const top = -(ry * 2.8 + line) / 2
    return {
      stacked: false,
      y: top + ry * 1.4,
      rx,
      ry,
      place: Math.min(ry * 0.6, rx * 0.17),
      label,
      small: label,
      names: top + ry * 2.8 + label * 0.62,
    }
  }
  const rx = width * 0.052, ry = Math.min(height * 0.014, rx * 0.6), place = rx * 0.44
  const label = Math.max(8, rx * 0.42), small = Math.min(label, (width * 0.15) / (11 * 0.61))
  // Centre the ring and both lines together.
  const y = -label * 1.2
  return { stacked: true, y, rx, ry, place, label, small, names: y + ry + place * 0.6 + label * 0.9 }
}
export type RouteLayout = ReturnType<typeof routeLayout>
const glass = -1
const cyan = 0x69faff,
  amber = 0xffb357,
  violet = 0xac80ff

// Both mirrored screens taper toward the console. Interpolate the rails at
// each corner of a bar so its ends follow the grid even at full scale.
const innerX = 0.358,
  outerX = 0.638
const innerFloor = -0.748,
  outerFloor = -0.687,
  inset = 0.012
function rail(x: number, row: number) {
  const t = (x - innerX) / (outerX - innerX)
  return (innerFloor + row * 0.034) * (1 - t) + (outerFloor + row * 0.042) * t
}

/**
 * One drawing call, in the order made. scripts/starsector-cockpit.py rebuilds the hull from these
 * (SC01); `part` names the helper a plate or wall was drawn by: a stripe, a rocker, or none.
 */
export type CockpitCall =
  | { kind: 'plate'; depth: number; color: number; points: Point[]; lamp: number; part: string }
  | { kind: 'walls'; a: Point[]; z0: number; b: Point[]; z1: number; color: number; part: string }
  | { kind: 'beam'; start: Point; end: Point; z0: number; z1: number; width: number }
export type Airframe = { positions: Float32Array; finishes: Float32Array }

export function airframe(record?: (call: CockpitCall) => void): Airframe {
  const positions: number[] = [],
    finishes: number[] = []
  let part = ''
  function vertex([x, y]: Point, depth: number, color: number, lamp: number) {
    positions.push(x * depth, y * depth, -depth)
    finishes.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, lamp)
  }
  function plate(depth: number, color: number, points: Point[], lamp = 0) {
    record?.({ kind: 'plate', depth, color, points, lamp, part })
    for (let i = 2; i < points.length; i++) {
      for (const p of [points[0], points[i - 1], points[i]]) vertex(p, depth, color, lamp)
    }
  }
  // Connect corresponding edges in perspective. A decreasing depth makes
  // a raised lip, an increasing depth returns into an instrument well.
  function walls(a: Point[], z0: number, b: Point[], z1: number, color: number) {
    record?.({ kind: 'walls', a, z0, b, z1, color, part })
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      vertex(a[i], z0, color, 0)
      vertex(a[j], z0, color, 0)
      vertex(b[j], z1, color, 0)
      vertex(a[i], z0, color, 0)
      vertex(b[j], z1, color, 0)
      vertex(b[i], z1, color, 0)
    }
  }

  // Chamfered rocker switches with a dark socket, a sloping shoulder and
  // a luminous inlay. Local axes follow the angle of each bank of keys.
  function rocker(x: number, y: number, w: number, h: number, slope: number, z: number, color: number) {
    part = 'rocker'
    const point = (u: number, v: number): Point => [x + u - slope * v, y + v + slope * u]
    function rim(scale: number, rise: number) {
      const a = w * scale,
        b = h * scale,
        k = Math.min(a, b) * 0.32
      return [
        point(-a + k, b + rise),
        point(a - k, b + rise),
        point(a, b - k + rise),
        point(a, -b + k + rise),
        point(a - k, -b + rise),
        point(-a + k, -b + rise),
        point(-a, -b + k + rise),
        point(-a, b - k + rise),
      ]
    }
    const base = rim(1, 0),
      shoulder = rim(0.87, h * 0.18),
      cap = rim(0.71, h * 0.23)
    plate(z, black, rim(1.1, -h * 0.08))
    walls(base, z - 0.003, shoulder, z - 0.044, deep)
    walls(shoulder, z - 0.044, cap, z - 0.057, edge)
    plate(z - 0.057, steel, cap)
    stripe(point(-w * 0.48, h * 0.45), point(w * 0.48, h * 0.45), Math.min(h * 0.2, 0.005), z - 0.06, color, 3)
    part = ''
  }

  // Four longitudinal strips form each beam, with a raised crown and
  // recessed side faces. Adjacent stations run from nose to pilot.
  function beam(start: Point, end: Point, z0: number, z1: number, width: number) {
    record?.({ kind: 'beam', start, end, z0, z1, width })
    const [x, y] = start,
      [u, v] = end
    const inv = width / Math.hypot(u - x, v - y)
    const section = (p: Point, t: number): Point => [p[0] + (v - y) * inv * t, p[1] - (u - x) * inv * t]
    const offsets = [-1, -0.86, -0.46, 0.65, 1],
      relief = [0, 0.03, 0.075, 0.075, 0]
    for (let i = 0; i < 4; i++) {
      const c = [edge, steel, deep, black][i]
      for (const k of [0, 1, 2, 2, 1, 3]) {
        const j = i + (k % 2)
        vertex(section(k < 2 ? start : end, offsets[j]), (k < 2 ? z0 : z1) - relief[j], c, 0)
      }
    }
  }
  function stripe(a: Point, b: Point, thickness: number, z: number, c: number, lamp = 0) {
    const [x, y] = a,
      [u, v] = b
    const inv = thickness / Math.hypot(u - x, v - y),
      dx = (v - y) * inv,
      dy = (x - u) * inv
    const outer = part
    part = 'stripe'
    plate(
      z,
      c,
      [
        [x - dx, y - dy],
        [x + dx, y + dy],
        [u + dx, v + dy],
        [u - dx, v - dy],
      ],
      lamp
    )
    part = outer
  }

  // Lower sill and forward nose.
  plate(2.2, black, [
    [-1.2, -0.48],
    [1.2, -0.48],
    [1.2, -1.2],
    [-1.2, -1.2],
  ])
  plate(2.1, steel, [
    [-0.5, -0.51],
    [-0.28, -0.424],
    [0.28, -0.424],
    [0.5, -0.51],
  ])
  plate(2.08, edge, [
    [-0.28, -0.424],
    [0.28, -0.424],
    [0.29, -0.433],
    [-0.29, -0.433],
  ])
  for (const side of [-1, 1]) {
    const P = (x: number, y: number): Point => [side * x, y]
    beam(P(0.755, -0.415), P(0.917, 0.475), 2, 1.3, 0.048)
    beam(P(0.912, 0.439), P(0.56, 1.09), 1.31, 0.91, 0.053)
    beam(P(0.79, -0.39), P(1.12, -0.12), 1.52, 0.92, 0.063)
    beam(P(0.78, -0.4), P(0.96, 0.49), 1.8, 1.22, 0.016)
    const joint = [P(0.84, 0.48), P(0.91, 0.593), P(0.999, 0.48), P(0.964, 0.31), P(0.875, 0.33)]
    const collar = [P(0.856, 0.478), P(0.91, 0.56), P(0.972, 0.468), P(0.945, 0.357), P(0.886, 0.38)]
    const jointFace = [P(0.865, 0.465), P(0.909, 0.531), P(0.96, 0.456), P(0.937, 0.375), P(0.894, 0.396)]
    walls(joint, 1.23, collar, 1.11, deep)
    walls(collar, 1.11, jointFace, 1.09, edge)
    plate(1.09, steel, jointFace)
    stripe(P(0.864, 0.478), P(0.91, 0.548), 0.003, 1.08, edge)
    for (const dx of [-0.014, 0, 0.014]) {
      stripe(P(0.906 + dx, 0.406), P(0.912 + dx, 0.425), 0.004, 1.07, black)
    }
    stripe(P(0.884, 0.457), P(0.924, 0.457), 0.009, 1.08, black)
    stripe(P(0.89, 0.456), P(0.917, 0.456), 0.004, 1.06, amber, 3)
    stripe(P(0.759, -0.205), P(0.836, 0.22), 0.006, 1.16, black)
    stripe(P(0.759, -0.205), P(0.836, 0.22), 0.002, 1.14, cyan, 2)
    stripe(P(0.797, -0.204), P(0.873, 0.217), 0.009, 1.13, steel)
    for (const t of [0.19, 0.72, 0.81]) {
      const x = 0.755 + t * 0.162,
        y = -0.415 + t * 0.89
      stripe(P(x - 0.039, y + 0.014), P(x + 0.045, y - 0.011), 0.009, 1.1, black)
      stripe(P(x - 0.037, y + 0.002), P(x + 0.045, y - 0.024), 0.002, 1.09, edge)
    }
    stripe(P(0.852, 0.58), P(0.601, 1.044), 0.011, 0.8, steel)
    stripe(P(0.872, 0.594), P(0.626, 1.048), 0.003, 0.8, edge)
    for (let i = 0; i < 5; i++) {
      const x = 0.821 - i * 0.024,
        y = 0.558 + i * 0.044
      stripe(P(x, y), P(x - 0.017, y + 0.031), 0.004, 0.82, i === 4 ? amber : cyan, 4 + i)
    }
    // Angular cheek armor, recessed screen and illuminated leading lip.
    plate(1.45, black, [
      P(0.185, -0.52),
      P(0.493, -0.357),
      P(0.78, -0.284),
      P(1.18, -0.38),
      P(1.18, -1.14),
      P(0.17, -1.14),
    ])
    plate(1.42, steel, [P(0.23, -0.518), P(0.504, -0.376), P(0.787, -0.301), P(0.984, -0.37), P(0.75, -0.48)])
    stripe(P(0.49, -0.37), P(0.773, -0.3), 0.004, 1.41, edge)
    plate(1.38, deep, [P(0.27, -0.56), P(0.71, -0.419), P(0.946, -0.425), P(0.928, -0.85), P(0.26, -0.914)])
    stripe(P(0.697, -0.428), P(0.781, -0.317), 0.007, 1.35, black)
    stripe(P(0.716, -0.431), P(0.796, -0.325), 0.003, 1.35, edge)
    const housing = [P(0.272, -0.55), P(0.662, -0.423), P(0.733, -0.468), P(0.697, -0.77), P(0.304, -0.861)]
    const bevel = [P(0.286, -0.556), P(0.662, -0.435), P(0.72, -0.475), P(0.693, -0.758), P(0.316, -0.843)]
    const bezel = [P(0.292, -0.565), P(0.661, -0.446), P(0.711, -0.486), P(0.685, -0.749), P(0.322, -0.831)]
    const opening = [P(0.318, -0.58), P(0.648, -0.477), P(0.682, -0.51), P(0.655, -0.727), P(0.344, -0.795)]
    const screen = [P(0.33, -0.589), P(0.644, -0.49), P(0.67, -0.519), P(0.645, -0.71), P(0.352, -0.777)]
    walls(housing, 1.37, bevel, 1.13, steel)
    walls(bevel, 1.13, bezel, 1.1, edge)
    walls(bezel, 1.1, opening, 1.1, deep)
    walls(opening, 1.1, screen, 1.26, 0x192943)
    plate(1.26, 0x0c223a, screen, glass)
    for (let row = 0; row <= 4; row++) {
      stripe(P(innerX, rail(innerX, row)), P(outerX, rail(outerX, row)), 0.0016, 1.25, steel)
    }
    for (let i = 0; i < 19; i++) {
      const x = innerX + ((i + 1) * (outerX - innerX)) / 20
      const left = x - 0.0046,
        right = x + 0.0046
      const color = i > 15 ? amber : side === 1 ? cyan : violet
      plate(
        1.24,
        color,
        [
          P(left, rail(left, 0) + inset),
          P(right, rail(right, 0) + inset),
          P(right, rail(right, 4) - inset),
          P(left, rail(left, 4) - inset),
        ],
        (side === 1 ? 10 : 30) + i
      )
      stripe(P(left, rail(left, 4)), P(right, rail(right, 4)), 0.002, 1.24, cyan, 2)
    }
    stripe(P(0.335, -0.561), P(0.637, -0.466), 0.009, 1.095, black)
    stripe(P(0.335, -0.561), P(0.637, -0.466), 0.0045, 1.09, cyan, 1)
    for (let i = 0; i < 8; i++) {
      const x = 0.473 + i * 0.034,
        y = -0.425 + i * 0.008
      stripe(P(x, y), P(x + 0.022, y + 0.0054), 0.008, 1.17, i < 6 ? deep : amber, i < 6 ? 0 : 3)
    }
    plate(1.12, black, [P(0.701, -0.81), P(0.764, -0.446), P(1.17, -0.426), P(1.17, -1.12), P(0.71, -1.12)])
    const consoleBase = [P(0.713, -0.815), P(0.76, -0.442), P(1.17, -0.427), P(1.17, -0.53), P(0.86, -0.678)]
    const consoleTop = [P(0.735, -0.783), P(0.782, -0.474), P(1.14, -0.46), P(1.14, -0.51), P(0.852, -0.632)]
    walls(consoleBase, 1.115, consoleTop, 1.08, steel)
    plate(1.08, steel, consoleTop)
    plate(1.09, deep, [P(0.766, -0.776), P(0.869, -0.642), P(1.06, -0.577), P(1.06, -0.9), P(0.84, -0.934)])
    for (let i = 0; i < 5; i++) {
      const inner = P(0.825, -0.757 - i * 0.033)
      const outer = P(1.02, -0.678 - i * 0.033)
      // Run both louvers right to left so their raised edges face the same way.
      beam(side < 0 ? inner : outer, side < 0 ? outer : inner, 1.075, 1.075, 0.015)
    }
    stripe(P(0.748, -0.789), P(0.865, -0.618), 0.004, 1.02, amber, 3)
    for (let i = 0; i < 6; i++) {
      stripe(P(0.797 + i * 0.035, -0.49), P(0.782 + i * 0.035, -0.563), 0.011, 1.07, black)
      stripe(
        P(0.798 + i * 0.035, -0.492),
        P(0.793 + i * 0.035, -0.517),
        0.005,
        1.04,
        i % 3 === 0 ? amber : cyan,
        2
      )
    }
    const bank = [P(0.302, -0.866), P(0.694, -0.776), P(0.728, -0.927), P(0.32, -1.028)]
    const ledge = [P(0.32, -0.88), P(0.68, -0.797), P(0.703, -0.908), P(0.34, -0.997)]
    walls(bank, 1.19, ledge, 1.04, steel)
    plate(1.04, deep, ledge)
    for (let i = 0; i < 4; i++) {
      const x = 0.378 + i * 0.088,
        y = -0.928 + i * 0.021
      rocker(side * x, y, 0.035, 0.043, side * 0.21, 1.032, i === 0 ? amber : violet)
    }
  }
  // Central binnacle with recessed glass, a trapezoidal hood and side keys.
  const base: Point[] = [
    [-0.35, -1.14],
    [-0.287, -0.535],
    [-0.192, -0.395],
    [0.192, -0.395],
    [0.287, -0.535],
    [0.35, -1.14],
  ]
  const crown: Point[] = [
    [-0.314, -1.06],
    [-0.267, -0.546],
    [-0.184, -0.414],
    [0.184, -0.414],
    [0.267, -0.546],
    [0.314, -1.06],
  ]
  const fascia: Point[] = [
    [-0.301, -1.04],
    [-0.255, -0.555],
    [-0.176, -0.428],
    [0.176, -0.428],
    [0.255, -0.555],
    [0.301, -1.04],
  ]
  walls(base, 1.34, crown, 0.87, steel)
  walls(crown, 0.87, fascia, 0.824, edge)
  plate(1.34, black, base)
  const surround: Point[] = [
    [-0.21, -0.86],
    [-0.172, -0.516],
    [0.172, -0.516],
    [0.21, -0.86],
  ]
  const seal: Point[] = [
    [-0.202, -0.843],
    [-0.165, -0.528],
    [0.165, -0.528],
    [0.202, -0.843],
  ]
  // Cut a real opening through the center of the fascia.
  plate(0.824, steel, [fascia[2], fascia[3], surround[2], surround[1]])
  plate(0.824, deep, [fascia[1], fascia[2], surround[1]])
  plate(0.824, deep, [fascia[3], fascia[4], surround[2]])
  plate(0.824, deep, [fascia[0], surround[0], surround[3], fascia[5]])
  for (const side of [-1, 1]) {
    const left = side === -1
    plate(0.824, deep, [
      fascia[left ? 0 : 5],
      fascia[left ? 1 : 4],
      surround[left ? 1 : 2],
      surround[left ? 0 : 3],
    ])
    stripe([side * 0.15, -0.449], [side * 0.21, -0.548], 0.006, 0.82, black)
    stripe([side * 0.17, -0.45], [side * 0.225, -0.54], 0.003, 0.819, edge)
    for (let i = 0; i < 5; i++) {
      const x = side * (0.211 + 0.006 * i)
      rocker(x, -0.576 - 0.057 * i, 0.019, 0.021, 0, 0.817, i === 0 ? amber : cyan)
    }
    for (let i = 0; i < 5; i++) {
      const x = side * (0.127 + i * 0.026)
      stripe([x, -0.89], [x + side * 0.019, -0.976], 0.006, 0.82, black)
      stripe([x + side * 0.007, -0.89], [x + side * 0.026, -0.976], 0.0016, 0.818, steel)
    }
  }
  walls(surround, 0.824, seal, 0.846, edge)
  walls(seal, 0.846, display, cockpitView.mapDepth, 0x192943)
  plate(cockpitView.mapDepth, 0x0d2038, display, glass)
  stripe([-0.109, -0.473], [0.109, -0.473], 0.019, 0.813, black)
  stripe([-0.094, -0.473], [0.094, -0.473], 0.005, 0.808, cyan, 1)
  return { positions: new Float32Array(positions), finishes: new Float32Array(finishes) }
}

/** The triangles that glow or reflect (lamp ≠ 0). They stay in code when the Blender hull is drawn. */
export function airframeLights({ positions, finishes }: Airframe): Airframe {
  const keep: number[] = []
  for (let v = 0; v < finishes.length / 4; v += 3) if (finishes[v * 4 + 3] !== 0) keep.push(v, v + 1, v + 2)
  return {
    positions: Float32Array.from(keep.flatMap(v => [positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]])),
    finishes: Float32Array.from(keep.flatMap(v => [0, 1, 2, 3].map(k => finishes[v * 4 + k]))),
  }
}

/** A vertex attribute read one component at a time (three's BufferAttribute denormalizes). */
type Attribute = { getX(i: number): number; getY(i: number): number; getZ(i: number): number }

/**
 * The Blender hull (public/models/starsector/cockpit.glb, scripts/starsector-cockpit.py) as a
 * triangle soup in the airframe's layout: baked rgb with lamp 0, then the code lights after it.
 */
export function modelAirframe(position: Attribute, color: Attribute, index: ArrayLike<number>, lights: Airframe): Airframe {
  const hull = index.length
  const positions = new Float32Array(hull * 3 + lights.positions.length)
  const finishes = new Float32Array(hull * 4 + lights.finishes.length)
  for (let i = 0; i < hull; i++) {
    const v = index[i]
    positions.set([position.getX(v), position.getY(v), position.getZ(v)], i * 3)
    finishes.set([color.getX(v), color.getY(v), color.getZ(v), 0], i * 4)
  }
  positions.set(lights.positions, hull * 3)
  finishes.set(lights.finishes, hull * 4)
  return { positions, finishes }
}

export const hullVertex = `
attribute vec4 finish;
varying vec3 tint;
varying vec2 local;
varying float metal;
varying vec3 viewPoint, illumination;
uniform float aspect, vesper, glacialis, abyss, shell, iceLight, warp, sub, beat, mids, melody, glint, charge, alternate, dropFlash;
uniform float meters[6];
void main(){
  float lamp=finish.a;
  local=position.xy/-position.z;
  metal=lamp<0. ? 2. : (lamp<.5 ? 1. : 0.);
  float side=sign(position.x);
  vec3 spill=vec3(.92,.45,.18)*(1.-vesper-glacialis-abyss-shell)+vec3(.76,.25,.99)*vesper;
  spill+=vec3(.14,.83,1.)*(1.+iceLight*.45)*glacialis;
  spill+=vec3(1.45,.24,.12)*abyss+vec3(.7,.88,1.15)*shell;
  spill=mix(spill,vec3(.21,.59,1.),warp);
  illumination=spill;
  tint=finish.rgb;
  if(lamp<.5) {
    float rim=smoothstep(.07,.46,max(tint.r,tint.b));
    tint+=spill*rim*(.08+.05*side+.09*sub+.13*beat+.8*dropFlash);
  } else {
    float power=.47;
    if(lamp==1.)power=.63+sub+.9*beat;
    if(lamp==2.)power=.52+glint+.52*melody;
    if(lamp==3.)power=.46+.28*alternate*side+.63*mids;
    if(lamp>=4.)power=.17+step(lamp-3.,charge*5.1)*.93+glint*.5;
    if(lamp>=10.){
      float i=mod(lamp-10.,20.);
      // Interpolate the three measured bands on each side. Move the top
      // edge of each illuminated column while keeping its base on the sill.
      float band=i/9.;
      int first=lamp<30.?3:0;
      int j=first+min(1,int(band));
      float meter=mix(meters[j],meters[j+1],smoothstep(0.,1.,band-float(j-first)));
      float t=(abs(local.x)-${innerX})/(${outerX}-${innerX});
      float floorY=mix(${innerFloor},${outerFloor},t)+${inset};
      if(local.y>floorY+.07) local.y=mix(floorY+.009,local.y,clamp(meter*1.17,0.,1.));
      power=.19+min(1.,meter*3.)*.97;
    }
    tint*=power+.75*dropFlash;
  }
  vec4 view=modelViewMatrix*vec4(position.x*aspect,-position.z*local.y,position.z,1.);
  viewPoint=view.xyz;
  gl_Position=projectionMatrix*view;
}`
export const hullFragment = `
varying vec3 tint;
varying vec2 local;
varying float metal;
varying vec3 viewPoint, illumination;
uniform float sub, beat, mids, melody, charge, warp, dropFlash;
float strip(vec2 p,vec2 a,vec2 b) {
  vec2 v=b-a;
  return exp(-length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.))*58.);
}
void main(){
  vec2 p=vec2(abs(local.x),local.y);
  vec3 c=tint;
  // Derive each facet in camera space after aspect correction.
  vec3 normal=normalize(cross(dFdx(viewPoint),dFdy(viewPoint)));
  if(metal>.5){
    vec3 eye=normalize(-viewPoint);
    vec3 reflected=reflect(-eye,normal);
    if(metal>1.5){
      float band=reflected.x+.54*reflected.y;
      float height=p.x<.3 ? p.y+.546 : p.y+.589-(p.x-.33)*.315;
      c*=.48+.62*smoothstep(0.,.074,-height);
      float sheen=smoothstep(.02,.035,band)-smoothstep(.035,.15,band);
      c+=vec3(.08,.17,.24)*(sheen*.58+.36*smoothstep(.35,.55,abs(band)));
    }else{
      float light=dot(normal,normalize(vec3(-.48,.82,.32)));
      float grazing=1.-clamp(dot(normal,eye),0.,1.);
      float facet=1.-normal.z;
      float polish=smoothstep(.05,.5,tint.b);
      c*=.49+.74*max(light,0.)+.23*smoothstep(.25,.29,light);
      c+=polish*facet*(vec3(.22,.36,.5)*max(normal.y,0.)+
         illumination*(.31*max(normal.x,0.)+.32*grazing*grazing));
      float glint=pow(max(0.,dot(reflected,normalize(vec3(-.48,.84,.26)))),18.);
      c+=polish*glint*vec3(.62,.82,.97);
      // A broad reflection of the canopy across the lacquered console.
      float canopy=1.-smoothstep(.0,.17,abs(abs(reflected.x)+.56*reflected.y-.19));
      c+=polish*canopy*vec3(.055,.095,.15);
    }
    float led=strip(p,vec2(.335,-.561),vec2(.637,-.466))+
      strip(p,vec2(0.,-.473),vec2(.094,-.473));
    float rim=strip(p,vec2(.759,-.205),vec2(.836,.22));
    vec2 display=p-vec2(.5,-.614);
    float screen=exp(-dot(display,display)*61.);
    c*=.64+.36*smoothstep(-.96,-.31,p.y);
    c+=vec3(.03,.67,.94)*(led*(.25+.38*sub+.29*beat)+rim*(.19+.36*charge));
    c+=screen*(local.x>0.?vec3(.02,.52,.87)*melody:vec3(.51,.13,.99)*mids)*.34;
    // Light pours in over the dashboard on a drop.
    c+=dropFlash*(illumination*.5+vec3(.25,.3,.36))*(.12+.7*max(normal.y,0.))*smoothstep(-1.,-.2,p.y);
    c+=vec3(.18,.26,.48)*warp*smoothstep(.4,.94,p.x)*.28;
  }
  gl_FragColor=vec4(c,1.);
}`
