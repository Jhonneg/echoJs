import type { GraphicsQuality } from '../../engine/quality.ts'
import { clampSignal } from '../../audio/signal.ts'
import type { MusicPilot } from './musicPilot.ts'

export const emberCount = (quality: GraphicsQuality) => quality === 'low' ? 48 : 96

// Seeds alternate between the banks, so the first two of every sixteen are one on each side.
export const NEAR_EVERY = 16

// One immutable buffer. Low draws the same first half, so switching quality
// doesn't move the remaining sparks. Each triple sets bank, start time and heat.
export function createEmberSeeds() {
  let seed = 1763
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const seeds = new Float32Array(emberCount('standard') * 3)
  for (let i = 0; i < seeds.length; i += 3) {
    seeds[i] = (i % 2 ? -1 : 1) * (.12 + .88 * random())
    seeds[i + 1] = random()
    seeds[i + 2] = random()
  }
  return seeds
}

// Lift quiet treble without changing the sky or the peak. The pilot already
// applied gain, so normalize before the curve and restore it afterwards.
export function emberLight(music: MusicPilot, reactivity: number) {
  const gain = clampSignal(reactivity)
  if (!gain) return 0
  const accent = clampSignal((.65 * music.presence + music.air) / gain)
  return music.weight * gain * 1.22 * accent / (.22 + accent)
}

export const emberVertex = `
uniform float travel;
uniform float light;
uniform float pixels;
varying float power;
varying float heat;
void main() {
  heat = position.z;
  // Integer cycles over ten seconds keep every path continuous at the wrap.
  float age = fract(position.y + travel * (4. + floor(3. * heat)));
  float fade = smoothstep(0., .22, age) * (1. - smoothstep(.48, 1., age));
  float width = clamp(projectionMatrix[1][1] / projectionMatrix[0][0], .55, 1.8);
  float portrait = 1. - smoothstep(.55, 1.2, width);
  // One spark in eight, split between the banks, drifts past close by.
  float near = gl_VertexID % ${NEAR_EVERY} < 2 ? 1. : 0.;
  float depth = (1. - .38 * near) * (17. + 12. * fract(17. * position.y) - 12. * age) * (1. - .32 * portrait);
  float wind = sin(5. * age + 16. * heat);
  float x = position.x * (3. + 3.9 * width - 2. * portrait) + .48 * wind;
  // Let the nearest sparks cross the foreground below the disc on tall screens.
  float y = .75 + (abs(position.x) * 1.15 + age * (2.4 + 1.65 * heat)) * (1. - .6 * portrait);
  vec4 eye = viewMatrix * vec4(x, y, cameraPosition.z - depth, 1.);
  gl_Position = projectionMatrix * eye;

  // Centre on the resting eclipse with room for drift, camera sway and bass.
  vec2 ray = eye.xy / -eye.z;
  float clear = smoothstep(.15, .2, length(ray - vec2(0., .074)));
  clear *= 1. - smoothstep(.03, .105, ray.y);
  float size = clamp(pixels * (.18 + .17 * heat) / depth, 6., 26.);
  size *= 1. + .8 * near;
  gl_PointSize = size;
  power = light * fade * clear * (.56 + .66 * heat);
}`

export const emberFragment = `
varying float power;
varying float heat;
void main() {
  vec2 d = gl_PointCoord - .5;
  vec2 core = vec2(d.x + .2 * d.y, d.y * .68);
  float pin = exp(-140. * dot(core, core));
  float glow = exp(-18. * dot(d, d));
  vec3 rose = mix(vec3(1., .12, .27), vec3(1., .64, .43), heat * pin);
  gl_FragColor = vec4(rose, min(1., power * (pin + .24 * glow)));
}`
