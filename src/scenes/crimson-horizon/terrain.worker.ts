import { createGround, cutSlab } from './ground.ts'
import { createVolume } from './noiseVolume.ts'
import type { FloorData, TerrainWorkerReply } from './terrainStream.ts'

// This module owns only CPU-generated procedural geometry, never audio/media.
const port = self as unknown as {
  onmessage: ((event: MessageEvent<{ index: number }>) => void) | null
  postMessage(message: TerrainWorkerReply, transfer?: Transferable[]): void
}
let ground: ReturnType<typeof createGround> | undefined
// The floor goes first, once: the slabs that can rise as they lie at rest, and the rock's noise.
function begin() {
  ground = createGround()
  const cells = ground.cells.flatMap((cell, id) => cell.outer ? [] : [{ ...cell, outline: [], id }])
  const floor: FloorData = { cells, shapes: cells.map(cell => cutSlab(ground!.cells[cell.id], 4, 4)), volume: createVolume() }
  port.postMessage({ floor }, [...floor.shapes.flatMap(s => [s.position.buffer, s.normal.buffer, s.part.buffer, s.edge.buffer, s.index.buffer]), floor.volume.slopes.buffer, floor.volume.rough.buffer])
  return ground
}
port.onmessage = event => {
  const index = event.data.index
  try {
    const data = (ground ?? begin()).chunk(index)
    port.postMessage({ index, data }, [data.position.buffer, data.normal.buffer, data.detail.buffer, data.index.buffer])
  } catch {
    port.postMessage({ index, error: true })
  }
}
