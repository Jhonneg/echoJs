// BR3: sky dome and aurora curtains, placed from the Resonant Monolith reference in the same
// 16:9 screen fractions as composition.ts. The dome shader works from the view direction, so
// a mirrored camera (BR5 reflections) sees a correct mirrored sky for free.
import { CAMERA_PITCH, FOV_DEGREES, REFERENCE_ASPECT } from './composition.ts'

// A curtain: its bright lower edge runs from (x0, y0) to (x1, y1) in screen fractions and the
// rays rise `height` above it. Colours are sRGB hex; `strength` is relative brightness.
export interface Curtain {
  x0: number, y0: number, x1: number, y1: number
  height: number, color: string, strength: number, period: number
  side: 'left' | 'right'
  lowQuality: boolean // BR3: kept on Low. Since BR7 Low keeps all curtains; this marks the main pair.
}
export const CURTAINS: readonly Curtain[] = [
  { x0: -0.25, y0: 0.12, x1: 0.44, y1: 0.36, height: 0.26, color: '#79f0c6', strength: 1, period: 41, side: 'left', lowQuality: true },
  { x0: -0.2, y0: 0.02, x1: 0.32, y1: 0.16, height: 0.16, color: '#62d8c0', strength: 0.55, period: 29, side: 'left', lowQuality: false },
  { x0: 0.57, y0: 0.44, x1: 0.76, y1: 0.33, height: 0.4, color: '#b48cf0', strength: 0.75, period: 53, side: 'right', lowQuality: false },
  { x0: 0.7, y0: 0.32, x1: 1.25, y1: 0.18, height: 0.34, color: '#f29ad6', strength: 1, period: 37, side: 'right', lowQuality: true },
]

// Pose shown with reduced motion: a fixed moment of the loop.
export const STILL_TIME = 12

// Phase (radians, wrapped) for each curtain at `seconds`. Wrapping keeps the shader's sin/cos
// continuous, so the motion loops seamlessly; reduced motion holds the still pose.
export function curtainPhases(seconds: number, reducedMotion: boolean) {
  const t = reducedMotion || !Number.isFinite(seconds) ? STILL_TIME : seconds
  return CURTAINS.map(c => ((t / c.period) % 1) * Math.PI * 2)
}

// Overall aurora brightness: a slow breathing between 0.85 and 1, shared with the light the
// aurora casts on the mountains so sky and land stay in sync.
export function auroraGain(phases: readonly number[]) {
  return 0.925 + 0.075 * Math.sin(phases[0] * 2 + 0.6)
}

// BR9: the aurora's hue follows the music's brightness. Every curtain leans part of the way
// toward the green (duller music) or the pink (brighter music); at most HUE_SHIFT.amount of
// the way, so the left side stays greener and the right pinker. hue 0 = the approved colours.
export const HUE_SHIFT = { amount: 0.4, green: '#79f0c6', pink: '#f29ad6' }
export function hueShift(hue: number) {
  const h = Number.isFinite(hue) ? Math.max(-1, Math.min(1, hue)) : 0
  return { toward: h >= 0 ? HUE_SHIFT.pink : HUE_SHIFT.green, mix: Math.abs(h) * HUE_SHIFT.amount }
}

// BR9 night mood: at full mood the sky keeps NIGHT.sky of its light (bluer), and the aurora
// grows more saturated and brighter. A drop's swell lifts the sky near the horizon by up to
// NIGHT.swell, fading out higher up so the aurora stays visible.
export const NIGHT = { sky: 0.8, auroraSaturation: 0.5, auroraBoost: 0.3, swell: 0.35 }

// Song shape (music.ts SONG). A build's charge darkens the sky behind the curtains by up to
// `dark`, so the brightening aurora stands out. uReach stretches every curtain's rays upward, to
// at most `reachMax` of the screen height (a taller curtain keeps its own): stretched further,
// the tall right-hand curtains lose their falloff and turn into flat walls of colour. A drop's
// storm lights the sky around each curtain with its colour (halo: brightness, and spread as a
// multiple of the curtain's height). A brighter aurora rolls its highlights off toward full
// brightness, keeping their hue, instead of clipping to white: from `start`, fully on at
// uRolloff 1. At idle (charge 0, reach 1, storm 0, roll-off 0) the sky is the approved one.
export const SONG_SKY = { dark: 0.4, reachMax: 0.5, halo: 0.2, spread: 1.8, start: 0.7 }

// Shader constants derived from the camera, so the dome lines up with the layout.
export const SKY_DEFINES = {
  TAN_HALF_FOV: Math.tan((FOV_DEGREES * Math.PI) / 360).toFixed(6),
  REF_ASPECT: REFERENCE_ASPECT.toFixed(6),
  PITCH: CAMERA_PITCH.toFixed(6),
}

export const skyVertexShader = /* glsl */`
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

// Curtains are evaluated in reference screen fractions (fx, fy: 0 = left/top) of the fixed
// camera, computed from the world view direction.
export const skyFragmentShader = /* glsl */`
uniform vec3 uTop, uMid, uHorizon, uHorizonPink;
uniform vec3 uColor[4];
uniform vec4 uEdge[4]; // x0, y0, x1, y1
uniform vec2 uShape[4]; // height, strength
uniform vec4 uPhase;
uniform float uGain;
uniform float uMood, uSwell; // BR9: night mood (0 = approved look), drop swell
uniform float uCharge, uReach, uStorm, uRolloff; // song shape: build charge, curtain height, drop storm, highlight roll-off
varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), u.x), u.y);
}
float fbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < RAY_OCTAVES; i++) { sum += amp * noise(p); p *= 2.1; amp *= 0.5; }
  return sum;
}
float reach(int i) { return min(uShape[i].x * uReach, max(uShape[i].x, ${SONG_SKY.reachMax.toFixed(2)})); }
float curtain(vec2 f, int i, float phase) {
  vec4 e = uEdge[i];
  float along = clamp((f.x - e.x) / (e.z - e.x), 0.0, 1.0);
  // Folds: large slow S-curves plus small ripples along the lower edge.
  float edge = mix(e.y, e.w, along) + 0.045 * sin(along * 6.2 + phase) + 0.012 * sin(f.x * 29.0 - phase * 2.0);
  float above = edge - f.y; // > 0 above the lower edge
  float fade = above > 0.0 ? exp(-above / reach(i) * 2.6) : exp(above * 70.0);
  float ends = smoothstep(0.0, 0.15, along) * smoothstep(1.0, 0.8, along);
  // Fine streaks leaning with the fold, drifting on a circle in noise space (seamless loop).
  vec2 drift = vec2(cos(phase), sin(phase)) * 0.28; // small circle: gentle shimmer
  float slant = f.x + above * 0.45 + 0.03 * sin(above * 12.0 + phase);
  float rays = fbm(vec2(slant * 150.0, above * 3.0) + drift);
  float soft = fbm(vec2(slant * 18.0, above * 1.5) - drift);
  rays = smoothstep(0.35, 0.8, rays) * 0.3 + smoothstep(0.38, 0.68, soft) * 0.7;
  return fade * ends * (0.12 + 1.15 * rays) * uShape[i].y;
}
// A storm's light in the sky around a curtain: soft, wide, no streaks.
float halo(vec2 f, int i) {
  vec4 e = uEdge[i];
  float along = clamp((f.x - e.x) / (e.z - e.x), 0.0, 1.0);
  float above = mix(e.y, e.w, along) - f.y;
  float v = above > 0.0 ? exp(-above / (reach(i) * ${SONG_SKY.spread.toFixed(2)})) : exp(above * 12.0);
  return v * smoothstep(0.0, 0.3, along) * smoothstep(1.0, 0.7, along) * uShape[i].y;
}
void main() {
  vec3 d = normalize(vWorld - cameraPosition);
  // Reflections (BR5) see the dome from below; use the mirrored direction there.
  d.y = abs(d.y);
  float cp = cos(PITCH), sp = sin(PITCH);
  float cy = d.y * cp + d.z * sp, depth = d.y * sp - d.z * cp;
  vec2 f = vec2(d.x / depth / (TAN_HALF_FOV * REF_ASPECT), cy / depth / TAN_HALF_FOV);
  f = vec2((f.x + 1.0) * 0.5, (1.0 - f.y) * 0.5);
  float elevation = clamp(1.0 - f.y / 0.661, 0.0, 1.0); // 0 at the horizon, 1 at the top
  vec3 horizon = mix(uHorizon, uHorizonPink, smoothstep(0.35, 1.1, f.x));
  vec3 sky = mix(horizon, uMid, smoothstep(0.0, 0.45, elevation));
  sky = mix(sky, uTop, smoothstep(0.4, 1.0, elevation));
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    glow += uColor[i] * curtain(f, i, uPhase[i]);
    if (uStorm > 0.0) glow += uColor[i] * halo(f, i) * uStorm * ${SONG_SKY.halo.toFixed(2)};
  }
  // BR9: loud sections and builds deepen the sky toward night; the aurora grows richer.
  sky = mix(sky, sky * vec3(0.3, 0.26, 0.52), uMood * ${NIGHT.sky.toFixed(2)});
  sky *= 1.0 - ${SONG_SKY.dark.toFixed(2)} * uCharge;
  float lum = dot(glow, vec3(0.299, 0.587, 0.114));
  glow = mix(vec3(lum), glow, 1.0 + ${NIGHT.auroraSaturation.toFixed(2)} * uMood) * (1.0 + ${NIGHT.auroraBoost.toFixed(2)} * uMood);
  // A drop: one soft swell of light low in the sky (not a strobe; it rises and fades smoothly).
  sky += uHorizon * uSwell * ${NIGHT.swell.toFixed(2)} * exp(-elevation * 3.0);
  vec3 color = sky + max(glow, 0.0) * uGain * 0.85;
  float peak = max(max(color.r, color.g), color.b), start = ${SONG_SKY.start.toFixed(2)};
  float rolled = peak > start ? start + (1.0 - start) * (1.0 - exp(-(peak - start) / (1.0 - start))) : peak;
  color = mix(color, color * (rolled / max(peak, 1e-4)), uRolloff);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`
