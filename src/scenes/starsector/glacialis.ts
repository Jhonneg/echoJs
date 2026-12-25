import { shatteredComet } from './sightings.ts'
import { shardGlow } from './strikes.ts'

// The three main comets stay in separate lanes around the flight path. Their
// broad dust fans curve away from the narrow, treble-lit ion stream.
export const cometField = `
vec3 comet(vec2 p, vec2 head, float angle, float size, float phase) {
  vec2 q=turn(-angle)*(p-head)/size;
  float x=max(q.x,0.);
  float r=length(q);
  float width=.008+.074*x;
  float bend=.14*x*x;
  float gas=exp(-abs(q.y+bend)/width);
  float fade=(1.-smoothstep(.05,.82,x))*smoothstep(-.017,.012,q.x);
  float wind=clockTime*.11+phase;
  float threads=noise(vec2(11.*x-wind*4.,q.y/width*5.+bend*36.));
  vec3 dust=mix(vec3(.12,.29,.87),vec3(.28,.91,1.),threads);
  vec3 c=dust*(gas*fade)*(.6+.55*threads+.76*tailLight);
  float filament=abs(q.y+bend*1.44+.045*x+.004*sin(20.*x-wind));
  c+=vec3(.36,.56,1.)*exp(-filament/(.002+.009*x))*fade*(.36+tailLight);
  float ion=exp(-abs(q.y-.017*sin(x*5.))/(.003+.013*x));
  float ripple=.5+.5*cos(34.*x-13.*wind);
  c+=vec3(.46,.98,1.)*ion*fade*(.48+tailLight*(1.+ripple));
  c+=vec3(.21,.67,1.)*(.52+.74*tailLight)*exp(-r*22.);
  c+=vec3(.74,1.,1.)*exp(-r*90.)*(1.+tailLight);
  return c;
}
${shatteredComet}
vec3 glacialisSky(vec2 p, vec3 sky) {
  vec2 q=turn(.35)*p;
  float cloud=clouds(q*vec2(1.8,4.3)+vec2(6.,clockTime*.002));
  float lane=q.y-.09+.23*(cloud-.48);
  float veil=exp(-abs(lane)*8.)*cloud;
  vec3 c=sky*vec3(.4,.66,.79);
  c+=vec3(.01,.53,.64)*veil*(.83+.42*mids);
  c+=vec3(.04,.25,.42)*pow(cloud,3.);
  c+=stars(p*1.42+3.)*(.22+veil);
  float leg=region==2.?passage:0.;
  float span=min(aspect,1.85);
  float drift=clockTime*.055+travel*.032;
  vec2 mainHead=vec2(span*(.135+.038*cos(drift)),.165+.043*cos(drift));
  vec2 leftHead=vec2(-span*(.211+.025*sin(drift)),.248-.028*sin(drift));
  vec2 lowHead=vec2(span*(.294+.036*cos(drift*.8)),-.095+.032*cos(drift*.8));
  mainHead=mainHead*(1.+.14*leg)-1.23*parallax;
  leftHead-=.63*parallax;
  lowHead-=.86*parallax;
  c+=comet(p,mainHead,.48,1.15+.35*leg,.6);
  c+=comet(p,leftHead,.58,.61,2.);
  c+=comet(p,lowHead,.39,.49,3.);
  c+=shatteredComet(p,vec2(-.09*span,.132)-vec2(.024,.013)*sin(drift),.53,.25,1.);
  c+=comet(p,vec2(-.30*span,.02)+vec2(.018,.011)*cos(drift),.57,.38,4.);
  c+=flare(p-mainHead,vec3(.37,.89,1.),.69+tailLight*.43);
  return c;
}`

type Point = [number, number, number]
export const ICE_COUNT = 104
export const VERTICES_PER_SHARD = 60

// One draw of irregular double-ended prisms. Repeated per-vertex placement
// keeps the triangles of each fragment together as it spins and passes by.
export function iceField() {
  const positions: number[] = [],
    placements: number[] = []
  let seed = 1089
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < ICE_COUNT; i++) {
    const side = i % 2 ? 1 : -1
    const angle = (random() - 0.45) * 2.2
    const x = side * (0.125 + random() * 0.29) * Math.cos(angle)
    const y = 0.29 * Math.sin(angle) + 0.05
    const offset = random()
    const size = i < 7 ? 0.023 + 0.025 * random() : 0.003 + 0.015 * random() ** 2
    const top: Point = [0.33 * random(), 1.35 + random() * 0.6, 0.12]
    const base: Point = [-0.31 * random(), -1.25 - random() * 0.57, -0.15]
    const lower: Point[] = [],
      upper: Point[] = []
    for (let j = 0; j < 5; j++) {
      const theta = j * Math.PI * 0.4
      const radius = 0.45 + 0.3 * random()
      const u = Math.cos(theta) * radius,
        v = Math.sin(theta) * radius
      lower.push([u, -0.63 + 0.24 * random(), v])
      upper.push([0.87 * u, 0.52 + 0.35 * random(), 0.87 * v])
    }
    for (let j = 0; j < 5; j++) {
      const k = (j + 1) % 5
      const a = lower[j],
        b = lower[k],
        c = upper[j],
        d = upper[k]
      for (const point of [top, d, c, c, d, b, c, b, a, base, a, b]) {
        positions.push(...point)
        placements.push(x, y, offset, size)
      }
    }
  }
  return { positions: new Float32Array(positions), placements: new Float32Array(placements) }
}

export const iceVertex = `
attribute vec4 placement;
uniform float aspect, clockTime, travel, warp, glacialis;
uniform vec2 look;
varying vec3 facePoint;
varying vec3 triangle;
varying vec2 glass;
varying float opacity, struck;
${shardGlow}
mat2 spin(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  float seed=placement.z;
  float t=fract(seed+travel*.041+clockTime*.007);
  float depth=1.56-1.22*t;
  vec3 vertex=position;
  vertex.xz=spin(seed*45.+clockTime*(.06+.14*seed))*vertex.xz;
  vertex.yz=spin(.62*sin(seed*41.+clockTime*.09))*vertex.yz;
  vertex.xy=spin(seed*31.+clockTime*.06)*vertex.xy;
  facePoint=vertex;
  int corner=gl_VertexID%3;
  triangle=corner==0?vec3(1,0,0):corner==1?vec3(0,1,0):vec3(0,0,1);
  float size=placement.w*mix(.63,1.,smoothstep(.4,1.4,aspect));
  vec2 center=placement.xy*vec2(min(1.55,aspect),1.);
  vec2 p=(center+vertex.xy*size)/(depth-vertex.z*size);
  glass=p-look*(1.+.45/depth);
  opacity=glacialis*smoothstep(0.,.13,t)*(1.-smoothstep(.86,1.,t));
  opacity*=1.-smoothstep(.18,.67,warp);
  struck=shardGlow(seed);
  gl_Position=vec4((glass+vec2(0.,.048))*2./vec2(aspect,1.),.99,1.);
}`

export const iceFragment = `
varying vec3 facePoint;
varying vec3 triangle;
varying vec2 glass;
varying float opacity, struck;
uniform float iceLight;
void main(){
  vec3 n=normalize(cross(dFdx(facePoint),dFdy(facePoint)));
  float lit=.5+.5*dot(n,normalize(vec3(-.55,.74,.4)));
  float rim=pow(1.-abs(n.z),2.);
  vec3 pixel=triangle/max(fwidth(triangle),vec3(.0001));
  float edge=1.-smoothstep(.1,1.15,min(pixel.x,min(pixel.y,pixel.z)));
  float frost=.5+.5*sin(8.*facePoint.y+3.*facePoint.x);
  vec3 ice=mix(vec3(.025,.095,.29),vec3(.2,.93,1.),lit*lit);
  ice+=vec3(.36,.69,1.)*(.46*edge+.14*frost);
  ice+=vec3(.52,.77,1.)*(rim+.55*step(.83,lit));
  ice+=vec3(.16,.56,.78)*iceLight*(.43+lit);
  ice+=struck*(vec3(.34,.78,.95)*(.35+lit)+vec3(.7,.9,1.)*edge);
  float clear=smoothstep(.095,.19,length(glass));
  gl_FragColor=vec4(ice,opacity*clear*min(1.,.39+.46*lit+.21*edge+.5*struck));
}`
