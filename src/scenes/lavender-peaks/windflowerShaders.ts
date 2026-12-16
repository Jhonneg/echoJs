import { CORONA_SETTINGS, coronaFragment, SUN_CENTER_GLSL, SUN_SHAPE } from './corona.ts'
import { skyIllumination } from './illumination.ts'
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

export const skyFragment = `
varying vec2 coord;
uniform sampler2D sky;
uniform vec2 breeze;
uniform float sunPulse;
${coronaFragment}
${skyIllumination}
void main(){
  vec2 p = (coord-.5)*vec2(200.,112.5);
  float high = smoothstep(14.,35.,p.y);
  float wave = breeze.x - .043*p.x + .071*p.y;
  vec2 drift = vec2(.00915*sin(wave),.00471*cos(wave));
  vec3 color = texture2D(sky, coord-high*drift).rgb;
  // Convert the dawn camera's disc radius (4.5% of frame height) into
  // the original corona's units. The sun stays behind all seven ranges.
  vec2 sunOffset = (coord-vec2(.375,.626))*vec2(16./9.,1.)*(${CORONA_SETTINGS.sunRadius}/.045);
  float sunDistance = length(sunOffset);
  float pulsedSunDistance = sunDistance / (1.0 + sunPulse * 0.24);
  float aa = max(fwidth(sunDistance), .006);
  float disc = 1. - smoothstep(coronaSunRadius-aa, coronaSunRadius+aa, pulsedSunDistance);
  float haze = exp(-pow(pulsedSunDistance / ${SUN_SHAPE.haze}, 2.0));
  vec3 ivory = mix(vec3(1.,.76,.41), vec3(1.,.84,.47), 1.-smoothstep(0.,coronaSunRadius,pulsedSunDistance));
  color = mix(color, ivory, disc);
  color = mix(color, vec3(1.,.96,.84), sunPulse*(.34*disc+.16*haze));
  color = applyCorona(color, sunOffset, sunDistance, aa);
  color = mix(color, vec3(1.,.84,.76), coronaLight*coronaSkyMask(sunOffset+${SUN_CENTER_GLSL})*.16);
  gl_FragColor = vec4(color,1.);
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

export const valleyFragment = `
uniform sampler2D valley;
uniform vec2 breeze;
uniform vec2 weather;
#define phase breeze.x
varying vec2 coord;
varying vec3 world;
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
  float fog = max(0.,cloud-.43+.20*lift)*(.51+.32*lift)*(1.-smoothstep(80.,100.,world.y));
  gl_FragColor = vec4(mix(paint.rgb,vec3(.90,.59,.66),fog), paint.a);
  #include <colorspace_fragment>
}`

export const meadowFragment = projection + `
uniform sampler2D meadow;
varying vec2 coord;
void main(){
  vec2 margin = smoothstep(vec2(0.),vec2(.06),min(coord,1.-coord));
  gl_FragColor = texture2D(meadow,coord-parallax(7.)*margin);
  #include <colorspace_fragment>
}`

export const plantsVertex = projection + `
attribute vec3 root, baseTint, tipTint, petal;
attribute vec4 stalk;
uniform float bend, lag;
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
  gl_PointSize = max(1.,pixels*((1.+.79*cos(a))*(.75+seed.y)+4.6*lift));
}`

export const pollenFragment = `
uniform float ambientPollen;
uniform vec2 weather;
void main(){
  float a = 1.-smoothstep(.13,.5,length(gl_PointCoord-.5));
  float visibility = max(ambientPollen,smoothstep(0.,.35,weather.y));
  gl_FragColor = vec4(1.,.66+.32*weather.y,.29+.49*weather.y,a*visibility);
  #include <colorspace_fragment>
}`
