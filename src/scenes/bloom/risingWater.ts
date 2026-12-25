// Rain in reverse (owner request and reference, 2026-12-24): thin, wobbling strings of beads lift
// straight off the lake, near and far. It belongs to the peaks of a song (music.ts HYPE): a drop
// throws it up as the monolith plunges, it keeps rising through the loudest sections, where bass
// hits free more and jolt it upwards, and when the hype ends it lets go and falls back as rain.
// The lake itself stays flat, because its reflection needs a flat mirror. Pure and testable (no
// three.js).
import type { GraphicsQuality } from '../../engine/quality'
import { CAMERA_Z, MONOLITH } from './composition.ts'
import type { bloomMusicOutputs } from './music.ts'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const approach = (from: number, to: number, dt: number, seconds: number) => from + (to - from) * (1 - Math.exp(-dt / seconds))

export const STRANDS: Record<GraphicsQuality, number> = { high: 460, standard: 460, low: 180 }
// Pairs are for the hype, then extra while a drop's storm lasts.
export const RISING = {
  rate: [85, 90], // strands per second
  speed: [2, 2.6], // world units per second at the monolith's distance
  throw: 110, // strands a drop throws up at once
  height: 0.62, // how high they get, as a fraction of their distance (0.5 is the top of the view)
  hit: 16, // strands freed by the strongest bass hit
  jolt: 1.1, joltSeconds: 0.22, // extra speed on a hit, as a multiple
  gravity: 8,
  nearest: 3, furthest: 27, // distance from the camera
  spread: 0.8, // sideways reach as a fraction of distance: enough for a 21:9 screen
  clear: 1.05, // keep out of the monolith's footprint
}

type Strand = {
  on: boolean, falling: boolean,
  x: number, z: number, distance: number, top: number, foot: number, length: number,
  speed: number, pace: number, reach: number, radius: number, seed: number, light: number,
}

export function createRisingWater(quality: GraphicsQuality) {
  const count = STRANDS[quality]
  return {
    quality, seed: 2417, due: 0,
    ringAge: Infinity, burstAge: Infinity, hyped: false, // to notice bass hits, drops and the end of the hype
    jolt: 0, rain: 0, // jolt of the latest hit; how hard the lake is being dimpled
    clump: { left: 0, x: 0, distance: 10 }, // strands come in loose groups
    strands: Array.from({ length: count }, (): Strand => ({
      on: false, falling: false, x: 0, z: 0, distance: 0, top: 0, foot: 0, length: 0, speed: 0, pace: 0, reach: 0, radius: 0, seed: 0, light: 0,
    })),
    active: 0, // strands drawn this frame, packed at the start of both buffers
    place: new Float32Array(count * 4), // x, foot, z, top
    look: new Float32Array(count * 4), // bead radius, seed, brightness, distance
  }
}
export type RisingWater = ReturnType<typeof createRisingWater>

function random(w: RisingWater) {
  w.seed = (Math.imul(w.seed, 1664525) + 1013904223) >>> 0
  return w.seed / 4294967296
}

function lift(w: RisingWater) {
  const s = w.strands.find(strand => !strand.on)
  if (!s) return
  const c = w.clump
  if (c.left <= 0) {
    // Mostly in the middle distance, with a few close to the camera.
    c.distance = RISING.nearest + (RISING.furthest - RISING.nearest) * random(w) ** 1.5
    c.x = (random(w) * 2 - 1) * RISING.spread * c.distance
    c.left = 1 + Math.floor(random(w) * 5)
  }
  c.left--
  const distance = c.distance * (1 + 0.06 * (random(w) - 0.5)), near = Math.sqrt(distance / CAMERA_Z)
  let x = c.x + (random(w) + random(w) - 1) * 0.045 * distance
  const z = CAMERA_Z - distance
  if (Math.hypot(x - MONOLITH.center[0], z - MONOLITH.center[2]) < RISING.clear) x += x < 0 ? -RISING.clear * 1.5 : RISING.clear * 1.5
  Object.assign(s, {
    on: true, falling: false, x, z, distance, top: 0, foot: 0, length: distance * (0.035 + 0.13 * random(w) ** 1.6),
    speed: 0, pace: (0.7 + 0.6 * random(w)) * near, reach: 0.55 + 0.45 * random(w),
    radius: Math.max(0.0085 + 0.0065 * random(w), 0.0009 * distance), seed: random(w) * 97, light: 0.45 + 0.55 * random(w),
  })
}

type Music = Pick<ReturnType<typeof bloomMusicOutputs>, 'hyped' | 'hype' | 'storm' | 'ring' | 'burst'>
const blend = (by: readonly number[], m: Music) => (by[0] + by[1] * m.storm) * m.hype

export function updateRisingWater(w: RisingWater, music: Music, delta: number, reducedMotion: boolean) {
  const dt = Number.isFinite(delta) ? Math.min(0.1, Math.max(0, delta)) : 0
  const { ring, burst } = music
  // Detected strengths run low (a solid kick reads about 0.35), so the response eases up early.
  const hit = ring.age < w.ringAge && ring.strength > 0 ? Math.sqrt(ring.strength) : 0
  const drop = burst.age < w.burstAge && burst.strength > 0 ? burst.strength : 0
  const release = w.hyped && !music.hyped
  w.hyped = music.hyped; w.ringAge = ring.age; w.burstAge = burst.age
  if (reducedMotion) {
    for (const s of w.strands) s.on = false
    w.active = 0; w.due = 0; w.jolt = 0; w.rain = 0
    return
  }
  if (release) for (const s of w.strands) if (s.on) { s.falling = true; s.speed *= 0.4 }
  w.jolt = Math.max(w.jolt * Math.exp(-dt / RISING.joltSeconds), hit)
  const share = STRANDS[w.quality] / STRANDS.standard
  if (music.hyped) w.due += (dt * blend(RISING.rate, music) + RISING.hit * hit + RISING.throw * drop) * share
  else w.due = 0
  for (; w.due >= 1; w.due--) lift(w)

  const speed = blend(RISING.speed, music) * (1 + RISING.jolt * w.jolt)
  let n = 0, landing = 0
  for (const s of w.strands) {
    if (!s.on) continue
    if (s.falling) {
      s.speed -= RISING.gravity * dt
      s.top += s.speed * dt; s.foot += s.speed * dt
      if (s.foot < 0) landing++
      if (s.top <= 0) { s.on = false; continue }
    } else {
      s.speed = approach(s.speed, speed * s.pace, dt, 0.12)
      s.top += s.speed * dt
      // The strand is drawn out of the lake until it reaches its length, then lets go.
      s.foot = Math.max(s.foot, s.top - s.length)
      if (s.top > RISING.height * s.distance * s.reach) s.light -= dt * 0.5 // dissolve near the top
      if (s.light <= 0 || s.foot > 0.6 * s.distance + 1) { s.on = false; continue }
    }
    const at = n++ * 4
    w.place[at] = s.x; w.place[at + 1] = Math.max(0, s.foot); w.place[at + 2] = s.z; w.place[at + 3] = s.top
    w.look[at] = s.radius; w.look[at + 1] = s.seed
    w.look[at + 2] = Math.min(1, s.light) * ease(0, 0.3, s.top); w.look[at + 3] = s.distance
  }
  w.active = n
  w.rain = approach(w.rain, clamp01((n * 0.45 + landing * 4) / STRANDS[w.quality]), dt, 0.2)
}

// One upright quad per strand, turned to the camera. It is built from the current view, so the
// mirrored camera draws it correctly in the lake too.
export const strandVertexShader = /* glsl */`
attribute vec4 place, look;
varying vec2 vAt; // across the strand and down from its top, in bead radii
flat varying float vLength, vSeed, vLight, vNear, vX; // flat: the bead pattern needs exact values
void main() {
  vec4 at = viewMatrix * vec4(place.x, mix(place.y, place.w, position.y), place.z, 1.0);
  float span = place.w - place.y;
  vLength = span / look.x;
  vAt = vec2(position.x * 7.0, (1.0 - position.y) * vLength);
  vSeed = look.y; vLight = look.z; vX = place.x / look.w;
  vNear = 1.0 - smoothstep(3.0, 8.0, look.w); // close strands are out of focus
  at.x += vAt.x * look.x;
  gl_Position = projectionMatrix * at;
}`

export const strandFragmentShader = /* glsl */`
uniform vec3 uAuroraLeft, uAuroraRight, uSeam;
uniform float uAuroraGain;
varying vec2 vAt;
flat varying float vLength, vSeed, vLight, vNear, vX; // flat: the bead pattern needs exact values
float hash(float n) { return fract(sin(n * 127.1 + vSeed * 31.7) * 43758.5453); }
float wave(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main() {
  // The string wanders from side to side and breaks into beads, which grow sparse at both ends.
  float ends = smoothstep(0.0, 0.25, vAt.y / vLength) * smoothstep(1.0, 0.55, vAt.y / vLength);
  float path = (wave(vAt.y * 0.045) - 0.5) * 5.0 + (wave(vAt.y * 0.19 + 50.0) - 0.5) * 1.6;
  path *= 1.0 - 0.65 * vNear;
  float blur = mix(0.35, 1.1, vNear) + fwidth(vAt.x) * 0.5;
  float thread = wave(vAt.y * 0.11 + 90.0) * ends;
  float cover = (1.0 - smoothstep(0.0, 0.45 + blur, abs(vAt.x - path))) * smoothstep(0.22, 0.6, thread) * 0.6;
  float glint = 0.0;
  float cell = floor(vAt.y / 4.0);
  for (float k = -1.0; k < 1.5; k++) {
    float id = cell + k, size = hash(id + 0.31), stray = hash(id + 0.77);
    float y = (id + 0.2 + 0.6 * hash(id)) * 4.0;
    float r = 0.45 + 1.0 * size * size, tall = (r + blur) / 0.72;
    if (hash(id + 0.13) > 0.35 + 0.6 * ends || y < tall || y > vLength - tall) continue; // whole beads only
    // Most beads sit on the string; some have come away beside it.
    float x = path + (stray > 0.72 ? (stray - 0.86) * 24.0 : (stray - 0.36) * 1.2);
    vec2 q = vec2(vAt.x - x, (vAt.y - y) * 0.72);
    float bead = 1.0 - smoothstep(r - blur * 0.5, r + blur, length(q));
    cover = max(cover, bead * (0.55 + 0.45 * size));
    glint = max(glint, bead * smoothstep(0.82, 0.97, size)); // a few catch the light
  }
  float alpha = cover * vLight * mix(0.85, 0.5, vNear);
  if (alpha < 0.01) discard;
  vec3 aurora = mix(uAuroraLeft, uAuroraRight, smoothstep(-0.25, 0.25, vX));
  vec3 color = mix(vec3(0.86, 0.88, 1.0), aurora, 0.3) * (0.8 + 0.12 * uAuroraGain);
  // The seam lights the water nearest the monolith.
  color = mix(color, uSeam, exp(-abs(vX) * 14.0) * 0.5);
  gl_FragColor = vec4(mix(color, vec3(1.15), glint * 0.8), min(1.0, alpha + glint * 0.4 * vLight));
  #include <colorspace_fragment>
}`
