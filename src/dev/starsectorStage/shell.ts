// The Shell: an unfinished shell of small panels around a white star. The panels are grouped into large plates, light
// escapes along the seams between them, and some plates are missing. Real geometry, lit by its own shader.
//
// Only two things follow the music: each bass strike runs round the seams of one plate, and the star is brighter in
// louder sections.
import { BufferAttribute, BufferGeometry, IcosahedronGeometry, Vector3 } from 'three'
import { STRIKE_COUNT } from '../../scenes/starsector/strikes'

const PLATES = 110
const KIND = { wall: 0, loose: 3 } as const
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

/** `divisions` sets how fine the ragged edges are. The ship looks along -Z, so +Z faces it. */
export function shellGeometry(divisions = 64) {
  const random = randomFrom(20270101)
  const mouth = new Vector3(0.3, 0.12, 0.93).normalize()
  const sites = Array.from({ length: PLATES }, (_, i) => {
    const z = 1 - (2 * (i + 0.5)) / PLATES, turn = i * 2.39996, flat = Math.sqrt(1 - z * z)
    return new Vector3(flat * Math.cos(turn), flat * Math.sin(turn), z).addScaledVector(random.direction(), 0.1).normalize()
  })
  const open = sites.map(q => q.dot(mouth) > 0.885 + 0.03 * wave(q, 6, 2))
  const axes = sites.map(q => { const side = new Vector3(q.z, 0.01, -q.x).cross(q).normalize(); return { side, up: q.clone().cross(side) } })
  const round = (plate: number, n: Vector3) => Math.atan2(n.dot(axes[plate].up), n.dot(axes[plate].side)) / (2 * Math.PI) + 0.5
  const positions: number[] = [], normals: number[] = [], looks: number[] = [], seams: number[] = []
  const all = cells(divisions)
  // One fan per cell. look: kind, how far into a missing part (below 0 is solid), a random tone, and distance from the seam.
  function fan(centre: Vector3, normal: Vector3, ring: Vector3[], kind: number, missing: (v: Vector3) => number, tone: number, distance: (v: Vector3) => number, seam: number[]) {
    ring.forEach((c, i) => {
      for (const v of [centre, c, ring[(i + 1) % ring.length]]) {
        positions.push(v.x, v.y, v.z)
        normals.push(normal.x, normal.y, normal.z)
        looks.push(kind, missing(v), tone, distance(v))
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
    const warped = (v: Vector3) => { const u = v.clone().normalize(); return u.clone().add(new Vector3(wave(u, 4.1, 1), wave(u, 4.7, 2), wave(u, 4.3, 3)).multiplyScalar(0.05)).normalize() }
    const apart = (v: Vector3) => { const w = warped(v); return Math.acos(Math.min(1, w.dot(sites[second]))) - Math.acos(Math.min(1, w.dot(sites[first]))) }
    // Above 0 past the edge of a missing plate, in radians. The shader breaks that edge up into small pieces.
    const gap = (v: Vector3) => {
      const w = warped(v)
      let closed = -2, missing = -2
      sites.forEach((q, i) => { const d = w.dot(q); if (open[i]) missing = Math.max(missing, d); else closed = Math.max(closed, d) })
      return Math.acos(Math.min(1, closed)) - Math.acos(Math.min(1, missing)) - 0.05 - 0.05 * wave(w, 31, 5)
    }
    const here = gap(n)
    if (here > 0.16) continue
    const missing = here < -0.14 ? () => -1 : gap
    fan(n.clone(), n, ring, KIND.wall, missing, random.next(), apart, [first, second, round(first, n), round(second, n)])
  }
  // Panels on their way in. They keep their own centre in `normal`, and the shader turns them.
  for (let i = 0; i < 90; i++) {
    const { n, ring } = all[Math.floor(random.next() * all.length)], t = random.next()
    const centre = mouth.clone().addScaledVector(random.direction(), 0.2).normalize().multiplyScalar(1.01 + 0.16 * t * t)
    fan(new Vector3(), centre, ring.map(c => c.clone().sub(n).multiplyScalar(0.2)), KIND.loose, () => -1, random.next(), () => 1, [random.next(), random.next(), 0, 0])
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  geometry.setAttribute('look4', new BufferAttribute(new Float32Array(looks), 4))
  geometry.setAttribute('seam', new BufferAttribute(new Float32Array(seams), 4))
  // The plates a strike can light: whole ones that face the ship, not those at the rim.
  const struck = sites.flatMap((q, i) => (!open[i] && q.z > 0.62 ? [i] : []))
  return { geometry, struck }
}

// Where the Shell hangs, in viewport heights from the middle. It grows slowly as the ship comes closer.
const placing = `
uniform float aspect, travel, passage, warp, clockTime, resolution;
uniform vec2 look;
vec2 shellLens() { return (vec2(.054*min(1.,aspect),.028)*sin(travel*vec2(.21,.137))+look*.65); }
uniform vec3 stand; // centre x and y, and the Shell's radius over its distance from the ship
float recede() { return 1.+1.6*warp*warp; }
vec2 shellCentre() {
  float wide=smoothstep(.54,1.54,aspect);
  vec2 c=stand.xy*vec2(wide,1.)-.3*shellLens()-vec2(0.,.048);
  return c/recede()+vec2(0.,.048)-look;
}
float near() { return stand.z*(1.+.05*passage); }
// True perspective for this field of view, so the curve of the near side is right for something this close.
float shellSize() { return .902*near()/recede(); }
mat3 shellTurn() {
  float a=-.1+.12*passage+.0012*clockTime, b=.06;
  return mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b))*mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
}
vec4 shellPoint(vec3 v) {
  vec2 p=shellCentre()+shellSize()*v.xy/(1.-near()*v.z);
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
// Plating in rows round the poles, each row cut into lengths of its own. Returns a tone and how close the joint is.
vec2 plating(vec3 b, float rows) {
  float lat=asin(clamp(b.y,-1.,1.))*rows, row=floor(lat);
  float cut=floor(rows*2.*sqrt(max(.02,1.-b.y*b.y))*(.35+.65*hash(vec2(row,3.))));
  float lon=(atan(b.x,b.z)/6.2831853+.5)*cut+hash(vec2(row,9.)), col=floor(lon);
  vec2 f=vec2(fract(lon),fract(lat)), w=vec2(fwidth(atan(b.x,b.z))/6.2831853*cut,fwidth(lat));
  vec2 joint=smoothstep(vec2(0.),max(w*1.3,vec2(.04)),min(f,1.-f));
  float seen=1.-smoothstep(.25,.9,max(w.x,w.y));
  return vec2(mix(.5,hash(vec2(col,row)+rows),seen),mix(1.,joint.x*joint.y,seen));
}
void main() {
  float shown=1.-tunnelCover(glass);
  if(shown<=.002) discard;
  float k=near();
  vec2 fromStar=(glass-shellCentre())/shellSize();
  float d=length(fromStar);
  vec3 n=normalize(facing), eye=normalize(vec3(0.,0.,1./k)-place), c;
  bool loose=kind.x>2.5;
  bool inside=!loose && dot(n,eye)<0.;
  float flash=race(border.x,border.z)+race(border.y,border.w);
  vec3 b=normalize(body);
  // Dust in front of everything, thickest low down and towards the far edge.
  float grazing=1.-abs(dot(n,eye));
  float drift=noise(glass*vec2(2.,6.)+vec2(clockTime*.01,3.))*.6+noise(glass*vec2(5.,13.)-vec2(clockTime*.014,0.))*.4;
  vec3 air=vec3(.045,.075,.14)+vec3(.1,.13,.17)*exp(-d*1.5)*starLight;
  // The broken edge: small rectangular pieces missing, then bare girders, then nothing.
  float torn=-1.;
  if(!loose && kind.y>-.9) {
    // A square grid facing the ship, so nothing lines up in courses like bricks.
    vec2 g=mat2(.94,.34,-.34,.94)*b.xy/max(.2,b.z);
    float big=hash(floor(g*15.)), mid=hash(floor(g*46.)+7.), small=hash(floor(g*130.)+3.);
    torn=kind.y+(big-.5)*.075+(mid-.5)*.05+(small-.5)*.02;
    if(torn>0.) {
      // Long thin girders reach out past the last plates, fewer the further they go.
      vec2 wide=fwidth(g), l1=abs(fract(g*23.+.5)-.5)/23., l2=abs(fract(g*69.+.5)-.5)/69.;
      vec2 beam1=step(l1,max(vec2(.0016),wide*.75)), beam2=step(l2,max(vec2(.0005),wide*.5));
      float reach=.02+.1*hash(vec2(floor(g.x*23.+.5),1.))*beam1.x+.1*hash(vec2(floor(g.y*23.+.5),2.))*beam1.y;
      bool solid=(max(beam1.x,beam1.y)>.5 && torn<reach) || (max(beam2.x,beam2.y)>.5 && torn<.022);
      if(!solid) discard;
    }
  }
  if(torn>0.) {
    c=mix(vec3(.03,.04,.065),vec3(.3,.34,.4),exp(-d*3.))*(.5+.5*starLight);
  } else if(inside) {
    // The far wall, a whole star system away: pale, soft, and only its largest lines still show.
    float glow=exp(-d*1.9);
    vec2 rows=plating(b,150.);
    float stain=noise(b.xy*5.+b.z*3.)*.6+noise(b.yx*14.-b.z*5.)*.4;
    c=mix(vec3(.06,.085,.14),vec3(.42,.43,.45),glow)*(.72+.5*stain)*mix(.93,1.,rows.x*rows.y);
    c*=.5+.6*starLight*(.4+glow);
    // Open seams show black space behind, softened by all that dust.
    c*=1.-.24*exp(-abs(kind.w)*230.);
    c=mix(c,vec3(.93,.92,.9),clamp(exp(-d*4.6)*.8*(.5+.5*starLight),0.,.85));
    c=mix(c,vec3(.19,.25,.36)*(.5+.5*starLight),.26);
  } else {
    if(loose && dot(n,eye)<0.) n=-n;
    vec2 wide=plating(b,64.), mid=plating(b,210.), fine=plating(b,560.);
    float patchy=noise(b.xy*7.+b.z*11.);
    float tone=.3*wide.x+.25*mid.x+.2*fine.x+.25*patchy;
    vec3 sun=normalize(vec3(-.86,.42,.16));
    // Only the far left catches the distant sun. The rest is night.
    float light=smoothstep(-.05,.75,dot(n,sun));
    c=mix(vec3(.014,.018,.03),vec3(.05,.06,.082),tone)*(.55+2.6*light);
    c*=mix(.84,1.,mid.y)*mix(.86,1.,wide.y)*mix(.9,1.,fine.y);
    if(!loose) {
      // Thin cracks of light between the plates, brighter in places and shut in others.
      float ajar=smoothstep(.34,.72,noise(b.xy*17.+b.z*9.));
      float gap=abs(kind.w), px=fwidth(kind.w);
      float crack=smoothstep(max(.0022,px*1.2),0.,gap);
      float spill=exp(-gap*60.)*.5+exp(-gap*16.)*.2;
      c+=vec3(.5,.74,1.)*crack*(.22+.95*ajar)*(.5+.4*starLight);
      c+=vec3(.9,.95,1.)*crack*flash*1.3;
      c+=vec3(.1,.17,.28)*spill*(ajar*(.35+.4*starLight)+1.5*flash);
      // Towns of builders: specks far smaller than a plate, gathered along the cracks.
      vec3 cell=floor(b*330.);
      float speck=hash(cell.xy+cell.z*7.1), town=smoothstep(.52,.8,noise(b.xy*9.+b.z*14.+4.))+.5*exp(-gap*26.);
      float dot1=smoothstep(.5,.12,length(fract(b*330.)-.5));
      c+=mix(vec3(1.,.62,.28),vec3(.7,.86,1.),step(.8,fract(speck*91.)))*step(1.-.035*town,speck)*dot1*.75;
      // The broken edge glows where the star reaches it.
      c+=vec3(.36,.42,.5)*exp(-d*3.4)*starLight*.4;
      if(kind.y>-.9) c+=vec3(.34,.42,.54)*exp(torn*34.)*exp(-d*1.6)*starLight*.55;
    } else c=mix(c,vec3(.5,.55,.6)*starLight,.3*exp(-d*1.6)*fract(kind.z*7.3));
    c+=dropFlash*vec3(.1,.13,.17)*light;
    c=mix(c,air,clamp(.07+.66*pow(grazing,2.5),0.,.8));
  }
  c=mix(c,air*(1.15+.3*drift),smoothstep(.42,.95,drift)*.42*(inside?.5:1.));
  c=mix(c,air,.5*smoothstep(-.02,-.34,glass.y));
  gl_FragColor=vec4(c,shown);
}`

// The star, drawn as a ball so the panels in front cover it.
export const starVertex = `
varying vec3 ball;
varying vec2 glass;
${placing}
void main() {
  ball=position;
  gl_Position=shellPoint(position*.024);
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
  vec3 c=vec3(1.,.98,.95)*exp(-max(0.,r-.02)*26.)*.7*starLight;
  c+=vec3(.55,.68,.9)*exp(-r*3.)*.26*starLight;
  // Shafts of light pouring out of the gap through the dust.
  c+=vec3(.42,.56,.78)*beams*side*smoothstep(.1,.4,r)*exp(-r*1.5)*.75*starLight;
  float flare=exp(-abs(q.y)*120.-abs(q.x)*3.);
  c+=vec3(.6,.8,1.)*flare*.3*starLight;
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

// A whole planet with its moon, drifting past in front. Nothing else tells the eye how large the Shell is.
export const planetVertex = `
varying vec2 disc;
varying vec2 glass;
${placing}
void main() {
  disc=position.xy*6.;
  vec2 c=mix(vec2(-.3,.1),vec2(-.235,.088),passage)*vec2(min(1.,aspect/1.6),1.)-.34*shellLens();
  glass=(c-vec2(0.,.048))/recede()+vec2(0.,.048)-look+position.xy*.016*6./recede();
  gl_Position=vec4(glass*2./vec2(aspect,1.),.9905,1.);
}`
export const planetFragment = (shared: string) => `
varying vec2 disc, glass;
uniform float starLight, arrival;
${placing}
${shared}
vec4 globe(vec2 q, float r, vec3 dark, vec3 lit, float bands) {
  q/=r;
  float e=length(q), px=fwidth(e), a=1.-smoothstep(1.-px,1.+px,e);
  vec3 n=vec3(q,sqrt(max(0.,1.-e*e)));
  float light=smoothstep(-.12,.5,dot(n,normalize(vec3(.8,.1,.12))));
  float weather=noise(vec2(q.x*2.,q.y*bands)+5.);
  vec3 c=mix(dark,lit*(.7+.5*weather),light);
  float rim=exp(-abs(e-1.)*9.)*smoothstep(-.2,.9,q.x);
  return vec4(c*a+lit*rim*.3*(1.-a),max(a,rim*.3));
}
void main() {
  vec4 a=globe(disc,1.,vec3(.012,.02,.035),vec3(.36,.62,.78),7.);
  vec4 m=globe(disc-vec2(2.6,.75),.24,vec3(.012,.015,.025),vec3(.62,.62,.6),2.);
  vec4 c=mix(a,m,m.a);
  gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a*(1.-tunnelCover(glass)));
}`
