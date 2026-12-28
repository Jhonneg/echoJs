import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { createFlight, FLIGHT, updateFlight } from '../src/scenes/starsector/flight.ts'
import { createTunnel, updateTunnel } from '../src/scenes/starsector/hyperdrive.ts'

const base = createMusicFeatureStore().reader.read()
type Options = { gain?: number; reduced?: boolean }
// Steady quiet music, so a jump committed at `region` runs its shortest course.
function jump(region: number, hz = 60) {
  const s = createFlight(), t = createTunnel()
  let frame = 0
  function step({ gain = 1, reduced = false }: Options = {}) {
    const now = ++frame / hz
    const v: MusicFeaturesV1 = { ...base, status: 'active', updatedAtSeconds: now, frame, session: 1, energy: { ...base.energy, overall: 0.05 } }
    updateFlight(s, v, now, 1 / hz, gain, reduced, { x: 0, y: 0 })
    updateTunnel(t, s)
    return { phase: s.phase, region: s.region, warp: t.warp, arrival: t.arrival }
  }
  step()
  s.region = region
  s.phase = 'ignition'
  s.elapsed = 0
  return { s, step, run: (seconds: number, options?: Options) => Array.from({ length: Math.round(seconds * hz) }, () => step(options)) }
}
test('arrival drops out of the tunnel fast and settles, and is over before the recovery', () => {
  for (const hz of [30, 60, 120]) {
    const rows = jump(0, hz).run(6)
    const exit = rows.filter(r => r.phase === 'exit')
    assert.ok(Math.abs(exit.length / hz - FLIGHT.exit) <= 2 / hz)
    assert.equal(exit[0].warp, 1, 'still whole on the first frame')
    assert.ok(exit.every((r, i) => !i || (r.warp <= exit[i - 1].warp && r.arrival > exit[i - 1].arrival)))
    assert.ok(exit[Math.ceil(hz * 0.35)].warp < 0.25, `${hz} Hz: mostly settled after a third of a second`)
    const rest = rows.slice(rows.indexOf(exit.at(-1)!) + 1)
    assert.ok(rest.length && rest.every(r => r.warp === 0 && r.arrival === 0))
  }
})

test('a pause during arrival lets it finish, a pause in the tunnel fades out, and reduced motion stops at once', () => {
  const landing = jump(0)
  while (landing.s.phase !== 'exit') landing.step()
  const paused = landing.run(1, { gain: 0 })
  assert.ok(paused.slice(1).every((r, i) => r.warp <= paused[i].warp), 'the tunnel never comes back')
  assert.deepEqual([landing.s.phase, landing.s.region, landing.s.warp], ['recovery', 1, 0])

  const stopped = jump(0)
  while (stopped.s.phase !== 'tunnel' || stopped.s.elapsed < 1) stopped.step()
  const fading = stopped.run(3, { gain: 0 })
  assert.ok(fading.slice(1).every((r, i) => r.warp <= fading[i].warp))
  assert.ok(stopped.s.region === 0 && stopped.s.warp < 0.01)

  const still = jump(0)
  while (still.s.phase !== 'exit') still.step()
  still.step({ reduced: true })
  assert.deepEqual([still.s.phase, still.s.warp], ['recovery', 0])
})
