import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { createStructure } from '../src/audio/music/structure.ts'
import { createFlight, FLIGHT, ROUTE, updateFlight } from '../src/scenes/starsector/flight.ts'
import { createSighting, SIGHTING, updateSighting } from '../src/scenes/starsector/sightings.ts'

const base = createMusicFeatureStore().reader.read()
const raw = (k: number) => (0.18 * k) / (1 - k)
type Options = { level?: number; reduced?: boolean; gain?: number }
function player(hz = 30) {
  const s = createFlight()
  let frame = 0
  function play(seconds: number, { level = 0.1, reduced = false, gain = 1 }: Options = {}, each?: (now: number) => void) {
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      const now = ++frame / hz, e = raw(level)
      const v: MusicFeaturesV1 = {
        ...base, status: 'active', updatedAtSeconds: now, frame, session: 1,
        energy: { ...base.energy, overall: level ? 0.05 : 0, six: { subBass: 0, bass: e, lowMids: e, highMids: e, presence: 0, air: 0 } },
      }
      updateFlight(s, v, now, 1 / hz, gain, reduced, { x: 0, y: 0 })
      each?.(now)
    }
  }
  return { s, play }
}

// Four quiet laps of the route, and every sight on the way.
function fourLaps() {
  const { s, play } = player()
  const seen: { place: string; visit: number; start: number; end: number }[] = []
  let last = -1, age = 0
  play(4 * ROUTE.length * FLIGHT.passage, {}, now => {
    const { place, visit } = s.sighting
    if (place >= 0) {
      assert.equal(place, s.region)
      if (last < 0) seen.push({ place: ROUTE[place], visit, start: now, end: now })
      // Vesper's star stays lit, so it ends when it has settled.
      if (s.sighting.age > age) {
        assert.ok(s.routeTime <= FLIGHT.passage - FLIGHT.dissolve + 0.1, 'over before the next place dissolves in')
        seen.at(-1)!.end = now
      }
    }
    last = place
    age = s.sighting.age
  })
  return seen
}

test('quiet flights show a far-off sight now and then, once a visit and well clear of the next place', () => {
  const seen = fourLaps()
  assert.deepEqual(seen.slice(0, 3).map(x => x.place), ['Aurelia', 'The Abyss', 'Vesper'])
  assert.deepEqual(new Set(seen.map(x => x.place)), new Set(['Aurelia', 'Vesper', 'Glacialis', 'The Abyss']), 'each place but the Shell has its own')
  assert.ok(seen.length < 13, `some visits have none (${seen.length} of 16 that may)`)
  assert.equal(new Set(seen.map(x => x.visit)).size, seen.length)
  assert.ok(seen.every(x => x.end - x.start > 10 && x.end - x.start < 17))
  assert.ok(seen.slice(1).every((x, i) => x.start - seen[i].end >= SIGHTING.apart))
})

// The golden ratio nearly repeats every five visits, which once left Vesper waiting four laps.
test('each place shows its own sight before any place repeats', () => {
  assert.deepEqual(new Set(fourLaps().slice(0, 4).map(x => x.place)), new Set(['Aurelia', 'Vesper', 'Glacialis', 'The Abyss']))
})

test('the Shell never has a sight however long the calm, and the next place still can', () => {
  const shell = ROUTE.indexOf('The Shell')
  const moment = { place: shell, routeTime: 40, leaving: 84, steady: true, rush: 0, structure: createStructure() }
  // Every visit number, so neither the spread nor the wait is what holds it back.
  for (let visit = 0; visit < 30; visit++) {
    const s = createSighting()
    s.visit = visit
    for (let i = 0; i < 30 * 120; i++) {
      updateSighting(s, moment, 1 / 30)
      assert.equal(s.place, -1, `visit ${visit}`)
    }
    assert.equal(s.seen, -1, 'and it uses up no turn')
    assert.ok(s.calm > 119 && s.since > SIGHTING.apart)
  }
  // In flight: a whole calm visit, then on to Aurelia.
  const { s, play } = player()
  s.region = shell
  s.sighting.visit = 9 // visit 10 may have one
  play(FLIGHT.passage - 1, {}, () => assert.equal(s.sighting.place, -1))
  assert.equal(s.region, shell)
  let next = -1
  play(FLIGHT.passage - 5, {}, () => { if (next < 0) next = s.sighting.place })
  assert.deepEqual([s.region, next], [0, 0], 'Aurelia has one on the next visit')
})

test('only calm music starts one, and it then plays on through whatever follows', () => {
  const structure = createStructure()
  const moment = { place: 0, routeTime: 40, leaving: 84, steady: true, rush: 0, structure }
  const starts = (change: object, song: object = {}) => {
    const s = createSighting()
    for (let i = 0; i < 60 * 10; i++) updateSighting(s, { ...moment, structure: { ...structure, ...song }, ...change }, 1 / 60)
    return s.place >= 0
  }
  assert.ok(starts({}))
  assert.ok(!starts({ steady: false }), 'silence, a charge or a jump')
  assert.ok(!starts({ rush: 0.4 }), 'rocks rushing past')
  assert.ok(!starts({}, { section: 0.8 }), 'a loud section')
  assert.ok(!starts({}, { build: 0.5 }), 'a build-up')
  assert.ok(!starts({}, { drop: 0.5 }), 'a drop')
  assert.ok(!starts({ routeTime: 75 }), 'too late in the visit')
  const s = createSighting()
  for (let i = 0; i < 60 * 5; i++) updateSighting(s, moment, 1 / 60)
  assert.equal(s.place, 0)
  for (let i = 0; i < 60 * 5; i++) updateSighting(s, { ...moment, steady: false, rush: 1, structure: { ...structure, section: 1, drop: 1 } }, 1 / 60)
  assert.ok(s.place === 0 && s.age > 5)
  updateSighting(s, { ...moment, place: 1 }, 1 / 60)
  assert.deepEqual([s.place, s.since], [-1, 0], 'a jump leaves it behind')
})

test('silence, Reactivity at 0 and reduced motion show nothing', () => {
  for (const options of [{ level: 0 }, { gain: 0 }, { reduced: true }]) {
    const { s, play } = player()
    play(FLIGHT.passage, options, () => assert.equal(s.sighting.place, -1))
  }
  const { s, play } = player()
  for (let i = 0; i < 40 && s.sighting.place < 0; i++) play(1)
  assert.equal(s.sighting.place, 0)
  play(1 / 30, { reduced: true })
  assert.equal(s.sighting.place, -1, 'turning reduced motion on clears it')
})

test('the new star in Vesper stays until the ship moves on, and the others end by themselves', () => {
  const moment = { place: 0, routeTime: 40, leaving: 84, steady: true, rush: 0, structure: createStructure() }
  for (const place of [0, 1, 2, 3]) {
    const s = createSighting()
    for (let i = 0; i < 60 * 40; i++) updateSighting(s, { ...moment, place }, 1 / 60)
    assert.equal(s.place, place === 1 ? 1 : -1, ROUTE[place])
    const settled = s.age
    updateSighting(s, { ...moment, place }, 1 / 60)
    assert.equal(s.age, settled, 'nothing moves any more')
    assert.ok(s.since > 15, 'the wait for the next one is already running')
    updateSighting(s, { ...moment, place: (place + 1) % ROUTE.length }, 1 / 60)
    assert.equal(s.place, -1, 'the next place starts without it')
  }
})
