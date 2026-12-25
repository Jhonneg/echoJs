import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { createFlight, FLIGHT, updateFlight } from '../src/scenes/starsector/flight.ts'
import { iceField, ICE_COUNT, VERTICES_PER_SHARD } from '../src/scenes/starsector/glacialis.ts'
import {
  arcQuads, bassAttack, CHAIN, createIceLinks, createStrikes, launchStrike, LOW_SHARDS, STRIKE_COUNT, STRIKE_GAP, STRIKE_LIFE, updateIceLinks,
} from '../src/scenes/starsector/strikes.ts'

const center = { x: 0, y: 0 }
const base = createMusicFeatureStore().reader.read()
const raw = (k: number) => (0.18 * k) / (1 - k)

type Options = { reduced?: boolean; gain?: number; session?: number; band?: 'low' | 'mid' | 'high'; stale?: boolean }
// Plays kicks at a fixed rate over a held bass level.
function player(hz = 60) {
  const s = createFlight()
  let frame = 0, sequence = 0
  function play(seconds: number, kicks: number, bass: number, options: Options = {}, each: (now: number) => void = () => {}) {
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      const now = ++frame / hz, session = options.session ?? 1
      const hit = kicks > 0 && Math.floor(now * kicks) > Math.floor((now - 1 / hz) * kicks)
      const v: MusicFeaturesV1 = {
        ...base, status: 'active', session, frame, updatedAtSeconds: options.stale ? now - 1 : now,
        events: hit ? [{ band: options.band ?? 'low', session, sequence: ++sequence, timeSeconds: now, emittedAtSeconds: now, strength: 0.3 }] : [],
        sequence,
        energy: { ...base.energy, overall: 0.05, six: { subBass: 0, bass: raw(bass), lowMids: raw(0.14), highMids: raw(0.14), presence: raw(0.05), air: raw(0.05) } },
        context: { ...base.context, intensity: 0.05 },
      }
      updateFlight(s, v, now, 1 / hz, options.gain ?? 1, !!options.reduced, center)
      each(now)
    }
  }
  return { s, play }
}
const strongest = (data: Float32Array) => Math.max(...data.filter((_, i) => i % 3 === 1))
const lit = (data: Float32Array) => strongest(data) > 0

test('each bass hit starts one strike and fast hits stay under three flashes a second', () => {
  for (const hz of [30, 60, 120]) {
    const steady = player(hz)
    steady.play(8, 2, 0.2)
    assert.equal(steady.s.strikes.count, 16, `${hz} Hz: one for each hit at 120 BPM`)
    const fast = player(hz)
    const times: number[] = []
    let count = 0
    fast.play(8, 10, 0.2, {}, now => {
      if (fast.s.strikes.count > count) times.push(now)
      count = fast.s.strikes.count
    })
    assert.ok(times.length > 10)
    assert.ok(times.slice(1).every((t, i) => t - times[i] >= STRIKE_GAP - 1e-6), `${hz} Hz`)
    assert.ok(times.every(t => times.filter(u => u >= t && u < t + 1).length <= 3))
  }
  for (const band of ['mid', 'high'] as const) {
    const other = player()
    other.play(4, 2, 0.2, { band })
    assert.equal(other.s.strikes.count, 0, `${band} hits start none`)
  }
})

test('kicks the shared detector misses still strike once each, and held bass never does', () => {
  for (const hz of [30, 60, 120]) {
    const strikes = createStrikes()
    let hits = 0
    for (let i = 0; i < 8 * hz; i++) {
      const beat = (i / hz) % 0.5
      if (bassAttack(strikes, 0.15 + 0.55 * Math.exp(-beat / 0.09), 1 / hz) > 0) hits++
    }
    assert.equal(hits, 15, `${hz} Hz: every kick after the opening one`)
    const held = createStrikes()
    for (let i = 0; i < 8 * hz; i++) assert.equal(bassAttack(held, 0.6 + 0.03 * Math.sin((20 * i) / hz), 1 / hz), 0)
  }
})

test('strikes finish after a pause, and a new source or reduced motion clears them', () => {
  const paused = player()
  paused.play(2, 2, 0.2)
  const { count } = paused.s.strikes
  paused.play(0.1, 0, 0.2, { stale: true })
  assert.ok(lit(paused.s.strikes.data), 'the last one plays out')
  paused.play(STRIKE_LIFE, 0, 0.2, { stale: true })
  assert.ok(!lit(paused.s.strikes.data) && paused.s.strikes.count === count)
  for (const option of [{ session: 2 }, { reduced: true }]) {
    const cut = player()
    cut.play(2, 2, 0.2)
    assert.ok(lit(cut.s.strikes.data))
    cut.play(1 / 60, 0, 0.2, option)
    assert.ok(!lit(cut.s.strikes.data))
  }
  const still = player()
  still.play(4, 2, 0.2, { reduced: true })
  assert.equal(still.s.strikes.count, 0)
  const soft = player()
  soft.play(2, 2, 0.2, { gain: 0.3 })
  const full = player()
  full.play(2, 2, 0.2)
  assert.ok(strongest(soft.s.strikes.data) < 0.5 * strongest(full.s.strikes.data), 'Reactivity scales them')
})

test('every drop hits on the frame it is detected, even without a jump', () => {
  const hits = (gain: number, reduced = false) => {
    const { s, play } = player()
    const rows: { now: number; flash: number; drops: number; phase: string }[] = []
    const record = (now: number) =>
      rows.push({ now, flash: s.dropFlash, drops: s.structure.drops, phase: s.phase })
    // Eight seconds in, FIELD cannot reach the hype in time, so this drop never jumps.
    play(9, 0, 0.23, { gain, reduced }, record)
    play(8, 2, 0.41, { gain, reduced }, record)
    return rows
  }
  const rows = hits(1)
  const at = rows.findIndex(r => r.drops > 0)
  assert.ok(at > 0 && rows.slice(0, at).every(r => r.flash === 0), 'nothing before the drop')
  assert.ok(rows[at].flash > 0.6)
  assert.ok(!rows.some(r => r.phase === 'ignition'), 'no jump')
  const later = (seconds: number) => rows[at + Math.round(seconds * 60)]
  assert.ok(later(0.5).flash < rows[at].flash * 0.15, 'the flash is brief')
  assert.ok(Math.max(...hits(0.4).map(r => r.flash)) < rows[at].flash * 0.5, 'Reactivity scales it')
  assert.ok(hits(1, true).every(r => r.flash === 0), 'reduced motion has no flash')
  assert.ok(FLIGHT.ignition < 1, 'the jump opens in under a second')
})

test('light hops between different crystals that are on screen on every quality setting', () => {
  const ice = iceField()
  const seeds = Array.from({ length: ICE_COUNT }, (_, i) => ice.placements[i * VERTICES_PER_SHARD * 4 + 2])
  assert.equal(new Set(seeds).size, ICE_COUNT, 'each crystal can be told apart')
  for (const aspect of [390 / 844, 1.6, 16 / 9, 21 / 9]) {
    const links = createIceLinks(ice.placements, VERTICES_PER_SHARD)
    const strikes = createStrikes()
    let longest = 0
    for (let n = 0; n < 24; n++) {
      strikes.since = STRIKE_LIFE
      launchStrike(strikes, 1)
      updateIceLinks(links, strikes, { aspect, travel: n * 0.7, clock: n * 1.3, lookX: 0, lookY: 0 })
      const slot = n % STRIKE_COUNT
      const chain = [...links.chains.subarray(slot * CHAIN, (slot + 1) * CHAIN)].filter(i => i >= 0)
      longest = Math.max(longest, chain.length)
      assert.ok(chain.length >= 2, `aspect ${aspect}: at least one hop`)
      assert.equal(new Set(chain).size, chain.length)
      chain.forEach((shard, k) => {
        const [x, y, seed, visible] = links.data.subarray((slot * CHAIN + k) * 4, (slot * CHAIN + k) * 4 + 4)
        assert.ok(shard < LOW_SHARDS && seed === Math.fround(seeds[shard]) && visible === 1)
        assert.ok(Math.abs(x) < aspect / 2 && y > -0.3 && y < 0.5)
      })
    }
    assert.ok(longest >= 4, `aspect ${aspect}`)
  }
  const quads = arcQuads()
  assert.equal(quads.length, STRIKE_COUNT * (CHAIN - 1) * 18)
  for (let i = 0; i < quads.length; i += 3) assert.ok(quads[i] % CHAIN < CHAIN - 1, 'no arc joins two chains')
})
