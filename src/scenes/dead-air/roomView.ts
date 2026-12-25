import { AddEquation, BufferAttribute, BufferGeometry, CanvasTexture, CustomBlending, DepthTexture, DoubleSide, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusDstColorFactor, PerspectiveCamera, Scene, ShaderMaterial, SRGBColorSpace, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer } from 'three'
import { createGlass } from './glass'
import { createHeader } from './header'
import { createStudio } from './programmes'
import { drawn, tubeState, type Channel, type Drawn, type Shaded, type Signal } from './signal'
import { eyeRest, moveEye, paneFor, rendered, screenArea, sideEye, type Eye, type Pane, type Shape } from './frame'
import { depthFragment, depthVertex, dustFragment, dustVertex, hazeFragment, hazeVertex, roomFragment, roomVertex, screenFragment, screenVertex } from './shaders'

export const near = .4, far = 14

// Look through a fixed window at z = 0 from wherever the eye is.
function lookThrough(camera: PerspectiveCamera, eye: Eye, pane: Pane) {
  const s = near / eye.z
  camera.position.set(eye.x, eye.y, eye.z)
  camera.rotation.set(0, 0, 0)
  camera.projectionMatrix.makePerspective((pane.left - eye.x) * s, (pane.right - eye.x) * s, (pane.top - eye.y) * s, (pane.bottom - eye.y) * s, near, far)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
}

// How each programme leaves the screen on a drop. The numbers are the branches in the shader.
const ways: Record<Drawn | Shaded, number> = { commercial: 0, tunnel: 1, shapes: 2, weather: 3, midnight: 4, testcard: 5, news: 6, deepsea: 7, arcade: 8, kaleidoscope: 9, dj: 10, rave: 11, rocks: 12 }

// Everything the materials share, and the few operations that change it.
export function createRoomView() {
  const glass = createGlass(), header = createHeader(), studio = createStudio(), picture = new CanvasTexture(studio.picture)
  picture.colorSpace = SRGBColorSpace
  picture.minFilter = LinearMipmapLinearFilter
  picture.generateMipmaps = true
  const uniforms = {
    time: { value: 0 }, power: { value: 1 }, lift: { value: 0 }, roll: { value: 0 }, tear: { value: 0 }, off: { value: 0 }, spill: { value: 0 }, spillAge: { value: 0 }, style: { value: 0 }, clock: { value: 0 }, cut: { value: 0 }, cutKind: { value: 0 }, last: { value: glass.last }, header: { value: header.picture }, there: { value: 0 }, tall: { value: 1 }, moved: { value: 0 },
    streetLevel: { value: .17 }, lampLevel: { value: 1 }, canvas: { value: new Vector2() },
    renderEye: { value: [0, -sideEye, sideEye].map(x => new Vector3(x, eyeRest.y, eyeRest.z)) }, renderPane: { value: new Vector4() },
    snow: { value: 1 }, channel: { value: picture as Texture }, size: { value: new Vector2(screenArea.width, screenArea.height) }, scale: { value: 1 },
    tint: { value: [] as Texture[] }, share: { value: [] as Texture[] }, street: { value: [] as Texture[] }, lamps: { value: [] as Texture[] },
    depths: { value: [] as Texture[] },
  }
  // Made here rather than in JSX, where the values would be copied instead of shared.
  const light = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneMinusDstColorFactor, blendDst: OneFactor } as const
  const materials = {
    room: new ShaderMaterial({ uniforms, vertexShader: roomVertex, fragmentShader: roomFragment, side: DoubleSide }),
    screen: new ShaderMaterial({ uniforms, vertexShader: screenVertex, fragmentShader: screenFragment }),
    haze: new ShaderMaterial({ uniforms, vertexShader: hazeVertex, fragmentShader: hazeFragment, ...light, depthTest: false }),
    dust: new ShaderMaterial({ uniforms, vertexShader: dustVertex, fragmentShader: dustFragment, ...light }),
  }
  const eye: Eye = { ...eyeRest }
  let time = 0, waiting = 0, frames = 0, shown: Channel = 'static'

  return {
    materials,
    // Use the renders for this shape of screen, and find out what each of them could see so
    // that a moved eye knows which to trust. Returns the clean-up.
    hang(gl: WebGLRenderer, shape: Shape, pictures: Texture[], geometry: BufferGeometry[], changed: () => void) {
      for (const t of pictures) {
        t.minFilter = LinearMipmapLinearFilter
        t.anisotropy = 4
        t.needsUpdate = true
      }
      ;[uniforms.tint, uniforms.share, uniforms.street, uniforms.lamps].forEach((u, i) => { u.value = pictures.slice(i * 3, i * 3 + 3) })
      const pane = rendered[shape], tall = 1080, wide = Math.round(tall * (pane.right - pane.left) / (pane.top - pane.bottom))
      uniforms.renderPane.value.set(pane.left, pane.bottom, pane.right - pane.left, pane.top - pane.bottom)
      const material = new ShaderMaterial({ vertexShader: depthVertex, fragmentShader: depthFragment, side: DoubleSide })
      const scene = new Scene(), camera = new PerspectiveCamera()
      for (const g of geometry) scene.add(new Mesh(g, material))
      const targets = uniforms.renderEye.value.map(() => new WebGLRenderTarget(wide, tall, { depthTexture: new DepthTexture(wide, tall, UnsignedIntType) }))
      uniforms.depths.value = targets.map(t => t.depthTexture!)
      const draw = () => {
        const before = gl.getRenderTarget()
        uniforms.renderEye.value.forEach((from, i) => {
          lookThrough(camera, from, pane)
          gl.setRenderTarget(targets[i])
          gl.clear()
          gl.render(scene, camera)
        })
        gl.setRenderTarget(before)
        changed()
      }
      draw()
      gl.domElement.addEventListener('webglcontextrestored', draw)
      return () => {
        gl.domElement.removeEventListener('webglcontextrestored', draw)
        material.dispose()
        for (const t of targets) { t.depthTexture?.dispose(); t.dispose() }
      }
    },
    // Paint the programmes' layers one at a time after opening, so no channel change stalls.
    warmUp(gl: WebGLRenderer) {
      let next = 0
      const timer = window.setInterval(() => {
        if (next < drawn.length) {
          studio.prepare(drawn[next++])
          if (shown === 'static') picture.needsUpdate = true
        }
        else {
          if (shown !== 'kaleidoscope') glass.prepare(gl, picture)
          window.clearInterval(timer)
        }
      }, 200)
      return () => window.clearInterval(timer)
    },
    // Put the signal on the tube. `every` is how many frames share one picture.
    show(gl: WebGLRenderer, s: Signal, delta: number, every: number, still: boolean) {
      const tube = tubeState(s)
      uniforms.snow.value = still ? +(s.channel === 'static') : tube.snow
      uniforms.roll.value = still ? 0 : tube.roll
      uniforms.tear.value = still ? 0 : tube.tear
      uniforms.off.value = tube.off
      uniforms.power.value = tube.off ? Math.max(0, 1 - tube.off * 1.5) : tube.warm
      uniforms.lift.value = s.pulse
      uniforms.spill.value = s.spill
      uniforms.spillAge.value = Math.min(9, s.spillAge)
      uniforms.clock.value = s.clock % 600
      uniforms.cut.value = still ? 0 : s.cut
      uniforms.cutKind.value = s.cutKind
      const changed = s.channel !== shown
      if (changed) {
        if (s.cutKind && shown !== 'static' && !still) glass.keep(gl, uniforms.channel.value)
        shown = s.channel
        uniforms.style.value = shown === 'static' ? 0 : ways[shown]
        if (shown !== 'static') header.name(shown)
      }
      const bar = header.step(shown !== 'static', Math.min(delta, .1), still)
      uniforms.there.value = bar.there
      uniforms.tall.value = bar.tall
      waiting += Math.min(delta, .1)
      if (s.channel === 'static' || (!still && !changed && ++frames % every)) return
      if (s.channel === 'kaleidoscope') {
        glass.show(gl, s.channel, s, still ? 0 : waiting)
        uniforms.channel.value = glass.picture
      } else {
        studio.draw(s.channel, s, time, still ? 0 : waiting)
        picture.needsUpdate = true
        uniforms.channel.value = picture
      }
      waiting = 0
    },
    step(gl: WebGLRenderer, camera: PerspectiveCamera, aim: { x: number, y: number }, delta: number, aspect: number, still: boolean) {
      if (!still) time += Math.min(delta, .05)
      uniforms.time.value = time
      moveEye(eye, aim, time, delta, aspect, still)
      const pane = paneFor(aspect)
      lookThrough(camera, eye, pane)
      uniforms.moved.value = Math.min(1, Math.hypot(eye.x, eye.y - eyeRest.y, eye.z - eyeRest.z) / .02)
      gl.getDrawingBufferSize(uniforms.canvas.value)
      uniforms.scale.value = .013 * eyeRest.z * uniforms.canvas.value.y / (pane.top - pane.bottom)
    },
    dispose() {
      picture.dispose()
      glass.dispose()
      header.dispose()
      for (const m of Object.values(materials)) m.dispose()
    },
  }
}

// Motes in the air between the viewer and the set.
export function dustCloud(count: number) {
  const spots = new Float32Array(count * 3), motes = new Float32Array(count * 4)
  const part = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }
  for (let i = 0; i < count; i++) {
    spots.set([(part(i, 1) - .5) * 2.8, .05 + part(i, 2) * 1.5, .15 + part(i, 3) * 2.7], i * 3)
    motes.set([part(i, 4) * 6.28, .12 + part(i, 5) * .22, .5 + part(i, 6) ** 3 * 1.5, .3 + part(i, 7) * .7], i * 4)
  }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(spots, 3)).setAttribute('mote', new BufferAttribute(motes, 4))
}
