import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { BREATH_SECONDS, CAR_LENGTH, MAX_GROUPS, TRAINS, breath, playLevel, restLevel, trainAt } from '../src/scenes/neon-city/idle.ts'
import { RAIN_COUNT, rainStreaks } from '../src/scenes/neon-city/rain.ts'
import { EYE_HEIGHT, LEAN, followMouse, leanFrom, viewFor } from '../src/scenes/neon-city/view.ts'
import { ADS, PACE, adMoment, createCityMusic, glowOf, updateCityMusic } from '../src/scenes/neon-city/music.ts'
import { createMusicFeatureStore, type OnsetBand, type OnsetEvent } from '../src/audio/musicFeatures.ts'
import { createStructure } from '../src/audio/music/structure.ts'

// The model file's description, read straight from its first chunk.
const file = readFileSync('public/models/nocturne-city/city.glb')
const model = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString()) as { nodes: { name: string, mesh?: number }[], meshes: { extras?: { groups?: string[] }, primitives: { attributes: Record<string, number> }[] }[] }
const groups = (name: string) => { const node = model.nodes.find(n => n.name === name)!; return (model.meshes[node.mesh!].extras ?? (node as { extras?: { groups?: string[] } }).extras)?.groups ?? [] }

test('Neon City: the approved frame is kept at 16:9 and nearby shapes', () => {
  for (const aspect of [16 / 9, 1.6]) { const v = viewFor(aspect); assert.deepEqual([v.yaw, v.pitch], [0, 8]); assert.ok(Math.abs(v.fov - 51.5) < .1) }
})

test('Neon City: a tall screen turns towards the dragon and opens the lens', () => {
  const v = viewFor(390 / 844); assert.ok(v.yaw > 8 && v.fov > 70)
})

test('Neon City: the lens never passes 98 degrees across and changes smoothly with the window', () => {
  let last = viewFor(.4)
  for (let aspect = .4; aspect < 5; aspect += .01) {
    const v = viewFor(aspect), across = 2 * Math.atan(Math.tan(v.fov * Math.PI / 360) * aspect) * 180 / Math.PI
    assert.ok(across < 98.01); assert.ok(Math.abs(v.fov - last.fov) < 1 && Math.abs(v.yaw - last.yaw) < 1); last = v
  }
  for (const bad of [0, NaN, Infinity, -1]) assert.deepEqual(viewFor(bad), viewFor(16 / 9))
})

test('Neon City: the model has every part, stays small, and the shader knows all its light groups', () => {
  for (const name of ['facades', 'trim', 'props', 'neon', 'dragon', 'shell', 'screens', 'trains']) assert.ok(model.nodes.some(n => n.name === name), name)
  assert.ok(file.length < 1.5e6)
  for (const name of ['neon', 'dragon', 'shell']) {
    const names = groups(name); assert.ok(names.length > 0 && names.length <= MAX_GROUPS)
    for (const n of names) { assert.match(n, /^(LAIN\d|LAINF|STRIP\d|HALO\d|BIDU|RING|TWK|FRAME|DRAGON|ZZZ)$/); assert.ok(restLevel(n) > .4 && restLevel(n) <= 1) }
  }
})

test('Neon City: the dragon breathes slowly around its resting glow', () => {
  for (const [at, level] of [[0, 1], [.25, 1.2], [.75, .8], [1, 1]]) assert.ok(Math.abs(breath(BREATH_SECONDS * at) - level) < 1e-6)
})

test('Neon City: trains cross their whole track and jump back only at its ends', () => {
  for (const line of [0, 1] as const) {
    const { cars, length, speed } = TRAINS[line], train = cars * CAR_LENGTH, step = Math.abs(speed) * .05
    const metresShown = (rear: number) => Math.min(length, rear + train) - Math.max(0, rear)
    let shown = 0, hidden = 0, last = trainAt(line, 0)
    for (let t = .05; t < 120; t += .05) {
      const rear = trainAt(line, t)
      if (Math.abs(rear - last) > step + 1e-6) assert.ok(metresShown(rear) <= step + 1e-6 && metresShown(last) <= step + 1e-6)
      if (metresShown(rear) > 0) shown++; else hidden++
      last = rear
    }
    assert.ok(shown > 0 && hidden > 0)
  }
})

test('Neon City: rain falls the same way every time and spreads over the view', () => {
  const a = rainStreaks(RAIN_COUNT.standard), across = Array.from({ length: a.length / 4 }, (_, i) => a[i * 4])
  assert.deepEqual(a, rainStreaks(RAIN_COUNT.standard)); assert.equal(a.length, RAIN_COUNT.standard * 4); assert.ok(a.every(Number.isFinite))
  assert.ok(Math.min(...across) < -.9 && Math.max(...across) > .9)
})

// A pretend song: levels and hits go through the real feature store, one frame at a time.
function player(reactivity = 1, reduced = false) {
  const store = createMusicFeatureStore(), music = createCityMusic(), events: OnsetEvent[] = []
  let now = 100, sequence = 0
  return {
    music, set reactivity(v: number) { reactivity = v },
    step(level = 0, hits: OnsetBand[] = [], { fresh = true, delta = 1 / 60, strength = .5 } = {}) {
      now += delta
      for (const band of hits) events.push({ session: 1, sequence: ++sequence, band, timeSeconds: now, emittedAtSeconds: now, strength })
      while (events.length > 32) events.shift()
      if (fresh) store.publish({ session: 1, updatedAtSeconds: now, status: 'active', sampleRate: 48000, fftSize: 2048, sequence, events: [...events],
        energy: { low: level, mid: level, high: level, overall: level, six: { subBass: level, bass: level, lowMids: level * .6, highMids: level * .5, presence: level * .4, air: level * .3 } },
        context: { intensity: level, brightness: 0, brightnessValid: false, activity: level }, song: createStructure() })
      updateCityMusic(music, store.reader.read(), now, delta, reactivity, reduced)
      return music
    },
    run(seconds: number, level: number, every: Partial<Record<OnsetBand, number>> = {}) {
      const due: Partial<Record<OnsetBand, number>> = {}
      for (let t = 0; t < seconds; t += 1 / 60) {
        const hits = (Object.keys(every) as OnsetBand[]).filter(band => t >= (due[band] ?? 0))
        for (const band of hits) due[band] = (due[band] ?? 0) + every[band]!
        this.step(level, hits)
      }
      return music
    },
  }
}

test('Neon City music: each sound moves only its own lights', () => {
  const kick = player(), snare = player(), hat = player()
  for (const p of [kick, snare, hat]) p.step(.2) // hits from before the page opened are ignored
  kick.step(.2, ['low']); snare.step(.2, ['mid']); hat.step(.2, ['high'])
  for (const p of [kick, snare, hat]) { p.step(.2); p.step(.2) }
  assert.ok(kick.music.kick > .5 && !kick.music.snare && !kick.music.hat && !kick.music.swaps)
  assert.ok(snare.music.snare > .5 && !snare.music.kick && !snare.music.hat && snare.music.swaps === 1)
  assert.ok(hat.music.hat > .5 && !hat.music.kick && !hat.music.snare && hat.music.ringStep > 0)
})

test('Neon City music: a hit rises within three frames and fades', () => {
  assert.equal(glowOf(-1, .16), 0); assert.equal(glowOf(Infinity, .16), 0); assert.ok(glowOf(.034, .16) > .9)
  let last = 2; for (let age = .04; age < 2; age += .01) { const v = glowOf(age, .16); assert.ok(v <= last); last = v }
  assert.ok(last < 1e-3)
})

test('Neon City music: snares change one board at a time and no ad shows twice', () => {
  const p = player(); let last = -1, swaps = 0
  for (let i = 0; i < 1200; i++) {
    p.step(.2, i % 8 === 0 ? ['mid'] : []) // a roll, 7.5 a second
    const shown = p.music.boards.map(b => b.ad); assert.equal(new Set([...shown, ...p.music.waiting]).size, ADS.length)
    if (p.music.swaps !== swaps) {
      const board = p.music.boards.findIndex(b => b.age === 0); assert.notEqual(board, last); last = board; swaps = p.music.swaps
    }
  }
  assert.ok(swaps > 20 && swaps <= 20 / PACE.swapEvery + 1)
})

test('Neon City music: soft melody notes between snares leave the boards alone', () => {
  const p = player(); p.step(.2)
  for (let i = 0; i < 600; i++) p.step(.2, i % 15 === 0 ? ['mid'] : [], { strength: i % 60 === 0 ? .2 : .06 })
  assert.equal(p.music.snares, 10); assert.equal(p.music.swaps, 10)
})

test('Neon City music: rushed kicks shine less than spaced ones', () => {
  const p = player(); p.step(.2); p.step(.2, ['low']); p.run(1, .2); p.step(.2, ['low']); const full = p.music.kickPowers[0]
  for (let i = 0; i < 6; i++) p.step(.2); p.step(.2, ['low']); assert.ok(p.music.kickPowers[0] < full * .6)
})

test('Neon City music: a build climbs, the drop rolls out once, and the build lets go', () => {
  const p = player(); p.run(14, .05, { low: .5, high: .25 }); assert.equal(p.music.drops, 0)
  for (let i = 0; i < 360; i++) p.step(.05 + .08 * i / 360, i % 15 ? [] : ['high'])
  const climbed = p.music.climb; assert.ok(climbed > .3, `climb ${climbed}`)
  p.step(0); for (let i = 0; i < 90 && !p.music.drops; i++) p.step(.7, i % 30 ? [] : ['low'])
  assert.equal(p.music.drops, 1); assert.ok(p.music.rollAge < 2); p.run(1, .7, { low: .5 }); assert.ok(p.music.climb < .05)
  p.run(6, .7, { low: .5 }); assert.equal(p.music.drops, 1)
})

test('Neon City music: silence, a stopped source and Reactivity 0 return the city to rest', () => {
  for (const stop of ['silence', 'stale', 'off'] as const) {
    const p = player(); p.run(6, .4, { low: .5, mid: 1, high: .25 }); assert.ok(p.music.playing > .9)
    if (stop === 'off') p.reactivity = 0
    for (let i = 0; i < 900; i++) p.step(stop === 'off' ? .4 : 0, stop === 'off' && i % 30 === 0 ? ['low', 'mid', 'high'] : [], { fresh: stop !== 'stale' })
    const m = p.music; assert.ok(m.playing < 1e-3 && m.build < 1e-3 && m.drop < 1e-3 && m.kick < 1e-3 && m.hat < 1e-3 && m.section < 1e-2, `${stop} ${JSON.stringify([m.playing, m.build, m.drop, m.section])}`)
    assert.ok(m.melody.every(v => v < 1e-3))
  }
})

test('Neon City music: reduced motion takes no hits, swaps, climbs or rolls', () => {
  const p = player(1, true), m = p.music; p.run(12, .05, { low: .5, mid: 1, high: .25 }); p.run(4, .7, { low: .5, mid: 1 })
  assert.deepEqual([m.kicks, m.snares, m.hats, m.swaps, m.drops, m.build, m.playing, m.comet], [0, 0, 0, 0, 0, 0, 0, 0])
  assert.deepEqual(adMoment(m, 2.1), adMoment(createCityMusic(), 2.1))
})

test('Neon City music: Reactivity scales the light, and bad input stays in range', () => {
  const soft = player(.4), full = player(1)
  for (const p of [soft, full]) { p.step(.2); p.step(.2, ['low']); p.step(.2); p.step(.2) }
  assert.ok(soft.music.kick < full.music.kick * .5)
  const p = player(); p.step(NaN, ['low', 'mid', 'high'], { strength: NaN }); p.step(9, [], { delta: NaN }); p.step(9, [], { delta: 50 })
  const m = p.music; for (const v of [m.kick, m.snare, m.hat, m.playing, m.build, m.section, m.drop, m.ringStep, ...m.melody]) assert.ok(Number.isFinite(v) && v >= 0)
  assert.ok(m.melody.every(v => v <= 1))
})

test('Neon City music: a paused clock changes nothing', () => {
  const p = player(); p.run(3, .3, { low: .5, mid: 1 }); const before = JSON.stringify(p.music); p.step(.9, ['low', 'mid', 'high'], { delta: 0 }); assert.equal(JSON.stringify(p.music), before)
})

test('Neon City music: lights wait darker than at rest, so hits stand out', () => {
  for (const n of groups('neon')) assert.ok(playLevel(n) <= restLevel(n))
})

test('Neon City ads: a drop bursts, leaps to the other planet and settles, and the road never runs back', () => {
  const { music: m } = player(), at = (age: number, drops: number) => { Object.assign(m, { rollAge: age, rollPower: 1, drops }); return adMoment(m, 40) }
  assert.deepEqual([adMoment(createCityMusic(), 40).hot, adMoment(createCityMusic(), 40).jump, adMoment(createCityMusic(), 40).held, adMoment(createCityMusic(), 40).vesper], [0, 0, 0, false])
  assert.deepEqual([at(0, 1).hot, at(0, 1).jump, at(0, 1).vesper], [0, 0, false])
  assert.ok(at(.5, 1).hot > .95 && at(.55, 1).jump > .95 && at(1, 1).held > .95)
  assert.deepEqual([at(.7, 1).vesper, at(.3, 2).vesper, at(.7, 2).vesper, at(30, 3).vesper], [true, true, false, true])
  const late = at(12, 1); assert.ok(late.hot < .001 && late.held === 0 && late.jump < .001)
  const p = player(); let last = adMoment(p.music, 0), seconds = 0
  for (let i = 0; i < 1500; i++) { p.step(i < 700 ? .05 : .7, i % 30 ? [] : ['low']); seconds += 1 / 60; const now = adMoment(p.music, seconds); assert.ok(now.road > last.road && now.aurora > last.aurora && now.stars > last.stars); last = now }
})

test("Neon City ads: the TV waits on its colour bars and changes channel calmly on snares", () => {
  const p = player(); assert.equal(adMoment(p.music, 0).channel % 3, 2); p.step(.2)
  let last = p.music.channel, frames = 99
  for (let i = 0; i < 1200; i++) { p.step(.2, i % 8 === 0 ? ['mid'] : []); frames++; if (p.music.channel !== last) { assert.equal(p.music.channel, last + 1); assert.ok(frames / 60 >= PACE.channelEvery - .001); last = p.music.channel; frames = 0 } }
  assert.ok(last > 20)
})

test('Neon City mouse: near things slide against far ones, within bounds, and the view comes back to the centre', () => {
  // Degrees right of the picture's middle, for something straight ahead at this distance.
  const shift = (x: number, away: number) => { const c = leanFrom(viewFor(16 / 9), { x, y: 0 }); return (Math.atan2(-c.x, away) + c.turn) * 180 / Math.PI }
  assert.ok(shift(1, 22) < -1.5 && shift(1, 160) > .5 && Math.abs(shift(1, LEAN.facing)) < 1e-9 && Math.abs(shift(-1, 22) + shift(1, 22)) < 1e-9)
  for (const aspect of [16 / 9, 390 / 844]) {
    const view = viewFor(aspect), rest = leanFrom(view, { x: 0, y: 0 }), side = leanFrom(view, { x: 1, y: 1 })
    assert.deepEqual([rest.x, rest.y, rest.z].map(Math.abs), [0, EYE_HEIGHT, 0]); assert.ok(Math.abs(rest.pitch - view.pitch * Math.PI / 180) < 1e-9 && Math.abs(rest.turn + view.yaw * Math.PI / 180) < 1e-9)
    assert.ok(Math.abs(Math.hypot(side.x, side.z) - LEAN.across) < 1e-9 && side.pitch < rest.pitch)
  }
  // The same easing at any frame rate, and nothing past the edge of the window.
  const after = (fps: number) => { const lean = { x: 0, y: 0 }; for (let i = 0; i < fps / 2; i++) followMouse(lean, { x: 5, y: -5 }, 1 / fps); return lean }
  assert.ok(Math.abs(after(30).x - after(120).x) < 1e-9 && after(60).x < 1 && after(60).y > -1)
  const lean = { x: 1, y: -1 }; followMouse(lean, { x: NaN, y: NaN }, NaN); assert.deepEqual(lean, { x: 1, y: -1 })
  for (let i = 0; i < 300; i++) followMouse(lean, { x: 0, y: 0 }, 1 / 60)
  assert.ok(Math.abs(lean.x) < 1e-6 && Math.abs(lean.y) < 1e-6)
})
