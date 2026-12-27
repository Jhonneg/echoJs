import test from 'node:test'
import assert from 'node:assert/strict'
import { CHUNK_LENGTH, PERIOD } from '../src/scenes/crimson-horizon/ground.ts'
import { createTerrainStream, periodStart, WINDOW } from '../src/scenes/crimson-horizon/terrainStream.ts'

// Carries only what the terrain stream uses.
class FakeWorker {
  requests: number[] = []
  onmessage: ((event: any) => void) | null = null
  onerror: ((event: any) => void) | null = null
  terminated = false
  postMessage(value: { index: number }) { this.requests.push(value.index) }
  terminate() { this.terminated = true }
  floor() { this.onmessage?.({ data: { floor: {} } }) }
  deliver(index: number) { this.onmessage?.({ data: { index, data: {} } }) }
}
test('stream stays bounded over many windows, stops safely for delays and ignores stale results', () => {
  const worker = new FakeWorker(), snapshots: any[] = []
  const stream = createTerrainStream(worker, value => snapshots.push(value))
  // Nothing is ready, and nobody moves, until the slabs and every chunk in sight have arrived.
  assert.equal(stream.distanceLimit(0), 0)
  assert.equal(worker.requests.length, WINDOW)
  for (let index = 0; index < WINDOW; index++) worker.deliver(index)
  assert.equal(snapshots.at(-1).ready, false)
  worker.floor()
  assert.equal(snapshots.at(-1).ready, true)
  const reach = (chunks: number) => chunks * CHUNK_LENGTH - 238
  assert.equal(stream.distanceLimit(0), reach(WINDOW))
  // A late chunk stops the journey before its missing ground could be seen.
  stream.requestWindow(1)
  assert.equal(stream.distanceLimit(CHUNK_LENGTH), reach(WINDOW))
  worker.deliver(WINDOW)
  assert.equal(stream.distanceLimit(CHUNK_LENGTH), reach(WINDOW + 1))
  for (let index = 2; index <= 20; index++) {
    stream.requestWindow(index)
    worker.deliver(index + WINDOW - 1)
    assert.equal(snapshots.at(-1).chunks.length, WINDOW)
    assert.ok(stream.distanceLimit(index * CHUNK_LENGTH) > (index + 1) * CHUNK_LENGTH)
  }
  const count = snapshots.length
  worker.deliver(0)
  assert.equal(snapshots.length, count)
  const callback = worker.onmessage
  stream.dispose()
  callback!({ data: { index: 26, data: {} } })
  assert.equal(snapshots.length, count)
  assert.equal(worker.terminated, true)
  assert.equal(worker.onmessage, null)
})
test('worker errors freeze the stream and disposal cancels further notifications', () => {
  const worker = new FakeWorker(), snapshots: any[] = []
  const stream = createTerrainStream(worker, next => snapshots.push(next))
  worker.onerror!({})
  assert.equal(snapshots.at(-1).error, true)
  assert.equal(stream.distanceLimit(3), 3)
  stream.dispose()
})
test('drawing starts over once a period, so positions stay small on any journey', () => {
  for (const distance of [0, 47.9999, PERIOD, PERIOD + .1, 480, 4800000]) {
    const start = periodStart(distance)
    assert.ok(distance - start >= 0 && distance - start < PERIOD)
    // Slabs and floor chunks repeat with the period, so a step back never shows.
    assert.ok(Math.abs(start / PERIOD - Math.round(start / PERIOD)) < 1e-9)
    assert.ok(Math.abs(start / CHUNK_LENGTH - Math.round(start / CHUNK_LENGTH)) < 1e-6)
  }
})
