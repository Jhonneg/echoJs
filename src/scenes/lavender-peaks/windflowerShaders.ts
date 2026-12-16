import { CORONA_SETTINGS, coronaFragment, SUN_CENTER_GLSL, SUN_SHAPE } from './corona.ts'
import { skyIllumination } from './illumination.ts'

// The fixed Blender camera allows the fine, painted details to be sampled
// in camera space. The terrain and stems still have true depth.
const projection = `
uniform vec4 frame;
uniform vec2 breeze;
#define phase breeze.x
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
  gl_Position = clipPoint(coord, position.y);
}`

export const valleyFragment = `
uniform sampler2D valley;
uniform vec2 breeze;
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
  // Fade between staggered currents just as the Blender mist does.
  float t = phase / 6.2831853;
  float cloud = mix(wisps(p-vec2(1.23*t,0.)),
                    wisps(p-vec2(1.23*fract(t+.5),0.)),breeze.y);
  float fog = max(0.,cloud-.43)*.51*(1.-smoothstep(80.,100.,world.y));
  gl_FragColor = vec4(mix(paint.rgb,vec3(.90,.59,.66),fog), paint.a);
  #include <colorspace_fragment>
}`

export const meadowFragment = `
uniform sampler2D meadow;
varying vec2 coord;
void main(){
  gl_FragColor = texture2D(meadow,coord);
  #include <colorspace_fragment>
}`

export const plantsVertex = projection + `
attribute vec3 root, baseTint, tipTint, petal;
attribute vec4 stalk;
uniform float bend, lag;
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
  p += root;
  tint = stem ? mix(baseTint,tipTint,f) : petal*(.74+.46*seed.z);
  gl_Position = clipPoint(projectPoint(p),p.y);
}`

export const plantsFragment = `
varying vec3 tint;
void main(){
  gl_FragColor = vec4(tint,1.);
  #include <colorspace_fragment>
}`

export const pollenVertex = projection + `
uniform float pixels;
void main(){
  vec3 seed = fract(position.zxx*vec3(123.1,91.6,47.4));
  float a = phase + seed.x*6.2831853;
  vec3 p = position;
  p.x += (.10+.15*seed.y)*sin(a)+.014*sin(3.*a);
  p.z += (.039+.074*seed.z)*sin(a-.64)+.023*cos(3.*a);
  gl_Position = clipPoint(projectPoint(p),p.y);
  gl_PointSize = max(1.,pixels*(1.+.79*cos(a))*(.75+seed.y));
}`

export const pollenFragment = `
void main(){
  float a = 1.-smoothstep(.13,.5,length(gl_PointCoord-.5));
  gl_FragColor = vec4(1.,.66,.29,a);
  #include <colorspace_fragment>
}`
