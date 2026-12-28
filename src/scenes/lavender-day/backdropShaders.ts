import { KICKS, NOTES, projection, SUN } from './frame'

// The sky, the mountain and the sea of clouds of the daytime Lavender Peaks. The pictures come from
// scripts/lavender-day-backdrop.py; everything that moves or changes colour is done here.
type Box = readonly [left: number, right: number, bottom: number, top: number]
const f = (value: number) => { const text = String(+value.toFixed(6)); return /[.e]/.test(text) ? text : text + '.' }
const linear = (c: number) => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
const rgb = (...c: [number, number, number]) => `vec3(${c.map(v => f(linear(v / 255))).join(',')})`
const line = (name: string, points: number[][]) => `
float ${name}(float u){
  const vec2 p[${points.length}] = vec2[${points.length}](${points.map(p => `vec2(${p.map(f).join(',')})`).join(',')});
  float v = p[0].y;
  for (int i = 1; i < ${points.length}; i++) v = mix(v, p[i].y, clamp((u-p[i-1].x)/(p[i].x-p[i-1].x), 0., 1.));
  return v;
}`

// Shared by all layers. A picture holds its colours in the upper half and its transparency in the lower half.
const common = `
varying vec2 coord;
uniform vec4 clock, air, light, gust;
const vec2 SUN = vec2(${f(SUN[0])},${f(SUN[1])});
float sq(float x){ return x*x; }
float hash(vec2 p){
  vec3 q = fract(p.xyx*vec3(.1031,.1030,.0973));
  q += dot(q, q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x), mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x), f.y);
}
float cloudy(vec2 p){
  float n = .6*noise2(p)+.4*noise2(p*2.1+7.3);
#ifndef LOW
  n = .8*n+.2*noise2(p*4.3+2.9);
#endif
  return n;
}
vec4 paint(sampler2D map, vec2 p){
  float edge = 3./float(textureSize(map, 0).y);
  p.y = clamp(p.y, edge, 1.-edge)*.5;
  return vec4(texture2D(map, p+vec2(0.,.5)).rgb, texture2D(map, p).r);
}
vec4 within(sampler2D map, vec4 box){
  vec2 p = (coord-box.xz)/(box.yw-box.xz);
  return paint(map, p);
}
// Less than one step of an 8-bit screen, so that the wide gradients don't show bands.
#define DITHER gl_FragColor.rgb += (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))-.5)/255.;
`
/** A flat layer over part of the painting. Whatever writes depth does so at `solid` metres, behind the petals. */
const plate = (box: Box, depth: number, solid = depth) => projection + `
varying vec2 coord;
void main(){
  coord = mix(vec2(${f(box[0])},${f(box[2])}), vec2(${f(box[1])},${f(box[3])}), uv);
  gl_Position = clipPoint(coord, ${f(depth)});
  gl_Position.z = 1.-2./${f(solid)};
}`

const stops: [number, [number, number, number]][] = [
  [.42, [252, 224, 222]], [.52, [249, 214, 226]], [.64, [243, 209, 235]], [.78, [232, 206, 244]], [.92, [218, 203, 247]], [1.06, [208, 197, 247]]]
export const sky = {
  vertex: plate([-.01, 1.01, .38, 1.01], 360),
  fragment: common + `
uniform sampler2D streaks, clouds;
// Two currents, half a turn apart. Each one fades out before it starts over, so neither a loop nor a seam shows.
vec4 drifting(sampler2D map, vec2 p, float travel){
#ifdef LOW
  return paint(map, p-vec2(travel*.25*sin(6.2831853*clock.y), 0.));
#else
  float a = fract(clock.y), b = fract(clock.y+.5), k = .5-.5*cos(6.2831853*a);
  vec4 one = paint(map, p-vec2(travel*(a-.5), 0.)), two = paint(map, p-vec2(travel*(b-.5), 0.));
  float alpha = mix(two.a, one.a, k);
  return vec4(mix(two.rgb*two.a, one.rgb*one.a, k)/max(alpha, .001), alpha);
#endif
}
void main(){
  vec2 p = coord, q = (p-SUN)*vec2(16./9.,1.);
  float r = length(q), wob = .06*(cloudy(p*vec2(2.2,1.8)+vec2(clock.z*.004,0.))-.5);
  float e = p.y+wob-.05*(p.x-.4), d = max(r+.7*wob, 0.);
  vec3 c = ${rgb(...stops[0][1])};
${stops.slice(1).map(([at, colour], i) => `  c = mix(c, ${rgb(...colour)}, clamp((e-${f(stops[i][0])})/${f(at - stops[i][0])}, 0., 1.));`).join('\n')}
  c = mix(c, ${rgb(255, 226, 210)}, .85*exp(-pow(d/.20, 1.5)));
  c = mix(c, ${rgb(255, 238, 216)}, .55*exp(-sq(d/.10)));
  c = mix(c, ${rgb(249, 224, 234)}, 1.-smoothstep(.462, .490, p.y));
  vec2 turn = vec2(noise2(p*vec2(5.,9.)+vec2(clock.z*.021,3.)), noise2(p*vec2(5.,9.)+vec2(8.,clock.z*.017)))-.5;
  vec4 streak = drifting(streaks, (p+turn*vec2(.022,.012)-vec2(-.06,.5604))/vec2(1.12,.4996), -.20);
  c = mix(c, mix(streak.rgb, ${rgb(255, 226, 238)}, .35*light.y), streak.a);
  // The halo warms while the light gathers and breathes a few percent on the kick.
  c = mix(c, ${rgb(255, 231, 208)}, exp(-26.*r*r)*(light.x*.42+light.z*.14)+exp(-5.*r*r)*(light.x*.13+light.z*.035));
  float edge = fwidth(r);
  c = mix(c, mix(${rgb(255, 249, 226)}, ${rgb(255, 252, 238)}, .5+.5*q.y/${f(SUN[2])}), 1.-smoothstep(${f(SUN[2])}-edge, ${f(SUN[2])}+edge, r));
  if (p.x < .67 && p.y > .52 && p.y < .83) {
    vec2 curl = vec2(noise2(p*vec2(24.,30.)+vec2(clock.z*.050,1.)), noise2(p*vec2(24.,30.)+vec2(5.,clock.z*.043)))-.5;
    vec4 cloud = drifting(clouds, (p+curl*vec2(.005,.007)-vec2(-.06,.53))/vec2(.70,.29), -.15);
    cloud.rgb = mix(cloud.rgb, ${rgb(255, 230, 206)}, .14*light.x);
    c = mix(c, mix(cloud.rgb, ${rgb(250, 206, 232)}, .16*light.y), cloud.a);
  }
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  DITHER
}` }

const land = (box: Box, depth: number, body: string, solid = 120) => ({
  vertex: plate(box, depth, solid),
  fragment: common + `
uniform sampler2D map;
void main(){
  vec4 c = within(map, vec4(${box.map(f).join(',')}));
  ${body}
  // The faintest rim would hide petals behind it without being visible itself.
  c.a = smoothstep(.05, 1., c.a);
  if (c.a < .01) discard;
  gl_FragColor = c;
  #include <colorspace_fragment>
  DITHER
}` })
// Shadows of clouds out of sight cross the land with the wind, faster in louder music.
const shaded = (amount: number) => `
  float shade = smoothstep(.42, .66, cloudy(coord*vec2(5.5,7.)+vec2(.050*air.y+.4*coord.y, .008*air.y)));
  c.rgb *= mix(vec3(1.), vec3(.70,.68,.86), ${f(amount)}*shade);`
// During a build warm light climbs the land from its foot to the summit, with a brighter rim where it has just arrived.
const climbing = (amount: number, foot: number, top: number) => `
  float rough = .05*(cloudy(coord*vec2(9.,13.))-.5)+.02*(dot(c.rgb, vec3(.3,.5,.2))-.6), reach = mix(${f(foot)}, ${f(top)}, light.x);
  float warmed = (1.-smoothstep(reach-.07, reach+.01, coord.y+rough))*smoothstep(0., .12, light.x), rim = exp(-sq((coord.y+rough-reach+.045)/.030))*smoothstep(0., .2, light.x)*(1.-smoothstep(.93, 1., light.x));
  float snow = smoothstep(.35, .85, dot(c.rgb, vec3(.3,.5,.2)));
  c.rgb = mix(c.rgb, mix(c.rgb*${rgb(255, 214, 214)}, ${rgb(255, 188, 184)}, .12+.46*snow*snow), warmed*${f(amount)});
  c.rgb = mix(c.rgb, ${rgb(255, 234, 196)}, rim*(.20+.60*snow)*${f(amount)});`
const reflected = (amount: number, low: number, high: number) => `
  float bright = smoothstep(.45, .85, dot(c.rgb, vec3(.3,.5,.2)));
  c.rgb = mix(c.rgb, ${rgb(255, 238, 218)}, light.x*bright*.16);
  c.rgb = mix(c.rgb, ${rgb(246, 178, 226)}, light.y*bright*(.35+.65*smoothstep(${f(low)}, ${f(high)}, coord.y))*${f(amount)});`
export const ranges = land([-.06, .74, .43, .54], 170, shaded(.35) + reflected(.10, .44, .52), 170)
export const massif = land([.30, 1.06, .34, .90], 120, shaded(.85) + reflected(.26, .50, .85) + climbing(.85, .40, .98))
export const farRidge = land([.48, 1.06, .32, .72], 84, `c.a *= smoothstep(.505, .575, coord.x);` + shaded(.75) + reflected(.10, .40, .65) + climbing(.60, .36, 1.05))
export const nearRidge = land([.54, 1.06, .26, .60], 62, `c.a *= smoothstep(.585, .645, coord.x);` + shaded(.65) + reflected(.08, .35, .55) + climbing(.45, .32, 1.10))

// ---- The sea of clouds: nine banks, each a strip that repeats sideways, larger and faster the nearer it is.
// Strips in the picture: puff size, screen widths before it repeats, lower and upper end.
const strips = [[.0529, 1.35, .0099, .40099], [.0347, 1.35, .42079, .67698], [.0228, 1.35, .69678, .8651], [.0121, 1.25, .8849, .98144]]
const stripOf = [3, 3, 3, 2, 2, 1, 1, 0, 0], starts = [.13, .62, .37, .81, .24, .55, .06, .43, .90]
const layout = line('fieldEdge', [[-.07, .235], [.20, .262], [.40, .285], [.60, .315], [.80, .352], [1, .395], [1.07, .410]])
  + line('farSkyline', [[.40, .400], [.50, .428], [.60, .470], [.70, .515], [.80, .555], [.90, .590], [1, .625], [1.07, .645]])
  + line('nearSkyline', [[.56, .350], [.66, .385], [.76, .420], [.86, .455], [.94, .485], [1, .510], [1.07, .530]])

function sea(banks: number[], depth: number, [bottom, top]: [number, number], ridge?: 'farSkyline' | 'nearSkyline') {
  const box: Box = [-.01, 1.01, bottom, top], size = (q: number) => .0098 * 5.4 ** q
  return {
    vertex: projection + layout + `
varying vec2 coord;
varying vec4 crest;
uniform vec4 air;
uniform vec2 kicks[${KICKS}];
// Long waves roll under the clouds all the time, and every kick sends one more out from the field.
float heave(float u, float q){
  float h = air.z*(.30*sin(7.*u+3.*q+.55*air.y)+.20*sin(13.*u-5.*q+.38*air.y));
  for (int i = 0; i < ${KICKS}; i++) {
    float age = kicks[i].x, d = (abs(u-.62)*.7+.5*(1.-q)-(age-.04)*.75)/.15;
    if (age >= 0.) h += .85*kicks[i].y*exp(-d*d)*smoothstep(0., .25, age)*(1.-smoothstep(1., 1.9, age));
  }
  // Calmer on the right, where the clouds would cover the trees.
  return h*mix(1., .3, smoothstep(.50, .72, u));
}
void main(){
  coord = mix(vec2(${f(box[0])},${f(box[2])}), vec2(${f(box[1])},${f(box[3])}), uv);
  float u = coord.x, rise = .024*smoothstep(.36, .70, u), slope = fieldEdge(u)-.235, c;
  crest = vec4(0.);
${banks.map((bank, i) => {
    const q = bank / 8, level = .463 - .2 * q ** 1.25, t = Math.min(1, Math.max(0, (q - .3) / .35))
    // Banks in front of a wooded ridge stay below its trees.
    return `  c = ${f(level)}+rise*${f(t * t * (3 - 2 * t))}+slope*${f(.7 * q ** 1.3)};
  ${ridge ? `c = mix(c, min(c, ${ridge}(u)-.050-${f(.8 * size(q))}), smoothstep(.52, .64, u));` : ''}
  crest[${i}] = c+${f(size(q))}*heave(u, ${f(q)});`
  }).join('\n')}
  ${ridge ? `crest.w = ${ridge}(u)-.052;` : ''}
  gl_Position = clipPoint(coord, ${f(depth)});
}`,
    fragment: common + `
uniform sampler2D map;
varying vec4 crest;
uniform vec4 frame;
uniform vec4 notes[${NOTES}];
// Melody notes light the clouds from inside: low notes near the field, high ones towards the horizon. x: how lit, y: how close to a note's heart.
vec2 noteLight(){
  float lit = 0., heart = 0.;
  for (int i = 0; i < ${NOTES}; i++) {
    float age = notes[i].x;
    if (age < 0. || age > 2.) continue;
    vec2 d = vec2((coord.x-frame.z)*frame.x*.5+.5-(.02+.76*notes[i].z), coord.y-mix(.335, .475, notes[i].w)-.03*notes[i].z);
    d /= vec2(.085, .034)*(.75+.45*sqrt(age))*(1.35-.5*notes[i].w);
    float power = notes[i].y*smoothstep(0., .14, age)*pow(1.-smoothstep(.1, 2., age), 1.6), r = dot(d, d);
    lit += power*exp(-r); heart += power*exp(-r*5.);
  }
  return 1.-exp(-vec2(2.8, 1.9)*vec2(lit, heart));
}
// The gust runs out over the clouds, from the field towards the sun.
float swell(float age, float near){
  return age < 0. || age > 3. ? 0. : exp(-sq((abs(coord.x-.62)*.55+near-(age-.05)*.62)/.17))*smoothstep(0., .35, age)*(1.-smoothstep(1.7, 2.9, age));
}
vec4 bank(float base, float q, float size, vec3 strip, vec2 rows, float start, float speed){
  vec2 p = coord;
  float wave = swell(gust.x, .62*(1.-q))+.4*swell(gust.w, .62*(1.-q));
  base += size*(.74*wave+.06*sin(clock.z*.42+start*37.));
  float y = (p.y-base)/size;
  if (y > 2.6) return vec4(0.);
  // The heaps turn over slowly while the bank drifts.
  vec2 g = p*vec2(16./9.,1.)/size;
  float flow = air.y*(.07+.05*q);
  vec2 turn = vec2(noise2(g*.42+vec2(flow, start*50.)), noise2(g*.42+vec2(start*90., -flow)))-.5;
#ifndef LOW
  turn += .22*(vec2(noise2(g*1.0+vec2(-flow, start*70.)), noise2(g*1.0+vec2(start*30., flow)))-.5);
#endif
  float x = (p.x+speed*air.y+size*(.36*turn.x+.5*wave)*.5625)/(strip.y*size/strip.x)+start;
  float v = clamp((y+.32*turn.y+3.2)/5.6, 0., 1.);
  vec4 c = paint(map, vec2(x, mix(rows.x, rows.y, v)));
  float lit = smoothstep(.52, .86, dot(c.rgb, vec3(.3,.5,.2)));
  float away = p.x-SUN.x-.03*q, path = exp(-sq(away/(.055+.085*q))), side = clamp(1.05-.55*abs(p.x-SUN.x), 0., 1.);
  c.rgb = mix(c.rgb, mix(${rgb(218, 190, 231)}, ${rgb(255, 231, 217)}, lit), .60*path);
  c.rgb = mix(c.rgb, ${rgb(255, 244, 228)}, lit*(.12*side+.36*path));
  c.rgb = mix(c.rgb, ${rgb(249, 224, 234)}, .34*pow(1.-q, 1.6));
  c.rgb = mix(c.rgb, ${rgb(255, 236, 208)}, light.x*(.26*exp(-sq(away/(.075+.085*q)))+.05));
  vec3 curtain = mix(${rgb(238, 176, 232)}, ${rgb(255, 190, 214)}, exp(-5.*abs(p.x-SUN.x-.05)));
  c.rgb = mix(c.rgb, curtain, light.y*(.20*lit+.09)*(1.-smoothstep(.62, .92, p.x)));
  c.rgb = mix(c.rgb, ${rgb(255, 246, 240)}, .26*min(wave, 1.));
  return c;
}
void main(){
  // From the front to the back, stopping as soon as nothing behind can show.
  vec3 sum = vec3(0.); float left = 1.; vec4 c;
${[...banks].reverse().map(bank => {
    const q = bank / 8, [puff, wide, low, high] = strips[stripOf[bank]]
    return `  if (left > .01) { c = bank(crest[${banks.indexOf(bank)}], ${f(q)}, ${f(size(q))}, vec3(${f(puff)},${f(wide)},0.), vec2(${f(low)},${f(high)}), ${f(starts[bank])}, ${f(.0014 + .0056 * q)}); sum += left*c.a*c.rgb; left *= 1.-c.a; }`
  }).join('\n')}
${ridge ? `  if (left > .01 && coord.x > .48) {
    // Thin torn mist climbing the foot of the ridge.
    float t = coord.y-crest.w, n = cloudy(vec2(coord.x*7.-air.y*.030, t*22.+clock.z*.010+${f(depth)}));
    float a = .8*smoothstep(.36, .78, n)*exp(-sq(t/.035))*smoothstep(.48, .60, coord.x);
    sum += left*a*mix(${rgb(238, 220, 245)}, ${rgb(255, 234, 230)}, smoothstep(-.02, .03, t)); left *= 1.-a;
  }` : ''}
  float a = 1.-left;
  if (a < .004) discard;
  vec3 color = sum/a;
  vec2 note = noteLight();
  // The thin, shaded parts of a cloud let the most light through.
  float thin = 1.-.60*smoothstep(.60, .92, dot(color, vec3(.3,.5,.2)));
  color = mix(color, ${rgb(255, 150, 196)}, .85*note.x*thin);
  color = mix(color, ${rgb(255, 226, 176)}, .70*note.y);
  gl_FragColor = vec4(color, a);
  #include <colorspace_fragment>
  DITHER
}` }
}
export const farSea = sea([0, 1, 2, 3], 100, [.30, .53])
export const middleSea = sea([4, 5], 70, [.25, .66], 'farSkyline')
export const nearSea = sea([6, 7, 8], 50, [.19, .56], 'nearSkyline')

/** Sunbeams through the gap in the cloud, falling down to the right. */
export const beams = {
  vertex: plate([.16, 1.01, .28, .66], 59),
  fragment: common + `
void main(){
  vec2 q = (coord-SUN)*vec2(16./9.,-1.);
  float r = length(q), th = degrees(atan(q.y, q.x))+2.4*sin(.21*clock.z);
  vec4 aim = (th-vec4(13.5,22.5,35.,49.))/vec4(2.6,3.4,3.6,3.2), b = exp(-aim*aim)*vec4(.80,1.,.72,.42);
  float a = b.x+b.y+b.z+b.w+.16*exp(-sq((th-26.)/22.));
  a *= smoothstep(.05, .16, r)*exp(-r/.80)*(1.-smoothstep(.55, 1.15, r))*smoothstep(.30, .44, coord.y);
  a *= .78*(.72+.56*noise2(vec2(th*.16, clock.z*.22)))*(1.+.55*light.x+.20*light.z+.15*light.w);
  gl_FragColor = vec4(${rgb(255, 240, 218)}, clamp(a, 0., 1.));
  #include <colorspace_fragment>
  DITHER
}` }
