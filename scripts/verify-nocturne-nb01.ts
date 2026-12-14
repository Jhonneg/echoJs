// NB01 crossing model pilot: matching before/after captures, light parity and render cost.
// Usage: node scripts/verify-nocturne-nb01.ts before|after
// Drives the dev server in headless Brave with the GPU. Generated scene only: no audio, no media.
// The landscape and lights are held still (reduced motion, Manual "All on" or idle, train parked
// mid-bridge) so the two runs differ only by the models.
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const label = process.argv[2]
assert.ok(label === 'before' || label === 'after', 'usage: node scripts/verify-nocturne-nb01.ts before|after')
const out = join('docs/evidence/nocturne/nb01', label)
await mkdir(out, { recursive: true })
const guides = JSON.parse(await readFile('scripts/nocturne-crossing-guides.json', 'utf8'))
const temporary = await mkdtemp(join(tmpdir(), 'echo-nb01-'))
const freePort = () => new Promise<number>(resolve => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => resolve(p)) }) })
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const [port, debugPort] = await Promise.all([freePort(), freePort()])
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
const browser = spawn('brave', ['--headless', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--no-sandbox', '--disable-dev-shm-usage',
  `--user-data-dir=${join(temporary, 'profile')}`, `--remote-debugging-port=${debugPort}`, 'about:blank'], { stdio: 'ignore' })

const errors: string[] = []
const report: Record<string, any> = { label, date: new Date().toISOString(), cases: [], errors }
let socket: WebSocket | undefined
try {
  let pages
  for (let i = 0; i < 100 && !pages; i++) { try { pages = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json() } catch { await pause(100) } }
  assert.ok(pages, 'browser did not start')
  for (let i = 0; i < 100; i++) { try { await fetch(`http://127.0.0.1:${port}/`); break } catch { await pause(100) } }
  const ws = new WebSocket(pages[0].webSocketDebuggerUrl)
  socket = ws
  await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }))
  let id = 0
  const pending = new Map<number, (m: any) => void>()
  ws.addEventListener('message', event => {
    const m = JSON.parse(String(event.data))
    if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id) }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a: any) => a.value || a.description).join(' '))
  })
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => {
    const n = ++id
    pending.set(n, m => m.error ? reject(Error(method + ' ' + JSON.stringify(m.error))) : resolve(m.result))
    ws.send(JSON.stringify({ id: n, method, params }))
    setTimeout(() => { if (pending.delete(n)) reject(Error(method + ' timed out')) }, 60000).unref()
  })
  const evaluate = async (expression: string) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  const waitFor = async (expression: string, ms = 20000) => {
    for (let t = 0; t < ms; t += 100) { if (await evaluate(expression)) return; await pause(100) }
    throw Error('timed out waiting for ' + expression)
  }
  await send('Runtime.enable')
  await send('Page.enable')

  // In-page helpers: find the R3F root through the dev server's shared module, set controls
  // through React's native value setters, and hold the train.
  const helpers = `window.__nb01 = {
    async root() {
      const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('@react-three_fiber.js'))
      const fiber = await import(url)
      window.__nb01.fiber = fiber
      for (let i = 0; i < 100; i++) {  // the canvas mounts before its root is registered
        const root = fiber._roots.get(document.querySelector('.nocturne-stage canvas'))
        if (root) return root.store
        await new Promise(r => setTimeout(r, 100))
      }
      throw new Error('no R3F root for the Nocturne canvas')
    },
    choose(selector, value) {
      const el = document.querySelector(selector)
      if (!el) return false
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, value)
      el.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    },
    holdTrain(x) {
      const train = window.__nb01.store.getState().scene.getObjectByName('district-train')
      Object.defineProperty(train, 'visible', { get: () => x !== null, set() {}, configurable: true })
      Object.defineProperty(train.position, 'x', { get: () => x ?? -6.4, set() {}, configurable: true })
    },
    frameCost(frames) {
      const { gl } = window.__nb01.store.getState()
      return new Promise(resolve => {
        let n = -1, stop
        stop = window.__nb01.fiber.addAfterEffect(() => {
          if (n === -1) { gl.info.autoReset = false; gl.info.reset() }
          if (++n === frames) {
            stop(); const r = { calls: gl.info.render.calls / frames, triangles: gl.info.render.triangles / frames }
            gl.info.autoReset = true; resolve(r)
          }
        })
      })
    },
    memory() { const { gl } = window.__nb01.store.getState(); return { geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs.length } },
    lights() {
      // World matrices of every code-driven light on and around the crossing.
      const { scene } = window.__nb01.store.getState(); scene.updateMatrixWorld(true)
      const m = new scene.matrixWorld.constructor(), rows = []
      scene.traverse(o => {
        if (!o.isInstancedMesh) return
        const rib = o.name === 'nocturne-steel', chevron = o.name === 'district-lamps' && o.count === 56 && o.parent === scene
        const segment = /^nocturne-bridge\\d$/.test(o.name), trainLamp = o.name === 'district-lamps' && o.parent?.name === 'district-train'
        if (!rib && !chevron && !segment && !trainLamp) return
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m)
          if (!trainLamp) m.premultiply(o.matrixWorld)
          const e = m.elements
          if (rib && !(Math.abs(e[13] - 4.39) < 1e-6 && Math.abs(e[14] + 8) < 1e-6)) continue
          rows.push({ name: chevron ? 'chevron' : rib ? 'nocturne-steel-rib' : trainLamp ? 'train-lamp' : o.name, matrix: Array.from(e, v => +v.toFixed(5)) })
        }
      })
      return rows
    },
  }`

  const cases = [
    { name: 'standard-idle', width: 1152, height: 720, quality: 'standard', manual: false, train: null },
    { name: 'standard-lit-train', width: 1152, height: 720, quality: 'standard', manual: true, train: 4.5 },
    { name: 'high-lit-train', width: 1152, height: 720, quality: 'high', manual: true, train: 4.5 },
    { name: 'low-portrait-idle', width: 390, height: 844, quality: 'low', manual: false, train: null },
    { name: 'detail-lit-train', width: 2304, height: 1440, quality: 'standard', manual: true, train: 4.5, clip: { x: 580, y: 430, width: 1150, height: 420 } },
    { name: 'detail-idle', width: 2304, height: 1440, quality: 'standard', manual: false, train: null, clip: { x: 580, y: 430, width: 1150, height: 420 } },
  ] as const
  const url = `http://127.0.0.1:${port}/`
  const openNocturne = async (c: typeof cases[number]) => {
    await send('Emulation.setDeviceMetricsOverride', { width: c.width, height: c.height, deviceScaleFactor: 1, mobile: false })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await send('Page.navigate', { url })
    await waitFor('!!document.querySelector("select")')
    await evaluate(helpers)
    await evaluate(`__nb01.choose('#graphics-quality', ${JSON.stringify(c.quality)}) || true`)
    await evaluate(`__nb01.choose('select:has(option[value="nocturne"])', 'nocturne')`)
    await waitFor('!!document.querySelector(".nocturne-stage canvas")')
    await evaluate('__nb01.root().then(store => { __nb01.store = store; return true })')
    if (label === 'after') await waitFor('!!__nb01.store.getState().scene.getObjectByName("crossing-bridge")')
    if (c.manual) {
      await evaluate('document.querySelectorAll("details").forEach(d => d.open = true); true')
      await waitFor('!!document.querySelector("#nocturne-lighting-mode")')
      await evaluate(`__nb01.choose('#nocturne-lighting-mode', 'manual')`)
    }
    await evaluate(`__nb01.holdTrain(${c.train})`)
    await evaluate(`(() => { const s = document.createElement('style'); s.textContent = '.experience-controls,.audio-feedback,.experience-toolbar{display:none!important}'; document.head.appendChild(s); return true })()`)
    await pause(3000)
  }

  for (const c of cases) {
    await openNocturne(c)
    const quality = await evaluate(`document.querySelector('#graphics-quality')?.value`)
    const mode = await evaluate(`document.querySelector('#nocturne-lighting-mode')?.value ?? 'audio'`)
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90, ...('clip' in c ? { clip: { ...c.clip, scale: 1 } } : {}) })
    await writeFile(join(out, c.name + '.jpg'), Buffer.from(shot.data, 'base64'))
    const cost = await evaluate('__nb01.frameCost(30)')
    report.cases.push({ name: c.name, viewport: [c.width, c.height], quality, mode, train: c.train, cost, memory: await evaluate('__nb01.memory()') })
    if (c.name === 'standard-lit-train') report.lights = await evaluate('__nb01.lights()')
    console.log(c.name, quality, mode, JSON.stringify(cost))
  }

  // Lights must sit exactly where the guides captured them before NB01.
  const expected = guides.emitters.map((d: any) => ({ name: d.name, matrix: d.matrix }))
  const key = (d: any) => d.name + ':' + d.matrix.map((v: number) => v.toFixed(4)).join(',')
  const live = new Set(report.lights.filter((d: any) => d.name !== 'train-lamp').map(key))
  const missing = expected.filter((d: any) => !live.has(key(d)))
  report.parity = { emitters: expected.length, matched: expected.length - missing.length, missing: missing.slice(0, 5), trainLamps: report.lights.filter((d: any) => d.name === 'train-lamp').length }
  if (label === 'after') {
    const before = JSON.parse(await readFile('docs/evidence/nocturne/nb01/before/report.json', 'utf8'))
    report.parity.identicalToBefore = JSON.stringify(before.lights) === JSON.stringify(report.lights)
  }

  // Leaving and re-entering the landscape must not accumulate GPU resources.
  const switching: unknown[] = []
  await openNocturne(cases[0])
  for (let round = 0; round < 3; round++) {
    switching.push(await evaluate('__nb01.memory()'))
    await evaluate(`__nb01.choose('select:has(option[value="nocturne"])', 'bloom')`)
    await pause(2500)
    await evaluate(`__nb01.choose('select:has(option[value="nocturne"])', 'nocturne')`)
    await waitFor('!!document.querySelector(".nocturne-stage canvas")')
    await evaluate('__nb01.root().then(store => { __nb01.store = store; return true })')
    if (label === 'after') await waitFor('!!__nb01.store.getState().scene.getObjectByName("crossing-bridge")')
    await pause(2500)
  }
  switching.push(await evaluate('__nb01.memory()'))
  report.switching = switching
  console.log('parity', JSON.stringify(report.parity), 'switching', JSON.stringify(switching), 'errors', errors.length)
} finally {
  socket?.close()
  browser.kill()
  server.kill()
}
await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 1) + '\n')
