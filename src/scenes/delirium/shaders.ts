// Both passes work in the display colours of the untagged concept texture.
export const cityVertex = /* glsl */ `
varying vec3 point;
varying vec2 facade;
varying float facing;
void main() {
  point = position;
  facade = uv;
  facing = normal.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

const noise = /* glsl */ `
float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031, .1030, .0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}`

export const cityFragment = /* glsl */ `
varying vec3 point;
varying vec2 facade;
varying float facing;
${noise}
void main() {
  // UVs encode the design and the building seed in the integer part.
  float style = floor(facade.x * .5);
  vec2 wall = vec2(mod(facade.x, 2.), fract(facade.y) * 2.);
  float seed = floor(facade.y);
  float farBank = smoothstep(-60., 110., -point.z);
  float shade = hash(vec2(seed, 1.));
  vec3 base = mix(vec3(.083,.065,.23), vec3(.28,.19,.53), farBank);
  base += vec3(.095,.043,.11) * (.55 + .6 * facing + .5 * shade);
  base += vec3(.13,.05,.16) * exp(-point.y / 22.);

  vec2 grid = vec2((point.x + point.z * .43) / 2.18, point.y / (2.6 + shade));
  float row = hash(vec2(floor(grid.y), seed));
  float lit = hash(floor(grid) + seed);
  float panes = step(.39, fract(grid.y)) * step(.32, fract(grid.x));
  float light = panes * smoothstep(.53,.92,lit + .18 * row);
  vec3 tint = mix(vec3(.54,.63,1.),vec3(1.,.57,.86),smoothstep(.43,.85,shade));
  float edge = min(wall.x, 1.-wall.x);
  if (style == 1.) {
    light += .65 * step(.76, fract(grid.y)) * step(.41, row);
    light += .83 * step(.956, wall.x);
  } else if (style == 2.) {
    light += .72 * step(.87, fract(wall.x * 3.)) * step(.24, shade);
  } else if (style == 3.) {
    light += .8 * step(edge,.11) + .55 * wall.y;
  } else if (style == 4.) {
    light = .36 + .62 * step(.9, fract(point.y / 8.));
  } else if (style == 5.) {
    light = 1.55;
    tint = mix(vec3(.81,.73,1.),vec3(1.,.58,.72),shade);
  }
  light += .9 * step(.989, wall.y) * step(.22,shade);
  vec3 colour = base + tint * light * (.62 + .46 * row) * (1. - .55 * farBank);
  gl_FragColor = vec4(colour, 1.);
}`

export const landscapeVertex = /* glsl */ `
attribute vec2 edges;
varying vec2 pixel;
varying vec2 margin;
void main() {
  pixel = vec2(position.x, 941. - position.y);
  margin = edges;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

const surface = /* glsl */ `
uniform sampler2D art;
varying vec2 pixel;
varying vec2 margin;
vec3 paint(vec2 p) {
  return texture2D(art, vec2(p.x / 1672., 1. - p.y / 941.)).rgb;
}
float orbit(float x) {
  float t = x / 1672.;
  return 385. - 374. * t + 176. * t * t;
}
`

// Continue the night sky behind the cloud bank without the silhouettes below.
const sky = /* glsl */ `${surface}
void main() {
  float gap = pixel.y - orbit(pixel.x);
  vec3 dusk = mix(vec3(.22,.16,.62), vec3(1.,.59,.81), smoothstep(28.,220.,gap));
  gl_FragColor = vec4(mix(paint(pixel), dusk, smoothstep(14.,33.,gap)), 1.);
}`

const clouds = /* glsl */ `${surface}
void main() {
  float gap = pixel.y - orbit(pixel.x);
  // Continue a clear patch of the same clouds behind both crowns and trunks.
  float right = 1560. + 125. * smoothstep(375.,484.,pixel.y);
  float fill = smoothstep(1140.,1232.,pixel.x) * (1. - smoothstep(right, right + 94., pixel.x));
  vec2 clear = vec2(860. + (pixel.x - 1420.) * .81, pixel.y);
  clear.y += (orbit(clear.x) - orbit(pixel.x)) * (1. - smoothstep(80.,300.,gap));
  clear.y = min(clear.y, 540.);
  vec2 cloud = pixel - vec2(0., max(0., 7. - margin.y));
  vec3 bank = mix(paint(cloud), paint(clear), fill);
  float haze = max(smoothstep(477.,590.,pixel.y) * fill,1. - smoothstep(-42.,8.,margin.y));
  vec3 colour = mix(bank,vec3(1.,.59,.82),haze);
  gl_FragColor = vec4(colour, smoothstep(15.,32.,gap));
}`

// Light the three mountain meshes separately. A common haze at the bay
// softens their feet. The original small buildings aren't part of the ranges.
const mountain = /* glsl */ `${surface}
${noise}
uniform float distanceBand;
float rock(vec2 p) {
  vec2 f = smoothstep(0.,1.,fract(p)), i = floor(p);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main() {
  float x = pixel.x, h = margin.y;
  vec2 p = vec2(x - .96 * pixel.y, pixel.y) * vec2(.053,.019);
  float rough = .48 * rock(p) + .32 * rock(p * 2.48) + .2 * rock(p * 6.1);
  float east = smoothstep(420.,1350.,x);
  float mist = exp(-h / 22.);
  vec3 base = mix(vec3(.067,.056,.208),vec3(.29,.16,.52),distanceBand);
  base += east * vec3(.33,.145,.24) * (.36 + distanceBand);
  base += (rough - .46) * vec3(.064,.046,.13) * smoothstep(2.,36.,h);
  vec3 haze = mix(vec3(.42,.32,.82),vec3(1.,.62,.86),east);
  vec3 colour = mix(base,haze,mist * (.46 + .32 * distanceBand));
  gl_FragColor = vec4(colour, smoothstep(0.,2.4,margin.x));
}`

const lights = /* glsl */ `${surface}
uniform sampler2D harbour;
uniform float aspect;
uniform float left;
uniform float span;
vec2 harbourPoint() {
  float portrait = 1. - smoothstep(.55, 1.77, aspect);
  float scale = mix(1., .57, portrait);
  float width = max(990., min(aspect, 1.777) * 941. / scale);
  float screenX = (pixel.x / 1672. - left) / span;
  return vec2((screenX - .19) * width + 319., (617. - pixel.y) / scale);
}
float visibility(vec2 p) {
  float coast = .806 + min(p.y, 0.) * .00185;
  return (1. - smoothstep(694.,738.,p.x)) * (1. - smoothstep(coast - .045,coast,pixel.x / 1672.));
}
vec3 promenade(vec2 p) {
  return vec3(.21,.12,.21) * exp(-abs(p.y) / 5.) * smoothstep(0.,60.,p.x);
}
`

// Premultiplied light lets the glow extend past the opaque tower edges.
const harbour = /* glsl */ `${lights}
void main() {
  vec2 p = harbourPoint();
  if (p.x < 0. || p.x > 750. || p.y > 310.) discard;
  vec2 uv = p / vec2(800.,320.);
  vec4 city = texture2D(harbour, uv);
  vec3 glow = textureLod(harbour, uv, 3.).rgb;
  vec3 haze = textureLod(harbour, uv, 5.).rgb;
  gl_FragColor = visibility(p) * vec4(city.rgb + .22 * glow + .13 * haze + promenade(p),city.a);
}`

const water = /* glsl */ `${lights}
${noise}
void main() {
  // Carry the open water under the rocks on the right.
  float rocks = smoothstep(1110., 1170., pixel.x) * (1. - smoothstep(658.,665.,pixel.y));
  rocks *= max(smoothstep(635.,642.,pixel.y),smoothstep(1240.,1280.,pixel.x));
  vec3 colour = mix(paint(pixel), paint(vec2(1110. - .55 * (pixel.x - 1110.), pixel.y)),rocks);
  vec2 p = harbourPoint();
  float d = -p.y;
  if (p.x >= 0. && p.x < 750. && d < 180.) {
    float ripple = hash(vec2(floor(d * .83), 17.)) - .5;
    float swell = sin(d * .58 + .005 * p.x) + ripple;
    vec2 mirror = vec2(p.x + swell * (1. + d * .075), d * (1.37 + .46 * ripple));
    vec3 reflection = textureLod(harbour, mirror / vec2(800.,320.), 1.4 + .014 * d).rgb;
    float strength = (.55 + .42 * swell) * exp(-d / 79.);
    colour += visibility(p) * ((1. - colour) * strength * reflection * (1. - smoothstep(98.,165.,d)) + promenade(p));
  }
  gl_FragColor = vec4(colour, 1.);
}`

const sand = /* glsl */ `${surface}
void main() { gl_FragColor = vec4(paint(pixel), 1.); }`

const headland = /* glsl */ `${surface}
void main() {
  vec3 colour = paint(pixel);
  float shade = 1. - smoothstep(.14,.44,colour.r);
  gl_FragColor = vec4(colour, max(shade,smoothstep(2.,15.,margin.x)));
}`

const palm = /* glsl */ `${surface}
void main() {
  // The painted fronds are much darker than either the violet or pink clouds.
  vec3 colour = paint(pixel);
  float pink = smoothstep(246., 384.,pixel.y);
  float shadow = 1. - smoothstep(.146 + .14 * pink,.34 + .33 * pink,max(colour.r,colour.b * .63));
  vec3 leaf = mix(vec3(.06,.045,.16), min(colour,vec3(.2,.12,.33)),.62);
  gl_FragColor = vec4(leaf,shadow);
}`

export const materials = {
  sky, clouds, farRange: mountain, nearRange: mountain, islands: mountain,
  harbour, water, sand, headland, distantPalm: palm, tallPalm: palm,
}
