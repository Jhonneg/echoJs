import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import { Color, type InstancedMesh } from 'three'
import { Batch, type Parts } from './DistrictParts'
import type { District } from './district'
import { LINK_HEIGHTS, SUBSTATIONS, SKYLINE_TOWERS, skylineHash } from './skyline'
import { FLOORS, SPAN } from './grid'

const steel: Parts = [],
  lamps: Parts = [],
  steady: Parts = []
type Circuit = 'floors' | 'shafts' | 'contours' | 'conduit' | 'deck'
const circuits: { circuit: Circuit; index: number; tint: Color }[] = []
function lamp(circuit: Circuit, index: number, part: Parts[number]) {
  lamps.push(part)
  circuits.push({ circuit, index, tint: new Color(part.color) })
}

const steelBlue = '#364969',
  midnight = '#101830',
  rim = '#607da5'

// Small, stepped roofs and antennae break up the foreground blocks. Their
// aviation lights and a few occupied rooms stay lit throughout the night.
SKYLINE_TOWERS.forEach(({ x, z, width: w, height: h, depth }, i) => {
  if (z < -100) return
  const side = i % 2 ? -1 : 1
  const pole = x + side * w * 0.24
  const mast = 4 + (i % 4)
  steel.push(
    { at: [x, h, z], size: [w + 0.32, 0.56, depth + 0.36], color: steelBlue },
    { at: [x - side * w * 0.19, h + 0.8, z], size: [w * 0.53, 1.6, depth * 0.78], color: midnight },
    { at: [pole, h + mast / 2, z], size: [0.22, mast, 0.22], color: steelBlue },
    { at: [pole, h + mast - 0.95, z], size: [1.17, 0.1, 0.14], color: rim }
  )
  steady.push({ at: [pole, h + mast, z], size: [0.28, 0.29, 0.28], color: '#fa6541' })
})

// The lowest storeys disappear behind the service district. Concentrate
// the small window banks, freight lifts and machinery decks above its roofs.
SUBSTATIONS.forEach(({ x, z, roof, width: w, neon }, tower) => {
  const base = 47,
    pitch = (roof - base) / FLOORS
  const facade = tower === 1 ? '#192743' : midnight
  steel.push({ at: [x, roof / 2, z - 9], size: [w, roof, 18], color: facade })
  for (const side of [-1, 1]) {
    const edge = x + side * w * 0.46
    steel.push(
      { at: [edge, roof * 0.5, z + 1], size: [w * 0.085, roof, 5.6], color: steelBlue },
      { at: [edge + side * 1.2, roof * 0.5, z + 3.8], size: [0.42, roof, 0.36], color: rim },
      { at: [edge - side * 3, roof * 0.5, z + 0.76], size: [1, roof, 1.6], color: '#253250' }
    )
    // Projecting elevator shafts give the three blocks different profiles.
    const top = roof * (side === 1 ? 0.86 : 0.72)
    steel.push({ at: [x + side * w * 0.53, top / 2, z - 5], size: [4, top, 10], color: steelBlue })
    steady.push({ at: [x + side * w * 0.53, top + 0.22, z - 1], size: [0.7, 0.52, 0.7], color: '#ff4a35' })
  }
  for (let row = 0; row < FLOORS; row++) {
    const index = tower * FLOORS + row
    const y = base + (row + 0.5) * pitch
    const collar = (row + tower * 2) % 7 === 1
    if (collar) {
      steel.push(
        { at: [x, y, z - 0.3], size: [w + 4, 2.8, 8.6], color: steelBlue },
        { at: [x, y + 0.95, z + 4], size: [w + 5, 0.35, 0.6], color: rim }
      )
      for (const side of [-1, 1]) {
        steel.push({
          at: [x + side * w * 0.29, y - 3.66, z + 2],
          size: [7.6, 0.85, 1],
          color: steelBlue,
          rotation: [0, 0, side * 0.84],
        })
      }
      lamp('contours', index, { at: [x, y, z + 4.12], size: [w + 3, 0.44, 0.3], color: neon })
    } else {
      // Thin floor plates continue around the sides of the tower.
      steel.push({ at: [x, y - 0.87, z - 8.55], size: [w + 0.58, 0.28, 17.69], color: steelBlue })
      // Irregular occupancy and groups of warm work lights across the facade.
      for (let col = 0; col < 15; col++) {
        const occupancy = skylineHash(tower, row, col)
        if (occupancy < 0.55 || (tower === 1 && Math.abs(col - 7) < 2)) continue
        const warm = (row + Math.floor(col / 4) + tower) % 5 === 0
        const window: Parts[number] = {
          at: [x + (col - 7) * w * 0.049, y, z + 0.2],
          size: [w * 0.031, 0.61, 0.48],
          color: warm ? '#ffbd86' : neon,
        }
        if (occupancy > .92) steady.push({ ...window, color: warm ? '#bd8965' : '#517592' })
        else lamp('floors', index, window)
      }
    }
    for (const side of [-1, 1]) {
      lamp('contours', index, {
        at: [x + side * w * .46, y, z + 3.96],
        size: [0.53, pitch * 0.87, 0.38],
        color: neon,
      })
      const shaft = tower === 1 ? 2.28 : w * .46 - 3
      lamp('shafts', index, {
        at: [x + side * shaft, y, z + 4.7],
        size: [0.79, pitch * 0.94, 0.54],
        color: neon,
      })
    }
  }
})

// Boiler stacks, tiered central crown and massive armoured risers.
const [foundry, station, refinery] = SUBSTATIONS
for (let i = 0; i < 4; i++) {
  const x = foundry.x - 11 + i * 6,
    y = foundry.roof + 22 - i * 4
  steel.push({ at: [x, y - 12, foundry.z - 6], size: [3.6, 24, 5], color: steelBlue })
  for (const offset of [0, 3, 10])
    steel.push({ at: [x, y - offset, foundry.z - 6], size: [4.3, 1, 5.9], color: midnight })
  steady.push({ at: [x, y - 1.7, foundry.z - 3.48], size: [3.5, 0.6, 0.38], color: '#ff6831' })
}
for (const side of [-1, 1]) {
  const { x, z, roof } = station
  steel.push(
    { at: [x + side * 2.3, roof / 2, z + 3], size: [3.1, roof, 3.3], color: midnight },
    { at: [x + side * 9, roof - 2, z - 4], size: [9, 15, 14], color: steelBlue },
    { at: [x + side * 9, roof + 8, z - 4], size: [4, 7, 9], color: midnight },
    { at: [x + side * 9, roof + 15, z - 4], size: [0.64, 11, 1], color: midnight }
  )
  lamp('contours', 2 * FLOORS - 1, { at: [x + side * 9, roof, z + 3.2], size: [0.68, 10, 0.58], color: station.neon })
  steady.push({ at: [x + side * 9, roof + 20.6, z - 4], size: [0.9, 0.88, 0.86], color: '#ff5337' })
}
for (let i = 0; i < 3; i++) {
  const x = refinery.x + 3.2 + i * 3.6,
    z = refinery.z + 5
  steel.push({ at: [x, refinery.roof / 2, z], size: [2.5, refinery.roof, 2.6], color: rim })
  for (let j = 0; j < 8; j++)
    steel.push({ at: [x, 52 + j * 10 - i * 2, z], size: [3.3, 1.6, 3.7], color: midnight })
}

// These spans recede to the central station. Place the truss, windows and
// suspended power lines along the same sloping path in plan view.
LINK_HEIGHTS.forEach((y, span) => {
  const a = SUBSTATIONS[span],
    b = SUBSTATIONS[span + 1]
  const left = a.x + a.width * 0.425,
    right = b.x - b.width * 0.425
  const length = Math.hypot(right - left, b.z - a.z)
  const yaw = -Math.atan2(b.z - a.z, right - left)
  const at = (t: number, h: number, offset = 0): [number, number, number] => [
    left + t * (right - left) + offset * Math.sin(yaw),
    h,
    a.z + t * (b.z - a.z) + offset * Math.cos(yaw),
  ]
  steel.push(
    { at: at(0.5, y), size: [length, 3.6, 4], color: midnight, rotation: [0, yaw, 0] },
    { at: at(0.5, y + 2), size: [length, 0.5, 4.5], color: rim, rotation: [0, yaw, 0] },
    { at: at(0.5, y + 4), size: [length, 0.87, 1.2], color: steelBlue, rotation: [0, yaw, 0] },
    { at: at(0.5, y - 5.2), size: [length, 0.64, 2.5], color: steelBlue, rotation: [0, yaw, 0] }
  )
  // Stay cables fan out from the central station to the two decks.
  for (let i = 0; i < 3; i++) {
    const reach = 0.42 + i * 0.21
    const rise = 13 + i * 4.6
    const t = span === 0 ? 1 - reach * 0.5 : reach * 0.5
    const tilt = (span === 0 ? 1 : -1) * Math.atan2(rise, reach * length)
    steel.push({
      at: at(t, y + 4 + rise * 0.5),
      size: [Math.hypot(reach * length, rise), 0.39, 0.42],
      color: midnight,
      rotation: [0, yaw, tilt],
    })
  }
  const bays = 10,
    bay = length / bays
  for (let i = 0; i < bays; i++) {
    const t = (i + 0.5) / bays
    steel.push(
      {
        at: at(t, y - 3.45),
        size: [Math.hypot(bay, 3.4), 0.48, 1.2],
        color: steelBlue,
        rotation: [0, yaw, (i % 2 ? 1 : -1) * Math.atan(3.4 / bay)],
      },
      { at: at(t, y + 3), size: [0.33, 2, 0.48], color: steelBlue }
    )
  }
  const step = length / SPAN
  for (let j = 0; j < SPAN; j++) {
    const t = (j + 0.5) / SPAN,
      index = span * SPAN + j
    const v = y - 6 - 4 * t * (1 - t) * 4
    const angle = Math.atan(((2 * t - 1) * 16) / length)
    const size = step / Math.cos(angle)
    steel.push({ at: at(t, v), size: [size + 0.12, 0.95, 1.1], color: midnight, rotation: [0, yaw, angle] })
    if (j % 3 === 1) steel.push({ at: at(t, (v + y) / 2), size: [0.3, y - v, 0.32], color: steelBlue })
    lamp('conduit', index, { at: at(t, v, 0.62), size: [size, 0.65, 0.28], color: '#55efff', rotation: [0, yaw, angle] })
    lamp('deck', index, { at: at(t, y, 2.14), size: [step * 0.76, 1, 0.4], color: '#ffb169', rotation: [0, yaw, 0] })
  }
})

const tintScratch = new Color()
export function Megastructures({ district }: { district: RefObject<District> }) {
  const lit = useRef<InstancedMesh>(null)
  useFrame(() => {
    const batch = lit.current!
    const grid = district.current.grid
    for (let i = 0; i < circuits.length; i++) {
      const { circuit, index, tint } = circuits[i]
      const level = grid[circuit][index]
      batch.setColorAt(i, tintScratch.copy(tint).multiplyScalar(level * 1.75))
    }
    batch.instanceColor!.needsUpdate = true
  })
  return (
    <>
      <Batch fog={false} parts={steel} />
      <Batch fog={false} parts={steady} lit />
      <Batch fog={false} meshRef={lit} parts={lamps} lit />
    </>
  )
}
