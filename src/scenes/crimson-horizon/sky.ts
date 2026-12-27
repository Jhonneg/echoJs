import { solarNoise } from './solarShaders.ts'
import { CONSTELLATIONS, LINES_PER_FIGURE, STARS_PER_FIGURE, packConstellations } from './constellations.ts'

export const nightshade = `vec3 nightColor(vec3 ray) {
  float horizon = 1.0 - smoothstep(0.0, 0.65, ray.y);
  return mix(vec3(0.0052, 0.0044, 0.0144), vec3(0.016, 0.0103, 0.032), horizon);
}
vec3 atmosphericNight(vec3 ray, float density, float warmth) {
  float elevation = (ray.y - .015) / .18;
  float horizon = exp(-elevation * elevation);
  return nightColor(ray) + horizon * (vec3(.014, .003, .009) * density + vec3(.008, .003, .001) * warmth);
}`

export const sunVertex = `varying vec3 vLocal;
varying vec3 vWorld;
void main() { vLocal = position; vec4 world = modelMatrix * vec4(position, 1.0); vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world; }`
// The sky dithers its output (three.js's built-in dithering), so the dark gradient doesn't band.
// A single figure draws over four bass hits, then dissolves into the cloud layer.
export const figures = packConstellations()
export const skyFragment = solarNoise + `uniform float ignition;
uniform float dark; // a build dims the sky
uniform float phase;
uniform float atmosphereDensity;
uniform float atmosphereWarmth;
uniform float airAccent;
uniform float songPeak;
uniform int figureIndex;
uniform float figureAspect;
uniform vec4 constellationStars[${figures.starCount}];
uniform vec4 constellationLines[${figures.lineCount}];
uniform float constellationDrawn;
uniform float constellationLeaving;
uniform float constellationLevel;
uniform float constellationPulse;
uniform float detailDensity;
varying vec3 vLocal;
#include <common>
${nightshade}
#include <dithering_pars_fragment>
// Project each figure as a unit so a narrow screen keeps its proportions.
vec3 drawFigure(vec2 q, float px, int index, float reach, float fade, float pulse) {
  int first = index * ${STARS_PER_FIGURE};
  vec2 centre = constellationStars[first + 2].xy;
  // Reserve horizontal room for camera sway at the edges of the 42° view.
  float limit = max(0., .32*figureAspect-.145);
  // Fit figures over the floating corona into the upper sky. Leave the
  // silhouettes of the outer groups alone while they have room at the sides.
  float pivot = clamp(centre.x,-limit,limit);
  float aboveSun = 1. - smoothstep(.14,.24,abs(pivot));
  q.y = .31 + (q.y - mix(.31,.335,aboveSun)) / mix(1.,.54,aboveSun);
  q.x -= pivot;
  q.x = centre.x + q.x/min(1.,max(.45,figureAspect*1.95));
  if (abs(q.x-centre.x) > .17 || abs(q.y-centre.y) > .145) return vec3(0.);

  float light = 0., haze = 0., dust = 0., thread = 0.;
  for (int i = 0; i < ${STARS_PER_FIGURE}; i++) {
    vec4 star = constellationStars[first+i];
    float arrival = smoothstep(star.w-.3, star.w+.12, reach);
    vec2 d = q-star.xy;
    float r2 = dot(d,d);
    float radius = max(.65*px, .0011+.00145*star.z);
    float power = star.z * arrival * (.75+.45*pulse+.35*songPeak);
    light += power * exp(-r2/(radius*radius));
    haze += power * (.20*exp(-r2/.000026)+.035*exp(-r2/.00022));
    if (star.z > .9) {
      vec2 crossRay = abs(d)/max(px,.001);
      light += power*.24*exp(-min(crossRay.x,crossRay.y)*2.-length(crossRay)*.19);
    }
  }
  for (int i = 0; i < ${LINES_PER_FIGURE}; i++) {
    float progress = clamp(reach-float(i),0.,1.);
    if (progress <= 0.) break;
    vec4 ends = constellationLines[index * ${LINES_PER_FIGURE} + i];
    vec2 ab = ends.zw - ends.xy;
    float span = length(ab);
    vec2 axis = ab/span;
    vec2 d = q-ends.xy;
    float t = clamp(dot(d,axis)/span,0.,1.);
    float arch = 4.*t*(1.-t);
    float side = dot(d,vec2(-axis.y,axis.x)) - .055*span*arch;
    float edge = smoothstep(0.,.12,t) * (1.-smoothstep(progress-.12,progress,t));
    float ink = exp(-abs(side)/max(.00052,.45*px));
    thread = max(thread,edge*ink*(.52+.48*arch));
    // Grain positions stay anchored to the arc as the thread breaks apart.
    float lane = t*span*425.;
    float seed = hashSolar(vec2(floor(lane),float(first+i)));
    float drift = (seed-.5)*(.005+.033*fade);
    vec2 grain = vec2((fract(lane)-.5)/425.,side-drift);
    float pin = exp(-dot(grain,grain)/max(.00000055,.31*px*px));
    dust += edge * pin * seed * (.09+.42*fade);
  }
  vec3 rose = vec3(1.,.29,.43);
  return (1.-fade)*(vec3(1.,.72,.66)*light + rose*haze
    + vec3(1.,.42,.61)*(dust + thread*(.083+.035*pulse)*(1.-smoothstep(0.,.6,fade))));
}

void main() {
  vec3 ray = normalize(vLocal);
  vec2 coordinate = ray.xy * 95.0;
  vec2 cell = floor(coordinate);
  float pick = hashSolar(cell);
  vec2 jitter = vec2(hashSolar(cell+3.),hashSolar(cell-6.));
  vec2 offset = fract(coordinate) - .5 - .52*(jitter-.5);
  // Measure from the star in screen space. Sky rays bunch up towards the edges of the view, which
  // used to draw round stars there as ovals.
  vec2 across = dFdx(coordinate), down = dFdy(coordinate);
  vec2 pixels = vec2(offset.x*down.y-offset.y*down.x, offset.y*across.x-offset.x*across.y)
    / max(1e-6, across.x*down.y-across.y*down.x);
  float pitch = max(1e-6, abs(dFdy(ray.y/max(.05,-ray.z))));
  float radius = max(.8, mix(.0015,.00092,jitter.x)/pitch);
  float speck = exp(-dot(pixels,pixels)/(radius*radius));
  float band = smoothstep(-.02, .04, ray.y) * (1.0 - smoothstep(.29, .4, ray.y));
  float starLevel = .026 + airAccent * 2.5 + songPeak * .6;
  vec3 stars = vec3(.82,.41,.59)*speck*step(1.-detailDensity,pick)*starLevel*band;
  float pixel = length(fwidth(ray.xy))*.7071;
  vec3 figures = vec3(0.);
  if (constellationLevel > 0. && ray.y > .14) {
    figures = drawFigure(ray.xy,pixel,figureIndex,constellationDrawn,0.,constellationPulse);
    if (constellationLeaving > 0.) {
      int previous = figureIndex == 0 ? ${CONSTELLATIONS.length - 1} : figureIndex-1;
      figures += drawFigure(ray.xy,pixel,previous,${LINES_PER_FIGURE}.0,1.-constellationLeaving,0.);
    }
  }
  // Soft wind-swept vapour along the horizon leaves the upper sky clear.
  vec2 wind = vec2(cos(phase),sin(phase));
  vec2 uv = vec2(ray.x*3.6, ray.y*17.-1.3*abs(ray.x));
  float veil = field(uv+.42*wind);
  float wisp = field(uv*vec2(1.6,2.3)+1.7*veil+.36*wind.yx);
  float horizon = 1.-smoothstep(.035,.37,ray.y);
  float spill = exp(-4.*abs(ray.x)) * horizon;
  // Backlit edges move across a slower bank of cloud.
  float cloud = smoothstep(.32,.72,.55*veil+.45*wisp);
  float streak = noiseSolar(uv*vec2(2.7,5.2)+vec2(.9*wind.x,3.1*veil+.55*wind.y));
  float fringe = smoothstep(.4,.78,wisp+.19*(streak-.5))*(1.-smoothstep(.48,.68,veil));
  vec3 night = atmosphericNight(ray, atmosphereDensity, atmosphereWarmth);
  night *= mix(vec3(.63,.45,.84),vec3(1.,.62,.95),ignition);
  night += vec3(.042,.001,.009)*horizon*(.18+.82*cloud);
  night += vec3(.35,.008,.038)*spill*(.15+.85*ignition)*(.23+cloud);
  night += vec3(.09,.002,.02)*ignition*horizon*cloud;
  night += vec3(.21,.009,.038)*fringe*horizon*(.14+.86*ignition);
  float visibility = 1.-.78*smoothstep(.35,.94,cloud);
  gl_FragColor = vec4(night*(1.-.5*dark) + visibility*(stars + figures*constellationLevel), 1.0);
  #include <colorspace_fragment>
  #include <dithering_fragment>
}`
