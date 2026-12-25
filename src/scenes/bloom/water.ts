// BR5: reflective lake. three.js's bundled Reflector add-on renders the scene from a camera
// mirrored below the water into a texture; this shader samples it with slow, mostly
// horizontal ripples (stretching reflections into vertical streaks), concentric rings under
// the monolith, a darker foreground and luminous mist along the horizon.
import type { GraphicsQuality } from '../../engine/quality'
import { MONOLITH } from './composition.ts'
import { BURST } from './music.ts'

const TAU = Math.PI * 2
const wrap = (t: number, period: number) => ((t % period) + period) % period / period * TAU

// Wave and ring loops (seconds). Reduced motion holds a fixed pose.
export const WATER_PERIODS = [13, 21, 34, 8] as const // three wave layers, then the rings
export const WATER_STILL_TIME = 5
export function waterPhases(seconds: number, reducedMotion: boolean) {
  const t = reducedMotion || !Number.isFinite(seconds) ? WATER_STILL_TIME : seconds
  return WATER_PERIODS.map(p => wrap(t, p))
}

// Rings spread from directly under the monolith.
export const RING_CENTER = [MONOLITH.center[0], MONOLITH.center[2]] as const

// Reflection texture size as a fraction of the drawing buffer.
export const REFLECTION_SCALE: Record<GraphicsQuality, number> = { high: 0.5, standard: 0.5, low: 0.33 }
export function reflectionSize(width: number, height: number, quality: GraphicsQuality) {
  const s = REFLECTION_SCALE[quality]
  return { width: Math.max(64, Math.round(width * s)), height: Math.max(64, Math.round(height * s)) }
}

// The lake is a few hundred units across and reaches behind the camera. Built from two huge
// triangles, GPU clipping left errors in the interpolated reflection lookup on some cards
// (seen on an NVIDIA GTX 1660: the reflection split along a line and shifted sideways). So
// the plane is subdivided, and the lookup is computed per pixel from the local position.
export const WATER_PLANE = { width: 2400, depth: 1200, segmentsX: 96, segmentsZ: 48 } as const

// BR9: night mood darkens the water and its mist; build fog thickens the mist; a drop sends a
// burst of three rings (BURST in music.ts) out from under the monolith.
export const NIGHT_WATER = { amount: 0.85, fogMist: 0.25 }

export const waterVertexShader = /* glsl */`
varying vec3 vLocal;
varying vec3 vWorld;
void main() {
  vLocal = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

export const waterFragmentShader = /* glsl */`
uniform vec3 color; // required by Reflector; unused
uniform sampler2D tDiffuse;
uniform mat4 textureMatrix;
uniform vec4 uPhase; // waves x3, rings
uniform vec2 uRingCenter;
uniform vec3 uDeep, uMist, uSeamGlow;
uniform vec2 uRingPulse; // BR8 bass hit: seconds since the hit, strength
uniform vec2 uRingBurst; // BR9 drop: seconds since the drop, strength
uniform float uRain; // rising or falling water dimpling the lake (0 = none)
uniform float uMood, uFog;
varying vec3 vLocal;
varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), u.x), u.y);
}
// Small rings where water leaves or meets the lake, one per grid cell, each on its own timing.
float dimples(vec2 p, float time, float dist) {
  vec2 cell = floor(p), at = fract(p) - 0.5;
  float seed = hash(cell), beat = time + seed, age = fract(beat);
  vec2 middle = (vec2(hash(cell + floor(beat) * 7.0), hash(cell + floor(beat) * 7.0 + 31.0)) - 0.5) * 0.5;
  float front = (length(at - middle) - age * 0.2) / (0.006 + 0.0025 * dist);
  return exp(-front * front) * (1.0 - age) * step(hash(cell + floor(beat) * 3.0 + 5.0), uRain * 1.4);
}
void main() {
  vec4 vUv = textureMatrix * vec4(vLocal, 1.0); // reflection lookup, per pixel
  vec2 p = vWorld.xz;
  float dist = length(vWorld - cameraPosition);
  // Ripples vary mostly with depth (z), so each horizontal band samples a shifted row of the
  // reflection: that smears it into vertical streaks and zigzags the seam's reflection.
  // Fine ripples fade with distance (they would only alias there); far water stays glassy.
  // Bands use 1/distance, which is how height below the horizon falls off on screen, so the
  // ripples come out evenly spaced and dense, like the reference, instead of a few wobbles.
  float calm = smoothstep(90.0, 6.0, dist);
  float band = 1.0 / max(dist, 0.5);
  float w = sin(band * 170.0 + uPhase.x) * 0.45 + sin(band * 410.0 + p.x * 0.4 - uPhase.y) * 0.3;
  float side = sin(band * 290.0 + uPhase.y) * 0.55 + sin(band * 640.0 - uPhase.x * 2.0) * 0.3;
  #if DETAIL
  w += (noise(p * vec2(0.5, 3.2) + vec2(cos(uPhase.z), sin(uPhase.z)) * 0.6) - 0.5) * 0.9 * calm;
  #endif
  // Concentric rings under the monolith, spreading outward and fading with distance.
  float r = length(p - uRingCenter);
  float ring = sin(r * 5.5 - uPhase.w) * exp(-r / 6.0) * smoothstep(0.25, 1.2, r);
  // A bass hit sends one bright ring outward from under the monolith.
  float front = (r - uRingPulse.x * 3.0) / 0.35;
  float hit = exp(-front * front) * uRingPulse.y * exp(-uRingPulse.x / 2.0);
  // A drop sends three rings in quick succession.
  for (int k = 0; k < ${BURST.rings}; k++) {
    float age = uRingBurst.x - float(k) * ${BURST.spacing.toFixed(2)};
    if (age < 0.0) continue;
    float f = (r - age * 3.0) / 0.35;
    hit += exp(-f * f) * uRingBurst.y * exp(-age / 2.0);
  }
  ring += hit * 1.5;
  float drops = 0.0;
  if (uRain > 0.002) drops = (dimples(p * 1.7, uPhase.z * 9.0, dist) + dimples(p * 2.9 + 17.0, uPhase.z * 13.0, dist)) * smoothstep(17.0, 5.0, dist) * min(1.0, uRain * 3.0);
  ring += drops * 0.35;
  vec2 offset = vec2(side * 0.5, w + ring * 1.6) * 0.012 * calm;
  vec3 sampled = texture2DProj(tDiffuse, vUv + vec4(offset * vUv.w, 0.0, 0.0)).rgb;
  // Darken the reflection overall but keep its highlights (seam, aurora) bright.
  vec3 reflection = sampled * 0.6 + max(sampled - 0.45, 0.0) * 0.9;
  // Foreground darker; at grazing angles toward the horizon, more reflection.
  float grazing = 1.0 - clamp(abs(normalize(cameraPosition - vWorld).y) * 6.0, 0.0, 1.0);
  vec3 deep = mix(uDeep, uDeep * vec3(0.3, 0.27, 0.52), uMood * ${NIGHT_WATER.amount.toFixed(2)});
  vec3 mistColor = mix(uMist, uMist * vec3(0.3, 0.27, 0.52), uMood * ${NIGHT_WATER.amount.toFixed(2)});
  vec3 water = mix(deep, reflection, 0.42 + 0.38 * grazing);
  water = mix(water, deep * 0.8, smoothstep(26.0, 3.0, dist) * 0.3);
  // Bright thin rings and a soft glow on the water where the seam's light meets it.
  float rings = pow(max(ring, 0.0), 3.0) * exp(-r / 5.0);
  float contact = exp(-abs(p.x - uRingCenter.x) / 0.9) * exp(-r / 7.0);
  water += uSeamGlow * (rings * 2.2 + contact * 0.3 + hit * 0.7 + drops * 0.22 + contact * uRingPulse.y * exp(-uRingPulse.x / 0.4) * 0.6);
  // Luminous mist lying along the horizon.
  water = mix(water, mistColor, smoothstep(16.0, 150.0, dist) * (0.62 + ${NIGHT_WATER.fogMist.toFixed(2)} * uFog));
  gl_FragColor = vec4(water, 1.0);
  #include <colorspace_fragment>
}`

export const WATER_SHADER = {
  name: 'BloomWater',
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    uPhase: { value: null }, uRingCenter: { value: null }, uRingPulse: { value: null }, uRingBurst: { value: null }, uRain: { value: null },
    uMood: { value: null }, uFog: { value: null },
    uDeep: { value: null }, uMist: { value: null }, uSeamGlow: { value: null },
  },
  vertexShader: waterVertexShader,
  fragmentShader: waterFragmentShader,
}
