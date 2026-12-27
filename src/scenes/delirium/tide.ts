import { beachSlope, waterline } from './environment.ts'
import { MAX_STREAKS } from './streaks.ts'
import { streakProjection } from './shaders.ts'

// The shape of the sea, shared by the vertex and fragment shaders and the spray.
// `bay.z` is how far the tide is out. `wave` is the drop's wave: where its crest is
// along shore(), negative out at sea, and its strength.
export const seaShape = /* glsl */ `
const float grade = ${beachSlope};
const float ebb = .95;
float coast(float x) {
  return ${waterline} + 1.05*x + .28*sin(x*1.73) + .46*sin(x*.85);
}
// Positive inland. This slope also locates the scatter of stones in Coast.blend.
float shore(vec2 p) { return coast(p.x) + p.y; }

// The wave dies out against the headland and stands uneven along its crest.
float open(float x) { return 1. - smoothstep(6.,19.,x); }
float bend(float x) { return .5*sin(x*.6) + .22*sin(x*1.37+2.); }
// Metres ahead of the crest. Far out the swell is broad, which also suits the coarser grid there.
float ahead(vec2 p) {
  return (shore(p) - wave.x + bend(p.x)) / (1. + 2.6*smoothstep(18.,44.,-p.y));
}
// It rises as the bay gets shallow, then falls over into a sheet that runs up the sand.
float crestHeight(float x) {
  float grown = .22 + .93*smoothstep(-28.,-7.,wave.x);
  float fallen = smoothstep(-4.2,.4,wave.x);
  return wave.y*grown*(1.-fallen)*open(x)*(1. + .15*sin(x*.9+.6) + .09*sin(x*2.3));
}
// How far up the sand the sheet gets, and where it is now. It drains more slowly than the wave dies.
float sheetReach(float x) {
  return 4.*smoothstep(-5.4,-.4,wave.x)*open(x)*(1. + .16*sin(x*1.1) + .1*sin(x*2.7+1.));
}
float surge(float x) { return sheetReach(x)*sqrt(wave.y); }
// How far the sea has dropped here. An arriving wave brings the water back behind it.
float level(vec2 p) {
  if (bay.z <= 0.) return 0.;
  // It stays full beyond the bar, so the headland keeps its feet in the water.
  float drop = ebb*bay.z*(1.-smoothstep(22.,39.,-p.y));
  if (wave.y > 0.) drop *= mix(1.,smoothstep(-4.,1.2,ahead(p)),smoothstep(0.,.7,wave.y));
  return drop;
}
`

const tide = /* glsl */ `
uniform float time;
uniform vec3 bay;
uniform vec2 wave;
uniform bool beach;
varying vec3 world;
varying float depth;
varying vec2 slope;
// How far the wash reaches now, how far it reached lately, and how far the tide moved the shore.
varying vec3 wash;
${seaShape}`

export const seaSurface = /* glsl */ `
float phase(float x, float t) {
  return 1.03*t + .22*x + .48*sin(.62*x-.31*t) + .26*sin(.97*x+.49*t);
}
// A quick push up the beach followed by a longer return. The smaller
// crossing swell changes how far successive waves reach.
float runup(float x, float t) {
  float a = phase(x,t) + .95;
  return .32 + 1.27*sin(a+.21*sin(a)) + .42*sin(.53*x+1.57*t);
}
float seaBank(vec2 p) {
  // The bay deepens behind the headland along an uneven bank.
  return min(grade*shore(p), .75*(32.+p.y+.9*sin(p.x*.71)+.5*sin(p.x*1.9)));
}
float surface(vec2 p) {
  float s = shore(p);
  float drop = level(p);
  // The shallows keep their shape and follow the waterline out and back.
  float near = s + drop/grade;
  float swell = sin(1.05*(p.y+.46*p.x) - time*1.13 + .34*sin(.72*p.x+.24*time));
  float crossing = sin(1.71*p.y-.37*p.x-time*1.48);
  float chop = .012*sin(3.1*p.y-.68*p.x-time*1.83);
  // Steepen the front as the swell turns toward the beach. Flatten the
  // last stretch into a shallow sheet so it meets the sand only once.
  float a = phase(p.x,time) - 1.22*s;
  float crest = sin(a-.28*cos(a)) + .21*crossing;
  float breaker = .107*crest*(1.+.27*crest);
  float height = mix(.074*swell+.028*crossing,breaker,smoothstep(-16.,-5.,near)) + chop;
  // Beyond the fine grid let surface ripples carry the distant motion.
  height *= 1.-smoothstep(26.,62.,-p.y);
  height = mix(height,grade*runup(p.x,time),smoothstep(-3.9,-1.5,near));
  if (wave.y > 0.) {
    float gap = ahead(p);
    float steep = gap > 0. ? mix(.7,1.7,smoothstep(-26.,-8.,wave.x)) : .15;
    height += crestHeight(p.x)*exp(-gap*gap*steep);
    height += grade*surge(p.x)*smoothstep(-6.5,1.,near);
  }
  return height - drop;
}`

export const tideVertex = /* glsl */ `${tide}${seaSurface}
void main() {
  vec2 p = position.xz;
  float sand = seaBank(p);
  float water = surface(p);
  world = vec3(p.x,beach ? sand : water,p.y);
  // Interpolate the gap on the shared triangles. Both materials then
  // agree on the exact contact line, even on the coarser Low mesh.
  depth = water - sand;
  slope = vec2(0.);
  if (!beach) {
    slope = (vec2(surface(p+vec2(.04,0.)),surface(p+vec2(0.,.04)))-water)/.04;
  }
  float reach = runup(p.x,time);
  float recent = max(runup(p.x,time-.75),runup(p.x,time-1.5)-.35);
  float swept = wave.y > 0. ? surge(p.x) : 0.;
  float peak = wave.y > 0. ? sheetReach(p.x)*smoothstep(0.,.2,wave.y) : 0.;
  wash = vec3(reach+swept,max(reach,recent)+peak,level(p)/grade);
  gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
}`

export const tideFragment = /* glsl */ `${tide}
uniform mat4 mirrorView;
${streakProjection}
uniform vec3 bands;
uniform sampler2D reflection;
uniform highp sampler3D volume;
float grain(vec2 p) { return texture(volume,vec3(p/64.,.46)).r; }

// Ragged patches edged with fine strands of bubbles.
float lace(vec2 flow) {
  float density = grain(flow*vec2(3.4,5.7));
  float bubbles = grain(flow*vec2(13.,22.)+1.7*density);
  float strand = 1.-smoothstep(.02,.115,abs(density+.32*bubbles-.62));
  return .63*smoothstep(.34,.83,bubbles+.59*(density-.5))+.37*strand;
}

vec3 wetSand(vec2 p, vec2 uv) {
  float s = shore(p);
  float sand = grain(p*63.);
  float streak = grain(p*vec2(1.7,13.));
  float wet = 1.-smoothstep(1.3,11.8,s+.46*sin(p.x*3.1)+.8*streak);
  float mark = s+wash.z-wash.y+.23*(streak-.5);
  float film = 1.-smoothstep(-.24,.4,mark);
  vec3 dry = vec3(.088,.053,.18)*(.84+.33*sand);
  vec3 sky = textureLod(reflection,uv + vec2(.008,.046)*(streak-.5),1.6).rgb;
  float east = p.x/-p.y;
  float glow = smoothstep(-.31,.08,east);
  vec3 sheen = mix(vec3(.13,.047,.31),vec3(.94,.25,.53),glow);
  float glints = grain(vec2(24.*east+.22*streak, .42*p.y));
  vec3 damp = (sky*.53+sheen*.56)*(.62+.47*glints+.13*streak);
  // The thin film left by a retreating wave catches a last rim of light.
  float rim = exp(-abs(mark)*13.)*smoothstep(.25,1.2,wash.y-wash.x);
  // While the tide is out the sand it uncovers is a clean mirror.
  if (bay.z > 0.) {
    float glass = smoothstep(0.,.7,bay.z)*(1.-smoothstep(5.,11.,s+2.4*streak));
    vec2 at = uv+vec2(.004,.012)*(streak-.5);
    vec3 clear = textureLod(reflection,at,.4).rgb;
    clear *= clear*(3.-2.*clear)*(.95+.2*streak);
    // Tint the brightest light where it covers a broad band, as in a tall view. A thin rim stays white.
    vec3 around = textureLod(reflection,at,3.6).rgb;
    float broad = smoothstep(.62,.90,min(around.r,around.g));
    clear -= broad*smoothstep(.6,1.,min(clear.r,clear.g))*vec3(.38,.42,.04);
    damp = mix(damp,clear,glass);
    wet = max(wet,glass);
    film *= 1.-.85*glass;
    rim *= 1.-.7*glass;
  }
  return mix(dry,damp,wet) + film*(sky*.29+vec3(.09,.027,.067)) + rim*.25*sheen;
}

// The drop's wave. Light shines through its thin top and dies toward its foot. Foam starts at the
// crest, tumbles down the face as the wave breaks and stays on the water behind it.
// The crest crosses each spot of the picture in a fraction of a second. So its brightness only
// follows broad shapes, rising and falling once, and the fine foam is a change of hue between
// cyan and lilac of the same brightness. Fine light and dark foam would flash as it passes.
vec3 roller(vec2 p, vec3 colour, vec3 sky) {
  float tall = smoothstep(.02,.30,crestHeight(p.x));
  float gap = ahead(p);
  float breaks = smoothstep(-19.,-4.,wave.x);
  float fall = clamp(gap/1.75,0.,1.);
  float folds = grain(vec2(p.x*1.9,.22*gap-.5*time))-.5;
  float strands = grain(vec2(p.x*6.5+2.*folds,.3*gap-.8*time+9.))-.5;
  float front = tall*smoothstep(-.3,.02,gap)*(1.-smoothstep(1.25,2.1,gap));
  vec3 face = mix(vec3(.12,.66,1.),vec3(.10,.10,.62),smoothstep(.05,.8,fall));
  face = mix(face,vec3(.42,.12,.72),.55*smoothstep(-.35,.25,p.x/-p.y));
  colour = mix(colour,face*(1.+.22*folds)+sky*.10,front*.92);
  float lumps = .5*grain(vec2(p.x*9.+1.4*gap,gap*3.1-1.6*time))+.5*grain(vec2(p.x*21.,gap*6.3-2.3*time));
  // Seen edge-on behind the crest the pattern is finer than a pixel. Settle on its average.
  lumps = mix(.5,lumps,1.-smoothstep(.12,.5,fwidth(gap)));
  vec3 froth = mix(vec3(.26,.80,1.),vec3(.74,.70,1.),smoothstep(.28,.72,lumps));
  float reach = mix(.02,.42,breaks) + (.10+.30*breaks)*(folds+strands);
  float torn = 1.-smoothstep(reach-.16,reach+.30,fall);
  colour = mix(colour,froth*(.94+.10*lumps),front*torn*.92);
  // One bright line of falling water along the very top.
  float edge = (gap+.10)*(gap<-.10?1.6:3.2);
  colour = mix(colour,vec3(.72,.98,1.),tall*(.35+.65*breaks)*exp(-edge*edge)*.9);
  // The back of the crest is churned water too, not a dark mirror. It sinks into the wake.
  float back = tall*smoothstep(-2.6,-.4,gap)*(1.-smoothstep(-.2,.05,gap));
  colour = mix(colour,mix(vec3(.10,.42,.95),froth,.55),back*breaks*.8);
  // Left behind in the bay, in place on the water. It opens up once the crest is well past.
  float passed = max(tall,smoothstep(0.,.8,wave.y)*smoothstep(-3.,0.,wave.x)*open(p.x))*breaks;
  float wake = passed*smoothstep(-9.,-3.,gap)*(1.-smoothstep(-2.4,-.8,gap));
  float patches = smoothstep(.30,.72,grain(p*vec2(1.1,1.7)))*(.72+.28*lace(p*vec2(.4,.3)));
  return mix(colour,vec3(.20,.58,.98),wake*patches*.6);
}

vec3 ocean(vec2 p, vec2 uv) {
  float far = smoothstep(12.,64.,-p.y);
  float fine = grain(p*vec2(1.1,10.) + vec2(.49,-1.64)*time)-.5;
  float broad = grain(p*vec2(.57,3.4) - vec2(.18,.92)*time)-.5;
  vec2 tilt = slope + vec2(.13*broad,.2*fine+.22*broad);
  vec3 normal = normalize(vec3(-tilt.x,1.,-tilt.y));
  float angle = clamp(dot(normal,normalize(cameraPosition-world)),0.,1.);
  float fresnel = pow(1.-angle,5.);
  vec2 ripple = clamp(tilt,-.55,.55)*vec2(.047,.193)*(1.-.82*far);
  ripple *= smoothstep(.002,.048,uv.y-.345);
  // Spread the reflected lights vertically across the ripples.
  float blur = .95 + 2.1*abs(tilt.y) + .9*(1.-far);
  vec2 spread = vec2(0.,min(.026,.18*(uv.y-.345)));
  vec3 sky = textureLod(reflection,uv+ripple,blur).rgb*.5
           + textureLod(reflection,uv+ripple+spread,blur).rgb*.25
           + textureLod(reflection,uv+ripple-spread,blur).rgb*.25;
  float east = p.x/-p.y;
  vec3 water = vec3(.03,.046,.255) + vec3(.091,.038,.15)*smoothstep(-.36,.18,east);
  vec3 colour = mix(water,sky,.33+.48*fresnel+.26*bay.y*(1.-fresnel));
  float light = exp(-pow(abs(east-.106+tilt.x*.32)*3.65,2.));
  colour += vec3(.45,.105,.18)*light*(.65+.32*broad+.65*fresnel);
  colour += vec3(.22,.19,.36)*smoothstep(.22,.44,tilt.y+fine*.17)*(1.-far);
  float s = shore(p);
  // Crisp dark troughs, as in the first bay.
  float row = sin(1.9*s+1.1*sin(.31*p.x)+.8*broad);
  colour *= 1.-.42*smoothstep(.62,.98,row)*smoothstep(-34.,-5.,s);
  if (wave.y > 0.) colour = roller(p,colour,sky);
  // The mirror softens tiny bright sources. Stretch each meteor into a
  // column of broken light along its bearing, using the ambient wave tilt.
  if (streaks[0].w > 0.) {
    vec2 view = vec2(p.x - cameraPosition.x, cameraPosition.y) / -p.y;
    float bearing = view.x + .065*tilt.x + .024*fine;
    float facets = smoothstep(-.08,.22,tilt.y + .26*fine);
    float shine = 0.;
    for (int i=0; i<${MAX_STREAKS}; i++) {
      vec4 trail = streaks[i];
      if (trail.w <= 0.) break;
      vec2 head = trail.xy * skyScale;
      float dx = abs(bearing - head.x - streakLean(head.y));
      if (dx > .085) continue;
      float along = (view.y - .29*head.y) * 10.;
      float strip = exp(-dx*96.) + .23*exp(-dx*38.);
      shine += trail.w * strip * exp(-along*along);
    }
    colour += vec3(.62,.56,1.) * min(shine,1.) * (.13 + 1.22*facets)
            * smoothstep(.012,.052,view.y) * smoothstep(.1,.45,depth);
  }
  return colour;
}

vec3 foam(vec2 p, vec3 colour) {
  // The foam at the waterline returns with the wash. Farther out, it
  // rides the oncoming crest. Blend coverage so neither pattern stretches.
  // The sheet's quick run up the sand moves its edge, not the pattern, which would flicker.
  float swept = wave.y > 0. ? surge(p.x) : 0.;
  float sheet = clamp(swept/2.2,0.,1.);
  // Everyday foam has to give way to the big wave, or its small patches flash as they are thrown about.
  float quiet = sheet;
  if (wave.y > 0.) {
    float gap = ahead(p);
    quiet = max(quiet,smoothstep(.02,.3,crestHeight(p.x))*smoothstep(-6.,-1.,gap)*(1.-smoothstep(1.7,3.2,gap)));
  }
  vec2 flow = p - vec2(.36,.6)*(wash.x-swept) + vec2(0.,.8*wash.z);
  float froth = grain(flow*vec2(2.7,4.3));
  float edge = depth/grade;
  float lip = 1.-smoothstep(.015,.29,abs(edge)-.21*(froth-.5));
  float tail = 1.-smoothstep(.24,2.25,edge+.67*(froth-.5));
  float swash = lip*(.47+.48*froth)+tail*.81*lace(flow)*smoothstep(-.38,0.,edge)*(1.-quiet);
  vec2 incoming = p - vec2(.31,.51)*time;
  float crest = smoothstep(.017,.134,world.y+grade*wash.z+.092*(grain(incoming*3.)-.5));
  float breaking = crest*smoothstep(.07,.19,depth)*(1.-smoothstep(.32,.65,depth))*(1.-quiet);
  float bubbles = min(1.,max(swash,breaking*(.19+1.12*lace(incoming))));
  // The fallen wave covers the shallows with a glowing sheet that thins as it drains.
  if (sheet > 0.) {
    float cover = sheet*smoothstep(-7.,-2.,shore(p))*smoothstep(-.25,.1,edge)*(1.-smoothstep(.36,.64,depth));
    float tangle = lace((p-vec2(0.,.05*swept))*vec2(.62,.5))*(.55+.75*grain(p*vec2(.9,.7)));
    // Water shows through the foam as it spreads. Its leading edge stays thick.
    bubbles = max(bubbles*(1.-.45*cover),cover*(.28+.58*tangle));
    colour = mix(colour,vec3(.07,.34,.88),cover*.65);
  }

  // A faint violet fringe remains between beats. Bass lights the body of
  // the foam and spills a softer blue into the wash around it.
  float bass = max(bands.x,.75*sheet);
  float halo = max(tail*smoothstep(-.4,0.,edge)*(1.-.6*quiet), breaking);
  vec3 fringe = mix(vec3(.44,.28,1.),vec3(.04,.78,1.),froth);
  colour = mix(colour, fringe, halo * (.12 + .49*bass));
  vec3 core = mix(vec3(.75,.69,1.),vec3(.28,1.,1.),bass);
  colour = mix(colour,core,bubbles);
  colour += vec3(.035,.23,.52) * bass * (bubbles + .28*halo);

  // Keep the small points attached to the moving foam on either side
  // of the waterline. No independent particle motion or wave displacement.
  vec2 cell = flow * vec2(6.,2.4);
  float seed = grain(floor(cell)+.5);
  vec2 dotPos = fract(cell) - (.2 + .6*fract(seed*vec2(31.,73.)));
  float fleck = exp(-dot(dotPos,dotPos)*55.) * smoothstep(.62,.82,seed);
  return colour + vec3(.84,1.,1.) * bands.z * fleck * (halo + bubbles) * 2.4 * (1.-.7*quiet);
}

void main() {
  vec2 p = world.xz;
  vec4 clip = mirrorView*vec4(p.x,0.,p.y,1.);
  vec2 uv = clip.xy/clip.w*.5+.5;
  vec3 colour = beach ? wetSand(p,uv) : ocean(p,uv);
  if (depth > -.028 && depth < .65) {
    colour = foam(p,colour);
  }
  // Foam stranded on the sand the sheet has already left.
  if (beach && wave.y > 0.) {
    float left = clamp(surge(p.x)/2.6,0.,1.)*(1.-smoothstep(-.05,-.02,depth))*(1.-smoothstep(-.7,.15,shore(p)+wash.z-wash.y));
    colour = mix(colour,vec3(.20,.72,1.),left*lace(p*vec2(.9,1.1))*.8);
  }
  gl_FragColor = vec4(colour,1.);
}`

// Droplets thrown from the crest: place along it, moment in the loop, vigour and size.
export function createDroplets(count: number) {
  let seed = 11
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const drops = new Float32Array(count * 4)
  for (let i = 0; i < drops.length; i += 4) {
    drops[i] = -24 + 43 * rand()
    drops[i + 1] = rand()
    drops[i + 2] = rand()
    // About one in ten is a soft puff of mist, the rest are fine drops.
    drops[i + 3] = rand() < .1 ? .3 + .45 * rand() : .02 + .045 * rand() ** 2
  }
  return drops
}

export const sprayVertex = /* glsl */ `
uniform float time;
uniform vec3 bay;
uniform vec2 wave;
uniform float pixels;
attribute vec4 drop;
varying float glow;
${seaShape}
void main() {
  float x = drop.x;
  float tall = crestHeight(x);
  float life = .45 + .5*drop.z;
  float turn = time/life + drop.y;
  float age = fract(turn)*life;
  // Gusts tear more off some stretches of the crest than others.
  float gust = .5 + .5*sin(x*1.7+1.3*time)*sin(x*.61-.8*time);
  float breaks = smoothstep(-20.,-5.,wave.x);
  float up = (1.2+2.9*drop.z)*(.4+.6*gust);
  // Drops leave the crest and fall back into the water behind it.
  float lift = up*age - 4.9*age*age;
  float s = wave.x - bend(x) - (.05+(.8+1.8*drop.y)*age);
  vec4 view = modelViewMatrix * vec4(x,.92*tall+lift,s-coast(x),1.);
  gl_Position = projectionMatrix * view;
  float size = drop.w*(drop.w > .1 ? .6+1.4*age/life : 1.)*projectionMatrix[1][1]*pixels/-view.z;
  // Below about a pixel dim the drop instead of shrinking it, so all resolutions match.
  glow = min(1.,size*size/1.4)*1.5*(1.-age/life)*smoothstep(0.,.05,age)*smoothstep(.05,.5,tall)*breaks*(.35+.65*gust);
  if (drop.w > .1) glow *= .16;
  gl_PointSize = max(size,1.3);
  if (glow < .004) gl_Position = vec4(0.,0.,2.,1.);
}`

export const sprayFragment = /* glsl */ `
varying float glow;
void main() {
  float d = length(gl_PointCoord-.5);
  gl_FragColor = vec4(vec3(.55,.90,1.)*glow*(1.-smoothstep(.1,.5,d)),1.);
}`
