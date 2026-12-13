import type { RefObject } from 'react'
import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three'
import type { GraphicsQuality } from '../../engine/quality'
import type { District } from './district'
import { STEAM, plumeBase, steamScroll, steamTime, vaporNoise } from './steam'
import { createSceneLightUniforms, findSceneLights, sceneLightGlsl, updateSceneLightUniforms, type SceneLightUniforms, type SceneLights } from './sceneLights'

// NT21 steam (see steam.ts). One camera-facing sheet per plume, turned about the vertical axis;
// soft noise scrolls up through the plume's outline, lit by the nearby lights.
const vertex = `
  attribute vec4 plume; // base x, y, z, wall side (-1 left, 1 right)
  attribute float seed;
  uniform float gust;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vWall;
  varying float vSeed;
  void main() {
    vec3 toCamera = cameraPosition - plume.xyz;
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCamera));
    float height = position.y + .5;
    float rise = height * (.75 + .26 * fract(seed * 7.)) - .5;
    vec3 world = plume.xyz + right * position.x * ${STEAM.size.width.toFixed(2)}
      + vec3(0., rise * ${STEAM.size.height.toFixed(2)}, 0.);
    // The bases stay bolted to the vents while the crowns bend.
    world.x += gust * height * height * (1. + seed);
    vWorld = world;
    vUv = vec2(position.x, height);
    vWall = sign(dot(right, vec3(plume.w, 0.0, 0.0)));
    vSeed = seed;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }`
const fragment = (octaves: number) => `
  uniform float scroll;
  ${sceneLightGlsl(STEAM.maxLights, STEAM.lightGain)}
  varying vec3 vWorld;
  varying vec2 vUv;
  varying float vWall;
  varying float vSeed;
  ${vaporNoise}
  float fbm(vec2 p) {
    float sum = 0.0, amp = 0.5;
    for (int k = 0; k < ${octaves}; k++) { sum += noise(p) * amp; p *= 2.0; amp *= 0.5; }
    return sum / (1.0 - pow(0.5, ${octaves.toFixed(1)}));
  }
  void main() {
    float u = vUv.x, v = vUv.y;
    // Billows: the outline wanders a little with the noise as it rises.
    vec2 flow = vec2(vSeed * 17. + u * 3., v * 3. - scroll);
    float curl = noise(flow + 4.) - .5;
    float drift = (noise(vec2(vSeed * 13., v * 2. - scroll)) - .5) * .3 * v;
    drift += curl * .24 * v;
    float center = vWall * 0.28 * (1.0 - v) * (1.0 - v) + drift;
    float width = 0.075 + 0.31 * v;
    float shape = exp(-2.0 * pow(abs(u - center) / width, 2.0)) * smoothstep(0.0, 0.08, v) * (1.0 - smoothstep(0.5, 1.0, v))
      * (1.0 - smoothstep(0.4, 0.5, abs(u)));
    float puff = smoothstep(.25, .74, fbm(flow + vec2(curl, -curl) * .8));
    // A continuous thin jet spreads into separate, translucent billows.
    float density = shape * (.19 + puff * 1.35) * (1. + .55 * v);
    float fade = 1.0 - smoothstep(${STEAM.fade.start.toFixed(1)}, ${STEAM.fade.end.toFixed(1)}, distance(cameraPosition, vWorld));
    vec3 lit = vec3(${STEAM.base.toFixed(4)}, ${(STEAM.base * 1.1).toFixed(4)}, ${(STEAM.base * 1.25).toFixed(4)}) + sceneLight(vWorld);
    gl_FragColor = vec4(lit, min(.85, density * fade));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function Steam({ quality, reducedMotion, district }: { district: RefObject<District>, quality: GraphicsQuality, reducedMotion: boolean }) {
  const scene = useThree(state => state.scene), camera = useThree(state => state.camera)
  const steam = useRef<Mesh | null>(null)
  const lights = useRef<SceneLights>({ points: [], gate: null })
  // Allocate in the effect so StrictMode setup/cleanup owns every GPU resource. The noise detail
  // is compiled per quality, so a quality change rebuilds the steam.
  useLayoutEffect(() => {
    const geometry = new InstancedBufferGeometry()
    // Intermediate rows let the draft bend the plume without sliding the vent.
    const rows = 8, positions: number[] = [], indices: number[] = []
    for (let row = 0; row <= rows; row++) {
      const y = row / rows - .5, i = 2 * row
      positions.push(-.5, y, 0, .5, y, 0)
      if (row < rows) indices.push(i, i + 1, i + 3, i, i + 3, i + 2)
    }
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    geometry.setAttribute('plume', new InstancedBufferAttribute(Float32Array.from(STEAM.plumes.flatMap(p => {
      const base = plumeBase(p)
      return [base.x, base.y, base.z, p.side]
    })), 4))
    geometry.setAttribute('seed', new InstancedBufferAttribute(Float32Array.from(STEAM.plumes.map(p => p.seed)), 1))
    geometry.instanceCount = STEAM.plumes.length
    const material = new ShaderMaterial({
      uniforms: { gust: { value: 0 }, scroll: { value: 0 }, ...createSceneLightUniforms(STEAM.maxLights) },
      vertexShader: vertex, fragmentShader: fragment(STEAM.octaves[quality]),
      blending: AdditiveBlending, transparent: true, depthWrite: false,
    })
    const mesh = new Mesh(geometry, material)
    mesh.name = 'nocturne-steam'
    mesh.frustumCulled = false // positions are computed in the shader
    mesh.layers.set(STEAM.layer)
    scene.add(mesh)
    camera.layers.enable(STEAM.layer)
    steam.current = mesh
    lights.current = findSceneLights(scene, STEAM.maxLights)
    return () => {
      steam.current = null
      scene.remove(mesh)
      camera.layers.disable(STEAM.layer)
      geometry.dispose(); material.dispose()
    }
  }, [scene, camera, quality])
  useFrame(({ clock }) => {
    const mesh = steam.current
    if (!mesh) return
    const uniforms = (mesh.material as ShaderMaterial).uniforms
    // Reduced motion: a still frame (the plumes stay, frozen).
    const d = district.current
    const draft = d.crossing ? Math.sin(d.progress * Math.PI) * (d.express ? 1.7 : .8) : 0
    uniforms.gust.value = draft + d.impact * Math.exp(-d.splashAge * 5)
    uniforms.scroll.value = steamScroll(steamTime(clock.elapsedTime, reducedMotion))
    updateSceneLightUniforms(uniforms as unknown as SceneLightUniforms, lights.current, STEAM.gate)
  })
  return null
}
