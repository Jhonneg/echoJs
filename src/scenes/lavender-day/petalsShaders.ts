import { Color, SRGBColorSpace } from 'three'
import { projection } from './frame'
import { COAST, HANG, LONGEST, SAMPLES, SHUTTER } from './petalsPath'

const f = (x: number) => x.toFixed(6)
const paint = (r: number, g: number, b: number) => { const c = new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace); return `vec3(${f(c.r)},${f(c.g)},${f(c.b)})` }

/** The petals' colours, for shaders that hold a petal's `kind`, 0 to 5. */
export const TINTS = `(kind < 1. ? ${paint(182, 88, 210)} : kind < 2. ? ${paint(166, 122, 236)} : kind < 3. ? ${paint(236, 128, 200)} : kind < 4. ? ${paint(250, 164, 212)} : kind < 5. ? ${paint(150, 108, 232)} : ${paint(206, 116, 226)})`

/** The course and the cloth, read from the table of petalsPath.ts. Keep these sums the same as there. */
const course = `
uniform sampler2D course;
uniform vec4 clock, light, gust, petals;
${projection}
const float ASPECT = 16./9., TAU = 6.2831853;
float ease(float x){ x = clamp(x, 0., 1.); return x*x*(3.-2.*x); }
vec4 row(int n, float s){ float x = clamp(s, 0., 1.)*${f(SAMPLES - 1)}, i = min(floor(x), ${f(SAMPLES - 2)}); return mix(texelFetch(course, ivec2(int(i), n), 0), texelFetch(course, ivec2(int(i)+1, n), 0), x-i); }
float bell(float x){ return exp(-x*x); }
vec2 onCourse(vec2 p, float s, float t){
  float k = ease((s-.50)/.16);
  return p + vec2(k*(.017*sin(34.*s-1.1*t)+.007*sin(83.*s+1.7*t)),
    (1.-k)*(1.-.6*bell((s-.44)/.07))*.009*sin(24.*s-2.6*t) + k*(.009*sin(23.*s-.9*t+1.)+.005*sin(61.*s+1.3*t)));
}
// The cloth at s along the course and h up from its hem. Returns the point and the phase of the fold there.
vec3 silk(vec2 p, vec2 folds, float s, float h, float t, float back, float swell){
  float k = ease((s-.51)/.14);
  float q = folds.x*mix(1., .80, back) + 2.1*back + .55*sin(.40*t+5.*s) + .20*t + 2.9*pow(h, 1.4) + .8*h*sin(6.*s+.2*t);
  float lean = pow(h, 1.5)*(.075+.030*sin(11.*s+.5*t)) + .010*sin(3.4*h+16.*s-.7*t)*ease(h*2.);
  p += back*vec2(-.030, .060+.018*sin(9.*s+1.));
  return vec3(p.x + k*(.021*folds.y*(1.+.10*swell)*(1.-.2*h)*sin(q)+lean), p.y - .012 - k*(.014*folds.y*cos(q+.6)*(1.-.6*h)+.0035*swell) + h*(.02+.44*ease((s-.50)/.17)), q);
}
float ramp(float x, vec4 at, vec4 to){ return x < at.y ? mix(to.x, to.y, clamp((x-at.x)/(at.y-at.x), 0., 1.)) : x < at.z ? mix(to.y, to.z, (x-at.y)/(at.z-at.y)) : mix(to.z, to.w, clamp((x-at.z)/(at.w-at.z), 0., 1.)); }
// Seconds since the drop as the river and the cloth see them: when the music stops early they slow down and stay where they are.
float reached(){ return petals.y < 0. ? petals.x : petals.x-petals.y + ${f(COAST)}*(1.-exp(-petals.y/${f(COAST)})); }
float front(float age){ return age < 2.75 ? ramp(age, vec4(0., 1.5, 2.75, 3.75), vec4(0., .30, .50, .74)) : ramp(age, vec4(2.75, 3.75, 5.75, 9.), vec4(.50, .74, 1.12, 1.12)); }
`

export const petalsVertex = `
attribute vec4 rest, going, way, fall, luck, form;
varying vec4 vColor;
varying vec3 vLeaf;
varying float vTurn;
${course}
float softplus(float x){ return x > 30. ? x : log(1.+exp(x)); }
float fieldEdge(float u){ return u*.093 + u*u*.060 + .2405; }

// How high in the curtain a petal is, and how much of it shows. It rises from the hem, fades out and starts over.
vec2 rising(float high, float lucky, float since){
  float p = fract(high+since/(9.+8.*lucky));
  return vec2(.52*pow(p, 1.5), mix(1., ease(p/.10)*(1.-ease((p-.78)/.22)), ease(since/2.)));
}
// A smaller drop: a short drift with the gust.
vec4 drift(float gone, out float angle){
  float age = gone-.9*luck.x*luck.x, lasts = 2.8+1.6*luck.y, x = clamp(age/lasts, 0., 1.), go = 1.-pow(1.-x, 1.7), up = sin(3.14159265*go), small = 3./(rest.z+2.2);
  angle = 1.2+form.x*.6+1.6*go*(rest.w-.5);
  return vec4(rest.x-(.24+.42*luck.z)*small*go+.012*small*sin(4.*age+6.*rest.w)*up, rest.y+(.13+.21*rest.w)*small*up-.012*go, rest.z*.85, gone < 0. ? 0. : ease(age/.35)*(1.-ease((age-lasts+.7)/.7)));
}
// Where the petal is, e seconds from now: u, v, distance, and how much of its full size it has. Mirrored by travel() in petalsPath.ts.
vec4 travel(float e, out float angle){
  float dropped = petals.x < 0. ? -1. : max(petals.x+e, 0.), falling = petals.y < 0. ? -1. : petals.y+e, t = clock.x+e;
  bool loose = way.w == 2., ended = falling >= 0. && dropped >= 0.;
  float leave = going.x, a = going.y, late = way.z;
  float since = ended ? dropped-falling : 1e3, home = ease((since-luck.w+.3)/.3), begin = mix(.7*luck.z, fall.x, home), q = ended ? max(falling-begin, 0.) : 0.;
  float age0 = dropped < 0. || since < leave ? 0. : max(dropped-leave, 0.), stop = max(age0-q, 0.), age = stop + ${f(COAST)}*(1.-exp(-(age0-stop)/${f(COAST)}));
  float w = ease(age/way.y), free = loose ? ease((petals.z*1.3-luck.x)/.3) : 0.;
  float rise = (free*(.05+.30*luck.y)*(rest.z < 5. ? mix(.55, 1., clamp((rest.z-2.)/3., 0., 1.)) : mix(1., 1.9, clamp((rest.z-5.)/9., 0., 1.))) + .045*free*sin(1.1*t+6.*rest.w))/rest.z*ASPECT, sway = free*.10*sin(.75*t+6.*luck.z)/rest.z;
  vec4 rides = row(2, age*going.w/${f(LONGEST)});
  float ride0 = mix(rides.x, rides.y, late), ride = ride0 + way.x*exp(-ride0/.25);
  float d = max(a-.016*softplus((a-ride)/.016), 0.), hemmed = ease((d-.49)/.10), hi;
  vec2 up = rising(going.z, luck.y, max(age-(luck.w-leave), 0.)); hi = up.x*ease((d-.50)/max(min(a-.485, .12), .05));
  vec4 at = row(0, d), more = row(1, d);
  vec2 river = onCourse(at.xy, d, t); vec3 cloth = silk(river, more.xy, d, hi, t, 0., light.z*ease((petals.x-3.5)*2.));
  float spread = more.z*(1.+.55*(1.-late)*(1.-hemmed)), tw = 11.*d+luck.x*TAU+.9*t, rad = abs(form.x);
  // The three strands, and each petal's own flutter.
  float beside = 2.1*spread*sin(floor(rest.w*3.)*TAU/3.+17.*d-1.1*t)*(1.-hemmed)*ease(d/.12) + .0075*ease(w)*sin((2.2+1.6*luck.y)*age+TAU*luck.z);
  vec2 p = mix(river, cloth.xy, hemmed) + beside*vec2(-sin(at.w)/ASPECT, cos(at.w)) + spread*vec2(rad*cos(tw)*.75+.25*form.y, (1.-.35*bell((d-.18)/.09))*(rad*sin(tw)*.9+.35*form.z));
  float wob = sin(w*3.14159265)*w, scatter = (way.w == 1. ? .0035+.0125*w : .016)*ease(w*3.)*(1.-ease((d-.05)/.17));
  float u = mix(rest.x+sway, p.x, pow(w, 1.25)) + wob*.022*sin(7.*w+TAU*rest.w) + scatter*form.y, v = mix(rest.y+rise, p.y, pow(w, 1.15)) + wob*(.030+.035*rest.w) + scatter*1.3*form.z;
  float far = mix(log(rest.z*.96), at.z+log(1.-.02*luck.y), pow(w, 1.5));
  angle = mix(TAU*(luck.y-.5), mix(at.w-1.5707963+.55*form.y+.75*sin((1.5+1.4*luck.y)*age+TAU*luck.x), ${f(HANG)}+.42*form.y+.45*sin(1.1*t+TAU*luck.x), ease((d-.52)/.10)), w) + free*(1.-w)*.5*sin(.6*t+6.*luck.z);
  if (q > 0.) {
    float near = ease(q/1.3), s0 = fract(luck.z*7.3), s1 = fract(luck.y*5.7), s2 = fract(luck.x*9.1), beat = (1.3+.9*s1)*q+6.3*s2;
    u += near*(.012+.018*s0)*sin(beat)*min(q, 1.) - .012*q*near;
    float bed = fieldEdge(u)-1.42*ASPECT*(1./fall.w-1./38.)+.40*ASPECT/fall.w, sunk = v-fall.y*(q-.9*(1.-exp(-q/.9)));
    v = mix(v, bed+.012*softplus((sunk-bed)/.012), ease(q*2.)); far = mix(far, log(fall.w), near);
    angle += near*.7*cos(beat);
  }
  return vec4(u, v, exp(far), max(loose ? free : 0., ease(age/.45))*up.y*(ended ? ease((fall.z-falling)/.8) : 1.));
}
void main(){
  float share = way.w == 3. ? 1. : mix(.30, 1., petals.w), angle, other;
  // A weaker drop tears fewer petals loose. Hovering ones all go.
  float flies = way.w >= 2. ? 1. : clamp((share-luck.y)/.02+1., 0., 1.);
  vec4 now, before;
  if (way.w == 3.) { now = drift(gust.w, angle); before = drift(gust.w-${f(SHUTTER)}, other); before = gust.w < ${f(SHUTTER)} ? now : before; }
  else { now = travel(${f(SHUTTER / 2)}, angle); before = travel(${f(-SHUTTER / 2)}, other); }
  float shown = now.w*flies;
  if (shown <= .004) { gl_Position = vec4(2., 2., 2., 1.); vColor = vec4(0.); vLeaf = vec3(9.); vTurn = 0.; return; }
  vec3 at = .5*(now.xyz+before.xyz);
  float y = at.z, size = y < 14. ? ramp(y, vec4(3., 6., 14., 34.), vec4(.0120, .0086, .0062, .0050)) : ramp(y, vec4(14., 34., 90., 215.), vec4(.0062, .0050, .0042, .0040));
  size *= SIZE*(.50+.95*pow(fract(luck.x*13.7), 1.5))*(fract(luck.y*31.3) > .93 && y < 9. ? 1.6 : 1.)*sqrt(shown);
  // A slow tumble shows the petal broad and narrow in turn, never edge on.
  float rate = floor((1.1+1.3*fract(luck.z*3.9))*200.)/200., turned = cos(rate*clock.x+TAU*luck.y), flip = .30+.70*sqrt(turned*turned*.95+.05);
  // Room for the soft edge around small petals.
  float room = 1.12+.0011/size; vLeaf = vec3(position.xy*room, .16*form.z); vTurn = turned;
  vec2 leaf = position.xy*room*vec2(.27*flip, .5);
  float c = cos(angle), s = sin(angle); vec2 p = mat2(c, s, -s, c)*leaf*size;
  // While the shutter is open the petal is drawn out along the way it travels, and grows as much clearer.
  vec2 go = (now.xy-before.xy)*vec2(ASPECT, 1.); float far = length(go); vec2 e = go/max(far, 1e-6);
  float half_ = max(size*length(vec2(dot(vec2(-s, c), e)*.5, dot(vec2(c, s), e)*.27*flip)), 1e-5);
  p += e*dot(p, e)/half_*far*.5;
  gl_Position = clipPoint(at.xy+p/vec2(ASPECT, 1.), y);

  float kind = floor(form.w), tone = fract(form.w);
  vec3 tint = ${TINTS};
  vec2 sun = (at.xy-vec2(.175, .665))*vec2(ASPECT, 1.);
  tint *= .84+.26*tone;
  tint = mix(tint, ${paint(255, 212, 230)}, .28*exp(-dot(sun, sun)*5.) + .05*smoothstep(20., 120., y));
  vColor = vec4(tint, .96*clamp(shown*2., 0., 1.)*pow(max(2.*half_/(2.*half_+far), .10), .85));
}
`
export const petalsFragment = `
varying vec4 vColor;
varying vec3 vLeaf;
varying float vTurn;
void main(){
  // Narrow at the stem, widest past the middle, rounded at the tip, and bent a little to one side.
  float y = vLeaf.y, x = vLeaf.x-vLeaf.z*(y*y-.4)*2., wide = sqrt(max(1.-y*y, 0.))*(.80+.26*y), edge = length(vec2(x/(.80+.26*y), y)), soft = max(fwidth(edge), .04);
  float shape = 1.-smoothstep(1.-soft*.7, 1.+soft*.7, edge);
  if (shape < .01) discard;
  // A shallow cup: one half in the light, the other in its own shade, and a pale rim at the tip.
  float side = x/max(wide, .2);
  vec3 color = vColor.rgb*(1.+.14*side*vTurn-.08*(1.-abs(side))*(1.-y));
  color = mix(color, ${paint(255, 226, 240)}, .30*smoothstep(.0, 1., y)*smoothstep(-.2, 1., side*sign(vTurn)));
  gl_FragColor = vec4(color, vColor.a*shape);
  #include <colorspace_fragment>
}
`

const noise = `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i = floor(p), k = fract(p); k = k*k*(3.-2.*k); return mix(mix(hash(i), hash(i+vec2(1., 0.)), k.x), mix(hash(i+vec2(0., 1.)), hash(i+vec2(1., 1.)), k.x), k.y); }
float cloud(vec2 p){ return noise(p)*.6+noise(p*2.1+7.)*.4; }
`
/** The silk. position.x runs along the course from .49 to 1, position.y up from the hem, position.z is 1 for the layer behind. */
export const curtainVertex = `
varying vec4 vSilk;
varying vec4 vPlace;
${course}
void main(){
  float a = position.x, h = position.y, back = position.z, swell = light.z*ease((petals.x-3.5)*2.);
  vec3 here = silk(onCourse(row(0, a).xy, a, clock.x), row(1, a).xy, a, h, clock.x, back, swell);
  // The cloth is thick where a fold turns and lies over itself.
  float b = a+.006, c = a-.006;
  float wide = abs(silk(onCourse(row(0, b).xy, b, clock.x), row(1, b).xy, b, h, clock.x, back, swell).x-silk(onCourse(row(0, c).xy, c, clock.x), row(1, c).xy, c, h, clock.x, back, swell).x)/.012;
  vSilk = vec4(a, h, here.z, clamp(1.66/(wide+.75)/2.2, 0., 1.));
  vPlace = vec4(here.xy, back, wide);
  gl_Position = clipPoint(here.xy, 215.);
}
`
export const curtainFragment = `
varying vec4 vSilk;
varying vec4 vPlace;
${course}
${noise}
void main(){
  float a = vSilk.x, h = vSilk.y, thick = vSilk.w, back = vPlace.z, t = clock.z;
  float fold = .5+.5*cos(vSilk.z-.5), thread = smoothstep(.25, .75, noise(vec2(a*120., h*.7-.05*t))), fray = cloud(vec2(a*13., h*2.6)+back*5.);
  float hem = bell((abs(h-.03))*22.);
  vec2 off = (vPlace.xy-vec2(.175, .665))*vec2(ASPECT, 1.); float near = exp(-7.*(off.x*off.x*.55+off.y*off.y));
  vec3 color = mix(mix(${paint(220, 112, 206)}, ${paint(164, 110, 232)}, smoothstep(.03, .42, h)), ${paint(128, 136, 244)}, smoothstep(.25, .85, h));
  color = mix(color, ${paint(255, 164, 190)}, near*.72);
  color = mix(color, ${paint(255, 236, 246)}, min(fold*(.24+.20*near)+hem*.08+thread*fold*.12, .60));
  float body = exp(-.70*h)*smoothstep(0., .05, h)*(1.-smoothstep(.62, 1., h));
  float opened = smoothstep(0., .17, front(reached())-a-.01+(fray-.5)*.16+h*.05);
  float k = petals.y < 0. ? 0. : ease(petals.y/4.2), left = (1.-h)*.50+(1.-smoothstep(.84, 1., a))*.12+fray*.55, stays = petals.y < 0. ? 1. : smoothstep(0., .55, left-(sqrt(k)*1.90-.75));
  float alpha = (body*(.58+.42*thick)*mix(.35, 1., smoothstep(.0, .9, vPlace.w))*(1.06-.20*fold)*(.86+.24*thread)+hem*.14)*smoothstep(.50, .62, a)*opened*stays*(1.+.04*light.z)*mix(1., .55, back)*mix(.62, 1., petals.w);
  gl_FragColor = vec4(color, min(alpha, .84));
  if (gl_FragColor.a < .002) discard;
  #include <colorspace_fragment>
}
`
/** A faint tint that binds the petals of the river together. position.x runs along the course, position.y across it. */
export const riverVertex = `
varying vec2 vAt;
${course}
void main(){
  float s = position.x, a = max(s-.004, 0.), b = s+.004; vec4 at = row(0, s);
  vec2 here = onCourse(at.xy, s, clock.x), go = normalize((onCourse(row(0, b).xy, b, clock.x)-onCourse(row(0, a).xy, a, clock.x))*vec2(ASPECT, 1.));
  vAt = position.xy;
  gl_Position = clipPoint(here+vec2(-go.y, go.x)*position.y*row(1, s).w/vec2(ASPECT, 1.), exp(at.z)*.97);
}
`
export const riverFragment = `
varying vec2 vAt;
${course}
${noise}
void main(){
  float a = vAt.x, d = vAt.y, age = reached(), core = exp(-22.*d*d), th = smoothstep(.30, .75, cloud(vec2(a*42.-1.9*petals.x, d*3.2+a*9.)));
  float tail = ramp(age, vec4(6.6, 10., 13., 14.5), vec4(0., .50, .62, .70));
  float alpha = (exp(-3.6*d*d)*(1.-smoothstep(.7, 1., abs(d)))*(.16+.34*th)+core*.14)*smoothstep(.05, .18, a)*(1.-smoothstep(.50, .60, a))*smoothstep(0., .09, front(age)-a-.02+(th-.5)*.03)*smoothstep(0., .10, a-tail+.10*(1.-smoothstep(6.6, 7.4, age)));
  alpha *= .55*(petals.y < 0. ? 1. : 1.-ease(petals.y/1.6))*mix(.45, 1., petals.w);
  gl_FragColor = vec4(mix(${paint(220, 146, 226)}, ${paint(255, 230, 244)}, core*.45+th*.30), alpha);
  if (alpha < .002) discard;
  #include <colorspace_fragment>
}
`
