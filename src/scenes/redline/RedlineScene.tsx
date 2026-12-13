import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { GraphicsQuality } from '../../engine/quality'
import { Car } from './Car'
import { Scenery } from './Scenery'
import { advance, chassisPose, framing } from './drive'
import './redline.css'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(change: () => void) {
  motion.addEventListener('change', change)
  return () => motion.removeEventListener('change', change)
}
type Props = { paint: string; quality: GraphicsQuality }
function Drive({
  paint,
  quality,
  target,
  reduced,
}: Props & { target: RefObject<{ x: number; y: number }>; reduced: boolean }) {
  const distance = useRef(0)
  const view = useRef({ x: 0, y: 0 })
  useFrame(({ camera, size }, dt) => {
    if (!(camera instanceof PerspectiveCamera)) return
    if (!reduced) distance.current = advance(distance.current, dt)
    if (!size.width || !size.height) return
    const { fov, z, height } = framing(size.width / size.height)
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const v = view.current
    const follow = 1 - Math.exp(-dt * 5)
    v.x = reduced ? 0 : v.x + (target.current.x - v.x) * follow
    v.y = reduced ? 0 : v.y + (target.current.y - v.y) * follow
    const turn = chassisPose(distance.current).turn
    const x = v.x * 0.88 + 0.24 * turn
    camera.position.set(x, height - 0.17 * v.y, z)
    camera.rotation.set(-0.075 + 0.024 * v.y, x / (z - 1), -0.008 * turn, 'YXZ')
  }, -2)
  return (
    <>
      <Scenery distance={distance} low={quality === 'low'} />
      <Car paint={paint} distance={distance} />
    </>
  )
}

export default function RedlineScene(props: Props) {
  const reduced = useSyncExternalStore(subscribe, () => motion.matches)
  const target = useRef({ x: 0, y: 0 })
  function reset() {
    target.current.x = target.current.y = 0
  }
  useEffect(() => {
    window.addEventListener('blur', reset)
    return () => window.removeEventListener('blur', reset)
  }, [])
  return (
    <section
      className="redline-stage"
      aria-label="Redline — Golden Plains"
      onPointerLeave={reset}
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse' || reduced) return
        const box = event.currentTarget.getBoundingClientRect()
        target.current.x = ((event.clientX - box.left) * 2) / box.width - 1
        target.current.y = ((event.clientY - box.top) * 2) / box.height - 1
      }}
    >
      <LandscapeCanvas
        quality={props.quality}
        reducedMotion={reduced}
        cameraTilt={false}
        reactivity={0}
        projection="perspective"
        camera={{ near: 0.1, far: 800, position: [0, 1.3, 5.5] }}
        fallback={<p>Redline needs WebGL. Audio remains available.</p>}
      >
        <Drive {...props} reduced={reduced} target={target} />
      </LandscapeCanvas>
    </section>
  )
}
