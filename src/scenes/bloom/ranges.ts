// BR2: real 3D mountain ranges. Each range is a height-map band that rises from below the
// water to its crest at the layer's distance. Slopes curve toward the valley but stay
// below the elevation angle of their own summit.
// Pure maths (no three.js) so it can be tested; the shader strings live here too.
import type { GraphicsQuality } from '../../engine/quality'
import { CAMERA_HEIGHT, CAMERA_Z, HORIZON_FRACTION, heightForScreen, rangeTop, xForScreen, type RangeLayer } from './composition.ts'
import { riverGlsl } from './rivers.ts'

export const RANGE_REACH = 1.7 // |u| covered, beyond the 16:9 frame for ultra-wide screens

// Cells across × down the slope, far to near. Low halves each axis.
const CELLS: readonly (readonly [number, number])[] = [[512, 32], [768, 50], [640, 46], [512, 42], [384, 32]]
export const rangeCells = (index: number, quality: GraphicsQuality): [number, number] => {
  const [nx, nt] = CELLS[index]
  return quality === 'low' ? [nx >> 1, nt >> 1] : [nx, nt]
}

// Value noise with a fixed hash: deterministic, no dependency.
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}
// Ridged fractal: sharp crests where noise crosses its midpoint. Returns 0..1 (1 = ridge line).
export function ridged(x: number, y: number, octaves = 4) {
  let sum = 0, amp = 0.5, norm = 0
  for (let i = 0; i < octaves; i++) {
    sum += amp * (1 - Math.abs(2 * noise(x, y) - 1)) ** 2
    norm += amp; x *= 2.07; y *= 2.07; amp *= 0.5
  }
  return sum / norm
}

// Crest top for column u: the authored profile, made craggier with fine ridged detail.
export function crestFraction(layer: RangeLayer, u: number) {
  return rangeTop(layer, u) - layer.jag * smoothstep(0.04, 0.48, Math.abs(u)) * (ridged(u * 48 + layer.seed * 7.3, layer.seed, 3) - 0.35)
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export interface RangeMesh {
  positions: Float32Array // x, y, z per vertex
  rise: Float32Array // height relative to the column's crest (≈1 at crest, ≤0 under water)
  indices: Uint32Array
  columns: number // nx + 1
  rows: number // nt + 1
}

// Column u of a range: crest height, line-of-sight slope to it, world x and face steepness.
export function rangeColumn(layer: RangeLayer, u: number) {
  const d = layer.distance
  const crest = heightForScreen(Math.min(crestFraction(layer, u), HORIZON_FRACTION), d)
  return {
    crest, sight: (crest - CAMERA_HEIGHT) / d, x: xForScreen((u + 1) / 2, d, crest),
    steep: 0.75 + 0.5 * ridged(u * 3 + layer.seed, 11.3, 2), // some faces drop faster
  }
}

// Surface point at column u and down-slope position t (0 = crest, 1 = front edge under water).
export function rangePoint(layer: RangeLayer, column: ReturnType<typeof rangeColumn>, u: number, t: number) {
  const distance = layer.distance * (1 - layer.band * t)
  // Bend the slopes toward the valley. Leave the outer edges fixed so the
  // foothills still reach the sides on wide screens.
  const warp = noise(u * 9 + layer.seed, t * 3) - 0.5
  const across = u + warp * 0.045
  const ridge = ridged(across * 17 + layer.seed * 3.1, t * 2.7 + layer.seed, 3)
  const gullies = ridged(across * 61 + layer.seed * 5.7, t * 5 + layer.seed * 2.3, 3)
  const fall = Math.pow(t, 0.82) * column.steep
  const relief = 0.38 * (ridge - 0.42) + 0.14 * (gullies - 0.4)
  const g = Math.max(0, Math.min(1, 1 - fall + Math.sqrt(t) * relief))
  const sink = smoothstep(0.72, 1, t) // the front edge runs under the water
  const y = (CAMERA_HEIGHT + distance * column.sight * g) * (1 - sink) - 1.5 * sink
  const sweep = 0.37 * t * (1 - smoothstep(0.86, RANGE_REACH, Math.abs(u)))
  return { x: column.x * (distance / layer.distance) * (1 - sweep), y, z: CAMERA_Z - distance }
}

export function buildRange(layer: RangeLayer, cells: [number, number]): RangeMesh {
  const [nx, nt] = cells, columns = nx + 1, rows = nt + 1
  const positions = new Float32Array(columns * rows * 3), rise = new Float32Array(columns * rows)
  for (let i = 0; i < columns; i++) {
    const u = -RANGE_REACH + (2 * RANGE_REACH * i) / nx
    const column = rangeColumn(layer, u)
    for (let j = 0; j < rows; j++) {
      const point = rangePoint(layer, column, u, j / nt), k = i * rows + j
      positions[k * 3] = point.x; positions[k * 3 + 1] = point.y; positions[k * 3 + 2] = point.z
      rise[k] = column.crest > 0 ? point.y / column.crest : 0
    }
  }
  const indices = new Uint32Array(nx * nt * 6)
  let n = 0
  for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) {
    const a = i * rows + j, b = (i + 1) * rows + j
    // Counter-clockwise seen from above: normals point up and toward the camera.
    indices[n++] = a; indices[n++] = a + 1; indices[n++] = b
    indices[n++] = b; indices[n++] = a + 1; indices[n++] = b + 1
  }
  return { positions, rise, indices, columns, rows }
}

export const rangeVertexShader = /* glsl */`
attribute float rise;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vRise;
void main() {
  vNormal = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vRise = rise;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

// BR9: night mood darkens the land toward deep indigo (aurora light and rivers are added after,
// so they stay bright against it); build fog adds haze and thickens the mist.
// Song shape: build fog also lifts the mist up the slopes (its height grows by up to `mistClimb`).
export const NIGHT_LAND = { amount: 0.85, fogHaze: 0.45, fogMist: 0.4, mistClimb: 1.2 }
// Bass flash on the land (linear light, at a full-strength flash): lift multiplies what is
// already there, tint adds the aurora colour on top.
export const LAND_FLASH = { lift: 0.9, tint: 0.25 }
// Song shape: a drop's storm floods the land with aurora light the same way, for seconds
// rather than a beat: mostly the aurora's colour, strongest on the snow and the mist. Both add
// to the land as it was before either, so a bass hit during the storm does not compound it.
export const LAND_STORM = { lift: 0.2, tint: 0.15, snow: 0.35, mist: 0.22 }

// Snow on high, gentle ground and ridge lines; violet rock on steep faces; key light from the
// upper right with a lavender sky/ground fill; haze grows with distance and near the water.
export const rangeFragmentShader = /* glsl */`
uniform vec3 uRockDark, uRockLit, uSnow, uHaze, uSkyFill, uGroundFill, uKeyColor, uKeyDir;
uniform float uSnowLine, uHazeNear, uHazeFar, uHazeMax, uMistHeight, uSparkle;
uniform vec3 uAuroraLeft, uAuroraRight;
uniform float uAuroraGain;
uniform float uLightLift; // BR8: the scene's light lifts gently as music builds
uniform float uMood, uFog; // BR9: night mood and build fog (0 = approved look)
uniform float uAuroraFlash; // bass flash: aurora light over the whole landscape (0 at rest)
uniform float uStorm; // song shape: a drop's aurora storm (0 at rest)
${riverGlsl}
varying vec3 vNormal;
varying vec3 vWorld;
varying float vRise;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), u.x), u.y);
}
float fbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < OCTAVES; i++) { sum += amp * noise(p); p *= 2.03; amp *= 0.5; }
  return sum;
}
void main() {
  vec3 n = normalize(vNormal);
  // Anchor the grain to the terrain, with long diagonal fractures and finer exposed ledges.
  float dist = ${CAMERA_Z.toFixed(3)} - vWorld.z;
  vec2 slope = vWorld.xy / dist;
  vec2 bank = slope * vec2(12.0, 62.0);
  float cloud = 0.65 * noise(bank) + 0.35 * noise(bank * 2.4);
  float altitude = smoothstep(0.08, 0.23, slope.y);
  float tilt = 0.48 * smoothstep(0.0, 0.24, abs(slope.x));
  vec2 strata = vec2(slope.x, slope.y - abs(slope.x) * tilt);
  float detail = fbm(strata * vec2(92.0, 245.0) + 2.2 * cloud + uSnowLine * 130.0);
  float ledge = smoothstep(0.37, 0.67, detail);
  // Low foothills stay bare, even where they are locally flat. High rock holds
  // broken patches of snow in gullies and on upward-facing shelves.
  float snow = smoothstep(uSnowLine - 0.08, uSnowLine + 0.04, vRise + (detail - 0.5) * 0.4)
    * smoothstep(0.50, 0.93, n.y + (detail - 0.5) * 1.65) * altitude;
  float key = max(dot(n, normalize(uKeyDir)), 0.0);
  vec3 fill = mix(uGroundFill, uSkyFill, n.y * 0.5 + 0.5);
  vec3 rock = mix(uRockDark, uRockLit, ledge);
  vec3 color = mix(rock, uSnow, snow) * (fill + key * key * uKeyColor * 0.72);
  // Soften the foothills and shadowed gullies beneath the exposed rock.
  float exposed = smoothstep(0.28, 0.96, vRise) * (0.28 + 0.72 * altitude);
  color = mix(uRockDark, color, exposed);
  // Pool mist at a common elevation within each range, breaking it into banks.
  // The last foothills stay dark near the lake and fade gently into the central valley.
  float haze = smoothstep(uHazeNear, uHazeFar, dist) * (uHazeMax + ${NIGHT_LAND.fogHaze.toFixed(2)} * uFog);
  float height = slope.y / (uMistHeight * (1.0 + ${NIGHT_LAND.mistClimb.toFixed(2)} * uFog)) + (cloud - 0.5) * 0.92;
  float mist = 1.0 - smoothstep(0.45, 1.72, height);
  vec3 hazed = mix(color, uHaze, haze);
  vec3 lit = mix(hazed, uHaze, mist * (0.23 + haze * 0.45 + ${NIGHT_LAND.fogMist.toFixed(2)} * uFog));
  lit = mix(lit, lit * vec3(0.3, 0.27, 0.52), uMood * ${NIGHT_LAND.amount.toFixed(2)});
  // Aurora light (BR3): green from the left curtains, pink from the right, by screen side.
  // Snow and mist catch it most; bare rock only a little.
  float fx = 0.5 + 0.5 * slope.x / (cos(PITCH) * TAN_HALF_FOV * REF_ASPECT);
  vec3 aurora = mix(uAuroraLeft, uAuroraRight, smoothstep(0.3, 0.72, fx));
  lit += aurora * (0.015 + 0.045 * snow + 0.023 * mist) * uAuroraGain;
  // The same slow treble envelope that lights the crystals picks out icy facets.
  float frost = altitude * smoothstep(0.65, 0.98, vRise) * ledge * (0.25 + 0.75 * key);
  lit += aurora * frost * uSparkle * 0.8;
  // Bass flash: every surface (rock, snow, mist) brightens and takes the aurora's tint; faces
  // turned to the sky catch a little more, so it reads as light from above.
  vec3 unlit = lit;
  lit += (unlit * ${LAND_FLASH.lift.toFixed(2)} + aurora * ${LAND_FLASH.tint.toFixed(2)}) * uAuroraFlash * (0.75 + 0.25 * max(n.y, 0.0));
  lit += (unlit * ${LAND_STORM.lift.toFixed(2)} + aurora * (${LAND_STORM.tint.toFixed(2)} + ${LAND_STORM.snow.toFixed(2)} * snow + ${LAND_STORM.mist.toFixed(2)} * mist))
    * uStorm * (0.7 + 0.3 * max(n.y, 0.0));
  lit *= 1.0 + uLightLift;
  // Rivers (BR6): screen position from world position with the fixed camera, so the mirrored
  // pass puts them on the same terrain. They glow through the mist, a little dimmed.
  vec3 rel = vWorld - vec3(0.0, ${CAMERA_HEIGHT.toFixed(3)}, ${CAMERA_Z.toFixed(3)});
  float cp = cos(PITCH), sp = sin(PITCH);
  float depth = rel.y * sp - rel.z * cp;
  vec2 f = vec2(rel.x / depth / (TAN_HALF_FOV * REF_ASPECT), (rel.y * cp + rel.z * sp) / depth / TAN_HALF_FOV);
  f = vec2((f.x + 1.0) * 0.5, (1.0 - f.y) * 0.5);
  // Embedded in the valleys: dimmer on steep faces, broken up by the surface detail.
  float embed = (0.45 + 0.55 * smoothstep(0.15, 0.65, n.y)) * (0.65 + 0.35 * smoothstep(0.3, 0.7, detail));
  lit += riverGlow(f) * embed * (1.0 - 0.45 * mist);
  gl_FragColor = vec4(lit, 1.0);
  #include <colorspace_fragment>
}`
