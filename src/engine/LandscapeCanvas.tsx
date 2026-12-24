import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { addAfterEffect, addEffect, Canvas, useFrame, useThree, type CanvasProps } from '@react-three/fiber'
import type { AudioSignal } from '../audio/signal'
import { QUALITY_DPR, type GraphicsQuality } from './quality'
import { createBassMotion, resetBassMotion } from './bassMotion'
import { updateCameraTilt } from './cameraTilt'
import { bassMotionVariant } from './bassMotionVariant'
import { markDrawn, renderHealth } from './renderHealth'
import { multisampleCanvas } from './multisample'

type MotionProps = { signal: AudioSignal, reactivity: number, reducedMotion: boolean }
type TiltInput = { cameraTilt: false, signal?: AudioSignal } | { cameraTilt?: true, signal: AudioSignal }

function CameraTilt({ signal, reactivity, reducedMotion }: MotionProps) {
  const get = useThree(state => state.get)
  const motion = useRef(createBassMotion())
  const enabled = bassMotionVariant === 'camera' || bassMotionVariant === 'both'
  useLayoutEffect(() => {
    const camera = get().camera
    // Reset before a demand-rendered frame, and when switching/disabling cameras.
    if (!enabled || reducedMotion || reactivity === 0) {
      resetBassMotion(motion.current)
      camera.rotation.z = 0
    }
    return () => { camera.rotation.z = 0 }
  }, [get, enabled, reducedMotion, reactivity])
  useFrame((state, delta) => {
    state.camera.rotation.z = updateCameraTilt(motion.current, signal, reactivity, reducedMotion, delta, enabled)
  })
  return null
}

// Report WebGL context loss/restoration to the shell. Listeners are removed before
// R3F disposes the renderer on unmount, so its deliberate context release is not reported.
function RenderHealthProbe() {
  const gl = useThree(state => state.gl)
  useEffect(() => {
    const canvas = gl.domElement
    const lost = (event: Event) => { event.preventDefault(); renderHealth.set('lost') }
    const restored = () => renderHealth.set('ok')
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    renderHealth.set(gl.getContext().isContextLost() ? 'lost' : 'ok')
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      renderHealth.set('ok')
    }
  }, [gl])
  // useFrame runs before R3F renders; the next animation frame follows that render.
  const reported = useRef(false)
  useFrame(() => {
    if (reported.current) return
    reported.current = true
    requestAnimationFrame(markDrawn)
  })
  return null
}

// Smooth edges without the browser's canvas antialiasing; see multisample.ts. The effects
// run before and after every scene's own passes, whatever their useFrame priority.
function Antialiasing() {
  const gl = useThree(state => state.gl)
  useLayoutEffect(() => {
    const buffer = multisampleCanvas(gl.getContext() as WebGL2RenderingContext)
    // Forget the bindings three.js cached before the canvas was redirected.
    gl.resetState()
    const stopFitting = addEffect(buffer.fit), stopPresenting = addAfterEffect(buffer.present)
    return () => {
      stopFitting()
      stopPresenting()
      buffer.dispose()
      gl.resetState()
    }
  }, [gl])
  return null
}

// All landscapes use this host so shared camera behavior is installed once.
export function LandscapeCanvas({ signal, reactivity, reducedMotion, quality, children, fallback, frameloop = 'always', cameraTilt = true, projection = 'orthographic', camera }:
  Omit<MotionProps, 'signal'> & TiltInput & { quality: GraphicsQuality, children: ReactNode, fallback: ReactNode, frameloop?: 'always' | 'demand', projection?: 'orthographic' | 'perspective', camera?: CanvasProps['camera'] }) {
  return <Canvas orthographic={projection === 'orthographic'} camera={camera ?? { position: [0, 0, 20], zoom: 80, near: 0.1, far: 60 }}
    frameloop={frameloop} dpr={QUALITY_DPR[quality]} gl={{ antialias: false }} fallback={fallback}>
    <RenderHealthProbe />
    <Antialiasing />
    {cameraTilt && signal && <CameraTilt signal={signal} reactivity={reactivity} reducedMotion={reducedMotion} />}
    {children}
  </Canvas>
}
