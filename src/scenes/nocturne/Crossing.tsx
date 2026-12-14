import type { RefObject } from 'react'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, type Group, type InstancedMesh, type PointLight } from 'three'
import { Batch, type Parts } from './DistrictParts'
import { ModelPart } from './NocturneModels'
import { signalLevel, type District } from './district'

const metal = '#405374',
  charcoal = '#11172b',
  trim = '#93afc9',
  gold = '#ffac4e'
const train: Parts = [],
  windows: Parts = [],
  track: Parts = []
for (let car = 0; car < 3; car++) {
  const x = -5.55 - car * 8.1
  train.push(
    { at: [x, 1.13, 0], size: [7.96, 1.81, 1.9], color: metal },
    { at: [x, 1.95, 0], size: [7.95, 0.4, 1.57], color: trim },
    { at: [x, 1.24, 0.96], size: [7.92, 1, 0.05], color: charcoal },
    { at: [x, 0.35, 0], size: [7.88, 0.53, 1.96], color: charcoal },
    { at: [x, 2.18, 0], size: [5, 0.17, 1.08], color: metal },
    { at: [x, 0.68, 0.96], size: [7.9, 0.055, 0.08], color: trim },
    { at: [x, 1.9, 0.86], size: [7.95, 0.25, 0.22], color: metal, rotation: [0.74, 0, 0] }
  )
  windows.push(
    { at: [x, 0.57, 1], size: [7.93, 0.07, 0.03], color: '#ff5027' },
    { at: [x, 1.78, 0.96], size: [7.8, 0.035, 0.03], color: '#89dcff' }
  )
  for (let j = 0; j < 10; j++) {
    const u = x - 3.46 + j * 0.76
    windows.push(
      { at: [u, 1.23, 1], size: [0.63, 0.68, 0.027], color: j % 4 === 0 ? '#c97736' : gold },
      { at: [u, 1.49, 1.02], size: [0.61, 0.09, 0.02], color: '#fff9d5' }
    )
    train.push({ at: [u + 0.31, 1.17, 1.03], size: [0.05, 1.03, 0.05], color: metal })
    if (j % 3 !== 1) train.push({ at: [u + 0.09, 0.97, 1.03], size: [0.21, 0.24, 0.03], color: '#332339' })
  }
}
// Raked windscreen, lower cowling, position markers and paired headlights.
train.push(
  { at: [-1.07, 0.78, 0], size: [1.12, 1.09, 1.87], color: metal },
  { at: [-1.17, 1.59, 0], size: [1.13, 1.19, 1.81], rotation: [0, 0, -0.63], color: charcoal },
  { at: [-0.56, 0.72, 0], size: [0.96, 0.83, 1.78], rotation: [0, 0, -0.29], color: trim },
  { at: [-0.48, 0.45, 0], size: [0.95, 0.51, 1.84], color: charcoal }
)
windows.push(
  { at: [-0.4, 0.86, 0.915], size: [0.73, 0.13, 0.06], color: '#fff6c2' },
  { at: [-0.93, 1.54, 0.92], size: [1.33, 0.07, 0.05], rotation: [0, 0, -0.88], color: '#92deff' }
)
for (const z of [-0.65, 0.65]) windows.push({ at: [-0.025, 0.82, z], size: [0.08, 0.26, 0.39], color: '#fff7cc' })
for (const z of [-0.58, 0.58]) track.push({ at: [0, 0.06, z], size: [13, 0.13, 0.12], color: trim })
for (let i = -6; i <= 6; i++) {
  track.push(
    { at: [i, -0.34, 1.15], size: [0.13, 0.82, 0.18], color: metal },
    { at: [i + 0.5, -0.33, 1.15], size: [0.105, 1.18, 0.15], rotation: [0, 0, i % 2 ? 0.94 : -0.94], color: metal }
  )
}

// Backlit chevrons set into the front girder, just below the track.
const signals: Parts = []
const pairs = 14
const pink = new Color('#ff2964'), amber = new Color('#ffb55c'), tint = new Color()
const housing: Parts = [{ at: [0, 4.75, -6.62], size: [9.7, .32, .48], color: charcoal }]
for (let i = 0; i < pairs; i++) {
  for (const side of [-1, 1]) {
    for (const slope of [-1, 1]) {
      signals.push({
        at: [side * (.18 + .34 * i), 4.75 + slope * .055, -6.35],
        size: [.15, .068, .036],
        rotation: [0, 0, -.82 * slope * side],
        color: '#000000',
      })
    }
  }
}

function RailwaySignals({ district }: { district: RefObject<District> }) {
  const lights = useRef<InstancedMesh>(null)
  useFrame(() => {
    const batch = lights.current!
    const d = district.current
    for (let i = 0; i < pairs; i++) {
      const t = i / (pairs - 1)
      const hit = signalLevel(d, t)
      const warning = Math.max(0, Math.min(1, (d.approach - t) * 9))
      tint.copy(pink).lerp(amber, warning).multiplyScalar(.035 + warning * .62)
      tint.r += hit * 3
      tint.g += hit * .28
      tint.b += hit * .64
      for (let j = 0; j < 4; j++) batch.setColorAt(i * 4 + j, tint)
    }
    batch.instanceColor!.needsUpdate = true
  })
  return (
    <>
      {/* The modelled bridge girder carries the chevrons once it loads. */}
      <ModelPart file="crossing" piece={null} fallback={<Batch parts={housing} />} />
      <Batch parts={signals} lit meshRef={lights} />
    </>
  )
}

export function Crossing({ district }: { district: RefObject<District> }) {
  const body = useRef<Group>(null),
    beam = useRef<PointLight>(null)
  useFrame(() => {
    const d = district.current
    body.current!.visible = d.crossing
    body.current!.position.x = d.x
    // Keep the light in the scene graph so trains never change shader variants.
    const light = beam.current!
    light.position.x = d.crossing ? Math.min(5, d.x + 1) : -4.8
    const fade = Math.min(1, d.progress * 14, (1 - d.progress) * 12)
    light.intensity = d.crossing ? fade * (47 + 17 * Math.cos(d.x * 3.9)) : d.approach * 34
  })
  return (
    <>
      <RailwaySignals district={district} />
      <group position={[0, 4.97, -8.22]} rotation={[0, -0.105, 0]}>
        <ModelPart file="crossing" piece="track" fallback={<Batch parts={track} />} />
        <group ref={body} visible={false} name="district-train">
          <ModelPart file="crossing" piece="train" fallback={<Batch parts={train} />} />
          <Batch parts={windows} lit />
        </group>
        <pointLight name="district-headlamp" ref={beam} position={[0, 1.22, 1.8]} color="#ffad54" distance={10} intensity={0} />
      </group>
    </>
  )
}
