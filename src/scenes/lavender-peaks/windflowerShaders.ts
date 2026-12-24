import { GUST_SAMPLES } from './windflowerResponse.ts'

// The fixed Blender camera allows the fine, painted details to be sampled
// in camera space. The terrain and stems still have true depth.
const projection = `
uniform vec4 frame;
uniform vec4 phases;
uniform vec2 look;
// Strength of the post-drop motion and the slower forward camera travel.
uniform vec2 movement;
// Keep each painting and its geometry on the same reference plane.
// The sky stays at infinity, so the moon holds its size and position.
vec2 approach(vec2 point, float distanceToPlane) {
  return frame.zw + (point-frame.zw) / (1.-.82*movement.y/distanceToPlane);
}
// At five metres a unit of look moves the view by 0.8% horizontally and 0.5% vertically.
// Account for the crop so a narrow window doesn't amplify the displacement.
vec2 parallax(float depth) {
  return look * vec2(.016,.010) * (5./depth) / frame.xy;
}
vec2 projectPoint(vec3 p) {
  return .5 + vec2(p.x, p.z * (16./9.)) / p.y;
}
vec4 clipPoint(vec2 point, float depth) {
  return vec4((point-frame.zw)*frame.xy, 1.-2./depth, 1.);
}
`

export const plateVertex = projection + `
varying vec2 coord;
void main(){
  coord = uv;
  gl_Position = clipPoint(uv, 210.);
}`

// Shared lighting vector: cloud backlight, opening, valley light, meadow light.
const noise = `
float hash(vec2 p){
  vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
`

// The same soft front passes through the sky, ranges, then the meadow.
// Start behind the moon and finish beyond the closest flowers.
const moonWave = `
// x is unused since LP-M1 removed the moon's bass pulse; y carries the travelling moonlight wave.
uniform vec2 halo;
float moonWave(float distanceFromMoon){
  float front = 1.5*halo.y-.22;
  return 1.-smoothstep(.015,.205,abs(front-distanceFromMoon));
}
`

export const skyFragment = noise + moonWave + `
varying vec2 coord;
uniform vec4 phases;
uniform vec3 moon;
uniform vec4 light;
uniform vec2 aurora;
// x: moonlight filtering through the closed clouds, from the song's slow intensity.
uniform vec2 soft;
uniform vec2 movement;
uniform sampler2D sky;

float turbulence(vec2 p){
  float sum = 0., amplitude = .52;
  for(int i=0; i<5; i++){
    sum += amplitude*noise2(p);
    p = mat2(1.63,1.24,-1.24,1.63)*p+17.4;
    amplitude *= .5;
  }
  return sum;
}

// Two currents travel in the same direction. Each resets while invisible.
float cloudFlow(vec2 uv){
  float t = phases.x;
  vec2 travel = vec2(5.4,.36);
  return mix(turbulence(uv-travel*t),
             turbulence(uv-travel*(fract(t+.5)-.5)), .5+.5*cos(6.2831853*t));
}

float shine(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }

// The stars are painted into the sky. A star is a dot brighter than the sky on all sides of it,
// which the edge of a cloud or a fold of the aurora never is. This is the brightest of those sides.
vec3 aroundStar(vec2 uv){
  vec2 texel = 4.5/vec2(textureSize(sky,0));
  vec2 slant = .7071*texel;
  vec3 a = max(textureLod(sky,uv+vec2(texel.x,0.),0.).rgb,textureLod(sky,uv-vec2(texel.x,0.),0.).rgb);
  vec3 b = max(textureLod(sky,uv+vec2(0.,texel.y),0.).rgb,textureLod(sky,uv-vec2(0.,texel.y),0.).rgb);
  vec3 c = max(textureLod(sky,uv+slant,0.).rgb,textureLod(sky,uv-slant,0.).rgb);
  return max(max(a,b),c);
}
float openSky(vec3 soft){ return 1.-smoothstep(.09,.17,shine(soft)); }

// Turn the painted disc into a silver sphere. Broad seas come from the coarse mip levels and
// craters from the fine detail, lit from the upper left with a darker far limb.
vec3 silverMoon(vec3 paint, vec2 q, float r){
  float broad = shine(textureLod(sky,coord,3.2).rgb);
  float close = shine(textureLod(sky,coord,1.6).rgb);
  float relief = clamp(shine(paint)-close,-.25,.25);
  float land = smoothstep(.22,.74,mix(broad,close,.45));
  vec3 surface = mix(vec3(.37,.42,.70),vec3(.88,.91,1.02),land)+relief*vec3(.62,.64,.70);
  vec3 normal = vec3(q,sqrt(max(0.,1.-r*r)));
  float facing = dot(normal,normalize(vec3(-.42,.46,.78)));
  return surface*mix(vec3(.53,.51,.75),vec3(1.06),smoothstep(-.1,.86,facing));
}

vec3 nightSky(vec2 p, float roll, float billows){
  // The moon holds its size and glow; the bass pulse no longer reaches it (LP-M1).
  float radius = length(p)/moon.z;
  float r = radius;
  float distanceToBank = abs(1.-coord.y+.722*coord.x-.484);
  float bank = smoothstep(.074,.195,distanceToBank)*smoothstep(.605,.68,coord.y);
  float clear = smoothstep(moon.z*1.25,.16,length(p));
  vec2 margin = smoothstep(vec2(0.),vec2(.06),min(coord,1.-coord));
  float current = roll-.5+.42*(billows-.5);
  vec2 wind = bank * vec2(.034*current,.047*current+.009*(billows-.5));

  // Long folds travel through the violet curtain. The shorter strands
  // underneath move with its hem, even in a quiet passage.
  float a = aurora.x;
  float x = coord.x+.24*(1.-coord.y);
  float veil = smoothstep(.74,.90,coord.y)*smoothstep(.425,.56,x)
             * (1.-smoothstep(.68,.82,x))*(1.-bank);
  float fold = sin(24.*x-2.*a)+.38*sin(49.*x-5.*a+.8*sin(a));
  float swell = .72+.58*aurora.y+1.15*movement.x;
  wind += veil*swell*vec2(.018*fold,.026*sin(17.*x-3.*a)+.008*fold);
  vec2 uv = coord + clear*margin*wind;
  // Carry the painted detail along the rim. Blend the two offsets only
  // while the nearer one is passing through the centre of its travel.
  float t = fract(4.*phases.x);
  vec2 flow = vec2(.051,.037)*margin*bank*clear;
  vec3 color = mix(texture2D(sky,uv-flow*(t-.5)).rgb,
                   texture2D(sky,uv-flow*(fract(t+.5)-.5)).rgb,
                   .5+.5*cos(6.2831853*t));
  // Keep the stars at their painted places while the air moves over them.
  if(r > 1.2){
    if(openSky(textureLod(sky,uv,3.).rgb) > 0.) color = min(color,aroundStar(uv));
    float open = openSky(textureLod(sky,coord,3.).rgb)*openSky(color);
    if(open > 0.) color += open*max(vec3(0.),textureLod(sky,coord,0.).rgb-aroundStar(coord)-.012);
  }
  float thread = noise2(vec2(uv.x*175.-uv.y*43.+fold,uv.y*4.));
  color += vec3(.085,.018,.18)*veil*clear*thread*(.5+.28*fold+.84*aurora.y);
  // Wisps of moonlit vapour pass over the outer banks.
  float wisp = smoothstep(.52,.79,roll+.38*(billows-.5));
  color = mix(color,vec3(.42,.32,.68),(.22+.27*movement.x)*bank*clear*wisp);

  // Follow the moving limb with the silver inner glow.
  if(r < 1.03) color = mix(silverMoon(texture2D(sky,coord).rgb,p/moon.z,min(r,1.)),color,smoothstep(.965,1.03,r));
  float outside = smoothstep(.975,1.05,r);
  float d = max(0.,r-1.);
  float spread = .85;
  // Let passing wisps break up the outer light, leaving the inner edge soft.
  float wisps = current*smoothstep(0.,1.5,d);
  float haze = exp(-d/(spread*(1.+.42*wisps)));
  float inner = exp(-d*3.4);
  float vapor = .94+.68*wisps;
  vec3 glow = vec3(.41,.44,.53)*inner*.62
            + vec3(.31,.23,.59)*haze*vapor*.52;
  float wave = moonWave(.14*d+.24*wisps)*(1.-smoothstep(2.,5.,d));
  glow += vec3(.17,.135,.36)*wave*vapor*(1.-.55*bank);
  if(r < 3.5){
    // Sample along the radial direction without an angular seam. The two
    // noise scales drift independently, leaving the crater map unrotated.
    vec2 dir = p/max(length(p),.0001);
    vec2 drift = vec2(cos(a),sin(a));
    float lobe = noise2(dir*3.1+1.7*drift);
    float strand = noise2(dir*10.+dir.yx*(1.8*d)+2.*drift.yx);
    float reach = .16+.47*lobe+.17*strand;
    float plume = 1.-smoothstep(.05,reach,d);
    glow += vec3(.35,.37,.52)*plume*(.22+.65*lobe+.5*strand);
  }
  color += outside*glow*max(vec3(0.),1.-color);

  // A thin bank drifts diagonally across the face. Use whole cycles of
  // the cloud clock to keep the passage continuous at the texture wrap.
  if(radius < 4.){
    vec2 local = p/moon.z;
    float detail = cloudFlow(vec2(.95*local.x,3.4*(local.y-.31*local.x)))-.5;
    float height = local.y-.31*local.x+.58*current+.38*detail;
    float band = 1.-cos(18.849556*phases.x+.94*height);
    float ribbon = (1.-smoothstep(.002,.12,band))*(1.-smoothstep(1.4,4.,radius));
    vec3 silver = mix(vec3(.105,.09,.23),vec3(.74,.69,1.),smoothstep(.86,1.42,r));
    color = mix(color,silver,ribbon*clamp(.38+.45*current+.68*detail,.07,.52));
  }
  return color;
}

vec3 skyColor(vec2 p){
  float opening = light.y;
  vec2 bank = vec2(p.x,p.y-.41*p.x-.055*sin(6.*p.x)*opening);
  vec2 uv = bank*vec2(5.,10.);
  float shape = cloudFlow(uv);
  float billows = cloudFlow(uv*2.1+vec2(1.6,2.3)*shape);
  if(opening >= .99) return nightSky(p,shape,billows);
  float seam = bank.y+.18*(shape-.5)+.085*(billows-.5);
  float edge = abs(seam)+.19*p.x*p.x+.068*(billows-.5);
  float gap = .22*opening;
  float distanceToEdge = abs(edge-gap);
  float focus = exp(-2.8*length(p*vec2(.72,1.2)));
  // The rim of the gap lights only as the clouds part. Before that the hidden moon
  // shines through them: a soft pool that a calm song warms and a build widens.
  float parting = smoothstep(0.,.16,opening);
  float lamp = max(light.x,opening);
  float rim = exp(-distanceToEdge*48.)+.46*exp(-distanceToEdge*12.);
  float depth = .58*shape+.42*billows;
  float folds = smoothstep(.38,.55,depth)-smoothstep(.55,.66,depth);
  vec3 cloud = mix(vec3(.045,.055,.14),vec3(.19,.19,.39),smoothstep(.24,.8,depth));
  cloud += vec3(.052,.042,.11)*folds*focus;
  cloud += vec3(.22,.16,.33)*focus*(.42+.44*lamp);
  cloud += mix(vec3(.092,.07,.17),vec3(.76,.55,.94),parting)*rim*focus*(.58+billows);
  float thin = 1.-smoothstep(.30,.72,depth);
  float reach = length(p*vec2(.74,1.08)+.05*(vec2(shape,billows)-.5));
  float pool = exp(-reach*reach*mix(13.,7.5,light.x));
  float heart = exp(-reach*reach*mix(120.,48.,light.x));
  float behind = (1.-parting)*(.24+.98*thin);
  cloud += behind*(soft.x*(1.-light.x)*(2.5*pool*vec3(.30,.25,.47)+1.1*heart*vec3(.34,.30,.40))
         + light.x*(pool*vec3(.31,.24,.47)+heart*vec3(.26,.23,.28)));
  cloud += vec3(.11,.1,.21)*(1.-smoothstep(.59,.78,coord.y));
  vec3 base = pow(max(cloud,vec3(0.)),vec3(2.2));
  if(opening <= .01) return base;
  float reveal = smoothstep(-.014,.014,gap-edge)*smoothstep(.01,.16,opening);
  // The painted outer banks take over as the opening widens.
  return mix(base,nightSky(p,shape,billows),mix(reveal,1.,smoothstep(.34,.99,opening)));
}

void main(){
  vec2 p = (coord-moon.xy)*vec2(16./9.,1.);
  vec3 color = coord.y>.54 ? skyColor(p) : vec3(.01,.014,.056);
  gl_FragColor = vec4(color,1.);
  #include <colorspace_fragment>
}`

export const valleyVertex = projection + `
varying vec2 coord;
attribute vec2 slope;
varying vec2 ridge;
varying float depth;
void main(){
  depth = position.y;
  ridge = slope;
  coord = projectPoint(position);
  // All ranges share one painting. Move them together to keep its seams closed.
  gl_Position = clipPoint(approach(coord + parallax(32.),32.), position.y);
}`

export const valleyFragment = noise + moonWave + `
uniform vec4 light, accents;
uniform vec3 moon;
uniform sampler2D valley;
uniform vec4 phases;
uniform vec2 weather;
uniform vec2 movement;
varying vec2 coord;
varying vec2 ridge;
varying float depth;
float wisps(vec2 p){
  p.y += .92*noise2(p*vec2(1.6,.42));
  float mainBank = noise2(p);
  return .61*mainBank + .27*noise2(p*2.72+mainBank) + .12*noise2(p*5.3);
}
void main(){
  vec4 paint = texture2D(valley,coord);
  if(paint.a < .01) discard;
  // Thin, slow ribbons in the pass. Broader rolls over the near woods.
  float layer = ridge.x;
  float nearSlope = layer/6.;
  float lift = weather.x * smoothstep(0.,2.,layer);
  float t = phases.y;
  vec2 p = coord*mix(vec2(16.,49.),vec2(10.,33.),nearSlope);
  p.y += 1.1*sin(11.*coord.x+layer)+19.*layer-.85*lift;
  vec2 travel = vec2(3.8+.85*layer,.55*sin(layer));
  // Let the leading edge climb and fall as it crosses each pass.
  float roll = sin(17.*coord.x-18.849556*t+2.3*layer);
  p.y += movement.x*.83*roll;
  float bank = mix(wisps(p-travel*t),
                   wisps(p-travel*(fract(t+.5)-.5)), .5+.5*cos(6.2831853*t));
  float pool = smoothstep(.05,.185,ridge.y+.036*lift+.065*movement.x*roll);
  float fog = pool*smoothstep(.32,.83,bank+.085*lift)*(.28+.14*lift+.42*movement.x);
  fog *= smoothstep(0.,1.,layer);
  // Keep the shadows between layers as the snow and fog catch the light.
  float value = dot(paint.rgb,vec3(.49,.38,.13));
  float snow = smoothstep(.32,.74,value);
  float haze = smoothstep(.034,.35,value);
  vec3 shade = paint.rgb*vec3(.18,.21,.39)+vec3(.004,.006,.026);
  vec3 color = mix(shade,paint.rgb,light.z);
  float distanceGlow = smoothstep(24.,84.,depth)*haze;
  color += accents.x*distanceGlow*vec3(.135,.028,.255);
  color += accents.y*(.30*haze+.70*snow)*vec3(.36,.39,.52);
  vec3 vapor = vec3(.11,.10,.32)+vec3(.29,.23,.36)*light.z;
  // A build touches the snow first, then the mist nearest the hidden moon.
  float nearMoon = exp(-2.6*abs(coord.x-moon.x));
  float mistLight = smoothstep(.35,1.,light.x);
  color += light.x*(1.-light.z)*snow*(.35+.65*nearMoon)*vec3(.30,.26,.46);
  vapor += .55*light.z*(1.-light.z)*nearMoon*vec3(.32,.25,.42);
  vapor += mistLight*(1.-light.z)*nearMoon*(1.-.55*nearSlope)*vec3(.30,.22,.40);
  // Catch the snow first, then let the mist carry the light down each pass.
  float path = .22+.39*nearSlope+.34*abs(coord.x-moon.x)+.05*ridge.y;
  float wave = moonWave(path)*light.z;
  color += wave*(.22*haze+.78*snow)*vec3(.38,.37,.55);
  vapor += wave*vec3(.33,.28,.48);
  gl_FragColor = vec4(mix(color,vapor,fog), paint.a);
  #include <colorspace_fragment>
}`

export const meadowFragment = projection + `
uniform sampler2D meadow;
uniform vec4 light;
varying vec2 coord;
void main(){
  // Inverse of the foreground projection used by stems and fireflies.
  vec2 ground = frame.zw + (coord-frame.zw)*(1.-.82*movement.y/7.);
  vec2 margin = smoothstep(vec2(0.),vec2(.06),min(ground,1.-ground));
  vec4 paint = texture2D(meadow,ground-parallax(7.)*margin);
  vec3 tint = mix(vec3(.38,.45,.72),vec3(1.),light.w);
  gl_FragColor = vec4(paint.rgb*tint,paint.a);
  #include <colorspace_fragment>
}`

export const plantsVertex = projection + moonWave + `
attribute vec3 root, baseTint, tipTint, petal, headTint;
attribute vec4 stalk;
uniform float bend, lag, lavender;
uniform vec4 light, accents;
uniform float gusts[${GUST_SAMPLES}];
varying vec3 tint;
void main(){
  float t = position.z, f = clamp(t,0.,1.);
  bool stem = petal.r < 0.;
  float curve = 2.*stalk.y-4.*stalk.z;
  vec3 p = position*stalk.x;
  if(stem) p.x = position.x*stalk.w*(1.-.76*t);
  p.x += t*(stalk.y+(t-1.)*curve);
  vec3 seed = fract(root*vec3(43.14, 21.73, 51.98));
  float delay = lag+.28*f;
  // The main front travels uphill. A slower swell changes the strength of
  // successive waves, while the tips flutter out of step with one another.
  float phase = phases.z;
  float front = 4.*phase - 1.06*root.x + .46*root.y - delay;
  float swell = .5+.5*sin(phase-.74*root.y+.61*root.x);
  float wind = (.112+.105*swell)*sin(front+.35*sin(2.*phase+root.y))
             + .054*sin(7.*phase - 3.16*root.x - 1.28*root.y - delay + .7*(seed.x-.5))
             + .024*sin(13.*phase - 6.30*root.x + 2.05*root.y - delay - lag + 3.2*(seed.y-.5));
  // Sample the musical gust by root and rotate the combined bend so
  // the flowers stay attached and the stalks don't stretch.
  float across = clamp(.5+root.x/root.y+.08*lag+.025*(root.y-6.),0.,1.);
  float sampleAt = across*${GUST_SAMPLES - 1}.;
  int i = min(int(sampleAt),${GUST_SAMPLES - 2});
  float wave = mix(gusts[i],gusts[i+1],sampleAt-float(i));
  float group = .5+.5*sin(4.2*root.x+2.7*root.y+1.5*sin(root.y));
  float cluster = lavender*accents.z*smoothstep(.16,.9,group);
  float gust = (.45+.83*movement.x)*wave + .65*cluster;
  float angle = wind*(.77+.39*seed.z) + gust*(.39+.25*wind)*(.83+.3*seed.z);
  angle *= bend*f;
  float c = cos(angle), s = sin(angle);
  p.xz = mat2(c,-s,s,c)*p.xz;
  p += root;
  vec3 paint = stem ? mix(baseTint,tipTint,f) : petal*headTint;
  tint = paint*mix(vec3(.23,.24,.47),vec3(1.),light.w);
  if(!stem && lavender > .5){
    // Preserve each petal's painted folds and pick out its lit edge on the
    // shared bass pulse. Varying the strength per plant keeps the swell organic.
    float edge = smoothstep(.02,.5,paint.b);
    tint += light.w*edge*accents.w*(.55+.45*seed.x)*vec3(.31,.09,.44);
    // Use the root so each flower catches the light as a single head.
    vec2 ground = projectPoint(root);
    float path = .65+.28*across+.14*clamp(1.-2.*ground.y,0.,1.);
    tint += light.w*edge*moonWave(path)*vec3(.24,.15,.34);
  }
  gl_Position = clipPoint(approach(projectPoint(p)+parallax(root.y),7.),p.y);
}`

export const plantsFragment = `
varying vec3 tint;
void main(){
  gl_FragColor = vec4(tint,1.);
  #include <colorspace_fragment>
}`

export const fireflyVertex = projection + `
uniform float pixels;
uniform vec2 weather;
uniform vec4 light;
attribute float radius;
varying float glow;
void main(){
  vec3 seed = fract(position.zxx*vec3(123.1,91.6,47.4));
  float t = phases.w;
  float a = (3.+floor(4.*seed.y))*t + seed.x*6.2831853;
  float b = 2.*t+seed.z*6.2831853;
  vec3 p = position;
  // Nearby lanterns lift off together, then drift apart. Keep their
  // spontaneous flights separate from the moonlit treble response.
  float group = floor(projectPoint(p).x*4.);
  float flight = smoothstep(.52,1.,sin(2.*t+group*1.57+.36*seed.x));
  float lift = weather.y*(.35+.65*seed.z);
  p.x += (.072+.055*seed.y)*sin(a+.64*sin(b))+.046*cos(b)+lift*.075*cos(a);
  p.z += .045*sin(a+b)+.024*cos(3.*a)+lift*.18+flight*(.11+.11*seed.z);
  // Two flights overlap as they rise from the slope and fan out.
  float flock = smoothstep(.05,.95,sin(3.*t+floor(group*.5)*2.6+.55*seed.y));
  p.z += movement.x*flock*(.44+.28*seed.z);
  p.x += movement.x*flock*.33*cos(a);
  // Through a build the lanterns draw into loose groups and lift. The drop lets them go.
  float home = (group+.5)*.25-.5;
  p.x += light.x*(.5+.3*seed.y)*clamp(home*p.y-p.x,-.9,.9);
  p.z += light.x*(.10+.22*seed.z);
  glow = .63+.34*light.x+.23*sin(2.*a)+.14*cos(3.*a+b)+lift*.5;
  gl_Position = clipPoint(approach(projectPoint(p)+parallax(p.y),7.),p.y);
  gl_PointSize = max(5.,pixels*radius*(6.8+1.4*glow));
}`

export const fireflyFragment = `
varying float glow;
void main(){
  vec2 q = gl_PointCoord-.5;
  float d = length(q);
  float core = 1.-smoothstep(.036,.085,d);
  float halo = exp(-11.*d)*(1.-smoothstep(.38,.5,d));
  vec3 amber = mix(vec3(1.,.20,.016),vec3(1.,.92,.55),core);
  gl_FragColor = vec4(amber,min(1.,(1.4*core+.82*halo)*glow));
  #include <colorspace_fragment>
}`
