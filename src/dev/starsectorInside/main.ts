// Development page: how Starsector could look from inside its places. Still pictures, no music, not in the app or its build.
//   ?view=aurelia-outside | aurelia-inside | abyss-inside   ?bob=0|1   ?hull=0 hides the cockpit   ?time=1 reports GPU time
import { BufferAttribute, BufferGeometry, Color, Matrix3, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, LinearSRGBColorSpace, SRGBColorSpace } from 'three'
import { screenVertex as outsideVertex, spaceFragment } from '../../scenes/starsector/space'
import { asteroidField, ROCK_COUNT, rockFragment, rockVertex } from '../../scenes/starsector/asteroids'
import { multisampleCanvas } from '../../engine/multisample'
import { STRIKE_COUNT, CHAIN } from '../../scenes/starsector/strikes'
import { abyssInside } from './abyss'
import { aureliaInside } from './aurelia'
import { bobblehead, drawGlass, hull } from './cockpit'

const asked = new URLSearchParams(location.search), view = asked.get('view') ?? 'aurelia-outside'
const abyss = view === 'abyss-inside', inside = view !== 'aurelia-outside', bob = (asked.get('bob') ?? (inside ? '0' : '1')) === '1'
const fov = 58, halfHeight = Math.tan(fov * Math.PI / 360)
const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
const gl = renderer.getContext() as WebGL2RenderingContext, bindCanvas = gl.bindFramebuffer.bind(gl), smooth = multisampleCanvas(gl)
renderer.autoClear = false; renderer.outputColorSpace = LinearSRGBColorSpace
const glass = document.createElement('canvas'), root = document.getElementById('root')!
glass.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; root.append(renderer.domElement, glass)

// The values the music would set, held at a loud moment.
const loud = inside ? 1 : .55
const u = {
  resolution: { value: 1080 }, aspect: { value: 1 }, clockTime: { value: 21 }, travel: { value: 9 }, region: { value: abyss ? 3 : 0 }, passage: { value: .45 }, vesper: { value: 0 }, glacialis: { value: 0 }, abyss: { value: abyss ? 1 : 0 },
  warp: { value: 0 }, charge: { value: 0 }, bass: { value: .5 * loud }, sub: { value: .45 * loud }, mids: { value: .5 }, melody: { value: .5 }, air: { value: .3 }, glint: { value: .3 }, hue: { value: .5 }, beat: { value: .4 * loud }, activity: { value: .5 },
  bassPulse: { value: .4 * loud }, thrust: { value: 0 }, waveAge: { value: 1 }, waveStrength: { value: 0 }, tailLight: { value: 0 }, intensity: { value: .5 }, dropFlash: { value: 0 }, look: { value: new Vector2() }, shift: { value: 0 }, arrival: { value: 0 },
  tunnelColours: { value: new Float32Array(12) }, tunnelGlow: { value: new Float32Array(3) }, sighting: { value: new Vector3(-1, 0, 0) }, strikes: { value: new Float32Array(STRIKE_COUNT * 3) }, links: { value: new Float32Array(STRIKE_COUNT * CHAIN * 4) },
  rush: { value: .4 }, speed: { value: 1 }, rockDepths: { value: Float32Array.from({ length: ROCK_COUNT }, (_, i) => .5 + (i * 37 % ROCK_COUNT) / ROCK_COUNT * 5.4) },
  iceLight: { value: 0 }, alternate: { value: .4 }, meters: { value: new Float32Array(inside ? [.52, .62, .44, .5, .4, .3] : [.34, .4, .3, .33, .26, .2]) },
}
const camera = new PerspectiveCamera(fov, 1, .05, 400), pilot = new PerspectiveCamera(fov, 1, .05, 100)
const outside = new Scene(), ship = new Scene()
const place = inside ? (abyss ? abyssInside() : aureliaInside()) : undefined
if (place) {
  outside.add(place.world); camera.position.copy(place.eye)
  camera.rotation.set(place.pitch, 'yaw' in place ? Number(place.yaw) : 0, 0, 'YXZ'); camera.updateMatrixWorld()
} else {
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: { ...u }, vertexShader: outsideVertex, fragmentShader: spaceFragment, depthTest: false, depthWrite: false }))
  sky.frustumCulled = false; outside.add(sky)
  const field = asteroidField(), stones = new BufferGeometry()
  stones.setAttribute('position', new BufferAttribute(field.positions, 3)); stones.setAttribute('placement', new BufferAttribute(field.placements, 4))
  const rocks = new Mesh(stones, new ShaderMaterial({ uniforms: { ...u }, vertexShader: rockVertex, fragmentShader: rockFragment })); rocks.frustumCulled = false; outside.add(rocks)
}
if (asked.get('hull') !== '0') ship.add(await hull(halfHeight, u))
const doll = new Scene()
let figure: ReturnType<typeof bobblehead> | undefined
if (bob) { figure = bobblehead(new Color(abyss ? 0xff7a3a : 0xffc78a), new Color(abyss ? 0xff3a20 : 0x7fa0ff), .16); doll.add(figure.doll, figure.lights) }

function draw() {
  const w = innerWidth, h = innerHeight, aspect = w / h
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio)); renderer.setSize(w, h)
  for (const c of [camera, pilot]) { c.aspect = aspect; c.updateProjectionMatrix() }
  u.aspect.value = aspect; u.resolution.value = renderer.domElement.height
  if (place) {
    const s = place.sky.uniforms; s.aspect.value = aspect; s.tanHalf.value = halfHeight; s.clock.value = 14
    s.view.value = new Matrix3().setFromMatrix4(new Matrix4().extractRotation(camera.matrixWorld))
  }
  if (figure) {
    // On the ledge between the middle and right screens.
    const depth = 1.05, x = .342, y = -.607, size = .062
    figure.doll.position.set(x * depth * halfHeight * aspect, y * depth * halfHeight, -depth); figure.doll.scale.setScalar(size * depth); figure.doll.rotation.set(0, -.42, 0)
  }
  smooth.fit()
  renderer.clear(); renderer.render(outside, camera); renderer.clearDepth(); renderer.render(ship, pilot)
  if (figure) { renderer.outputColorSpace = SRGBColorSpace; renderer.render(doll, pilot); renderer.outputColorSpace = LinearSRGBColorSpace }
  smooth.present()
  drawGlass(glass, w, h, { region: abyss ? 3 : 0, charge: inside ? 0 : .3, field: inside ? .86 : .5 })
}
addEventListener('resize', draw); draw()

// GPU time per picture: many draws, then a read that waits for all of them.
let spent: number | undefined
if (asked.has('time')) {
  const dot = new Uint8Array(4)
  const wait = () => { smooth.present(); bindCanvas(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null) }
  const once = () => { renderer.clear(); renderer.render(outside, camera); renderer.clearDepth(); renderer.render(ship, pilot) }
  once(); wait(); const from = performance.now(); for (let i = 0; i < 60; i++) once(); wait(); spent = (performance.now() - from) / 60
}
Object.assign(window, { __inside: { ready: true, spent, triangles: renderer.info.render.triangles } })
