import assert from 'node:assert/strict'
import test from 'node:test'
import { multisampleCanvas } from '../src/engine/multisample.ts'

const READ = 'READ_FRAMEBUFFER', DRAW = 'DRAW_FRAMEBUFFER'

// Just enough WebGL to follow what is bound where. null is the real canvas.
function fakeContext() {
  let next = 0, restored: (() => void) | undefined
  const bound: Record<string, unknown> = { [READ]: null, [DRAW]: null }
  const log: unknown[][] = []
  const gl = {
    drawingBufferWidth: 800, drawingBufferHeight: 450,
    canvas: {
      addEventListener: (_: string, listener: () => void) => { restored = listener },
      removeEventListener: () => { restored = undefined },
    },
    createFramebuffer: () => `buffer ${++next}`,
    createRenderbuffer: () => `storage ${++next}`,
    bindFramebuffer(target: string, framebuffer: unknown) {
      if (target !== READ) bound[DRAW] = framebuffer
      if (target !== DRAW) bound[READ] = framebuffer
    },
    drawBuffers: (buffers: unknown[]) => log.push(['drawBuffers', ...buffers]),
    blitFramebuffer: (...args: unknown[]) => log.push(['blit', bound[READ], bound[DRAW], args[2], args[3]]),
    copyTexSubImage2D: (...args: unknown[]) => log.push(['copy', bound[READ], ...args.slice(-2)]),
    renderbufferStorageMultisample: (...args: unknown[]) => log.push(['storage', args[2], args[3], args[4]]),
    isEnabled: () => false,
  }
  const names = new Proxy(gl, { get: (target, key) => key in target ? target[key as keyof typeof gl]
    : /^[A-Z0-9_]+$/.test(String(key)) ? key : () => null })
  return { gl: names as unknown as WebGL2RenderingContext, bound, log, restore: () => restored?.() }
}
const target = 'a render target' as unknown as WebGLFramebuffer

test('drawing to the canvas goes to the multisampled buffer and is resolved once per frame', () => {
  const { gl, bound, log } = fakeContext()
  const buffer = multisampleCanvas(gl)
  const own = bound[DRAW]
  assert.ok(own)
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  assert.equal(bound[DRAW], target)
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  assert.equal(bound[DRAW], own)
  gl.drawBuffers([gl.BACK])
  assert.deepEqual(log.filter(([name]) => name === 'drawBuffers'),
    [['drawBuffers', 'COLOR_ATTACHMENT0', 'COLOR_ATTACHMENT1'], ['drawBuffers', 'COLOR_ATTACHMENT0']])
  buffer.present()
  assert.deepEqual(log.at(-1), ['blit', own, null, 800, 450])
  assert.equal(bound[DRAW], own)
})

test('presenting leaves the bindings that three.js has cached', () => {
  const { gl, bound } = fakeContext()
  const buffer = multisampleCanvas(gl), own = bound[READ]
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target)
  buffer.present()
  assert.deepEqual(bound, { [READ]: own, [DRAW]: target })
})

test('copying the canvas to a texture reads the resolved picture', () => {
  const { gl, bound, log } = fakeContext()
  const buffer = multisampleCanvas(gl), own = bound[READ]
  const copy = () => gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, 800, 450)
  copy()
  assert.deepEqual(log.slice(-2), [['blit', own, null, 800, 450], ['copy', null, 800, 450]])
  assert.deepEqual(bound, { [READ]: own, [DRAW]: own })
  // A scene's own render target needs no resolve.
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  const count = log.length
  copy()
  assert.deepEqual(log.slice(count), [['copy', target, 800, 450]])
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  buffer.dispose()
  copy()
  assert.deepEqual(log.at(-1), ['copy', null, 800, 450])
})

test('a resized canvas waits for a matching buffer', () => {
  const { gl, log } = fakeContext()
  const buffer = multisampleCanvas(gl)
  Object.assign(gl, { drawingBufferWidth: 390, drawingBufferHeight: 844 })
  buffer.present()
  assert.ok(!log.some(([name]) => name === 'blit'))
  buffer.fit()
  assert.deepEqual(log.slice(-2), [['storage', 'RGBA8', 390, 844], ['storage', 'DEPTH_COMPONENT24', 390, 844]])
  buffer.present()
  assert.deepEqual(log.at(-1)!.slice(2), [null, 390, 844])
  const count = log.length
  buffer.fit()
  assert.equal(log.length, count)
})

test('a restored context gets a new buffer, and disposal hands back the canvas', () => {
  const { gl, bound, restore } = fakeContext()
  const buffer = multisampleCanvas(gl), first = bound[DRAW]
  bound[DRAW] = bound[READ] = null
  restore()
  assert.ok(bound[DRAW] && bound[DRAW] !== first)
  buffer.dispose()
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  assert.deepEqual(bound, { [READ]: null, [DRAW]: null })
})
