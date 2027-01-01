import { asteroidField, rockLane, rockLift, ROCK_COUNT, ROCK_VERTICES } from './asteroids.ts'

// The edge streaks need FIELD held at or above `on` for `hold` seconds, so a brief spike (a chopped
// intro restarting the structure, a single loud bar) never brings them; they go below `off`.
export const HYPE = { on: 0.6, off: 0.5, hold: 2 }
export const STREAK_COUNT = 40
const approach = (x: number, target: number, dt: number, tau: number) => x + (target - x) * -Math.expm1(-dt / tau)

export function createHype() {
  return { held: 0, on: false, level: 0, offset: 0 }
}

export function updateHype(h: ReturnType<typeof createHype>, section: number, dt: number, gain: number) {
  if (gain === 0) {
    h.held = h.level = 0
    h.on = false
    return
  }
  h.held = section >= HYPE.on ? h.held + dt : 0
  h.on = h.on ? section >= HYPE.off : h.held >= HYPE.hold
  h.level = approach(h.level, h.on ? gain : 0, dt, h.on ? 1.2 : 1.5)
  if (h.level < 0.001) h.level = 0
  // Integrate the speed so a change of level never makes a streak jump.
  else h.offset = (h.offset + dt * (0.25 + 0.3 * h.level)) % 1
}

// Soft quads that show speed: the streaks at the window's edges first, then one motion blur for
// each asteroid. Each vertex holds x, y (its lane), a size and a seed.
export function speedQuads() {
  const quads: number[] = []
  let seed = 412
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function quad(...values: [number, number, number, number]) {
    for (let k = 0; k < 6; k++) quads.push(...values)
  }
  for (let i = 0; i < STREAK_COUNT; i++) {
    // Spread evenly round the window, so chance never bunches them into a visible cluster.
    const angle = ((i + 0.8 * random()) / STREAK_COUNT) * Math.PI * 2
    const radius = 0.9 + 0.75 * random()
    quad(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.0014 + 0.0014 * random(), random())
  }
  const { placements } = asteroidField()
  for (let i = 0; i < ROCK_COUNT; i++) {
    const at = 4 * ROCK_VERTICES * i
    quad(placements[at], placements[at + 1], placements[at + 3], 0)
  }
  return new Float32Array(quads)
}

export const speedVertex = `
attribute vec4 placement;
uniform float aspect, warp, hype, streakOffset, rockSpeed;
uniform float rockDepths[${ROCK_COUNT}];
uniform vec2 look;
varying vec2 coord, screen;
varying float light, streak;
${rockLane}
void main() {
  int corners[6]=int[6](0,1,2,1,2,3);
  int corner=corners[gl_VertexID%6], index=gl_VertexID/6;
  float front=float(corner/2), across=float(corner%2)*2.-1.;
  coord=vec2(across,front);
  streak=index<${STREAK_COUNT}?1.:0.;
  float span=clamp(aspect/1.55,.38,1.);
  vec2 lane;
  float z, reach, wide, depth;
  if(streak>.5) {
    float t=fract(placement.w+streakOffset*(1.+floor(placement.w*2.)));
    z=mix(3.4,.8,t);
    lane=placement.xy*vec2(span,1.);
    reach=.75;
    light=.75*hype*(1.-smoothstep(0.,.3,warp))*smoothstep(0.,.25,t)*(1.-smoothstep(.75,1.,t));
    wide=placement.z;
    depth=6.;
  } else {
    z=rockDepths[index-${STREAK_COUNT}];
    lane=rockLane(placement.xy,span,z);
    // The distance the rock covers while a slow shutter is open.
    reach=.17*rockSpeed;
    light=.8*smoothstep(1.2,3.4,rockSpeed)*(1.-smoothstep(.2,.62,warp))*smoothstep(.05,.2,z)*(1.-smoothstep(3.4,5.2,z));
    wide=placement.z*span*.9/max(z,.04);
    // In front of its rock, so the trailing side softens too.
    depth=max(.04,z-1.2*placement.z*span);
  }
  if(z<=0.||light<=.002) {
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  // Both ends lie on the flight path, the front one nearer to the window.
  vec2 p=lane/max(.04,z+reach*(streak>.5?1.-front:.93-front));
  vec2 dir=normalize(lane);
  p+=vec2(-dir.y,dir.x)*across*wide*(streak>.5?.5+front:1.);
  p=p-look+vec2(0.,.048);
  screen=p*2./vec2(aspect,1.);
  gl_Position=vec4(screen*depth,.989*depth-${rockLift},depth);
}`

export const speedFragment = `
varying vec2 coord, screen;
varying float light, streak;
uniform float vesper, glacialis, abyss, shell;
void main() {
  float side=1.-coord.x*coord.x;
  if(streak>.5) {
    // Only the outer edge of the window: the course and the place ahead stay clear.
    float edge=smoothstep(.42,.86,max(abs(screen.x),abs(screen.y)));
    float a=light*edge*side*coord.y*(1.-smoothstep(.86,1.,coord.y));
    gl_FragColor=vec4(vec3(.65,.85,1.)*a,0.);
    return;
  }
  vec3 key=mix(vec3(1.,.59,.28),vec3(.83,.36,1.),vesper);
  key=mix(key,vec3(.25,.84,1.),glacialis);
  key=mix(key,vec3(1.,.26,.065),abyss);
  key=mix(key,vec3(.7,.88,1.15),shell);
  float a=light*side*side*smoothstep(0.,.8,coord.y)*(1.-smoothstep(.84,1.,coord.y));
  gl_FragColor=vec4((vec3(.12,.12,.2)+key*.3)*a,a);
}`
