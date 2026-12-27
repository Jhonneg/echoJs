import { CELLS, SLOPE_RANGE } from './noiseVolume.ts'
import { PERIOD, PIT_DEPTH } from './ground.ts'
// Shaders for the ground, the slabs and the stones. Everything they look up repeats along the valley
// once a PERIOD, so the world can step back by that much and nobody sees it. `along` is metres along
// the valley from the start of the current period.
const each = (times: number) => (times * CELLS / PERIOD).toFixed(7), stoneEach = (times: number) => (times / PERIOD).toFixed(7)
const place = `
uniform float front, pitLevel, eyeZ;
// 0 before the light has passed a place, 1 after.
float passed(float along) { return smoothstep(front-2., front+16., along); }
`
const placed = `
attribute float part, edge;
#ifdef GROUND
attribute float pit;
#endif
#ifdef STONE
attribute vec3 origin;
#endif
#include <batching_pars_vertex>
#ifdef USE_BATCHING
uniform highp sampler2D pieces;
#endif
varying vec3 vRest, vPiece;
// Where this point is now. vRest is where it lies when the ground is whole.
vec4 stand(out mat3 turn) {
  vPiece = vec3(0.,0.,1.);
  #if defined(USE_BATCHING)
  float id = getIndirectIndex(gl_DrawID); mat4 m = getBatchingMatrix(id);
  vec4 home = texelFetch(pieces, ivec2(int(id)*2,0),0); vPiece = texelFetch(pieces, ivec2(int(id)*2+1,0),0).xyz;
  vRest = position + home.xyz; turn = mat3(m); return m * vec4(position,1.);
  #elif defined(STONE)
  vRest = position*2. + origin; turn = mat3(instanceMatrix); return instanceMatrix * vec4(position,1.);
  #else
  vec4 w = modelMatrix * vec4(position,1.); vRest = w.xyz; turn = mat3(1.);
  w.y = mix(w.y, -${PIT_DEPTH}.+w.y*1.6, pit * pitLevel * smoothstep(front-1., front+3., -w.z));
  // Far mountains rise out of the haze instead of appearing.
  w.y -= max(w.y-1.,0.)*smoothstep(160.,236.,-w.z-eyeZ);
  return w;
  #endif
}`
export const rockVertex = place + placed + `
uniform mat4 shadowMatrix; uniform vec2 runs[6];
varying vec3 vWorld, vNormal, vShadow; varying vec4 vDetail;
void main() {
  mat3 turn; vec4 w = stand(turn); vWorld = w.xyz; vNormal = normalize(turn*normal);
  float run = 0., along = -vRest.z;
  for (int i=0;i<6;i++) { float d = (along-runs[i].x)/(along<runs[i].x ? 22. : 5.); run += runs[i].y*exp(-d*d); }
  vDetail = vec4(part, edge, 0., run);
  #ifdef GROUND
  vDetail.z = pit;
  #endif
  vShadow = (shadowMatrix * vec4(w.xyz + vNormal*.12, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
export const castVertex = place + placed + `
void main() { mat3 turn; gl_Position = projectionMatrix * viewMatrix * stand(turn); }`
export const castFragment = `void main() { gl_FragColor = vec4(1.); }`

export const air = `
uniform vec3 sunDir, lightDir; uniform float open, dark;
// The same air for ground and floating rock: cool and dark away from the sun, crimson towards it.
vec3 airColour(vec3 ray) {
  float to = max(dot(ray,sunDir),0.), near = pow(to,14.), core = near*near*near*near*near;
  vec3 cool = mix(vec3(.0065,.0030,.0105), vec3(.017,.006,.020), open);
  return (1.-.5*dark)*(cool + mix(vec3(.018,.0008,.0045), vec3(.15,.018,.040), open)*near + mix(vec3(.026,.0008,.005), vec3(.34,.085,.075), open)*core);
}
float airAmount(float depth, float y) {
  float low = exp(-max(y,0.)*.16);
  return mix(1. - exp(-pow(depth*.0068,1.45)*(1.-.6*smoothstep(4.,20.,y)) - depth*.0022*low), 1., smoothstep(150.,230.,depth));
}`

export const rockFragment = place + air + `
uniform float wave, waveLevel, charge, torn, pitGlow;
uniform highp sampler3D slopeMap, roughMap; uniform sampler2D stoneMap; uniform highp sampler2DShadow shadowMap;
varying vec3 vWorld, vRest, vNormal, vShadow, vPiece; varying vec4 vDetail;
vec4 noiseAt(vec3 p) { vec4 v = texture(slopeMap, p*${(1 / CELLS).toFixed(4)}); return vec4((v.xyz-.5)*${SLOPE_RANGE}, v.w); }
float roughAt(vec3 p) { return texture(roughMap, p*${(1 / CELLS).toFixed(4)}).r; }
// Baked stone, projected from three sides. Red and green are its slope, blue its tone.
void stoneAt(vec3 p, vec3 w, float scale, float amount, inout vec3 slope, inout float tone) {
  vec3 a = texture2D(stoneMap,p.zy*scale).rgb, b = texture2D(stoneMap,p.xz*scale).rgb, c = texture2D(stoneMap,p.xy*scale).rgb;
  slope += amount*(w.x*vec3(0.,a.y-.5,a.x-.5) + w.y*vec3(b.x-.5,0.,b.y-.5) + w.z*vec3(c.x-.5,c.y-.5,0.));
  tone *= mix(1., 2.*dot(w,vec3(a.z,b.z,c.z)), amount);
}
float lit() {
  vec3 q = vShadow; q.z -= .0008;
  if (min(q.x,q.y) < .002 || max(q.x,q.y) > .998 || q.z > 1.) return 1.;
  #ifdef PLAIN
  return texture(shadowMap, q);
  #else
  float turn = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283, sum = 0.;
  for (int i=0;i<6;i++) { float a = turn+float(i)*2.39996; sum += texture(shadowMap, q + vec3(vec2(cos(a),sin(a))*sqrt((float(i)+.5)/6.)*vec2(.0024,.0052), 0.)); }
  return sum/6.;
  #endif
}
void main() {
  float vPart = vDetail.x, vPit = vDetail.z, run = vDetail.w;
  // Edge pixels can reach just past a triangle, where the distance would turn negative.
  float rim = max(vDetail.y,0.), along = -vRest.z, here = passed(along), openHere = open*here, tornHere = torn*here;
  vec3 eye = vWorld - cameraPosition; float depth = length(eye); vec3 ray = eye/depth, n = normalize(vNormal), rest = vRest, base = n;
  float slab = step(0.,vPart), broken = smoothstep(0.,.03,vPart)*slab;
  // The walls of the open ground: their own direction, and stone that isn't stretched down them.
  if (vPit > .02 && vPit < .98 && vWorld.y < vRest.y-.4) { vec3 c = cross(dFdx(vWorld),dFdy(vWorld)); if (dot(c,c) > 1e-14) { n = normalize(c); if (dot(n,ray)>0.) n = -n; } rest.y = vWorld.y; base = n; }
  #ifndef STONE
  // Broken faces are flat and meet in creases.
  if (broken > 0.) { vec3 c = cross(dFdx(vWorld),dFdy(vWorld)); if (dot(c,c) > 1e-14) { c = normalize(c); n = normalize(mix(n, dot(c,n)<0. ? -c : c, .7*broken)); } }
  #endif
  float steep = 1.-smoothstep(.55,.9,abs(n.y)), px = depth*.00085/max(.12, sqrt(max(abs(dot(n,ray)),.0001)));
  float r = roughAt(rest*vec3(.55,.9,${each(5)})), fine = mix(.5, roughAt(rest*vec3(2.7,2.7,${each(23)})), 1.-smoothstep(.05,.25,px)), beds = 1.;
  if (slab < .5) {
    // The ground's relief: the slopes of several sizes of noise added up. Detail finer than a pixel is left out.
    vec3 f = vec3(.6,.9,${each(5)}); vec4 v = noiseAt(rest*f); vec3 g = .85*f*v.xyz;
    f = vec3(1.7,1.7,${each(14)}); g += .30*(1.-smoothstep(.15,.5,px))*f*noiseAt(rest*f+3.).xyz;
    if (px < .2) { f = vec3(4.3,4.3,${each(36)}); g += .13*(1.-smoothstep(.06,.2,px))*f*noiseAt(rest*f+7.).xyz; }
    if (px < .08) { f = vec3(10.,10.,${each(83)}); g += .085*(1.-smoothstep(.025,.08,px))*f*noiseAt(rest*f+1.).xyz; }
    if (steep > 0.) {
      // Beds of rock across every steep face, and broad folds.
      f = vec3(.23,.3,${each(2)}); v = noiseAt(rest*f); vec3 tilt = vec3(.34,.8,${(27 / PERIOD).toFixed(7)}) + 2.6*f*v.xyz; float bed = dot(rest,vec3(.34,.8,${(27 / PERIOD).toFixed(7)})) + 2.6*v.w;
      f = vec3(.9,.9,${each(8)}); v = noiseAt(rest*f); bed += .7*v.w; tilt += .7*f*v.xyz;
      float layer = fract(bed), clear = 1.-smoothstep(.15,.6,px);
      beds = mix(1., .62+.5*smoothstep(0.,.2,layer)*(1.-smoothstep(.7,1.,layer)), steep*.45);
      g += tilt*.24*steep*clear*(step(layer,.25)*24.*layer*(1.-4.*layer) - step(.6,layer)*15.*(layer-.6)*(1.-layer));
      f = vec3(.21,.09,${each(2)}); v = noiseAt(rest*f+4.); g += steep*1.5*f*v.xyz*sign(v.w-.5);
    }
    n = normalize(n - mix(.25,.8,steep)*(g - n*dot(g,n)));
  }
  vec3 slope = vec3(0.), w = base*base; w *= w; w /= w.x+w.y+w.z; float tone = 1.;
  if (depth < 150.) stoneAt(rest, w, ${stoneEach(12)}, 1.-smoothstep(60.,150.,depth), slope, tone);
  if (depth < 70.) stoneAt(rest+3.7, w, ${stoneEach(50)}, .55*(1.-smoothstep(25.,70.,depth)), slope, tone);
  slope -= n*dot(slope,n); n = normalize(n - slope*mix(1.5,1.1,broken));
  vec3 stone = mix(vec3(.045,.022,.034), vec3(.105,.052,.066), smoothstep(.3,.7,r)) * (.55+.9*fine) * beds * tone;
  float shade = lit(), face = dot(n,lightDir), graze = pow(1.-max(dot(n,-ray),0.),4.), gleam = max(dot(n,normalize(lightDir-ray)),0.);
  vec3 sunLight = mix(vec3(.85,.018,.075)*.17, vec3(1.,.31,.235)*3.7, openHere);
  vec3 colour = stone * sunLight * (max(face,0.)*3. + .10*smoothstep(-.6,.6,face)) * mix(.10,1.,shade) * (1.-.5*dark);
  colour += sunLight * (pow(gleam,16.)*.45+pow(gleam,5.)*.22) * (.05+.75*graze) * shade * (.35+.9*fine) * min(tone,1.4);
  // Backlit crests keep a crimson edge even while the sun is dark.
  colour += mix(vec3(.55,.008,.045), vec3(1.,.15,.14), openHere) * pow(1.-max(dot(base,-ray),0.),7.) * smoothstep(-.15,.5,face) * (1.-slab) * mix(1.1,.8,openHere);
  colour += stone * mix(vec3(.12,.06,.17), vec3(.13,.05,.13), openHere) * (.55+.45*n.y);
  float pick = smoothstep(.34,.60,noiseAt(vec3(rest.x*.11+3.,0.,rest.z*${each(1)}+3.)).w);
  if (tornHere > 0.) {
    // Light from below, for everything that hangs over the open ground. It softens right beside the viewer.
    float near = mix(.25,1.,smoothstep(9.,34.,depth)), over = exp(-max(vWorld.y+4.,0.)*.12) * tornHere;
    colour += stone * vec3(1.,.07,.10) * (max(dot(n,vec3(0.,-.94,.34)),0.)*1.5+.03*broken) * over * 2.3 * (.8+.7*vPiece.y) * near;
    if (broken > 0.) {
      float vein = 1.-abs(2.*(roughAt(rest*vec3(.62,.5,${each(5)})+vPiece.x)+.16*(roughAt(rest*vec3(2.6,2.6,${each(22)})+vPiece.x)-.5))-.92), seam = smoothstep(.86,1.,vein), heat = broken * smoothstep(.50,1.12,vPart + .5*(r-.5)) * tornHere;
      colour += mix(vec3(.80,.006,.055), vec3(1.,.30,.24), smoothstep(.35,1.1,seam*heat+.2*heat)*smoothstep(12.,70.,depth)) * heat * (.16 + 2.*seam*seam) * (.75+.8*vPiece.y) * near;
    }
  }
  // A cool light from behind the viewer shapes the broken faces.
  colour += stone * vec3(.50,.27,.62) * pow(max(dot(n,vec3(-.5505,.4204,.7207)),0.),1.5) * mix(.10,.62,openHere) * (.45+.55*broken);
  // Rock between the viewer and the sun gets a gold edge.
  colour += sunLight * slab * pow(1.-abs(dot(n,ray)),3.) * pow(max(dot(ray,sunDir),0.),6.) * smoothstep(-.5,.3,n.y) * mix(.055,.11,broken) * mix(.55,1.,shade) * openHere;
  // The light on its way down the valley.
  float crest = (along-wave-6.)/13.; colour += stone*vec3(1.,.36,.26)*waveLevel*exp(-crest*crest)*2.8;
  #ifdef STONE
  colour += stone*vec3(1.,.27,.27)*(pow(max(.5-.5*n.y,0.),1.5)*4.6+.2)*charge*(1.-here);
  #else
  colour += vec3(.85,.022,.075)*max(broken,vPit)*charge*(1.-here)*mix(1.,.4,broken)*pick;
  if (slab > .5 && vPart < .02) {
    // The cracks between the slabs: a thin line and a faint spread of light.
    float w = max(.05+.10*charge, .9*fwidth(rim)), line = ((1.-smoothstep(0.,w*1.6,rim))*(.05/w) + .16*exp(-rim*3.))*vPiece.z;
    colour += mix(vec3(.72,.007,.055)*(.03+1.1*pick*pick), vec3(1.,.07,.10)*.9*pick*pick, tornHere) * line * exp(-depth*.012) * (1.+1.2*charge*smoothstep(6.,26.,depth)) + vec3(1.,.10,.11)*(.25+pick)*line*run*exp(-depth*.007)*1.5;
  }
  #endif
  #ifdef GROUND
  // The bottom of the open ground: a crust of dark plates over glowing rock.
  float deep = (1.-smoothstep(-10.,-3.,vWorld.y))*smoothstep(.9,1.,vPit);
  if (deep > 0.) {
    vec2 q = rest.xz*vec2(.35,${each(3)}); vec3 v = vec3(q.x,.3,q.y); float warp = roughAt(v*vec3(.7,1.,1.)+5.)-.5;
    float flow = 1.-abs(2.*(roughAt(v+vec3(warp,0.,1.-warp)*2.2)+.22*(roughAt(v*vec3(5.,5.,5.)+1.)-.5))-1.), hot = smoothstep(.84,1.,flow);
    // It passes quickly right below the viewer, so it dims there instead of flickering.
    colour = mix(colour, (vec3(.10,.0015,.008) + mix(vec3(.55,.012,.03), vec3(1.,.22,.15)*1.7, hot)*hot + vec3(.5,.02,.02)*.35*flow*flow)*pitGlow*mix(.4,1.,smoothstep(14.,45.,depth)), deep);
  }
  #endif
  colour = mix(colour, airColour(ray), airAmount(depth, vWorld.y));
  // Heat haze rising from the breaks.
  colour += vec3(.55,.035,.04)*tornHere*.022*exp(-max(vWorld.y+1.,0.)*.35)*smoothstep(10.,60.,depth);
  // Rock beside the viewer races past, so bright, dark and pure red there would flash many times a
  // second. It stays dimmer and a little rosier the nearer it is, and keeps its light further off. The
  // sides of loose slabs stay rosy for longer, since they cross the bright sky.
  float close = smoothstep(18.,75.,depth), most = .1*exp2(close*5.5), light = max(dot(colour,vec3(.2126,.7152,.0722)),1e-5);
  colour *= most*(1.-exp(-light/most))/light;
  colour.gb += max(0., .29*colour.r-colour.g-colour.b)*max(1.-close, tornHere*(1.-smoothstep(110.,170.,depth)))*vec2(.18,.82);
  if (!(colour.r+colour.g+colour.b < 1e4)) colour = vec3(0.);
  // No sky here: light shafts start only where alpha is 1.
  gl_FragColor = vec4(max(colour,0.),0.);
}`

// Grit is fixed to the ground it leaves. a is side, place along the valley, turn and size.
export const gritVertex = `attribute vec4 a; uniform float travel, eyeZ, pixels, clock, dust, high, tall; varying float heat, power;
float h1(float v) { return fract(sin(v*91.17)*4371.3); }
void main() { float ahead = mod(a.y*115.-travel, 115.), z = eyeZ+ahead, seed = h1(a.y*37.+a.x), life = fract(a.z+clock*(.10+.12*seed));
  float up = pow(life,1.35)*tall*(.25+.75*h1(seed*7.));
  vec4 e = viewMatrix * vec4(a.x+.7*sin(clock*1.3+seed*40.)*life, up, -z, 1.); gl_Position = projectionMatrix*e; heat = h1(seed+2.);
  float on = smoothstep(seed-.04,seed,dust)*smoothstep(0.,.06,life)*(1.-smoothstep(.65,1.,life))*(1.-smoothstep(85.,112.,ahead))*smoothstep(2.,7.,ahead);
  power = on*(.35+.55*h1(seed*3.))*(1.+2.2*high*step(.72,h1(seed*11.)));
  gl_PointSize = clamp(pixels*a.w/-e.z, 2., 22.); power *= min(1.,pixels*a.w/-e.z/1.6);
  if (power < .002) gl_Position = vec4(2.,2.,2.,1.); }`
export const gritFragment = `varying float heat, power;
void main() { vec2 d = gl_PointCoord-.5; float r = dot(d,d); if (r>.25) discard;
  gl_FragColor = vec4(mix(vec3(1.,.04,.09),vec3(1.,.34,.22),heat*heat)*power*(exp(-r*70.)*3.2+exp(-r*18.)*.3),0.); }`
