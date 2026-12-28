// The two pictures the test page can draw behind the same cockpit: today's view from outside, and a place from inside.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, Matrix3, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, LinearSRGBColorSpace, type Group } from 'three'
import { multisampleCanvas } from '../../engine/multisample'
import { asteroidField, ROCK_COUNT, rockFragment, rockVertex } from '../../scenes/starsector/asteroids'
import { screenVertex, spaceFragment } from '../../scenes/starsector/space'
import { dustFragment, dustVertex, flightDust } from '../../scenes/starsector/streaks'
import { CHAIN, STRIKE_COUNT } from '../../scenes/starsector/strikes'
import { drawGlass, hull, type Glass } from './cockpit'

export type Place = { world: Group, sky: ShaderMaterial, eye: Vector3, pitch: number, yaw?: number }
const fov = 58, halfHeight = Math.tan(fov * Math.PI / 360)
const v = <T>(value: T) => ({ value })
const zeros = ['clockTime', 'travel', 'passage', 'region', 'vesper', 'glacialis', 'abyss', 'warp', 'charge', 'bass', 'sub', 'mids', 'melody', 'air', 'glint', 'beat', 'activity', 'bassPulse', 'thrust', 'waveStrength', 'tailLight', 'intensity',
  'dropFlash', 'shift', 'arrival', 'rush', 'speed', 'iceLight', 'alternate', 'trailOffset', 'trailLevel', 'trailSurge'] as const
function uniforms() {
  return {
    ...Object.fromEntries(zeros.map(name => [name, v(0)])) as Record<typeof zeros[number], { value: number }>,
    resolution: v(1080), aspect: v(1), hue: v(.5), waveAge: v(1), look: v(new Vector2()), sighting: v(new Vector3(-1, 0, 0)), tunnelColours: v(new Float32Array(12)), tunnelGlow: v(new Float32Array(3)),
    strikes: v(new Float32Array(STRIKE_COUNT * 3)), links: v(new Float32Array(STRIKE_COUNT * CHAIN * 4)), rockDepths: v(new Float32Array(ROCK_COUNT)), meters: v(new Float32Array(6)),
  }
}

// Today's sky shader with the places left out: only the tunnel and the drop's light, to lay over an inside view.
const from = spaceFragment.indexOf('  if(inside<1.) {'), to = spaceFragment.indexOf('  if(inside>0.) c=mix(c,tunnel(p),inside);')
if (from < 0 || to < from) throw Error('The sky shader has changed; the tunnel overlay needs an update')
const tunnelOnly = (spaceFragment.slice(0, from) + spaceFragment.slice(to)).replace(/gl_FragColor=vec4\((.*),1\.\);/, 'gl_FragColor=vec4($1,inside);')

export async function createStage(root: HTMLElement, showHull = true) {
  const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }), gl = renderer.getContext() as WebGL2RenderingContext
  const bindCanvas = gl.bindFramebuffer.bind(gl), smooth = multisampleCanvas(gl), glass = document.createElement('canvas'), u = uniforms()
  renderer.autoClear = false; renderer.outputColorSpace = LinearSRGBColorSpace
  glass.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; root.append(renderer.domElement, glass)
  const camera = new PerspectiveCamera(fov, 1, .05, 400), pilot = new PerspectiveCamera(fov, 1, .05, 100), outside = new Scene(), over = new Scene(), ship = new Scene()
  const add = (scene: Scene, geometry: BufferGeometry, material: ShaderMaterial, order = 0) => { const mesh = new Mesh(geometry, material); mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); return mesh }
  const flat = { depthTest: false, depthWrite: false }
  add(outside, new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: u, vertexShader: screenVertex, fragmentShader: spaceFragment, ...flat }), -1)
  add(over, new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: u, vertexShader: screenVertex, fragmentShader: tunnelOnly, transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, ...flat }), -1)
  const field = asteroidField(), stones = new BufferGeometry()
  stones.setAttribute('position', new BufferAttribute(field.positions, 3)); stones.setAttribute('placement', new BufferAttribute(field.placements, 4))
  add(outside, stones, new ShaderMaterial({ uniforms: u, vertexShader: rockVertex, fragmentShader: rockFragment }))
  // Today's star trails. They stay with the tunnel and go out as its walls tear away.
  const dust = new BufferGeometry(), dim = v(1); dust.setAttribute('position', new BufferAttribute(flightDust(), 3)); dust.setDrawRange(0, 0)
  const trails = new ShaderMaterial({ uniforms: { ...u, dim }, vertexShader: dustVertex, fragmentShader: dustFragment.replace('uniform float warp;', 'uniform float warp, dim;').replace('vec4(tint,light*', 'vec4(tint,dim*light*'), transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide })
  add(outside, dust, trails, 1); add(over, dust, trails, 1)
  if (showHull) ship.add(await hull(halfHeight, u))

  function paint(place?: Place) {
    renderer.clear()
    if (place) { renderer.render(place.world, camera); if (u.warp.value > 0 || u.dropFlash.value > 0) renderer.render(over, pilot) }
    else renderer.render(outside, pilot)
    renderer.clearDepth(); renderer.render(ship, pilot)
  }
  return {
    u, dust, dim, canvas: renderer.domElement, glass,
    draw(place: Place | undefined, instruments: Glass) {
      const w = innerWidth, h = innerHeight, aspect = w / h, ratio = Math.min(1.5, devicePixelRatio)
      if (renderer.domElement.width !== Math.floor(w * ratio) || renderer.domElement.height !== Math.floor(h * ratio)) { renderer.setPixelRatio(ratio); renderer.setSize(w, h) }
      for (const c of [camera, pilot]) { c.aspect = aspect; c.updateProjectionMatrix() }
      u.aspect.value = aspect; u.resolution.value = renderer.domElement.height
      if (place) {
        camera.position.copy(place.eye); camera.rotation.set(place.pitch, place.yaw ?? 0, 0, 'YXZ'); camera.updateMatrixWorld()
        const s = place.sky.uniforms; s.aspect.value = aspect; s.tanHalf.value = halfHeight
        s.view.value = new Matrix3().setFromMatrix4(new Matrix4().extractRotation(camera.matrixWorld))
      }
      smooth.fit(); paint(place); smooth.present(); drawGlass(glass, w, h, instruments)
    },
    /** GPU time per picture: many draws, then a read that waits for all of them. */
    time(place?: Place) {
      const dot = new Uint8Array(4)
      const wait = () => { smooth.present(); bindCanvas(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null) }
      paint(place); wait(); const start = performance.now(); for (let i = 0; i < 60; i++) paint(place); wait()
      return (performance.now() - start) / 60
    },
  }
}
export type Stage = Awaited<ReturnType<typeof createStage>>
