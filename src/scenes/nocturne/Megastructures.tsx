import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import { Color, type InstancedMesh } from 'three'
import { Batch, type Parts } from './DistrictParts'
import type { District } from './district'
import { FLOORS, SPAN } from './grid'

const steel: Parts = [],
  lamps: Parts = [],
  beacons: Parts = []
const circuits: { index: number; tint: Color }[] = []
function lamp(index: number, part: Parts[number]) {
  lamps.push(part)
  circuits.push({ index, tint: new Color(part.color) })
}

const towers = [
  { x: -7.7, z: -21, roof: 17.95, width: 4.05, neon: '#ff457b' },
  { x: -0.88, z: -25.5, roof: 22.44, width: 4.55, neon: '#56ebff' },
  { x: 7.35, z: -21, roof: 19.13, width: 3.7, neon: '#cb86ff' },
]
const steelBlue = '#364969',
  midnight = '#101830',
  rim = '#607da5'

// Z describes the front of the facade. The towers stand on the low factory
// roofs, with dark ribs, illuminated machinery floors and stepped crowns.
towers.forEach(({ x, z, roof, width: w, neon }, tower) => {
  const bottom = 8,
    h = roof - bottom
  steel.push(
    { at: [x, bottom + h / 2, z - 1.7], size: [w, h, 3.4], color: midnight },
    { at: [x, roof + 0.24, z - 1.55], size: [w * 0.76, 0.52, 2.46], color: steelBlue },
    { at: [x - 0.14 * w, roof + 0.79, z - 1.48], size: [w * 0.31, 0.64, 1.65], color: midnight }
  )
  for (const side of [-1, 1]) {
    const mast = side === 1 ? 1.35 : 2.52
    const edge = x + side * w * 0.445
    steel.push(
      { at: [edge, roof - h * 0.51, z + 0.02], size: [0.28, h * 1.02, 0.63], color: steelBlue },
      { at: [edge + 0.13 * side, roof - h * 0.51, z + 0.31], size: [0.06, h, 0.09], color: rim },
      { at: [x + side * 0.24 * w, roof + mast / 2, z - 1], size: [0.095, mast, 0.09], color: midnight }
    )
    beacons.push({ at: [x + side * 0.24 * w, roof + mast, z - 1], size: [0.105, 0.11, 0.105], color: '#ff432e' })
  }
  for (let row = 0; row < FLOORS; row++) {
    const index = tower * FLOORS + row
    const pitch = h / FLOORS
    const y = bottom + (row + 0.5) * pitch
    const collar = row === 10 - tower || row === 5
    steel.push({
      at: [x, y + pitch * 0.36, z + 0.16],
      size: [w + (collar ? 0.52 : 0.03), collar ? 0.27 : 0.106, collar ? 0.81 : 0.36],
      color: collar ? rim : steelBlue,
    })
    // The main switch house has a split, rising shaft. Its two neighbours
    // have a boiler stack and a bank of exposed vertical risers.
    if (tower === 1) {
      steel.push({ at: [x, y, z + 0.57], size: [0.77, pitch, 0.4], color: midnight })
      for (const s of [-1, 1])
        lamp(index, { at: [x + s * 0.202, y, z + 0.8], size: [0.107, pitch * 0.92, 0.068], color: neon })
    }
    for (let col = 0; col < 8; col++) {
      if ((row * 7 + col * 13 + tower * 19) % 11 < 4 && !collar) continue
      const warm = (row + col + tower) % 5 === 0
      lamp(index, {
        at: [x + (col - 3.5) * w * 0.087, y, z + 0.06],
        size: [w * 0.059, collar ? 0.18 : 0.117, 0.1],
        color: warm ? '#ffc78d' : neon,
      })
    }
    lamp(index, {
      at: [x + (tower === 0 ? -0.39 : 0.39) * w, y, z + 0.39],
      size: [0.116, pitch * 0.83, 0.07],
      color: neon,
    })
    if (collar) lamp(index, { at: [x, y + pitch * 0.34, z + 0.58], size: [w * 0.96, 0.061, 0.04], color: neon })
  }
})

// A transfer deck supports the center tower over the service road.
steel.push(
  { at: [0, 7.65, -27.2], size: [11.6, 0.82, 4.1], color: midnight },
  { at: [0, 7.97, -25.12], size: [11.6, 0.17, 0.2], color: steelBlue }
)
for (const side of [-1, 1]) {
  steel.push({
    at: [side * 4.27, 6.63, -27.2],
    size: [3.4, 0.52, 3],
    rotation: [0, 0, -side * 0.63],
    color: steelBlue,
  })
}

// Offset stacks, twin spires and vertical pipework break up the silhouettes.
for (let i = 0; i < 3; i++) {
  const x = -8.98 + i * 0.58,
    y = 20.67 - i * 0.41
  steel.push({ at: [x, y - 1.85, -22.2], size: [0.37, 3.7, 0.47], color: steelBlue })
  for (const offset of [0, 0.48, 1.49])
    steel.push({ at: [x, y - offset, -22.2], size: [0.51, 0.135, 0.6], color: midnight })
  beacons.push({ at: [x, y - 0.22, -21.95], size: [0.36, 0.09, 0.065], color: '#ff6938' })
}
for (const side of [-1, 1]) {
  const x = -0.88 + side * 1.24
  steel.push(
    { at: [x, 22.62, -25.6], size: [0.62, 2.25, 0.87], color: steelBlue },
    { at: [x, 23.95, -25.6], size: [0.21, 1.6, 0.29], color: midnight }
  )
  lamp(FLOORS * 2 - 1, { at: [x, 22.63, -25.13], size: [0.09, 1.74, 0.065], color: '#69eaff' })
}
for (let i = 0; i < 3; i++) {
  const x = 8.28 + i * 0.32,
    y = 18.65 - i * 0.77
  steel.push(
    { at: [x, (y + 8) / 2, -20.38], size: [0.235, y - 8, 0.27], color: rim },
    { at: [x, y, -20.68], size: [0.24, 0.27, 0.86], color: steelBlue }
  )
  for (let j = 0; j < 4; j++)
    steel.push({ at: [x, y - 0.3 - j * 1.73, -20.38], size: [0.31, 0.17, 0.39], color: midnight })
}
const towerLamps = lamps.length

// The two enclosed footbridges project out from the recessed center tower.
// Below each one, a sagging power line carries the pulse between substations.
for (let span = 0; span < 2; span++) {
  const a = towers[span],
    b = towers[span + 1]
  const left = a.x + a.width * 0.4,
    right = b.x - b.width * 0.4
  const width = right - left,
    x = (left + right) / 2,
    y = span === 0 ? 15.77 : 17.24
  const z = -20.55
  steel.push(
    { at: [x, y, z - 0.37], size: [width, 0.62, 0.76], color: midnight },
    { at: [x, y + 0.33, z - 0.37], size: [width, 0.085, 0.96], color: rim },
    { at: [span === 0 ? right : left, y, z - 2.58], size: [0.75, 0.72, 5.16], color: steelBlue }
  )
  // Insulated utility line on top and a suspended truss below the walkway.
  steel.push(
    { at: [x, y + 0.73, z - 0.36], size: [width, 0.143, 0.17], color: steelBlue },
    { at: [x, y - 0.97, z - 0.14], size: [width, 0.11, 0.17], color: rim }
  )
  const bay = width / 8
  for (let j = 0; j < 8; j++) {
    const u = left + bay * (j + 0.5)
    steel.push(
      {
        at: [u, y - 0.645, z - 0.14],
        size: [Math.hypot(bay, 0.65), 0.07, 0.13],
        color: steelBlue,
        rotation: [0, 0, (j % 2 ? 1 : -1) * Math.atan(0.65 / bay)],
      },
      { at: [u, y + 0.52, z - 0.36], size: [0.064, 0.5, 0.1], color: steelBlue }
    )
  }
  for (let j = 0; j < SPAN; j++) {
    const t = (j + 0.5) / SPAN,
      step = width / SPAN
    const u = left + t * width
    const v = y - 1.18 - 4 * t * (1 - t) * 0.48
    const angle = Math.atan(((2 * t - 1) * 1.92) / width)
    const length = step / Math.cos(angle)
    steel.push({ at: [u, v, z], size: [length + 0.036, 0.143, 0.17], color: midnight, rotation: [0, 0, angle] })
    if (j % 4 === 1) steel.push({ at: [u, (v + y) / 2, z - 0.03], size: [0.044, y - v, 0.073], color: steelBlue })
    const i = span * SPAN + j
    lamp(i, { at: [u, v, z + 0.105], size: [length, 0.108, 0.05], color: '#55efff', rotation: [0, 0, angle] })
    lamp(i, { at: [u, y, z + 0.05], size: [step * 0.78, 0.193, 0.09], color: '#ffb169' })
  }
}

const tintScratch = new Color()
export function Megastructures({ district }: { district: RefObject<District> }) {
  const lit = useRef<InstancedMesh>(null)
  useFrame(() => {
    const batch = lit.current!
    const grid = district.current.grid
    for (let i = 0; i < circuits.length; i++) {
      const { index, tint } = circuits[i]
      const level = i < towerLamps ? grid.floors[index] : grid.conduit[index]
      batch.setColorAt(i, tintScratch.copy(tint).multiplyScalar(level * 1.75))
    }
    batch.instanceColor!.needsUpdate = true
  })
  return (
    <>
      <Batch parts={steel} />
      <Batch parts={beacons} lit />
      <Batch meshRef={lit} parts={lamps} lit />
    </>
  )
}
