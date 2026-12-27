import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { BREATH_SECONDS, CAR_LENGTH, MAX_GROUPS, TRAINS, breath, playLevel, restLevel, trainAt } from '../src/scenes/neon-city/idle.ts'
import { createPath, PATH_STEPS } from '../src/scenes/neon-city/dragonPath.ts'
import { FLIGHT_SECONDS, NAP_SECONDS, flightMoment, travelled } from '../src/scenes/neon-city/flight.ts'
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

// A model file's description and its triangles' corners, in metres.
function glb(name: string) {
  const bytes = readFileSync(`public/models/nocturne-city/${name}.glb`), length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length).toString()), data = bytes.subarray(28 + length)
  const corners = (part: string) => {
    const node = json.nodes.find((n: { name: string }) => n.name === part), { attributes, indices } = json.meshes[node.mesh].primitives[0], at = json.accessors[attributes.POSITION], ix = json.accessors[indices]
    const view = json.bufferViews[at.bufferView], order = json.bufferViews[ix.bufferView], float = at.componentType === 5126, stride = view.byteStride ?? (float ? 12 : 6), start = (view.byteOffset ?? 0) + (at.byteOffset ?? 0)
    return Array.from({ length: ix.count }, (_, i) => {
      const v = ix.componentType === 5123 ? data.readUInt16LE(order.byteOffset + i * 2) : data.readUInt32LE(order.byteOffset + i * 4)
      return [0, 1, 2].map(k => float ? data.readFloatLE(start + v * stride + k * 4) : data.readUInt16LE(start + v * stride + k * 2) / 65535 * node.scale[k] + node.translation[k])
    })
  }
  return { json, bytes: bytes.length, corners }
}

test('Neon City dragon: its route starts and ends in the sign and clears every building', () => {
  const { json, bytes } = glb('dragon'), { coil, length } = json.meshes[0].extras, path = createPath(coil), city = glb('city')
  assert.ok(bytes < 1.6e6 && length > 150 && json.meshes.length === 2, `${bytes} bytes`)
  assert.ok(path.data.every(Number.isFinite) && path.at(path.total).distanceTo(path.at(path.coiled)) < 1.5)
  // The body is 2 m thick each way and sways 2.1 m to the side. Distances are to each triangle's box, so never too long.
  const walls = ['facades', 'trim'].flatMap(part => { const c = city.corners(part); return Array.from({ length: c.length / 3 }, (_, i) => [0, 1, 2].map(k => { const v = [c[i * 3][k], c[i * 3 + 1][k], c[i * 3 + 2][k]]; return [Math.min(...v), Math.max(...v)] })) })
  let nearest = Infinity, open = 0
  for (let i = 0; i < PATH_STEPS; i += 8) {
    if (path.open[i] < .99) continue
    open++; const p = path.points[i].toArray()
    for (const box of walls) nearest = Math.min(nearest, Math.hypot(...box.map(([low, high], k) => Math.max(low - p[k], 0, p[k] - high))))
  }
  assert.ok(open > 100 && nearest > 5, `${nearest} m`)
})

test('Neon City dragon: the flight runs forwards without a jump, and it sleeps before and after', () => {
  let last = 0
  for (let i = 0; i <= FLIGHT_SECONDS * 60; i++) { const now = travelled(i / 60); assert.ok(now >= last - 1e-9 && now - last < .0035, `${i / 60} s: ${now - last}`); last = now }
  assert.deepEqual([travelled(-1), travelled(NaN), travelled(FLIGHT_SECONDS), travelled(Infinity)], [0, 0, 1, 1])
  const asleep = flightMoment(Infinity, 0)
  assert.deepEqual([asleep.flying, asleep.sign, asleep.asleep, asleep.cast, asleep.alarm, asleep.sparks], [false, 1, 1, 0, 0, -1])
  const out = flightMoment(4, 0); assert.ok(out.flying && out.sign < .1 && out.asleep === 0 && out.cast === 1 && out.grown === 1)
  assert.equal(flightMoment(Infinity, .8).alarm, 1); assert.equal(flightMoment(FLIGHT_SECONDS + 1, .8).alarm, 0); assert.equal(flightMoment(4, .8).alarm, 0)
})

test('Neon City dragon: drops wake it, but rarely, a song without drops still gets it, and it always comes home', () => {
  // Quiet, then a riser or nothing, then the bass. `since` is how long ago it last took off.
  const song = (quiet: number, riser: boolean, since = Infinity) => {
    const q = player(); q.run(quiet, .05, { low: .5, high: .25 })
    if (riser) for (let i = 0; i < 360; i++) q.step(.05 + .08 * i / 360, i % 15 ? [] : ['high'])
    q.step(0)
    for (let i = 0; i < 120 && !q.music.drops; i++) { q.music.flight = since; q.step(.7, i % 30 ? [] : ['low']) }
    assert.equal(q.music.drops, 1); return q
  }
  assert.equal(song(12, false).music.flight, Infinity, 'the beat coming in'); assert.ok(song(12, true).music.flight < .1); assert.ok(song(25, false).music.flight < .1)
  assert.ok(NAP_SECONDS >= 60)
  for (const [since, leaves] of [[5, false], [FLIGHT_SECONDS + NAP_SECONDS - .5, false], [FLIGHT_SECONDS + NAP_SECONDS + .5, true]] as const)
    assert.equal(song(25, false, since).music.flight < .1, leaves, `${since} s after take-off`)
  const steady = player(); steady.run(95, .5, { low: .5 }); assert.deepEqual([steady.music.drops, steady.music.flight], [0, Infinity])
  steady.run(10, .5, { low: .5 }); assert.ok(steady.music.drops === 0 && steady.music.flight < 10); steady.run(80, .5, { low: .5 }); assert.ok(steady.music.flight > 80)
  // While it rests, a build-up doesn't stir it.
  const resting = flightMoment(FLIGHT_SECONDS + 10, 1); assert.deepEqual([resting.asleep, resting.alarm], [1, 0])
  const p = song(25, false); p.run(5, .7, { low: .5 }); assert.ok(p.music.flight > 4.9)
  // The music stops half way: the clock runs on until it is back.
  for (let i = 0; i < 400; i++) p.step(0, [], { fresh: false })
  assert.ok(p.music.flight > FLIGHT_SECONDS && !flightMoment(p.music.flight, p.music.build).flying)
  const still = player(1, true); still.run(13, .05, { low: .5 }); still.run(4, .7, { low: .5 }); assert.equal(still.music.flight, Infinity)
})
