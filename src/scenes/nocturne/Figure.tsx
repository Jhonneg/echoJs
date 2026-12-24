import { useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { District } from './district'
import { ModelPart } from './NocturneModels'

// Someone waiting in the rain just past the bridge, dark against the station's light. World metres.
// They stand a little left of the doorway, and in front of the blue alley haze at z -14 so that it
// cannot lift the silhouette. `hand` is HAND in scripts/nocturne-figure.py: the umbrella turns there.
const FIGURE = { position: [-0.62, 0.01, -13.8] as const, turn: -0.12, hand: [0.15, 1.16, -0.24] as const }

export function Figure({ district, reducedMotion }: { district: RefObject<District>, reducedMotion: boolean }) {
  const umbrella = useRef<Group>(null)
  useFrame(() => {
    // Wind only: a slow lean with a quicker, smaller shiver. Still in reduced motion.
    const t = reducedMotion ? 0 : district.current.clock
    umbrella.current?.rotation.set(0.018 * Math.sin(t * 0.71), 0, 0.034 * Math.sin(t * 0.93) + 0.01 * Math.sin(t * 2.7))
  })
  return <group name="nocturne-figure" position={[...FIGURE.position]} rotation={[0, FIGURE.turn, 0]}>
    <ModelPart file="figure" piece="body" fallback={null} />
    <group ref={umbrella} position={[...FIGURE.hand]}>
      <ModelPart file="figure" piece="umbrella" fallback={null} />
    </group>
  </group>
}
