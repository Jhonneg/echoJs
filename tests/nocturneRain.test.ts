import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, PointLight } from 'three'
import { STEAM } from '../src/scenes/nocturne/steam.ts'
import { createSceneLightUniforms, findSceneLights, updateSceneLightUniforms } from '../src/scenes/nocturne/sceneLights.ts'
import { RAIN, rainDrops, rainLightFalloff, rainPosition, rainVisible } from '../src/scenes/nocturne/rain.ts'

test('NT19: the rain layout is the same every time, with fewer streaks on Low', () => {
  assert.deepEqual(rainDrops(RAIN.count.standard), rainDrops(RAIN.count.standard))
  assert.equal(rainDrops(RAIN.count.standard).length, RAIN.count.standard)
  assert.equal(rainDrops(RAIN.count.low).length, RAIN.count.low)
  assert.ok(RAIN.count.low < RAIN.count.standard)
  assert.deepEqual(rainDrops(0), [])
  assert.deepEqual(rainDrops(-3), [])
})

test('NT19: streaks stay between the alley walls and inside the volume as they fall and drift', () => {
  const { halfWidth, bottom, top, near, far } = RAIN.volume
  assert.ok(halfWidth < 3, 'inside the walls at x = ±3')
  for (const drop of rainDrops(RAIN.count.standard)) {
    assert.ok(drop.speed >= RAIN.speed.min && drop.speed <= RAIN.speed.max)
    assert.ok(drop.length >= RAIN.length.min && drop.length <= RAIN.length.max)
    for (const time of [0, 0.37, 1.9, 60, 3600.25]) {
      const p = rainPosition(drop, time)
      assert.ok(p.x >= -halfWidth - 1e-9 && p.x <= halfWidth + 1e-9, `x ${p.x}`)
      assert.ok(p.y >= bottom && p.y < top, `y ${p.y}`)
      assert.ok(p.z <= near && p.z >= far)
    }
  }
})

test('NT19: a streak falls at its speed and wraps back to the top', () => {
  const drop = { x: 0, y: 5, z: -10, speed: 10, length: 0.5 }
  assert.ok(Math.abs(rainPosition(drop, 0.2).y - 3) < 1e-9)
  // After 0.6 s it has fallen 6 m from 5 m: wrapped to 11 - 1 = 10 m.
  assert.ok(Math.abs(rainPosition(drop, 0.6).y - 10) < 1e-9)
  // It drifts downwind as it falls.
  assert.ok(rainPosition(drop, 0.2).x > rainPosition(drop, 0).x)
})

test('NT19: rain is lit only near a light, and is hidden with reduced motion', () => {
  assert.ok(rainLightFalloff(0, 13) === 1)
  let previous = Infinity
  for (const d of [0, 0.5, 1, 2, 4, 8, 12]) {
    const f = rainLightFalloff(d, 13)
    assert.ok(f >= 0 && f < previous, `falloff at ${d}`)
    previous = f
  }
  assert.equal(rainLightFalloff(13, 13), 0)
  assert.equal(rainLightFalloff(20, 13), 0)
  assert.equal(rainLightFalloff(1, 0), 0)
  assert.equal(rainLightFalloff(Number.NaN, 13), 0)
  assert.equal(rainVisible(true), false)
  assert.equal(rainVisible(false), true)
})

test('N3: near rain is denser than the far curtain on every quality preset', () => {
  for (const count of Object.values(RAIN.count)) {
    const drops = rainDrops(count)
    const near = drops.filter(d => d.z > RAIN.volume.near - 12).length
    const far = drops.filter(d => d.z < RAIN.volume.far + 12).length
    assert.ok(near > 1.5 * far, 'more streaks pass through the street lamps')
    assert.ok(far > count * 0.12, 'the far end keeps a layer of rain')
  }
})

test('N3: rain and steam receive the moving train light, shop lights, fixtures and gate', () => {
  const scene = new Group(), train = new Group(), fixtures = new Group()
  const fill = new PointLight(), doorway = new PointLight(), headlamp = new PointLight('#ffad54', 0, 10)
  fill.name = 'nocturne-depth-spill'
  doorway.name = 'nocturne-doorway-spill'
  fixtures.name = 'nocturne-light-spill'
  for (let i = 0; i < 7; i++) fixtures.add(new PointLight())
  headlamp.name = 'district-headlamp'
  train.add(headlamp)
  scene.add(fill, doorway, fixtures, new PointLight(), new PointLight(), new PointLight(), train)
  for (const weather of [RAIN, STEAM]) {
    const lights = findSceneLights(scene, weather.maxLights)
    assert.equal(lights.points.length, 11)
    assert.ok(!lights.points.includes(fill))
    assert.ok(!lights.points.includes(doorway), 'the gate slot stands for the doorway')
    const slot = lights.points.indexOf(headlamp)
    assert.ok(slot >= 0)
    const uniforms = createSceneLightUniforms(weather.maxLights)
    headlamp.intensity = 0
    updateSceneLightUniforms(uniforms, lights, weather.gate, 1 / 60)
    assert.equal(uniforms.lightColor.value[slot].r, 0)
    train.position.set(0, 5, -8)
    headlamp.position.set(3, 1, 2)
    headlamp.intensity = 14
    updateSceneLightUniforms(uniforms, lights, weather.gate, 1 / 60)
    assert.deepEqual(uniforms.lightPosition.value[slot].toArray(), [3, 6, -6])
    assert.equal(uniforms.lightColor.value[slot].r, 14)
    assert.deepEqual(uniforms.lightPosition.value.at(-1)!.toArray(), weather.gate.position)
  }
})

test('Rain and steam soften rapid changes in fixture spill', () => {
  const lamp = new PointLight('#ffffff', 0, 12)
  const lights = { points: [lamp], gate: null }
  for (const hz of [30, 60, 120]) {
    const uniforms = createSceneLightUniforms(2)
    const tick = () => updateSceneLightUniforms(uniforms, lights, RAIN.gate, 1 / hz)
    lamp.intensity = 0
    tick()
    lamp.intensity = 1
    tick()
    assert.ok(uniforms.lightColor.value[0].r < .04)
    for (let i = 1; i < hz; i++) tick()
    assert.ok(Math.abs(uniforms.lightColor.value[0].r - .692) < .001)
  }
})
