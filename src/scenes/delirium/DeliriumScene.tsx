import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type RefObject } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { BackSide, DoubleSide, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera, ShaderMaterial, WebGLRenderTarget } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { GraphicsQuality } from '../../engine/quality'
import { cloudNoise, eyeHeight, framing, horizon, seaBed, writeCloudDrift } from './environment'
import { createBayView, updateBayView, type Aim } from './cameraMotion'
import { palmVertex } from './palmWind'
import { cityVertex, cityFragment, solidVertex, skyFragment, stoneFragment } from './shaders'
import { tideVertex, tideFragment } from './tide'
import './delirium.css'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(change: () => void) {
  motion.addEventListener('change', change)
  return () => motion.removeEventListener('change', change)
}

const ranges = { Summits: 1, Foothills: .55, Islands: .12, Cape: -1, Palms: -2, Pebbles: -1 } as const
const modelPath = `${import.meta.env.BASE_URL}models/delirium/`

function Bay({ reduced, low, aim }: { reduced: boolean, low: boolean, aim: RefObject<Aim> }) {
  const [harbour, coast] = useLoader(GLTFLoader, [modelPath+'harbour.glb', modelPath+'coast.glb'])
  const { width, height } = useThree(state => state.size)
  const aspect = width / height
  const { fov, coastX, coastScale, cityX, cityScale } = framing(aspect)
  const bed = useMemo(() => seaBed(low), [low])
  const volume = useMemo(() => cloudNoise(), [])
  const cloudDrift = useMemo(() => new Float32Array(12), [])
  useEffect(() => () => bed.dispose(), [bed])
  useEffect(() => () => volume.dispose(), [volume])

  const mirror = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, {
      generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
    })
    return { camera: new PerspectiveCamera(), target, transform: new Matrix4() }
  }, [])
  useEffect(() => () => mirror.target.dispose(), [mirror])
  const gl = useThree(state => state.gl)
  const invalidate = useThree(state => state.invalidate)
  const redraw = useRef(true)
  useLayoutEffect(() => {
    function requestReflection() {
      redraw.current = true
      invalidate()
    }
    requestReflection()
    gl.domElement.addEventListener('webglcontextrestored', requestReflection)
    return () => gl.domElement.removeEventListener('webglcontextrestored', requestReflection)
  }, [gl, width, height, low, reduced, invalidate])

  const water = useRef<ShaderMaterial>(null)
  const sand = useRef<ShaderMaterial>(null)
  const palms = useRef<ShaderMaterial>(null)
  const elapsed = useRef(0)
  const view = useRef(createBayView())
  useFrame(({ camera, scene }, delta) => {
    updateBayView(view.current, aim.current, aspect, delta, reduced)
    const { x, y } = view.current
    if (!reduced) elapsed.current += Math.min(delta, .05)
    const time = reduced ? 0 : elapsed.current
    writeCloudDrift(cloudDrift, time)
    if (water.current) water.current.uniforms.time.value = time
    if (sand.current) sand.current.uniforms.time.value = time
    if (palms.current) palms.current.uniforms.windTime.value = reduced ? -1 : time
    if (redraw.current && camera instanceof PerspectiveCamera) {
      // A level lens with vertical shift keeps the towers upright and leaves
      // open sky above them. The mirror looks out from below sea level.
      camera.layers.enable(1)
      camera.fov = fov
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[9] = 2 * horizon - 1
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      mirror.camera.copy(camera)
      mirror.camera.layers.set(0)
      const pixels = low ? 640 : 1280
      mirror.target.setSize(Math.round(pixels * Math.min(1.7,aspect)), pixels)
    }
    // Translate both eyes together, reflected across the sea plane. The
    // level lens keeps the horizon steady while the beach slides past.
    if (redraw.current || camera.position.x !== x || camera.position.y !== eyeHeight + y) {
      camera.position.set(x, eyeHeight + y, 0)
      camera.updateMatrixWorld()
      const reflected = mirror.camera
      reflected.position.set(x, -camera.position.y, 0)
      reflected.updateMatrixWorld()
      mirror.transform.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse)
      redraw.current = false
    }
    // Clouds and palms move even when the camera is still. Update both
    // before drawing the mirror so it agrees with the main view.
    const previous = gl.getRenderTarget()
    gl.setRenderTarget(mirror.target)
    gl.render(scene, mirror.camera)
    gl.setRenderTarget(previous)
  }, -1)

  return <>
    <mesh renderOrder={2}>
      <sphereGeometry args={[1300, 48, 32]} />
      <shaderMaterial side={BackSide} vertexShader={solidVertex} fragmentShader={skyFragment}
        uniforms={{ volume: { value: volume }, cloudDrift: { value: cloudDrift } }} />
    </mesh>
    <mesh geometry={(harbour.nodes.Harbour as Mesh).geometry} position={[cityX, 0, -265]} scale={cityScale}>
      <shaderMaterial vertexShader={cityVertex} fragmentShader={cityFragment} />
    </mesh>
    {Object.entries(ranges).map(([name, band]) => {
      const isPalm = name === 'Palms'
      const onCape = name === 'Cape' || isPalm
      return <mesh key={name} name={name} geometry={(coast.nodes[name] as Mesh).geometry}
        scale={onCape ? coastScale : 1} position={onCape ? [coastX, 0, -40*(1-coastScale)] : [0,0,0]}>
        <shaderMaterial ref={isPalm ? palms : undefined} side={DoubleSide}
          vertexShader={isPalm ? palmVertex : solidVertex} fragmentShader={stoneFragment}
          uniforms={{ distanceBand: { value: band }, ...(isPalm && { windTime: { value: -1 } }) }} />
      </mesh>
    })}
    {[false,true].map(beach =>
      <mesh key={String(beach)} name={beach ? 'Sand' : 'Water'} geometry={bed} layers-mask={2}>
        <shaderMaterial ref={beach ? sand : water} vertexShader={tideVertex} fragmentShader={tideFragment}
          uniforms={{ time: { value: 0 }, beach: { value: beach }, volume: { value: volume },
            reflection: { value: mirror.target.texture }, mirrorView: { value: mirror.transform } }} />
      </mesh>)}
  </>
}

export default function DeliriumScene({ quality }: { quality: GraphicsQuality }) {
  const reduced = useSyncExternalStore(subscribe, () => motion.matches, () => true)
  const aim = useRef<Aim>({ x: 0, y: 0 })
  function center() {
    aim.current.x = aim.current.y = 0
  }
  useLayoutEffect(() => {
    if (reduced) center()
    window.addEventListener('blur', center)
    return () => window.removeEventListener('blur', center)
  }, [reduced])
  return <section className="delirium-stage" aria-label="Delirium, a neon skyline reflected in a palm-framed bay"
    onPointerLeave={center} onPointerCancel={center}
    onPointerMove={event => {
      if (reduced || event.pointerType !== 'mouse') return
      const bounds = event.currentTarget.getBoundingClientRect()
      aim.current.x = 2 * (event.clientX - bounds.left) / bounds.width - 1
      aim.current.y = 1 - 2 * (event.clientY - bounds.top) / bounds.height
    }}>
    <LandscapeCanvas cameraTilt={false} reactivity={0} reducedMotion={reduced} quality={quality}
      projection="perspective" camera={{ position: [0,eyeHeight,0], rotation: [0,0,0], near: .2, far: 1600 }}
      frameloop={reduced ? 'demand' : 'always'}
      fallback={<p className="delirium-fallback">Delirium needs WebGL. Audio still works.</p>}>
      <Bay reduced={reduced} low={quality === 'low'} aim={aim} />
    </LandscapeCanvas>
    <div className="delirium-brand" aria-hidden="true">Delirium</div>
  </section>
}
