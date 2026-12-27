// Shared shader code. Metres, y up, the city runs down -z. Colours are linear light; frame.ts
// turns the finished picture into screen colours.

export const noise = /* glsl */`
float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float clouds(vec3 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return v / .97; }`

// The picture holds light far brighter than white. Stored as c / (1 + c), a pixel half covered by a
// neon tube comes out half as bright, so edges stay smooth; reading it back undoes this.
export const pack = /* glsl */`
vec3 pack(vec3 c) { return c / (1. + max(c.r, max(c.g, c.b))); }
vec3 unpack(vec3 c) { return c / max(1. - max(c.r, max(c.g, c.b)), .02); }`

// Two layers of haze that thin out with height, solved along the line of sight, so towers sink
// into blue at street level and violet further up.
export const haze = /* glsl */`
${pack}
float layer(float density, float height, float up, float far) {
  float a = up / height; a = abs(a) < 1e-5 ? 1e-5 : a;
  return density * exp(-cameraPosition.y / height) * (1. - exp(clamp(-a * far, -60., 20.))) / a;
}
uniform float mist; // how brightly the haze itself glows
vec3 haze(vec3 colour, vec3 ray, float far) {
  float up = ray.y / length(ray), reach = min(far, 1600.);
  float clear = exp(-clamp(layer(.00085, 95., up, reach) + layer(.0010, 22., up, reach), 0., 30.));
  if (far > 840. && up > .19) clear = max(clear, .55);
  float low = clamp(.5 - (cameraPosition.y + up * min(reach, 700.)) / 130., 0., 1.);
  return pack(colour * clear + mix(vec3(.050, .042, .20), vec3(.10, .16, .52), low) * (1. - clear) * .85 * mist);
}`

export const sky = /* glsl */`
vec3 skyColour(float h) {
  vec3 c = mix(vec3(.21, .095, .38), vec3(.145, .072, .33), clamp(h / .16, 0., 1.));
  c = mix(c, vec3(.030, .030, .13), clamp((h - .16) / .22, 0., 1.));
  return mix(c, vec3(.008, .012, .05), clamp((h - .38) / .37, 0., 1.)) * .8;
}`

/** Points along the flying dragon's body that throw light. */
export const DRAGON_LIGHTS = 6

// Light that reaches walls: the sky, the moon, the streets' glow from below, and the big signs.
export const lighting = /* glsl */`
vec3 lamp(vec3 at, vec3 aim, vec3 power, vec3 p, vec3 n) {
  vec3 to = at - p; float d2 = dot(to, to) + 25.; to /= sqrt(d2);
  return power * max(dot(n, to), 0.) * max(-dot(aim, to), 0.) / (9.87 * d2);
}
// The flying dragon: points along its body and how brightly each shines (0 while it sleeps).
uniform vec4 dragonLights[${DRAGON_LIGHTS}]; uniform float signLit;
float dragonNear = 0.; // set by dragonGlow: 1 right beside the body, 0 some 40 m away
vec3 dragonGlow(vec3 p, vec3 n) {
  float sum = 0.;
  if (dragonLights[0].w > 0.) for (int i = 0; i < ${DRAGON_LIGHTS}; i++) {
    vec3 to = dragonLights[i].xyz - p; float d2 = dot(to, to) + 60., w = dragonLights[i].w;
    sum += w * max(dot(n, to) * inversesqrt(d2) * .75 + .25, 0.) / d2; dragonNear = max(dragonNear, w * exp(d2 * -.0022));
  }
  return vec3(1., .13, .06) * sum * ${(8 / 6).toFixed(3)};
}
vec3 light(vec3 p, vec3 n) {
  vec3 e = mix(vec3(.05, .05, .16), vec3(.055, .042, .17), n.y * .5 + .5) * .7;
  e += vec3(.5, .62, 1.) * .15 * max(dot(n, vec3(-.436, .533, .726)), 0.);
  if (p.z > -30.) return e * vec3(.16, .15, .13) + lamp(vec3(69., 27., -104.), vec3(.893, -.158, -.42), vec3(1.1, .16, .95) * 9000., p, n) * step(.9, n.y) + dragonGlow(p, n) * 260.; // the roof itself hides the streets
  e += lamp(vec3(0., -75., -110.), vec3(0., .98, -.196), vec3(.16, .36, 1.) * 260000., p, n);
  e += lamp(vec3(-10., -70., -270.), vec3(.14, .98, -.14), vec3(.55, .16, 1.) * 800000., p, n);
  e += lamp(vec3(69., 27., -104.), vec3(.893, -.158, -.42), vec3(1.1, .16, .95) * 13000., p, n);
  e += lamp(vec3(-62., 10., -92.), vec3(-.083, -.164, -.983), vec3(.1, .95, 1.4) * 10000., p, n);
  vec3 sign = vec3(41., 53., -154.) - p; float d2 = dot(sign, sign) + 90.;
  return e + dragonGlow(p, n) * 300. + vec3(1., .13, .06) * 150. * signLit / d2 * max(dot(n, sign) / sqrt(d2) * .5 + .5, 0.);
}`
