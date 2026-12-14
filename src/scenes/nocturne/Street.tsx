import type { RefObject } from 'react'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, type InstancedMesh, type MeshStandardMaterial, type PointLight } from 'three'
import { Batch, type Parts } from './DistrictParts'
import type { District } from './district'
import { signPower, faultAge } from './cityMotion'
import { SignSparks } from './CityLife'
import { NeonAds, bladeX, bladeY, bladeZ } from './NeonAds'
import { CURB } from './grid'
import { ModelPart } from './NocturneModels'

const steel = '#374968',
  dark = '#101729',
  trim = '#798caa',
  black = '#070b14'
const cyan = '#23eafa',
  rose = '#ff145b',
  amber = '#ffab56'
const walls: Parts = [],
  lights: Parts = [],
  // NB02 and NB03: each side's unlit structure, drawn only until its Blender model loads (NocturneModels.tsx).
  right: Parts = [],
  left: Parts = []
// Shutter and canopy at the near left. Dimensions are in street metres.
left.push(
  { at: [-4.58, 1.82, -1.18], size: [0.39, 3.46, 4.6], color: dark },
  { at: [-4.12, 3.64, -1.18], size: [1.98, 0.23, 5.06], color: steel, rotation: [0, 0, -0.16] },
  { at: [-3.18, 3.35, -1.18], size: [0.17, 0.29, 5.18], color: dark }
)
for (let i = 0; i < 29; i++) {
  left.push({
    at: [-4.34, 0.35 + i * 0.103, -1.18],
    size: [0.085, 0.098, 4.08],
    rotation: [0, 0, -0.23],
    color: i % 5 === 0 ? steel : '#253047',
  })
}
for (let i = 0; i < 22; i++)
  left.push({
    at: [-4.1, 3.76, 1.14 - i * 0.22],
    size: [1.98, 0.058, 0.05],
    color: trim,
    rotation: [0, 0, -0.16],
  })
for (const z of [0.98, -3.34]) {
  left.push(
    { at: [-4.3, 1.77, z], size: [0.32, 3.3, 0.16], color: trim },
    { at: [-3.93, 2.92, z], size: [1.52, 0.085, 0.12], color: steel, rotation: [0, 0, 0.73] }
  )
}
lights.push(
  { at: [-4.14, 3.28, -1.18], size: [0.13, 0.07, 4.23], color: '#c2ffff' },
  { at: [-3.09, 3.37, -1.18], size: [0.03, 0.042, 4.92], color: cyan },
  { at: [-4.22, 0.31, -1.18], size: [0.07, 0.038, 4.23], color: cyan }
)

// The cabinet sits flush with the shop return and opens onto the pavement.
const cabinetZ = -4.42
left.push(
  { at: [-4.84, 1.35, cabinetZ], size: [1.06, 2.1, 1.47], color: dark },
  { at: [-4.29, 1.61, cabinetZ], size: [.05, 1.18, 1.18], color: black },
  { at: [-4.27, .77, cabinetZ], size: [.1, .28, .77], color: black },
  { at: [-4.2, .64, cabinetZ], size: [.15, .045, .8], color: steel },
  { at: [-4.7, 2.43, cabinetZ], size: [1.08, .12, 1.66], color: steel },
  { at: [-4.23, .39, cabinetZ], size: [.17, .18, 1.48], color: steel }
)
for (const side of [-1, 1]) {
  left.push({ at: [-4.25, 1.42, cabinetZ + side * .68], size: [.14, 1.92, .1], color: steel })
}
for (let i = 0; i < 3; i++) {
  const y = 1.14 + i * .34
  left.push({ at: [-4.22, y, cabinetZ], size: [.14, .05, 1.18], color: trim })
  for (let j = 0; j < 6; j++) {
    const z = cabinetZ + (j - 2.5) * .18
    lights.push({
      at: [-4.22, y + .13, z],
      size: [.1, .16, .088],
      color: ['#477b90', '#be7753', '#539ba1', '#8a4359'][(Math.floor(j / 2) + i) % 4],
    })
    left.push({ at: [-4.22, y + .23, z], size: [.085, .04, .08], color: trim })
  }
}
lights.push(
  { at: [-4.18, 2.32, cabinetZ], size: [.04, .042, 1.24], color: cyan },
  { at: [-4.22, .93, cabinetZ - .5], size: [.05, .04, .13], color: amber }
)

// Freight entrance, fire escape and finned neon blade.
right.push(
  { at: [4.64, 1.74, -0.12], size: [0.49, 3.32, 2.47], color: steel },
  { at: [4.37, 1.53, -0.12], size: [0.09, 2.83, 1.83], color: dark },
  { at: [4.18, 3.21, 0.09], size: [0.76, 0.18, 2.17], color: black },
  { at: [bladeX, bladeY, bladeZ], size: [0.85, 3.54, 0.29], color: dark }
)
// Cantilever the sign clear of the stair entrance.
for (const y of [2.86, 5.51]) {
  right.push({ at: [4.74, y, bladeZ], size: [1.22, .13, .15], color: steel })
}
for (const z of [-1.08, 0.84]) {
  right.push({ at: [4.28, 1.56, z], size: [0.21, 2.93, 0.15], color: trim })
}
for (let i = 0; i < 9; i++)
  right.push({
    at: [4.27, 1.25 + i * 0.1, -0.48],
    size: [0.08, 0.055, 0.64],
    color: steel,
    rotation: [0, 0, 0.41],
  })
lights.push(
  { at: [4.04, 3.08, 0.09], size: [0.15, 0.077, 1.75], color: '#ffcb73' },

  { at: [bladeX - .44, bladeY, bladeZ + .02], size: [0.032, 3.47, 0.13], color: rose }
)
for (const i of [0, 9])
  lights.push({
    at: [bladeX, bladeY - 1.32 + i * .29, bladeZ + .19],
    size: [0.54, 0.078, 0.023],
    rotation: [0, 0, 0.75],
    color: rose,
  })
// Service stairs connect the raised pavement to a maintenance landing
// on the street side of the railway. Treads and stringers share one slope.
const foot = -2.3, landing = -5.96, deck = 4.94
const steps = 21, rise = (deck - .3) / steps, run = (foot - landing) / steps
const slope = Math.atan2(rise, run)
for (let i = 0; i < steps; i++) {
  const z = foot - (i + .5) * run
  const y = .3 + (i + 1) * rise
  right.push(
    { at: [4.55, y - .04, z], size: [.92, .08, run + .07], color: steel },
    { at: [4.55, y - rise / 2, z + run / 2], size: [.9, rise, .04], color: dark }
  )
  if (i % 4 === 0) {
    right.push({ at: [4.1, y + .34, z], size: [.06, 1.14, .06], color: steel })
    lights.push({ at: [4.055, y - .07, z], size: [.04, .06, .11], color: '#cf7544' })
  }
}
for (const offset of [-.06, .5, 1]) {
  right.push({
    at: [4.1, (deck + .3) / 2 + offset, (foot + landing) / 2],
    size: [.09, offset < 0 ? .27 : .065, Math.hypot(deck - .3, foot - landing)],
    rotation: [slope, 0, 0],
    color: offset === 1 ? trim : steel,
  })
}
right.push(
  { at: [4.67, deck - .12, -6.16], size: [1.29, .24, .42], color: steel },
  { at: [4.67, deck - .015, -6.69], size: [1.29, .03, .68], color: steel },
  { at: [5.06, deck - .12, -6.7], size: [.42, .24, .68], color: steel },
  { at: [4.1, deck + .48, -6.99], size: [.08, 1.04, .08], color: steel },
  { at: [4.1, deck + 1, -6.48], size: [.08, .065, 1.1], color: trim },
  { at: [4.1, deck + .5, -6.48], size: [.08, .065, 1.1], color: steel },
  { at: [4.13, 2.51, -6.21], size: [.23, 4.42, .27], color: steel },
  { at: [4.63, 4.12, -6.21], size: [1.52, .15, .22], rotation: [0, 0, .8], color: steel }
)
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

export function Street({ district, reducedMotion }: { district: RefObject<District>; reducedMotion: boolean }) {
  const sign = useRef<MeshStandardMaterial>(null)
  const store = useRef<PointLight>(null)
  useFrame(() => {
    const d = district.current
    sign.current!.emissiveIntensity = (0.17 + 0.73 * d.sign) * signPower(faultAge(d.clock, reducedMotion))
    store.current!.intensity = 8 + 11 * d.shop
  })
  return (
    <>
      <CurbLights district={district} />
      <NeonAds district={district} reduced={reducedMotion} />
      <SignSparks district={district} reduced={reducedMotion} />
      <Batch parts={walls} />
      <ModelPart file="street-right" piece="structure" fallback={<Batch parts={right} />} />
      <ModelPart file="street-left" piece="structure" fallback={<Batch parts={left} />} />
      <Batch parts={lights} lit />
      <mesh name="district-blade" position={[bladeX, bladeY, bladeZ + .163]}>
        <boxGeometry args={[0.71, 3.39, 0.025]} />
        <meshStandardMaterial ref={sign} color="#40132d" emissive="#f70451" />
      </mesh>
      <pointLight ref={store} position={[-3.4, 2.73, -1.18]} intensity={8} color="#00dfff" distance={6} />
      <pointLight position={[3.24, 2.72, -1.1]} intensity={9} color="#ff005d" distance={6} />
      <pointLight position={[3.83, 2.66, 0.38]} intensity={2.2} color="#ff9e48" distance={3} />
    </>
  )
}
