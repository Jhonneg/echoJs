import { CHUNK_LENGTH, PERIOD, type Cell, type Shape, type TerrainData } from './ground.ts'
import type { Volume } from './noiseVolume.ts'

/** The slabs that can rise, as they lie at rest. `id` is a slab's number among all of them. */
export interface FloorData { cells: (Cell & { id: number })[], shapes: Shape[], volume: Volume }
export type TerrainWorkerReply = { floor: FloorData } | { index: number, data: TerrainData } | { index: number, error: true }
export type TerrainEntry = { index: number, data: TerrainData }
export type TerrainSnapshot = { floor: FloorData | null, chunks: TerrainEntry[], error: boolean, ready: boolean }
type WorkerPort = {
  postMessage(message: { index: number }): void
  terminate(): void
  onmessage: ((event: MessageEvent<TerrainWorkerReply>) => void) | null
  onerror: ((event: ErrorEvent) => void) | null
}
export const chunkIndexAt = (distance: number) => Math.floor(distance / CHUNK_LENGTH)
/** Drawing starts from the current period, so positions stay small however far the journey goes. */
export const periodStart = (distance: number) => Math.floor(distance / PERIOD) * PERIOD
/** The chunk underfoot and the ones ahead. The haze is complete before the last one ends. */
export const WINDOW = 7

export function createTerrainStream(worker: WorkerPort, changed: (snapshot: TerrainSnapshot) => void, start = 0) {
  const chunks = new Map<number, TerrainData>(), pending = new Set<number>()
  let currentIndex = -Infinity, wanted = new Set<number>(), disposed = false, error = false, floor: FloorData | null = null
  function notify() {
    if (!disposed) changed({ floor, chunks: [...chunks].map(([index, data]) => ({ index, data })), error,
      ready: !!floor && [...wanted].every(index => chunks.has(index)) && wanted.size === WINDOW })
  }
  function fail() {
    if (disposed || error) return
    error = true
    pending.clear()
    worker.onmessage = null
    worker.onerror = null
    worker.terminate()
    notify()
  }
  worker.onmessage = event => {
    if (disposed || error) return
    const reply = event.data
    if ('floor' in reply) { floor = reply.floor; notify(); return }
    pending.delete(reply.index)
    if ('error' in reply) { fail(); return }
    if (wanted.has(reply.index)) { chunks.set(reply.index, reply.data); notify() }
  }
  worker.onerror = fail
  function requestWindow(index: number) {
    if (disposed || error || currentIndex === index) return
    currentIndex = index
    wanted = new Set(Array.from({ length: WINDOW }, (_, i) => index + i))
    for (const key of chunks.keys()) if (!wanted.has(key)) chunks.delete(key)
    for (const key of pending) if (!wanted.has(key)) pending.delete(key)
    try {
      for (const key of wanted) {
        if (!chunks.has(key) && !pending.has(key)) {
          pending.add(key)
          worker.postMessage({ index: key })
        }
      }
    } catch { fail(); return }
    notify()
  }
  requestWindow(chunkIndexAt(start))
  return {
    requestWindow,
    get failed() { return error },
    /** How far the journey may go before the ground it would reach is missing. */
    distanceLimit(distance: number) {
      if (error || !chunks.has(currentIndex)) return distance
      let farthest = currentIndex
      while (chunks.has(farthest + 1)) farthest++
      // Geometry always extends beyond the haze (236 m).
      return Math.max(distance, (farthest + 1) * CHUNK_LENGTH - 238)
    },
    dispose() {
      disposed = true
      worker.onmessage = null
      worker.onerror = null
      worker.terminate()
      chunks.clear()
      pending.clear()
    },
  }
}
