// Inside Aurelia: just above the ring plane, with the planet on the left. One unit is roughly the ship's length.
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, LineSegments, Matrix4, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, Vector3, AdditiveBlending } from 'three'
import { noiseShader, screenVertex } from './noise'

const deg = Math.PI / 180
const R = 60, distance = 2.02 * R, yaw = -33 * deg
export const HEIGHT = 5.2
const planet = new Vector3(Math.sin(yaw) * distance, 0, -Math.cos(yaw) * distance)
const sunYaw = 57 * deg, sunUp = 15 * deg
const sun = new Vector3(Math.sin(sunYaw) * Math.cos(sunUp), Math.sin(sunUp), -Math.cos(sunYaw) * Math.cos(sunUp))

const ringShader = `
uniform vec3 planet, sun;
uniform float radius;
float lane(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(vec2(i,3.)),hash(vec2(i+1.,3.)),f);}
// How full the ring is at a distance from the planet, with fine lanes fading before they alias.
float ringDensity(float d,float foot){
  float o=d/radius;
  float s=.5+(lane(d*.11+7.)-.5)*.8;
  s+=(lane(d*.43)-.5)*.75*(1.-smoothstep(.3,1.,foot*.43));
  s+=(lane(d*1.7)-.5)*.5*(1.-smoothstep(.3,1.,foot*1.7));
  s+=(lane(d*6.1)-.5)*.3*(1.-smoothstep(.3,1.,foot*6.1));
  s=smoothstep(.08,.62,s);
  float gap=smoothstep(.0,.012,abs(o-1.66)-.022)*smoothstep(0.,.008,abs(o-2.16)-.010);
  return mix(.24,1.,s)*mix(.3,1.,gap)*smoothstep(1.2,1.34,o)*(1.-smoothstep(3.1,3.3,o));
}
float planetShade(vec3 p){
  vec3 q=p-planet;float along=dot(q,sun);
  return along>0.?1.:smoothstep(radius*.985,radius*1.03,length(q-sun*along));
}`

const skyFragment = `
varying vec2 at;
uniform float aspect, tanHalf, clock, travel;
uniform mat3 view;
uniform vec3 eye;
${noiseShader}
${ringShader}
vec3 gas(vec3 n){
  float lat=asin(clamp(n.y,-1.,1.)),lon=atan(n.x,n.z)+clock*.004;
  vec3 s=vec3(cos(lon)*cos(lat),lat*1.6,sin(lon)*cos(lat));
  float big=clouds3(s*vec3(3.2,7.,3.2));
  float curl=clouds3(s*vec3(9.,24.,9.)+big*2.6);
  float band=lat+.055*(big-.5)+.028*(curl-.5);
  float stripes=.50*noise(vec2(4.,band*17.))+.27*noise(vec2(13.,band*43.))+.13*noise(vec2(29.,band*121.))+.20*curl;
  vec3 c=mix(vec3(.60,.20,.065),vec3(1.10,.66,.21),smoothstep(.26,.55,stripes));
  c=mix(c,vec3(1.22,1.02,.70),smoothstep(.52,.74,stripes));
  // A pale storm, stretched along its band.
  vec2 o=vec2(mod(lon-2.55+3.14159,6.28318)-3.14159,(lat-.30)*2.4);
  float storm=length(o*vec2(1.,1.)+.05*(curl-.5));
  float swirl=noise(vec2(atan(o.y,o.x)*2.5+storm*42.,storm*22.));
  c=mix(c,mix(vec3(.82,.30,.12),vec3(1.25,.98,.66),swirl),.85*(1.-smoothstep(.13,.21,storm)));
  c+=.10*(curl-.5);
  return c;
}
void main(){
  vec3 rd=normalize(view*vec3(at.x*aspect*tanHalf,at.y*tanHalf,-1.));
  // Deep blue space with a faint river of dust, as outside.
  vec3 q=rd;q.xy=turn(-.5)*q.xy;
  float f=clouds3(q*3.1+3.),m=clouds3(q*7.+f*2.);
  float river=exp(-abs(q.y-.16+.4*(f-.5))*4.5);
  vec3 c=mix(vec3(.012,.02,.088),vec3(.03,.105,.25),f*f*1.5);
  c+=vec3(.12,.08,.30)*river*f+mix(vec3(.16,.25,.42),vec3(.45,.22,.5),m)*river*smoothstep(.3,.9,m)*.8;
  c+=stars(rd)*1.15;
  float toSun=max(0.,dot(rd,sun));
  c+=vec3(1.,.66,.34)*(.55*pow(toSun,22.)+.22*pow(toSun,5.));
  // Two small moons above the horizon.
  for(int i=0;i<2;i++){
    vec3 md=i==0?normalize(vec3(.26,.265,-1.)):normalize(vec3(.40,.15,-1.));float mr=i==0?.032:.011;
    vec3 u=normalize(cross(md,vec3(0,1,0))),v=cross(u,md);vec2 k=vec2(dot(rd,u),dot(rd,v))/mr;float r=length(k);
    if(dot(rd,md)>0.&&r<1.){vec3 n=u*k.x+v*k.y-md*sqrt(1.-r*r);
      float l=smoothstep(-.05,.3,dot(n,normalize(vec3(.92,.30,.28))));
      float tex=.62+.5*clouds3(n*4.+float(i)*9.);
      vec3 mc=mix(vec3(.05,.045,.12),vec3(1.05,.80,.54)*tex,l);
      c=mix(c,mc,smoothstep(1.,.97,r));}
  }
  // The planet.
  vec3 oc=eye-planet;float b=dot(oc,rd),disc=b*b-dot(oc,oc)+radius*radius,far=1e6;
  float miss=sqrt(max(0.,dot(oc,oc)-b*b))/radius;
  vec3 limb=normalize(eye+rd*(-b)-planet);
  if(b<0.) c+=vec3(1.,.55,.22)*exp(-max(0.,miss-1.)*26.)*(.10+.95*smoothstep(-.25,.75,dot(limb,sun)));
  if(disc>0.&&b<0.){
    far=-b-sqrt(disc);
    vec3 n=(eye+rd*far-planet)/radius;
    float facing=dot(n,sun),light=smoothstep(-.10,.42,facing);
    vec3 body=gas(n);
    // The rings' shadow, thrown onto the half that shows.
    vec3 low=vec3(sun.x,-sun.y,sun.z);
    float t=-n.y/low.y;
    if(t>0.) light*=1.-.5*ringDensity(length((n+low*t).xz)*radius,2.6);
    vec3 night=vec3(.055,.034,.125)+body*vec3(.10,.055,.10);
    // Light thrown back up by the rings warms the dark side near them.
    night+=body*vec3(.30,.17,.09)*exp(-n.y*3.4)*.9;
    vec3 p=mix(night,body*(.50+.62*max(0.,facing)),light);
    float edge=1.-max(0.,dot(n,-rd));
    p+=mix(vec3(.30,.17,.52),vec3(1.05,.72,.36),light)*pow(edge,4.)*.85;
    c=mix(c,p,smoothstep(0.,.0035,disc/(radius*radius)));
  }
  // The rings, from far lanes to grit just below the ship.
  if(rd.y<0.){
    float t=-eye.y/rd.y;
    if(t<far){
      vec3 p=eye+rd*t;float d=length((p-planet).xz);
      float foot=t*t/eye.y*.0011;
      float full=ringDensity(d,foot);
      float shade=planetShade(p);
      vec2 g=p.xz+vec2(0.,-travel);
      float grit=0.,sum=0.;
      for(int i=0;i<4;i++){
        float s=2.6*pow(2.5,float(i)),k=1.-smoothstep(.18,.6,foot*s);
        float x=noise(g*s+float(i)*17.);grit+=k*(x-.5)*pow(.8,float(i));sum+=k;
      }
      float lump=clamp(.55+grit*1.25,0.,1.5);
      float tone=lane(d*.31+40.);
      vec3 ice=mix(vec3(.88,.47,.22),vec3(1.16,.96,.70),smoothstep(.2,.8,tone+.25*grit));
      ice=mix(ice,vec3(.74,.70,.86),.35*smoothstep(.55,.9,lane(d*.19+11.)));
      float back=pow(max(0.,dot(rd,sun)),3.);
      vec3 ring=ice*(.10+.80*lump*shade)*mix(.42,1.12,full)*(1.+.9*back*shade);
      ring+=vec3(.10,.055,.16)*(1.-shade);
      float cover=clamp(full*(.62+.8*lump),0.,1.);
      cover=mix(cover,smoothstep(.05,.75,full),smoothstep(20.,90.,t));
      // Close by, the solid rocks take over from the painted grit.
      cover*=mix(.74,1.,smoothstep(6.,30.,t));
      c=mix(c*.10,ring,cover);
      vec3 haze=mix(vec3(.62,.34,.24),vec3(1.12,.74,.40),back+.35*shade);
      c=mix(c,haze*(.35+.65*shade),(1.-exp(-t*.0045))*.5*full);
    }
  }
  float hor=exp(-abs(rd.y)*42.);
  if(far>1e5||rd.y<0.) c+=vec3(.95,.55,.26)*hor*(.10+.35*pow(toSun,3.));
  c*=1.-.24*smoothstep(.5,1.5,length(at));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`

const rockVertex = `
attribute float seed;
varying vec3 world, stone;
varying float kind;
void main(){
  stone=position*3.+seed*31.;kind=seed;
  vec4 w=instanceMatrix*vec4(position,1.);world=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const rockFragment = `
varying vec3 world, stone;
varying float kind;
uniform vec3 eye;
${noiseShader}
${ringShader}
void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 to=normalize(eye-world);if(dot(n,to)<0.)n=-n;
  float far=distance(eye,world),fine=1.-smoothstep(12.,46.,far);
  float grain=clouds3(stone*1.7),crack=abs(noise3(stone*3.1+grain*2.)-.5);
  n=normalize(n+fine*.75*(vec3(noise3(stone*4.),noise3(stone*4.+9.),noise3(stone*4.+17.))-.5));
  float shade=planetShade(world);
  float light=max(0.,dot(n,sun));
  // Rocks deeper in the layer sit in the others' shade.
  float open=smoothstep(-1.0,.65,world.y);
  vec3 body=mix(vec3(.92,.58,.33),vec3(1.16,1.04,.88),smoothstep(.25,.75,kind+.5*(grain-.5)));
  body=mix(body,vec3(.62,.70,.92),.55*step(.80,fract(kind*7.3)));
  body*=.72+.55*grain;body*=1.-.55*fine*(1.-smoothstep(.0,.07,crack));
  vec3 c=body*vec3(.13,.105,.21)*(.55+.45*n.y)*(1.+open);
  c+=body*vec3(.26,.13,.06)*max(0.,dot(n,normalize(planet-world)))*.8;
  c+=body*vec3(1.35,1.04,.72)*light*shade*mix(.35,1.,open);
  // Low sun through thin ice edges.
  float rim=pow(1.-max(0.,dot(n,to)),2.5),through=pow(max(0.,dot(-to,sun)),2.);
  c+=vec3(1.15,.68,.32)*rim*shade*open*(.16+1.1*through);
  float spark=pow(max(0.,dot(reflect(-sun,n),to)),26.);c+=vec3(1.1,.95,.75)*spark*shade*.55;
  vec3 haze=mix(vec3(.62,.34,.24),vec3(1.12,.74,.40),pow(max(0.,dot(-to,sun)),3.)+.35*shade);
  c=mix(c,haze*(.35+.65*shade),(1.-exp(-far*.0075))*.72);
  gl_FragColor=vec4(c,1.);
}`

// The same lanes as the shader's, so the solid rocks follow the painted ones.
const fract = (x: number) => x - Math.floor(x)
function hash(x: number, y: number) {
  let a = fract(x * .1031), b = fract(y * .103), c = fract(x * .0973)
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33)
  a += d; b += d; c += d
  return fract((a + b) * c)
}
function lane(x: number) { const i = Math.floor(x); let f = x - i; f = f * f * (3 - 2 * f); return hash(i, 3) * (1 - f) + hash(i + 1, 3) * f }
const step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function density(x: number, z: number) {
  const d = Math.hypot(x - planet.x, z - planet.z), o = d / R
  const s = .5 + (lane(d * .11 + 7) - .5) * .8 + (lane(d * .43) - .5) * .75 + (lane(d * 1.7) - .5) * .5
  return step(.08, .62, s) * (Math.abs(o - 1.66) < .026 || Math.abs(o - 2.16) < .013 ? .05 : 1) * step(1.2, 1.34, o) * (1 - step(3.1, 3.3, o))
}

function boulder(detail: number, seed: number) {
  const g = new IcosahedronGeometry(1, detail), p = g.attributes.position, v = new Vector3()
  // Cut flat faces off a ball, so it breaks like ice rather than bulging like a potato.
  const cuts = Array.from({ length: 13 }, (_, i) => {
    const a = hash(seed * 7 + i, 1) * 6.283, y = hash(seed * 5 + i, 2) * 2 - 1, r = Math.sqrt(1 - y * y)
    return { n: new Vector3(Math.cos(a) * r, y, Math.sin(a) * r), d: .54 + .36 * hash(i, seed + 4) }
  })
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    let r = 1
    for (const c of cuts) { const k = v.dot(c.n); if (k > .02) r = Math.min(r, c.d / k) }
    r *= 1 + .05 * Math.sin(v.x * 9 + seed) * Math.sin(v.y * 8 + v.z * 7)
    p.setXYZ(i, v.x * r, v.y * r * .78, v.z * r)
  }
  return g
}

export function aureliaInside() {
  const world = new Group()
  const shared = { planet: { value: planet }, sun: { value: sun }, radius: { value: R }, eye: { value: new Vector3(0, HEIGHT, 0) }, clock: { value: 0 }, travel: { value: 0 } }
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: screenVertex, fragmentShader: skyFragment, depthWrite: false, depthTest: false, uniforms: { ...shared, aspect: { value: 1 }, tanHalf: { value: 1 }, view: { value: null } } }))
  sky.frustumCulled = false; sky.renderOrder = -1
  world.add(sky)
  let s = 71
  const random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  const material = new ShaderMaterial({ vertexShader: rockVertex, fragmentShader: rockFragment, uniforms: shared })
  // near, middle and far shells: fewer triangles as they shrink
  const shells = [
    { from: 3.4, to: 20, count: 1500, detail: 4, kinds: 4, small: .03, big: .50, steep: 4.6 },
    { from: 20, to: 62, count: 2300, detail: 3, kinds: 3, small: .05, big: .80, steep: 6 },
    { from: 62, to: 190, count: 2600, detail: 1, kinds: 2, small: .10, big: 1.0, steep: 6 },
  ]
  const m = new Matrix4(), at = new Vector3(), q = new Quaternion(), size = new Vector3(), axis = new Vector3()
  for (const shell of shells) for (let kind = 0; kind < shell.kinds; kind++) {
    const n = Math.floor(shell.count / shell.kinds), geometry = boulder(shell.detail, kind + 1 + shell.detail * 3), seeds = new Float32Array(n)
    const mesh = new InstancedMesh(geometry, material, n)
    let i = 0
    for (let tries = 0; i < n && tries < n * 40; tries++) {
      const d = Math.sqrt(shell.from ** 2 + random() * (shell.to ** 2 - shell.from ** 2)), a = (random() - .5) * 112 * deg
      const x = Math.sin(a) * d, z = -Math.cos(a) * d
      if (random() > density(x, z)) continue
      let k = shell.small + (shell.big - shell.small) * random() ** shell.steep
      // Nothing large right in front of the glass.
      if (d < 11) k = Math.min(k, .05 + d * .02)
      at.set(x, (random() + random() + random() - 1.5) * .8 + .25 * random() ** 6 * d * .2, z)
      axis.set(random() - .5, random() - .5, random() - .5).normalize(); q.setFromAxisAngle(axis, random() * 6.283)
      size.set(k * (.8 + .5 * random()), k * (.7 + .4 * random()), k * (.8 + .5 * random()))
      mesh.setMatrixAt(i, m.compose(at, q, size)); seeds[i++] = random()
    }
    mesh.count = i
    geometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 1)); mesh.frustumCulled = false
    world.add(mesh)
  }
  // A few boulders stand clear of the layer and give it scale.
  const heroes: [number, number, number, number][] = [[12.5, 3.6, -20, 1.35], [-9.4, 2.3, -17, .85], [24, 2.6, -46, 2.7], [-23, .5, -58, 2.3], [5.2, -.1, -33, 1.15], [39, .7, -88, 3.6], [-3.5, .2, -74, 2.0]]
  heroes.forEach(([x, y, z, k], i) => {
    const mesh = new InstancedMesh(boulder(6, i + 40), material, 1)
    q.setFromAxisAngle(axis.set(.3, 1, .2 * i).normalize(), i * 1.7); size.set(k, k * .9, k * 1.15)
    mesh.setMatrixAt(0, m.compose(at.set(x, y, z), q, size))
    mesh.geometry.setAttribute('seed', new InstancedBufferAttribute(new Float32Array([.55 + .1 * (i % 3)]), 1)); mesh.frustumCulled = false
    world.add(mesh)
  })
  // Loose grit rushing past above the plane.
  const lines = new Float32Array(420 * 6), tint = new Float32Array(420 * 6), warm = new Color(1, .82, .56)
  for (let i = 0; i < 420; i++) {
    const d = 4 + 46 * random(), a = (random() - .5) * 96 * deg, x = Math.sin(a) * d, z = -Math.cos(a) * d, y = .2 + 5.5 * random() ** 2, long = .5 + d * .045, k = .10 + .38 * random()
    lines.set([x, y, z, x, y, z - long], i * 6); tint.set([warm.r * k, warm.g * k, warm.b * k, 0, 0, 0], i * 6)
  }
  const grit = new BufferGeometry()
  grit.setAttribute('position', new BufferAttribute(lines, 3).setUsage(DynamicDrawUsage)); grit.setAttribute('tint', new BufferAttribute(tint, 3))
  const streaks = new LineSegments(grit, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'attribute vec3 tint;varying vec3 c;void main(){c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}' }))
  streaks.frustumCulled = false
  world.add(streaks)
  return { world, sky: sky.material, eye: shared.eye.value, pitch: 1 * deg }
}
