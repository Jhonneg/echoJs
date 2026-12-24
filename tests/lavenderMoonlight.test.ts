import assert from 'node:assert/strict'
import test from 'node:test'
import { createMusicFeatureStore } from '../src/audio/musicFeatures.ts'
import { emptySixBands } from '../src/audio/signal.ts'
import { createLavenderResponse, updateLavenderResponse } from '../src/scenes/lavender-peaks/response.ts'
import { SOFT_LIGHT, combineLight, moonVisibility } from '../src/scenes/lavender-peaks/moonlight.ts'

test('landscape lighting fades with the visible disc and stops when the clouds meet', () => {
  assert.equal(moonVisibility(0), 0)
  assert.equal(moonVisibility(.01), 0)
  assert.equal(moonVisibility(.255), .5)
  assert.equal(moonVisibility(.5), 1)
  assert.equal(moonVisibility(1), 1)
})

function fixture(hz = 60) {
  const store = createMusicFeatureStore()
  const state = createLavenderResponse()
  const input = {
    ...store.reader.read(), status: 'active' as const, session: 1,
    energy: { ...store.reader.read().energy, six: emptySixBands() },
  }
  let now = 0
  function run(seconds: number, bass = 0, upper = .026, gain = 1, reduced = false, stale = false) {
    Object.assign(input.energy.six, { bass, highMids: upper, air: upper })
    for (let i = 0; i < Math.round(seconds*hz); i++) {
      now += 1/hz
      if (!stale) {
        input.updatedAtSeconds = now
        store.publish(input)
      }
      updateLavenderResponse(state, store.reader, 1/hz, now, gain, reduced)
    }
    return state.light
  }
  return { run, input, light: state.light }
}

test('build-up lights the clouds without exposing the disc, even on a single hard kick', () => {
  const { run, light } = fixture()
  run(8)
  run(5, 0, .16)
  assert.ok(light.build > .85)
  assert.equal(light.opening, 0)
  run(.24, 1, .16)
  assert.equal(light.song.drops, 1, 'exercise a false positive from a loud transient')
  run(1.2, 0, .16)
  assert.equal(light.opening, 0)
  assert.equal(light.wave, 1)
  assert.equal(light.pending, false)
})

test('a steady pulse train from the start never opens the clouds', () => {
  const { run, light } = fixture()
  for (let beat = 0; beat < 40; beat++) {
    run(.15, .55)
    run(.35)
    assert.equal(light.opening, 0)
  }
})

test('a drop parts the clouds, then lights the valley and meadow once across cadences', () => {
  for (const hz of [30, 60, 120]) {
    const { run, light, input } = fixture(hz)
    run(9)
    run(4, 0, .12)
    run(1, .46, .12)
    assert.ok(light.opening > light.valley && light.valley > light.meadow && light.meadow > 0)
    run(2.4, .46, .12)
    assert.ok(light.opening > .99 && light.meadow > .97)
    run(11.6, .46, .12)
    assert.equal(light.song.drops, 1)
    assert.ok(light.opening > .999)
    // Sample relative to the confirmed drop, including its bass qualification delay.
    const untilReturn = light.holdUntil - input.updatedAtSeconds
    assert.ok(untilReturn > 0 && untilReturn < 1.5)
    run(untilReturn + 2.5, .46, .12)
    assert.ok(Math.abs(light.opening - .5) < .01)
    run(2.55, .46, .12)
    assert.equal(light.opening, 0)
    run(6, .46, .12)
    assert.ok(light.opening < .001 && light.meadow < .002)
  }
})

test('one 3.2 second light wave follows each confirmed opening at every cadence', () => {
  for (const hz of [30, 60, 120]) {
    const { run, light } = fixture(hz)
    run(10)
    assert.equal(light.wave, 1)
    for (let i = 0; i < hz && light.wave === 1; i++) run(1 / hz, .6)
    assert.equal(light.wave, 0)
    run(1.6, .6)
    assert.ok(Math.abs(light.wave - .5) < 1e-8)
    run(1.6, .6)
    assert.ok(Math.abs(light.wave - 1) < 1e-8)
    run(3, .6)
    assert.equal(light.wave, 1)
  }
})

test('a short rest preserves the moon and another qualified drop renews the hold', () => {
  const { run, light } = fixture()
  run(10)
  run(3, .6)
  const first = light.holdUntil
  run(.8, 0, 0)
  assert.equal(light.holdUntil, first)
  run(6)
  assert.equal(light.wave, 1)
  run(1, .6)
  assert.equal(light.song.drops, 2)
  assert.ok(light.holdUntil > first + 9)
  assert.ok(light.wave > 0 && light.wave < .32)
  run(10, .6)
  assert.ok(light.opening > .999)
})

test('silence or stale input releases the light, and zero gain, reduced motion or session change reset it', () => {
  for (const mode of ['silence','stale','zero','reduced','session']) {
    const { run, light, input } = fixture()
    run(10)
    run(2, .6)
    assert.ok(light.opening > .9)
    if (mode === 'silence' || mode === 'stale') {
      run(10, 0, 0, 1, false, mode === 'stale')
      assert.ok(light.opening < .001 && light.meadow < .001)
    } else {
      if (mode === 'session') input.session++
      run(.1, .6, .12, mode === 'zero' ? 0 : 1, mode === 'reduced')
      assert.deepEqual([light.build, light.opening, light.valley, light.meadow], [0,0,0,0])
      assert.equal(light.wave, 1)
      assert.equal(run(2, .6).opening, 0)
    }
  }
})

test('pausing during a reveal cancels the hold and closes the sky gradually', () => {
  const { run, input, light } = fixture()
  run(10)
  run(2, .6)
  const before = light.opening
  const wave = light.wave
  input.session++
  Object.assign(input, { status: 'inactive' })
  run(.1, 0, 0)
  assert.equal(light.holdUntil, 0)
  assert.ok(light.wave > wave && light.wave < 1)
  assert.ok(light.opening > .7 && light.opening < before)
  run(5, 0, 0)
  assert.equal(light.wave, 1)
  assert.ok(light.opening < .001 && light.meadow < .002)
})

test('a calm song draws soft light through closed clouds, a fuller one more, and silence none', () => {
  const settle = (intensity: number, gain = 1, reduced = false) => {
    const { run, light, input } = fixture()
    input.context = { ...input.context, intensity }
    run(12, .1, .05, gain, reduced)
    assert.equal(light.opening, 0)
    return light.soft
  }
  const quiet = settle(.1), full = settle(.5), most = settle(1)
  assert.equal(settle(0), 0)
  assert.ok(quiet > .1 && full > 1.5 * quiet && most > full && most <= SOFT_LIGHT + 1e-6, `${quiet} ${full} ${most}`)
  assert.ok(Math.abs(settle(.5, .5) - full / 2) < 1e-6, 'follows Reactivity')
  assert.equal(settle(.5, 0), 0)
  assert.equal(settle(.5, 1, true), 0)
})

test('soft light changes slowly and hands over to the open sky without a dip', () => {
  const { run, light, input } = fixture()
  input.context = { ...input.context, intensity: .6 }
  let last = 0, steepest = 0
  for (let i = 0; i < 300; i++) {
    run(1 / 60, .1, .05)
    steepest = Math.max(steepest, light.soft - last)
    last = light.soft
  }
  assert.ok(steepest < .004, `${steepest} per frame`)
  assert.equal(combineLight(0, .3), .3)
  assert.equal(combineLight(1, .3), 1)
  for (let open = 0; open < 1; open += .1) assert.ok(combineLight(open + .1, .3) > combineLight(open, .3))
})
