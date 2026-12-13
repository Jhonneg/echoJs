import { useLayoutEffect, useRef, type RefObject } from 'react'
import { Color, InstancedMesh, Object3D } from 'three'

type Triple = [number, number, number]
export type Parts = { at: Triple; size: Triple; color: string; rotation?: Triple }[]

// Each static collection uses a single draw, including multi-coloured glazing.
export function Batch({
  parts,
  lit = false,
  fog = true,
  meshRef,
}: {
  parts: Parts
  lit?: boolean
  fog?: boolean
  meshRef?: RefObject<InstancedMesh | null>
}) {
  const local = useRef<InstancedMesh>(null)
  const ref = meshRef ?? local
  useLayoutEffect(() => {
    const batch = ref.current!
    const transform = new Object3D(),
      tint = new Color()
    parts.forEach(({ at, size, color, rotation }, i) => {
      transform.position.set(...at)
      transform.scale.set(...size)
      transform.rotation.set(...(rotation ?? ([0, 0, 0] as Triple)))
      transform.updateMatrix()
      batch.setMatrixAt(i, transform.matrix)
      batch.setColorAt(i, tint.set(color))
    })
    batch.instanceMatrix.needsUpdate = true
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    batch.computeBoundingSphere()
  }, [parts, ref])
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, parts.length]}
      name={lit ? 'district-lamps' : 'district-steel'}
    >
      <boxGeometry />
      {lit ? (
        <meshBasicMaterial fog={fog} />
      ) : (
        <meshStandardMaterial fog={fog} roughness={0.46} metalness={0.29} />
      )}
    </instancedMesh>
  )
}
