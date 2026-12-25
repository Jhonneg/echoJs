import type { Structure } from '../../audio/music/structure.ts'

const BASE_TRAILS = 400
const EXTRA_TRAILS = 660
export const MAX_TRAILS = (BASE_TRAILS + EXTRA_TRAILS) * 3

// The surge needs FIELD held at or above `on` for `hold` seconds, so brief spikes (a chopped
// intro restarting the structure, a single loud bar) never fire it; it releases below `off`.
export const TRAIL_SURGE = { on: 0.6, off: 0.5, hold: 2 }

export function createTrails() {
  return { level: 0, surging: false, surge: 0, offset: 0, held: 0 }
}
type Trails = ReturnType<typeof createTrails>

// FIELD controls the density step. PRESSURE can accelerate the approach but cannot switch the
// extra layers on by itself. Drops leave the stars alone.
export function updateTrails(t: Trails, structure: Structure, dt: number, gain: number) {
  const { section, build } = structure
  if (gain === 0) {
    t.level = t.surge = t.held = 0
    t.surging = false
    return
  }
  t.held = section >= TRAIL_SURGE.on ? t.held + dt : 0
  t.surging = t.surging ? section >= TRAIL_SURGE.off : t.held >= TRAIL_SURGE.hold
  const target = Math.min(1, section + 0.35 * build) * gain
  t.level += (target - t.level) * -Math.expm1(-dt / 0.35)
  t.surge += ((t.surging ? gain : 0) - t.surge) * -Math.expm1(-dt / (t.surging ? 0.24 : 0.65))
  // Integrate velocity so changing the speed never teleports existing trails.
  t.offset = (t.offset + dt * (0.19 * t.level + 0.2 * t.surge)) % 1
}

export function trailCount(t: Trails, low: boolean) {
  const count = (BASE_TRAILS + EXTRA_TRAILS * t.level) * (1 + 2 * t.surge)
  return Math.round(count * (low ? 0.5 : 1))
}

// Each quad travels down a fixed ray from the flight axis. Its two ends
// project at different depths, becoming radial streaks as the drive engages.
export function flightDust() {
  const positions: number[] = []
  let seed = 412
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < MAX_TRAILS; i++) {
    const a = random() * Math.PI * 2,
      radius = 0.025 + random() * 0.49,
      z = random()
    for (let k = 0; k < 6; k++) positions.push(radius * Math.cos(a), radius * Math.sin(a), z)
  }
  return new Float32Array(positions)
}

export const dustVertex = `
uniform float rush, travel, aspect, charge, warp, activity, air, glint, speed, thrust, beat;
uniform float trailOffset, trailLevel, trailSurge;
uniform vec2 look;
varying float light;
varying vec2 coord;
void main() {
  int corners[6]=int[6](0,1,2,1,2,3);
  int corner=corners[gl_VertexID%6];
  float front=float(corner/2);
  float across=float(corner%2)*2.-1.;
  float z=1.-fract(position.z+travel*.16+trailOffset);
  vec2 dir=normalize(position.xy);
  float extent=.0008+activity*.008+rush*.155+trailLevel*.072+trailSurge*.058+charge*charge*.19+warp*(.12+speed*.16+beat*.17);
  vec2 p=position.xy/(.18+2.1*z+(1.-front)*extent);
  p+=dir*(front-.5)*.0016;
  p+=vec2(-dir.y,dir.x)*across*(.00049+.00064*position.z+warp*.00042);
  p=p-look+vec2(0.,.048);
  gl_Position=vec4(p*2./vec2(aspect,1.),.996,1.);
  coord=vec2(across,front);
  // Keep the luminous tunnel and the center of the course legible at high density.
  float coverage=1.-trailSurge*(.18+.57*warp+.34*(1.-smoothstep(.04,.19,length(p))));
  light=max(.08,coverage)*(.32+.16*trailLevel+.42*rush+.4*air+.46*glint+.21*charge+warp*(.58*thrust-.13))*smoothstep(0.,.12,z)*(1.-smoothstep(.76,1.,z));
}`
export const dustFragment = `
uniform float warp;
uniform vec3 tunnelGlow;
varying float light;
varying vec2 coord;
void main() {
  vec3 tint=mix(vec3(.65,.85,1.),mix(vec3(1.),tunnelGlow,.5),warp);
  gl_FragColor=vec4(tint,light*(1.-abs(coord.x))*(.25+.75*coord.y));
}`
