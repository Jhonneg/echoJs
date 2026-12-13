import { bladeX, bladeY, bladeZ } from './NeonAds'
import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import { Object3D, type Group, type InstancedMesh } from 'three'
import { Batch, type Parts } from './DistrictParts'
import { LANES, flightX, faultAge } from './cityMotion'
import type { District } from './district'
import { SKYLINE_TOWERS } from './skyline'

const shuttle: Parts = [
  { at: [0, 0, 0], size: [8, 1.8, 2.2], color: '#121934' },
  { at: [0.4, 1, 0], size: [4, 0.65, 1.7], color: '#192241' },
  { at: [4, 0.12, 0], size: [1.4, 1.2, 1.5], color: '#29324b', rotation: [0, 0, -0.32] },
  { at: [4.46, 0.15, 0.8], size: [0.67, 0.52, 0.32], color: '#ffedb8' },
  { at: [-3.5, 1, 0], size: [1.2, 1.9, 0.6], color: '#151a32', rotation: [0, 0, 0.45] },
  { at: [-4.2, 0, 0], size: [0.7, 0.93, 2.3], color: '#bdfcff' },
]
for (let i = 0; i < 5; i++) {
  shuttle.push(
    { at: [2.8 - i * 1.1, 0.28, 1.15], size: [0.65, 0.44, 0.13], color: '#ffc471' },
    {
      at: [-5.3 - i * 1.55, 0, 0],
      size: [1.56, 0.6 - i * 0.1, 0.6],
      color: ['#55efff', '#35cdfd', '#2886e5', '#2e64b7', '#344a91'][i],
    }
  )
}

function AirShuttle({ district, lane }: { district: RefObject<District>; lane: (typeof LANES)[number] }) {
  const body = useRef<Group>(null)
  useFrame(() => {
    const t = district.current.clock
    const x = flightX(t, lane)
    body.current!.visible = x !== null
    if (x !== null) body.current!.position.set(x, lane.y + Math.sin(t * 0.63) * 1.4, lane.z)
  })
  return (
    <group ref={body} scale={[lane.direction, 1, 1]}>
      <Batch parts={shuttle} lit fog={false} />
    </group>
  )
}

// Cooling fan on the rightmost low block, clear of the elevated line.
const roof = SKYLINE_TOWERS[5]
const housing: Parts = [
  { at: [0, 0, -1.3], size: [9, 8, 2.5], color: '#10172a' },
  { at: [0, 4, -1.1], size: [9.7, 0.4, 3], color: '#596f91' },
]
const blades: Parts = [{ at: [0, 0, 0.35], size: [1.3, 1.3, 0.6], color: '#ff9752' }]
for (let i = 0; i < 24; i++) {
  const a = (i * Math.PI) / 12
  housing.push({
    at: [3.6 * Math.cos(a), 3.6 * Math.sin(a), 0.1],
    size: [0.32, 1, 0.45],
    color: '#7594bd',
    rotation: [0, 0, a],
  })
  if (i % 4 === 0)
    blades.push({
      at: [1.88 * Math.cos(a), 1.88 * Math.sin(a), 0],
      size: [2.7, 0.8, 0.3],
      color: '#5690af',
      rotation: [0, 0, a + 0.24],
    })
}

export function CityLife({ district }: { district: RefObject<District> }) {
  const rotor = useRef<Group>(null)
  useFrame(() => {
    rotor.current!.rotation.z = -district.current.clock * 1.18
  })
  return (
    <>
      {LANES.map((lane) => (
        <AirShuttle key={lane.z} lane={lane} district={district} />
      ))}
      <group position={[roof.x, roof.height + 4, roof.z + roof.depth / 2]}>
        <Batch parts={housing} fog={false} />
        <group ref={rotor} position={[0, 0, 0.54]}>
          <Batch parts={blades} lit fog={false} />
        </group>
      </group>
    </>
  )
}

const sparks: Parts = Array.from({ length: 18 }, (_, i) => ({
  at: [0, 0, 0],
  size: [1, 1, 1],
  color: i % 3 ? '#ff992d' : '#ffedac',
}))
const transform = new Object3D()
export function SignSparks({ district, reduced }: { district: RefObject<District>; reduced: boolean }) {
  const batch = useRef<InstancedMesh>(null)
  useFrame(() => {
    const mesh = batch.current!
    const age = faultAge(district.current.clock, reduced)
    mesh.visible = Number.isFinite(age)
    if (!mesh.visible) return
    for (let i = 0; i < sparks.length; i++) {
      const t = Math.max(0, age - (i % 6) * 0.029)
      const vx = -0.6 - 2.3 * Math.sin(i * 11) ** 2,
        vy = 0.9 * Math.cos(i * 2.4)
      const fade = Math.max(0, 1 - t / (0.42 + 0.28 * Math.sin(i * 5) ** 2))
      transform.position.set(vx * t, vy * t - 4.9 * t * t, 0.52 * t * Math.cos(i))
      transform.rotation.set(0, 0, Math.atan2(vy - 9.8 * t, vx))
      transform.scale.set(0.11, 0.018, 0.018).multiplyScalar(t > 0 ? fade : 0)
      transform.updateMatrix()
      mesh.setMatrixAt(i, transform.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <group position={[bladeX - .43, bladeY - .62, bladeZ + .26]}>
      <Batch parts={sparks} lit meshRef={batch} />
    </group>
  )
}
