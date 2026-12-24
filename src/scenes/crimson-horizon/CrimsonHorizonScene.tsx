import { sunFragment, glowFragment, solarNoise } from './solarShaders'
import { createValley, launchValleyWave, updateValley, writeValleyUniforms, valleyOrigin } from './valley'
import { Component, useEffect, useMemo, useRef, useState, useCallback, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { createMusicPilot, updateMusicPilot, type CrimsonProfile, type MusicPilot } from './musicPilot'
import type { AudioSignal } from '../../audio/signal'
import type { GraphicsQuality } from '../../engine/quality'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Mesh, type Points, ShaderMaterial, Vector3, type Scene, type Camera, type WebGLRenderer } from 'three'
import { createEmberSeeds, emberCount, emberFragment, emberLight, emberVertex } from './embers'
import { contourOrigin } from './contours'
import { createJourney, updateJourney, type Journey } from './journey'
import { SONG_SHAPE, createSongShape, updateSongShape } from './songShape'
import { createTerrainStream, chunkIndexAt, localCameraZ, chunkRenderZ, type TerrainEntry, type TerrainSnapshot } from './terrainStream'
import { terrainVertex, terrainFragment, nightshade } from './material'
import { createViewMotion, updateViewMotion, haloY, hoveringSunY, SUN_HEIGHT } from './cameraMotion'
import { CONSTELLATIONS, LINES_PER_FIGURE, STARS_PER_FIGURE, packConstellations } from './constellations'
import { createConstellationBeats, updateConstellationBeats } from './constellationBeats'
import './crimson-horizon.css'

const sunVertex = `varying vec3 vLocal;
varying vec3 vWorld;
void main() { vLocal = position; vec4 world = modelMatrix * vec4(position, 1.0); vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world; }`
// The sky dithers its output (three.js's built-in dithering), so the dark gradient doesn't band.
// A single figure draws over four bass hits, then dissolves into the cloud layer.
const figures = packConstellations()
const skyFragment = solarNoise + `uniform float ignition;
uniform float phase;
uniform float atmosphereDensity;
uniform float atmosphereWarmth;
uniform float airAccent;
uniform float songPeak;
uniform int figureIndex;
uniform float figureAspect;
uniform vec4 constellationStars[${figures.starCount}];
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
// Project each figure as a unit so a narrow screen keeps its proportions.
vec3 drawFigure(vec2 q, float px, int index, float reach, float fade, float pulse) {
  int first = index * ${STARS_PER_FIGURE};
  vec2 centre = constellationStars[first + 2].xy;
  // Reserve horizontal room for camera sway at the edges of the 42° view.
  float limit = max(0., .32*figureAspect-.145);
  // Fit figures over the floating corona into the upper sky. Leave the
  // silhouettes of the outer groups alone while they have room at the sides.
  float pivot = clamp(centre.x,-limit,limit);
  float aboveSun = 1. - smoothstep(.14,.24,abs(pivot));
  q.y = .31 + (q.y - mix(.31,.335,aboveSun)) / mix(1.,.54,aboveSun);
  q.x -= pivot;
  q.x = centre.x + q.x/min(1.,max(.45,figureAspect*1.95));
  if (abs(q.x-centre.x) > .17 || abs(q.y-centre.y) > .145) return vec3(0.);

  float light = 0., haze = 0., dust = 0., thread = 0.;
  for (int i = 0; i < ${STARS_PER_FIGURE}; i++) {
    vec4 star = constellationStars[first+i];
    float arrival = smoothstep(star.w-.3, star.w+.12, reach);
    vec2 d = q-star.xy;
    float r2 = dot(d,d);
    float radius = max(.65*px, .0011+.00145*star.z);
    float power = star.z * arrival * (.75+.45*pulse+.35*songPeak);
    light += power * exp(-r2/(radius*radius));
    haze += power * (.20*exp(-r2/.000026)+.035*exp(-r2/.00022));
    if (star.z > .9) {
      vec2 crossRay = abs(d)/max(px,.001);
      light += power*.24*exp(-min(crossRay.x,crossRay.y)*2.-length(crossRay)*.19);
    }
  }
  for (int i = 0; i < ${LINES_PER_FIGURE}; i++) {
    float progress = clamp(reach-float(i),0.,1.);
    if (progress <= 0.) break;
    vec4 ends = constellationLines[index * ${LINES_PER_FIGURE} + i];
    vec2 ab = ends.zw - ends.xy;
    float span = length(ab);
    vec2 axis = ab/span;
    vec2 d = q-ends.xy;
    float t = clamp(dot(d,axis)/span,0.,1.);
    float arch = 4.*t*(1.-t);
    float side = dot(d,vec2(-axis.y,axis.x)) - .055*span*arch;
    float edge = smoothstep(0.,.12,t) * (1.-smoothstep(progress-.12,progress,t));
    float ink = exp(-abs(side)/max(.00052,.45*px));
    thread = max(thread,edge*ink*(.52+.48*arch));
    // Grain positions stay anchored to the arc as the thread breaks apart.
    float lane = t*span*425.;
    float seed = hashSolar(vec2(floor(lane),float(first+i)));
    float drift = (seed-.5)*(.005+.033*fade);
    vec2 grain = vec2((fract(lane)-.5)/425.,side-drift);
    float pin = exp(-dot(grain,grain)/max(.00000055,.31*px*px));
    dust += edge * pin * seed * (.09+.42*fade);
  }
  vec3 rose = vec3(1.,.29,.43);
  return (1.-fade)*(vec3(1.,.72,.66)*light + rose*haze
    + vec3(1.,.42,.61)*(dust + thread*(.083+.035*pulse)*(1.-smoothstep(0.,.6,fade))));
}

void main() {
  vec3 ray = normalize(vLocal);
  vec2 coordinate = ray.xy * 95.0;
  vec2 cell = floor(coordinate);
  float pick = hashSolar(cell);
  vec2 jitter = vec2(hashSolar(cell+3.),hashSolar(cell-6.));
  vec2 offset = fract(coordinate) - .5 - .52*(jitter-.5);
  // Measure from the star in screen space. Sky rays bunch up towards the edges of the view, which
  // used to draw round stars there as ovals.
  vec2 across = dFdx(coordinate), down = dFdy(coordinate);
  vec2 pixels = vec2(offset.x*down.y-offset.y*down.x, offset.y*across.x-offset.x*across.y)
    / max(1e-6, across.x*down.y-across.y*down.x);
  float pitch = max(1e-6, abs(dFdy(ray.y/max(.05,-ray.z))));
  float radius = max(.8, mix(.0015,.00092,jitter.x)/pitch);
  float speck = exp(-dot(pixels,pixels)/(radius*radius));
  float band = smoothstep(-.02, .04, ray.y) * (1.0 - smoothstep(.29, .4, ray.y));
  float starLevel = .026 + airAccent * 2.5 + songPeak * .6;
  vec3 stars = vec3(.82,.41,.59)*speck*step(1.-detailDensity,pick)*starLevel*band;
  float pixel = length(fwidth(ray.xy))*.7071;
  vec3 figures = vec3(0.);
  if (constellationLevel > 0. && ray.y > .14) {
    figures = drawFigure(ray.xy,pixel,figureIndex,constellationDrawn,0.,constellationPulse);
    if (constellationLeaving > 0.) {
      int previous = figureIndex == 0 ? ${CONSTELLATIONS.length - 1} : figureIndex-1;
      figures += drawFigure(ray.xy,pixel,previous,${LINES_PER_FIGURE}.0,1.-constellationLeaving,0.);
    }
  }
  // Soft wind-swept vapour along the horizon leaves the upper sky clear.
  vec2 wind = vec2(cos(phase),sin(phase));
  vec2 uv = vec2(ray.x*3.6, ray.y*17.-1.3*abs(ray.x));
  float veil = field(uv+.42*wind);
  float wisp = field(uv*vec2(1.6,2.3)+1.7*veil+.36*wind.yx);
  float horizon = 1.-smoothstep(.035,.37,ray.y);
  float spill = exp(-4.*abs(ray.x)) * horizon;
  // Backlit edges move across a slower bank of cloud.
  float cloud = smoothstep(.32,.72,.55*veil+.45*wisp);
  float streak = noiseSolar(uv*vec2(2.7,5.2)+vec2(.9*wind.x,3.1*veil+.55*wind.y));
  float fringe = smoothstep(.4,.78,wisp+.19*(streak-.5))*(1.-smoothstep(.48,.68,veil));
  vec3 night = atmosphericNight(ray, atmosphereDensity, atmosphereWarmth);
  night *= mix(vec3(.63,.45,.84),vec3(1.,.62,.95),ignition);
  night += vec3(.042,.001,.009)*horizon*(.18+.82*cloud);
  night += vec3(.35,.008,.038)*spill*(.15+.85*ignition)*(.23+cloud);
  night += vec3(.09,.002,.02)*ignition*horizon*cloud;
  night += vec3(.21,.009,.038)*fringe*horizon*(.14+.86*ignition);
  float visibility = 1.-.78*smoothstep(.35,.94,cloud);
  gl_FragColor = vec4(night + visibility*(stars + figures*constellationLevel), 1.0);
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
  const uniforms = useMemo(() => ({ front: { value: 1 }, ignition: { value: 0 }, heldLight: { value: 0 }, afterglow: { value: 0 },
    atmosphereDensity: { value: 0 }, atmosphereWarmth: { value: 0 }, presenceAccent: { value: 0 }, activity: { value: 0 }, contourLight: { value: 0 }, contourStreak: { value: 0 },
    valleyWaves: { value: new Float32Array(16) }, valleyGlow: { value: 0 }, songRim: { value: 0 }, baseSwell: { value: 0 }, valleyOrigin: { value: valleyOrigin(entry.index) },
    contourProgress: { value: 0 }, contourOrigin: { value: contourOrigin(entry.index) },
    musicHaze: { value: 0 }, musicWeight: { value: 0 }, sunPosition: { value: new Vector3(0, SUN_HEIGHT, -64) } }), [entry.index])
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
    figureIndex: { value: 0 }, figureAspect: { value: 1 },
    constellationStars: { value: figures.stars }, constellationLines: { value: figures.lines },
    constellationDrawn: { value: 0 }, constellationLeaving: { value: 0 }, constellationLevel: { value: 0 }, constellationPulse: { value: 0 } }), [])
  const skyMaterial = useRef<ShaderMaterial>(null)
  const embers = useRef<Points<BufferGeometry, ShaderMaterial>>(null)
  const emberGeometry = useMemo(() => new BufferGeometry().setAttribute('position', new BufferAttribute(createEmberSeeds(), 3)), [])
  useEffect(() => () => emberGeometry.dispose(), [emberGeometry])
  const emberUniforms = useMemo(() => ({ travel: { value: 0 }, light: { value: 0 }, pixels: { value: 0 } }), [])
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
  useFrame(({ camera, scene, gl, size }, delta) => {
    const state = journey.current
    const limit = stream.current?.distanceLimit(state.distance) ?? state.distance
    const now = performance.now()
    if (pilot) updateMusicPilot(music.current, pilot.reader, pilot.profile, delta, now / 1000, reactivity, reducedMotion)
    if (pilot) updateValley(valley.current, pilot.reader, pilot.profile === 'candidate', state.distance, now / 1000, delta, reactivity, reducedMotion)
    if (pilot) {
      updateSongShape(song.current, pilot.reader.read(), delta, now / 1000, reactivity, reducedMotion, pilot.profile === 'candidate')
      if (song.current.wave > 0) launchValleyWave(valley.current, state.distance, now / 1000, song.current.wave)
      updateConstellationBeats(beats.current, pilot.reader.read(), now / 1000, delta, reactivity, reducedMotion,
        song.current.wave > 0)
    }
    const response = pilot ? music.current : undefined
    const shape = song.current
    updateJourney(state, signal, reactivity, reducedMotion, delta, now, limit, response)
    stream.current?.requestWindow(chunkIndexAt(state.distance))
    const z = localCameraZ(state.distance)
    const sunY = hoveringSunY(state.distance, reducedMotion)
    updateViewMotion(view.current, target.current, delta, reducedMotion)
    camera.position.set(view.current.x, 3.5 + view.current.y, z)
    camera.lookAt(0, 4.2, z - 59)
    for (const [index, mesh] of meshes.current) mesh.position.z = chunkRenderZ(index, state.distance)
    for (const [index, material] of materials.current) {
      writeValleyUniforms(valley.current, index, now / 1000, reactivity, material.uniforms.valleyWaves.value)
      material.uniforms.front.value = shape.front
      material.uniforms.afterglow.value = shape.afterglow
      material.uniforms.ignition.value = shape.light
      material.uniforms.heldLight.value = shape.heldLight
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
      material.uniforms.sunPosition.value.set(0, sunY, z - 88)
    }
    const candidateScale = 1 + (response?.body ?? 0) * .15 + (response?.low ?? 0) * .05
    const discScale = (1 + state.sunPulse * .05) * (1 - (response?.weight ?? 0)) + candidateScale * (response?.weight ?? 0)
    if (sun.current) {
      sun.current.position.set(0, sunY, z - 88)
      sun.current.scale.setScalar(discScale)
    }
    if (glow.current) {
      // Project the centre through the sphere onto the more distant halo.
      glow.current.position.set(-camera.position.x / 8, haloY(sunY, camera.position.y), z - 99)
    }
    if (sky.current) sky.current.position.copy(camera.position)
    if (sunMaterial.current) {
      sunMaterial.current.uniforms.phase.value = shape.phase
      sunMaterial.current.uniforms.ignition.value = shape.ignition
      sunMaterial.current.uniforms.activity.value = state.sun
      sunMaterial.current.uniforms.pulse.value = state.sunPulse
    }
    const airAccent = (response?.air ?? 0) * (response?.weight ?? 0)
    if (embers.current) {
      const points = embers.current
      const light = response ? emberLight(response, reactivity) : 0
      points.visible = light > .005
      if (points.visible) {
        points.geometry.setDrawRange(0, emberCount(quality))
        points.material.uniforms.travel.value = (state.distance % 240) / 240
        points.material.uniforms.light.value = light
        points.material.uniforms.pixels.value = gl.domElement.height
      }
    }
    if (skyMaterial.current) {
      skyMaterial.current.uniforms.phase.value = shape.phase
      skyMaterial.current.uniforms.ignition.value = shape.light
      skyMaterial.current.uniforms.atmosphereDensity.value = Math.min(1, (response?.atmosphere.density ?? 0) * (response?.weight ?? 0) + shape.haze)
      skyMaterial.current.uniforms.atmosphereWarmth.value = Math.min(1, (response?.atmosphere.warmth ?? 0) * (response?.weight ?? 0) + shape.warmth)
      skyMaterial.current.uniforms.airAccent.value = airAccent
      // Stars brighten as a build rises and flare when a drop lands (CS01).
      skyMaterial.current.uniforms.songPeak.value = Math.min(1, shape.build * .5 + shape.surge)
      skyMaterial.current.uniforms.detailDensity.value = quality === 'low' ? .0135 : .03
      const sky = skyMaterial.current.uniforms, sketch = beats.current
      sky.figureIndex.value = sketch.figure
      sky.figureAspect.value = size.width / Math.max(1, size.height)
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
      glowMaterial.current.uniforms.coronaRadius.value = 10.35 * discScale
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
    <points ref={embers} name="crimson-embers" geometry={emberGeometry} frustumCulled={false} renderOrder={1}>
      <shaderMaterial uniforms={emberUniforms} vertexShader={emberVertex} fragmentShader={emberFragment}
        blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
    </points>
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
