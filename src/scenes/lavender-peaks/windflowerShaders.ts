import { GUST_SAMPLES } from './windflowerResponse.ts'

// The fixed Blender camera allows the fine, painted details to be sampled
// in camera space. The terrain and stems still have true depth.
const projection = `
uniform vec4 frame;
uniform vec2 breeze;
uniform vec2 look;
#define phase breeze.x
// At five metres, move at most 0.8% of the view horizontally and 0.5% vertically.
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

export const skyFragment = noise + `
varying vec2 coord;
uniform vec2 breeze;
uniform vec4 moon, light;

float turbulence(vec2 p){
  float sum = 0., amplitude = .52;
  for(int i=0; i<6; i++){
    sum += amplitude*noise2(p);
    p = mat2(1.63,1.24,-1.24,1.63)*p+17.4;
    amplitude *= .5;
  }
  return sum;
}

// Project the markings onto a sphere so the craters narrow at the limb.
vec3 moonSurface(vec2 q, float radius){
  float z = sqrt(max(0.,1.-radius*radius));
  vec2 uv = q/(.65+.35*z);
  float dust = turbulence(uv*5.);
  float maria = turbulence(uv*2.3+vec2(3.1,7.4)+.43*dust);
  float shade = smoothstep(.44,.64,maria+.05*q.y);
  vec3 color = mix(vec3(.91,.89,.99),vec3(.63,.65,.83),shade);
  for(int i=0; i<2; i++){
    vec2 cell = uv*(3.+float(i*i)*6.);
    vec2 id = floor(cell);
    vec2 center = .2+.6*vec2(hash(id),hash(id+4.3));
    float r = length(fract(cell)-center)/(.075+.22*hash(id+2.7));
    color += (.066*exp(-22.*(r-1.)*(r-1.))-.065*(1.-smoothstep(.55,1.,r)));
  }
  vec2 ray = uv-vec2(.12,-.69);
  float rays = noise2(normalize(ray+vec2(.0001))*25.);
  color += (.14*rays+.17)*exp(-3.5*length(ray))+.15*(dust-.5)+.09*(1.-z);
  return color;
}

vec3 skyColor(vec2 p, float radius, float aa){
  // Two sloping banks slide apart along their ragged edges. The opening
  // stays exactly zero during a build, even at maximum backlight.
  float opening = light.y;
  float charge = max(light.x, opening);
  vec2 drift = vec2(.014*sin(breeze.x), .005*cos(breeze.x));
  vec2 bank = vec2(p.x, p.y-.35*p.x-.06*sin(6.*p.x)*opening);
  vec2 uv = (bank-drift)*vec2(5.,10.);
  float shape = turbulence(uv);
  float billows = turbulence(uv*2.1+vec2(1.6,2.3)*shape);
  float seam = bank.y+.18*(shape-.5)+.085*(billows-.5);
  float edge = abs(seam)+.83*p.x*p.x+.068*(billows-.5);
  float gap = .215*opening;
  // Pull the lower cloud bank up over the saddle, leaving a clear disc.
  edge = max(edge,-p.y+.06*(shape-.5)+.076*opening);
  edge = mix(min(edge,.18),edge,smoothstep(1.,1.4,radius));
  float distanceToEdge = abs(edge-gap);
  float focus = exp(-2.8*length(p*vec2(.72,1.2)));
  float rim = exp(-distanceToEdge*48.)+.46*exp(-distanceToEdge*12.);
  float depth = .58*shape+.42*billows;
  float folds = smoothstep(.38,.55,depth)-smoothstep(.55,.66,depth);
  vec3 cloud = mix(vec3(.045,.055,.14),vec3(.19,.19,.39),smoothstep(.24,.8,depth));
  cloud += vec3(.052,.042,.11)*folds*focus;
  cloud += vec3(.22,.16,.33)*focus*(.42+.44*charge);
  cloud += mix(vec3(.092,.07,.17),vec3(.79,.74,1.),charge)*rim*focus*(.58+billows);
  cloud += vec3(.11,.1,.21)*(1.-smoothstep(.59,.78,coord.y));
  if(opening <= .001) return cloud;

  vec3 sky = mix(vec3(.044,.064,.17),vec3(.26,.29,.55),focus);
  vec2 star = p*122.;
  vec2 offset = .2+.6*vec2(hash(floor(star)+.2),hash(floor(star)+.8));
  sky += .46*step(.96,hash(floor(star)))*(1.-smoothstep(.01,.15,length(fract(star)-offset)));
  sky += vec3(.32,.31,.42)*exp(-max(0.,radius-1.)*2.6);
  if(radius < 1.+aa) sky = mix(moonSurface(p*moon.w,radius),sky,smoothstep(1.-aa,1.+aa,radius));
  return mix(cloud,sky,smoothstep(-.009,.009,gap-edge)*smoothstep(.01,.16,opening));
}

void main(){
  vec2 p = (coord-moon.xy)*vec2(16./9.,1.);
  float radius = length(p)*moon.w;
  float aa = max(.002, .65*fwidth(radius));
  vec3 color = vec3(.12,.13,.27);
  if(coord.y>.54) color = skyColor(p,radius,aa);
  gl_FragColor = vec4(pow(max(color,vec3(0.)),vec3(2.2)),1.);
  #include <colorspace_fragment>
}`

export const valleyVertex = projection + `
varying vec2 coord;
varying vec3 world;
void main(){
  world = position;
  coord = projectPoint(position);
  // All ranges share one painting. Move them together to keep its seams closed.
  gl_Position = clipPoint(coord + parallax(32.), position.y);
}`

export const valleyFragment = noise + `
uniform vec4 light;
uniform sampler2D valley;
uniform vec2 breeze;
uniform vec2 weather;
#define phase breeze.x
varying vec2 coord;
varying vec3 world;
float wisps(vec2 p){
  float mainBank = noise2(p);
  return .64*mainBank + .36*noise2(p*2.72+mainBank);
}
void main(){
  vec4 paint = texture2D(valley,coord);
  if(paint.a < .01) discard;
  vec2 p = coord*vec2(16.,38.) + world.yz*vec2(.063,.16);
  float lift = weather.x * (1.-smoothstep(55.,95.,world.y));
  p.y -= .95*lift;
  // Fade between staggered currents just as the Blender mist does.
  float t = phase / 6.2831853;
  float cloud = mix(wisps(p-vec2(1.23*t,0.)),
                    wisps(p-vec2(1.23*fract(t+.5),0.)),breeze.y);
  float fog = max(0.,cloud-.43+.20*lift)*(.24+.28*lift)*(1.-smoothstep(80.,100.,world.y));
  // The baked paint supplies the snow and atmospheric depth. Relight
  // its values in indigo, keeping the lower wooded ridges dark.
  float value = dot(paint.rgb,vec3(.49,.38,.13));
  float snow = smoothstep(.47,.79,value);
  float haze = smoothstep(.08,.54,value);
  vec3 color = mix(vec3(.006,.009,.04),vec3(.073,.065,.235),haze);
  color += vec3(.075,.063,.16)*snow;
  float pool = exp(-6.*abs(coord.x-.363));
  color += vec3(.115,.08,.16)*pool*haze*light.x;
  color += light.z*(vec3(.215,.183,.41)*haze*(.54+.46*pool)+vec3(.42,.41,.44)*snow);
  vec3 vapor = vec3(.15,.122,.39)+vec3(.32,.28,.51)*light.z;
  gl_FragColor = vec4(mix(color,vapor,fog), paint.a);
  #include <colorspace_fragment>
}`

export const meadowFragment = projection + `
uniform sampler2D meadow;
uniform vec4 light;
varying vec2 coord;
void main(){
  vec2 margin = smoothstep(vec2(0.),vec2(.06),min(coord,1.-coord));
  vec4 paint = texture2D(meadow,coord-parallax(7.)*margin);
  vec3 tint = mix(vec3(.14,.16,.36),vec3(.46,.53,.84),light.w);
  gl_FragColor = vec4(paint.rgb*tint,paint.a);
  #include <colorspace_fragment>
}`

export const plantsVertex = projection + `
attribute vec3 root, baseTint, tipTint, petal;
attribute vec4 stalk;
uniform float bend, lag;
uniform vec4 light;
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
  float wind = .098*sin(2.*phase - 1.55*root.x + .48*root.y - delay)
             + .050*sin(3.*phase - 3.16*root.x - 1.28*root.y - delay + .7*(seed.x-.5))
             + .022*sin(5.*phase - 6.30*root.x + 2.05*root.y - delay - lag + 3.2*(seed.y-.5));
  p.xz += vec2(p.z,-p.x)*wind*bend*f*(.77+.39*seed.z);
  // Sample by root so the flowers follow their stems. Rotate the existing
  // breeze pose to avoid stretching the stems when a strong wave passes.
  float across = clamp(.5+root.x/root.y+.08*lag+.025*(root.y-6.),0.,1.);
  float sampleAt = across*${GUST_SAMPLES - 1}.;
  int i = min(int(sampleAt),${GUST_SAMPLES - 2});
  float gust = mix(gusts[i],gusts[i+1],sampleAt-float(i));
  if(gust > .0001){
    float angle = gust*(.39+.25*wind)*bend*f*(.83+.3*seed.z);
    float c = cos(angle), s = sin(angle);
    p.xz = mat2(c,-s,s,c)*p.xz;
  }
  p += root;
  tint = stem ? mix(baseTint,tipTint,f) : petal*(.74+.46*seed.z);
  // Separate cool grass, lavender petals and the warm heads of oats.
  float violet = smoothstep(.01,.17,tint.b-tint.g);
  vec3 cool = vec3(.105,.15,.34);
  vec3 flower = vec3(.4,.26,.69);
  vec3 silver = vec3(.51,.73,1.18);
  float rim = smoothstep(.38,1.,f)*(.37+.63*smoothstep(4.7,7.,root.y));
  tint *= mix(cool,flower,violet)+light.w*rim*silver;
  if(!stem && violet<.1) tint += vec3(.16,.085,.022);
  gl_Position = clipPoint(projectPoint(p)+parallax(root.y),p.y);
}`

export const plantsFragment = `
varying vec3 tint;
void main(){
  gl_FragColor = vec4(tint,1.);
  #include <colorspace_fragment>
}`

export const pollenVertex = projection + `
uniform float pixels;
uniform vec2 weather;
void main(){
  vec3 seed = fract(position.zxx*vec3(123.1,91.6,47.4));
  float a = phase + seed.x*6.2831853;
  vec3 p = position;
  p.x += (.10+.15*seed.y)*sin(a)+.014*sin(3.*a);
  p.z += (.039+.074*seed.z)*sin(a-.64)+.023*cos(3.*a);
  float lift = weather.y*(.35+.65*seed.z);
  p.z += lift*(.23+.07*sin(a));
  p.x += lift*.09*cos(a);
  gl_Position = clipPoint(projectPoint(p)+parallax(p.y),p.y);
  gl_PointSize = max(1.,pixels*(2.+(2.1+1.55*cos(a))*(.75+seed.y)+6.*lift));
}`

export const pollenFragment = `
uniform float ambientPollen;
uniform vec2 weather;
void main(){
  float d = length(gl_PointCoord-.5);
  float a = .8*(1.-smoothstep(.045,.17,d))+.35*(1.-smoothstep(.05,.5,d));
  float visibility = max(ambientPollen,smoothstep(0.,.35,weather.y));
  gl_FragColor = vec4(1.,.48+.24*weather.y,.09+.12*weather.y,a*visibility);
  #include <colorspace_fragment>
}`
