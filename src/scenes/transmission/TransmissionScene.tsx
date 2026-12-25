import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, WebGLRenderTarget } from 'three'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { GraphicsQuality } from '../../engine/quality'
import { Television } from './Television'
import { advanceView, createView, distance, fieldOfView, floorY } from './view'
import { createScreenLight } from './screenLight'
import * as floor from './floor'
import './transmission.css'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(change: () => void) {
  motion.addEventListener('change', change)
  return () => motion.removeEventListener('change', change)
}

type Props = { quality: GraphicsQuality, musicFeatures: MusicFeatureReader }

function Void({ quality, reduced, aim, musicFeatures }: Props & { reduced: boolean, aim: RefObject<{ x: number, y: number }> }) {
  const view = useRef(createView())
  const light = useMemo(() => createScreenLight(), [])
  useEffect(() => () => light.target.dispose(), [light])
  const mirror = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, {
      generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
    })
    return { camera: new PerspectiveCamera(), target, transform: new Matrix4() }
  }, [])
  useEffect(() => () => mirror.target.dispose(), [mirror])

  useFrame(({ camera, size, gl, scene }, delta) => {
    if (!(camera instanceof PerspectiveCamera) || !size.height || !size.width) return
    const aspect = size.width / size.height
    const pixels = quality === 'low' ? 320 : 640
    mirror.target.setSize(Math.round(pixels * Math.min(aspect, 2)), pixels)
    advanceView(view.current, aim.current, delta, reduced)
    const { x, y, z } = view.current
    camera.position.set(x, y, z)
    camera.lookAt(0, 0, 0)
    camera.fov = fieldOfView(aspect)
    camera.updateProjectionMatrix()
    camera.layers.enable(1)

    // Mirror both the eye and its point of aim across the floor. The mirror
    // camera only sees layer 0, so the floor never samples its own render.
    const reflected = mirror.camera
    reflected.projectionMatrix.copy(camera.projectionMatrix)
    reflected.position.set(x, 2*floorY-y, z)
    reflected.lookAt(0, 2*floorY, 0)
    reflected.updateMatrixWorld()
    mirror.transform.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse)
    const previous = gl.getRenderTarget()
    try {
      // The light, reflection and final view all use this same CRT field.
      gl.setRenderTarget(light.target)
      gl.render(scene, light.camera)
      gl.setRenderTarget(mirror.target)
      gl.render(scene, reflected)
    } finally {
      gl.setRenderTarget(previous)
    }
  }, -1)

  return <>
    <ambientLight color="#c2d9f7" intensity={.55} />
    <directionalLight position={[-500,700,350]} color="#cce4ff" intensity={2.4} />
    <directionalLight position={[400,450,-450]} color="#afdaff" intensity={2.8} />
    <directionalLight position={[210,180,720]} color="#afdbff" intensity={.8} />
    <Television musicFeatures={musicFeatures} reduced={reduced} screenLight={light.target.texture} />
    <mesh layers-mask={2} rotation-x={-Math.PI/2} position-y={floorY}>
      <planeGeometry args={[4600,4600]} />
      <shaderMaterial vertexShader={floor.vertex} fragmentShader={floor.fragment}
        uniforms={{ mirror: { value: mirror.target.texture }, reflectedView: { value: mirror.transform },
          screenLight: { value: light.target.texture } }} />
    </mesh>
  </>
}

export default function TransmissionScene({ quality, musicFeatures }: Props) {
  const reduced = useSyncExternalStore(subscribe, () => motion.matches, () => true)
  const aim = useRef({ x: 0, y: 0 })
  function center() {
    aim.current.x = aim.current.y = 0
  }
  useLayoutEffect(() => {
    if (reduced) center()
    window.addEventListener('blur', center)
    return () => window.removeEventListener('blur', center)
  }, [reduced])
  return <section className="transmission-stage" aria-label="Transmission, a BIDU ELETRONICS television in the Void"
    onPointerCancel={center} onPointerLeave={center}
    onPointerMove={event => {
      if (reduced || event.pointerType !== 'mouse') return
      const box = event.currentTarget.getBoundingClientRect()
      aim.current.x = 2 * (event.clientX - box.left) / box.width - 1
      aim.current.y = 1 - 2 * (event.clientY - box.top) / box.height
    }}>
    <LandscapeCanvas quality={quality} projection="perspective" cameraTilt={false} reactivity={0}
      camera={{ near: 30, far: 8500, position: [0,0,distance] }}
      reducedMotion={reduced} frameloop={reduced ? 'demand' : 'always'}
      fallback={<p>Transmission needs WebGL. Audio remains available.</p>}>
      <Void musicFeatures={musicFeatures} quality={quality} reduced={reduced} aim={aim} />
    </LandscapeCanvas>
    <div className="transmission-brand" aria-hidden="true">Transmission</div>
  </section>
}
