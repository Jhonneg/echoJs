import { MAX_STREAKS } from './streaks.ts'

// Custom materials share a display-referred synthwave palette, including the reflection pass.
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
uniform vec3 cityLights;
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
  float roof = step(.989, wall.y) * step(.22,shade);
  light += .9 * roof;
  vec3 colour = base + tint * light * (.75 + .52 * row) * (1. - .55 * farBank);
  colour += vec3(.16,.09,.24)*(.52+.44*row+.41*shade) + vec3(.68,.39,.62)*exp(-point.y*.35);
  // Warm spill from the quay fades up the lower floors. Use the existing
  // building and row seeds so groups of windows light together in both views.
  float quay = exp(-max(point.y, 0.) / 24.) * (.65 + .55 * shade);
  float rooms = smoothstep(.0, .65, cityLights.y - .34 * row);
  float windows = panes * smoothstep(.15, .55, lit) * rooms;
  float trim = max(roof, 1. - smoothstep(.04, .12, edge));
  float crown = smoothstep(.66, 1., wall.y);
  // Roll off overlapping highlights above the existing window colour.
  // Adding any band can only brighten the skyline.
  colour *= .5 + .3*step(.55,hash(vec2(seed,7.))) + .35*cityLights.y;
  vec3 knee = max(colour, .70);
  colour += cityLights.x * vec3(.83,.14,.29) * quay;
  colour += tint * (.78 * windows + .07 * rooms);
  colour += cityLights.z * vec3(.18,.66,.94) * (trim * .85 + crown * .23);
  vec3 bright = max(colour - knee, 0.);
  colour = min(colour, knee) + bright / (1. + 2.8 * bright);
  gl_FragColor = vec4(colour, 1.);
}`

export const solidVertex = /* glsl */ `
varying vec3 world;
varying vec3 face;
void main() {
  vec4 p = modelMatrix * vec4(position,1.);
  world = p.xyz;
  face = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * p;
}`

export const stoneFragment = /* glsl */ `
varying vec3 world;
varying vec3 face;
uniform float distanceBand;
uniform vec3 bay;
void main() {
  if (cameraPosition.y < 0. && world.y < 0.) discard;
  vec3 n = normalize(face);
  float rim = pow(1. - abs(dot(n, normalize(cameraPosition - world))), 3.);
  float light = max(0.,dot(n,normalize(vec3(-.67,.44,-.62))));
  float warmth = smoothstep(-.76,.32,world.x / -world.z);
  float range = max(distanceBand,0.);
  vec3 rock = vec3(.046,.033,.138) + vec3(.21,.11,.38)*range;
  rock += vec3(.18,.04,.085)*warmth*range;
  rock += (.032+.067*range)*vec3(.72,.41,1.)*(light+.36*rim);
  vec3 haze = mix(vec3(.41,.32,.9),vec3(1.,.54,.84),warmth);
  rock *= mix(.42,.6,range);
  haze = mix(haze, vec3(.36,.3,1.), .6*bay.x);
  rock = mix(rock,haze,exp(-max(0.,world.y)/6.)*(.2+.5*range));
  if (distanceBand < 0.) {
    rock = vec3(.038,.031,.115) + vec3(.12,.051,.155)*(light*.74+rim*.34);
    rock += vec3(.32,.15,.27)*light*rim;
    if (distanceBand < -1.5) rock *= vec3(.55,.65,.72);
  }
  gl_FragColor = vec4(rock,1.);
}`

export const streakProjection = /* glsl */ `
uniform vec2 skyScale;
uniform vec4 streaks[${MAX_STREAKS}];
float streakLean(float height) { return .045 * (height - .4); }
`

// A luminous ring on the inside of the sky sphere, behind a bank of
// volumetric clouds. Integrate through the bank from the camera outwards.
export const skyFragment = /* glsl */ `
varying vec3 world;
uniform highp sampler3D volume;
uniform vec3 cloudDrift[4];
uniform vec2 arcLight;
uniform vec3 bay;
uniform vec3 atmosphere;
${streakProjection}
${noise}
// Where the bank is too thin to show, stop before the finer detail that
// could not lift it above the threshold.
float field(vec3 p, float least) {
  vec3 q = p/64.;
  float f = texture(volume,q      + cloudDrift[0]).r*.49
          + texture(volume,q*2.13 + cloudDrift[1]).r*.27;
  if (f + .24 < least) return 0.;
  f += texture(volume,q*4.39 + cloudDrift[2]).r*.155;
  if (f + .085 < least) return 0.;
  return f + texture(volume,q*9.14 + cloudDrift[3]).r*.085;
}
// A huge world, seen from close by. Only its upper cap clears the horizon.
// Its weather borrows slow components of the cloud drift, matched to each
// layer's scale so they travel together. They wrap where the volume repeats.
vec3 surface(vec2 p, bool mirror) {
  vec3 n = vec3(p, sqrt(max(0.,1.-dot(p,p))));
  vec3 axis = normalize(vec3(-.10,.94,-.33));
  vec3 side = normalize(cross(axis,vec3(0.,0.,1.)));
  float lon = dot(n,side), lat = dot(n,axis);
  // Seen this close, the bands need fine detail to look far away.
  vec3 q = vec3(lon*26.,lat*120.,3.1);
  vec3 w = q/64.;
  float warp = texture(volume,w - vec3(cloudDrift[0].y,0.,0.)).r*.6
             + texture(volume,w*2.13 - vec3(cloudDrift[1].y,0.,0.)).r*.4 - .5;
  w = (q*vec3(3.1,3.4,1.) + warp*5.)/64.;
  float curl = texture(volume,w + vec3(cloudDrift[0].x,0.,0.)).r - .5;
  // The water blurs anything finer.
  if (!mirror) {
    curl = curl*.56 + (texture(volume,w*2.13 + vec3(cloudDrift[1].x,0.,0.)).r-.5)*.29
         + (texture(volume,w*5.1 + vec3(cloudDrift[2].x,0.,0.)).r-.5)*.20;
  } else curl *= .7;
  float y = lat*190. + warp*3.4 + curl*1.8;
  float bands = .5+.34*sin(y)+.24*sin(y*.43+1.7);
  float thin = sin(y*4.3+curl*5.);
  float t = clamp(bands+.10*thin+.42*curl,0.,1.);
  vec3 c = mix(vec3(.05,.03,.27),vec3(.30,.10,.70),smoothstep(.05,.45,t));
  c = mix(c,vec3(.96,.22,.70),smoothstep(.45,.75,t));
  c = mix(c,vec3(1.,.70,.90),smoothstep(.76,1.,t));
  return c;
}
void main() {
  vec3 ray = normalize(world-cameraPosition);
  float h = ray.y;
  float east = smoothstep(-.91,.22,ray.x);
  vec3 night = vec3(.024,.026,.103);
  float sunset = exp(-max(0.,h)*5.8);
  vec3 colour = mix(night,vec3(.42,.16,.87), sunset);
  colour = mix(colour,vec3(1.,.39,.76), (1.-smoothstep(.02,.31,h))*(.46+.54*east));
  colour = mix(colour,vec3(1.,.68,.83),exp(-abs(h-.008)*23.)*(.57+.43*east));
  // Centre the low light above the existing pink reflection in the bay.
  vec2 dusk = (ray.xy - vec2(.106,.075)) * vec2(3.2,9.);
  float warmth = atmosphere.x * exp(-dot(dusk,dusk));
  colour = mix(colour, vec3(1.,.84,.63), warmth);
  vec2 stars = ray.xy*126.;
  float key = hash(floor(stars));
  float spark = length(fract(stars)-.5);
  colour += vec3(.54,.64,1.)*exp(-spark*spark*73.)*smoothstep(.957,1.,key)*.43;
  bool mirror = cameraPosition.y < 0.;
  // The water holds its own, nearer planet. Its rim fits inside the bay.
  vec2 centre = mirror ? vec2(.10,-2.19) : vec2(.62,-4.79);
  float radius = mirror ? 2.4 : 5.2;
  vec2 disc = (ray.xy/-ray.z-centre)/radius;
  float edge = (length(disc)-1.)*radius;
  float shown = mirror ? bay.y : bay.x;
  // Light spreads down from the rim until the whole world shows.
  float spread = smoothstep(0.,1.,2.4*shown + min(edge,0.)*(mirror ? 6. : 3.4)*(1.-shown));
  float body = shown*(2.-shown)*spread*smoothstep(.002,-.002,edge);
  if (body > .002) {
    vec3 land = surface(disc,mirror);
    float limb = exp(edge*(mirror ? 9. : 7.));
    land *= .82+.38*limb;
    land = mix(land,vec3(.30,.42,1.),.6*exp(edge*34.));
    land = mix(land,vec3(1.,.42,.76),exp(-max(0.,h)*(mirror?30.:19.))*.7);
    colour = mix(colour,land,body*.94);
  }
  float arc = abs(edge)*.85;
  // Ease the line off over the lit planet so the rim keeps its colour.
  float arcGain = (mirror ? .25+.9*shown : 1.) * (1. - .3*body);
  // Widen the luminous line around its fixed centre. The slower violet
  // halo stays behind the clouds, even when both responses peak.
  // Exponential width is the reciprocal of falloff. Boost only the
  // bass-driven change in width by 50%, preserving the resting line.
  vec2 rest = vec2(58., 112.);
  vec2 change = vec2(12., 24.) * arcLight.x;
  vec2 falloff = (rest - change) / (1. + .5 * change / rest);
  float glow = arcLight.y;
  vec3 halo = vec3(.095,.054,.75) + glow * vec3(.15,.085,.19);
  colour += arcGain * halo * exp(-arc * (edge > 0. ? 14. - 4. * glow : 21.));
  colour += arcGain * vec3(.13,.28,1.) * exp(-arc * falloff.x);
  colour += arcGain * vec3(.59,.63,.91) * exp(-arc * falloff.y);
  for (int i=0;i<5;i++) {
    float k = float(i);
    vec2 d = ray.xy-vec2(-.47+.255*k+.053*sin(k*4.),.398+.062*sin(2.13*k));
    float beam = exp(-abs(d.x)*1500.-abs(d.y)*31.);
    float core = exp(-length(d*vec2(560.,64.)));
    colour += vec3(.59,.53,1.)*(beam*.58 + core*1.9 + .21*exp(-length(d)*54.));
  }
  // Tilt the whole path so the bright tip and its tail fall along the
  // same line, behind the clouds, in both cameras.
  vec2 sky = ray.xy / -ray.z;
  sky.x -= streakLean(sky.y);
  float width = max(.0011, .88 * fwidth(sky.x));
  if (h > .08 && streaks[0].w > 0.) {
    for (int i=0; i<${MAX_STREAKS}; i++) {
      vec4 trail = streaks[i];
      if (trail.w <= 0.) break;
      vec2 d = sky - trail.xy * skyScale;
      if (abs(d.x) > .03 || d.y < -.047 || d.y > trail.z) continue;
      float tail = smoothstep(-.003,.004,d.y) * (1. - smoothstep(0.,trail.z,d.y));
      float line = exp(-abs(d.x) / width) * tail;
      float head = exp(-length(d) / (1.7 * width));
      // Fade the glow before the bounds check cuts it off below the tip.
      float radius = length(d * vec2(1.,.64));
      float glow = exp(-radius * 166.) * (1. - smoothstep(.012,.03,radius));
      colour += trail.w * (vec3(.68,.62,1.) * line + vec3(1.,.94,1.) * head
                         + vec3(.45,.26,1.) * glow);
    }
  }
  // The planet shines through a thinner bank, clear above the lower sky.
  float veil = mix(.72, mirror ? .05 : .46*(1.-smoothstep(.12,.27,h)), shown);
  if (h < .44 && h > 0. && veil > .004) {
    float through = 1.;
    vec3 cloud = vec3(0.);
    for (int i=0;i<16;i++) {
      vec3 p = cameraPosition + ray*(650. + float(i)*20.);
      float band = (p.y - 121. - .064*p.x - 18.*sin(.008*p.x))/89.;
      float shape = 1.-band*band;
      if (shape < -.55) continue;
      vec3 q = p*vec3(.017,.034,.019);
      q.y -= q.x*.28;
      float least = .602 - shape*.165;
      float density = field(q,least) - least;
      if (density <= 0.) continue;
      float opacity = smoothstep(0.,.17,density)*veil;
      float lit = smoothstep(-.68,.77,band + .28 - density*3.2);
      vec3 tint = mix(vec3(.10,.035,.36),vec3(1.,.24,.62),smoothstep(.08,.95,lit));
      tint = mix(tint,mix(vec3(.16,.05,.42),vec3(1.,.34,.74),lit),shown);
      tint += vec3(.22,.19,.19)*smoothstep(.65,1.,lit);
      tint = mix(tint,vec3(1.,.59,.8),1.-smoothstep(.04,.155,h));
      // Warm light reaches the underside. Pick out the sunlit folds and
      // thin upper wisps using the density already sampled for this layer.
      tint = mix(tint, vec3(1.,.72,.54), warmth * (1. - .65 * lit));
      tint += atmosphere.y * lit * lit * vec3(.19,.34,-.055);
      float wisp = smoothstep(.08,.65,band) * (1. - opacity);
      tint += atmosphere.z * wisp * vec3(-.24,.06,.36);
      cloud += tint*opacity*through;
      through *= 1.-opacity;
      if (through < .015) break;
    }
    colour = colour*through+cloud;
  }
  gl_FragColor = vec4(colour,1.);
}`
