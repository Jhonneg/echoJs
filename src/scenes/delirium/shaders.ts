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
  vec3 colour = base + tint * light * (.75 + .52 * row) * (1. - .55 * farBank);
  colour += vec3(.16,.09,.24)*(.52+.44*row+.41*shade) + vec3(.68,.39,.62)*exp(-point.y*.35);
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
  rock = mix(rock,haze,exp(-max(0.,world.y)/9.)*(.44+.43*range));
  if (distanceBand < 0.) {
    rock = vec3(.038,.031,.115) + vec3(.12,.051,.155)*(light*.74+rim*.34);
    rock += vec3(.32,.15,.27)*light*rim;
    if (distanceBand < -1.5) rock *= vec3(.55,.65,.72);
  }
  gl_FragColor = vec4(rock,1.);
}`

// A luminous ring on the inside of the sky sphere, behind a bank of
// volumetric clouds. Integrate through the bank from the camera outwards.
export const skyFragment = /* glsl */ `
varying vec3 world;
uniform highp sampler3D volume;
uniform vec3 cloudDrift[4];
${noise}
float field(vec3 p) {
  vec3 q = p/64.;
  return texture(volume,q      + cloudDrift[0]).r*.49
       + texture(volume,q*2.13 + cloudDrift[1]).r*.27
       + texture(volume,q*4.39 + cloudDrift[2]).r*.155
       + texture(volume,q*9.14 + cloudDrift[3]).r*.085;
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
  vec2 stars = ray.xy*126.;
  float key = hash(floor(stars));
  float spark = length(fract(stars)-.5);
  colour += vec3(.54,.64,1.)*exp(-spark*spark*73.)*smoothstep(.957,1.,key)*.43;
  float arc = abs(dot(normalize(world),normalize(vec3(-.135,1.,.59)))+.185);
  colour += vec3(.095,.054,.75)*exp(-arc*19.) + vec3(.13,.28,1.)*exp(-arc*77.);
  colour += vec3(.59,.63,.91)*exp(-arc*155.);
  for (int i=0;i<5;i++) {
    float k = float(i);
    vec2 d = ray.xy-vec2(-.47+.255*k+.053*sin(k*4.),.398+.062*sin(2.13*k));
    float beam = exp(-abs(d.x)*1500.-abs(d.y)*31.);
    float core = exp(-length(d*vec2(560.,64.)));
    colour += vec3(.59,.53,1.)*(beam*.58 + core*1.9 + .21*exp(-length(d)*54.));
  }
  if (h < .44 && h > 0.) {
    float through = 1.;
    vec3 cloud = vec3(0.);
    for (int i=0;i<16;i++) {
      vec3 p = cameraPosition + ray*(650. + float(i)*20.);
      float band = (p.y - 121. - .064*p.x - 18.*sin(.008*p.x))/89.;
      float shape = 1.-band*band;
      if (shape < -.55) continue;
      vec3 q = p*vec3(.017,.034,.019);
      q.y -= q.x*.28;
      float density = field(q) + shape*.165 - .602;
      float opacity = smoothstep(0.,.22,density)*.64;
      float lit = smoothstep(-.68,.77,band + .28 - density*3.2);
      vec3 tint = mix(vec3(.19,.081,.57),vec3(1.,.28,.67),lit);
      tint += vec3(.22,.19,.19)*smoothstep(.65,1.,lit);
      tint = mix(tint,vec3(1.,.59,.8),1.-smoothstep(.04,.155,h));
      cloud += tint*opacity*through;
      through *= 1.-opacity;
    }
    colour = colour*through+cloud;
  }
  gl_FragColor = vec4(colour,1.);
}`
