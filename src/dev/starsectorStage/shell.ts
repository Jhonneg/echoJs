// The Shell: an unfinished shell of small panels around a white star. The panels are grouped into large plates, light
// escapes along the seams between them, and some plates are missing. Real geometry, lit by its own shader.
//
// Only two things follow the music: each bass strike runs round the seams of one plate, and the star is brighter in
// louder sections.
import { BufferAttribute, BufferGeometry, IcosahedronGeometry, Vector3 } from 'three'
import { STRIKE_COUNT } from '../../scenes/starsector/strikes'

const PLATES = 34
const KIND = { panel: 0, seam: 1, frame: 2, loose: 3 } as const
type Cell = { n: Vector3; ring: Vector3[] }

function randomFrom(seed: number) {
  const next = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const spread = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next())
  return { next, direction: () => new Vector3(spread(), spread(), spread()) }
}

// Smooth noise from a few waves, about -1 to 1. Cheap, and the same on every computer.
const wave = (v: Vector3, k: number, seed: number) =>
  (Math.sin(k * (v.x + 0.6 * v.y) + seed) + Math.sin(k * (1.1 * v.y - 0.7 * v.z) + 2.1 * seed) + Math.sin(k * (0.9 * v.z + 0.8 * v.x) + 3.7 * seed)) / 3

/** Six-sided cells (and twelve five-sided ones) covering a sphere: the dual of a divided icosahedron. */
function cells(divisions: number): Cell[] {
  const at = new IcosahedronGeometry(1, divisions - 1).getAttribute('position')
  const found = new Map<string, Cell>()
  const corners = [new Vector3(), new Vector3(), new Vector3()]
  for (let i = 0; i < at.count; i += 3) {
    corners.forEach((c, k) => c.fromBufferAttribute(at, i + k).normalize())
    const middle = corners[0].clone().add(corners[1]).add(corners[2]).normalize()
    for (const c of corners) {
      // Adding 0 turns -0 into 0, which would otherwise make a second key for the same corner.
      const key = [c.x, c.y, c.z].map(x => Math.round(x * 1e4) + 0).join()
      const cell = found.get(key) ?? { n: c.clone(), ring: [] }
      cell.ring.push(middle)
      found.set(key, cell)
    }
  }
  for (const { n, ring } of found.values()) {
    const side = new Vector3(n.z, 0.01, -n.x).cross(n).normalize(), up = n.clone().cross(side)
    ring.sort((a, b) => Math.atan2(a.dot(up), a.dot(side)) - Math.atan2(b.dot(up), b.dot(side)))
  }
  return [...found.values()]
}

/** `divisions` sets how fine the panels are: 32 on Standard. The ship looks along -Z, so +Z faces it. */
export function shellGeometry(divisions = 32) {
  const random = randomFrom(20270101)
  const mouth = new Vector3(0.52, 0.3, 0.8).normalize()
  const sites = Array.from({ length: PLATES }, (_, i) => {
    const z = 1 - (2 * (i + 0.5)) / PLATES, turn = i * 2.39996, flat = Math.sqrt(1 - z * z)
    return new Vector3(flat * Math.cos(turn), flat * Math.sin(turn), z).addScaledVector(random.direction(), 0.13).normalize()
  })
  const open = sites.map(q => q.dot(mouth) > 0.73)
  const axes = sites.map(q => { const side = new Vector3(q.z, 0.01, -q.x).cross(q).normalize(); return { side, up: q.clone().cross(side) } })
  const round = (plate: number, n: Vector3) => Math.atan2(n.dot(axes[plate].up), n.dot(axes[plate].side)) / (2 * Math.PI) + 0.5
  const positions: number[] = [], normals: number[] = [], looks: number[] = [], seams: number[] = []
  const all = cells(divisions)
  // One fan per cell. look: kind, edge (0 in the middle, 1 at the rim), a random tone, and distance from the seam.
  function fan(centre: Vector3, normal: Vector3, ring: Vector3[], kind: number, tone: number, distance: number, seam: number[]) {
    ring.forEach((c, i) => {
      for (const [v, edge] of [[centre, 0], [c, 1], [ring[(i + 1) % ring.length], 1]] as const) {
        positions.push(v.x, v.y, v.z)
        normals.push(normal.x, normal.y, normal.z)
        looks.push(kind, edge, tone, distance)
        seams.push(...seam)
      }
    })
  }
  for (const { n, ring } of all) {
    const bent = n.clone().add(new Vector3(wave(n, 4.1, 1), wave(n, 4.7, 2), wave(n, 4.3, 3)).multiplyScalar(0.05)).normalize()
    let first = 0, second = 1, a = -2, b = -2
    sites.forEach((q, i) => {
      const d = bent.dot(q)
      if (d > a) { second = first; b = a; first = i; a = d } else if (d > b) { second = i; b = d }
    })
    const distance = Math.acos(Math.min(1, b)) - Math.acos(Math.min(1, a))
    const ragged = wave(n, 17, 5), stray = random.next()
    const border = [first, second, round(first, n), round(second, n)]
    let kind: number = KIND.panel
    if (open[first]) {
      if (open[second] || distance > 0.09 + 0.08 * ragged) {
        // Only the frame stands at the edge of a missing plate, and past it nothing at all.
        if (open[second] || distance > 0.27 + 0.16 * ragged) continue
        kind = KIND.frame
      }
    } else if (distance < 0.036 || stray > 0.997) kind = KIND.seam
    const lift = kind === KIND.seam ? 0.975 : kind === KIND.frame ? 0.985 : 1 + 0.006 * wave(sites[first], 9, 4)
    const grow = kind === KIND.seam ? 1.12 : 1
    fan(n.clone().multiplyScalar(lift), n, ring.map(c => n.clone().addScaledVector(c.clone().sub(n), grow).multiplyScalar(lift)), kind, 0.35 * ((first * 0.618) % 1) + 0.65 * random.next(), distance, border)
  }
  // Panels on their way in. They keep their own centre in `normal`, and the shader turns them.
  for (let i = 0; i < 46; i++) {
    const { n, ring } = all[Math.floor(random.next() * all.length)], t = random.next()
    const centre = mouth.clone().addScaledVector(random.direction(), 0.34).normalize().multiplyScalar(1.05 + 0.7 * t * t)
    fan(new Vector3(), centre, ring.map(c => c.clone().sub(n).multiplyScalar(0.95)), KIND.loose, random.next(), 1, [random.next(), random.next(), 0, 0])
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  geometry.setAttribute('look4', new BufferAttribute(new Float32Array(looks), 4))
  geometry.setAttribute('seam', new BufferAttribute(new Float32Array(seams), 4))
  // The plates a strike can light: whole ones that face the ship, not those at the rim.
  const struck = sites.flatMap((q, i) => (!open[i] && q.z > 0.42 ? [i] : []))
  return { geometry, struck }
}

/** Small warm lights of the builders, scattered over the outside. */
export function lampGeometry() {
  const random = randomFrom(77), positions: number[] = [], seeds: number[] = []
  for (let i = 0; i < 230; i++) {
    const at = random.direction().normalize().multiplyScalar(1.012)
    positions.push(at.x, at.y, at.z)
    seeds.push(random.next())
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('seed', new BufferAttribute(new Float32Array(seeds), 1))
  return geometry
}

// Where the Shell hangs, in viewport heights from the middle. It grows slowly as the ship comes closer.
const placing = `
uniform float aspect, travel, passage, warp, clockTime, resolution;
uniform vec2 look;
vec2 shellLens() { return (vec2(.054*min(1.,aspect),.028)*sin(travel*vec2(.21,.137))+look*.65); }
vec2 shellCentre() {
  float wide=smoothstep(.54,1.54,aspect);
  vec2 c=vec2(min(.155*aspect,.276)*wide,mix(.2,.163,wide))-.6*shellLens()-vec2(0.,.048);
  return c/(1.+1.6*warp*warp)+vec2(0.,.048)-look;
}
float shellSize() { return mix(.15,.262,smoothstep(.54,1.54,aspect))*(1.+.19*passage)/(1.+1.6*warp*warp); }
mat3 shellTurn() {
  float a=-.34+.4*passage+.0035*clockTime, b=.1;
  return mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b))*mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
}
vec4 shellPoint(vec3 v) {
  vec2 p=shellCentre()+shellSize()*v.xy/(1.-.2*v.z);
  // Behind the asteroids and in front of the sky.
  return vec4(p*2./vec2(aspect,1.),.9945-.0018*v.z,1.);
}`

export const shellVertex = `
attribute vec4 look4, seam;
varying vec3 facing, place, body;
varying vec4 kind, border;
varying vec2 glass;
${placing}
mat2 spin(float a) { float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
void main() {
  vec3 v=position, n=normal;
  if(look4.x>2.5) {
    // Loose panels tumble slowly and drift towards the gap they will fill.
    float t=clockTime*(.1+.16*seam.x)+40.*seam.y;
    v.xy=spin(t)*v.xy; v.yz=spin(.7*t+3.)*v.yz;
    n=vec3(0.,0.,1.);
    n.xy=spin(t)*n.xy; n.yz=spin(.7*t+3.)*n.yz;
    v+=normal*(1.+.035*sin(.13*clockTime+30.*seam.x));
  }
  mat3 turn=shellTurn();
  body=v;
  place=turn*v;
  facing=turn*n;
  kind=look4;
  border=seam;
  gl_Position=shellPoint(place);
  glass=gl_Position.xy*.5*vec2(aspect,1.);
}`

// Needs the tunnel's own edge, so the Shell stays behind its walls while they tear away.
export const shellFragment = (shared: string) => `
varying vec3 facing, place, body;
varying vec4 kind, border;
varying vec2 glass;
uniform float starLight, dropFlash, arrival;
uniform vec3 strikes[${STRIKE_COUNT}];
uniform float struck[${STRIKE_COUNT}];
${placing}
${shared}
// Light from one bass strike, racing both ways round a plate's seams from one point.
float race(float plate, float angle) {
  float light=0.;
  for(int i=0;i<${STRIKE_COUNT};i++) {
    vec3 s=strikes[i];
    if(s.y<=0. || abs(struck[i]-plate)>.5) continue;
    float away=abs(fract(angle-s.z+.5)-.5)*2.;
    float reached=s.x-away*.2;
    light+=s.y*smoothstep(0.,.03,reached)*exp(-max(reached,0.)/.34);
  }
  return light;
}
void main() {
  float shown=1.-tunnelCover(glass);
  if(shown<=.002) discard;
  vec2 fromStar=(glass-shellCentre())/shellSize();
  float d=length(fromStar);
  vec3 n=normalize(facing), c;
  bool inside=kind.x<2.5 && dot(n,vec3(0.,0.,1.)-.2*place)<0.;
  // The dark line between panels, never thinner than a pixel, and fading out where panels get tiny.
  float pixel=fwidth(kind.y);
  float line=smoothstep(1.-max(.09,pixel*1.2),1.,kind.y)*(1.-smoothstep(.45,1.1,pixel));
  float flash=race(border.x,border.z)+race(border.y,border.w);
  if(kind.x>.5 && kind.x<1.5) {
    if(inside) discard;
    float core=1.-.35*kind.y*kind.y;
    c=vec3(.42,.66,1.)*(.4+.26*starLight)*core+vec3(.22,.2,.16)*core*core*starLight;
    c+=vec3(.75,.7,.62)*flash;
  } else if(kind.x>1.5 && kind.x<2.5) {
    float beam=smoothstep(1.-max(.2,pixel*1.5),1.,kind.y);
    if(beam<.35) discard;
    c=mix(vec3(.13,.16,.21),vec3(.72,.8,.88),inside?.75:exp(-d*3.))*(.6+.5*starLight);
  } else if(inside) {
    // The far inside wall, lit by the star: plates, ribs and dark slits where the seams are.
    float glow=exp(-d*2.1);
    float rib=smoothstep(.055,.035,kind.w);
    float grid=smoothstep(.93,1.,abs(sin(body.y*19.+2.*sin(body.x*3.))));
    c=mix(vec3(.3,.315,.34),vec3(.56,.57,.58),kind.z*.6+.2*grid);
    c*=.2+.52*starLight*(.3+1.5*glow);
    c=mix(c,c*1.45+.04,rib*.6);
    c*=1.-.34*line;
    // Hot gas between the ship and the wall hides most of it near the star.
    float haze=clamp(exp(-d*3.)*1.05*(.55+.45*starLight),0.,.9);
    c=mix(c,vec3(1.,.97,.92),haze);
  } else {
    bool loose=kind.x>2.5;
    if(loose && n.z<0.) n=-n;
    // Each panel sits a little off true, so the far sun catches some and not others.
    vec3 off=n+.1*(fract(kind.z*vec3(17.3,91.7,43.1))-.5);
    off=normalize(off);
    vec3 sun=normalize(vec3(-.72,.5,.46));
    float light=max(0.,dot(off,sun));
    float shine=pow(max(0.,dot(reflect(-sun,off),vec3(0.,0.,1.))),20.);
    c=mix(vec3(.026,.034,.055),vec3(.08,.094,.125),kind.z);
    c*=.4+1.5*light;
    c+=vec3(.2,.27,.37)*shine*(.5+.5*kind.z);
    c+=vec3(.1,.17,.29)*pow(1.-max(0.,n.z),3.)*.8;
    if(loose) {
      // Their far side faces the star.
      c=mix(c,vec3(.6,.66,.74)*starLight,.45*smoothstep(1.5,.2,d)*fract(kind.z*7.3));
    } else {
      float spill=exp(-kind.w*24.);
      c+=vec3(.15,.27,.42)*spill*(.5+.4*starLight+.8*flash);
      // Panels in line with the star leak light round their rims.
      float leak=exp(-d*d*9.);
      c=mix(c*(1.-.45*line),vec3(.8,.9,1.)*(.5+.5*starLight),line*leak);
      c+=vec3(.1,.13,.17)*leak*starLight;
    }
    c+=dropFlash*vec3(.16,.2,.26)*light;
  }
  gl_FragColor=vec4(c,shown);
}`

// The star, drawn as a ball so the panels in front cover it.
export const starVertex = `
varying vec3 ball;
varying vec2 glass;
${placing}
void main() {
  ball=position;
  gl_Position=shellPoint(position*.125);
  glass=gl_Position.xy*.5*vec2(aspect,1.);
}`
export const starFragment = (shared: string) => `
varying vec3 ball;
varying vec2 glass;
uniform float starLight, arrival;
${placing}
${shared}
void main() {
  float shown=1.-tunnelCover(glass);
  gl_FragColor=vec4(mix(vec3(.86,.93,1.),vec3(1.),smoothstep(.1,.6,ball.z)),shown);
}`

export const lampVertex = `
attribute float seed;
varying vec2 glass;
varying float power;
${placing}
void main() {
  vec3 v=shellTurn()*position;
  gl_Position=shellPoint(v);
  glass=gl_Position.xy*.5*vec2(aspect,1.);
  power=smoothstep(.05,.3,v.z)*(.55+.45*smoothstep(-.2,.5,sin(clockTime*(.5+seed)+seed*60.)));
  gl_PointSize=max(2.5,resolution*(.0026+.002*seed));
}`
export const lampFragment = (shared: string) => `
varying vec2 glass;
varying float power;
uniform float arrival;
${placing}
${shared}
void main() {
  float r=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(vec3(1.,.66,.32)*power*exp(-r*r*4.5)*(1.-tunnelCover(glass)),1.);
}`

// Light round the star and thin beams beyond the rim. Added over everything, like a lens would.
export const glowVertex = `
varying vec2 glass;
${placing}
void main() {
  vec2 p=shellCentre()+position.xy*shellSize()*3.;
  glass=p;
  gl_Position=vec4(p*2./vec2(aspect,1.),.992,1.);
}`
export const glowFragment = (shared: string) => `
varying vec2 glass;
uniform float starLight, arrival;
${placing}
${shared}
void main() {
  vec2 q=(glass-shellCentre())/shellSize();
  float r=length(q), edge=1.-smoothstep(1.6,3.,r);
  vec2 dir=q/max(r,.001);
  float drift=clockTime*.012;
  float beams=noise(dir*5.5+drift)*noise(dir*13.-drift);
  // Strongest on the open side.
  float side=.35+.65*smoothstep(-.3,.9,dot(dir,vec2(.86,.5)));
  float outer=smoothstep(.96,1.12,r)*exp(-(r-1.)*1.9);
  vec3 c=vec3(.97,.98,1.)*exp(-max(0.,r-.1)*9.)*.6*starLight;
  c+=vec3(.52,.68,.92)*exp(-r*2.2)*.24*starLight;
  c+=vec3(.34,.5,.76)*outer*(.07+.85*beams*side)*starLight;
  float flare=exp(-abs(q.y)*70.-abs(q.x)*2.2);
  c+=vec3(.6,.8,1.)*flare*.4*starLight;
  gl_FragColor=vec4(c*edge*(1.-tunnelCover(glass)),1.);
}`

// The sky behind: cold, dim dust with little colour, so the light from the Shell stands out.
export const shellSky = `
vec3 shellSky(vec2 p, vec3 sky) {
  float grey=dot(sky,vec3(.25,.5,.25));
  vec3 c=mix(vec3(grey),sky,.42)*vec3(.62,.86,1.02);
  float veil=clouds(turn(.5)*p*vec2(2.1,4.6)+vec2(4.,clockTime*.003));
  return c*(.38+.75*veil*veil);
}
`
