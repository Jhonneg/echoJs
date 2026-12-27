import { Component, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BackSide, MathUtils, Mesh, NormalBlending, PerspectiveCamera, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2, Vector3 } from 'three'
import { musicFeaturesFresh, type MusicFeatureReader } from '../../audio/musicFeatures'
import type { GraphicsQuality } from '../../engine/quality'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import { createViewMotion, fieldOfView, hoverAngle, updateViewMotion } from './cameraMotion'
import { createConstellationBeats, updateConstellationBeats, type ConstellationBeats } from './constellationBeats'
import { createFrame } from './frame'
import { createMusicPilot, updateMusicPilot, type MusicPilot } from './musicPilot'
import { CRIMSON_MAX_SPEED } from './response'
import { figures, skyFragment, sunVertex } from './sky'
import { glowFragment, SUN_AWAY, SUN_SIZE, sunFragment } from './solarShaders'
import { SONG_SHAPE, createSongShape, updateSongShape, type SongShape } from './songShape'
import { createStory, updateStory, type Story } from './story'
import { chunkIndexAt, createTerrainStream, periodStart, type TerrainSnapshot } from './terrainStream'
import { createWorld, loadRock, type RockFiles } from './world'
import './crimson-horizon.css'

const FILES = `${import.meta.env.BASE_URL}models/crimson-horizon/`
const START = 40, EYE = 6, LOOK_UP = MathUtils.degToRad(1.2), LIGHT = MathUtils.degToRad(11)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** The sky, the sun and its glow: the same shaders at every distance, far beyond the ground. */
function createSky(quality: GraphicsQuality) {
  const sunDir = new Vector3(), lightDir = new Vector3(0, Math.sin(LIGHT), -Math.cos(LIGHT)), phase = { value: 0 }, dark = { value: 0 }, open = { value: 0 }
  const sky = { phase, dark, ignition: { value: 0 }, atmosphereDensity: { value: 0 }, atmosphereWarmth: { value: 0 }, airAccent: { value: 0 }, songPeak: { value: 0 }, detailDensity: { value: quality === 'low' ? .0135 : .03 },
    figureIndex: { value: 0 }, figureAspect: { value: 1 }, constellationStars: { value: figures.stars }, constellationLines: { value: figures.lines },
    constellationDrawn: { value: 0 }, constellationLeaving: { value: 0 }, constellationLevel: { value: 0 }, constellationPulse: { value: 0 } }
  const sun = { phase, dark, open, sunDir: { value: sunDir }, lightDir: { value: lightDir }, ignition: { value: 0 }, activity: { value: 0 }, pulse: { value: 0 } }
  const glow = { phase, ignition: { value: 0 }, airAccent: { value: 0 }, corona: { value: 0 }, coronaRadius: { value: 10.35 }, glowActivity: { value: 0 }, pulse: { value: 0 } }
  const make = (name: string, geometry: SphereGeometry | PlaneGeometry, order: number, uniforms: object, fragmentShader: string, more: object) => {
    const mesh = new Mesh(geometry, new ShaderMaterial({ vertexShader: sunVertex, fragmentShader, uniforms: uniforms as never, toneMapped: false, ...more }))
    mesh.name = name; mesh.renderOrder = order; mesh.frustumCulled = false
    return mesh
  }
  // Drawn after the ground, so nothing hidden behind rock is worked out.
  const meshes = {
    sun: make('crimson-sun', new SphereGeometry(1, 96, 64), 8, sun, sunFragment, {}),
    sky: make('crimson-sky', new SphereGeometry(900, 48, 32), 9, sky, skyFragment, { side: BackSide, depthWrite: false, dithering: true }),
    glow: make('crimson-glow', new PlaneGeometry(64, 64), 10, glow, glowFragment, { transparent: true, depthWrite: false, blending: NormalBlending }),
  }
  return {
    sunDir, lightDir, meshes,
    update(camera: PerspectiveCamera, distance: number, still: boolean, aspect: number, shape: SongShape, story: Story, music: MusicPilot, beats: ConstellationBeats) {
      // The sun beats with the bass, swelling and brightening its rim on every hit.
      const beat = music.low * music.weight, swell = 1 + music.weight * (music.body * .15 + music.low * .05), height = hoverAngle(distance, still), accent = music.air * music.weight
      sunDir.set(0, Math.sin(height), -Math.cos(height))
      meshes.sky.position.copy(camera.position); meshes.glow.position.copy(camera.position).addScaledVector(sunDir, SUN_AWAY); meshes.glow.lookAt(camera.position); meshes.sun.position.copy(meshes.glow.position)
      meshes.sun.scale.setScalar(Math.sin(SUN_SIZE) * SUN_AWAY * swell); meshes.glow.scale.setScalar(Math.tan(SUN_SIZE) * SUN_AWAY / 10.35)
      phase.value = shape.phase; dark.value = story.charge; open.value = story.open
      sun.ignition.value = story.burn; sun.activity.value = story.burn * .8; sun.pulse.value = beat
      glow.ignition.value = story.open; glow.airAccent.value = accent; glow.coronaRadius.value = 10.35 * swell
      glow.glowActivity.value = Math.min(SONG_SHAPE.glowCap, .1 + .7 * story.open + .4 * music.glowActivity * music.weight + shape.glow)
      glow.corona.value = Math.max(lerp(.12, .9, story.open), shape.corona, beat * (2 - swell))
      sky.ignition.value = story.open * .9; sky.airAccent.value = accent
      sky.atmosphereDensity.value = Math.min(1, Math.max(.3, music.atmosphere.density * music.weight) + shape.haze); sky.atmosphereWarmth.value = Math.min(1, Math.max(.5 * story.open, music.atmosphere.warmth * music.weight) + shape.warmth)
      // Stars brighten as a build rises and flare when a drop lands.
      sky.songPeak.value = Math.min(1, Math.max(shape.build * .5 + shape.surge, .6 * story.open))
      sky.figureIndex.value = beats.figure; sky.figureAspect.value = aspect; sky.constellationDrawn.value = beats.drawn; sky.constellationLeaving.value = beats.leaving
      sky.constellationLevel.value = beats.level; sky.constellationPulse.value = beats.pulse
    },
    dispose() { for (const m of Object.values(meshes)) { m.geometry.dispose(); m.material.dispose() } },
  }
}

type SceneStatus = 'loading' | 'ready' | 'waiting' | 'error'
interface ValleyProps {
  quality: GraphicsQuality, reactivity: number, musicFeatures: MusicFeatureReader, still: boolean, mouse: RefObject<{ x: number, y: number }>, attempt: number
  onStatus: (status: SceneStatus) => void
  /** For checks: called after every picture with what the song has done to the valley. */
  onStory?: (story: Story, distance: number) => void
}

function Valley({ quality, reactivity, musicFeatures, still, mouse, attempt, onStatus, onStory }: ValleyProps) {
  const scene = useThree(state => state.scene)
  const [ground, setGround] = useState<TerrainSnapshot>({ floor: null, chunks: [], error: false, ready: false })
  const [rock, setRock] = useState<RockFiles | null>(null)
  const stream = useRef<ReturnType<typeof createTerrainStream> | null>(null), distance = useRef(START), started = useRef(false), failed = useRef(false)
  const reported = useRef<SceneStatus>('loading'), report = useCallback((status: SceneStatus) => {
    if (reported.current !== status) { reported.current = status; onStatus(status) }
  }, [onStatus])
  useEffect(() => {
    let left = false
    const fail = () => { if (!left) { failed.current = true; report('error') } }
    failed.current = started.current = false
    report('loading')
    let files: RockFiles | undefined
    loadRock(FILES).then(loaded => { files = loaded; if (left) loaded.stone.dispose(); else setRock(loaded) }).catch(fail)
    try {
      stream.current = createTerrainStream(new Worker(new URL('./terrain.worker.ts', import.meta.url), { type: 'module' }), next => { setGround(next); if (next.error) fail() }, distance.current)
    } catch { fail() }
    return () => { left = true; stream.current?.dispose(); stream.current = null; files?.stone.dispose() }
  }, [attempt, report])

  const sky = useMemo(() => createSky(quality), [quality]), frame = useMemo(() => createFrame(quality), [quality])
  useEffect(() => () => sky.dispose(), [sky])
  useEffect(() => () => frame.dispose(), [frame])
  const { floor } = ground, world = useMemo(() => floor && rock ? createWorld(quality, floor, rock, sky.sunDir, sky.lightDir) : null, [quality, floor, rock, sky])
  useEffect(() => {
    if (!world) return
    scene.add(world.group)
    return () => { scene.remove(world.group); world.dispose() }
  }, [scene, world])
  useEffect(() => world?.setChunks(ground.chunks), [world, ground])

  const song = useRef(createSongShape()), pilot = useRef(createMusicPilot()), beats = useRef(createConstellationBeats()), story = useRef(createStory()), lean = useRef(createViewMotion())
  const look = useRef({ sun: new Vector2(), threshold: 0, glow: 0, shafts: 0 }), point = useRef(new Vector3())
  // This draws the picture itself: a positive priority takes over from the default renderer.
  useFrame(({ gl, scene, camera, size, viewport }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return
    const dt = Math.max(0, Math.min(.1, Number.isFinite(delta) ? delta : 0)), now = performance.now() / 1000, view = musicFeatures.read(), live = musicFeaturesFresh(view, now) && reactivity > 0
    const shape = song.current, music = pilot.current, s = story.current
    updateMusicPilot(music, musicFeatures, 'candidate', dt, now, reactivity, still)
    updateSongShape(shape, view, dt, now, reactivity, still, true)
    updateConstellationBeats(beats.current, view, now, dt, reactivity, still, shape.wave > 0)

    // Travel is steady and straight. It only waits when the ground ahead isn't ready.
    const ready = !!world && started.current, next = distance.current + CRIMSON_MAX_SPEED * dt, limit = stream.current?.distanceLimit(distance.current) ?? distance.current
    if (ready && !still) distance.current = Math.max(distance.current, Math.min(next, limit))
    const far = distance.current
    stream.current?.requestWindow(chunkIndexAt(far))
    if (ground.ready && world) started.current = true
    if (failed.current) report('error')
    else if (started.current) report(!still && next > limit + 1e-5 ? 'waiting' : 'ready')
    updateStory(s, shape.structure, view, live, now, dt, far, shape.hold, reactivity, still)

    // The mouse moves the view a little to each side, always towards the same point ahead.
    updateViewMotion(lean.current, mouse.current, dt, still)
    const z = periodStart(far) - far, sway = (k: number) => Math.sin(s.time * k) + Math.sin(s.time * k * 1.73 + 2), jolt = still ? 0 : s.shake
    camera.position.set(lean.current.x + .05 * jolt * sway(41), EYE + lean.current.y + .1 * jolt * sway(53), z)
    camera.up.set(0, 1, 0); camera.lookAt(.05 * jolt * sway(41), EYE + 59 * Math.tan(LOOK_UP), z - 59)
    const aspect = size.width / Math.max(1, size.height), fov = fieldOfView(aspect)
    if (camera.fov !== fov || camera.aspect !== aspect) { camera.fov = fov; camera.aspect = aspect; camera.updateProjectionMatrix() }
    camera.updateMatrixWorld()

    sky.update(camera, far, still, aspect, shape, s, music, beats.current)

    const width = Math.max(1, Math.round(size.width * viewport.dpr)), tall = Math.max(1, Math.round(size.height * viewport.dpr))
    if (world) { world.update(s, far, dt, tall / 2 / Math.tan(MathUtils.degToRad(fov / 2))); world.shade(gl, scene, camera.position.x) }
    const beat = music.low * music.weight, at = point.current.copy(sky.meshes.glow.position).project(camera), l = look.current
    l.sun.set(at.x * .5 + .5, at.y * .5 + .5); l.threshold = lerp(.35, .7, s.open); l.glow = lerp(.28, .36, s.open); l.shafts = lerp(.12, .34, s.open) + .03 * beat * s.open
    frame.resize(width, tall)
    frame.draw(gl, scene, camera, l)
    onStory?.(s, far)
  }, 1)
  return <>{Object.values(sky.meshes).map(mesh => <primitive key={mesh.name} object={mesh} dispose={null} />)}</>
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

export default function CrimsonHorizonScene({ musicFeatures, reactivity, quality, onStory }: Pick<ValleyProps, 'musicFeatures' | 'reactivity' | 'quality' | 'onStory'>) {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => true)
  const mouse = useRef({ x: 0, y: 0 })
  const [status, setStatus] = useState<SceneStatus>('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const reset = () => { mouse.current.x = 0; mouse.current.y = 0 }
    window.addEventListener('blur', reset)
    return () => window.removeEventListener('blur', reset)
  }, [])
  return <section className="crimson-stage" aria-label="Crimson Horizon: a flight through a dark mountain valley whose cracked floor breaks open as the sun catches fire"
    onPointerMove={event => {
      if (event.pointerType !== 'mouse' || reducedMotion) return
      const bounds = event.currentTarget.getBoundingClientRect()
      mouse.current.x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1))
      mouse.current.y = Math.max(-1, Math.min(1, 1 - (event.clientY - bounds.top) / bounds.height * 2))
    }}
    onPointerLeave={() => { mouse.current.x = 0; mouse.current.y = 0 }}>
    <SceneBoundary>
      <LandscapeCanvas cameraTilt={false} reactivity={reactivity} quality={quality} reducedMotion={reducedMotion}
        projection="perspective" camera={{ position: [0, EYE, 0], fov: 42, near: .3, far: 1200 }}
        frameloop="always"
        fallback={<p className="crimson-fallback">Crimson Horizon can’t be shown because this browser can’t use WebGL. Audio still works: use the controls below to choose audio or another landscape.</p>}>
        <Valley quality={quality} musicFeatures={musicFeatures} mouse={mouse} still={reducedMotion} reactivity={reactivity} attempt={attempt} onStatus={setStatus} onStory={onStory} />
      </LandscapeCanvas>
    </SceneBoundary>
    <div className="crimson-brand" aria-hidden="true">Crimson Horizon</div>
    {status !== 'ready' && <div className="crimson-status" role="status">
      {status === 'error' ? <>The landscape could not load. <button onClick={() => setAttempt(value => value + 1)}>Retry landscape</button></>
        : status === 'loading' ? 'Preparing landscape…' : 'Loading terrain…'}
    </div>}
  </section>
}
