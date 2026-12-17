import { sunFragment, glowFragment, solarNoise } from './solarShaders'
import { createValley, launchValleyWave, updateValley, writeValleyUniforms, valleyOrigin } from './valley'
import { Component, useEffect, useMemo, useRef, useState, useCallback, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { createMusicPilot, updateMusicPilot, type CrimsonProfile, type MusicPilot } from './musicPilot'
import type { AudioSignal } from '../../audio/signal'
import type { GraphicsQuality } from '../../engine/quality'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import { BackSide, BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector3, type Scene, type Camera, type WebGLRenderer } from 'three'
import { contourOrigin } from './contours'
import { createJourney, updateJourney, type Journey } from './journey'
import { SONG_SHAPE, createSongShape, updateSongShape } from './songShape'
import { createTerrainStream, chunkIndexAt, localCameraZ, chunkRenderZ, type TerrainEntry, type TerrainSnapshot } from './terrainStream'
import { terrainVertex, terrainFragment, nightshade } from './material'
import { createViewMotion, updateViewMotion } from './cameraMotion'
import { packConstellations } from './constellations'
import { createConstellationBeats, updateConstellationBeats } from './constellationBeats'
import './crimson-horizon.css'

const sunVertex = `varying vec3 vLocal;
varying vec3 vWorld;
void main() { vLocal = position; vec4 world = modelMatrix * vec4(position, 1.0); vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world; }`
// The sky dithers its output (three.js's built-in dithering), so the dark gradient doesn't band.
// Constellations (CS01) draw one line per beat; see constellations.ts and constellationBeats.ts.
const figures = packConstellations()
const skyFragment = solarNoise + `uniform float ignition;
uniform float phase;
uniform float atmosphereDensity;
uniform float atmosphereWarmth;
uniform float airAccent;
uniform float songPeak;
uniform vec2 constellationStars[${figures.starCount}];
uniform vec4 constellationLines[${figures.lineCount}];
uniform float constellationDrawn;
uniform float constellationLeaving;
uniform float constellationLevel;
uniform float constellationPulse;
uniform float detailDensity;
varying vec3 vLocal;
#include <common>
${nightshade}
#include <dithering_pars_fragment>
void main() {
  vec3 ray = normalize(vLocal);
  vec2 coordinate = ray.xy * 95.0;
  vec2 cell = floor(coordinate);
  float pick = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  float speck = exp(-dot(fract(coordinate) - .5, fract(coordinate) - .5) * 55.0);
  float band = smoothstep(-.02, .04, ray.y) * (1.0 - smoothstep(.22, .4, ray.y));
  float starLevel = .018 + airAccent * 2.5 + songPeak * .6;
  // Constellation stars look like the grid's and brighten on each beat while their sky is lit. Line
  // i draws along its length as constellationDrawn passes i; a sky being replaced fades out. Lines
  // keep a small gap at each star and are about a pixel wide at any resolution.
  vec2 q = ray.xy;
  float figureStars = 0.0;
  for (int i = 0; i < ${figures.starCount}; i++) {
    vec2 d = (q - constellationStars[i]) * 95.0;
    figureStars += exp(-dot(d, d) * 55.0);
  }
  float lines = 0.0;
  // Half the peak value completes the figures: a strong build draws most of each, a drop the rest.
  float pixel = length(fwidth(q));
  if (constellationLevel > 0.0) for (int i = 0; i < ${figures.lineCount}; i++) {
    float drawn = clamp(constellationDrawn - float(i), 0.0, 1.0);
    float alpha = drawn > 0.0 ? 1.0 : constellationLeaving;
    if (alpha <= 0.0) continue;
    float reach = drawn > 0.0 ? drawn : 1.0;
    vec2 a = constellationLines[i].xy, ab = constellationLines[i].zw - a;
    float span = length(ab);
    float t = clamp(dot(q - a, ab) / (span * span), 0.0, 1.0);
    float along = t * span;
    float inside = step(.006, along) * step(along, min(span * reach, span - .006));
    lines = max(lines, alpha * inside * (1.0 - smoothstep(.5 * pixel, 1.5 * pixel, length(q - a - ab * t))));
  }
  float beat = constellationPulse * constellationLevel;
  vec3 stars = vec3(.7, .22, .45) * (speck * step(1.0-detailDensity, pick) * starLevel + figureStars * (starLevel + beat * .35)) * band;
  vec3 figureLines = vec3(.55, .2, .42) * lines * (.08 + .07 * beat) * constellationLevel;
  // Soft wind-swept vapour along the horizon leaves the upper sky clear.
  vec2 wind = vec2(cos(phase),sin(phase));
  vec2 uv = vec2(ray.x*3.6, ray.y*17.-1.3*abs(ray.x));
  float veil = field(uv+.42*wind);
  float wisp = field(uv*vec2(1.6,2.3)+1.7*veil+.36*wind.yx);
  float horizon = 1.-smoothstep(.035,.37,ray.y);
  float spill = exp(-4.*abs(ray.x)) * horizon;
  // Backlit edges move across a slower bank of cloud, below the figures.
  float cloud = smoothstep(.32,.72,.55*veil+.45*wisp);
  float streak = noiseSolar(uv*vec2(2.7,5.2)+vec2(.9*wind.x,3.1*veil+.55*wind.y));
  float fringe = smoothstep(.4,.78,wisp+.19*(streak-.5))*(1.-smoothstep(.48,.68,veil));
  vec3 night = atmosphericNight(ray, atmosphereDensity, atmosphereWarmth);
  night *= mix(vec3(.63,.45,.84),vec3(1.,.62,.95),ignition);
  night += vec3(.042,.001,.009)*horizon*(.18+.82*cloud);
  night += vec3(.35,.008,.038)*spill*(.15+.85*ignition)*(.23+cloud);
  night += vec3(.09,.002,.02)*ignition*horizon*cloud;
  night += vec3(.21,.009,.038)*fringe*horizon*(.14+.86*ignition);
  gl_FragColor = vec4(night + stars + figureLines, 1.0);
  #include <colorspace_fragment>
  #include <dithering_fragment>
}`

type SceneStatus = 'loading' | 'ready' | 'waiting' | 'error'
export type CrimsonPilotInput = { reader: MusicFeatureReader; profile: CrimsonProfile
  inspect?: (journey: Journey, music: MusicPilot, scene: Scene, camera: Camera, renderer: WebGLRenderer) => void }
type CompositionProps = { quality: GraphicsQuality, target: RefObject<{ x: number, y: number }>, reducedMotion: boolean,
  pilot?: CrimsonPilotInput, signal: AudioSignal, reactivity: number, attempt: number, onStatus: (status: SceneStatus) => void }

function TerrainChunk({ entry, meshes, materials }: { entry: TerrainEntry, meshes: RefObject<Map<number, Mesh>>,
  materials: RefObject<Map<number, ShaderMaterial>> }) {
  // Keep attributes attached until disposal so Three can release their GPU buffers.
  // JSX attribute children detach before R3F's deferred geometry disposal.
  const geometry = useMemo(() => {
    const value = new BufferGeometry()
    value.setAttribute('position', new BufferAttribute(entry.data.positions, 3))
    value.setAttribute('normal', new BufferAttribute(entry.data.normals, 3))
    value.setAttribute('terrainFeatures', new BufferAttribute(entry.data.features, 4))
    value.setAttribute('terrainFold', new BufferAttribute(entry.data.folds, 1))
    return value
  }, [entry.data])
  useEffect(() => () => geometry.dispose(), [geometry])
  const uniforms = useMemo(() => ({ front: { value: 1 }, ignition: { value: 0 }, afterglow: { value: 0 },
    atmosphereDensity: { value: 0 }, atmosphereWarmth: { value: 0 }, presenceAccent: { value: 0 }, activity: { value: 0 }, contourLight: { value: 0 }, contourStreak: { value: 0 },
    valleyWaves: { value: new Float32Array(16) }, valleyGlow: { value: 0 }, songRim: { value: 0 }, baseSwell: { value: 0 }, valleyOrigin: { value: valleyOrigin(entry.index) },
    contourProgress: { value: 0 }, contourOrigin: { value: contourOrigin(entry.index) },
    musicHaze: { value: 0 }, musicWeight: { value: 0 }, sunPosition: { value: new Vector3(0, 6, -64) } }), [entry.index])
  return <mesh name={`crimson-chunk-${entry.index}`} ref={mesh => {
    if (mesh) meshes.current.set(entry.index, mesh)
    else meshes.current.delete(entry.index)
  }}>
    <primitive attach="geometry" object={geometry} />
    <shaderMaterial ref={material => {
      if (material) materials.current.set(entry.index, material)
      else materials.current.delete(entry.index)
    }} uniforms={uniforms} vertexShader={terrainVertex} fragmentShader={terrainFragment} toneMapped={false} />
  </mesh>
}

function Composition({ quality, target, reducedMotion, signal, reactivity, attempt, onStatus, pilot }: CompositionProps) {
  const [snapshot, setSnapshot] = useState<TerrainSnapshot>({ chunks: [], error: false, ready: false })
  const stream = useRef<ReturnType<typeof createTerrainStream> | null>(null)
  const journey = useRef(createJourney())
  const music = useRef(createMusicPilot())
  const view = useRef(createViewMotion())
  const meshes = useRef(new Map<number, Mesh>())
  const materials = useRef(new Map<number, ShaderMaterial>())
  const sun = useRef<Mesh>(null), glow = useRef<Mesh>(null), sky = useRef<Mesh>(null)
  const sunMaterial = useRef<ShaderMaterial>(null), glowMaterial = useRef<ShaderMaterial>(null)
  const sunUniforms = useMemo(() => ({ phase: { value: 0 }, ignition: { value: 0 }, activity: { value: 0 }, pulse: { value: 0 } }), [])
  const glowUniforms = useMemo(() => ({ phase: { value: 0 }, ignition: { value: 0 }, airAccent: { value: 0 }, corona: { value: 0 }, coronaRadius: { value: 10.35 }, glowActivity: { value: 0 }, pulse: { value: 0 } }), [])
  const skyUniforms = useMemo(() => ({ phase: { value: 0 }, ignition: { value: 0 }, atmosphereDensity: { value: 0 }, atmosphereWarmth: { value: 0 }, airAccent: { value: 0 }, songPeak: { value: 0 }, detailDensity: { value: .03 },
    constellationStars: { value: figures.stars }, constellationLines: { value: figures.lines },
    constellationDrawn: { value: 0 }, constellationLeaving: { value: 0 }, constellationLevel: { value: 0 }, constellationPulse: { value: 0 } }), [])
  const skyMaterial = useRef<ShaderMaterial>(null)
  const started = useRef(false)
  const reported = useRef<SceneStatus>('loading')
  const report = useCallback((status: SceneStatus) => {
    if (reported.current !== status) { reported.current = status; onStatus(status) }
  }, [onStatus])
  useEffect(() => {
    journey.current = createJourney()
    music.current = createMusicPilot()
    started.current = false
    report('loading')
    try {
      const worker = new Worker(new URL('./terrain.worker.ts', import.meta.url), { type: 'module' })
      const active = createTerrainStream(worker, next => {
        setSnapshot(next)
        if (next.ready) started.current = true
        report(next.error ? 'error' : started.current ? 'ready' : 'loading')
      })
      stream.current = active
      return () => { active.dispose(); stream.current = null }
    } catch {
      report('error')
    }
  }, [attempt, report])
  const valley = useRef(createValley())
  const song = useRef(createSongShape())
  const beats = useRef(createConstellationBeats())
  useFrame(({ camera, scene, gl }, delta) => {
    const state = journey.current
    const limit = stream.current?.distanceLimit(state.distance) ?? state.distance
    const now = performance.now()
    if (pilot) updateMusicPilot(music.current, pilot.reader, pilot.profile, delta, now / 1000, reactivity, reducedMotion)
    if (pilot) updateValley(valley.current, pilot.reader, pilot.profile === 'candidate', state.distance, now / 1000, delta, reactivity, reducedMotion)
    if (pilot) {
      updateSongShape(song.current, pilot.reader.read(), delta, now / 1000, reactivity, reducedMotion, pilot.profile === 'candidate')
      if (song.current.wave > 0) launchValleyWave(valley.current, state.distance, now / 1000, song.current.wave)
      updateConstellationBeats(beats.current, pilot.reader.read(), now / 1000, delta, figures.lineCount, reactivity, reducedMotion,
        song.current.wave > 0)
    }
    const response = pilot ? music.current : undefined
    const shape = song.current
    updateJourney(state, signal, reactivity, reducedMotion, delta, now, limit, response)
    stream.current?.requestWindow(chunkIndexAt(state.distance))
    const z = localCameraZ(state.distance)
    updateViewMotion(view.current, target.current, delta, reducedMotion)
    camera.position.set(view.current.x, 3.5 + view.current.y, z)
    camera.lookAt(0, 4.2, z - 59)
    for (const [index, mesh] of meshes.current) mesh.position.z = chunkRenderZ(index, state.distance)
    for (const [index, material] of materials.current) {
      writeValleyUniforms(valley.current, index, now / 1000, reactivity, material.uniforms.valleyWaves.value)
      material.uniforms.front.value = shape.front
      material.uniforms.afterglow.value = shape.afterglow
      material.uniforms.ignition.value = shape.ignition
      material.uniforms.valleyGlow.value = valley.current.glow
      material.uniforms.baseSwell.value = valley.current.swell * Math.min(1, Math.max(0, reactivity))
      material.uniforms.atmosphereDensity.value = Math.min(1, (response?.atmosphere.density ?? 0) * (response?.weight ?? 0) + shape.haze)
      material.uniforms.atmosphereWarmth.value = Math.min(1, (response?.atmosphere.warmth ?? 0) * (response?.weight ?? 0) + shape.warmth)
      material.uniforms.songRim.value = shape.rim
      material.uniforms.presenceAccent.value = (response?.presence ?? 0)
      material.uniforms.activity.value = state.sun
      material.uniforms.musicWeight.value = response?.weight ?? 0
      material.uniforms.contourLight.value = response?.contours.light ?? 0
      material.uniforms.contourStreak.value = response?.contours.streak ?? 0
      material.uniforms.contourProgress.value = response?.contours.progress ?? 0
      material.uniforms.musicHaze.value = response?.haze ?? 0
      material.uniforms.sunPosition.value.set(0, 6, z - 88)
    }
    const candidateScale = 1 + (response?.body ?? 0) * .15 + (response?.low ?? 0) * .05
    if (sun.current) {
      sun.current.position.set(0, 6, z - 88)
      sun.current.scale.setScalar((1 + state.sunPulse * .05) * (1 - (response?.weight ?? 0)) + candidateScale * (response?.weight ?? 0))
    }
    if (glow.current) {
      // Project the centre through the sphere onto the more distant halo.
      glow.current.position.set(-camera.position.x / 8, 6 + (6 - camera.position.y) / 8, z - 99)
      glow.current.scale.setScalar(1 + state.sunPulse * 0.12)
    }
    if (sky.current) sky.current.position.copy(camera.position)
    if (sunMaterial.current) {
      sunMaterial.current.uniforms.phase.value = shape.phase
      sunMaterial.current.uniforms.ignition.value = shape.ignition
      sunMaterial.current.uniforms.activity.value = state.sun
      sunMaterial.current.uniforms.pulse.value = state.sunPulse
    }
    const airAccent = (response?.air ?? 0) * (response?.weight ?? 0)
    if (skyMaterial.current) {
      skyMaterial.current.uniforms.phase.value = shape.phase
      skyMaterial.current.uniforms.ignition.value = shape.ignition
      skyMaterial.current.uniforms.atmosphereDensity.value = Math.min(1, (response?.atmosphere.density ?? 0) * (response?.weight ?? 0) + shape.haze)
      skyMaterial.current.uniforms.atmosphereWarmth.value = Math.min(1, (response?.atmosphere.warmth ?? 0) * (response?.weight ?? 0) + shape.warmth)
      skyMaterial.current.uniforms.airAccent.value = airAccent
      // Stars brighten as a build rises and flare when a drop lands (CS01).
      skyMaterial.current.uniforms.songPeak.value = Math.min(1, shape.build * .5 + shape.surge)
      skyMaterial.current.uniforms.detailDensity.value = quality === 'low' ? .0135 : .03
      const sky = skyMaterial.current.uniforms, sketch = beats.current
      sky.constellationDrawn.value = sketch.drawn
      sky.constellationLeaving.value = sketch.leaving
      sky.constellationLevel.value = sketch.level
      sky.constellationPulse.value = sketch.pulse
    }
    if (glowMaterial.current) {
      glowMaterial.current.uniforms.phase.value = shape.phase
      glowMaterial.current.uniforms.ignition.value = shape.ignition
      glowMaterial.current.uniforms.airAccent.value = airAccent
      glowMaterial.current.uniforms.glowActivity.value = Math.min(SONG_SHAPE.glowCap,
        state.sun * (1 - (response?.weight ?? 0)) + (response?.glowActivity ?? 0) * (response?.weight ?? 0) + shape.glow)
      glowMaterial.current.uniforms.pulse.value = state.sunPulse * (1 - (response?.weight ?? 0))
      glowMaterial.current.uniforms.corona.value = Math.max(shape.corona, (response?.low ?? 0) * (response?.weight ?? 0) * (1 - (candidateScale - 1)))
      // Halo plane is farther away than the sphere; align its ring in perspective.
      glowMaterial.current.uniforms.coronaRadius.value = 10.35 * candidateScale / (1 + state.sunPulse * .12)
    }
    if (stream.current?.failed) report('error')
    else if (started.current) report(state.blocked ? 'waiting' : 'ready')
    pilot?.inspect?.(state, music.current, scene, camera, gl)
  }, -1)
  return <>
    <color attach="background" args={['#221A32']} />
    <mesh ref={sky} name="crimson-sky">
      <sphereGeometry args={[160, 24, 16]} />
      <shaderMaterial ref={skyMaterial} uniforms={skyUniforms} vertexShader={sunVertex} fragmentShader={skyFragment} side={BackSide} toneMapped={false} depthWrite={false} dithering />
    </mesh>
    {snapshot.chunks.map(entry => <TerrainChunk key={entry.index} entry={entry} meshes={meshes} materials={materials} />)}
    <mesh ref={sun} name="crimson-sun">
      <sphereGeometry args={[9.2, 48, 32]} />
      <shaderMaterial ref={sunMaterial} uniforms={sunUniforms} vertexShader={sunVertex} fragmentShader={sunFragment} toneMapped={false} />
    </mesh>
    <mesh ref={glow} name="crimson-glow">
      <planeGeometry args={[100, 100]} />
      <shaderMaterial ref={glowMaterial} uniforms={glowUniforms} vertexShader={sunVertex} fragmentShader={glowFragment} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  </>
}

const motionQuery = '(prefers-reduced-motion: reduce)'
function subscribeReducedMotion(onChange: () => void) {
  const preference = window.matchMedia(motionQuery)
  preference.addEventListener('change', onChange)
  return () => preference.removeEventListener('change', onChange)
}
function getReducedMotion() { return window.matchMedia(motionQuery).matches }

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <p className="crimson-fallback">Crimson Horizon stopped displaying. Choose another landscape below, or reload the page to try again.</p> : this.props.children }
}

export default function CrimsonHorizonScene({ signal, reactivity, quality, pilot }: { signal: AudioSignal, reactivity: number, quality: GraphicsQuality, pilot?: CrimsonPilotInput }) {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => true)
  const target = useRef({ x: 0, y: 0 })
  const [status, setStatus] = useState<SceneStatus>('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const reset = () => { target.current.x = 0; target.current.y = 0 }
    window.addEventListener('blur', reset)
    return () => window.removeEventListener('blur', reset)
  }, [])
  return <section className="crimson-stage" aria-label="Crimson Horizon: a three-dimensional dark mountain valley beneath a sun shifting from eclipse to crimson plasma"
    onPointerMove={event => {
      if (event.pointerType !== 'mouse' || reducedMotion) return
      const bounds = event.currentTarget.getBoundingClientRect()
      target.current.x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1))
      target.current.y = Math.max(-1, Math.min(1, 1 - (event.clientY - bounds.top) / bounds.height * 2))
    }}
    onPointerLeave={() => { target.current.x = 0; target.current.y = 0 }}>
    <SceneBoundary>
      <LandscapeCanvas cameraTilt={false} signal={signal} reactivity={reactivity} quality={quality} reducedMotion={reducedMotion}
        projection="perspective" camera={{ position: [0, 3.5, 24], fov: 42, near: 0.5, far: 200 }}
        frameloop="always"
        fallback={<p className="crimson-fallback">Crimson Horizon can’t be shown because this browser can’t use WebGL. Audio still works: use the controls below to choose audio or another landscape.</p>}>
        <Composition quality={quality} pilot={pilot} target={target} reducedMotion={reducedMotion} signal={signal} reactivity={reactivity} attempt={attempt} onStatus={setStatus} />
      </LandscapeCanvas>
    </SceneBoundary>
    <div className="crimson-brand" aria-hidden="true">Crimson Horizon</div>
    {status !== 'ready' && <div className="crimson-status" role="status">
      {status === 'error' ? <>The landscape could not load. <button onClick={() => setAttempt(value => value + 1)}>Retry landscape</button></>
        : status === 'loading' ? 'Preparing landscape…' : 'Loading terrain…'}
    </div>}
  </section>
}
