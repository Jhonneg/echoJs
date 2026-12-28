// The daytime Lavender Peaks: when the petals fly, and that nothing the song does makes the picture jump.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createMusicAnalysis } from '../src/audio/music/analysis.ts'
import { createMusicFeatureStore, type OnsetBand, type OnsetEvent } from '../src/audio/musicFeatures.ts'
import { createDayUniforms, KICKS, NEVER, NOTES, type DayUniforms } from '../src/scenes/lavender-day/frame.ts'
import { applyDayStory, createDayStory, DAY, updateDayStory, type DayStory } from '../src/scenes/lavender-day/story.ts'

interface Moment {
  bass?: number, mids?: number, highs?: number, bright?: number, kick?: number, mid?: number, high?: number // the last three are beats per second
  session?: number, stale?: boolean, off?: boolean, reduced?: boolean, gain?: number
}
const calm: Moment = { bass: .1, mids: .05, highs: .02, kick: 1, mid: 2, high: 1 }
const full: Moment = { bass: .6, mids: .2, highs: .1, kick: 2, mid: 4, high: 4 }
/** The four seconds before a drop: the highs climb while the bass thins out. */
const rising = (k: number): Moment => ({ bass: .1 - .06 * k, mids: .05 + .25 * k, highs: .02 + .3 * k, kick: 2, mid: 4, high: 4 })
const song = (drop: number, end = Infinity) => (t: number): Moment => t < drop - 8 ? calm : t < drop ? rising((t - drop + 8) / 8) : t < end ? full : calm

/** Plays made-up music into the story. Every frame must stay in range, move smoothly, and only count ages up or put them away. */
function player(fps = 60) {
  const { reader, publish } = createMusicFeatureStore(), s = createDayStory(), u = createDayUniforms()
  const steps: Record<string, number> = {}, due = { low: 0, mid: 0, high: 0 }
  let t = 0, air = 0, sequence = 0, session = 1, events: OnsetEvent[] = [], before: ReturnType<typeof read> | undefined
  const read = () => ({
    smooth: { glow: u.light.value.x, bloom: u.light.value.y, pulse: u.light.value.z, loud: u.light.value.w, gust: u.gust.value.y, lean: u.gust.value.z, hover: u.petals.value.z, flying: u.air.value.x, lively: u.air.value.z },
    ages: [u.gust.value.x, u.gust.value.w, u.petals.value.x, u.petals.value.y, ...u.kicks.value.map(k => k.x), ...u.notes.value.map(n => n.x)],
    clock: u.clock.value.toArray(), power: u.petals.value.w,
    drawn: [...u.kicks.value.flatMap(k => k.toArray()), ...u.notes.value.flatMap(n => n.toArray())],
  })
  const play = (until: number, at: (t: number) => Moment, each: (t: number, u: DayUniforms, s: DayStory) => void = () => {}) => {
    while (t < until - 1e-9) {
      t += 1 / fps
      const m = at(t), gain = m.gain ?? 1
      if ((m.session ?? session) !== session) { session = m.session!; sequence = 0; events = [] }
      for (const [band, rate, strength] of [['low', m.kick, .7], ['mid', m.mid, .5], ['high', m.high, .4]] as [OnsetBand, number | undefined, number][]) {
        due[band] += (rate ?? 0) / fps
        if (due[band] < 1 || m.stale || m.off) continue
        due[band] %= 1
        events = [...events.slice(-40), { session, sequence: ++sequence, band, strength, timeSeconds: t, emittedAtSeconds: t }]
      }
      const { bass = 0, mids = 0, highs = 0, bright = .5 } = m
      if (!m.stale) publish({ session, updatedAtSeconds: t, status: m.off ? 'inactive' : 'active', sampleRate: 48000, fftSize: 2048, sequence, events,
        energy: { low: bass, mid: mids, high: highs, overall: bass, six: { subBass: bass, bass, lowMids: mids, highMids: mids, presence: highs, air: highs } },
        context: { intensity: m.off ? 0 : bass, brightness: bright, brightnessValid: true, activity: 0 } })
      updateDayStory(s, reader, 1 / fps, t, gain, m.reduced ?? false)
      applyDayStory(s, u)
      const now = read()
      for (const [name, v] of Object.entries(now.smooth)) assert.ok(v >= 0 && v <= 1, `${t}: ${name} ${v}`)
      assert.ok(now.power >= 0 && now.power <= 1 && now.drawn.every(v => Number.isFinite(v) && v >= -1 && v < 4), `${t}`)
      assert.ok(now.clock[0] >= 0 && now.clock[0] < DAY.windWrap && now.clock[1] >= 0 && now.clock[1] < 1 && Number.isFinite(now.clock[2]))
      if (before) {
        const last = before
        for (const [name, v] of Object.entries(now.smooth)) steps[name] = Math.max(steps[name] ?? 0, Math.abs(v - last.smooth[name as keyof typeof last.smooth]))
        now.ages.forEach((v, i) => assert.ok(v === NEVER || v === 0 || Math.abs(v - last.ages[i] - 1 / fps) < 1e-9, `${t}: age ${i} went from ${last.ages[i]} to ${v}`))
        const travel = u.air.value.y - air
        assert.ok(travel >= 0 && travel <= 5 / fps, `${t}: the clouds moved ${travel}`)
        const wind = (now.clock[0] - last.clock[0] + DAY.windWrap) % DAY.windWrap
        assert.ok(wind <= 2 / fps, `${t}: wind ${wind}`)
      }
      before = now; air = u.air.value.y
      each(t, u, s)
    }
  }
  return { play, s, u, steps, get t() { return t } }
}
/** Plays and notes when petals tear loose, come down, and are gone. */
function moments(seconds: number, at: (t: number) => Moment, fps = 60) {
  const p = player(fps), out = { up: [] as number[], down: [] as number[], gone: [] as number[], small: [] as number[] }
  let x = NEVER, y = NEVER, w = NEVER
  p.play(seconds, at, (t, u) => {
    const { x: age, y: fall } = u.petals.value, small = u.gust.value.w
    assert.equal(u.gust.value.x, age)
    if (age === 0) out.up.push(t)
    if (fall === 0) out.down.push(t)
    if (age < 0 && x >= 0) { out.gone.push(t); assert.ok(y > DAY.fall - .1, 'petals only vanish once they have come down'); assert.equal(u.light.value.y, 0) }
    if (small >= 0 && (w < 0 || small < w)) out.small.push(t)
    x = age; y = fall; w = small
  })
  return { ...p, ...out }
}

test('a build gathers light and leans the stems back, and the drop tears the petals loose', () => {
  const rows: { t: number, v: number[] }[] = []
  const p = player()
  p.play(60, song(20, 34), (t, u) => rows.push({ t, v: [u.light.value.x, u.gust.value.z, u.petals.value.z, u.petals.value.x, u.gust.value.y, u.light.value.y, u.petals.value.y, u.petals.value.w] }))
  const at = (t: number) => rows.find(r => r.t >= t)!.v, up = rows.find(r => r.v[3] === 0)!.t
  assert.ok(up >= 20 && up < 20.6, `the petals fly at ${up}`)
  const before = at(up - .05)
  assert.ok(at(8)[0] < .1 && before[0] > .75 && before[2] > .6, `${before}`)
  assert.ok(Math.max(...rows.filter(r => r.t < up).map(r => r.v[1])) > .8)
  assert.ok(at(up + .4)[1] < .02, 'the stems let go')
  assert.ok(at(up + .4)[4] > .6 && at(up + 9.6)[4] === 0)
  assert.ok(at(up + 1)[5] > .2 && at(up + 1)[5] < .8 && at(up + 2.3)[5] > .85)
  assert.ok(at(up + 4)[0] < .1 && at(up)[7] > .8)
  const down = rows.find(r => r.v[6] === 0)!.t
  assert.ok(down > 34 && down < 48, `it comes down at ${down}`)
  const rest = at(down + DAY.fall + .2)
  assert.deepEqual([rest[3], rest[6], rest[5], rest[4], rest[7]], [NEVER, NEVER, 0, 0, 0])
  console.log('largest steps per frame:', Object.entries(p.steps).map(([k, v]) => `${k} ${v.toFixed(3)}`).join(', '))
  const most: Record<string, number> = { glow: .05, bloom: .02, pulse: .4, loud: .02, gust: .12, lean: .2, hover: .06, flying: .03, lively: .03 }
  for (const [k, v] of Object.entries(p.steps)) assert.ok(v <= most[k], `${k} moved ${v} in a frame`)
})

test('light climbs the mountain when the highs rise and the bass is cut, but not when a new part simply arrives', () => {
  const p = player(), light: number[] = []
  const riser = (k: number): Moment => ({ bass: .03, mids: .08, highs: .02 + .25 * k, kick: 0, mid: 4, high: 6 })
  p.play(24, t => t < 16 ? { ...full, highs: .04 } : riser((t - 16) / 8), (t, u) => { light[Math.floor(t)] = u.light.value.x })
  assert.ok(light[15] < .15 && light[23] > .7, `${light}`)
  assert.equal(p.u.petals.value.x, NEVER)
  let most = 0
  player().play(24, t => t < 12 ? { ...calm, highs: .02 } : { ...full, highs: .06 }, (t, u) => { if (t > 12.5) most = Math.max(most, u.light.value.x) })
  assert.ok(most < .5, `${most}`)
})

test('between the big moments petals and clouds keep moving, more in louder music', () => {
  const quiet = player(), loud = player()
  quiet.play(12, () => ({ ...calm, bass: .03 })); loud.play(12, () => full)
  const [a, b] = [quiet.u.air.value, loud.u.air.value]
  assert.ok(a.x > .1 && a.z > .2 && a.y >= 12, `${a.toArray()}`)
  assert.ok(b.x > .7 && b.x > a.x + .25 && b.z > .7 && b.y > a.y * 1.5, `${a.toArray()} ${b.toArray()}`)
})

test('the curtain hangs at least eight seconds and at most twenty-eight', () => {
  const short = moments(50, song(20, 22)), long = moments(80, song(20))
  assert.equal(short.up.length, 1)
  assert.ok(short.down[0] - short.up[0] >= DAY.hang[0] - .1 && short.down[0] - short.up[0] < 12, `${short.down[0] - short.up[0]}`)
  assert.ok(Math.abs(long.down[0] - long.up[0] - DAY.hang[1]) < .1, `${long.down[0] - long.up[0]}`)
})

for (const every of [6.5, 8, 16, 32]) test(`with a drop every ${every} seconds the petals still fly rarely`, () => {
  const m = moments(300, t => t % every > every * .6 ? { ...calm, bass: .03 } : full, 30)
  assert.ok(m.up.length >= 1 && m.up.length <= 5, `${m.up}`)
  assert.ok(m.up[0] >= DAY.early)
  for (let i = 1; i < m.up.length; i++) assert.ok(m.up[i] - m.down[i - 1] >= DAY.rest.built - .1, `${m.up} ${m.down}`)
  assert.ok(m.small.length > 3, 'the other drops bring a gust')
  for (let i = 1; i < m.small.length; i++) assert.ok(m.small[i] - m.small[i - 1] >= DAY.small.every - .05)
  for (const t of m.small) assert.ok(m.up.every(up => t < up || t - up >= DAY.small.clearOf - .05), `${t}: ${m.up}`)
})

test('drops with clear builds may come twice as often, but never closer', () => {
  const m = moments(200, t => song(20, 28)(t < 28 ? t : 8 + (t - 28) % 20), 30)
  assert.ok(m.up.length >= 3, `${m.up}`)
  for (let i = 1; i < m.up.length; i++) assert.ok(m.up[i] - m.down[i - 1] >= DAY.rest.built - .1, `${m.up} ${m.down}`)
})

test('a build without a drop gathers light, leans, and lets go', () => {
  let light = 0, lean = 0
  const m = moments(40, t => t < 12 ? calm : t < 20 ? rising((t - 12) / 8 * .9) : { ...calm, bass: .04 })
  assert.equal(m.up.length, 0)
  const p = player()
  let leaning = 0, longest = 0
  p.play(60, t => t < 12 ? calm : rising(Math.min(1, (t - 12) / 8)), (_, u) => {
    light = Math.max(light, u.light.value.x); lean = Math.max(lean, u.gust.value.z)
    leaning = u.gust.value.z > 0 ? leaning + 1 / 60 : 0; longest = Math.max(longest, leaning)
  })
  assert.ok(light > .7 && lean > .8, `${light} ${lean}`)
  assert.ok(longest < DAY.lean.most + 1.2, `leaning for ${longest} s`)
  assert.equal(p.u.gust.value.z, 0)
})

test('calm music and one hard kick never tear petals loose, and a long loud section does so gently', () => {
  assert.equal(moments(150, () => calm, 30).up.length, 0)
  const kick = moments(60, t => t > 30 && t < 30.2 ? { ...calm, bass: 1 } : calm)
  assert.equal(kick.up.length, 0)
  const loud = moments(240, () => full, 30)
  assert.ok(Math.abs(loud.up[0] - DAY.slow.heard) < 1.5 && loud.up.length >= 2 && loud.up.length <= 3, `${loud.up}`)
  for (let i = 1; i < loud.up.length; i++) assert.ok(loud.up[i] - loud.down[i - 1] >= DAY.slow.rest - .1)
  const p = player(30)
  p.play(37, () => full)
  assert.ok(p.u.petals.value.w > .3 && p.u.petals.value.w < .7)
})

for (const [name, after] of [['mid-flight', 1.5], ['mid-curtain', 7]] as const) test(`pausing ${name} brings the petals down instead of cutting them off`, () => {
  for (const pause of [{ off: true, session: 2 }, { stale: true }, { ...full, gain: 0 }] as Moment[]) {
    const m = moments(50, t => t < 20.2 + after ? song(20)(t) : pause)
    assert.equal(m.up.length, 1)
    const wait = m.down[0] - 20.2 - after
    assert.ok(wait >= 0 && wait < 1, `it comes down after ${wait} s`)
    assert.ok(Math.abs(m.gone[0] - m.down[0] - DAY.fall) < .1)
    assert.ok(m.steps.bloom < .02 && m.steps.gust < .12, `${JSON.stringify(m.steps)}`)
    for (const v of [m.u.light.value, m.u.gust.value, m.u.petals.value]) for (const x of v.toArray()) assert.ok(x === NEVER || Math.abs(x) < .001, `${v.toArray()}`)
    assert.ok(m.u.kicks.value.every(k => k.x === NEVER) && m.u.notes.value.every(n => n.x === NEVER))
  }
})

test('a short hiccup in the sound is not a pause', () => {
  const m = moments(34, t => t > 24 && t < 24.6 ? { stale: true } : song(20)(t))
  assert.equal(m.up.length, 1); assert.equal(m.down.length, 0)
})

test('a new song lets the old petals fall, forgets the last one and does not replay its events', () => {
  const m = moments(80, t => t < 24 ? song(20)(t) : { ...song(48)(t), session: 2 })
  assert.equal(m.up.length, 2)
  assert.ok(m.down[0] - 24 < .1 && m.gone[0] < m.up[1] && Math.abs(m.up[1] - 48.2) < .5, `${m.up} ${m.down}`)
  const p = player()
  p.play(5, () => ({ ...calm, kick: 0, mid: 0, high: 0 }))
  assert.ok(p.u.kicks.value.every(k => k.x === NEVER) && p.u.notes.value.every(n => n.x === NEVER))
})

test('notes come at most six a second, wander across the slope and climb with the pitch', () => {
  const p = player(), places: number[] = [], low: number[] = [], high: number[] = []
  let count = 0
  p.play(40, t => ({ ...calm, mid: 9, high: 9, bright: t % 4 < 2 ? .2 : .8 }), (t, u) => {
    for (const n of u.notes.value) if (n.x === 0) { count++; places.push(n.z); if (t > 8) (t % 4 < 2 ? low : high).push(n.w) }
  })
  assert.ok(count > 150 && count <= 40 * 6, `${count}`)
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
  assert.ok(mean(high) - mean(low) > .2, `${mean(low)} ${mean(high)}`)
  places.forEach((v, i) => { assert.ok(v > .02 && v < .9); if (i) assert.ok(Math.abs(v - places[i - 1]) > .075, `${places[i - 1]} then ${v}`) })
  assert.ok(Math.max(...places) - Math.min(...places) > .5)
  assert.equal(p.u.notes.value.length, NOTES)
})

test('kicks send waves that fade before their place is taken, and their light cannot flash', () => {
  for (const rate of [2, 3, 5, 8]) {
    const p = player(), last = Array.from({ length: KICKS }, () => 0)
    let most = 0, waves = 0
    p.play(20, () => ({ ...full, kick: rate }), (_, u) => {
      most = Math.max(most, u.light.value.z)
      u.kicks.value.forEach((k, i) => { if (k.x === 0) { waves++; assert.ok(last[i] < .25, `${rate}: cut off at ${last[i]}`) } last[i] = k.y })
    })
    assert.ok(most > .3 && most <= .75, `${rate}: ${most}`)
    assert.ok(waves <= 20 / DAY.kick.gap + 1 && waves > 25, `${rate}: ${waves}`)
  }
})

test('reduced motion keeps still and only lets the light follow slowly', () => {
  const p = player()
  p.play(30, t => ({ ...song(20)(t), reduced: true }), (_, u) => {
    assert.deepEqual(u.clock.value.toArray(), [0, 0, 0, 0]); assert.deepEqual(u.air.value.toArray(), [0, 0, 0, 0]); assert.deepEqual(u.gust.value.toArray(), [NEVER, 0, 0, NEVER]); assert.deepEqual(u.petals.value.toArray(), [NEVER, NEVER, 0, 0])
    assert.ok(u.light.value.y === 0 && u.light.value.z === 0 && u.kicks.value.every(k => k.x === NEVER) && u.notes.value.every(n => n.x === NEVER))
  })
  assert.ok(p.steps.glow < .006 && p.steps.loud < .006, `${JSON.stringify(p.steps)}`)
  assert.ok(p.u.light.value.w > .5)
})

test('Reactivity 0 is a breeze that ignores the music', () => {
  const p = player()
  p.play(40, t => ({ ...song(20)(t), gain: 0 }), (_, u) => {
    assert.deepEqual([...u.light.value.toArray(), ...u.gust.value.toArray(), ...u.petals.value.toArray()], [0, 0, 0, 0, NEVER, 0, 0, NEVER, NEVER, NEVER, 0, 0])
    assert.ok(u.kicks.value.every(k => k.x === NEVER) && u.notes.value.every(n => n.x === NEVER))
  })
  assert.ok(Math.abs(p.u.clock.value.x - 40) < 1e-6 && Math.abs(p.u.clock.value.y - 40 / 90) < 1e-6)
})

test('the clocks run on through two hours, wrapping without a jump', () => {
  const p = player(10)
  let wraps = 0, turns = 0, wind = 0, drift = 0
  p.play(7200, t => t % 60 < 30 ? full : calm, (_, u) => { const { x, y } = u.clock.value; if (x < wind) wraps++; if (y < drift) turns++; wind = x; drift = y })
  assert.ok(wraps >= 5 && turns >= 80, `${wraps} ${turns}`)
  assert.ok(Math.abs(p.u.clock.value.z - 7200) < 1e-3)
})

test('the app’s own analysis of a made-up song opens the curtain on its drop', () => {
  const music = createMusicAnalysis(), bins = new Float32Array(1024), s = createDayStory(), u = createDayUniforms(), up: number[] = []
  const set = (hz: number, db: number) => { bins[Math.round(hz * 2048 / 48000)] = db }
  let kicks = 0
  for (let frame = 1; frame < 50 * 60; frame++) {
    const t = frame / 60, loud = t > 14 && t < 26 || t > 34, beat = t * 2 % 1
    bins.fill(-Infinity)
    set(100, loud ? -12 - 25 * beat : -40); set(1000, loud ? -24 : -34); set(8000, loud ? -30 : -44)
    music.update(bins, 48000, 2048, t * 1000, true)
    updateDayStory(s, music.reader, 1 / 60, t, 1, false); applyDayStory(s, u)
    if (u.petals.value.x === 0) up.push(t)
    kicks += u.kicks.value.filter(k => k.x === 0).length
  }
  assert.ok(up.length === 1 && up[0] > 34 && up[0] < 35.2, `${up}`)
  assert.ok(kicks > 30, `${kicks}`)
})

test('App gives Lavender Peaks, Bloom and Crimson Horizon the shared music data, and Lavender Peaks uses nothing else', () => {
  const app = readFileSync('src/App.tsx', 'utf8')
  for (const scene of ['LavenderPeaksScene', 'BloomScene', 'CrimsonHorizonScene']) assert.match(app, new RegExp(`<${scene}[^>]*musicFeatures=\\{analysis.musicFeatures!\\}`))
  for (const file of ['LavenderDayScene.tsx', 'story.ts']) assert.doesNotMatch(readFileSync('src/scenes/lavender-day/' + file, 'utf8'), /AudioSignal|signal=\{/)
})
