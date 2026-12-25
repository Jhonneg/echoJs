import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { channels, nextChannel, quarters, type Channel } from '../src/scenes/dead-air/channels.ts'
import { eyeRest, moveEye, paneFor, rendered, screenArea, screenBox, shapeFor, sideEye } from '../src/scenes/dead-air/frame.ts'

const aspects = [390 / 844, .5, 820 / 1180, .84, .86, 1, 4 / 3, 1.6, 16 / 9, 844 / 390, 21 / 9, 32 / 9]

test('Dead Air: every window shape keeps its proportions, stays inside the render and shows the whole set', () => {
  for (const aspect of aspects) {
    const p = paneFor(aspect), r = rendered[shapeFor(aspect)]
    assert.ok(Math.abs((p.right - p.left) / (p.top - p.bottom) - aspect) < 1e-9, `${aspect}`)
    assert.ok(p.left > r.left && p.right < r.right && p.bottom > r.bottom && p.top < r.top, `outside at ${aspect}`)
    assert.ok(p.right > .56, `set cut off at the sides at ${aspect}`)
    assert.ok(p.top > screenArea.middle + screenArea.height / 2 && p.bottom < screenArea.middle - screenArea.height / 2, `screen cut off at ${aspect}`)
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

test('Dead Air: the channels go round, and each quarter of a picture lights its own side in linear light', () => {
  let c: Channel = channels[0]
  const seen = channels.map(() => c = nextChannel(c))
  assert.deepEqual([...seen].sort(), [...channels].sort())
  assert.equal(c, 'static')
  const w = 40, h = 40, pixels = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) pixels.set([x < w / 2 ? 255 : 0, y < h / 2 ? 0 : 128, 0, 255], 4 * (y * w + x))
  const q = quarters(pixels, w, h)
  assert.deepEqual(q.map(v => v[0]), [1, 0, 1, 0])
  assert.equal(q[0][1], 0)
  assert.ok(Math.abs(q[2][1] - (128 / 255) ** 2.2) < 1e-9)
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
  assert.match(script, /CAMERA = Vector\(\(0, -4\.2, 1\.1\)\)/)
  assert.match(script, /'wide': \(-\.50, 1\.70, 2\.4\), 'tall': \(-1\.02, 2\.02, \.56\)/)
  assert.match(script, /'left': -\.36, 'middle': 0, 'right': \.36/)
  assert.match(script, /SCREEN = \(\.88, \.66, \.95, \.05\)/)
})
