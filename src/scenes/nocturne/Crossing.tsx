import type { RefObject } from 'react'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, MeshStandardMaterial, PointLight } from 'three'
import { Batch, type Parts } from './DistrictParts'
import type { District } from './district'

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
const blades: Parts = [],
  accents: Parts = [],
  supports: Parts = []
for (let i = 0; i < 36; i++) {
  const a = (i * Math.PI) / 18
  blades.push({
    at: [2.18 * Math.cos(a), 2.18 * Math.sin(a), 0],
    size: [0.57, 0.31, 0.36],
    rotation: [0, 0, a + 0.25],
    color: i % 3 ? metal : trim,
  })
  if (i % 3 !== 2)
    accents.push({
      at: [1.86 * Math.cos(a), 1.86 * Math.sin(a), 0.21],
      size: [0.12, 0.245, 0.03],
      rotation: [0, 0, a],
      color: i % 6 === 0 ? '#ff956c' : '#7ffaff',
    })
}
for (const s of [-1, 1]) {
  supports.push(
    { at: [s * 2.97, 0, 0], size: [0.78, 7.9, 1.6], color: metal },
    { at: [s * 3.58, 0, 0], size: [0.22, 9, 1], color: trim }
  )
  for (const y of [-2.6, 2.6])
    supports.push({
      at: [s * 2.02, y, 0.6],
      size: [3.9, 0.4, 0.6],
      rotation: [0, 0, s * Math.sign(y) * 0.57],
      color: metal,
    })
}
function Reactor({ district }: { district: RefObject<District> }) {
  const rotor = useRef<Group>(null),
    core = useRef<MeshStandardMaterial>(null)
  useFrame(() => {
    const d = district.current
    rotor.current!.rotation.z = d.angle
    core.current!.emissiveIntensity = 0.26 + d.power * 0.68
  })
  return (
    <group position={[0, 14.64, -20]}>
      <Batch parts={supports} />
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[2.78, 2.78, 1.28, 48]} />
        <meshStandardMaterial color={charcoal} />
      </mesh>
      <group ref={rotor} position={[0, 0, 0.87]}>
        <Batch parts={blades} />
        <Batch parts={accents} lit />
      </group>
      {[1.21, 1.59, 2.58].map((r, i) => (
        <mesh key={r} position={[0, 0, 0.88]}>
          <torusGeometry args={[r, i === 1 ? 0.107 : 0.032, 8, 80]} />
          <meshStandardMaterial color={metal} emissive={i === 1 ? '#212958' : '#157391'} />
        </mesh>
      ))}
      <mesh name="district-core" position={[0, 0, 0.78]}>
        <sphereGeometry args={[0.91, 32, 20]} />
        <meshStandardMaterial ref={core} color="#003790" emissive="#3183ff" />
      </mesh>
      <pointLight position={[0, 0, 2.35]} color="#3eb0ff" intensity={27} distance={9} />
    </group>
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
      <Reactor district={district} />
      <group position={[0, 4.97, -8.22]} rotation={[0, -0.105, 0]}>
        <Batch parts={track} />
        <group ref={body} visible={false} name="district-train">
          <Batch parts={train} />
          <Batch parts={windows} lit />
        </group>
        <pointLight ref={beam} position={[0, 1.22, 1.8]} color="#ffad54" distance={10} intensity={0} />
      </group>
    </>
  )
}
