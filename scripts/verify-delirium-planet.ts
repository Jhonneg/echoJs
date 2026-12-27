// Delirium's planet, tide and wave, checked in headless Brave on a throwaway copy of the project.
// The real scene is mounted unchanged. Its clock is replaced, so a check can ask for exact frames of
// the generated song and always gets the same pictures. The copy is deleted at the end.
//   node scripts/verify-delirium-planet.ts shots <dir>   stills through the song, five sizes, reduced motion
//   node scripts/verify-delirium-planet.ts flash <dir>   flashing in the song and in a harsh 174 bpm case
//   node scripts/verify-delirium-planet.ts speed <dir>   GPU time beside an earlier version, taking turns
//   node scripts/verify-delirium-planet.ts life <dir>    resizing, a lost graphics context, reopening
//   node scripts/verify-delirium-planet.ts video <dir>   the build, drop and planet with sound (needs ffmpeg)
// Options: --source <dir> checks another copy of the project; --base <git ref> is the earlier version
// for flash and speed (HEAD if left out). Each mode writes <dir>/<mode>.json and exits 1 on a failure.
// Timings are headless; they don't replace a look in a normal window with real music.
import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, normalize, resolve } from 'node:path'
import { promisify } from 'node:util'
import type { FlashReport } from '../src/dev/neonCity/flashMeter.ts'
import { analyse, hammering } from '../src/dev/neonCity/offline.ts'
import { SECTIONS, SONG_RATE, SONG_SECONDS, songFile, songSamples } from '../src/dev/neonCity/testSong.ts'

const usage = 'usage: verify-delirium-planet.ts <shots|flash|speed|life|video> <output-dir> [--source <dir>] [--base <git ref>]'
const words = process.argv.slice(2), option = (name: string, otherwise: string) => {
  const at = words.indexOf(name)
  if (at < 0) return otherwise
  const [, value] = words.splice(at, 2)
  if (!value) throw Error(usage)
  return value
}
const repo = resolve(import.meta.dirname, '..'), source = resolve(option('--source', repo)), baseRef = option('--base', 'HEAD')
const [mode, folder] = words
if (!['shots', 'flash', 'speed', 'life', 'video'].includes(mode) || !folder || words.length > 2) throw Error(usage)
const out = resolve(folder), exec = promisify(execFile)

// Silence before the song is the bay at rest; the silence after it lets the planet leave.
const FPS = 60, LEAD = 2.5, TAIL = 14
const at = (songSeconds: number) => Math.round((LEAD + songSeconds) * FPS)
const DROP = SECTIONS.drop, LAST = at(SONG_SECONDS + TAIL) - 2

// Runs in the page before anything else. performance.now and requestAnimationFrame belong to the check
// from here on. It also counts live graphics objects, reads the uniforms the scene uploads and can
// skip drawing, which makes it quick to move along the song.
const clock = `(() => {
  const native = window.requestAnimationFrame.bind(window), realNow = performance.now.bind(performance)
  const C = window.__check = { frames: [], at: 0, mute: false, draws: 0, live: {}, contexts: [], uniforms: {}, held: {}, native, realNow }
  let now = 0, queue = new Map(), id = 0
  performance.now = () => now
  window.requestAnimationFrame = callback => { queue.set(++id, callback); return id }
  window.cancelAnimationFrame = n => { queue.delete(n) }
  const GL = WebGL2RenderingContext.prototype
  for (const kind of ['Texture', 'Framebuffer', 'Renderbuffer', 'Buffer', 'Program', 'VertexArray']) {
    const create = GL['create' + kind], remove = GL['delete' + kind], seen = new WeakSet()
    C.live[kind] = 0
    GL['create' + kind] = function (...a) { const made = create.apply(this, a); if (made) { seen.add(made); C.live[kind]++ } return made }
    GL['delete' + kind] = function (thing) { if (thing && seen.delete(thing)) C.live[kind]--; return remove.call(this, thing) }
  }
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const draw = GL[name]
    GL[name] = function (...a) { C.draws++; if (!C.mute) return draw.apply(this, a) }
  }
  const names = new WeakMap(), locate = GL.getUniformLocation
  GL.getUniformLocation = function (program, name) { const spot = locate.call(this, program, name); if (spot) names.set(spot, name); return spot }
  for (const kind of ['uniform2f', 'uniform3f', 'uniform4f', 'uniform2fv', 'uniform3fv', 'uniform4fv']) {
    const set = GL[kind]
    GL[kind] = function (spot, ...v) { const name = spot && names.get(spot); if (name === 'bay' || name === 'wave') C.uniforms[name] = Array.from(typeof v[0] === 'number' ? v : v[0]); return set.call(this, spot, ...v) }
  }
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const gl = getContext.call(this, type, ...rest)
    if (type === 'webgl2' && gl && !C.contexts.includes(gl)) {
      C.contexts.push(gl)
      // Nothing made before a loss survives it, and nobody deletes it one by one.
      this.addEventListener('webglcontextlost', () => { C.beforeLoss = { ...C.live }; for (const kind in C.live) C.live[kind] = 0 }, true)
    }
    return gl
  }
  C.gl = () => C.contexts.filter(gl => gl.canvas.isConnected).at(-1)
  C.read = () => C.frames[C.at]
  // One picture. Without \`still\` the song moves on by one frame.
  const tick = C.tick = still => {
    if (!still && C.at < C.frames.length - 1) C.at++
    if (C.frames.length) now = C.frames[C.at].updatedAtSeconds * 1000
    const running = queue; queue = new Map()
    for (const callback of running.values()) callback(now)
  }
  const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r() }; c.port2.postMessage(0) })
  const state = () => ({ at: C.at, bay: C.uniforms.bay ?? null, wave: C.uniforms.wave ?? null })
  C.state = state
  // Move to a frame without drawing it, keeping the story on the way.
  C.skipTo = async frame => {
    const story = []
    C.mute = true
    for (let n = 0; C.at < frame && C.at < C.frames.length - 1; n++) { tick(); story.push(state()); if (n % 60 === 59) await breathe() }
    C.mute = false
    return story
  }
  const copy = () => {
    const canvas = C.gl().canvas, c = new OffscreenCanvas(canvas.width, canvas.height)
    c.getContext('2d', { willReadFrequently: true }).drawImage(canvas, 0, 0)
    return c
  }
  // Pictures are read in the task that drew them, while the canvas still holds them.
  C.save = async (name, type = 'image/png') => { tick(true); const c = copy(); const r = await fetch('/save/' + name, { method: 'POST', body: await c.convertToBlob({ type, quality: .95 }) }); if (!r.ok) throw Error('could not save ' + name) }
  const pixels = c => c.getContext('2d').getImageData(0, 0, c.width, c.height)
  C.hold = name => { tick(true); C.held[name] = pixels(copy()); return C.describe(name) }
  C.describe = name => {
    const { data, width, height } = C.held[name]; let sum = 0, squares = 0
    for (let i = 0; i < data.length; i += 4) { const y = .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]; sum += y; squares += y * y }
    const n = data.length / 4; return { size: width + ' × ' + height, spread: +Math.sqrt(squares / n - (sum / n) ** 2).toFixed(2), mean: +(sum / n).toFixed(2) }
  }
  // The share of pixels that differ by more than a rounding step.
  C.differ = (a, b) => {
    const A = C.held[a], B = C.held[b]; if (A.data.length !== B.data.length) return 1; let n = 0
    for (let i = 0; i < A.data.length; i += 4) if (Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2])) > 2) n++
    return n / (A.data.length / 4)
  }
  C.film = async (to, every, name) => {
    let n = 0
    while (C.at < to && C.at < C.frames.length - 1) {
      C.mute = true; for (let i = 1; i < every; i++) tick(); C.mute = false; tick()
      const c = copy(), r = await fetch('/film/' + name, { method: 'POST', body: await c.convertToBlob({ type: 'image/jpeg', quality: .95 }) })
      if (!r.ok) throw Error('could not film')
      n++
    }
    return n
  }
  C.measure = async (to, meter) => {
    const canvas = C.gl().canvas, c = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d', { willReadFrequently: true })
    while (C.at < to && C.at < C.frames.length - 1) { tick(); c.drawImage(canvas, 0, 0); meter.add(c.getImageData(0, 0, canvas.width, canvas.height).data); if (C.at % 4 === 0) await breathe() }
    return meter.reports
  }
  // Times pictures on the GPU, one lap each.
  C.stopwatch = () => {
    const gl = C.gl(), timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'), waiting = [], rows = []
    if (!timer) throw Error('no GPU timer')
    // Reading a pixel of a tiny buffer makes the card finish everything before it, so no time spent
    // on, or waiting for, anyone else's picture is counted. The scene's own bindings are put back.
    const spot = gl.createFramebuffer(), dot = gl.createRenderbuffer(), one = new Uint8Array(4), bind = GL.bindFramebuffer
    const wasDot = gl.getParameter(gl.RENDERBUFFER_BINDING), wasSpot = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
    gl.bindRenderbuffer(gl.RENDERBUFFER, dot); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, 1, 1); gl.bindRenderbuffer(gl.RENDERBUFFER, wasDot)
    bind.call(gl, gl.DRAW_FRAMEBUFFER, spot); gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, dot); bind.call(gl, gl.DRAW_FRAMEBUFFER, wasSpot)
    const finish = () => {
      const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      bind.call(gl, gl.READ_FRAMEBUFFER, spot); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); bind.call(gl, gl.READ_FRAMEBUFFER, was)
    }
    return {
      rows, waiting,
      lap(n) {
        finish()
        const query = gl.createQuery(), began = realNow()
        gl.beginQuery(timer.TIME_ELAPSED_EXT, query); tick(); gl.endQuery(timer.TIME_ELAPSED_EXT)
        const cpu = realNow() - began
        finish()
        waiting.push({ query, n, cpu })
      },
      collect() {
        const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT)
        while (waiting.length && (disjoint || gl.getQueryParameter(waiting[0].query, gl.QUERY_RESULT_AVAILABLE))) {
          const { query, ...row } = waiting.shift()
          if (!disjoint) rows.push({ gpu: gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6, ...row })
          gl.deleteQuery(query)
        }
      },
    }
  }
})()`

const harness = `import { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import DeliriumScene from './scenes/delirium/DeliriumScene'
import { createFlashMeter } from ${JSON.stringify(join(repo, 'src/dev/neonCity/flashMeter.ts'))}

const C = (window as any).__check, asked = new URLSearchParams(location.search)
const root = createRoot(document.getElementById('root')!)
C.mount = () => root.render(<Suspense fallback={null}><DeliriumScene quality={asked.get('quality') as any ?? 'standard'} reactivity={1} musicFeatures={{ read: C.read } as any} /></Suspense>)
C.unmount = () => root.render(null)
C.flashes = (to: number) => { const { width, height } = C.gl().canvas; return C.measure(to, createFlashMeter(width, height, 4, ${FPS})) }
// Ready once every model is loaded and a whole picture has been drawn.
C.ready = async () => {
  for (const end = C.realNow() + 20000; C.realNow() < end;) {
    const before = C.draws
    C.tick(true)
    if (C.gl() && C.draws - before > 8) { C.tick(true); return true }
    await new Promise(r => setTimeout(r, 40))
  }
  throw Error('The scene did not draw')
}
// JSON has no infinities, so they travel as words.
fetch('/frames/' + (asked.get('frames') ?? 'song')).then(r => r.text()).then(text => {
  C.frames = JSON.parse(text, (_, v) => v === '-inf' ? -Infinity : v === '+inf' ? Infinity : v)
  C.mount()
  C.loaded = true
})
`

const pause = (ms: number) => new Promise(r => setTimeout(r, ms))
const report: Record<string, unknown> = { mode, source: 'Production build of a throwaway copy, fresh headless Brave profiles. Generated audio only, analysed by the app and stepped frame by frame.' }
const problems: string[] = [], notes: string[] = []
const check = (what: string, passed: boolean, detail = '') => {
  notes.push(`${passed ? 'pass' : 'FAIL'}  ${what}${detail && ` (${detail})`}`)
  if (!passed) problems.push(`${what}${detail && ` (${detail})`}`)
}
const percent = (v: number) => `${(v * 100).toFixed(2)}%`

const temporary = await mkdtemp(join(tmpdir(), 'echo-delirium-planet-'))
const children = new Set<ChildProcess>()
const start = (command: string, args: string[], options: Parameters<typeof spawn>[2]) => {
  const child = spawn(command, args, options)
  children.add(child); child.once('exit', () => children.delete(child))
  return child
}

/** A production build of one version with the harness page beside it. */
async function build(name: 'new' | 'base') {
  const copy = join(temporary, name)
  await mkdir(copy)
  if (name === 'new') await Promise.all(['src', 'public/models/delirium', 'package.json'].map(item => cp(join(source, item), join(copy, item), { recursive: true })))
  else {
    const tar = join(temporary, 'base.tar')
    await exec('git', ['-C', repo, 'archive', '--output', tar, baseRef, 'src', 'public/models/delirium', 'package.json'])
    await exec('tar', ['-xf', tar, '-C', copy])
    await rm(tar)
  }
  await symlink(join(repo, 'node_modules'), join(copy, 'node_modules'))
  await Promise.all([
    writeFile(join(copy, 'src/__check.tsx'), harness),
    writeFile(join(copy, 'check.html'), `<!doctype html><html lang="en"><head><meta charset="UTF-8"><title>Delirium check</title><link rel="icon" href="data:,"><script>${clock}</script></head><body><div id="root"></div><script type="module" src="./src/__check.tsx"></script></body></html>`),
    writeFile(join(copy, 'check.config.mjs'), `import react from '@vitejs/plugin-react'
export default { base: './', plugins: [react()], cacheDir: ${JSON.stringify(join(copy, '.vite'))}, logLevel: 'error', build: { outDir: 'dist', copyPublicDir: false, reportCompressedSize: false, chunkSizeWarningLimit: 1e5, rollupOptions: { input: 'check.html' } } }`),
  ])
  await exec(process.execPath, [join(repo, 'node_modules/vite/bin/vite.js'), 'build', '--config', 'check.config.mjs'], { cwd: copy, maxBuffer: 1 << 24 })
}

const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' }
let film: ChildProcess | undefined
const features: Record<string, string> = {}
function serve() {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url!, 'http://localhost'), path = normalize(decodeURIComponent(pathname))
    const answer = (status: number, body: string | Buffer = '', type = 'text/plain') => { response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }); response.end(body) }
    try {
      if (request.method === 'POST') {
        const parts: Buffer[] = []
        for await (const part of request) parts.push(part as Buffer)
        const body = Buffer.concat(parts)
        if (path.startsWith('/save/')) await writeFile(join(out, path.slice(6).replaceAll('/', '-')), body)
        else if (film?.stdin && !film.stdin.write(body)) await new Promise(r => film!.stdin!.once('drain', r))
        return answer(200)
      }
      if (path.startsWith('/frames/')) return features[path.slice(8)] ? answer(200, features[path.slice(8)], 'application/json') : answer(404)
      const [, version, ...rest] = path.split('/'), file = rest.join('/')
      if (version === 'pair') return answer(200, '<!doctype html><title>Delirium check</title><link rel="icon" href="data:,"><style>html,body{margin:0;height:100%;overflow:hidden}iframe{position:absolute;inset:0;width:100%;height:100%;border:0}</style>', 'text/html')
      if (version !== 'new' && version !== 'base') return answer(404)
      for (const place of ['dist', 'public']) {
        try { return answer(200, await readFile(join(temporary, version, place, file)), types[extname(file)] ?? 'application/octet-stream') } catch { /* try the next place */ }
      }
      answer(404)
    } catch (error) { answer(500, String(error)) }
  })
  return new Promise<{ server: Server, port: number }>(r => server.listen(0, '127.0.0.1', () => r({ server, port: (server.address() as { port: number }).port })))
}

let port = 0
/** One browser of its own with one page. `visitor` gets the page's controls; the browser closes afterwards. */
async function browse<T>(label: string, visitor: (page: Page) => Promise<T>): Promise<T> {
  const profile = join(temporary, `profile-${label}`)
  await mkdir(profile)
  const browser = start(process.env.ECHO_BROWSER || 'brave', ['--headless', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--no-sandbox', '--disable-dev-shm-usage', '--no-first-run', '--disk-cache-size=1', '--disable-component-update', '--disable-gpu-shader-disk-cache',
    `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], { stdio: 'ignore' })
  const closed = new Promise(r => browser.once('exit', r))
  let socket: WebSocket | undefined
  try {
    let target = ''
    for (let i = 0; i < 200 && !target; i++) {
      try {
        const debug = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]
        target = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json() as { type: string, webSocketDebuggerUrl: string }[]).find(p => p.type === 'page')?.webSocketDebuggerUrl ?? ''
      } catch { /* still starting */ }
      if (!target) await pause(100)
    }
    if (!target) throw Error('The browser did not start')
    const ws = socket = new WebSocket(target)
    await new Promise(r => ws.addEventListener('open', r, { once: true }))
    let id = 0
    const pending = new Map<number, (m: any) => void>()
    // three.js reports a lost and restored context; the life check causes one on purpose. The clock
    // warning comes from React Three Fiber and appears in every landscape.
    const complain = (text: string) => { if (!/favicon|Context (Lost|Restored)|THREE\.Clock: This module has been deprecated|willReadFrequently|GPU stall due to ReadPixels/i.test(text)) problems.push(`page (${label}): ${text.slice(0, 1500)}`) }
    ws.addEventListener('message', event => {
      const m = JSON.parse(String(event.data)), p = m.params
      if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id) }
      else if (m.method === 'Runtime.exceptionThrown') complain(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text)
      else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(p.type)) complain(p.args.map((a: any) => a.value ?? a.description).join(' '))
      else if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(p.entry.level)) complain(`${p.entry.text} ${p.entry.url ?? ''}`)
    })
    const send = (method: string, params = {}, ms = 30000) => new Promise<any>((done, fail) => {
      const n = ++id, late = setTimeout(() => { if (pending.delete(n)) fail(Error(`${label}: ${method} timed out`)) }, ms)
      pending.set(n, m => { clearTimeout(late); if (m.error) fail(Error(`${method}: ${m.error.message}`)); else done(m.result) })
      ws.send(JSON.stringify({ id: n, method, params }))
    })
    const run = async (expression: string, ms = 30000) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true }, ms)
      if (r.exceptionDetails) throw Error(`${label}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`)
      return r.result.value
    }
    const until = async (expression: string, what: string, ms = 20000) => {
      for (const end = Date.now() + ms; Date.now() < end; await pause(50)) if (await run(expression)) return
      throw Error(`${label}: timed out waiting for ${what}`)
    }
    const size = (width: number, height: number, deviceScaleFactor = 1) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
    const visit = async (path: string) => { await send('Page.navigate', { url: 'about:blank' }); await until('location.href === "about:blank"', 'the blank page'); await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` }) }
    const open = async (query: string, version = 'new') => { await visit(`/${version}/check.html?${query}`); await until('window.__check?.loaded === true', 'the page'); await run('__check.ready()') }
    for (const domain of ['Runtime', 'Log', 'Page']) await send(`${domain}.enable`)
    await size(1600, 900)
    return await visitor({ send, run, until, size, visit, open })
  } finally {
    socket?.close()
    browser.kill()
    await Promise.race([closed, pause(4000).then(() => { browser.kill('SIGKILL'); return closed })])
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}
interface Page {
  send(method: string, params?: object, ms?: number): Promise<any>
  run(expression: string, ms?: number): Promise<any>
  until(expression: string, what: string, ms?: number): Promise<void>
  size(width: number, height: number, deviceScaleFactor?: number): Promise<unknown>
  visit(path: string): Promise<void>
  open(query: string, version?: string): Promise<void>
}
interface Picture { size: string, spread: number, mean: number }
interface Moment { at: number, bay: number[] | null, wave: number[] | null }
const seconds = (frame: number) => +(frame / FPS - LEAD).toFixed(2)
const onCard = async (page: Page) => {
  const gpu = await page.run(`(() => { const gl = (window.__check ?? window.frames[0].__check).gl(), info = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })()`)
  report.gpu = gpu
  check('drawn by the graphics card', !/swiftshader|llvmpipe/i.test(gpu), gpu)
}

/** What the song did to the bay, from the uniforms the scene uploaded. */
function tellStory(story: Moment[]) {
  const seen = story.filter(m => m.bay && m.wave) as { at: number, bay: number[], wave: number[] }[]
  if (!seen.length) { check('the scene reports a planet, a tide and a wave', false); return }
  const when = (from: number, to: number) => seen.filter(m => seconds(m.at) >= from && seconds(m.at) < to), most = (rows: typeof seen, of: (m: typeof seen[number]) => number) => Math.max(0, ...rows.map(of))
  const rest = when(-LEAD + .3, 0), late = when(DROP - 1.5, DROP), after = when(DROP, DROP + 6), before = when(0, DROP), end = seen.slice(-30)
  const first = (rows: typeof seen, of: (m: typeof seen[number]) => boolean) => { const m = rows.find(of); return m ? +(seconds(m.at) - DROP).toFixed(2) : null }
  const waves = seen.filter((m, i) => m.wave[1] > .3 && !(seen[i - 1]?.wave[1] > .3)).map(m => seconds(m.at))
  let jump = 0
  for (let i = 1; i < seen.length; i++) for (let k = 0; k < 3; k++) jump = Math.max(jump, Math.abs(seen[i].bay[k] - seen[i - 1].bay[k]))
  report.story = {
    tideOutLateInBuild: most(late, m => m.bay[2]), planetInWaterLateInBuild: most(late, m => m.bay[1]), planetInSkyBeforeDrop: most(before, m => m.bay[0]),
    planetHalfUpAfterDrop: first(when(DROP, SONG_SECONDS), m => m.bay[0] > .5), highestWave: most(after, m => m.wave[1]), wavesAt: waves, largestStepInOneFrame: +jump.toFixed(4),
    planetLeftAt: seconds(seen.findLast(m => m.bay[0] > .02)?.at ?? 0), everyHalfSecond: seen.filter(m => m.at % 30 === 0).map(m => [seconds(m.at), ...m.bay.map(v => +v.toFixed(3)), ...m.wave.map(v => +v.toFixed(2))]),
  }
  check('the bay is at rest before the song', most(rest, m => Math.max(...m.bay, m.wave[1])) < .01)
  check('the tide goes out in the build', most(late, m => m.bay[2]) > .3 && most(late, m => m.bay[1]) > .3, `tide ${most(late, m => m.bay[2]).toFixed(2)}, planet in the water ${most(late, m => m.bay[1]).toFixed(2)}`)
  check('the sky keeps the secret until the drop', most(before, m => m.bay[0]) < .2, `at most ${most(before, m => m.bay[0]).toFixed(2)}`)
  check('the planet fills the sky after the drop', most(after, m => m.bay[0]) > .8, `${most(after, m => m.bay[0]).toFixed(2)}, half up after ${first(after, m => m.bay[0] > .5) ?? '–'} s`)
  check('a wave comes in on the drop', most(after, m => m.wave[1]) > .5, `${most(after, m => m.wave[1]).toFixed(2)}, waves at ${waves.join(', ') || '–'} s`)
  check('everything settles after the song', end.every(m => Math.max(...m.bay, m.wave[1]) < .03), end.length ? end.at(-1)!.bay.map(v => v.toFixed(3)).join(', ') : '')
  check('nothing snaps', jump < .12, `largest change in one frame ${jump.toFixed(3)}`)
}

async function shots() {
  const pictures: Record<string, Picture & { story: Moment }> = {}
  const take = async (page: Page, name: string, frame: number) => {
    const story = await page.run(`__check.skipTo(${frame})`, 60000) as Moment[]
    const picture = await page.run(`__check.hold(${JSON.stringify(name)})`) as Picture
    await page.run(`__check.save(${JSON.stringify(`${name}.png`)})`)
    pictures[name] = { ...picture, story: await page.run('__check.state()') }
    check(`${name} has a picture`, picture.spread > 8, `${picture.size}, brightness spread ${picture.spread}`)
    return story
  }
  const moments: [string, number][] = [['1-rest', at(-1)], ['2-build', at(DROP - .4)], ['3-drop-0.3s', at(DROP + .3)], ['4-drop-1s', at(DROP + 1)], ['5-drop-2.2s', at(DROP + 2.2)], ['6-drop-4s', at(DROP + 4)], ['7-planet-gone', LAST]]
  const sized = (name: string, width: number, height: number, dpr: number, quality: string) => browse(name, async page => {
    await page.size(width, height, dpr)
    await page.open(`quality=${quality}`)
    for (const [what, frame] of [['rest', at(-1)], ['build', at(DROP - .4)], ['drop', at(DROP + 2.2)]] as const) await take(page, `${name}-${what}`, frame)
  })
  await Promise.all([
    browse('desktop', async page => {
      await page.open('quality=standard')
      await onCard(page)
      const story: Moment[] = []
      for (const [name, frame] of moments) story.push(...await take(page, name, frame))
      tellStory(story)
      const gone = await page.run(`__check.differ('1-rest', '7-planet-gone')`), planet = await page.run(`__check.differ('1-rest', '6-drop-4s')`)
      report.changedFromRest = { fourSecondsAfterDrop: planet, afterTheSong: gone }
    }),
    sized('high-1920', 1920, 1080, 1, 'high'), sized('low-1600', 1600, 900, 1, 'low'), sized('phone', 390, 844, 2, 'standard'), sized('wide', 2560, 1080, 1, 'standard'),
    browse('reduced', async page => {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      await page.open('quality=standard')
      // Under reduced motion the scene only draws when asked, so these come from the screen.
      const shoot = async () => { await pause(250); return (await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data as string }
      const stills: string[] = []
      for (const frame of [at(-1), at(DROP - .4), at(DROP + 2.2), LAST]) { await page.run(`__check.skipTo(${frame})`, 60000); stills.push(await shoot()) }
      await writeFile(join(out, 'reduced-motion.png'), Buffer.from(stills[2], 'base64'))
      check('reduced motion shows the same picture all through the song', stills.every(png => png === stills[0]))
      check('reduced motion has a picture', stills[0].length > 200000, `${Math.round(stills[0].length * .75 / 1024)} kB`)
    }),
  ])
  report.pictures = pictures
  const sheet = async (names: string[], columns: number, tile: string, file: string) => {
    const inputs = names.flatMap(n => ['-i', join(out, `${n}.png`)]), n = names.length, [w, h] = tile.split('x')
    const scaled = names.map((_, i) => `[${i}]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:-1:-1[s${i}]`).join(';')
    const layout = names.map((_, i) => `${i % columns * Number(w)}_${Math.floor(i / columns) * Number(h)}`).join('|')
    await exec('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', `${scaled};${names.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${n}:layout=${layout}:fill=black`, '-frames:v', '1', '-q:v', '3', join(out, file)])
  }
  try {
    await sheet(moments.map(m => m[0]), 2, '960x540', 'sheet-song.jpg')
    await sheet(['high-1920', 'low-1600', 'wide', 'phone'].flatMap(n => ['rest', 'build', 'drop'].map(m => `${n}-${m}`)), 3, '640x360', 'sheet-sizes.jpg')
  } catch (error) { report.sheets = `not made: ${String(error).slice(0, 200)}` }
}

async function flash() {
  // The song is cut in two so its halves can run side by side. They overlap by two seconds, longer
  // than the one second a flash is counted over.
  const end = at(SONG_SECONDS + 6), middle = at(DROP + 1)
  const jobs = (['new', 'base'] as const).flatMap(version => [
    { version, frames: 'song', from: at(0) - 30, to: middle }, { version, frames: 'song', from: middle - 2 * FPS, to: end }, { version, frames: 'hammer', from: 1, to: 1e9 },
  ])
  const results = await Promise.all(jobs.map((job, i) => browse(`flash-${i}`, async page => {
    await page.open(`quality=standard&frames=${job.frames}`, job.version)
    if (!i) await onCard(page)
    await page.run(`__check.skipTo(${job.from})`, 60000)
    const reports = await page.run(`__check.flashes(${job.to})`, 240000) as Record<'general' | 'red', FlashReport>
    return { ...job, reports }
  })))
  const flashes: Record<string, unknown> = {}
  for (const version of ['new', 'base'] as const) for (const frames of ['song', 'hammer']) for (const kind of ['general', 'red'] as const) {
    const parts = results.filter(r => r.version === version && r.frames === frames), worst = parts.reduce((a, b) => b.reports[kind].worstShare > a.reports[kind].worstShare ? b : a), r = worst.reports[kind]
    const place = r.worstAt === null ? null : +(frames === 'song' ? seconds(worst.from) + r.worstAt : r.worstAt).toFixed(2)
    flashes[`${version} ${frames} ${kind}`] = { ...r, worstAt: place, mostFlashes: Math.max(...parts.map(p => p.reports[kind].mostFlashes)) }
    if (version === 'new') check(`${frames}: ${kind === 'red' ? 'saturated red' : 'brightness'} flashing stays under the limit`, r.worstShare <= .25, `at most ${percent(r.worstShare)} of a 10° view flashes more than three times in a second${place === null ? '' : `, at ${place} s`}; limit 25%`)
  }
  report.base = baseRef
  report.flashes = flashes
}

// Runs in the page that holds both versions. In `both`, each screen frame draws one picture of each,
// taking turns to go first, so the card's changing clock affects them alike. `alone` plays one version
// at the screen's pace and returns how far apart its pictures were.
const pair = `window.both = async (count, warm = 12) => {
  const watches = ['new', 'base'].map(v => frames[v].__check.stopwatch())
  await new Promise(done => { let n = 0; const next = () => {
    if (n < count + warm) { for (const w of n % 2 ? [1, 0] : [0, 1]) watches[w].lap(n); n++ } else if (watches.every(w => !w.waiting.length) || n++ > count + warm + 120) return done()
    watches.forEach(w => w.collect()); requestAnimationFrame(next)
  }; requestAnimationFrame(next) })
  return watches.map(w => w.rows.filter(r => r.n >= warm))
}
window.alone = (version, count, warm = 12) => new Promise(done => { const gaps = []; let n = 0, last; const next = stamp => {
  if (n > warm) gaps.push(stamp - last)
  last = stamp
  if (n++ >= count + warm) return done(gaps)
  frames[version].__check.tick(); requestAnimationFrame(next)
}; requestAnimationFrame(next) })`

async function speed() {
  type Row = { gpu: number, cpu: number, n: number }
  const rank = (v: number[], q: number) => +[...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))].toFixed(2)
  // The planet stays for at least eight seconds after a drop, which leaves room for its late-frame runs.
  const states: [string, number][] = [['rest', at(-2.2)], ['build', at(DROP - 2.6)], ['wave', at(DROP + .4)], ['planet', at(DROP + 4)]], count = 60
  const table: Record<string, unknown>[] = []
  await browse('speed', async page => {
    for (const [width, height, quality] of [[1600, 900, 'standard'], [1600, 900, 'low'], [1600, 900, 'high'], [1920, 1080, 'standard']] as const) {
      await page.size(width, height)
      await page.visit('/pair')
      await page.until('document.readyState === "complete" && location.pathname === "/pair"', 'the page')
      await page.run(`${pair}; for (const v of ['new', 'base']) { const f = document.createElement('iframe'); f.name = v; f.src = '/' + v + '/check.html?quality=${quality}'; document.body.append(f) }`)
      for (const version of ['new', 'base']) {
        await page.until(`window.frames[${JSON.stringify(version)}]?.__check?.loaded === true`, version)
        await page.run(`window.frames[${JSON.stringify(version)}].__check.ready()`)
      }
      if (!table.length) await onCard(page)
      const late: Record<string, number> = {}
      for (const [state, frame] of states) {
        for (const version of ['new', 'base']) await page.run(`window.frames[${JSON.stringify(version)}].__check.skipTo(${frame}).then(() => 1)`, 60000)
        const [now, before] = await page.run(`both(${count})`) as [Row[], Row[]], story = await page.run('frames.new.__check.state()') as Moment
        const sum = (v: Row[]) => ({ gpuMedian: rank(v.map(r => r.gpu), .5), gpu95: rank(v.map(r => r.gpu), .95), cpuMedian: rank(v.map(r => r.cpu), .5), frames: v.length })
        const matched = now.flatMap(r => { const other = before.find(b => b.n === r.n); return other ? [r.gpu / other.gpu] : [] })
        const label = `${width} × ${height} ${quality} ${state}`, timed = Math.min(now.length, before.length) >= count * .8
        check(`${label} was timed`, timed, `${now.length} and ${before.length} frames`)
        if (!timed) continue
        const row = { size: `${width} × ${height}`, quality, state, new: sum(now), base: sum(before), timesBase: rank(matched, .5), bay: story.bay, wave: story.wave }
        table.push(row)
        // A frame at 60 a second lasts 16.7 ms. Leave most of it for the rest of the computer.
        check(`${label} leaves room for 60 frames a second`, row.new.gpu95 < 10, `GPU ${row.new.gpuMedian} ms, slowest 5% ${row.new.gpu95} ms; before ${row.base.gpuMedian} and ${row.base.gpu95} ms; ${row.timesBase} times as long`)
      }
      for (const version of ['new', 'base']) late[version] = (await page.run(`alone(${JSON.stringify(version)}, 90)`) as number[]).filter(gap => gap > 25).length
      table.push({ size: `${width} × ${height}`, quality, state: 'planet, playing alone', frames: 90, lateFrames: late })
      check(`${width} × ${height} ${quality} keeps up at 60 frames a second`, late.new <= Math.max(1, late.base), `${late.new} of 90 frames late, ${late.base} before`)
    }
  })
  report.base = baseRef
  report.speed = table
}

async function life() {
  await browse('life', async page => {
    const gl = '__check.gl()', settle = async (width: number, height: number) => {
      await page.until(`(() => { __check.tick(true); const c = ${gl}?.canvas; return !!c && Math.abs(c.clientWidth - ${width}) < 2 && Math.abs(c.clientHeight - ${height}) < 2 && Math.abs(c.width / c.height - ${width / height}) < .01 })()`, `a ${width} × ${height} picture`)
      await pause(150)
      await page.run('__check.tick(true)')
    }
    await page.open('quality=standard')
    await onCard(page)
    await page.run(`__check.skipTo(${at(DROP + 2)}).then(() => 1)`, 60000)
    await page.run(`__check.hold('before')`)
    const sizes: Record<string, Picture> = {}
    for (const [width, height] of [[844, 390], [390, 844], [2560, 1080], [1600, 900]]) {
      await page.size(width, height)
      await settle(width, height)
      const picture = sizes[`${width} × ${height}`] = await page.run(`__check.hold('size')`) as Picture
      check(`draws at ${width} × ${height}`, picture.spread > 8, `brightness spread ${picture.spread}`)
    }
    const resized = await page.run(`__check.differ('before', 'size')`) as number
    check('the picture returns after resizing', resized < .001, `${percent(resized)} of pixels differ`)

    await page.run(`(window.__loss = ${gl}.getExtension('WEBGL_lose_context')).loseContext()`)
    await page.until(`${gl}.isContextLost()`, 'the context to be lost')
    await pause(300)
    await page.run('__loss.restoreContext()')
    await page.until(`!${gl}.isContextLost()`, 'the context to come back')
    await pause(300)
    for (let i = 0; i < 4; i++) { await page.run('__check.tick(true)'); await pause(60) }
    await page.run(`__check.hold('restored')`)
    const restored = await page.run(`__check.differ('before', 'restored')`) as number
    check('the picture returns after a lost graphics context', restored < .001, `${percent(restored)} of pixels differ`)
    if (restored >= .001) await page.run(`__check.save('life-restored.png')`)

    // Leaving for another landscape and coming back.
    await page.open('quality=standard')
    const rounds: { live: Record<string, number>, contexts: number, heapMB: number }[] = []
    for (let round = 0; round < 5; round++) {
      if (round) { await page.run('__check.mount()'); await page.run('__check.ready()') }
      await page.run('for (let i = 0; i < 5; i++) __check.tick()')
      await page.send('HeapProfiler.collectGarbage')
      rounds.push(await page.run(`({ live: { ...__check.live }, contexts: __check.contexts.filter(gl => !gl.isContextLost()).length, heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) })`))
      await page.run('__check.unmount()')
      // React Three Fiber lets go of the renderer half a second after it is unmounted.
      await page.until(`__check.contexts.every(gl => gl.isContextLost())`, 'the graphics context to be released', 5000).catch(() => {})
      await pause(100)
    }
    report.rounds = rounds
    check('opening it five times leaves nothing behind', rounds.every((r, i) => r.contexts === 1 && (!i || Object.entries(r.live).every(([kind, n]) => n <= rounds[i - 1].live[kind]))), `contexts ${rounds.map(r => r.contexts).join(', ')}; objects ${rounds.map(r => Object.values(r.live).reduce((a, b) => a + b, 0)).join(', ')}`)
    // The harness keeps old contexts to inspect them, so some growth is its own.
    check('memory settles', rounds[4].heapMB - rounds[2].heapMB < 12, rounds.map(r => `${r.heapMB} MB`).join(', '))
  })
}

async function video() {
  const from = SECTIONS.build - 1, to = SECTIONS.breakdown + 2, rate = 30, file = join(out, 'planet.mp4'), song = join(temporary, 'song.wav')
  await writeFile(song, Buffer.from(await songFile().arrayBuffer()))
  film = start('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(rate), '-i', '-', '-ss', String(from), '-t', String(to - from), '-i', song,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', file], { stdio: ['pipe', 'ignore', 'inherit'] })
  const finished = new Promise<number>(r => film!.once('exit', code => r(code ?? 1)))
  const frames = await browse('video', async page => {
    await page.size(1280, 720)
    await page.open('quality=standard')
    await onCard(page)
    await page.run(`__check.skipTo(${at(from)}).then(() => 1)`, 60000)
    return await page.run(`__check.film(${at(to)}, ${FPS / rate}, 'planet')`, 240000) as number
  })
  film.stdin!.end()
  const code = await finished
  report.video = { file: 'planet.mp4', frames, seconds: frames / rate, songFrom: from, songTo: to }
  check('the video was made', code === 0 && Math.abs(frames - (to - from) * rate) <= 2, `${frames} frames`)
}

let server: Server | undefined
const began = Date.now()
const stop = () => { for (const child of children) child.kill('SIGKILL') }
process.once('SIGINT', () => { stop(); process.exit(130) })
try {
  await mkdir(out, { recursive: true })
  const text = (frames: unknown) => JSON.stringify(frames, (_, v) => v === -Infinity ? '-inf' : v === Infinity ? '+inf' : v)
  const samples = new Float32Array(Math.round((LEAD + SONG_SECONDS + TAIL) * SONG_RATE))
  samples.set(songSamples(), Math.round(LEAD * SONG_RATE))
  features.song = text(analyse(samples, SONG_RATE, FPS))
  if (mode === 'flash') features.hammer = text(hammering(12, FPS))
  await Promise.all([build('new'), ...mode === 'flash' || mode === 'speed' ? [build('base')] : []])
  ;({ server, port } = await serve())
  await { shots, flash, speed, life, video }[mode as 'shots']()
} catch (error) {
  problems.push(String((error as Error).stack ?? error).slice(0, 2500))
} finally {
  stop()
  server?.closeAllConnections()
  server?.close()
  await rm(temporary, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
report.tookSeconds = Math.round((Date.now() - began) / 1000)
report.checks = notes
report.problems = problems
await writeFile(join(out, `${mode}.json`), `${JSON.stringify(report, null, 1)}\n`)
console.log(notes.join('\n'))
if (problems.length) console.error(`\n${problems.length} problem${problems.length > 1 ? 's' : ''}:\n${problems.join('\n')}`)
console.log(`\n${mode}: ${problems.length ? 'FAILED' : 'passed'} in ${report.tookSeconds} s, ${join(out, `${mode}.json`)}`)
process.exit(problems.length ? 1 : 0)
