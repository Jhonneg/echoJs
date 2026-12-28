import { KICKS, projection } from './frame'
import { SLOPE } from './meadowGeometry'

// What the music does at one spot of the slope. The painted slope and the plants on it both ask here, so they change together.
// u is the place across the painting, below how far under the slope's far edge (in frame heights) and far the depth on a log scale.
const field = `
uniform float pixels;
uniform vec4 clock, air, light, gust;
uniform vec2 kicks[${KICKS}];
float slopeEdge(float u){ return .2435 + .089*u + .062*u*u; }
float farness(float y){ return clamp(log(y/3.)/2.539, 0., 1.); }
float raggedness(float u, float below){ return .6*sin(23.*u + 3.*sin(31.*below)) + .4*sin(61.*u - 47.*below); }
// 0 at the near right, 1 at the far left: the wind's way across the field.
float windPath(float u, float far, float ragged){ return clamp(.62*(1.-u) + .42*far + .035*ragged + .04, 0., 1.1); }

// x: bend to the left, y: the pale side of the leaves turning up. A crest that crosses the slope in about a second and a half.
vec2 kickWind(float path, float near){
  float bend = 0., pale = 0.;
  for (int i = 0; i < ${KICKS}; i++) {
    float age = kicks[i].x;
    if (age < 0. || age > 2.2) continue;
    float q = age - 1.16*path - .17, power = kicks[i].y*(1. - smoothstep(1.7, 2.2, age));
    float crest = exp(-pow(q/(q < 0. ? .13 : .27), 2.))*smoothstep(0., .08, age);
    bend += power*(crest - .16*near*exp(-pow((q - .66)/.24, 2.)));
    pale += power*crest;
  }
  return vec2(bend/(1. + .5*abs(bend)), 1. - exp(-1.3*pale));
}
// The wind itself: broad, uneven bands that roll over the slope one after another, 0-1. Louder music makes them stronger.
float rolling(float path, float ragged){
  float a = sin(9.5*path + .9*ragged - 1.35*clock.x), b = sin(15.5*path - 1.3*ragged - 1.90*clock.x + 1.7), c = .55 + .45*sin(3.1*path - .31*clock.x);
  float wave = .62*a + .38*b;
  return air.z*c*smoothstep(.05, .95, wave);
}
// The drop's front and the long push behind it, then the smaller gust. 0-1.
float gustWind(float path){
  float big = gust.x < 0. ? 0. : gust.y*smoothstep(.5*path - .02, .5*path + .24, gust.x);
  float small = gust.w < 0. ? 0. : .72*smoothstep(.6*path - .02, .6*path + .4, gust.w)*(1. - smoothstep(1.1, 4.2, gust.w));
  return big + small*(1. - big);
}
// Leaves turned by the wind, in the study's linear colour.
const vec3 SHEEN = vec3(.922, .686, .871);
const vec3 CURTAIN = vec3(.985, .87, .90);
`

export const slopeVertex = `
${projection}
varying vec2 point, image;
void main(){
  image = position.xy + .5;
  point = vec2(${SLOPE[0]}, ${SLOPE[1].toFixed(5)}) + image*vec2(${SLOPE[2]}, ${SLOPE[3].toFixed(6)});
  gl_Position = clipPoint(point, 12.);
}`

export const slopeFragment = `
uniform sampler2D slope;
uniform vec4 frame;
${field}
varying vec2 point, image;
void main(){
  float below = slopeEdge(point.x) + .030 - point.y, y = 1./(.026 + max(below - .02, 0.)/1.9), far = farness(y), x = (point.x - .5)*y;
  float ragged = raggedness(point.x, below), path = windPath(point.x, far, ragged), push = gustWind(path);
  vec2 kick = kickWind(path, 0.);
  float roll = rolling(path, ragged)*(1. - .6*push);
  // The painted flowers sway too: a warp of a pixel or two, less at the far edge and none where the ground shows in front.
  float sway = .5*sin(1.15*x + .55*y - 1.9*clock.x + 1.2*sin(.35*y)) + .3*sin(3.1*x - 2.*y - 4.*clock.x);
  float amount = smoothstep(.03, .09, below)*(1. - smoothstep(.17, .30, below));
  vec4 color = texture2D(slope, image + vec2((.0011*sway*(1. - .85*gust.z) + .0036*(kick.x*.9 + .7*roll + push) - .001*gust.z)*amount, 0.));
  float purple = smoothstep(.02, .20, color.b - color.g), bright = smoothstep(.10, .55, color.r);
  color.rgb *= mix(vec3(1.), CURTAIN, light.y*purple);
  color.rgb = mix(color.rgb, SHEEN, (.30*kick.y*(1. - .4*gust.y) + .24*roll + .10*push)*(.35 + .65*bright));
  gl_FragColor = color;
  #include <colorspace_fragment>
}`

export const plantsVertex = `
${projection}
${field}
attribute vec4 place, scale, lift, takes;
attribute vec3 paint;
attribute float thin;
varying vec3 color;
float stemWidth(float y){ return y < 3. ? mix(.0040, .0030, clamp((y - 1.8)/1.2, 0., 1.)) : y < 5. ? .0030 : mix(.0030, .0062, min((y - 5.)/12., 1.)); }
void main(){
  vec3 root = place.xyz*16., p = position*1.1;
  float h = place.w*2., X = root.x, Y = root.y, f = clamp(p.z, 0., 1.);
  float seed = fract(sin(dot(root.xy, vec2(12.9898, 78.233)))*43758.5453), other = fract(seed*57.31 + X);
  float u = .5 + X/Y, below = slopeEdge(u) + .030 - (.5 + (root.z + .9*h)/Y*(16./9.)), far = farness(Y), ragged = raggedness(u, below) + .8*(seed - .5);
  float path = windPath(u, far, ragged), push = gustWind(path), hold = gust.z;
  // Near flowers cover much of the picture, so they move more calmly.
  float steady = .45 + .55*smoothstep(3., 8., Y);
  vec2 kick = kickWind(path, smoothstep(3.5, 6., Y));
  float breeze = (.09 + .08*air.z)*sin(1.15*X + .55*Y - 1.9*clock.x + 1.2*sin(.35*Y)) + .05*steady*sin(3.1*X - 2.*Y - 4.*clock.x + 6.*other);
  float roll = rolling(path, ragged)*(1. - .6*push);
  float ripple = .86 + .14*steady*sin(1.3*X + .5*Y - 3.*clock.x);
  float angle = breeze*(1. - .85*hold)*(1. - .35*push) - .52*(.50 + .50*steady)*push*ripple - (.42*kick.x + .26*roll)*(.62 + .38*steady)*(1. - .55*push)*(1. - .7*hold) + .17*hold*(.8 + .4*other);
  angle = (angle + (scale.a - .5)*4.8)*f*(.62 + .38*f); angle = 1.05*tanh(angle/1.05);
  float back = (lift.a - .5)*4.8*f*(.62 + .38*f), rise = p.z*h, up = rise*cos(back);
  // Keep thin stems at least about a pixel wide, whatever the window's size, so that they never crawl.
  float across = thin > .5 ? sign(p.x)*max(abs(p.x)*2.5*stemWidth(Y), .58*Y/(960.*pixels*frame.y)) : p.x*h;
  vec3 spot = vec3(X + across*cos(angle) + up*sin(angle), Y + p.y*h + rise*sin(back), root.z - across*sin(angle) + up*cos(angle));
  gl_Position = clipPoint(projectPoint(spot), spot.y);

  color = clamp(paint*paint*scale.rgb*2. + lift.rgb*1.25 - .25, 0., 1.);
  color *= mix(vec3(1.), CURTAIN, light.y*takes.a);
  color = mix(color, SHEEN, ((.36*kick.y*(1. - .4*gust.y) + .26*roll)*steady + .13*push)*takes.b);
}`

export const plantsFragment = `
varying vec3 color;
void main(){
  gl_FragColor = vec4(color, 1.);
  #include <colorspace_fragment>
}`
