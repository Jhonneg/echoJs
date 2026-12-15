import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicAnalysis } from '../src/audio/music/analysis.ts'
import { createMusicFeatureStore, type MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { advance, cameraVibration, chassisPose, createDrive, CRUISE, framing, fullThrottle, LOOP, peripheralBlur, RADIUS, roadTurn, targetSpeed, TOP_SPEED } from '../src/scenes/redline/drive.ts'
import { addBendSigns } from '../src/scenes/redline/highway.ts'
import { Facets } from '../src/scenes/redline/shapes.ts'
import { paints } from '../src/scenes/redline/paint.ts'
import { sceneNames } from '../src/scenes/scene.ts'

test('Redline cruises at 55 km/h independently of frame rate and limits stalls', () => {
  for (const hz of [30, 60, 120]) {
    const drive = createDrive()
    for (let frame = 0; frame < hz * 30; frame++) advance(drive, 1 / hz, CRUISE, false)
    assert.ok(Math.abs(drive.distance - (30 * 55) / 3.6) < 1e-7)
    assert.ok(Math.abs(chassisPose(drive).wheel * RADIUS + drive.distance) < 1e-7)
  }
  const drive = createDrive()
  advance(drive, -1, TOP_SPEED, false)
  advance(drive, NaN, TOP_SPEED, false)
  assert.deepEqual(drive, createDrive())
  advance(drive, 8, CRUISE, false)
  assert.equal(drive.distance, CRUISE * 0.1)
})

test('Only fresh, sustained intensity sets the target speed', () => {
  const quiet = createMusicFeatureStore().reader.read()
  const loud: MusicFeaturesV1 = {
    ...quiet, status: 'active', updatedAtSeconds: 5,
    context: { ...quiet.context, intensity: 1 },
  }
  assert.equal(targetSpeed(loud, 5, 1), TOP_SPEED)
  assert.equal(targetSpeed(loud, 5, 0), CRUISE)
  assert.equal(targetSpeed(loud, 5.26, 1), CRUISE)
  for (const status of ['inactive', 'priming'] as const) {
    assert.equal(targetSpeed({ ...loud, status }, 5, 1), CRUISE)
  }
  const hit = { ...loud, context: quiet.context, energy: { ...quiet.energy, overall: 1, low: 1 } }
  assert.equal(targetSpeed(hit, 5, 1), CRUISE)
  const moderate = targetSpeed({ ...loud, context: { ...loud.context, intensity: 0.25 } }, 5, 1)
  assert.ok(moderate > CRUISE && moderate < TOP_SPEED)
})

test('Speed, weight transfer and distance track an acceleration and coast at 30/60/120 Hz', () => {
  const distances = []
  for (const hz of [30, 60, 120]) {
    const drive = createDrive()
    const ambient = createDrive()
    for (let i = 0; i < hz * 30; i++) {
      const previous = drive.speed
      const pulling = i < hz * 15
      advance(drive, 1 / hz, pulling ? TOP_SPEED : CRUISE, false)
      advance(ambient, 1 / hz, CRUISE, false)
      const acceleration = (drive.speed - previous) * hz
      assert.ok(pulling ? acceleration >= 0 && acceleration <= 5.001 : acceleration <= 0 && acceleration >= -4.001)
      assert.ok(drive.speed >= CRUISE && drive.speed <= TOP_SPEED)
      if (i === hz) assert.ok(chassisPose(drive).pitch > 0.009)
      if (i === hz * 16) assert.ok(chassisPose(drive).pitch < -0.006)
      if (i === hz * 15 - 1) assert.ok(drive.speed > TOP_SPEED - 0.01)
    }
    assert.ok(drive.speed < CRUISE + 0.01)
    assert.equal(drive.turbineAngle, ambient.turbineAngle)
    distances.push(drive.distance)
  }
  assert.ok(Math.max(...distances) - Math.min(...distances) < 0.01)
})

test('Reduced motion freezes road, wheels and wind and clears acceleration before resuming', () => {
  const drive = createDrive()
  for (let i = 0; i < 50; i++) advance(drive, 0.1, TOP_SPEED, false)
  const frozen = { ...drive, speed: CRUISE, acceleration: 0, actionSeconds: 0 }
  for (let i = 0; i < 100; i++) advance(drive, 0.1, TOP_SPEED, true)
  assert.deepEqual(drive, frozen)
  advance(drive, 0.1, TOP_SPEED, false)
  assert.ok(drive.speed > CRUISE && drive.speed < CRUISE + 1)
})

test('Wheel rotation, suspension and bend direction meet at the road seam at speed', () => {
  const drive = { ...createDrive(), speed: TOP_SPEED }
  const start = chassisPose(drive)
  const end = chassisPose({ ...drive, distance: LOOP })
  drive.distance = LOOP - 0.5
  advance(drive, 0.1, TOP_SPEED, false)
  assert.ok(Math.abs(drive.distance - (TOP_SPEED * 0.1 - 0.5)) < 1e-9)
  assert.ok(Math.abs(Math.cos(end.wheel) - 1) < 1e-9)
  for (const key of ['turn', 'pitch', 'roll', 'heave'] as const) assert.ok(Math.abs(start[key] - end[key]) < 1e-9)
  assert.ok(start.roll < chassisPose(createDrive()).roll)
})

test('The rear takes about 18% of desktop width and at most 35% on phones', () => {
  for (const aspect of [390 / 844, 1, 1.6, 16 / 9, 21 / 9, 32 / 9]) {
    const { fov, z, height } = framing(aspect)
    const tan = Math.tan((fov * Math.PI) / 360)
    const width = 1.04 / ((z - 2.16) * tan * aspect)
    const fast = framing(aspect, TOP_SPEED)
    assert.equal(fast.fov, fov)
    assert.ok(fast.z > z && fast.z - z < 0.5)
    assert.ok(width <= 0.351)
    if (aspect < 0.5) assert.ok(Math.abs(width - 0.35) < 0.01)
    if (aspect >= 1.6 && aspect <= 16 / 9) assert.ok(Math.abs(width - 0.18) < 0.01)
    for (const view of [{ z, height }, fast]) {
      const bottom = Math.atan(view.height / (view.z - 1.64)) - 0.075
      assert.ok(bottom < (fov * Math.PI) / 360)
    }
  }
})

test('Bend signs stand outside the turn between the marker posts and fence', () => {
  const geometry = new Facets()
  geometry.period = LOOP
  addBendSigns(geometry)
  const anchors = new Set<number>()
  for (let i = 0; i < geometry.positions.length; i += 3) {
    const s = geometry.anchors[i]
    const x = geometry.positions[i] + 1.9
    assert.ok(s >= 0 && s < LOOP)
    assert.ok(Math.abs(x) > 4.55 && Math.abs(x) < 6.4)
    assert.equal(Math.sign(x), Math.sign(roadTurn(s)))
    anchors.add(s)
  }
  assert.equal(anchors.size, 48)
})
test('Redline is selectable with six distinct factory paints and red as default', () => {
  assert.equal(sceneNames.redline, 'Redline')
  assert.equal(paints[0][0], 'Racing red')
  assert.equal(new Set(paints.map(([, hex]) => hex)).size, 6)
})

test('High speed lifts the wing and lights the trails until the long-section fade', () => {
  const off = { wing: 0, trails: 0 }
  assert.deepEqual(fullThrottle(CRUISE), off)
  assert.deepEqual(fullThrottle(100 / 3.6), off)
  const half = fullThrottle(119 / 3.6)
  assert.ok(Math.abs(half.wing - 0.5) < 1e-10)
  assert.equal(half.trails, 0)
  assert.equal(fullThrottle(120 / 3.6).trails, 0)
  assert.equal(fullThrottle(138 / 3.6).wing, 1)
  assert.deepEqual(fullThrottle(TOP_SPEED, 0, 12), { wing: 1, trails: 1 })
  assert.deepEqual(fullThrottle(TOP_SPEED, 0, 13), { wing: 1, trails: 0.5 })
  assert.deepEqual(fullThrottle(TOP_SPEED, 0, 14), { wing: 1, trails: 0 })
})

test('A brief hit cannot deploy the wing. Coasting retracts it and reduced motion clears both effects', () => {
  for (const hz of [30, 60, 120]) {
    const drive = createDrive()
    const off = fullThrottle(CRUISE)
    const music = createMusicAnalysis()
    const bins = new Float32Array(1024).fill(-Infinity)
    function play(frame: number, loud: boolean) {
      const now = frame / hz
      bins[4] = loud ? -18 : -Infinity
      music.update(bins, 48000, 2048, now * 1000, true)
      advance(drive, 1 / hz, targetSpeed(music.reader.read(), now, 1), false)
    }
    for (let i = 0; i < hz * 4; i++) {
      play(i, i >= hz && i < hz * 1.15)
      assert.deepEqual(fullThrottle(drive.speed), off)
    }
    for (let i = 4 * hz; i < hz * 16; i++) {
      const last = fullThrottle(drive.speed)
      play(i, true)
      const next = fullThrottle(drive.speed)
      assert.ok(next.wing >= last.wing && next.trails >= last.trails)
    }
    assert.ok(fullThrottle(drive.speed, drive.sustain, drive.actionSeconds).trails > 0.99)
    const frozen = { ...drive }
    advance(frozen, 1 / hz, TOP_SPEED, true)
    assert.deepEqual(fullThrottle(frozen.speed), off)
    for (let i = 0; i < hz * 5; i++) {
      const last = fullThrottle(drive.speed)
      advance(drive, 1 / hz, CRUISE, false)
      const next = fullThrottle(drive.speed)
      assert.ok(next.wing <= last.wing && next.trails <= last.trails)
    }
    assert.deepEqual(fullThrottle(drive.speed), off)
  }
})

test('Speed blur and acceleration vibration stay bounded and clear in reduced motion', () => {
  assert.equal(peripheralBlur(CRUISE), 0)
  assert.equal(peripheralBlur(85 / 3.6), 0)
  assert.ok(Math.abs(peripheralBlur(120 / 3.6) - 0.5) < 1e-12)
  assert.equal(peripheralBlur(TOP_SPEED), 1)
  const drive = createDrive()
  drive.distance = 12
  assert.equal(Math.abs(cameraVibration(drive)), 0)
  drive.acceleration = 8
  const vibration = cameraVibration(drive)
  assert.ok(Math.abs(vibration) > 0 && Math.abs(vibration) <= 0.008)
  drive.distance += LOOP
  assert.ok(Math.abs(cameraVibration(drive) - vibration) < 1e-12)
  drive.speed = TOP_SPEED
  drive.sustain = drive.turbo = 1
  advance(drive, 1 / 60, TOP_SPEED, true, 1)
  assert.equal(drive.turbo, 0)
  assert.equal(peripheralBlur(drive.speed), 0)
  assert.equal(Math.abs(cameraVibration(drive)), 0)
})
