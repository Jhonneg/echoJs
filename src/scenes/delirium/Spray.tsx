import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Vector2, type Points, type ShaderMaterial } from 'three'
import { createDroplets, sprayFragment, sprayVertex } from './tide'

const buffer = new Vector2()

// Droplets thrown off the crest of the drop's wave. Not drawn while there is no wave.
export function Spray({ wave, bay, clock, low }: { wave: Float32Array, bay: Float32Array, clock: RefObject<number>, low: boolean }) {
  const points = useRef<Points>(null)
  const drops = useMemo(() => createDroplets(low ? 3000 : 8000), [low])
  const uniforms = useMemo(() => ({ time: { value: 0 }, pixels: { value: 1 }, wave: { value: wave }, bay: { value: bay } }), [wave, bay])
  useFrame(({ gl }) => {
    if (!points.current) return
    points.current.visible = wave[1] > 0
    if (!points.current.visible) return
    const { uniforms: live } = points.current.material as ShaderMaterial
    live.time.value = clock.current
    live.pixels.value = gl.getDrawingBufferSize(buffer).y / 2
  })
  return <points ref={points} visible={false} frustumCulled={false} layers-mask={2} renderOrder={5}>
    <bufferGeometry key={drops.length}>
      <bufferAttribute attach="attributes-position" args={[new Float32Array(drops.length / 4 * 3), 3]} />
      <bufferAttribute attach="attributes-drop" args={[drops, 4]} />
    </bufferGeometry>
    <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending} uniforms={uniforms}
      vertexShader={sprayVertex} fragmentShader={sprayFragment} />
  </points>
}
