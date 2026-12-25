// Project the reflected camera onto the ground. Roughness and contact shadows
// stay in world space as the reflected image moves across the floor.
export const vertex = `
varying vec3 world;
void main() {
  world = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
}`

export const fragment = `
uniform sampler2D mirror;
uniform sampler2D screenLight;
uniform mat4 reflectedView;
varying vec3 world;

float hash(vec2 p) {
  vec3 p3 = fract(p.xyx * vec3(.1031,.1030,.0973));
  p3 += dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float grain(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
             mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y);
}

void main() {
  vec2 p = world.xz;
  float fade = 1. - smoothstep(820., 1650., p.y);
  fade *= 1. - smoothstep(640., 1080., abs(p.x));
  fade *= smoothstep(-1150., -250., p.y);
  if (fade <= 0.) { gl_FragColor = vec4(0.,0.,0.,1.); return; }

  float pits = grain(p * vec2(.039, .062));
  float flecks = grain(p * vec2(.12, .094));
  float streak = grain(p * vec2(.12, .004));
  float rough = .27*pits + .26*flecks + .47*streak;
  vec4 projected = reflectedView * vec4(world,1.);
  vec2 uv = .5 + .5 * projected.xy / projected.w;
  vec2 texel = 1. / vec2(textureSize(mirror, 0));
  float spread = smoothstep(-60., 740., p.y);
  uv += texel * vec2((pits-.5)*3., (rough-.5)*16.) * spread;
  float lod = .4 + 2.4*spread;
  vec2 blur = vec2(0., texel.y * (1. + 12.*spread));
  vec3 reflected = textureLod(mirror, uv, lod).rgb * .4
    + textureLod(mirror, uv+blur, lod).rgb * .24
    + textureLod(mirror, uv-blur, lod).rgb * .24
    + textureLod(mirror, uv+2.*blur, lod).rgb * .12;
  float occlusion = smoothstep(-50., 130., p.y) + smoothstep(390., 515., abs(p.x));
  vec2 fromScreen = (p-vec2(-81.,100.))/vec2(535.,540.);
  // Nearby concrete catches the lower part of the tube. Farther out, the
  // whole picture contributes, with a broad falloff into the black floor.
  vec2 source = vec2(clamp(.5 + fromScreen.x * .42, .16, .84), .18 + .2 * spread);
  vec3 light = textureLod(screenLight, source, 4.6 + 1.4 * spread).rgb;
  vec3 spill = light * vec3(.052,.078,.107) * exp(-dot(fromScreen,fromScreen));
  vec3 colour = spill * min(occlusion,1.) + reflected * vec3(.57,.68,.83);
  // The tiny power lamp loses most of its red core at the blurred mip levels.
  colour.r += .9 * max(0., reflected.r - 1.2 * reflected.b);
  colour *= (.75 + .52*rough) * fade * fade;
  gl_FragColor = vec4(colour,1.);
  #include <colorspace_fragment>
}`
