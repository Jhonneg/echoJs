// The Shell: an unfinished shell of small panels around a white star. The panels are grouped into large plates, light
// escapes along the seams between them, and some plates are missing. Real geometry, lit by its own shader.
//
// Only two things follow the music: each bass strike runs round the seams of one plate, and the star is brighter in
// louder sections.
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3, type IUniform } from 'three'
import { tunnelEdge } from './hyperdrive.ts'
import { noiseShader } from './noise.ts'
import { STRIKE_COUNT, type Strikes } from './strikes.ts'

const PLATES = 110
// How finely the near side and the far wall are divided. The shader draws the seams and the broken edges, so this only
// has to follow the curve.
const DIVISIONS = { high: { near: 56, far: 22 }, low: { near: 32, far: 16 } }
const LOOSE = { high: 90, low: 36 }
const STAND = [0.42, 0.12, 0.66] as const
const TURN = { start: '-.1', approach: '.12', sway: '.03', tilt: '.06' }
// The largest turns either way, from TURN, and the closest the ship comes: what the geometry has to cover.
const TURNS = [-0.13, -0.04, 0.05], NEAREST = STAND[2] * 1.05

function randomFrom(seed: number) {
  const next = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const spread = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next())
  return { next, direction: () => new Vector3(spread(), spread(), spread()) }
}

// Smooth noise from a few waves, about -1 to 1. Cheap, and the same on every computer.
const wave = (v: Vector3, k: number, seed: number) =>
  (Math.sin(k * (v.x + 0.6 * v.y) + seed) + Math.sin(k * (1.1 * v.y - 0.7 * v.z) + 2.1 * seed) + Math.sin(k * (0.9 * v.z + 0.8 * v.x) + 3.7 * seed)) / 3
const bend = (v: Vector3, out: Vector3) =>
  out.set(v.x + 0.05 * wave(v, 4.1, 1), v.y + 0.05 * wave(v, 4.7, 2), v.z + 0.05 * wave(v, 4.3, 3)).normalize()
const smoothstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const arc = (dot: number) => Math.acos(Math.min(1, dot))

function plates() {
  const random = randomFrom(20270101), mouth = new Vector3(0.3, 0.12, 0.93).normalize()
  const sites = Array.from({ length: PLATES }, (_, i) => {
    const z = 1 - (2 * (i + 0.5)) / PLATES, turn = i * 2.39996, flat = Math.sqrt(1 - z * z)
    return new Vector3(flat * Math.cos(turn), flat * Math.sin(turn), z).addScaledVector(random.direction(), 0.1).normalize()
  })
  return { sites, mouth, open: sites.map(q => q.dot(mouth) > 0.885 + 0.03 * wave(q, 6, 2)) }
}

/** The whole plates with seams in view through the window, for strikes to light. The console hides the lower ones. */
export function strikable(aspect: number) {
  const { sites, open } = plates(), size = 0.902 * STAND[2]
  const shift = STAND[0] * smoothstep(0.54, 1.54, aspect), reach = Math.min(0.5, aspect / 2) + 0.16
  return sites.flatMap((q, i) => {
    const x = shift + (size * q.x) / (1 - STAND[2] * q.z), y = STAND[1] + (size * q.y) / (1 - STAND[2] * q.z)
    return !open[i] && q.z > STAND[2] && Math.abs(x) < reach && y > -0.3 && y < 0.72 ? [i] : []
  })
}

/** Which plate each strike slot lights. The golden ratio spreads them out without a pattern. */
export function strikePlates(out: Float32Array, strikes: Strikes, from: readonly number[]) {
  for (let back = 0; back < Math.min(STRIKE_COUNT, strikes.count); back++) {
    const number = strikes.count - back
    out[(number - 1) % STRIKE_COUNT] = from[Math.floor(((number * 0.61803399) % 1) * from.length)]
  }
}

/**
 * The ship looks along -Z, so +Z faces it. Holds only what the ship can see: the near side, and the far wall behind
 * the opening. `panel` is how far into a missing part (below 0 is solid) and a random tone for loose panels (-1 for
 * the wall). `plate` is the four nearest plates, nearest first, `away` the distance to the middle of each and `turned`
 * the angle round each. Seams need three of them to meet exactly in the corners, and the fourth where two
 * corners are close.
 */
export function shellGeometry(quality: 'high' | 'low') {
  const { sites, mouth, open } = plates(), random = randomFrom(7)
  const axes = sites.map(q => { const side = new Vector3(q.z, 0.01, -q.x).cross(q).normalize(); return { side, up: q.clone().cross(side) } })
  const round = (plate: number, n: Vector3) => Math.atan2(n.dot(axes[plate].up), n.dot(axes[plate].side)) / (2 * Math.PI) + 0.5
  const positions: number[] = [], normals: number[] = [], panels: number[] = [], near: number[] = [], away: number[] = [], turned: number[] = []
  const bent = new Vector3()
  // Above 0 past the edge of a missing plate, in radians. The shader breaks that edge up into small pieces.
  function gap(v: Vector3) {
    bend(v, bent)
    let closed = -2, missing = -2
    for (let i = 0; i < PLATES; i++) {
      const d = bent.dot(sites[i])
      if (open[i]) missing = Math.max(missing, d)
      else closed = Math.max(closed, d)
    }
    return arc(closed) - arc(missing) - 0.05 - 0.05 * wave(bent, 31, 5)
  }
  const tilt = Number(TURN.tilt)
  const eyes = TURNS.map(a => new Vector3(-Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt)).divideScalar(NEAREST))
  const sight = new Vector3()
  function seen(n: Vector3, side: 'near' | 'far') {
    return eyes.some(eye => {
      sight.subVectors(eye, n)
      const facing = sight.dot(n)
      if (side === 'near') return facing > -0.08
      if (facing > 0) return false
      // The far wall shows only through the opening: find where the line of sight comes in.
      sight.multiplyScalar((-2 * facing) / sight.lengthSq()).add(n)
      return sight.dot(mouth) > 0.7 && gap(sight) > -0.13
    })
  }
  const corners = [new Vector3(), new Vector3(), new Vector3()], middle = new Vector3()
  for (const side of ['near', 'far'] as const) {
    const at = new IcosahedronGeometry(1, DIVISIONS[quality][side] - 1).getAttribute('position')
    // Nearest first, so that while the Shell fades its front hides what is behind it.
    const depth = Float32Array.from({ length: at.count / 3 }, (_, i) => at.getZ(3 * i) + at.getZ(3 * i + 1) + at.getZ(3 * i + 2))
    // A quick first cut: the near side is never this far round.
    const order = [...depth.keys()].filter(i => side === 'far' || depth[i] > 1.5).sort((a, b) => depth[b] - depth[a])
    for (const i of order) addTriangle(at, 3 * i, side)
  }
  function addTriangle(at: ReturnType<BufferGeometry['getAttribute']>, i: number, side: 'near' | 'far') {
    corners.forEach((c, k) => c.fromBufferAttribute(at, i + k).normalize())
    middle.copy(corners[0]).add(corners[1]).add(corners[2]).normalize()
    if (!seen(middle, side)) return
    // Solid for certain this far from the opening.
    const missing = middle.dot(mouth) < 0.5 ? [-1, -1, -1] : corners.map(gap)
    if (Math.min(...missing) > 0.16) return
    bend(middle, bent)
    const facing = sites.map(q => q.dot(bent)), nearest: number[] = []
    for (let k = 0; k < 4; k++) {
      const found = facing.indexOf(Math.max(...facing))
      nearest.push(found)
      facing[found] = -2
    }
    const turns = nearest.map(p => round(p, middle))
    corners.forEach((c, k) => {
      bend(c, bent)
      positions.push(c.x, c.y, c.z)
      normals.push(c.x, c.y, c.z)
      panels.push(Math.max(-1, missing[k]), -1)
      near.push(...nearest)
      away.push(...nearest.map(p => arc(bent.dot(sites[p]))))
      turned.push(...turns)
    })
  }
  const wall = positions.length / 9
  // Six-sided panels on their way in. They keep their own centre in `normal`, and the shader turns them.
  for (let i = 0; i < LOOSE[quality]; i++) {
    const t = random.next(), tone = random.next(), pace = random.next(), phase = random.next()
    const centre = mouth.clone().addScaledVector(random.direction(), 0.2).normalize().multiplyScalar(1.01 + 0.16 * t * t)
    for (let k = 0; k < 6; k++) {
      for (const angle of [-1, k, k + 1]) {
        const r = angle < 0 ? 0 : 0.0021
        positions.push(r * Math.cos((angle * Math.PI) / 3), r * Math.sin((angle * Math.PI) / 3), 0)
        normals.push(centre.x, centre.y, centre.z)
        panels.push(-1, tone)
        near.push(pace, phase, 0, 0)
        away.push(0, 0, 0, 0)
        turned.push(0, 0, 0, 0)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  geometry.setAttribute('panel', new BufferAttribute(new Float32Array(panels), 2))
  geometry.setAttribute('plate', new BufferAttribute(new Float32Array(near), 4))
  geometry.setAttribute('away', new BufferAttribute(new Float32Array(away), 4))
  geometry.setAttribute('turned', new BufferAttribute(new Float32Array(turned), 4))
  return { geometry, wall }
}

// How solid the Shell is here: it fades with its place on the route and stays behind the tunnel's walls.
const shown = `
${noiseShader}
${tunnelEdge}
float shown(vec2 screen) {
  if(warp<=0. && arrival<=0.) return shell;
  return shell*(1.-tunnelInside(screen-vec2(0.,.048)+look,length(vec2(aspect*.5,.56))+.16));
}`

// Where the Shell hangs, in viewport heights from the middle. It grows slowly as the ship comes closer.
const placing = `
uniform float aspect, travel, passage, warp, arrival, clockTime, shell, starLight;
uniform vec2 look;
vec2 shellLens() { return (vec2(.054*min(1.,aspect),.028)*sin(travel*vec2(.21,.137))+look*.65); }
const vec3 stand=vec3(${STAND.join()}); // centre x and y, and the Shell's radius over its distance from the ship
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
  // Turns with the approach and sways a little. It must never turn far enough to hide the opening.
  float a=${TURN.start}+${TURN.approach}*passage+${TURN.sway}*sin(clockTime*.021), b=${TURN.tilt};
  return mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b))*mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
}
vec4 shellPoint(vec3 v) {
  vec2 p=shellCentre()+shellSize()*v.xy/(1.-near()*v.z);
  // Behind the asteroids and in front of the sky.
  return vec4(p*2./vec2(aspect,1.),.9945-.0018*v.z,1.);
}`

const shellVertex = `
attribute vec2 panel; // see shellGeometry
attribute vec4 plate, away, turned;
varying vec3 facing, place, body;
varying vec2 kind;
varying vec4 plates, apart, angles;
varying vec2 glass;
${placing}
mat2 spin(float a) { float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
void main() {
  vec3 v=position, n=normal;
  if(panel.y>=0.) {
    // Loose panels tumble slowly and drift towards the gap they will fill.
    float t=clockTime*(.1+.16*plate.x)+40.*plate.y;
    v.xy=spin(t)*v.xy; v.yz=spin(.7*t+3.)*v.yz;
    n=vec3(0.,0.,1.);
    n.xy=spin(t)*n.xy; n.yz=spin(.7*t+3.)*n.yz;
    v+=normal*(1.+.035*sin(.13*clockTime+30.*plate.x));
  }
  mat3 turn=shellTurn();
  body=v;
  place=turn*v;
  facing=turn*n;
  kind=panel;
  plates=plate;
  apart=away;
  angles=turned;
  gl_Position=shellPoint(place);
  glass=gl_Position.xy*.5*vec2(aspect,1.);
}`

const shellFragment = `
varying vec3 facing, place, body;
varying vec2 kind;
varying vec4 plates, apart, angles;
varying vec2 glass;
uniform float dropFlash;
uniform vec3 strikes[${STRIKE_COUNT}];
uniform float struck[${STRIKE_COUNT}];
${placing}
${shown}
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
  float solidity=shown(glass);
  if(solidity<=.002) discard;
  float k=near();
  vec2 fromStar=(glass-shellCentre())/shellSize();
  float d=length(fromStar);
  vec3 n=normalize(facing), eye=normalize(vec3(0.,0.,1./k)-place), c;
  bool loose=kind.y>=0.;
  bool inside=!loose && dot(n,eye)<0.;
  // The seam runs where the two nearest plates are equally far. Leaving out the furthest, twice, gives those two.
  float furthest=max(apart.x,max(apart.y,apart.z));
  vec3 three=mix(apart.xyz,vec3(min(furthest,apart.w)),vec3(equal(apart.xyz,vec3(furthest))));
  vec3 between=vec3(three.x-three.y,three.y-three.z,three.z-three.x), sharp=fwidth(between);
  furthest=max(three.x,max(three.y,three.z));
  vec2 seam=three.z==furthest?vec2(between.x,sharp.x):three.x==furthest?vec2(between.y,sharp.y):vec2(between.z,sharp.z);
  float gap=abs(seam.x), px=seam.y;
  vec3 b=normalize(body);
  // Dust in front of everything, thickest low down and towards the far edge.
  float grazing=1.-abs(dot(n,eye));
  float drift=noise(glass*vec2(2.,6.)+vec2(clockTime*.01,3.))*.6+noise(glass*vec2(5.,13.)-vec2(clockTime*.014,0.))*.4;
  vec3 air=vec3(.045,.075,.14)+vec3(.1,.13,.17)*exp(-d*1.5)*starLight;
  // The broken edge: small rectangular pieces missing, then bare girders, then nothing.
  float torn=-1.;
  if(!loose && kind.x>-.9) {
    // A square grid facing the ship, so nothing lines up in courses like bricks.
    vec2 g=mat2(.94,.34,-.34,.94)*b.xy/max(.2,b.z);
    float big=hash(floor(g*15.)), mid=hash(floor(g*46.)+7.), small=hash(floor(g*130.)+3.);
    torn=kind.x+(big-.5)*.075+(mid-.5)*.05+(small-.5)*.02;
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
    c*=1.-.24*exp(-gap*230.);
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
      // Every plate that meets here adds its own light, so the glow has no edges where three of them join.
      float flash=0.;
      if(gap<.08) {
        vec4 reach=exp(-70.*max(vec4(gap),apart-min(three.x,min(three.y,three.z))));
        flash=race(plates.x,angles.x)*reach.x+race(plates.y,angles.y)*reach.y+race(plates.z,angles.z)*reach.z+race(plates.w,angles.w)*reach.w;
      }
      // The light runs out just before the broken edge.
      float crack=smoothstep(max(.0022,px*1.2),0.,gap)*(1.-smoothstep(-.03,.02,kind.x));
      float spill=exp(-gap*60.)*.5+exp(-gap*16.)*.2;
      c+=vec3(.5,.74,1.)*crack*(.22+.95*ajar)*(.5+.4*starLight);
      c+=vec3(.9,.95,1.)*crack*flash*1.3;
      c+=vec3(.1,.17,.28)*(spill*ajar*(.35+.4*starLight)+.8*flash);
      // Towns of builders: specks far smaller than a plate, gathered along the cracks.
      vec3 cell=floor(b*330.);
      float speck=hash(cell.xy+cell.z*7.1), town=smoothstep(.52,.8,noise(b.xy*9.+b.z*14.+4.))+.5*exp(-gap*26.);
      float dot1=smoothstep(.5,.12,length(fract(b*330.)-.5));
      c+=mix(vec3(1.,.62,.28),vec3(.7,.86,1.),step(.8,fract(speck*91.)))*step(1.-.035*town,speck)*dot1*.75;
      // The broken edge glows where the star reaches it.
      c+=vec3(.36,.42,.5)*exp(-d*3.4)*starLight*.4;
      if(kind.x>-.9) c+=vec3(.34,.42,.54)*exp(torn*34.)*exp(-d*1.6)*starLight*.55;
    } else c=mix(c,vec3(.5,.55,.6)*starLight,.3*exp(-d*1.6)*fract(kind.y*7.3));
    c+=dropFlash*vec3(.1,.13,.17)*light;
    c=mix(c,air,clamp(.07+.66*pow(grazing,2.5),0.,.8));
  }
  c=mix(c,air*(1.15+.3*drift),smoothstep(.42,.95,drift)*.42*(inside?.5:1.));
  c=mix(c,air,.5*smoothstep(-.02,-.34,glass.y));
  gl_FragColor=vec4(c,solidity);
}`

// The star, drawn as a ball so the panels in front cover it.
const starVertex = `
varying vec3 ball;
varying vec2 glass;
${placing}
void main() {
  ball=position;
  gl_Position=shellPoint(position*.024);
  glass=gl_Position.xy*.5*vec2(aspect,1.);
}`
const starFragment = `
varying vec3 ball;
varying vec2 glass;
${placing}
${shown}
void main() {
  gl_FragColor=vec4(mix(vec3(.86,.93,1.),vec3(1.),smoothstep(.1,.6,ball.z)),shown(glass)*shell*smoothstep(0.,.7,ball.z));
}`

// Light round the star and thin beams beyond the rim. Added over everything, like a lens would.
const glowVertex = `
varying vec2 glass;
${placing}
void main() {
  vec2 p=shellCentre()+position.xy*shellSize()*3.;
  glass=p;
  gl_Position=vec4(p*2./vec2(aspect,1.),.992,1.);
}`
const glowFragment = `
varying vec2 glass;
${placing}
${shown}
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
  gl_FragColor=vec4(c*edge*(shown(glass)),1.);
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
const planetVertex = `
varying vec2 disc;
varying vec2 glass;
${placing}
void main() {
  disc=position.xy*6.;
  vec2 c=mix(vec2(-.3,.1),vec2(-.235,.088),passage)*vec2(min(1.,aspect/1.6),1.)-.34*shellLens();
  glass=(c-vec2(0.,.048))/recede()+vec2(0.,.048)-look+position.xy*.016*6./recede();
  gl_Position=vec4(glass*2./vec2(aspect,1.),.9905,1.);
}`
const planetFragment = `
varying vec2 disc, glass;
${placing}
${shown}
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
  gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a*(shown(glass)));
}`

/** Everything at the Shell, drawn between the sky and the asteroids. All parts share the scene's uniforms. */
export function createShell(uniforms: Record<string, IUniform>, quality: 'high' | 'low') {
  const group = new Group()
  const add = (geometry: BufferGeometry, vertexShader: string, fragmentShader: string, more = {}) => {
    const mesh = new Mesh(geometry, new ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, ...more }))
    mesh.frustumCulled = false
    mesh.renderOrder = 2 + group.children.length
    group.add(mesh)
  }
  add(shellGeometry(quality).geometry, shellVertex, shellFragment, { side: DoubleSide, forceSinglePass: true })
  add(new SphereGeometry(1, 48, 24), starVertex, starFragment)
  add(new PlaneGeometry(2, 2), planetVertex, planetFragment, { depthWrite: false })
  add(new PlaneGeometry(2, 2), glowVertex, glowFragment, { depthWrite: false, blending: AdditiveBlending })
  function dispose() {
    for (const mesh of group.children as Mesh<BufferGeometry, ShaderMaterial>[]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  return { group, dispose }
}
