// Crimson Horizon's valley floor: its shapes, when it opens and closes, and how the pieces move.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { MusicFeaturesV1 } from '../src/audio/musicFeatures.ts'
import { createStructure, type Structure } from '../src/audio/music/structure.ts'
import { VIEW_LIMITS } from '../src/scenes/crimson-horizon/cameraMotion.ts'
import { createSlabs, createStones, lift, moveSlabs, moveStone, poseSlab } from '../src/scenes/crimson-horizon/debris.ts'
import { CHUNK_LENGTH, createGround, floorHeight, PERIOD, rise } from '../src/scenes/crimson-horizon/ground.ts'
import { createStory, dip, FAR, runOf, STORY, updateStory, type Story } from '../src/scenes/crimson-horizon/story.ts'

const SPEED = 24, EYE = 6
type Moment = Partial<Structure> & { live?: boolean, gain?: number, still?: boolean, hold?: number, session?: number, events?: { sequence: number, band: 'low' | 'mid' | 'high', strength: number }[] }
function step(s: Story, m: Moment, t: number, distance: number, dt = 1 / 60) {
  const song: Structure = { ...createStructure(), since: 60, energy: .4, bassFast: .5, bassPeak: .5, section: .4, ...m }
  const events = (m.events ?? []).map(e => ({ ...e, session: 1, timeSeconds: t, emittedAtSeconds: t }))
  const view = { session: m.session ?? 1, sequence: Math.max(0, ...events.map(e => e.sequence)), status: 'active', events, energy: { six: { presence: .1, air: .1 } } } as unknown as MusicFeaturesV1
  return updateStory(s, song, view, m.live ?? true, t, dt, distance, m.hold ?? 0, m.gain ?? 1, m.still ?? false)
}
/** Plays `at(t)` at the scene's speed. Every frame must stay bounded and move smoothly. */
function play(s: Story, seconds: number, at: (t: number) => Moment, each: (t: number, distance: number) => void = () => {}, fps = 60) {
  const read = () => [s.charge, s.open, s.torn, s.pit, s.burn, s.dust], rows: { t: number, up: boolean, open: number, torn: number, burn: number, charge: number, front: number }[] = []
  let before = read()
  for (let i = 0; i < seconds * fps; i++) {
    const t = i / fps
    step(s, at(t), t, t * SPEED, 1 / fps)
    const now = read()
    assert.ok(now.every(v => v >= 0 && v <= 1), `${t}: ${now}`)
    // `torn` and `pit` start together on closed ground, where the light has not arrived yet.
    for (const k of [0, 1, 4]) assert.ok(Math.abs(now[k] - before[k]) < 7.2 / fps, `${t}: value ${k} went from ${before[k]} to ${now[k]}`)
    before = now
    rows.push({ t, up: s.up, open: s.open, torn: s.torn, burn: s.burn, charge: s.charge, front: s.front - t * SPEED })
    each(t, t * SPEED)
  }
  return rows
}
// Every drop here follows a clear build.
const dropAt = (...when: number[]) => (t: number): Moment => ({ build: when.some(w => t >= w - 2 && t < w) ? .5 : 0, drops: when.filter(w => t >= w).length, section: when.some(w => t >= w && t < w + 9) ? 1 : .4 })
const ground = createGround(), loose = ground.cells.filter(c => !c.outer)

test('the floor stays low, the flight path clear, and the floor repeats without a seam', () => {
  for (let z = -300; z < 300; z += 3.7) for (let x = -24; x <= 24; x += 4) {
    assert.ok(Math.abs(floorHeight(x, z)) < .8)
    assert.equal(rise(x, z), 0)
    assert.ok(Math.abs(floorHeight(x, z) - floorHeight(x, z + PERIOD)) < 1e-9)
  }
  for (let x = -24; x <= 24; x += 3) assert.ok(Math.abs(floorHeight(x, PERIOD - 1e-6) - floorHeight(x, PERIOD)) < 1e-4)
  let peaks = 0
  for (let z = 0; z < 600; z += 5) peaks = Math.max(peaks, rise(80, z), rise(-80, z))
  assert.ok(peaks > 15)
})

test('neighbouring chunks meet exactly, and every value is usable', () => {
  const row = (index: number, z: number) => {
    const { position, normal, detail } = ground.chunk(index), found = new Map<number, number[]>()
    for (let i = 0; i < detail.length; i += 3) if (detail[i] === -1 && Math.abs(position[i + 2] - z) < 1e-4) found.set(position[i], [position[i + 1], normal[i], normal[i + 1], normal[i + 2], detail[i + 2]])
    return found
  }
  for (const index of [0, 2, 40]) {
    const end = row(index, -CHUNK_LENGTH), start = row(index + 1, 0)
    assert.equal(end.size, start.size)
    assert.ok(end.size > 100)
    for (const [x, values] of end) values.forEach((v, k) => assert.ok(Math.abs(v - start.get(x)![k]) < 1e-4, `chunk ${index}, x ${x}, value ${k}`))
  }
  const { position, normal, detail, index } = ground.chunk(3)
  assert.ok([position, normal, detail].every(values => values.every(Number.isFinite)))
  assert.ok(index.every(i => i < position.length / 3))
  assert.ok(index.length / 3 < 70000, `${index.length / 3} triangles`)
})

test('the broken slabs made in Blender are the slabs of today’s ground', () => {
  const file = readFileSync('public/models/crimson-horizon/slabs.bin'), size = file.readUInt32LE(0)
  const table = JSON.parse(file.subarray(4, 4 + size).toString()) as number[][]
  assert.deepEqual(table.map(t => t[0]).sort((a, b) => a - b), ground.cells.flatMap((c, i) => c.outer ? [] : [i]))
  const count = table.reduce((n, t) => n + t[4], 0), at = 4 + size, places = new Int16Array(new Uint8Array(file.subarray(at, at + count * 6)).buffer)
  const marks = file.subarray(at + Math.ceil(count * 6 / 4) * 4 + count * 3)
  for (const [id, , , from, n] of table) {
    let wide = 0
    // Only the top: the sides bulge past it, and Blender leaves out the outline’s smallest teeth.
    for (let i = from; i < from + n; i++) if (marks[i * 2] === 0) wide = Math.max(wide, Math.hypot(places[i * 3], places[i * 3 + 2]) / 1000)
    const reach = Math.max(...ground.cells[id].outline.map(([x, z]) => Math.hypot(x - ground.cells[id].x, z - ground.cells[id].z)))
    assert.ok(wide < reach + .05 && wide > reach - 1, `slab ${id}: ${wide} m wide instead of ${reach} m; run scripts/crimson-slabs.ts`)
  }
})

test('silence and calm music leave the ground whole', () => {
  for (const at of [() => ({ since: 0 }), () => ({}), () => ({ live: false })] as (() => Moment)[]) {
    const s = createStory()
    assert.ok(play(s, 30, at).every(r => !r.up && !r.open && !r.torn && r.front > 1000))
  }
})

test('a build works the ground loose without opening it, and it settles if no drop comes', () => {
  const s = createStory(), rows = play(s, 12, t => ({ build: t < 6 ? t / 10 : 0 }))
  assert.ok(rows.find(r => r.t > 5.9)!.charge > .9)
  assert.ok(rows.every(r => !r.open && !r.torn))
  assert.ok(s.charge < .01)
})

test('a drop sends light down the valley, opens the ground behind it and lights the sun', () => {
  const s = createStory(), rows = play(s, 30, dropAt(4))
  const lands = rows.findIndex(r => r.up)
  assert.ok(Math.abs(rows[lands].t - 4) < .02)
  assert.ok(rows[lands].front > 150)
  for (let i = lands + 1; rows[i].front > -STORY.behind; i++) assert.ok(rows[i].front <= rows[i - 1].front, 'the light only comes closer')
  const open = rows.find(r => r.open > .95 && r.burn > .95)!
  assert.ok(open.t - 4 < 1.3, `${open.t}`)
  // It outlasts the loud part's first seconds, then closes once the song has calmed down.
  const closes = rows.find(r => r.t > 4 && !r.up)!
  assert.ok(closes.t > 4 + STORY.hold && closes.t < 16, `${closes.t}`)
  assert.ok(rows.at(-1)!.open === 0 && rows.at(-1)!.torn === 0 && s.front === FAR)
})

test('the ground breaks rarely, however often a song drops', () => {
  const opened = (every: number, build: number) => {
    const rows = play(createStory(), 240, t => {
      const beat = t % every
      return { drops: Math.floor(t / every), bassFast: beat > every - Math.min(4, every / 4) ? .05 : .5, section: beat > every * .66 ? .5 : .9, build: beat > every - 4 ? build : 0 }
    })
    return rows.filter((r, i) => r.up && !rows[i - 1]?.up).map(r => r.t)
  }
  for (const every of [7, 8, 12, 16, 32]) {
    const plain = opened(every, 0)
    assert.ok(plain.length >= 1 && plain.length <= 4 && plain[0] >= STORY.early, `a drop every ${every} s: ${plain}`)
    for (let i = 1; i < plain.length; i++) assert.ok(plain[i] - plain[i - 1] > STORY.rest.plain, `${plain}`)
  }
  for (const every of [8, 16, 32, 60]) assert.ok(opened(every, .5).length <= 6, `${every} s: ${opened(every, .5)}`)
})

test('a drop early in a song only counts after a clear build', () => {
  assert.ok(play(createStory(), 15, t => ({ drops: t >= 9 ? 1 : 0 })).every(r => !r.up))
  assert.ok(play(createStory(), 15, dropAt(9)).some(r => r.up))
})

test('a long loud section opens the ground gently even without a drop, for a limited time', () => {
  const rows = play(createStory(), 140, () => ({ section: 1 }), undefined, 30), first = rows.find(r => r.up)!
  assert.ok(Math.abs(first.t - STORY.slow.heard) < 1, `${first.t}`)
  const closes = rows.find(r => r.t > first.t && !r.up)!
  assert.ok(Math.abs(closes.t - first.t - STORY.slow.stay) < 1)
})

test('pausing, Reactivity 0 and a new song close the ground, and old drops never replay', () => {
  for (const after of [{ live: false }, { gain: 0 }] as Moment[]) {
    const s = createStory(), rows = play(s, 14, t => t < 6 ? dropAt(2)(t) : { ...dropAt(2)(t), ...after })
    assert.ok(rows.find(r => r.t > 5.9)!.open === 1)
    assert.equal(s.open, 0); assert.equal(s.torn, 0); assert.equal(s.up, false)
  }
  const s = createStory()
  play(s, 3, () => ({ drops: 5 }))
  assert.equal(s.up, false, 'drops counted before the scene opened are history')
  play(s, 3, () => ({ drops: 2, session: 2 }))
  assert.equal(s.up, false, 'a new source starts its own count')
})

test('Reactivity scales how far the valley opens', () => {
  const s = createStory()
  play(s, 6, t => ({ ...dropAt(2)(t), gain: .5 }))
  assert.ok(Math.abs(s.open - .5) < .01 && Math.abs(s.burn - .5) < .01)
})

test('reduced motion never opens, shakes or lifts anything, and only warms the sun slowly', () => {
  const s = createStory()
  let before = 0
  for (let i = 0; i < 60 * 20; i++) {
    step(s, { ...dropAt(4)(i / 60), build: .5, hold: .45, still: true, events: [{ sequence: i + 1, band: 'low', strength: 1 }] }, i / 60, 40)
    assert.ok(!s.torn && !s.charge && !s.shake && !s.kicks.length && !s.up && !s.dust)
    assert.ok(Math.abs(s.burn - before) < .005)
    before = s.burn
  }
  assert.ok(s.burn > .5)
})

test('each kick runs along the cracks once and presses the pieces down; middle notes take turns', () => {
  const s = createStory()
  step(s, {}, 0, 0) // whatever came before the scene opened is skipped
  for (let i = 0; i < 30; i++) step(s, { events: [{ sequence: 1, band: 'low', strength: .8 }] }, i / 60, 0)
  assert.equal(s.kicks.length, 1)
  assert.ok(runOf(s, 0)[0] > 60 && runOf(s, 0)[1] > 0 && runOf(s, 1)[1] === 0)
  assert.ok(dip(s, 60, 0) > 0)
  for (let i = 0; i < 60 * 3; i++) step(s, {}, .5 + i / 60, 0)
  assert.equal(s.kicks.length, 0)
  for (const [i, group] of [0, 1, 2, 0].entries()) {
    step(s, { events: [{ sequence: 10 + i, band: 'mid', strength: 1 }] }, 4 + i, 0)
    assert.equal(s.mids.indexOf(Math.max(...s.mids)), group)
  }
})

test('pieces rise quickly, sink without a bounce, and move alike at any frame rate', () => {
  const ends = [30, 60, 144].map(fps => {
    let state: [number, number] = [0, 0], top = 0
    for (let i = 0; i < fps * 3; i++) { state = lift(...state, 1, 1 / fps); top = Math.max(top, state[0]) }
    assert.ok(top > 1 && top < 1.2 && Math.abs(state[0] - 1) < .01)
    for (let i = 0; i < fps * .8; i++) state = lift(...state, 0, 1 / fps)
    const middle = state[0]
    for (let i = 0; i < fps * 6; i++) { const next = lift(...state, 0, 1 / fps); assert.ok(next[0] <= state[0] + 1e-9 && next[0] >= 0); state = next }
    assert.deepEqual(state, [0, 0])
    return middle
  })
  assert.ok(Math.max(...ends) - Math.min(...ends) < .05, `${ends}`)
})

test('nothing ever crosses the flight path, whenever the ground opens or closes', () => {
  const matrix = new Matrix4(), turn = new Quaternion(), angles = new Euler(), place = new Vector3(), scale = new Vector3(), point = new Vector3(), pose = [0, 0, 0, 0, 0, 0, 1]
  let risen = 0
  for (let run = 0; run < 10; run++) {
    const s = createStory(), slabs = createSlabs(loose), stones = createStones(1), every = 12 + run * .7, start = run * 131.7, from = (t: number) => t % every
    play(s, 60, t => ({ drops: Math.floor(t / every) + (from(t) >= 3 ? 1 : 0), section: from(t) > 3 && from(t) < 11 ? 1 : .3, build: from(t) < 3 ? from(t) / 6 : 0, gain: run === 9 ? .6 : 1 }), (t, distance) => {
      moveSlabs(slabs, s, distance + start, 1 / 60)
      for (const slab of slabs) {
        const near = slab.z - distance - start
        if (!slab.visible || near < -14 || near > 16) continue
        poseSlab(slab, s, distance + start, pose)
        if (slab.top * slab.grown > 5) risen++
        matrix.compose(place.set(pose[0], pose[1], distance + start - pose[2]), turn.setFromEuler(angles.set(pose[3], pose[4], pose[5])), scale.setScalar(pose[6])).invert()
        for (const x of [-VIEW_LIMITS.x, 0, VIEW_LIMITS.x]) for (const y of [-VIEW_LIMITS.y, VIEW_LIMITS.y]) {
          point.set(x, EYE + y, 0).applyMatrix4(matrix)
          assert.ok(Math.hypot(point.x, point.z) > slab.cell.radius * 1.15 + .8 || point.y > .8 || point.y < -slab.cell.thick * 1.15 - .8, `run ${run}, ${t.toFixed(2)} s: slab ${slab.geometry} reaches the viewer`)
        }
      }
      for (const stone of stones) if (moveStone(stone, s, distance + start, 1 / 60, pose) && Math.abs(pose[2] - distance - start) < 1.5)
        assert.ok(Math.hypot(Math.max(0, Math.abs(pose[0]) - VIEW_LIMITS.x), Math.max(0, Math.abs(pose[1] - EYE) - VIEW_LIMITS.y)) > stone.size + .3, `run ${run}, ${t.toFixed(2)} s: a stone of ${stone.size.toFixed(2)} m at ${pose.slice(0, 2)} reaches the viewer`)
    })
  }
  assert.ok(risen > 1000, 'slabs do rise beside and above the path')
})
