// Development page for a possible fifth Starsector place. Not in the app or its build.
//   ?picture=/@fs/absolute/path.png&spill=r,g,b   the cockpit over a still picture; spill is the light thrown on it
//   ?clip                                         a jump into the Shell, drawn live, one frame at a time when asked
import { LinearSRGBColorSpace, Mesh, NoColorSpace, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, TextureLoader, Vector2, WebGLRenderer } from 'three'
import { multisampleCanvas } from '../../engine/multisample'
import { ROCK_COUNT } from '../../scenes/starsector/asteroids'
import { createFlight } from '../../scenes/starsector/flight'
import { createResonance, RESONANCE } from '../../scenes/starsector/resonance'
import { createClip } from './clip'
import { fov, hull, instruments, rocks } from './cockpit'

const asked = new URLSearchParams(location.search)
const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
const smooth = multisampleCanvas(renderer.getContext() as WebGL2RenderingContext)
renderer.autoClear = false
renderer.outputColorSpace = LinearSRGBColorSpace
renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
renderer.setSize(innerWidth, innerHeight)
const glass = document.createElement('canvas')
glass.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'
document.body.append(renderer.domElement, glass)

async function still() {
  const light = `vec3(${(asked.get('spill') ?? '.8,.9,1').split(',').map(x => Number(x).toFixed(3)).join(',')})`
  // The values the music would set, held at a fairly loud moment. The place borrows The Abyss's slot.
  const u = {
    aspect: { value: 1 }, clockTime: { value: 21 }, look: { value: new Vector2() }, warp: { value: 0 }, charge: { value: 0 },
    vesper: { value: 0 }, glacialis: { value: 0 }, abyss: { value: 1 }, iceLight: { value: 0 }, dropFlash: { value: 0 }, alternate: { value: 0.4 },
    sub: { value: 0.4 }, beat: { value: 0.3 }, mids: { value: 0.5 }, melody: { value: 0.5 }, glint: { value: 0.3 },
    meters: { value: new Float32Array([0.52, 0.62, 0.44, 0.5, 0.4, 0.3]) },
    rockDepths: { value: Float32Array.from({ length: ROCK_COUNT }, (_, i) => (i % 3 ? 0 : 1 + (((i * 37) % ROCK_COUNT) / ROCK_COUNT) * 5)) },
  }
  const map = await new TextureLoader().loadAsync(asked.get('picture') ?? '')
  map.colorSpace = NoColorSpace
  const { width, height } = map.image as HTMLImageElement
  const material = new ShaderMaterial({
    uniforms: { map: { value: map }, aspect: u.aspect, shape: { value: width / height } },
    vertexShader: 'varying vec2 at; void main(){ at=position.xy; gl_Position=vec4(position.xy,.9999,1.); }',
    fragmentShader: 'varying vec2 at; uniform sampler2D map; uniform float aspect,shape; void main(){ vec2 k=vec2(min(1.,aspect/shape),min(1.,shape/aspect)); gl_FragColor=vec4(texture2D(map,.5+.5*at*k).rgb,1.); }',
    depthWrite: false,
  })
  const picture = new Mesh(new PlaneGeometry(2, 2), material)
  picture.frustumCulled = false
  picture.renderOrder = -1
  const scene = new Scene(), camera = new PerspectiveCamera(fov, innerWidth / innerHeight, 0.05, 100)
  scene.add(picture, rocks(u, 'vec3(1.,.26,.065)', light), await hull(u, 'vec3(1.45,.24,.12)', light))
  u.aspect.value = camera.aspect
  smooth.fit()
  renderer.clear()
  renderer.render(scene, camera)
  smooth.present()
  const s = createFlight(), r = createResonance()
  s.speed = 0.4
  // A made-up minute of a song: verse, build, drop, chorus.
  for (let i = 0; i < RESONANCE.samples; i++) {
    const t = i / RESONANCE.samples
    r.field[i] = (t < 0.3 ? 0.3 : t < 0.52 ? 0.42 : 0.72) + 0.05 * Math.sin(i * 0.11) + 0.03 * Math.sin(i * 0.37)
    r.pressure[i] = t > 0.34 && t < 0.52 ? ((t - 0.34) / 0.18) * 0.9 : 0
  }
  r.rupture[Math.floor(RESONANCE.samples * 0.52)] = 1
  r.head = RESONANCE.samples - 1
  r.shown = 1
  instruments(glass, innerWidth, innerHeight, s, r, 4)
}

const clip = asked.has('clip') ? await createClip(renderer, smooth, glass) : await still()
Object.assign(window, { __stage: { ready: true, clip } })
