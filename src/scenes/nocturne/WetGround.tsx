import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PlaneGeometry, ShaderMaterial, Vector2, Vector4 } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { GraphicsQuality } from '../../engine/quality'
import { GLOW_IDLE, STREAK, glowActivity, streakGlsl } from './effects'
import { STREET_SCALE } from './district'
import { rainPace } from './songShape'
import { RIPPLE, rippleField } from './ripples'

// NT16: bright reflections (the lit fixtures) also smear into long vertical streaks, as on wet
// asphalt. Wet patches hold coherent neon while the rough surface scatters it.
const wetShader = (quality: GraphicsQuality) => ({
  name: 'NocturneWetGround',
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    texel: { value: new Vector2(1 / 512, 1 / 512) },
    rainTime: { value: 0 },
    streakOn: { value: 0 }, // NT16: 0 while every light is off (nothing bright to streak)
    rippleOn: { value: 0 }, // NT20: 0 while no ring is active (the floor is then unchanged)
    ripples: { value: Array.from({ length: RIPPLE.slots }, () => new Vector4()) }, // x, z, radius, amplitude
  },
  vertexShader: `uniform mat4 textureMatrix;
    varying vec4 vReflection;
    varying vec3 vWorld;
    void main() {
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      vReflection = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `uniform sampler2D tDiffuse;
    uniform vec2 texel;
    uniform float rainTime;
    uniform float streakOn;
    uniform float rippleOn;
    uniform vec4 ripples[${RIPPLE.slots}];
    varying vec4 vReflection;
    varying vec3 vWorld;
    ${streakGlsl(STREAK[quality].taps)}
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
        mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
    }
    void main() {
      vec2 p = vWorld.xz;
      float pools = noise(p * vec2(1.1, 0.65)) * 0.7 + noise(p * 3.1) * 0.3;
      float puddle = smoothstep(.37, .56, pools);
      float streetX = abs(p.x) / ${STREET_SCALE};
      float edges = 1.0 - smoothstep(2.35, 2.66, streetX);
      puddle = max(puddle, 1.0 - smoothstep(1.3, 2.5, length(p * vec2(1.,.72)) + .45 * pools));
      float breakup = noise(p * vec2(9., 17.));
      float grain = noise(p * vec2(34., 51.));
      float nearField = smoothstep(-15., -3., p.y);
      float roughness = mix(.9, .32, puddle);
      vec2 uv = vReflection.xy / vReflection.w;
      // Small local impact rings and capillary waves scatter the reflected
      // signs. The zero-time branch leaves a still wet surface in reduced motion.
      float speck = 0.;
      if (rainTime > 0. && p.y > -15.) {
        vec2 cell = p * 2.5;
        vec2 id = floor(cell);
        float seed = hash(id);
        float cycle = rainTime * (.92 + seed * .76) + seed * 17.;
        float age = fract(cycle);
        // Change the landing point between showers. Keep each wave within
        // its cell, and fade before the next drop lands.
        vec2 landing = id + floor(cycle);
        vec2 offset = fract(cell) - .5 + .32 * (vec2(hash(landing), hash(landing + 27.)) - .5);
        float radius = length(offset);
        float dist = radius - .32 * (1. - (1.-age)*(1.-age));
        float wave = (1. - smoothstep(.0, .049, abs(dist))) * (1. - age);
        float impact = (1. - smoothstep(.0, .048, radius)) * (1. - smoothstep(.0, .2, age));
        speck = (wave * .48 + impact) * nearField * puddle;
        vec2 slope = vec2(noise(p*vec2(7.,24.) + vec2(.0, rainTime*1.4)),
                          noise(p*vec2(11.,39.) - vec2(rainTime*.42, rainTime*.75))) - .5;
        uv += nearField * (vec2(.012,.028) * slope + .09 * offset * speck);
      }
      uv.x += (noise(p * vec2(3.0, 12.0)) - 0.5) * 0.0025;
      uv.y += roughness * nearField * ((breakup - .5) * .022 + (grain - .5) * .031);
      // NT20: rings from bass hits bend the reflection where they pass, strongest in puddles.
      float crest = 0.0;
      if (rippleOn > 0.5) {
        vec2 bend = vec2(0.0);
        for (int i = 0; i < ${RIPPLE.slots}; i++) {
          vec4 ring = ripples[i];
          if (ring.w <= 0.0) continue;
          vec2 d = p - ring.xy;
          float r = length(d), w = r - ring.z;
          float wave = sin(w * 47.0) * exp(-w * w / 0.034) * ring.w;
          bend += d / max(r, 1e-3) * wave;
          crest += max(wave, 0.0);
        }
        float water = mix(0.3, 1.0, puddle) * edges;
        uv += bend * water * 0.04;
        crest *= water;
      }
      vec2 spread = texel * mix(1.8, 0.65, puddle);
      vec3 reflected = texture2D(tDiffuse, uv).rgb * 0.4;
      reflected += texture2D(tDiffuse, uv + vec2(spread.x, 0)).rgb * 0.15;
      reflected += texture2D(tDiffuse, uv - vec2(spread.x, 0)).rgb * 0.15;
      reflected += texture2D(tDiffuse, uv + vec2(0, spread.y)).rgb * 0.15;
      reflected += texture2D(tDiffuse, uv - vec2(0, spread.y)).rgb * 0.15;
      float facing = max(normalize(cameraPosition - vWorld).y, 0.0);
      float fresnel = 0.1 + 0.9 * pow(1.0 - facing, 4.0);
      float wetness = mix(.29, 1., puddle) * edges;
      float strength = wetness * (.62 + .38 * fresnel) * mix(.7, 1., breakup);
      // Enhance only bright reflected sources; no independent motion or colored overlay.
      vec3 highlights = max(reflected - vec3(0.055), vec3(0.0));
      // Light sources: a vertical streak, longer in the puddles, added only above a brightness
      // floor, and raising the floor's reflectivity where it lands.
      vec3 bright = vec3(0.0);
      if (streakOn > 0.5) {
        vec3 streaked = streak(uv, texel.y * ${STREAK[quality].spacing.toFixed(1)} * mix(1.0, 1.7, puddle));
        bright = max(streaked - vec3(.019), vec3(.0));
        bright *= mix(1., .58 + .84 * grain, nearField);
      }
      float glint = clamp(dot(bright, vec3(0.2126, 0.7152, 0.0722)) * 6.0, 0.0, 1.0);
      // Bright reflections run closer to the walls than the base film (wall fixtures land there).
      float glintEdges = 1.0 - smoothstep(2.5, 2.68, streetX);
      strength = min(1.0, strength + glint * 0.6 * glintEdges * mix(0.45, 1.0, puddle) + crest * 0.4);
      // NT20: a ring's crest catches the light it reflects from the skyline.
      vec3 crestLight = crest * (reflected * 1.5 + bright * 2.0 + vec3(.10,.37,.56));
      vec3 rainLight = speck * (reflected + 2. * bright + vec3(.04,.085,.14));
      vec3 film = reflected * .94 + highlights * .2 + bright * 2.55;
      gl_FragColor = vec4(film + rainLight + crestLight, strength);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

export function WetGround({ quality, reducedMotion }: { quality: GraphicsQuality, reducedMotion: boolean }) {
  const time = useRef(0)
  const { scene, size } = useThree()
  const reflector = useRef<Reflector | null>(null)
  // Allocate in the effect so StrictMode setup/cleanup owns every GPU resource. The streak
  // length is compiled per quality, so a quality change rebuilds the floor.
  useLayoutEffect(() => {
    const geometry = new PlaneGeometry(5.36 * STREET_SCALE, 60)
    const floor = new Reflector(geometry, { shader: wetShader(quality), textureWidth: 1, textureHeight: 1, clipBias: 0.003, multisample: 0 })
    floor.name = 'nocturne-wet-ground'
    floor.rotation.x = -Math.PI / 2
    floor.position.set(0, 0.016, -23)
    const material = floor.material as ShaderMaterial
    material.transparent = true
    material.depthWrite = false
    scene.add(floor)
    reflector.current = floor
    return () => {
      reflector.current = null
      scene.remove(floor)
      floor.dispose()
      geometry.dispose()
    }
  }, [scene, quality])
  useLayoutEffect(() => {
    const floor = reflector.current
    if (!floor) return
    const cap = quality === 'low' ? 512 : quality === 'high' ? 1920 : 1024
    const scale = Math.min(quality === 'low' ? 0.4 : quality === 'high' ? 1 : 0.7, cap / Math.max(size.width, size.height, 1))
    const width = Math.max(128, Math.floor(size.width * scale))
    const height = Math.max(128, Math.floor(size.height * scale))
    floor.getRenderTarget().setSize(width, height)
    const material = floor.material as ShaderMaterial
    material.uniforms.texel.value.set(1 / width, 1 / height)
  }, [quality, size.width, size.height])
  useFrame((_, delta) => {
    const floor = reflector.current
    if (!floor) return
    const uniforms = (floor.material as ShaderMaterial).uniforms
    if (!reducedMotion) time.current += Math.min(delta, .1) * rainPace.rate
    uniforms.rainTime.value = reducedMotion ? 0 : time.current
    uniforms.streakOn.value = glowActivity.level >= GLOW_IDLE ? 1 : 0
    uniforms.rippleOn.value = rippleField.active ? 1 : 0
    const rings = uniforms.ripples.value as Vector4[]
    for (let i = 0; i < RIPPLE.slots; i++) rings[i].fromArray(rippleField.rings, i * 4)
  }, -1)
  return null
}
