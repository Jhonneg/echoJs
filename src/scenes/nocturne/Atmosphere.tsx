import { useEffect, useMemo } from 'react'
import { AdditiveBlending, Color, DataTexture, LinearFilter, SRGBColorSpace } from 'three'
import { STREET_SCALE } from './district'
import { vaporNoise } from './steam'
import { DOORWAY, HAZE } from './effects'
import { NOCTURNE_LIGHT_COLORS } from './lighting'

const haloVertex = `varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const haloFragment = `uniform vec3 glow;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float halo = exp(-dot(p * vec2(1.2, 1.0), p * vec2(1.2, 1.0)) * 3.5);
    halo *= 1.0 - smoothstep(0.65, 1.0, max(abs(p.x), abs(p.y)));
    gl_FragColor = vec4(glow * 0.28, halo);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
// NT16 haze: the same soft falloff, with its own strength (layers in front of the gate and
// glows at the fixtures).
const hazeFragment = `uniform vec3 glow;
  uniform float strength;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float haze = exp(-dot(p, p) * 3.0) * (1.0 - smoothstep(0.7, 1.0, max(abs(p.x), abs(p.y))));
    gl_FragColor = vec4(glow * strength, haze);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
// A beam of gate light lying along the floor: brightest at the gate, fading toward the camera.
const beamFragment = `uniform vec3 glow;
  uniform float strength;
  varying vec2 vUv;
  void main() {
    float across = (vUv.x - 0.5) * 2.0;
    float beam = exp(-across * across * 4.0) * vUv.y * vUv.y * (1.0 - smoothstep(0.96, 1.0, vUv.y));
    gl_FragColor = vec4(glow * strength, beam);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
const hazeProps = { blending: AdditiveBlending, transparent: true, depthWrite: false } as const

// Backlight the gap between buildings. Fade out at the pavement so the gate keeps
// its own pool of light. The bridge, cables and nearby walls occlude this layer.
const alleyFragment = `uniform vec3 glow;
  uniform float drift;
  ${vaporNoise}
  varying vec2 vUv;
  void main() {
    float x = (vUv.x - 0.5) * 2.0;
    float y = vUv.y;
    float height = smoothstep(.02, .23, y) * (1. - smoothstep(.46, 1., y));
    float haze = height * exp(-x * x * 3.8);
    // Slow stratified mist stays low behind the railway. A second octave
    // drifts past the first and breaks up the light along the pavement.
    vec2 p = vec2(3. * x - drift, y * 16.);
    float cloud = noise(p) * .65 + noise(p * 2. + vec2(drift, 1.7)) * .35;
    float bank = smoothstep(.0, .054, y) * (1. - smoothstep(.095, .32, y));
    bank *= (1. - smoothstep(.28, .72, abs(x))) * smoothstep(.15, .83, cloud);
    // Attenuate in linear light before display conversion. Otherwise the wet
    // pavement treats even dim ambient haze as a bright neon reflection.
    vec3 low = mix(vec3(.05,.48,.85), vec3(.51,.09,.56), smoothstep(-.52,.55,x));
    vec3 mist = glow * .14 * haze * (.55 + cloud);
    mist += low * bank * .15;
    gl_FragColor = vec4(mist, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// The station interior as a soft gradient: ceiling lights at the top, the open doorway brighter
// than the glazed screens beside it, and the floor falling away.
function interiorTexture() {
  const width = 32, height = 32, data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const across = Math.abs((x + .5) / width * 2 - 1), up = (y + .5) / height
    const door = 1 - .45 * Math.min(1, Math.max(0, (across - .5) / .14))
    const ceiling = .74 + .26 * Math.exp(-(((up - .8) / .12) ** 2)) - .22 * Math.max(0, .3 - up) / .3
    data.set([1, 1, 1].map(v => Math.round(255 * v * door * ceiling)).concat(255), (y * width + x) * 4)
  }
  const texture = new DataTexture(data, width, height)
  texture.colorSpace = SRGBColorSpace
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}
const { light, sign, spill } = DOORWAY

export function Atmosphere() {
  const interior = useMemo(() => interiorTexture(), [])
  useEffect(() => () => interior.dispose(), [interior])
  const fog = useMemo(() => new Color('#05070b'), [])
  const alley = useMemo(() => ({ glow: { value: new Color('#127bd6') }, drift: { value: 0 } }), [])
  const uniforms = useMemo(() => ({ glow: { value: new Color(0, 0, 0) } }), [])
  // Extra gate layers and the floor beam share the gate's colour (set by LightingDriver).
  const layers = useMemo(() => HAZE.gateLayers.slice(1).map(layer => ({ glow: uniforms.glow, strength: { value: layer.strength } })), [uniforms])
  const beam = useMemo(() => ({ glow: uniforms.glow, strength: { value: HAZE.beam.strength } }), [uniforms])
  // Fixture glows: colour times level, set each frame by LightingDriver.
  const fixtures = useMemo(() => ({
    magenta: { glow: { value: new Color(0, 0, 0) }, strength: { value: HAZE.fixtures.magenta.strength }, color: new Color(NOCTURNE_LIGHT_COLORS.magenta) },
    cyan: { glow: { value: new Color(0, 0, 0) }, strength: { value: HAZE.fixtures.cyan.strength }, color: new Color(NOCTURNE_LIGHT_COLORS.cyan) },
    bridge: { glow: { value: new Color(0, 0, 0) }, strength: { value: HAZE.fixtures.bridge.strength }, color: new Color(NOCTURNE_LIGHT_COLORS.magenta) },
  }), [])
  return <>
    <fog attach="fog" args={[fog, 17, 74]} />
    <group name="nocturne-atmosphere" scale={[STREET_SCALE,1,1]}>
    {/* Slow, local depth illumination; no shadows or fixture-onset coupling. */}
    <pointLight name="nocturne-depth-spill" position={[0, 2.8, -42]} color="#6e879c" intensity={0} distance={22} decay={2} />
    <mesh name="nocturne-haze-alley" position={[0, 6.5, -14]}>
      <planeGeometry args={[10, 13]} />
      <shaderMaterial uniforms={alley} vertexShader={haloVertex} fragmentShader={alleyFragment} {...hazeProps} />
    </mesh>
    {/* The station's lit interior and sign. Fog would turn their warm light grey, so they ignore it. */}
    <mesh name="nocturne-gate-light" position={[...light.center]}>
      <boxGeometry args={[light.size[0] / STREET_SCALE, light.size[1], light.size[2]]} />
      <meshStandardMaterial color="#060a0e" emissive="#000000" emissiveMap={interior} emissiveIntensity={1.4} roughness={0.9} metalness={0} toneMapped={false} fog={false} />
    </mesh>
    <mesh name="nocturne-gate-sign" position={[...sign.center]}>
      <boxGeometry args={[sign.size[0] / STREET_SCALE, sign.size[1], sign.size[2]]} />
      <meshStandardMaterial color="#060a0e" emissive="#000000" emissiveIntensity={1.4} roughness={0.9} metalness={0} toneMapped={false} fog={false} />
    </mesh>
    <pointLight name="nocturne-doorway-spill" position={[...spill.position]} intensity={0} distance={spill.distance} decay={2} />
    <mesh name="nocturne-gate-haze" position={[0, 2.8, -50.9]}>
      <planeGeometry args={[15, 11]} />
      <shaderMaterial uniforms={uniforms} vertexShader={haloVertex} fragmentShader={haloFragment}
        blending={AdditiveBlending} transparent depthWrite={false} />
    </mesh>
    {HAZE.gateLayers.slice(1).map((layer, i) => <mesh key={layer.z} name={`nocturne-haze-gate-${i + 1}`} position={[0, 2.6, layer.z]}>
      <planeGeometry args={[layer.width, layer.height]} />
      <shaderMaterial uniforms={layers[i]} vertexShader={haloVertex} fragmentShader={hazeFragment} {...hazeProps} />
    </mesh>)}
    <mesh name="nocturne-haze-beam" position={[0, 0.03, -51 + HAZE.beam.length / 2]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[HAZE.beam.width, HAZE.beam.length]} />
      <shaderMaterial uniforms={beam} vertexShader={haloVertex} fragmentShader={beamFragment} {...hazeProps} />
    </mesh>
    {(Object.keys(fixtures) as (keyof typeof fixtures)[]).map(name => {
      const f = HAZE.fixtures[name]
      return <mesh key={name} name={`nocturne-haze-${name}`} position={[...f.position]} userData={{ hazeColor: fixtures[name].color }}>
        <planeGeometry args={[...f.size]} />
        <shaderMaterial uniforms={{ glow: fixtures[name].glow, strength: fixtures[name].strength }} vertexShader={haloVertex} fragmentShader={hazeFragment} {...hazeProps} />
      </mesh>
    })}
    </group>
  </>
}
