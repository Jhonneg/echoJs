// One jump, frame by frame: out of The Abyss and into the Shell. The app's own flight decides when to charge, jump,
// arrive and strike, from the app's own analysis of a generated song. The Shell stands in for Aurelia, the next place
// on today's route.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, Mesh, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, type WebGLRenderer } from 'three'
import type { multisampleCanvas } from '../../engine/multisample'
import { ROCK_COUNT, rockSpeed } from '../../scenes/starsector/asteroids'
import { createFlight, updateFlight } from '../../scenes/starsector/flight'
import { createTunnel, updateTunnel } from '../../scenes/starsector/hyperdrive'
import { createResonance, recordResonance } from '../../scenes/starsector/resonance'
import { screenVertex, spaceFragment } from '../../scenes/starsector/space'
import { speedFragment, speedQuads, speedVertex } from '../../scenes/starsector/streaks'
import { CHAIN, STRIKE_COUNT } from '../../scenes/starsector/strikes'
import { createFlashMeter } from '../neonCity/flashMeter'
import { analyse } from '../neonCity/offline'
import { fov, hull, instruments, rocks, swap } from './cockpit'
import { glowFragment, glowVertex, planetFragment, planetVertex, shellFragment, shellGeometry, shellSky, shellVertex, starFragment, starVertex } from './shell'
import { SONG_RATE, songSamples } from './song'

export const FPS = 60
const LIGHT = 'vec3(.7,.88,1.15)'
// Where the tunnel covers the picture, from the sky shader's own sums.
const cover = `
float hash(vec2 p) { vec3 q=fract(p.xyx*vec3(.1031,.103,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p) { vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float tunnelCover(vec2 screen) {
  if(warp<=0. && arrival<=0.) return 0.;
  vec2 p=screen-vec2(0.,.048)+look;
  float r=length(p), reach=length(vec2(aspect*.5,.56))+.16;
  if(arrival>0.) {
    vec2 dir=p/max(r,.001);
    float tear=.6*noise(dir*21.+5.)+.4*noise(dir*57.);
    return 1.-smoothstep(-.16,.16,arrival*(reach+.8)/.42-.16-r-.6*tear);
  }
  float away=r-reach*pow(warp,1.54)+(noise(p*6.+travel*.31)-.5)*.13*warp;
  return (1.-smoothstep(-.07,.07,away))*smoothstep(0.,.21,warp);
}`

const v = <T>(value: T) => ({ value })
const zeros = ['clockTime', 'travel', 'passage', 'region', 'vesper', 'glacialis', 'abyss', 'warp', 'charge', 'bass', 'sub', 'mids', 'melody', 'air', 'glint', 'beat', 'activity', 'bassPulse', 'thrust', 'waveStrength', 'tailLight',
  'intensity', 'dropFlash', 'arrival', 'speed', 'iceLight', 'alternate', 'rockSpeed', 'hype', 'streakOffset'] as const
const uniforms = () => ({
  ...(Object.fromEntries(zeros.map(name => [name, v(0)])) as Record<(typeof zeros)[number], { value: number }>),
  resolution: v(1080), aspect: v(1), hue: v(0.5), waveAge: v(1), look: v(new Vector2()), sighting: v(new Vector3(-1, 0, 0)), starLight: v(0.6), stand: v(new Vector3(...(new URLSearchParams(location.search).get('stand') ?? '.42,.12,.66').split(',').map(Number) as [number, number, number])),
  strikes: v(new Float32Array(STRIKE_COUNT * 3)), struck: v(new Float32Array(STRIKE_COUNT)), links: v(new Float32Array(STRIKE_COUNT * CHAIN * 4)),
  rockDepths: v(new Float32Array(ROCK_COUNT)), meters: v(new Float32Array(6)),
})

export async function createClip(renderer: WebGLRenderer, smooth: ReturnType<typeof multisampleCanvas>, glass: HTMLCanvasElement) {
  const frames = analyse(songSamples(), SONG_RATE, FPS), u = uniforms(), scene = new Scene(), camera = new PerspectiveCamera(fov, 1, 0.05, 100), dt = 1 / FPS
  const add = (object: Mesh, order = 0) => { object.frustumCulled = false; object.renderOrder = order; scene.add(object); return object }
  const shader = (vertexShader: string, fragmentShader: string, more = {}) => new ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, ...more })

  // Aurelia's view and light make way for the Shell's.
  let sky = swap(spaceFragment, 'c=gold*aurelia(skyPoint,sky,smoothstep(.52,1.46,aspect));', 'c=gold*shellSky(skyPoint,sky);')
  sky = swap(sky, 'vec3 tint=vec3(1.,.8,.52)*max(', 'vec3 tint=vec3(.8,.92,1.)*max(')
  sky = swap(sky, 'vec3 vesperSky(', shellSky + 'vec3 vesperSky(')
  add(new Mesh(new PlaneGeometry(2, 2), shader(screenVertex, sky, { depthWrite: false })), 1)
  const { geometry, struck } = shellGeometry()
  const place = [
    add(new Mesh(new SphereGeometry(1, 48, 24), shader(starVertex, starFragment(cover), { transparent: true })), 2),
    add(new Mesh(geometry, shader(shellVertex, shellFragment(cover), { transparent: true, side: DoubleSide, forceSinglePass: true })), 3),
    add(new Mesh(new PlaneGeometry(2, 2), shader(planetVertex, planetFragment(cover), { transparent: true, depthWrite: false })), 4),
    add(new Mesh(new PlaneGeometry(2, 2), shader(glowVertex, glowFragment(cover), { transparent: true, depthWrite: false, blending: AdditiveBlending })), 5),
  ]
  const quads = new BufferGeometry()
  quads.setAttribute('placement', new BufferAttribute(speedQuads(), 4))
  quads.setDrawRange(0, quads.getAttribute('placement').count)
  add(new Mesh(quads, shader(speedVertex, swap(speedFragment, 'vec3(1.,.59,.28)', LIGHT), { transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor })), 6)
  add(rocks(u, 'vec3(1.,.59,.28)', LIGHT))
  add(await hull(u, 'vec3(.92,.45,.18)', LIGHT))

  const s = createFlight(), tunnel = createTunnel(), resonance = createResonance()
  s.region = 3
  s.routeTime = 38; s.regionDistance = 14; s.distance = 9; s.clock = 21; s.abyss = 1
  let at = 0, strikes = 0
  const there = () => s.region === 0
  function advance() {
    const heard = frames[at++]
    updateFlight(s, heard, heard.updatedAtSeconds, dt, 1, false, { x: 0, y: 0 })
    updateTunnel(tunnel, s)
    recordResonance(resonance, s, dt)
    if (s.strikes.count !== strikes) {
      // Each strike lights one plate. The golden ratio spreads them out without a pattern.
      strikes = s.strikes.count
      u.struck.value[(strikes - 1) % STRIKE_COUNT] = struck[Math.floor(((strikes * 0.61803399) % 1) * struck.length)]
    }
    const loud = 0.62 + 0.5 * s.structure.section
    u.starLight.value += (loud - u.starLight.value) * -Math.expm1(-dt / 1.6)
    const values = {
      clockTime: s.clock, travel: s.distance, rockDepths: s.rockDepths, rockSpeed: rockSpeed(s.rush), hype: s.hype.level, streakOffset: s.hype.offset, region: s.region, passage: -Math.expm1(-s.regionDistance / 24),
      vesper: s.vesper, glacialis: s.glacialis, abyss: s.abyss, intensity: s.intensity, iceLight: s.iceLight, tailLight: s.tailLight, warp: tunnel.warp, arrival: tunnel.arrival, charge: s.charge, speed: s.speed, activity: s.rhythm,
      bass: s.bass, sub: s.sub, mids: s.lowMid + 0.46 * s.ping, melody: s.highMid + 0.55 * s.ping, air: s.air, glint: s.spark + 0.48 * s.presence, hue: s.color, beat: s.kick, bassPulse: s.bassPulse, meters: s.meters, waveAge: s.waveAge,
      waveStrength: s.waveStrength, thrust: s.thrust, alternate: s.detector.alternate * s.kick, dropFlash: s.dropFlash, strikes: s.strikes.data,
    }
    for (const [name, value] of Object.entries(values)) (u as Record<string, { value: unknown }>)[name].value = value
    u.sighting.value.set(s.sighting.place, s.sighting.age, s.sighting.seed)
  }
  function draw() {
    const width = innerWidth, height = innerHeight
    if (glass.clientWidth && renderer.domElement.width !== Math.floor(width * renderer.getPixelRatio())) renderer.setSize(width, height)
    camera.aspect = u.aspect.value = width / height
    camera.updateProjectionMatrix()
    u.resolution.value = renderer.domElement.height
    for (const part of place) part.visible = there()
    smooth.fit()
    renderer.clear()
    renderer.render(scene, camera)
    smooth.present()
    instruments(glass, width, height, s, resonance, there() ? 4 : 3)
  }
  const api = {
    frames: frames.length,
    /** Fly on to this frame and draw it. Frames can't be drawn twice or in reverse. */
    show(frame: number) { while (at <= frame && at < frames.length) advance(); draw() },
    get phase() { return s.phase },
    /** Milliseconds of graphics work per picture at the current frame. */
    time() {
      const gl = renderer.getContext() as WebGL2RenderingContext, dot = new Uint8Array(4)
      // Reading a pixel waits for the drawing. Read the real canvas: our own multisampled buffer can't be read.
      const bind = (target: WebGLFramebuffer | null) => WebGL2RenderingContext.prototype.bindFramebuffer.call(gl, gl.READ_FRAMEBUFFER, target)
      const wait = () => {
        smooth.present()
        const before = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null
        bind(null)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot)
        bind(before)
      }
      const once = () => { renderer.clear(); renderer.render(scene, camera) }
      once(); wait()
      const start = performance.now()
      for (let i = 0; i < 60; i++) once()
      wait()
      return (performance.now() - start) / 60
    },
    /** Frames from..to as H.264, in base64 pieces for the script that puts the film together. */
    film: (from: number, to: number, take: (piece: string) => Promise<unknown>) => film(renderer.domElement, glass, api.show, from, to, take),
    /** The project's flash estimate over frames from..to. Use a page of 1024 x 768. */
    flashes(from: number, to: number) {
      const width = innerWidth, height = innerHeight, c = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!, meter = createFlashMeter(width, height, 4, FPS)
      for (let i = from; i < to; i++) { api.show(i); c.drawImage(renderer.domElement, 0, 0, width, height); meter.add(c.getImageData(0, 0, width, height).data) }
      return meter.reports
    },
  }
  return api
}

async function film(canvas: HTMLCanvasElement, glass: HTMLCanvasElement, show: (frame: number) => void, from: number, to: number, take: (piece: string) => Promise<unknown>) {
  const { width, height } = canvas, picture = new OffscreenCanvas(width, height), c = picture.getContext('2d', { alpha: false })!
  let parts: Uint8Array[] = [], failed: unknown
  const encoder = new VideoEncoder({ output: chunk => { const bytes = new Uint8Array(chunk.byteLength); chunk.copyTo(bytes); parts.push(bytes) }, error: error => { failed = error } })
  encoder.configure({ codec: 'avc1.640033', width, height, framerate: FPS, bitrate: 50_000_000, latencyMode: 'quality', avc: { format: 'annexb' } })
  const send = async () => {
    const sent = parts
    parts = []
    if (sent.length) await take(await new Promise<string>(resolve => { const reader = new FileReader(); reader.onload = () => resolve((reader.result as string).split(',')[1]); reader.readAsDataURL(new Blob(sent as BlobPart[])) }))
  }
  for (let i = from; i < to; i++) {
    show(i)
    c.drawImage(canvas, 0, 0)
    c.drawImage(glass, 0, 0, width, height)
    const frame = new VideoFrame(picture, { timestamp: ((i - from) * 1e6) / FPS })
    encoder.encode(frame, { keyFrame: (i - from) % 60 === 0 })
    frame.close()
    while (encoder.encodeQueueSize > 6) await new Promise(resolve => setTimeout(resolve, 2))
    if (failed) throw failed
    if (i % 30 === 0) await send()
  }
  await encoder.flush()
  await send()
  encoder.close()
}
