import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { createPerformance, perform } from '../src/scenes/dead-air/waxMotion.ts'
import { alphabet } from '../src/scenes/dead-air/lettering.ts'
import { calmShows, createSignal, drawn, loudShows, pressTelevision, programmes, shaded, TIMES, tubeState, updateSignal } from '../src/scenes/dead-air/signal.ts'
import { createMusicAnalysis } from '../src/audio/music/analysis.ts'
import type { MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { eyeRest, moveEye, paneFor, rendered, screenArea, screenBox, shapeFor, sideEye } from '../src/scenes/dead-air/frame.ts'

const aspects = [390 / 844, .5, 820 / 1180, .84, .86, 1, 4 / 3, 1.6, 16 / 9, 844 / 390, 21 / 9, 32 / 9]

test('Dead Air: every window shape keeps its proportions, stays inside the render and shows the whole set', () => {
  for (const aspect of aspects) {
    const p = paneFor(aspect), r = rendered[shapeFor(aspect)]
    assert.ok(Math.abs((p.right - p.left) / (p.top - p.bottom) - aspect) < 1e-9, `${aspect}`)
    assert.ok(p.left > r.left && p.right < r.right && p.bottom > r.bottom && p.top < r.top, `outside at ${aspect}`)
    assert.ok(p.right > .56, `set cut off at the sides at ${aspect}`)
    assert.ok(p.top > 1.15 && p.bottom < .21, `set cut off above or below at ${aspect}`)
  }
})

test('Dead Air: the eye stays between the side renders, moves smoothly and rests with reduced motion', () => {
  for (const hz of [30, 60, 144]) for (const aspect of [.46, 16 / 9]) {
    const eye = { ...eyeRest }
    let last = { ...eye }
    for (let i = 0; i < 90 * hz; i++) {
      const t = i / hz, flip = Math.floor(t / 3) % 2 ? 1 : -1
      moveEye(eye, { x: flip, y: -flip }, t, 1 / hz, aspect, false)
      assert.ok(Math.abs(eye.x) < sideEye && Math.abs(eye.y - eyeRest.y) < .1 && eye.z > 4 && eye.z <= eyeRest.z + 1e-9)
      assert.ok(Math.abs(eye.x - last.x) * hz < 1.4, 'the view jumped')
      last = { ...eye }
    }
    moveEye(eye, { x: 1, y: 1 }, 50, 1 / hz, aspect, true)
    assert.deepEqual(eye, { ...eyeRest })
  }
})

test('Dead Air: the button covers the glass', () => {
  for (const aspect of aspects) {
    const b = screenBox(aspect)
    assert.ok(b.left > 0 && b.top > 0 && b.left + b.width < 1 && b.top + b.height < 1)
    assert.ok(Math.abs(b.left + b.width / 2 - .5) < 1e-9)
    assert.ok(Math.abs(b.width * aspect / b.height - screenArea.width / screenArea.height) < 1e-9)
  }
})

// Readings as the shared analysis publishes them, with hits placed by hand.
function player() {
  const s = createSignal(), six = { subBass: 0, bass: 0, lowMids: 0, highMids: 0, presence: 0, air: 0 }
  const view = { session: 1, sequence: 1, status: 'active', updatedAtSeconds: 0, events: [], energy: { low: 0, mid: 0, high: 0, overall: 0, six }, context: { intensity: 0, brightness: 0, brightnessValid: true, activity: 0 } } as unknown as MusicFeaturesV1
  const at = view as unknown as { updatedAtSeconds: number, sequence: number, events: unknown[] }
  let now = 0
  return {
    s, view, get now() { return now },
    run(seconds: number, level: number, bpm: number, each?: () => void, gain = 1, reduced = false) {
      for (let i = 0; i < seconds * 60; i++) {
        const before = Math.floor(now * bpm / 60)
        now += 1 / 60
        at.updatedAtSeconds = now
        at.events = []
        Object.assign(six, { subBass: level, bass: level, lowMids: level * .6, highMids: level * .6, presence: level * .4, air: level * .4 })
        at.sequence++
        if (level && Math.floor(now * bpm / 60) > before) at.events = [{ session: 1, sequence: at.sequence, band: 'low', timeSeconds: now, emittedAtSeconds: now, strength: .5 }]
        updateSignal(s, view, now, 1 / 60, gain, reduced)
        each?.()
      }
    },
  }
}

test('Dead Air: silence is static, a song tunes the set in, and the end switches it off', () => {
  const p = player(), phases = new Set<string>()
  p.run(3, 0, 120)
  assert.deepEqual([p.s.phase, p.s.channel, tubeState(p.s).snow], ['static', 'static', 1])
  assert.equal(tubeState(p.s).warm, 1)
  p.run(TIMES.tune + 1, .4, 120)
  assert.equal(p.s.phase, 'on')
  assert.ok(tubeState(p.s).snow < .05 && tubeState(p.s).roll === 0)
  // A breath inside a song is not the end of it.
  p.run(1, 0, 120)
  assert.equal(p.s.phase, 'on')
  p.run(TIMES.silent + TIMES.off + .5, 0, 120, () => phases.add(p.s.phase))
  assert.ok(phases.has('off'))
  assert.deepEqual([p.s.phase, p.s.channel, tubeState(p.s).off], ['static', 'static', 0])
  assert.ok(p.s.kick < .01 && p.s.bass < .01)
})

test('Dead Air: programmes change with the song, on a bass hit, without repeating or flickering', () => {
  const p = player(), changes: number[] = [], shown = new Set<string>()
  let last = '', changedOnBeat = 0
  p.run(120, .5, 124, () => {
    if (p.s.channel === last) return
    if (last && last !== 'static') { changes.push(p.now); changedOnBeat += +(p.s.kick > .3) }
    last = p.s.channel
    shown.add(last)
  })
  assert.ok(changes.length >= 4 && shown.size >= 4, `${changes.length} changes, ${[...shown]}`)
  assert.equal(changedOnBeat, changes.length)
  changes.slice(1).forEach((t, i) => assert.ok(t - changes[i] >= TIMES.settle && t - changes[i] <= TIMES.longest + .1))
})

test('Dead Air: the room light pulses fewer than three times a second whatever the tempo', () => {
  for (const bpm of [90, 128, 174, 300, 600]) {
    const p = player(), rises: number[] = []
    let last = 0
    p.run(12, .6, bpm, () => { if (p.s.pulse > last) rises.push(p.now); last = p.s.pulse })
    for (let i = 3; i < rises.length; i++) assert.ok(rises[i] - rises[i - 3] > 1, `${bpm}`)
    assert.ok(rises.length > 10)
  }
})

test('Dead Air: a drop throws the picture into the room, once in a while, and it always returns', () => {
  const music = createMusicAnalysis(), bins = new Float32Array(1024), s = createSignal(), spills: number[] = []
  let last = 0, built = 0, quickest = Infinity, changed = 0, channel = ''
  for (let i = 1; i < 60 * 60; i++) {
    const now = i / 60, loud = (now > 14 && now < 26) || (now > 34 && now < 50) || now > 53, rise = now > 28 && now < 34 ? (now - 28) / 6 : 0
    bins.fill(-Infinity)
    bins[4] = loud ? -12 - 5 * (now * 2 % 1) : -36
    bins[43] = loud ? -24 : -36 + 16 * rise
    bins[341] = loud ? -30 : -46 + 26 * rise
    music.update(bins, 48000, 2048, now * 1000, true)
    updateSignal(s, music.reader.read(), now, 1 / 60, 1, false)
    if (s.spill > 0 && last === 0) { spills.push(now); assert.ok((loudShows as readonly string[]).includes(s.channel), s.channel) }
    last = s.spill
    built = Math.max(built, s.strain)
    if (s.channel !== channel) { if (channel) quickest = Math.min(quickest, now - changed); channel = s.channel; changed = now }
    for (const v of [s.kick, s.snare, s.hat, s.bass, s.mid, s.high, s.level, s.build, s.energy, s.drop, s.spill, s.pulse, ...s.bands]) assert.ok(v >= 0 && v <= 1)
  }
  assert.ok(spills.length >= 2 && spills[0] > 14 && spills[0] < 16, `${spills}`)
  spills.slice(1).forEach((t, i) => assert.ok(t - spills[i] >= TIMES.spillEvery))
  assert.equal(s.spill, 0)
  assert.ok(built > .25, `strain ${built}`)
  assert.ok(quickest > .5, `changed after ${quickest}`)
})

test('Dead Air: reduced motion and zero reactivity leave a still set that can be changed by hand', () => {
  for (const [gain, reduced] of [[1, true], [0, false]] as const) {
    const p = player()
    p.run(20, .6, 128, () => assert.deepEqual([p.s.phase, p.s.channel, p.s.kick, p.s.bass, p.s.pulse, p.s.spill, p.s.build], ['static', 'static', 0, 0, 0, 0, 0]), gain, reduced)
    const seen = programmes.map(() => { pressTelevision(p.s); p.run(1, .6, 128, undefined, gain, reduced); return p.s.channel })
    assert.deepEqual(seen, [...programmes])
    pressTelevision(p.s)
    assert.equal(p.s.channel, 'static')
  }
  // While music plays, static is skipped.
  const p = player()
  p.run(4, .6, 128)
  for (let i = 0; i < 7; i++) { pressTelevision(p.s); assert.notEqual(p.s.channel, 'static') }
})

test('Dead Air: every programme can be reached by hand and by the music', () => {
  assert.deepEqual([...drawn, ...shaded].sort(), [...programmes].sort())
  assert.equal(new Set(programmes).size, programmes.length)
  for (const p of programmes) assert.ok(loudShows.includes(p) || calmShows.includes(p), p)
})

test('Dead Air: channels change in several ways, but always through static to and from an empty tube', () => {
  const p = player(), kinds = new Set<number>()
  let last = '', first = true
  p.run(200, .5, 124, () => {
    if (p.s.channel === last) return
    last = p.s.channel
    if (last === 'static') return
    if (first) assert.equal(p.s.cutKind, 0)
    else kinds.add(p.s.cutKind)
    first = false
  })
  assert.deepEqual([...kinds].sort(), [0, 1, 2, 3])
  pressTelevision(p.s)
  assert.equal(p.s.cut, 1)
  p.run(1, .5, 124)
  assert.equal(p.s.cut, 0)
})

test('Wax Museum: the left hand scratches the record for 420 ms while the other deck spins', () => {
  for (const fps of [30, 60, 120]) {
    const s = createSignal(), dj = createPerformance()
    s.claps = 3
    perform(dj, s, 0)
    s.claps++
    let forward = false, back = false
    for (let frame = 1; frame <= fps; frame++) {
      perform(dj, s, 1 / fps)
      const t = frame / fps
      forward ||= dj.pull > .4
      back ||= dj.pull < -.4
      assert.ok(Math.abs(dj.leftTurn - dj.pull - 3.4 * Math.max(0, t - .42)) < 1e-9)
      assert.ok(Math.abs(dj.rightTurn - 3.4 * t) < 1e-9)
    }
    assert.ok(forward && back)
    assert.equal(dj.scratch, 0)
    assert.equal(dj.pull, 0)
  }
})

test('Wax Museum: head follows shoulders, hand rises on a drop and channel changes forget old hits', () => {
  const s = createSignal(), dj = createPerformance()
  s.kick = s.drop = 1
  perform(dj, s, 1 / 60)
  assert.ok(dj.hop > dj.nod && dj.nod > 0)
  for (let i = 0; i < 30; i++) perform(dj, s, 1 / 60)
  assert.ok(dj.raise > .95)
  const frozen = { ...dj }
  perform(dj, s, 0)
  assert.deepEqual(dj, frozen)
  s.changes++
  s.kick = s.drop = 0
  s.claps = 12
  perform(dj, s, 1 / 60)
  assert.equal(dj.scratch, 0)
  assert.equal(dj.raise, 0)
  assert.equal(dj.nod, 0)
})

test('Dead Air: every letter the programmes write can be drawn', () => {
  const source = ['programmes', 'musicShows', 'waxDJ', 'otherShows', 'header'].map(f => readFileSync(`src/scenes/dead-air/${f}.ts`, 'utf8')).join('')
  const words = [...source.matchAll(/letters\(pen, '([^']+)'/g), ...source.matchAll(/const (?:line|sign) = '([^']+)'/g), ...source.matchAll(/: \['([A-Z0-9 ]+)', '#/g), ...source.matchAll(/"([A-Z0-9' ]+)"/g)].map(m => m[1])
  assert.ok(words.length >= 10)
  for (const c of new Set(words.join('') + '0123456789')) assert.ok(c in alphabet, c)
})

test('Dead Air: every light is there for every shape and eye, and the download stays small', () => {
  const folder = 'public/models/dead-air/', files = readdirSync(folder)
  let wide = statSync(folder + 'room.glb').size, tall = wide
  for (const eye of ['middle', 'left', 'right']) for (const light of ['tint', 'share', 'street', 'lamps']) {
    assert.ok(files.includes(`wide-${eye}-${light}.webp`) && files.includes(`tall-${eye}-${light}.webp`))
    wide += statSync(`${folder}wide-${eye}-${light}.webp`).size
    tall += statSync(`${folder}tall-${eye}-${light}.webp`).size
  }
  assert.equal(files.length, 25)
  assert.ok(wide < 3_000_000 && tall < 3_000_000, `${wide} ${tall}`)
  // The browser and the Blender script must agree about where the viewer stands.
  const script = readFileSync('scripts/dead-air-room.py', 'utf8')
  assert.match(script, /CAMERA = Vector\(\(0, -4\.2, \.85\)\)/)
  assert.match(script, /'wide': \(-\.50, 1\.40, 2\.4\), 'tall': \(-1\.30, 1\.85, \.56\)/)
  assert.match(script, /'left': -\.36, 'middle': 0, 'right': \.36/)
  assert.match(script, /SCREEN = \(\.88, \.66, \.74, \.05\)/)
})
