import type { RefObject } from 'react'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, type InstancedMesh, type Group, type MeshStandardMaterial, type PointLight } from 'three'
import { Batch, type Parts } from './DistrictParts'
import type { District } from './district'
import { signPower, faultAge } from './cityMotion'
import { SignSparks } from './CityLife'
import { NeonAds } from './NeonAds'
import { CURB } from './grid'
import { RIPPLE } from './ripples'

const steel = '#374968',
  dark = '#101729',
  trim = '#798caa',
  black = '#070b14'
const cyan = '#23eafa',
  rose = '#ff145b',
  amber = '#ffab56'
const walls: Parts = [],
  lights: Parts = []
// Shutter and canopy at the near left. Dimensions are in street metres.
walls.push(
  { at: [-4.58, 1.82, -1.18], size: [0.39, 3.46, 4.6], color: dark },
  { at: [-4.12, 3.64, -1.18], size: [1.98, 0.23, 5.06], color: steel, rotation: [0, 0, -0.16] },
  { at: [-3.18, 3.35, -1.18], size: [0.17, 0.29, 5.18], color: dark }
)
for (let i = 0; i < 29; i++) {
  walls.push({
    at: [-4.34, 0.35 + i * 0.103, -1.18],
    size: [0.085, 0.098, 4.08],
    rotation: [0, 0, -0.23],
    color: i % 5 === 0 ? steel : '#253047',
  })
}
for (let i = 0; i < 22; i++)
  walls.push({
    at: [-4.1, 3.76, 1.14 - i * 0.22],
    size: [1.98, 0.058, 0.05],
    color: trim,
    rotation: [0, 0, -0.16],
  })
for (const z of [0.98, -3.34]) {
  walls.push(
    { at: [-4.3, 1.77, z], size: [0.32, 3.3, 0.16], color: trim },
    { at: [-3.93, 2.92, z], size: [1.52, 0.085, 0.12], color: steel, rotation: [0, 0, 0.73] }
  )
}
lights.push(
  { at: [-4.14, 3.28, -1.18], size: [0.13, 0.07, 4.23], color: '#c2ffff' },
  { at: [-3.09, 3.37, -1.18], size: [0.03, 0.042, 4.92], color: cyan },
  { at: [-4.22, 0.31, -1.18], size: [0.07, 0.038, 4.23], color: cyan }
)

// Recessed vending cabinet turned across the walkway.
walls.push(
  { at: [-3.84, 1.39, -3.84], size: [1.25, 2.35, 0.78], color: steel },
  { at: [-3.84, 1.72, -3.42], size: [1.09, 1.45, 0.09], color: black },
  { at: [-3.92, 0.62, -3.435], size: [0.73, 0.25, 0.06], color: dark }
)
for (let i = 0; i < 4; i++) {
  const y = 1.1 + i * 0.32
  lights.push({ at: [-3.85, y, -3.35], size: [0.98, 0.023, 0.04], color: '#cfe8ff' })
  for (let j = 0; j < 7; j++) {
    const x = -4.26 + j * 0.137
    lights.push({
      at: [x, y + 0.12, -3.36],
      size: [0.09, 0.163, 0.052],
      color: [amber, '#baefe1', rose, '#62b4ff'][(i + j * j) % 4],
    })
    walls.push({ at: [x, y + 0.224, -3.36], size: [0.058, 0.045, 0.04], color: trim })
  }
}
lights.push(
  { at: [-3.85, 2.39, -3.35], size: [1, 0.063, 0.06], color: cyan },
  { at: [-3.4, 0.86, -3.38], size: [0.14, 0.055, 0.05], color: amber }
)

// Freight entrance, fire escape and finned neon blade.
walls.push(
  { at: [4.64, 1.74, -0.12], size: [0.49, 3.32, 2.47], color: steel },
  { at: [4.37, 1.53, -0.12], size: [0.09, 2.83, 1.83], color: dark },
  { at: [4.18, 3.21, 0.09], size: [0.76, 0.18, 2.17], color: black },
  { at: [3.98, 3.56, -2.04], size: [0.85, 4.92, 0.29], color: dark }
)
for (const z of [-1.08, 0.84]) {
  walls.push({ at: [4.28, 1.56, z], size: [0.21, 2.93, 0.15], color: trim })
}
for (let i = 0; i < 9; i++)
  walls.push({
    at: [4.27, 1.25 + i * 0.1, -0.48],
    size: [0.08, 0.055, 0.64],
    color: steel,
    rotation: [0, 0, 0.41],
  })
lights.push(
  { at: [4.04, 3.08, 0.09], size: [0.15, 0.077, 1.75], color: '#ffcb73' },

  { at: [3.54, 3.56, -2.02], size: [0.032, 4.82, 0.13], color: rose }
)
for (const i of [0, 9])
  lights.push({
    at: [3.975, 1.72 + i * 0.4, -1.85],
    size: [0.54, 0.078, 0.023],
    rotation: [0, 0, 0.75],
    color: rose,
  })
for (let i = 0; i < 18; i++) {
  const z = -2.45 - i * 0.262
  walls.push({ at: [3.98, 0.34 + i * 0.185, z], size: [1.18, 0.066, 0.278], color: steel })
  if (i % 3 === 0) walls.push({ at: [3.4, 0.86 + i * 0.185, z], size: [0.063, 1.07, 0.065], color: trim })
}
for (const y of [1.9, 2.92])
  walls.push({
    at: [3.4, y, -4.68],
    size: [0.092, 0.09, 5.78],
    rotation: [0.615, 0, 0],
    color: y < 2 ? steel : trim,
  })
for (const s of [-1, 1]) {
  for (const z of [-5.7, -10.9, -17.3, -27.1]) {
    lights.push({ at: [s * 4.37, 0.38, z], size: [0.058, 0.075, 1.4], color: s < 0 ? cyan : rose })
    const y = 6.48
    walls.push({ at: [s * 4.77, y, z], size: [1.36, 0.2, 3.53], color: steel })
    for (let j = 0; j < 6; j++)
      if ((j + Math.floor(z)) % 4 !== 0) {
        lights.push({
          at: [s * 5.03, y + 0.65, z - 1.18 + j * 0.47],
          size: [0.074, 0.67, 0.34],
          color: j % 3 === 0 ? '#db8047' : '#375b90',
        })
      }
  }
  for (let i = 0; i < 26; i++) {
    const z = 1 - i * 1.14
    walls.push({ at: [s * 4.72, 0.151, z], size: [1.26, 0.3, 1.12], color: steel })
    if (i % 4 === 0)
      lights.push({ at: [s * 4.075, 0.17, z], size: [0.03, 0.038, 0.66], color: s < 0 ? cyan : rose })
  }
}

// Recessed strips just below the two walkways. Their actual light bars
// are visible to the planar reflector and the existing lamp glow pass.
const strips: Parts = []
const railColors = [new Color(cyan), new Color(rose)]
const warm = new Color('#ffb448'), tint = new Color()
for (const side of [-1, 1]) {
  for (let i = 0; i < CURB; i++) {
    strips.push({ at: [side * 4.04, .245, 1.34 - i * .72], size: [.068, .078, .61], color: '#000000' })
  }
}

function CurbLights({ district }: { district: RefObject<District> }) {
  const lights = useRef<InstancedMesh>(null)
  useFrame(() => {
    const batch = lights.current!
    const { curb, gold } = district.current.grid
    let visible = false
    for (let i = 0; i < CURB; i++) {
      if (curb[i] + gold[i] > .001) visible = true
      for (let side = 0; side < 2; side++) {
        tint.copy(railColors[side]).multiplyScalar(curb[i]).lerp(warm, gold[i])
        batch.setColorAt(side * CURB + i, tint.multiplyScalar(1.8))
      }
    }
    batch.visible = visible
    if (visible) batch.instanceColor!.needsUpdate = true
  })
  return <Batch parts={strips} lit meshRef={lights} />
}

// A crown of individual ballistic droplets at the origin of the first wave.
const spray: Parts = Array.from({ length: 48 }, (_, i) => {
  const a = i * 2.4,
    r = 0.18 + (0.57 * ((i * 7) % 17)) / 17
  return {
    at: [r * Math.cos(a), 0.25 + 0.75 * Math.sin(i * 8) ** 2, r * Math.sin(a)],
    size: [0.018, 0.048 + 0.06 * r, 0.018],
    rotation: [0, 0, -Math.cos(a) * 0.5],
    color: i % 4 ? '#78ceff' : '#ff84b5',
  }
})

export function Street({ district, reducedMotion }: { district: RefObject<District>; reducedMotion: boolean }) {
  const sign = useRef<MeshStandardMaterial>(null)
  const store = useRef<PointLight>(null)
  const splash = useRef<Group>(null)
  useFrame(() => {
    const d = district.current
    sign.current!.emissiveIntensity = (0.17 + 0.73 * d.sign) * signPower(faultAge(d.clock, reducedMotion))
    store.current!.intensity = 8 + 11 * d.shop
    const t = d.splashAge / 0.49
    const group = splash.current!
    group.visible = t < 1 && d.impact >= RIPPLE.strongHit
    if (group.visible) {
      const spread = (0.18 + t * 1.5) * Math.sqrt(d.impact) * 0.66
      group.scale.set(spread, 1.7 * t * (1 - t) * d.impact, spread)
    }
  })
  return (
    <>
      <CurbLights district={district} />
      <NeonAds district={district} reduced={reducedMotion} />
      <SignSparks district={district} reduced={reducedMotion} />
      <Batch parts={walls} />
      <Batch parts={lights} lit />
      <mesh name="district-blade" position={[3.98, 3.56, -1.877]}>
        <boxGeometry args={[0.71, 4.65, 0.025]} />
        <meshStandardMaterial ref={sign} color="#40132d" emissive="#f70451" />
      </mesh>
      <pointLight ref={store} position={[-3.4, 2.73, -1.18]} intensity={8} color="#00dfff" distance={6} />
      <pointLight position={[3.24, 2.72, -1.1]} intensity={9} color="#ff005d" distance={6} />
      <pointLight position={[3.83, 2.66, 0.38]} intensity={2.2} color="#ff9e48" distance={3} />
      <group ref={splash} position={[RIPPLE.spots[0][0], 0.024, RIPPLE.spots[0][1]]} visible={false}>
        <Batch parts={spray} lit />
      </group>
    </>
  )
}
