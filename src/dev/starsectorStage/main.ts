// Development page: today's cockpit over a still picture of a possible fifth place. Not in the app or its build.
//   ?picture=/@fs/absolute/path.png&spill=r,g,b   spill is the light the place throws on the cockpit
import { BufferAttribute, BufferGeometry, DoubleSide, LinearSRGBColorSpace, Mesh, NoColorSpace, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, TextureLoader, Vector2, WebGLRenderer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { multisampleCanvas } from '../../engine/multisample'
import { asteroidField, ROCK_COUNT, rockFragment, rockVertex } from '../../scenes/starsector/asteroids'
import { airframe, airframeLights, cockpitView, hullFragment, hullVertex, modelAirframe, routeLayout } from '../../scenes/starsector/cockpit'
import { createFlight } from '../../scenes/starsector/flight'
import { projectHud } from '../../scenes/starsector/hud'
import { createResonance, RESONANCE } from '../../scenes/starsector/resonance'
import { createRouteMap } from '../../scenes/starsector/routeMap'

const asked = new URLSearchParams(location.search)
const spill = (asked.get('spill') ?? '.8,.9,1').split(',').map(x => Number(x).toFixed(3))
const fov = 58, halfHeight = Math.tan((fov * Math.PI) / 360)
const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
const smooth = multisampleCanvas(renderer.getContext() as WebGL2RenderingContext)
renderer.autoClear = false
renderer.outputColorSpace = LinearSRGBColorSpace
const glass = document.createElement('canvas')
glass.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'
document.body.append(renderer.domElement, glass)

// The values the music would set, held at a fairly loud moment.
const u = {
  aspect: { value: 1 }, clockTime: { value: 21 }, travel: { value: 9 }, look: { value: new Vector2() }, warp: { value: 0 }, charge: { value: 0 },
  vesper: { value: 0 }, glacialis: { value: 0 }, abyss: { value: 1 }, iceLight: { value: 0 }, dropFlash: { value: 0 }, alternate: { value: 0.4 },
  sub: { value: 0.4 }, beat: { value: 0.3 }, mids: { value: 0.5 }, melody: { value: 0.5 }, glint: { value: 0.3 },
  meters: { value: new Float32Array([0.52, 0.62, 0.44, 0.5, 0.4, 0.3]) },
  rockDepths: { value: Float32Array.from({ length: ROCK_COUNT }, (_, i) => (i % 3 ? 0 : 1 + ((i * 37) % ROCK_COUNT) / ROCK_COUNT * 5)) },
  rockSpeed: { value: 0 }, intensity: { value: 0.5 }, region: { value: 3 },
}
// Every place tints the metal with its own light. Borrow The Abyss's slot for this one.
function relight(shader: string, theirs: string) {
  if (!shader.includes(theirs)) throw Error('The Abyss is no longer lit by ' + theirs)
  return shader.replace(theirs, `vec3(${spill.join(',')})`)
}
const litHull = relight(hullVertex, 'vec3(1.45,.24,.12)'), litRock = relight(rockFragment, 'vec3(1.,.26,.065)')

const camera = new PerspectiveCamera(fov, 1, 0.05, 100), scene = new Scene()
async function picture() {
  const map = await new TextureLoader().loadAsync(asked.get('picture') ?? '')
  map.colorSpace = NoColorSpace
  const { width, height } = map.image as HTMLImageElement
  const material = new ShaderMaterial({
    uniforms: { map: { value: map }, aspect: u.aspect, shape: { value: width / height } },
    vertexShader: 'varying vec2 at; void main(){ at=position.xy; gl_Position=vec4(position.xy,.9999,1.); }',
    fragmentShader: 'varying vec2 at; uniform sampler2D map; uniform float aspect,shape; void main(){ vec2 k=vec2(min(1.,aspect/shape),min(1.,shape/aspect)); gl_FragColor=vec4(texture2D(map,.5+.5*at*k).rgb,1.); }',
    depthWrite: false,
  })
  const mesh = new Mesh(new PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  return mesh
}
function rocks() {
  const field = asteroidField(), geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(field.positions, 3))
  geometry.setAttribute('placement', new BufferAttribute(field.placements, 4))
  const mesh = new Mesh(geometry, new ShaderMaterial({ uniforms: u, vertexShader: rockVertex, fragmentShader: litRock }))
  mesh.frustumCulled = false
  return mesh
}
async function hull() {
  const { scene: model } = await new GLTFLoader().loadAsync('/models/starsector/cockpit.glb')
  const { attributes, index } = (model.getObjectByName('cockpit-hull') as Mesh).geometry
  const order = index?.array ?? Array.from({ length: attributes.position.count }, (_, i) => i)
  const data = modelAirframe(attributes.position, attributes.color, order, airframeLights(airframe()))
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(data.positions, 3))
  geometry.setAttribute('finish', new BufferAttribute(data.finishes, 4))
  const mesh = new Mesh(geometry, new ShaderMaterial({ uniforms: u, vertexShader: litHull, fragmentShader: hullFragment, side: DoubleSide }))
  mesh.scale.set(halfHeight, halfHeight, 1)
  mesh.frustumCulled = false
  return mesh
}

function instruments(width: number, height: number) {
  const s = createFlight(), map = createRouteMap(), r = createResonance()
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
  s.visibleRegion = 4
  projectHud(glass, width, height, s, false, map, r)
  // The map only knows four places, so leave its screen empty.
  const c = glass.getContext('2d')!, { rx } = routeLayout(width, height), half = height * 0.066
  const scale = glass.width / width
  c.setTransform(scale, 0, 0, scale, 0, 0)
  c.clearRect(width / 2 - rx * 1.45, height * cockpitView.mapCenter - half, rx * 2.9, half * 2)
}

scene.add(await picture(), rocks(), await hull())
function draw() {
  const aspect = innerWidth / innerHeight
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = u.aspect.value = aspect
  camera.updateProjectionMatrix()
  smooth.fit()
  renderer.clear()
  renderer.render(scene, camera)
  smooth.present()
  instruments(innerWidth, innerHeight)
}
addEventListener('resize', draw)
draw()
Object.assign(window, { __stage: { ready: true } })
