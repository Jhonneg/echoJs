import { LinearMipmapLinearFilter, OrthographicCamera, WebGLRenderTarget } from 'three'

// Layer 0 is visible to the main and reflected cameras. Only the flat picture
// also belongs to layer 2. The light pass must never include its own receivers.
const lightLayer = 2
export const pictureLayers = 1 | (1 << lightLayer)

export function createScreenLight() {
  // Frame the picture just inside the black rim, independently of the viewer.
  const camera = new OrthographicCamera(-270, 270, 205, -205, 1, 50)
  camera.position.set(-81, 7, 0)
  camera.layers.set(lightLayer)
  const target = new WebGLRenderTarget(128, 96, {
    depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
  })
  return { camera, target }
}

export const cabinetVertex = `
varying vec2 atlas;
varying vec3 local;
void main() {
  atlas = uv;
  local = position - vec3(-81., 7., 0.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

export const cabinetFragment = `
uniform sampler2D artwork;
uniform sampler2D screenLight;
varying vec2 atlas;
varying vec3 local;
void main() {
  vec3 base = texture2D(artwork, atlas).rgb;
  // Follow the rounded lip, then spread a much softer tint over the silver trim.
  vec2 q = abs(local.xy) - vec2(206., 142.);
  float edge = max(0., length(max(q, 0.)) - 74.);
  float lip = exp(-edge / 16.);
  float trim = exp(-edge / 70.) * smoothstep(.006, .16, base.g);
  float front = smoothstep(-56., -30., local.z);
  vec2 sampleAt = clamp(.5 + local.xy / vec2(650., 510.), .1, .9);
  // Broad mip levels average away individual snow grains and scanlines.
  vec3 light = textureLod(screenLight, sampleAt, 4.5 - lip).rgb;
  vec3 spill = light * (.093 * lip + .066 * trim) * front;
  gl_FragColor = vec4(base + spill, 1.);
  #include <colorspace_fragment>
}`
