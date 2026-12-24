import { beachSlope } from './environment.ts'
import { MAX_STREAKS } from './streaks.ts'
import { streakProjection } from './shaders.ts'

const tide = /* glsl */ `
uniform float time;
uniform bool beach;
varying vec3 world;
varying float depth;
varying vec2 slope;
varying vec2 wash;
const float grade = ${beachSlope};

// Positive inland. This slope also locates the scatter of stones in Coast.blend.
float shore(vec2 p) {
  return 15.8 + 1.05*p.x + p.y + .28*sin(p.x*1.73) + .46*sin(p.x*.85);
}
`

export const tideVertex = /* glsl */ `${tide}
float phase(float x, float t) {
  return 1.03*t + .22*x + .48*sin(.62*x-.31*t) + .26*sin(.97*x+.49*t);
}
// A quick push up the beach followed by a longer return. The smaller
// crossing swell changes how far successive waves reach.
float runup(float x, float t) {
  float a = phase(x,t) + .95;
  return .32 + 1.27*sin(a+.21*sin(a)) + .42*sin(.53*x+1.57*t);
}

float wave(vec2 p) {
  float s = shore(p);
  float swell = sin(1.05*(p.y+.46*p.x) - time*1.13 + .34*sin(.72*p.x+.24*time));
  float crossing = sin(1.71*p.y-.37*p.x-time*1.48);
  float chop = .012*sin(3.1*p.y-.68*p.x-time*1.83);
  // Steepen the front as the swell turns toward the beach. Flatten the
  // last stretch into a shallow sheet so it meets the sand only once.
  float a = phase(p.x,time) - 1.22*s;
  float crest = sin(a-.28*cos(a)) + .21*crossing;
  float breaker = .107*crest*(1.+.27*crest);
  float height = mix(.074*swell+.028*crossing,breaker,smoothstep(-16.,-5.,s)) + chop;
  // Beyond the fine grid let surface ripples carry the distant motion.
  height *= 1.-smoothstep(26.,62.,-p.y);
  return mix(height,grade*runup(p.x,time),smoothstep(-3.9,-1.5,s));
}
void main() {
  vec2 p = position.xz;
  float sand = min(grade*shore(p), .2*(32.+p.y));
  float water = wave(p);
  world = vec3(p.x,beach ? sand : water,p.y);
  // Interpolate the gap on the shared triangles. Both materials then
  // agree on the exact contact line, even on the coarser Low mesh.
  depth = water - sand;
  slope = vec2(0.);
  if (!beach) {
    slope = (vec2(wave(p+vec2(.04,0.)),wave(p+vec2(0.,.04)))-water)/.04;
  }
  float reach = runup(p.x,time);
  float recent = max(runup(p.x,time-.75),runup(p.x,time-1.5)-.35);
  wash = vec2(reach,max(reach,recent));
  gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
}`

export const tideFragment = /* glsl */ `${tide}
uniform mat4 mirrorView;
${streakProjection}
uniform vec3 bands;
uniform sampler2D reflection;
uniform highp sampler3D volume;
float grain(vec2 p) { return texture(volume,vec3(p/64.,.46)).r; }

vec3 wetSand(vec2 p, vec2 uv) {
  float s = shore(p);
  float sand = grain(p*63.);
  float streak = grain(p*vec2(1.7,13.));
  float wet = 1.-smoothstep(1.3,11.8,s+.46*sin(p.x*3.1)+.8*streak);
  float mark = s-wash.y+.23*(streak-.5);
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
  return mix(dry,damp,wet) + film*(sky*.29+vec3(.09,.027,.067)) + rim*.25*sheen;
}

vec3 ocean(vec2 p, vec2 uv) {
  float far = smoothstep(12.,64.,-p.y);
  float fine = grain(p*vec2(1.1,10.) + vec2(.49,-1.64)*time)-.5;
  float broad = grain(p*vec2(.57,3.4) - vec2(.18,.92)*time)-.5;
  vec2 tilt = slope + vec2(.13*broad,.2*fine+.22*broad);
  vec3 normal = normalize(vec3(-tilt.x,1.,-tilt.y));
  float angle = clamp(dot(normal,normalize(cameraPosition-world)),0.,1.);
  float fresnel = pow(1.-angle,5.);
  vec2 ripple = tilt*vec2(.047,.193)*(1.-.82*far);
  ripple *= smoothstep(.002,.048,uv.y-.345);
  // Spread the reflected lights vertically across the ripples.
  float blur = .95 + 2.1*abs(tilt.y) + .9*(1.-far);
  vec2 spread = vec2(0.,min(.026,.18*(uv.y-.345)));
  vec3 sky = textureLod(reflection,uv+ripple,blur).rgb*.5
           + textureLod(reflection,uv+ripple+spread,blur).rgb*.25
           + textureLod(reflection,uv+ripple-spread,blur).rgb*.25;
  float east = p.x/-p.y;
  vec3 water = vec3(.03,.046,.255) + vec3(.091,.038,.15)*smoothstep(-.36,.18,east);
  vec3 colour = mix(water,sky,.33+.48*fresnel);
  float light = exp(-pow(abs(east-.106+tilt.x*.32)*3.65,2.));
  colour += vec3(.45,.105,.18)*light*(.65+.32*broad+.65*fresnel);
  colour += vec3(.22,.19,.36)*smoothstep(.22,.44,tilt.y+fine*.17)*(1.-far);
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

// Ragged patches edged with fine strands of bubbles.
float lace(vec2 flow) {
  float density = grain(flow*vec2(3.4,5.7));
  float bubbles = grain(flow*vec2(13.,22.)+1.7*density);
  float strand = 1.-smoothstep(.02,.115,abs(density+.32*bubbles-.62));
  return .63*smoothstep(.34,.83,bubbles+.59*(density-.5))+.37*strand;
}

vec3 foam(vec2 p, vec3 colour) {
  // The foam at the waterline returns with the wash. Farther out, it
  // rides the oncoming crest. Blend coverage so neither pattern stretches.
  vec2 flow = p - vec2(.36,.6)*wash.x;
  float froth = grain(flow*vec2(2.7,4.3));
  float edge = depth/grade;
  float lip = 1.-smoothstep(.015,.29,abs(edge)-.21*(froth-.5));
  float tail = 1.-smoothstep(.24,2.25,edge+.67*(froth-.5));
  float swash = lip*(.47+.48*froth)+tail*.81*lace(flow)*smoothstep(-.38,0.,edge);
  vec2 incoming = p - vec2(.31,.51)*time;
  float crest = smoothstep(.017,.134,world.y+.092*(grain(incoming*3.)-.5));
  float breaking = crest*smoothstep(.07,.19,depth)*(1.-smoothstep(.32,.65,depth));
  float bubbles = min(1.,max(swash,breaking*(.19+1.12*lace(incoming))));

  // A faint violet fringe remains between beats. Bass lights the body of
  // the foam and spills a softer blue into the wash around it.
  float bass = bands.x;
  float halo = max(tail*smoothstep(-.4,0.,edge), breaking);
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
  return colour + vec3(.84,1.,1.) * bands.z * fleck * (halo + bubbles) * 2.4;
}

void main() {
  vec2 p = world.xz;
  vec4 clip = mirrorView*vec4(p.x,0.,p.y,1.);
  vec2 uv = clip.xy/clip.w*.5+.5;
  vec3 colour = beach ? wetSand(p,uv) : ocean(p,uv);
  if (depth > -.028 && depth < .65) {
    colour = foam(p,colour);
  }
  gl_FragColor = vec4(colour,1.);
}`
