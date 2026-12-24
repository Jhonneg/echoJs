import { WAVE_FADE } from './valley.ts'
import { SONG_SHAPE } from './songShape.ts'
export const nightshade = `vec3 nightColor(vec3 ray) {
  float horizon = 1.0 - smoothstep(0.0, 0.65, ray.y);
  return mix(vec3(0.0052, 0.0044, 0.0144), vec3(0.016, 0.0103, 0.032), horizon);
}
vec3 atmosphericNight(vec3 ray, float density, float warmth) {
  float elevation = (ray.y - .015) / .18;
  float horizon = exp(-elevation * elevation);
  return nightColor(ray) + horizon * (vec3(.014, .003, .009) * density + vec3(.008, .003, .001) * warmth);
}`
// Shared by the vertex cut and the luminous seams. All harmonics of the
// wrapped valley phase are integral, so adjacent terrain chunks agree.
const channels = `
float veinDistanceAt(float x, float z) {
  float bend = sin(3.*z + .65*x) + .38*sin(7.*z - 1.3*x);
  float bed = x + .52*bend + .09*sin(14.*z + 2.*x);
  float forks = 1.25 + 1.15*sin(2.*z + .45*bend);
  float tributary = abs(bed + .44*sin(5.*z + x)) - forks;
  return min(abs(bed),abs(tributary));
}
float stoneRidge(float x, float z) {
  return sin(3.1*x + sin(3.*z) + .42*sin(7.*z + 2.*x));
}
float floorExtent(float x, float ahead) {
  return (1.-smoothstep(4.,6.,abs(x))) * (1.-smoothstep(24.,44.,ahead));
}`
// Rock layers for the near slopes. The valley phase wraps every 78.5 units, so the noise repeats
// after a whole number of cells per turn and stays continuous across terrain chunks.
const rock = `
float rockHash(vec2 p, float turn) {
  p.y = mod(p.y, turn);
  vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x+q.y)*q.z);
}
float rockNoise(vec2 p, float turn) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(rockHash(i,turn),rockHash(i+vec2(1.,0.),turn),f.x),
             mix(rockHash(i+vec2(0.,1.),turn),rockHash(i+1.,turn),f.x),f.y);
}
// One set of beds: each has its own tone, a dark crack at its foot and a thin lit lip.
float rockBeds(float layer, float seed) {
  float index = floor(layer), height = fract(layer), blur = max(fwidth(layer), .001);
  float tone = rockHash(vec2(index,seed), 64.) - .5;
  float crack = 1. - smoothstep(.0, .16+blur, height);
  float lip = smoothstep(.68, .9, height) * (1.-smoothstep(1.-blur, 1., height));
  // Beds thinner than a few pixels settle to their average instead of shimmering.
  return (.7*tone - .7*crack + .55*lip) * (1.-smoothstep(.2,.55,blur));
}
// Light on the rock, about 1 on average. Beds dip across the valley and vary in thickness, and
// show on steep faces only: on a flat top they would draw rings like a contour map.
float rockLight(vec3 world, float z, float steep) {
  float along = z / 6.2831853;
  float broad = rockNoise(vec2(.16*world.x, 14.*along), 14.);
  float chip = rockNoise(vec2(1.3*world.x + .8*world.y, 96.*along), 96.);
  float grain = rockNoise(vec2(3.7*world.x + 2.9*world.y, 330.*along), 330.);
  float bed = world.y + .22*world.x + 2.6*broad + .3*chip;
  bed += .55*sin(1.7*bed) + .2*sin(4.1*bed+1.3);
  float beds = rockBeds(.62*bed, 7.) + .5*rockBeds(1.9*bed + .25*chip, 23.);
  // Worn gullies cut down through the beds.
  float gully = smoothstep(.5, .85, rockNoise(vec2(.5*world.x, 60.*along), 60.));
  float fine = 1.-smoothstep(.25, .8, fwidth(3.7*world.x + 2.9*world.y));
  return max(.2, 1. + steep*(beds*(1.-.55*gully) - .22*gully) + .3*(chip-.5) + .4*fine*(grain-.5));
}`
export const terrainVertex = `attribute vec4 terrainFeatures;
attribute float terrainFold;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vFeatures;
varying float vFold;
uniform float valleyOrigin;
varying vec2 vGround;
uniform float contourOrigin;
varying float vContourCoordinate;
uniform vec3 sunPosition;
${channels}
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  // Ease the moving floor into a shallow saddle before it reaches the sun.
  // Use camera-relative depth so the pass survives every chunk rebase.
  float ahead = cameraPosition.z - world.z;
  float lateral = abs(world.x - sunPosition.x);
  vGround = vec2(position.z, position.z * .08 + valleyOrigin);
  // Blender V04 cross section. Carve the bed and raise rounded shelves
  // before the pass takes over. Audio only changes the light in the cut.
  float extent = floorExtent(world.x, ahead);
  if (extent > 0.) {
    float z = vGround.y;
    float d = veinDistanceAt(world.x - 1.2*sin(z), z);
    float cut = 1. - smoothstep(.015,.76,d);
    float lip = exp(-9.*(d-.78)*(d-.78));
    float bench = smoothstep(-.45,.75,stoneRidge(world.x,z));
    float shelf = smoothstep(1.6,4.3,lateral) * (.24*bench-.08);
    // At grazing angles a full-depth channel would hide the light behind
    // its own lip on the coarser runtime grid. Ease into surface shading.
    float relief = mix(.66,.10,smoothstep(7.,21.,ahead));
    world.y += extent * (relief*(-.29*cut + .085*lip + shelf) - .3*(world.y-.4));
  }
  float opening = smoothstep(32., 64., ahead) * (1. - smoothstep(12., 21., lateral));
  // Roll the far side under the largest bass pulse (radius 11.04 at depth 88).
  float saddle = .02 * lateral * lateral - 9. * smoothstep(64., 92., ahead);
  world.y = mix(world.y, saddle, opening);
  // A fully fogged peak can still occlude the clouds when a new chunk
  // arrives. Sink the far edge below the pass before the 112-unit load limit.
  world.y = mix(world.y, -12., smoothstep(90., 108., ahead));
  vWorld = world.xyz;
  vec3 passNormal = vec3(-.04 * (world.x - sunPosition.x), 1., 0.);
  vNormal = normalize(mix(mat3(modelMatrix) * normal, normalize(passNormal), opening));
  vContourCoordinate = position.x * .065 + position.z * .045 + contourOrigin;
  vFeatures = terrainFeatures;
  vFold = terrainFold;
  gl_Position = projectionMatrix * viewMatrix * world;
}`
export const terrainFragment = `#define BASE_SWELL 0.6
#define RIM_POWER 10.0
#define RIM_REST 0.6
#define RIM_ACTIVE 0.3
#define FLOOR_VALUE 0.36
#define MOUNTAIN_VALUE 0.32
#define NEAR_LAYER_VALUE 0.64
#define NEAR_LIGHT_VALUE 0.58
#define FLOOR_LINE_SIDE 0.35
#define FLOOR_LINE_PIXELS 1.5
#define FLOOR_RIM_REST 0.3
#define FLOOR_RIM_ACTIVE 0.15
#define RIM_BUILD ${SONG_SHAPE.rimLift.toFixed(2)}
#define FLOOR_RIM_BUILD ${SONG_SHAPE.floorRimLift.toFixed(2)}
uniform float songRim;
uniform float ignition;
uniform float heldLight;
uniform float afterglow;
uniform float front;
uniform float atmosphereDensity;
uniform float atmosphereWarmth;
uniform float presenceAccent;
uniform vec4 valleyWaves[4];
uniform float valleyGlow;
uniform float baseSwell;
varying vec2 vGround;
uniform vec3 sunPosition;
uniform float activity;
uniform float musicWeight;
uniform float contourLight;
uniform float contourStreak;
uniform float contourProgress;
uniform float musicHaze;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vFeatures;
varying float vFold;
varying float vContourCoordinate;
${nightshade}
${channels}
${rock}
float ridgeLine(float value) {
  float width = max(fwidth(value) * 0.65, 0.00005);
  return 1.0 - smoothstep(width, width * 2.0, abs(value));
}
void main() {
  vec3 normal = normalize(vNormal);
  vec3 ray = normalize(vWorld - cameraPosition);
  float depth = distance(cameraPosition, vWorld);
  float facing = dot(normal, normalize(sunPosition - vWorld));
  // Keep the dark floor shading and let light roll continuously over the banks.
  float floorLight = floor(clamp(facing, 0.0, 0.999) * 3.0) / 2.0;
  float directional = mix(floorLight, smoothstep(-.36, .78, facing), smoothstep(.02, .22, vFeatures.z));
  vec3 color = vec3(0.022, 0.006, 0.012) + vec3(0.045, 0.008, 0.016) * directional;
  // A restrained warm fill keeps upward slopes readable without washing them gray.
  color += vec3(0.006, 0.002, 0.005) * smoothstep(0.0, 1.0, normal.y);
  // Static bank tones separate middle-distance slopes from the dark near valley.
  float middleDistance = smoothstep(12.0, 35.0, depth) * (1.0 - smoothstep(55.0, 95.0, depth));
  float bankFill = middleDistance * vFeatures.z * (0.4 + 0.6 * max(normal.y, 0.0));
  color += vec3(.012, .0035, .013) * bankFill;
  color = mix(color, vec3(.028, .013, .04), smoothstep(40.0, 95.0, depth) * vFeatures.z * .32);
  // Darker values (owner option a): only the base shading above is darkened, the valley floor and
  // foreground most, the mountains less. Rims, glows, music lights and the far night fade are not.
  color *= mix(FLOOR_VALUE, MOUNTAIN_VALUE, smoothstep(0.1, 0.6, vFeatures.z));
  // Layers pass (owner option b): the nearest mountains are darker still, fading out between 20 and
  // 40 m, so each farther range reads a step lighter (the far ranges are already lifted by the night
  // fade) and nearer ridges stand out as dark silhouettes against the ones behind.
  color *= mix(1.0, mix(NEAR_LAYER_VALUE, 1.0, smoothstep(20.0, 40.0, depth)), smoothstep(0.1, 0.6, vFeatures.z));
  // Ledges and grain on the near slopes, gone before the middle distance where they would shimmer.
  // The same shade also takes some of the sun's light off the closest range, so it stays a
  // silhouette against the ones behind it. Rims and music lights keep their full strength.
  float slope = smoothstep(.12, .5, vFeatures.z);
  float nearRock = slope * (1. - smoothstep(26., 52., depth));
  float steep = smoothstep(.06, .3, 1.-normal.y);
  float layers = nearRock > 0. ? mix(1., rockLight(vWorld, vGround.y, steep), nearRock) : 1.;
  float slopeLight = layers * mix(1., mix(NEAR_LIGHT_VALUE, 1., smoothstep(14., 38., depth)), slope);
  color *= layers;
  // Pull the unlit slopes into silhouette without crushing the distant haze.
  color *= mix(vec3(.48,.31,.66), vec3(1.1,.68,1.), ignition);
  float crests = clamp(ridgeLine(vFeatures.x) + ridgeLine(vFeatures.y) * 0.3, 0.0, 1.0);
  float slopes = 0.4 + 0.6 * smoothstep(0.05, 0.55, 1.0 - abs(normal.y));
  // The bank value is 0 on the valley floor; interpolation can dip a hair below 0 there, and pow()
  // of a negative number is NaN on GPUs (dark dotted lines). Clamp before every pow.
  float highlights = crests * pow(max(vFeatures.z, 0.0), 1.5) * vFeatures.w * slopes;
  highlights *= 0.35 + 0.65 * smoothstep(-0.15, 0.7, facing);
  float foreground = ridgeLine(vFold) * (1.0 - vFeatures.z) * 0.12;
  vec3 legacyContours = vec3(0.8, 0.004, 0.038) * (highlights + foreground) * (0.85 + activity * 0.15);
  color += legacyContours * (1.0 - musicWeight);
  float haze = (1.0 - exp(-depth * 0.018)) * smoothstep(25.0, 85.0, depth);
  haze *= exp(-abs(vWorld.x - sunPosition.x) * 0.045) * 0.35 * (0.2 + mix(activity, musicHaze, musicWeight) * 0.8);
  color = mix(color, vec3(0.065, 0.0015, 0.012), haze);
  // Slow context changes only distant depth separation, before reactive emission.
  float atmosphereDepth = smoothstep(25.0, 85.0, depth);
  color = mix(color, vec3(.04, .011, .034) + vec3(.012, .004, .001) * atmosphereWarmth,
    atmosphereDepth * (.08 + atmosphereDensity * .22));
  // Low mist gathers between the banks. Use the valley's continuous phase
  // so the height of each wisp stays fixed to the terrain across chunk seams.
  float mistDepth = smoothstep(15., 49., depth);
  float mistBank = smoothstep(.1, .65, vFeatures.z);
  float driftHeight = .62 * sin(vGround.y + .22 * vWorld.x)
                    + .25 * sin(2. * vGround.y - .46 * vWorld.x);
  float altitude = vWorld.y - driftHeight;
  float pooled = 1. - smoothstep(2., 5.8, altitude);
  float wispHeight = altitude - 2.8 - .4 * vFeatures.y;
  float wisps = exp(-2. * wispHeight * wispHeight) * (.55 + .45 * sin(vGround.y - .35 * vWorld.x));
  float mist = mistBank * mistDepth * (.08 + .18 * pooled + .21 * wisps);
  vec3 mistLight = mix(vec3(.3, .026, .093), vec3(.48, .045, .097), atmosphereWarmth);
  color = mix(color, mistLight, mist * (1. + .35 * atmosphereDensity));
  // Selected primary contours carry the light; secondary details mostly stay resting.
  float bankMask = pow(max(vFeatures.z, 0.0), 1.5) * slopes * (0.35 + 0.65 * smoothstep(-0.15, 0.7, facing));
  float primarySelection = smoothstep(0.55, 0.85, vFeatures.w);
  float secondarySelection = smoothstep(0.88, 0.99, vFeatures.w) * 0.12;
  float selectedCore = (ridgeLine(vFeatures.x) * primarySelection + ridgeLine(vFeatures.y) * secondarySelection) * bankMask;
  float primaryWidth = max(fwidth(vFeatures.x) * 0.65, 0.00005);
  float secondaryWidth = max(fwidth(vFeatures.y) * 0.65, 0.00005);
  float primaryDistance = abs(vFeatures.x) / primaryWidth;
  float secondaryDistance = abs(vFeatures.y) / secondaryWidth;
  float primaryHalo = exp(-primaryDistance * primaryDistance * 0.12) * (1.0 - smoothstep(4.0, 7.0, primaryDistance));
  float secondaryHalo = exp(-secondaryDistance * secondaryDistance * 0.12) * (1.0 - smoothstep(4.0, 7.0, secondaryDistance));
  float selectedHalo = (primaryHalo * primarySelection + secondaryHalo * secondarySelection) * bankMask;
  // A moving bright head and one-sided, short fading trail, in logical terrain coordinates.
  float wrapped = fract(vContourCoordinate - contourProgress);
  float headDistance = min(wrapped, 1.0 - wrapped);
  float headMask = 1.0 - smoothstep(0.018, 0.06, headDistance);
  float behindHead = fract(contourProgress - vContourCoordinate);
  float trailMask = exp(-behindHead / 0.04) * (1.0 - smoothstep(0.075, 0.14, behindHead));
  vec3 litContours = vec3(0.32, 0.002, 0.018) * (highlights * 0.12 + foreground * 0.06);
  litContours += vec3(0.72, 0.008, 0.045) * contourLight * (selectedCore * 4.8 + selectedHalo * 0.75);
  litContours += vec3(1.0, 0.32, 0.46) * contourStreak * headMask * (selectedCore * 5.2 + selectedHalo * 1.6);
  litContours += vec3(0.8, 0.025, 0.09) * contourStreak * trailMask * (selectedCore * .95 + selectedHalo * .25);
  color += musicWeight * litContours;
  // Split and rejoin along the valley. Integer harmonics keep both banks
  // continuous where the logical ground angle wraps between terrain chunks.
  float z = vGround.y;
  float x = vWorld.x - sin(z) * 1.2;
  float channelDistance = abs(x);
  float veinDistance = veinDistanceAt(x,z);
  // Limit subpixel shimmer in the distance and keep the cores narrow up close.
  float width = max(.035, .7*fwidth(veinDistance));
  float core = (1.-smoothstep(.0,1.7*width,veinDistance))*(.035/width);
  float filament = core + .27*exp(-veinDistance*6.);
  float floorMask = 1.0 - smoothstep(.02, .3, vFeatures.z);
  float extent = floorExtent(vWorld.x, cameraPosition.z - vWorld.z);
  float waveHeadLight = 0.0;
  float waveTailLight = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 wave = valleyWaves[i];
    // A finite curved front spans the valley floor; the existing channel stays faint.
    float span = 2.2 + wave.z * .65;
    float across = channelDistance / span;
    float footprint = exp(-across * across * across * across);
    float behind = wave.x - vGround.x + channelDistance * channelDistance * .35;
    float headDistance = behind / wave.z;
    float head = exp(-headDistance * headDistance);
    float tail = smoothstep(0.0, wave.z, behind) * exp(-max(0.0, behind) / wave.w);
    waveHeadLight = max(waveHeadLight, wave.y * head * footprint);
    waveTailLight = max(waveTailLight, wave.y * tail * footprint);
  }
  vec3 groundLight = vec3(.58,.003,.047) * filament * (.045 + .065*extent + valleyGlow * .25);
  // Glow-band pass: waves fade in with distance (valley.ts WAVE_FADE), so no far slivers stack.
  float waveFade = 1.0 - smoothstep(${WAVE_FADE.near.toFixed(1)}, ${WAVE_FADE.far.toFixed(1)}, depth);
  float scatter = exp(-veinDistance*2.);
  groundLight += vec3(1.,.16,.29)*waveHeadLight*(2.6*filament+.14*scatter);
  groundLight += vec3(.83,.018,.075)*waveTailLight*(.94*filament+.09*scatter);
  color += musicWeight * floorMask * groundLight * waveFade;
  float glintCell = floor(vContourCoordinate * 24.0);
  float glintPick = fract(sin(glintCell * 127.1 + floor(vWorld.x * .45) * 311.7) * 43758.5453);
  float glint = step(.97, glintPick) * (selectedCore + selectedHalo * .65) * smoothstep(28.0, 45.0, depth) * (1.0 - smoothstep(65.0, 90.0, depth));
  color += vec3(1.0, .35, .58) * glint * presenceAccent * musicWeight * 3.5;
  // Full nightshade fade is reached before the streamed window's far boundary.
  color = mix(color, atmosphericNight(ray, atmosphereDensity, atmosphereWarmth), smoothstep(70.0, 108.0, depth));
  // Sun glow pass: far slopes seen just around the sun's base catch a hot magenta light (after the
  // night fade, which would otherwise hide it). A wide, flat ellipse around the base in view
  // direction; present at rest, stronger with the sun's activity; never on the foreground.
  vec3 toBase = normalize(sunPosition - vec3(0.0, 8.5, 0.0) - cameraPosition);
  vec2 offset = vec2(ray.x / -ray.z - toBase.x / -toBase.z, ray.y / -ray.z - toBase.y / -toBase.z);
  float baseGlow = exp(-(offset.x * offset.x / 0.02 + offset.y * offset.y / 0.002)) * step(ray.z, -0.01)
    * smoothstep(45.0, 85.0, depth) * (0.12 + activity * 0.5 + baseSwell * BASE_SWELL);
  color += vec3(0.9, 0.06, 0.3) * baseGlow;
  // Rim pass: mountain surfaces turning edge-on to the camera while facing the sun (behind the
  // ranges) catch a thin crimson backlight, giving continuous edges along crests and outlines.
  // Mountains only (bank), steady at rest, a little stronger when the sun is lit; fades far out.
  float edgeOn = 1.0 - clamp(dot(normal, -ray), 0.0, 1.0);
  float sunward = smoothstep(-0.1, 0.5, dot(normal, normalize(sunPosition - vWorld)));
  float rimMask = smoothstep(0.15, 0.6, vFeatures.z) * (1.0 - smoothstep(100.0, 130.0, depth));
  float rim = pow(max(edgeOn, 0.0), RIM_POWER) * sunward * rimMask * (RIM_REST + activity * RIM_ACTIVE + songRim * RIM_BUILD);
  color += vec3(0.85, 0.02, 0.1) * rim;
  // Foreground pass (owner option b): a thin crimson line along each valley-floor fold crest
  // (where the fold value crosses 0), about 1.5 px wide and antialiased, at about half the mountain
  // rims' strength, near and middle distance, so the folds read as lines leading to the sun.
  float foldWidth = max(fwidth(vFold) * FLOOR_LINE_PIXELS, 0.00005);
  float foldCrest = 1.0 - smoothstep(foldWidth * 0.5, foldWidth, abs(vFold));
  float floorMaskRim = (1.0 - smoothstep(0.1, 0.4, vFeatures.z)) * (1.0 - smoothstep(35.0, 60.0, depth));
  float floorRim = foldCrest * sunward * floorMaskRim * (FLOOR_RIM_REST + activity * FLOOR_RIM_ACTIVE + songRim * FLOOR_RIM_BUILD);
  // The veins lead the eye along the middle of the valley. Keep these straighter lines to its sides.
  float sideLine = FLOOR_LINE_SIDE * smoothstep(6., 8.5, abs(vWorld.x));
  color += vec3(0.85, 0.02, 0.1) * floorRim * sideLine;
  // Light travels toward the viewer from the pass. The existing beat waves
  // still occupy the centre, while this wider front reaches the valley walls.
  float distanceFromSun = clamp((72.-depth)/72.,0.,1.);
  float arrival = .06+.74*distanceFromSun+.07*abs(ray.x);
  float wash = ignition*(1.-smoothstep(.012,.13,abs(front-arrival)));
  // Ahead of the advancing drop the valley keeps the light it had before.
  float lit = mix(min(heldLight,ignition),ignition,smoothstep(arrival-.17,arrival+.07,front));
  float side = .18+.82*sunward;
  float ridge = exp(-abs(vFeatures.x)*6.)*rimMask;
  // A soft spill over both sets of crests reveals the folds on the shaded
  // side. Follow the light front so the near slopes never light up early.
  float spur = exp(-abs(vFeatures.y)*10.)*rimMask;
  float wrap = smoothstep(-.72, .45, facing + .24 * normal.y);
  float relief = (.60 * ridge + .24 * spur + .16 * ridge * spur) * (.22 + .78 * wrap) * slopeLight;
  color += vec3(.28, .008, .04) * relief * (.28 + .72 * lit);
  float reflected = side*(ridge*.52+rimMask*(.04+.14*directional))*slopeLight;
  color += vec3(.78,.012,.082)*reflected*(.055+.34*lit+.65*wash);
  color += vec3(.65,.038,.095)*rim*(lit+wash);
  color += vec3(.12,.002,.026)*middleDistance*rimMask*wash;
  // Light from the eclipse grazes the inner shoulders and scatters through
  // the pooled mist. Keep both on the existing front and off the valley floor.
  vec2 spread = offset * vec2(2., 4.8);
  float reach = exp(-dot(spread, spread));
  float backlight = reach * middleDistance * (1. - floorMask);
  float shoulder = edgeOn * edgeOn * smoothstep(-.18, .44, facing) * (.18 + .82 * relief);
  // The mist catches most light close to the pass. Let the crests pick
  // it up farther out without filling the shadows between them.
  float veil = reach * mist * (.16 + .84 * wrap) * (.48 + pooled + .62 * wisps);
  color += backlight * (vec3(1., .105, .16) * shoulder * (.56 + .8 * lit + .42 * wash)
                      + vec3(.92, .062, .17) * veil * (.38 + .6 * lit + .32 * wash));
  // Sunward rock keeps a red edge while the eclipse closes.
  color += vec3(.84,.009,.056)*afterglow*(.34*reflected+.6*rim+.035*rimMask*sunward);
  color += vec3(.68,.004,.037)*floorMask*waveFade*filament*(.13*afterglow+.42*wash+.16*lit);

  // Reflect the sun in broken ribbons following the authored folds.
  // Integer harmonics of the valley coordinate stay aligned across chunks.
  float drift = sin(3.*vGround.y+.85*vWorld.x);
  float ripple = sin(7.*vGround.y+drift+vWorld.x*1.8);
  float sheen = exp(-abs(vFold)*8.)*(.7+.3*ripple);
  float path = exp(-channelDistance*.75)*(.53+.27*ripple+.2*drift);
  float reflection = (.45*sheen+.7*path)*(.035+.29*lit+.42*wash);
  color += vec3(.84,.008,.079)*floorMask*reflection*(1.-smoothstep(45.,76.,depth));
  color += vec3(.38,.009,.044)*lit*baseGlow;
  // Recess the hot cores in shadow. Broken rims catch the wave and the
  // existing drop light, with finer strata confined to the near shoulders.
  if (extent > 0.) {
    float stone = stoneRidge(vWorld.x,z);
    float strata = sin(16.*vWorld.x + 2.2*stone + sin(11.*z+vWorld.x) + .74*sin(4.*vWorld.x+7.*z));
    float ledge = smoothstep(1.6,4.3,abs(vWorld.x)) * (.66+.34*strata);
    float edge = exp(-5.*abs(stone-.35));
    float lip = exp(-8.*abs(veinDistance-.49)) * (.65+.35*stone);
    float inner = smoothstep(.05,.17,veinDistance) * (1.-smoothstep(.17,.44,veinDistance));
    color *= 1. - .45*inner*extent;
    float rock = ledge*(.024+.11*edge)*(.27+.73*lit);
    color += vec3(.84,.025,.12)*extent*(rock + lip*(.018+.062*lit+.24*waveHeadLight));
  }
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`
