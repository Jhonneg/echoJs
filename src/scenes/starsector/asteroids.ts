// Small fragments stream along fixed rays. Keep the same forward corridor
// on both quality levels, with fewer distant pieces on Low.
const fieldDepth = 6
export const ROCK_COUNT = 84
export const LOW_ROCK_COUNT = 44
const sides = 8
export const ROCK_VERTICES = sides * 8 * 3
type Point = [number, number, number]

/** How far the rocks travel in a second, in units of depth. */
export const rockSpeed = (rush: number) => 0.9 + 3.2 * rush * rush

// Rocks are only ever admitted at the back of the field. Each slot is reused once per field
// length, staggered across both quality presets, and `density` is the share of slots filled.
export function advanceRocks(depths: Float32Array, start: number, distance: number, density: number) {
  const spacing = fieldDepth / ROCK_COUNT
  for (let i = 0; i < ROCK_COUNT; i++) {
    depths[i] = Math.max(0, depths[i] - distance)
  }
  if (density <= 0) return
  for (let slot = Math.floor(start / spacing) + 1; slot <= Math.floor((start + distance) / spacing); slot++) {
    if ((slot * 0.618034) % 1 >= density) continue
    // 37 is coprime to 84 and distributes early arrivals across the buffer.
    depths[(slot * 37) % ROCK_COUNT] = fieldDepth - (start + distance - slot * spacing)
  }
}

export function asteroidField() {
  const positions: number[] = [], placements: number[] = []
  let seed = 4903
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < ROCK_COUNT; i++) {
    const angle = random() * Math.PI * 2
    // An oval about the shape of the window, wide enough to leave the course and the place ahead clear.
    const reach = 0.8 + 1.2 * random()
    const x = Math.cos(angle) * reach
    const y = Math.sin(angle) * reach * 0.72
    const radius = Math.hypot(x, y)
    const offset = random() * fieldDepth
    const size = radius * (0.012 + 0.08 * random() ** 2)
    const rings: Point[][] = []
    const squash = 0.65 + 0.4 * random()
    for (let j = 0; j < 4; j++) {
      const ring: Point[] = []
      for (let k = 0; k < sides; k++) {
        const angle = (k + 0.5 * (j % 2) + random() * 0.28) * Math.PI * 2 / sides
        const latitude = (j - 1.5 + 0.36 * (random() - 0.5)) * Math.PI / 5
        const radius = Math.cos(latitude) * (0.74 + 0.44 * random())
        ring.push([Math.cos(angle) * radius, Math.sin(latitude) * squash, Math.sin(angle) * radius])
      }
      rings.push(ring)
    }
    function face(a: Point, b: Point, c: Point) {
      for (const point of [a, b, c]) {
        positions.push(...point)
        placements.push(x, y, offset, size)
      }
    }
    for (let k = 0; k < sides; k++) {
      const l = (k + 1) % sides
      face([0, -squash, 0], rings[0][k], rings[0][l])
      for (let j = 0; j < 3; j++) {
        const a = rings[j], b = rings[j + 1]
        if (j % 2) {
          face(a[k], b[k], b[l])
          face(a[k], b[l], a[l])
        } else {
          face(a[k], b[k], a[l])
          face(a[l], b[k], b[l])
        }
      }
      face([0, squash, 0], rings[3][l], rings[3][k])
    }
  }
  return { positions: new Float32Array(positions), placements: new Float32Array(placements) }
}

// Shared with the motion blur, which has to follow the rocks exactly.
export const rockLane = `
vec2 rockLane(vec2 at, float span, float z) {
  vec2 lane=at*vec2(span,1.);
  return lane+normalize(lane)*span*.13*max(z-1.,0.);
}`
export const rockLift = '.004*min(1.,depth/.16)'

export const rockVertex = `
attribute vec4 placement;
uniform float aspect, clockTime, warp;
uniform float rockDepths[${ROCK_COUNT}];
uniform vec2 look;
varying vec3 facePoint, stone;
varying float haze;
${rockLane}
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  float seed=placement.z;
  float z=rockDepths[gl_VertexID/${ROCK_VERTICES}];
  if(z<=0.) {
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float span=clamp(aspect/1.55,.38,1.);
  float live=1.-smoothstep(.2,.62,warp);
  float size=placement.w*span*live*smoothstep(.035,.18,z)*(1.-smoothstep(4.4,6.,z));
  vec2 lane=rockLane(placement.xy,span,z);
  vec3 v=position;
  v.xz=spin(13.*seed+clockTime*(.45+.17*seed))*v.xz;
  v.yz=spin(5.*seed-clockTime*.62)*v.yz;
  v.xy=spin(seed)*v.xy;
  stone=position;
  facePoint=v;
  float depth=max(.04,z-size*v.z);
  vec2 p=(lane+size*v.xy)/depth-look+vec2(0.,.048);
  // Reserve the depth interval behind the hull and ahead of distant ice.
  gl_Position=vec4(p*2./vec2(aspect,1.)*depth,.989*depth-${rockLift},depth);
  haze=smoothstep(.45,5.8,z);
}`

export const rockFragment = `
varying vec3 facePoint, stone;
varying float haze;
uniform float vesper, glacialis, abyss, shell;
// Fractured mineral strata in object space. Fade fine chips at a distance.
float chips(vec3 p) {
  vec3 cell=floor(p);
  vec3 f=fract(p);
  vec3 h=fract(cell*vec3(.1031,.103,.0973));
  h+=dot(h,h.yzx+33.33);
  float seed=fract((h.x+h.y)*h.z);
  return seed*step(.52,dot(f,vec3(.32,.6,.28)));
}
void main(){
  vec3 n=normalize(cross(dFdx(facePoint),dFdy(facePoint)));
  vec3 sun=normalize(vec3(-.76+.99*abyss,.65,-.16));
  float light=dot(n,sun);
  float rim=pow(1.-abs(n.z),2.);
  vec3 key=mix(vec3(1.,.59,.28),vec3(.83,.36,1.),vesper);
  key=mix(key,vec3(.25,.84,1.),glacialis);
  key=mix(key,vec3(1.,.26,.065),abyss);
  key=mix(key,vec3(.7,.88,1.15),shell);
  vec3 rock=vec3(.046,.046,.104)+vec3(.081,.069,.106)*(.5+.5*n.y);
  vec3 strata=vec3(stone.x+.69*stone.z,stone.y-.38*stone.x,stone.z);
  float grain=sin(strata.y*31.+sin(stone.x*12.)+stone.z*7.)*.5+.5;
  float detail=1.-smoothstep(.025,.085,length(fwidth(stone)));
  float fleck=.65*chips(strata*vec3(7.,15.,6.))+.35*chips(strata*27.);
  rock+=key*(.13*step(-.12,light)+.24*step(.29,light)+.31*step(.66,light))*(.81+.19*grain);
  rock*=1.-.52*detail*fleck;
  rock+=step(.55,fleck)*detail*key*(.10+.19*max(0.,light));
  rock+=rim*mix(vec3(.18,.32,.57),key*1.32,smoothstep(-.5,.2,light));
  rock+=key*pow(max(0.,light),6.)*.35;
  gl_FragColor=vec4(mix(rock,vec3(.16,.19,.34)+key*.11,haze*.81),1.);
}`
