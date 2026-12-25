import { liquid } from './liquid'

// The plane shares the cabinet's texture atlas. Work in local picture
// coordinates so the raster stays attached to the tube in both camera passes.
export const vertex = `
varying vec2 atlas;
varying vec2 picture;
void main() {
  atlas = uv;
  picture = (uv * vec2(1672., 941.) - vec2(468., 255.)) / vec2(574., 446.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

export const fragment = `
uniform sampler2D artwork;
uniform float seconds;
uniform sampler2D broadcast;
uniform bool onAir;
uniform bool liquidChannel;
uniform vec3 bands;
uniform float programTime;
varying vec2 atlas;
varying vec2 picture;

${liquid}

float hash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z) - .5;
}

// Horizontal pairs of samples give the snow its short analog streaks.
// Retain a trace of the previous field to soften each change.
float snow(vec2 cell, float field) {
  vec3 p = vec3(floor(cell), field);
  float grain = mix(hash(p), hash(p + vec3(1,0,0)), fract(cell.x));
  return grain + .18 * hash(p - vec3(0,0,1));
}

void main() {
  vec2 p = picture * 2. - 1.;
  vec2 raster = p * (1. + .035 * p.yx * p.yx);
  float field = floor(seconds * 24.);
  float row = raster.y * 104.;
  float width = fwidth(row);

  // A dim tracking band takes six seconds to pass. Its seam wraps off screen.
  float band = 1. - smoothstep(.01, .16, abs(raster.y - (1.3 - 2.6 * fract(seconds / 6.))));
  float line = hash(vec3(floor(row), field, 7.));
  float x = raster.x * 123. + line * (1. + 6. * band);
  float grain = snow(vec2(x, row), field);
  float fine = hash(vec3(floor(raster * vec2(246.,208.)), field));

  // Fade subpixel scanlines and phosphor stripes before they can alias.
  float scan = cos(6.283185 * row) * (1. - smoothstep(.30, .55, width));
  float stripe = raster.x * 110.;
  vec3 mask = cos(stripe * 6.283185 + vec3(0., 2.0944, 4.1888))
            * (1. - smoothstep(.24, .5, fwidth(stripe)));
  float detail = (.73 * grain + .24 * fine + .12 * line)
               * (1. - .65 * smoothstep(.8, 2., width));
  vec3 light = vec3(.37, .635, .84) + detail * vec3(.86, 1., 1.);
  if (onAir) {
    vec2 uv = .5 + .5 * raster;
    uv.x += line * (.001 + .004 * band);
    light = liquidChannel ? liquid(raster, programTime, bands) : texture2D(broadcast, uv).rgb;
    light += .02 * detail;
  }
  light *= 1. + .075 * scan + .038 * mask - .13 * band;
  light *= 1. - .13 * dot(p*p, p*p);

  // Preserve the irregular dark glass rim from the original front elevation.
  vec3 rim = textureLod(artwork, atlas, 2.).rgb;
  float opening = smoothstep(.065, onAir ? .26 : .48, rim.g);
  gl_FragColor = vec4(mix(onAir ? .18 * rim : rim, clamp(light, onAir ? .002 : .015, 1.), opening), 1.);
  #include <colorspace_fragment>
}`
