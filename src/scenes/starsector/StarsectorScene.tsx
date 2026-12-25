import { Component, Suspense, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { AdditiveBlending, DoubleSide, Vector2, Vector3, type BufferGeometry, type Mesh, type ShaderMaterial } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import type { GraphicsQuality } from '../../engine/quality'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import { createFlight, rockInView, updateFlight, type Flight } from './flight'
import { asteroidField, LOW_ROCK_COUNT, ROCK_COUNT, ROCK_VERTICES, rockVertex, rockFragment } from './asteroids'
import { airframe, airframeLights, cockpitView, hullFragment, hullVertex, modelAirframe, type Airframe } from './cockpit'
import { iceField, iceFragment, iceVertex, VERTICES_PER_SHARD, ICE_COUNT } from './glacialis'
import { screenVertex, spaceFragment } from './space'
import { dustFragment, dustVertex, flightDust, trailCount } from './streaks'
import { createTunnel, updateTunnel } from './hyperdrive'
import { projectHud } from './hud'
import { createResonance, recordResonance } from './resonance'
import { createRouteMap, updateRouteMap } from './routeMap'
import { arcFragment, arcQuads, arcVertex, CHAIN, createIceLinks, STRIKE_COUNT, updateIceLinks } from './strikes'
import './starsector.css'

type Props = { musicFeatures: MusicFeatureReader; quality: GraphicsQuality; reactivity: number }
type ViewProps = Props & {
  pointer: RefObject<{ x: number; y: number }>
  hud: RefObject<HTMLCanvasElement | null>
  reduced: boolean
}

const preference = '(prefers-reduced-motion: reduce)'
function subscribe(change: () => void) {
  const media = window.matchMedia(preference)
  media.addEventListener('change', change)
  return () => media.removeEventListener('change', change)
}
function motionPreference() {
  return window.matchMedia(preference).matches
}

function uniforms() {
  return {
    resolution: { value: 720 },
    aspect: { value: 1 },
    clockTime: { value: 0 },
    travel: { value: 0 },
    trailOffset: { value: 0 },
    trailLevel: { value: 0 },
    trailSurge: { value: 0 },
    rockDepths: { value: new Float32Array(ROCK_COUNT) },
    rush: { value: 0 },
    passage: { value: 0 },
    region: { value: 0 },
    vesper: { value: 0 },
    glacialis: { value: 0 },
    abyss: { value: 0 },
    intensity: { value: 0 },
    iceLight: { value: 0 },
    tailLight: { value: 0 },
    warp: { value: 0 },
    arrival: { value: 0 },
    shift: { value: 0 },
    tunnelColours: { value: new Float32Array(12) },
    tunnelGlow: { value: new Float32Array(3) },
    charge: { value: 0 },
    speed: { value: 0 },
    activity: { value: 0 },
    bass: { value: 0 },
    sub: { value: 0 },
    mids: { value: 0 },
    melody: { value: 0 },
    air: { value: 0 },
    glint: { value: 0 },
    hue: { value: 0.5 },
    beat: { value: 0 },
    bassPulse: { value: 0 },
    meters: { value: new Float32Array(6) },
    waveAge: { value: 1 },
    waveStrength: { value: 0 },
    thrust: { value: 0 },
    alternate: { value: 0 },
    look: { value: new Vector2() },
    dropFlash: { value: 0 },
    sighting: { value: new Vector3(-1, 0, 0) },
    strikes: { value: new Float32Array(STRIKE_COUNT * 3) },
    links: { value: new Float32Array(STRIKE_COUNT * CHAIN * 4) },
  }
}
function applyFlight(u: ReturnType<typeof uniforms>, s: Flight, tunnel: ReturnType<typeof createTunnel>, aspect: number) {
  u.aspect.value = aspect
  u.clockTime.value = s.clock
  u.travel.value = s.distance
  u.rockDepths.value = s.rockDepths
  u.rush.value = s.rush
  // The incoming region starts at its far position during a crossfade.
  u.region.value = s.region
  u.passage.value = -Math.expm1(-s.regionDistance / 24)
  u.vesper.value = s.vesper
  u.glacialis.value = s.glacialis
  u.abyss.value = s.abyss
  u.intensity.value = s.intensity
  u.iceLight.value = s.iceLight
  u.tailLight.value = s.tailLight
  u.warp.value = tunnel.warp
  u.arrival.value = tunnel.arrival
  u.shift.value = s.shift
  u.tunnelColours.value = tunnel.colours
  u.tunnelGlow.value = tunnel.glow
  u.charge.value = s.charge
  u.speed.value = s.speed
  u.activity.value = s.rhythm
  u.bass.value = s.bass
  u.sub.value = s.sub
  u.mids.value = s.lowMid + 0.46 * s.ping
  u.melody.value = s.highMid + 0.55 * s.ping
  u.air.value = s.air
  u.glint.value = s.spark + 0.48 * s.presence
  u.hue.value = s.color
  u.beat.value = s.kick
  u.bassPulse.value = s.bassPulse
  u.meters.value = s.meters
  u.waveAge.value = s.waveAge
  u.waveStrength.value = s.waveStrength
  u.thrust.value = s.thrust
  u.alternate.value = s.detector.alternate * s.kick
  u.dropFlash.value = s.dropFlash
  u.sighting.value.set(s.sighting.place, s.sighting.age, s.sighting.seed)
  u.strikes.value = s.strikes.data
  u.look.value.set(s.lookX * 0.017, s.lookY * 0.013)
}

const fov = 58
const halfHeight = Math.tan((fov * Math.PI) / 360)
function Interceptor({ hud, musicFeatures, quality, reactivity, pointer, reduced }: ViewProps) {
  const flight = useMemo(() => createFlight(), [])
  const tunnel = useMemo(() => createTunnel(), [])
  const initial = useMemo(() => uniforms(), [])
  const hull = useMemo(() => airframe(), [])
  const dust = useMemo(() => flightDust(), [])
  const rocks = useMemo(() => asteroidField(), [])
  const rockMaterial = useRef<ShaderMaterial>(null)
  const ice = useMemo(() => iceField(), [])
  const resonance = useMemo(() => createResonance(), [])
  const map = useMemo(() => createRouteMap(), [])
  const links = useMemo(() => createIceLinks(ice.placements, VERTICES_PER_SHARD), [ice])
  const arcs = useMemo(() => arcQuads(), [])
  const arcMaterial = useRef<ShaderMaterial>(null)
  const iceMaterial = useRef<ShaderMaterial>(null)
  const skyMaterial = useRef<ShaderMaterial>(null)
  const hullMaterial = useRef<ShaderMaterial>(null)
  const dustGeometry = useRef<BufferGeometry>(null)
  const dustMaterial = useRef<ShaderMaterial>(null)
  useFrame(({ size, camera, gl }, delta) => {
    updateFlight(flight, musicFeatures.read(), performance.now() / 1000, delta, reactivity, reduced, pointer.current)
    updateTunnel(tunnel, flight)
    const aspect = size.width / size.height
    camera.position.set(
      flight.lookX * cockpitView.horizontal(aspect) * 2 * halfHeight,
      flight.lookY * cockpitView.vertical * 2 * halfHeight,
      0
    )
    const field = iceMaterial.current
    if (field) field.visible = flight.glacialis > 0 && tunnel.warp < 0.67
    if (field?.visible) {
      const { distance: travel, clock } = flight
      updateIceLinks(links, flight.strikes, { aspect, travel, clock, lookX: flight.lookX * 0.017, lookY: flight.lookY * 0.013 })
    }
    if (arcMaterial.current) arcMaterial.current.visible = !!field?.visible && flight.strikes.data.some(x => x > 0)
    if (rockMaterial.current) rockMaterial.current.visible = flight.rockDepths.some(rockInView)
    for (const ref of [skyMaterial, hullMaterial, dustMaterial, iceMaterial, arcMaterial, rockMaterial]) {
      if (!ref.current) continue
      const u = ref.current.uniforms as ReturnType<typeof uniforms>
      applyFlight(u, flight, tunnel, aspect)
      u.links.value = links.data
    }
    dustGeometry.current?.setDrawRange(0, 6 * trailCount(flight.trails, quality === 'low'))
    if (dustMaterial.current) {
      const u = dustMaterial.current.uniforms
      u.trailOffset.value = flight.trails.offset
      u.trailLevel.value = flight.trails.level
      u.trailSurge.value = flight.trails.surge
    }
    if (skyMaterial.current) skyMaterial.current.uniforms.resolution.value = gl.domElement.height
    recordResonance(resonance, flight, delta)
    updateRouteMap(map, flight, delta, reduced)
    if (hud.current) projectHud(hud.current, size.width, size.height, flight, reduced, map, resonance)
  })
  return (
    <>
      <mesh frustumCulled={false} renderOrder={1}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={skyMaterial}
          uniforms={initial}
          vertexShader={screenVertex}
          fragmentShader={spaceFragment}
          depthWrite={false}
        />
      </mesh>
      <mesh frustumCulled={false}>
        <bufferGeometry ref={dustGeometry}>
          <bufferAttribute attach="attributes-position" args={[dust, 3]} />
        </bufferGeometry>
        <shaderMaterial
          ref={dustMaterial}
          uniforms={initial}
          vertexShader={dustVertex}
          fragmentShader={dustFragment}
          blending={AdditiveBlending}
          side={DoubleSide}
          forceSinglePass
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh frustumCulled={false}>
        <bufferGeometry drawRange={{ start: 0, count: (quality === 'low' ? 56 : ICE_COUNT) * VERTICES_PER_SHARD }}>
          <bufferAttribute attach="attributes-position" args={[ice.positions, 3]} />
          <bufferAttribute attach="attributes-placement" args={[ice.placements, 4]} />
        </bufferGeometry>
        <shaderMaterial
          ref={iceMaterial}
          uniforms={initial}
          vertexShader={iceVertex}
          fragmentShader={iceFragment}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[arcs, 3]} />
        </bufferGeometry>
        <shaderMaterial
          ref={arcMaterial}
          uniforms={initial}
          vertexShader={arcVertex}
          fragmentShader={arcFragment}
          blending={AdditiveBlending}
          side={DoubleSide}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh frustumCulled={false}>
        <bufferGeometry drawRange={{ start: 0, count: (quality === 'low' ? LOW_ROCK_COUNT : ROCK_COUNT) * ROCK_VERTICES }}>
          <bufferAttribute attach="attributes-position" args={[rocks.positions, 3]} />
          <bufferAttribute attach="attributes-placement" args={[rocks.placements, 4]} />
        </bufferGeometry>
        <shaderMaterial ref={rockMaterial} uniforms={initial} vertexShader={rockVertex} fragmentShader={rockFragment} />
      </mesh>
      <CockpitHull frame={hull} shared={initial} material={hullMaterial} />
    </>
  )
}

type HullProps = { shared: ReturnType<typeof uniforms>; material: RefObject<ShaderMaterial | null> }

class KeepFallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

// SC01: wide screens draw the hull modelled and baked in Blender (scripts/starsector-cockpit.py).
// Portrait keeps the code airframe, which also shows while the file loads or if it fails. Every
// light and the glass stay in code either way.
function CockpitHull({ frame, ...props }: HullProps & { frame: Airframe }) {
  const portrait = useThree(state => state.size.width < state.size.height)
  const code = <Hull data={frame} {...props} />
  if (portrait) return code
  return (
    <KeepFallback fallback={code}>
      <Suspense fallback={code}>
        <ModelHull frame={frame} {...props} />
      </Suspense>
    </KeepFallback>
  )
}

function ModelHull({ frame, ...props }: HullProps & { frame: Airframe }) {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/starsector/cockpit.glb`)
  const data = useMemo(() => {
    const { geometry } = scene.getObjectByName('cockpit-hull') as Mesh
    const { position, color } = geometry.attributes
    const index = geometry.index?.array ?? Array.from({ length: position.count }, (_, i) => i)
    return modelAirframe(position, color, index, airframeLights(frame))
  }, [scene, frame])
  return <Hull data={data} {...props} />
}

function Hull({ data, shared, material }: HullProps & { data: Airframe }) {
  return (
    <mesh frustumCulled={false} scale={[halfHeight, halfHeight, 1]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
        <bufferAttribute attach="attributes-finish" args={[data.finishes, 4]} />
      </bufferGeometry>
      <shaderMaterial ref={material} uniforms={shared} vertexShader={hullVertex} fragmentShader={hullFragment} side={DoubleSide} />
    </mesh>
  )
}

export default function StarsectorScene(props: Props) {
  const reduced = useSyncExternalStore(subscribe, motionPreference, () => true)
  const hud = useRef<HTMLCanvasElement>(null)
  const pointer = useRef({ x: 0, y: 0 })
  function reset() {
    pointer.current.x = pointer.current.y = 0
  }
  useEffect(() => {
    window.addEventListener('blur', reset)
    return () => window.removeEventListener('blur', reset)
  }, [])
  return (
    <section
      className="starsector-stage"
      aria-label="Starsector interceptor cockpit"
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse' || reduced) return
        const rect = event.currentTarget.getBoundingClientRect()
        pointer.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
        pointer.current.y = 1 - ((event.clientY - rect.top) / rect.height) * 2
      }}
      onPointerLeave={reset}
    >
      <LandscapeCanvas
        reactivity={props.reactivity}
        quality={props.quality}
        reducedMotion={reduced}
        cameraTilt={false}
        projection="perspective"
        camera={{ position: [0, 0, 0], fov, near: 0.05, far: 100 }}
        fallback={<p>Starsector requires WebGL. Audio still works.</p>}
      >
        <Interceptor {...props} pointer={pointer} hud={hud} reduced={reduced} />
      </LandscapeCanvas>
      <canvas ref={hud} aria-hidden="true" />
      <div aria-hidden="true">Starsector</div>
    </section>
  )
}
