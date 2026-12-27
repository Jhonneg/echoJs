// Neon city page (/neon-city.html), driven in headless Brave on its own dev server.
//   node scripts/verify-neon-city.ts shots <dir>   stills at five sizes; motion and reduced motion
//   node scripts/verify-neon-city.ts speed <dir>   GPU time beside today's Nocturne, about a minute
//   node scripts/verify-neon-city.ts life <dir>    resizing, a lost graphics context, reloads
//   node scripts/verify-neon-city.ts music <dir>   the generated song heard live, and a flash count, about
//     a minute; music-live and music-flash run one half each
// Each writes <dir>/<mode>.json. Timings are headless; they don't replace a check in a normal window.
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createFlashMeter, type FlashReport } from '../src/dev/neonCity/flashMeter.ts'
import { DROPS, HITS, SECTIONS } from '../src/dev/neonCity/testSong.ts'

const [mode, out] = process.argv.slice(2)
if (!['shots', 'speed', 'life', 'music', 'music-live', 'music-flash'].includes(mode) || !out) throw Error('usage: verify-neon-city.ts <shots|speed|life|music> <output-dir>')

if (mode === 'music') {
  // The halves don't depend on each other: one plays in real time, the other draws frame by frame.
  const codes = await Promise.all(['music-live', 'music-flash'].map(half => new Promise<number>(r => spawn(process.execPath, [process.argv[1], half, out], { stdio: 'inherit' }).once('exit', code => r(code ?? 1)))))
  const merged: Record<string, unknown> = { mode }
  for (const half of ['live', 'flash']) {
    const path = join(out, `music-${half}.json`)
    try { merged[half] = JSON.parse(await readFile(path, 'utf8')); await rm(path) } catch { merged[half] = 'did not finish' }
  }
  await writeFile(join(out, 'music.json'), `${JSON.stringify(merged, null, 1)}\n`)
  process.exit(codes.some(Boolean) ? 1 : 0)
}

// Runs before the page's own scripts. It counts live graphics objects and draw calls, and puts all of
// a frame's callbacks inside one GPU timer query while `on` is true.
const probe = `(() => {
  const P = window.__probe = { on: false, live: {}, draws: 0, frames: 0, samples: [], skipped: 0, contexts: [], start() {
    P.samples = []; P.skipped = 0; P.last = undefined; waiting.length = 0; P.on = true
  }, stop() { P.on = false }, gl: () => P.contexts.filter(gl => gl.canvas.isConnected).at(-1) }
  const GL = WebGL2RenderingContext.prototype, waiting = []
  for (const kind of ['Texture', 'Framebuffer', 'Renderbuffer', 'Buffer', 'Program', 'VertexArray']) {
    const create = GL['create' + kind], remove = GL['delete' + kind], seen = new WeakSet()
    P.live[kind] = 0
    GL['create' + kind] = function (...a) { const made = create.apply(this, a); if (made) { seen.add(made); P.live[kind]++ } return made }
    GL['delete' + kind] = function (thing) { if (thing && seen.delete(thing)) P.live[kind]--; return remove.call(this, thing) }
  }
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const draw = GL[name]
    GL[name] = function (...a) { P.draws++; return draw.apply(this, a) }
  }
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const gl = getContext.call(this, type, ...rest)
    if (type === 'webgl2' && gl && !P.contexts.includes(gl)) {
      P.contexts.push(gl)
      // Nothing made before a loss survives it, and nobody deletes it one by one.
      this.addEventListener('webglcontextlost', () => { for (const kind in P.live) P.live[kind] = 0 }, true)
    }
    return gl
  }
  const native = window.requestAnimationFrame.bind(window)
  let queue = new Map(), id = 0, running = null
  const frame = now => {
    running = queue; queue = new Map()
    const gl = P.on && P.gl(), timer = gl && !gl.isContextLost() && gl.getExtension('EXT_disjoint_timer_query_webgl2')
    const query = timer && gl.createQuery(), before = P.draws, began = performance.now()
    if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
    try { for (const callback of running.values()) callback(now) } finally {
      running = null
      P.frames++
      if (query) {
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        waiting.push({ query, cpu: performance.now() - began, draws: P.draws - before, interval: P.last === undefined ? null : now - P.last })
        P.last = now
        const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT)
        while (waiting.length && (disjoint || gl.getQueryParameter(waiting[0].query, gl.QUERY_RESULT_AVAILABLE))) {
          const { query, ...row } = waiting.shift()
          if (disjoint) P.skipped++
          else P.samples.push({ gpu: gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6, ...row })
          gl.deleteQuery(query)
        }
      }
    }
  }
  window.requestAnimationFrame = callback => { if (!queue.size) native(frame); queue.set(++id, callback); return id }
  window.cancelAnimationFrame = n => { queue.delete(n); running?.delete(n) }
})()`

type Picture = { size: string, spread: number }
type Sample = { gpu: number, cpu: number, draws: number, interval: number | null }
const pause = (ms: number) => new Promise(r => setTimeout(r, ms))
const port = () => new Promise<number>(r => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const n = (s.address() as { port: number }).port; s.close(() => r(n)) }) })
await mkdir(out, { recursive: true })
const [http, debug] = await Promise.all([port(), port()]), profile = await mkdtemp(join(tmpdir(), 'echo-neon-city-'))
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(http), '--strictPort'], { stdio: 'ignore' })
const browser = spawn(process.env.ECHO_BROWSER || 'brave', ['--headless', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--no-sandbox', '--disable-dev-shm-usage',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${debug}`, 'about:blank'], { stdio: 'ignore' })
const closed = new Promise(r => browser.once('exit', r))
const report: Record<string, unknown> = { mode, source: `Vite dev server, fresh headless Brave profile. ${mode.startsWith('music') ? 'Generated audio only.' : 'No audio is used.'}` }
const problems: string[] = [], notes: string[] = []
const check = (what: string, passed: boolean, detail = '') => {
  notes.push(`${passed ? 'pass' : 'FAIL'}  ${what}${detail && ` (${detail})`}`)
  if (!passed) problems.push(`${what}${detail && ` (${detail})`}`)
}
let ws: WebSocket | undefined
try {
  let target = ''
  for (let i = 0; i < 150 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json() as { type: string, webSocketDebuggerUrl: string }[]).find(p => p.type === 'page')?.webSocketDebuggerUrl ?? '' } catch { /* still starting */ }
    if (!target) await pause(100)
  }
  if (!target) throw Error('The browser did not start')
  const socket = ws = new WebSocket(target)
  await new Promise(r => socket.addEventListener('open', r, { once: true }))

  let id = 0, transfers = new Map<string, { url: string, bytes: number }>()
  const pending = new Map<number, (m: any) => void>()
  // three.js reports a lost and restored context; the life check causes one on purpose. The clock
  // warning comes from React Three Fiber and appears in every landscape.
  const complain = (text: string) => { if (!/favicon|Context (Lost|Restored)|THREE\.Clock: This module has been deprecated/i.test(text)) problems.push(`page: ${text.slice(0, 1500)}`) }
  socket.addEventListener('message', event => {
    const m = JSON.parse(String(event.data)), p = m.params
    if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id) }
    else if (m.method === 'Runtime.exceptionThrown') complain(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text)
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(p.type)) complain(p.args.map((a: any) => a.value ?? a.description).join(' '))
    else if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(p.entry.level)) complain(`${p.entry.text} ${p.entry.url ?? ''}`)
    else if (m.method === 'Network.requestWillBeSent') transfers.set(p.requestId, { url: p.request.url, bytes: 0 })
    else if (m.method === 'Network.loadingFinished') { const t = transfers.get(p.requestId); if (t) t.bytes = p.encodedDataLength }
  })
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => {
    const n = ++id
    const late = setTimeout(() => { if (pending.delete(n)) reject(Error(`${method} timed out`)) }, 30000)
    pending.set(n, m => { clearTimeout(late); if (m.error) reject(Error(`${method}: ${m.error.message}`)); else resolve(m.result) })
    socket.send(JSON.stringify({ id: n, method, params }))
  })
  const run = async (expression: string) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true })
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  const until = async (expression: string, what: string, ms = 20000) => {
    for (const end = Date.now() + ms; Date.now() < end; await pause(50)) if (await run(expression)) return
    throw Error(`Timed out waiting for ${what}`)
  }
  const size = (width: number, height: number, deviceScaleFactor = 1) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
  const reduce = (on: boolean) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: on ? 'reduce' : 'no-preference' }] })
  const page = `http://127.0.0.1:${http}/neon-city.html`
  const open = async (query: string) => {
    // Leave the old page first, so its ready mark can't be mistaken for the new one's.
    await send('Page.navigate', { url: 'about:blank' })
    await until('location.href === "about:blank"', 'the blank page')
    transfers = new Map()
    await send('Page.navigate', { url: `${page}?${query}${mode.startsWith('music') ? '' : '&bare=1'}` })
    await until('window.__neonCity?.ready === true && !!window.__probe.gl()', `the page to be ready (${query})`)
    await pause(400)
  }
  const shoot = async () => (await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data as string
  const save = (name: string, png: string) => writeFile(join(out, name), Buffer.from(png, 'base64'))
  const pixels = `const pixels = async png => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode()
    const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height) }`
  // How much the brightness varies; an empty frame has no spread.
  const describe = (png: string): Promise<Picture> => run(`(async () => { ${pixels}
    const { data, width, height } = await pixels('${png}'); let sum = 0, squares = 0
    for (let i = 0; i < data.length; i += 4) { const y = .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]; sum += y; squares += y * y }
    const n = data.length / 4; return { size: width + ' × ' + height, spread: +Math.sqrt(squares / n - (sum / n) ** 2).toFixed(2) } })()`)
  // The share of pixels that differ by more than a rounding step.
  const changed = (a: string, b: string): Promise<number> => run(`(async () => { ${pixels}
    const [a, b] = [await pixels('${a}'), await pixels('${b}')]; if (a.data.length !== b.data.length) return 1; let n = 0
    for (let i = 0; i < a.data.length; i += 4) if (Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])) > 2) n++
    return n / (a.data.length / 4) })()`)
  const percent = (v: number) => `${(v * 100).toFixed(2)}% of pixels`

  for (const domain of ['Runtime', 'Log', 'Page', 'Network']) await send(`${domain}.enable`)
  await send('Network.setCacheDisabled', { cacheDisabled: true })
  await send('Page.addScriptToEvaluateOnNewDocument', { source: probe })
  let up = false
  for (let i = 0; i < 150 && !up; i++) { try { up = (await fetch(page)).ok } catch { /* still starting */ } if (!up) await pause(100) }
  if (!up) throw Error('The dev server did not serve /neon-city.html')
  await size(1600, 900)
  await reduce(false)
  // A cold Vite cache reloads the page while it prepares packages; get that over with first.
  try { await open('scene=city&t=2.1') } catch { problems.length = 0; await open('scene=city&t=2.1') }
  for (let i = problems.length; i--;) if (/Outdated Optimize Dep/i.test(problems[i])) problems.splice(i, 1)
  const gpu: string = await run(`(() => { const gl = __probe.gl(), info = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })()`)
  report.gpu = gpu
  check('drawn by the NVIDIA card', /nvidia/i.test(gpu) && !/swiftshader|llvmpipe/i.test(gpu), gpu)

  if (mode === 'shots') {
    const shots: Record<string, Picture> = {}
    for (const [name, width, height, dpr, query, still] of [
      ['desktop', 1600, 900, 1, 'quality=standard', false], ['desktop-low', 1600, 900, 1, 'quality=low', false],
      ['portrait', 390, 844, 2, 'quality=standard', false], ['wide', 2560, 1080, 1, 'quality=standard', false],
      ['reduced-motion', 1600, 900, 1, 'quality=standard', true]] as const) {
      await size(width, height, dpr)
      await reduce(still)
      await open(`scene=city&${query}&t=2.1`)
      const png = await shoot()
      await save(`${name}.png`, png)
      shots[name] = await describe(png)
      check(`${name} has a picture`, shots[name].spread > 4, `${shots[name].size}, brightness spread ${shots[name].spread}`)
    }
    report.shots = shots
    await size(1600, 900)
    const moved: Record<string, number> = {}
    for (const still of [false, true]) {
      await reduce(still)
      await open('scene=city')
      await pause(600)
      const first = await shoot()
      await pause(1000)
      moved[still ? 'reducedMotion' : 'motion'] = await changed(first, await shoot())
    }
    report.changedInOneSecond = moved
    check('the scene moves', moved.motion > .001, percent(moved.motion))
    check('reduced motion holds still', moved.reducedMotion === 0, percent(moved.reducedMotion))
  } else if (mode === 'speed') {
    const rank = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))]
    const rows: Record<string, unknown>[] = []
    for (const [width, height, quality] of [[1600, 900, 'standard'], [1600, 900, 'low'], [1600, 900, 'high'], [1920, 1080, 'standard']] as const) {
      await size(width, height)
      const runs: Record<string, Sample[][]> = { city: [], nocturne: [] }, bytes: Record<string, number> = {}
      let skipped = 0
      for (const scene of ['city', 'nocturne', 'city', 'nocturne']) {
        await open(`scene=${scene}&quality=${quality}`)
        await pause(1000) // let the clocks and the first uploads settle
        await run('__probe.start()')
        await pause(1700)
        await run('__probe.stop()')
        runs[scene].push(await run('__probe.samples'))
        skipped += await run('__probe.skipped')
        bytes[scene] = [...transfers.values()].filter(t => t.url.includes('/models/')).reduce((sum, t) => sum + t.bytes, 0)
      }
      for (const scene of ['city', 'nocturne']) {
        const all = runs[scene].flat(), gpuMs = all.map(s => s.gpu), gaps = all.flatMap(s => s.interval ?? [])
        if (all.length < 60) { check(`${scene} ${quality} ${width} × ${height} was timed`, false, `${all.length} frames`); continue }
        const row = { scene, quality, size: `${width} × ${height}`, frames: all.length, gpuMedianMs: +rank(gpuMs, .5).toFixed(2), gpuP95Ms: +rank(gpuMs, .95).toFixed(2),
          eachRunMedianMs: runs[scene].map(r => +rank(r.map(s => s.gpu), .5).toFixed(2)), intervalP50Ms: +rank(gaps, .5).toFixed(1), intervalP95Ms: +rank(gaps, .95).toFixed(1),
          scriptMedianMs: +rank(all.map(s => s.cpu), .5).toFixed(2), drawCalls: rank(all.map(s => s.draws), .5), modelKB: Math.round(bytes[scene] / 1024), disjointSkipped: skipped }
        rows.push(row)
        notes.push(`${row.size} ${quality.padEnd(8)} ${scene.padEnd(8)} GPU ${row.gpuMedianMs} ms (p95 ${row.gpuP95Ms}; runs ${row.eachRunMedianMs.join(', ')}), frame ${row.intervalP50Ms}/${row.intervalP95Ms} ms, script ${row.scriptMedianMs} ms, ${row.drawCalls} draws, models ${row.modelKB} KB`)
      }
    }
    report.note = 'Headless and capped at the display rate, so the card may run below its full clock. Compare the two scenes with each other. High equals Standard at one device pixel per CSS pixel unless a scene does more for it.'
    report.speed = rows
  } else if (mode === 'music-live') {
    type Row = { songAt: number | null, kicks: number, snares: number, hats: number, kick: number, snare: number, hat: number, build: number, section: number, drops: number, rollAge: number | null, melody: number[] }
    const press = async (name: string) => { if (!await run(`(() => { const b = [...document.querySelectorAll('.neon-controls button')].find(b => b.textContent === '${name}' && !b.disabled); b?.click(); return !!b })()`)) throw Error(`No ${name} button to press`) }
    const start = async () => { await run('window.__neonCity.record = []'); await press('Play test song') }
    const rows = async () => await run('window.__neonCity.record') as Row[]
    const reached = (seconds: number) => until(`(window.__neonCity.record.at(-1)?.songAt ?? 0) >= ${seconds}`, `the song to reach ${seconds} s`, (seconds + 15) * 1000)
    const quiet = (r: Row) => Math.max(r.kick, r.snare, r.hat, r.build, ...r.melody)
    await size(1280, 720)
    await open('scene=city')
    await start()
    await reached(SECTIONS.second + 2.5)
    const heard = (await rows()).filter(r => r.songAt !== null)
    await press('Pause')
    await pause(4500)
    const paused = (await rows()).at(-1)!
    await save('controls.png', await shoot())
    await size(390, 844)
    await pause(300)
    await save('controls-portrait.png', await shoot())
    await size(1280, 720)
    await press('Stop')
    // For every drum in the song: did its counter move soon after it sounded?
    const counts: Record<string, unknown> = {}
    const full = (t: number) => t > 1 && t < SECTIONS.build || t >= SECTIONS.drop && t < SECTIONS.breakdown || t >= SECTIONS.second && t < SECTIONS.second + 2
    for (const [band, counter, wanted] of [['kick', 'kicks', .9], ['snare', 'snares', .9], ['hat', 'hats', .7]] as const) {
      const hits = HITS.filter(h => h.band === band && h.loud === 1 && full(h.time)), delays: number[] = []
      for (const hit of hits) {
        const i = heard.findIndex((r, k) => k > 0 && r.songAt! >= hit.time - .02 && r.songAt! < hit.time + .25 && r[counter] > heard[k - 1][counter])
        if (i > 0) delays.push(heard[i].songAt! - hit.time)
      }
      delays.sort((a, b) => a - b)
      const share = delays.length / hits.length, middle = delays[delays.length >> 1] ?? NaN
      counts[counter] = { played: hits.length, shown: delays.length, medianDelayMs: Math.round(middle * 1000), counted: heard.at(-1)![counter] }
      check(`${counter} light up on time`, share >= wanted, `${delays.length} of ${hits.length}, typically ${Math.round(middle * 1000)} ms after the sound starts`)
    }
    const between = (a: number, b: number) => heard.filter(r => r.songAt! >= a && r.songAt! < b), most = (list: Row[], of: (r: Row) => number) => Math.max(0, ...list.map(of))
    const before = most(between(3, SECTIONS.build), r => r.build), climbing = most(between(SECTIONS.build, SECTIONS.drop), r => r.build)
    check('the build climbs before the drop', climbing > .35 && climbing > before + .25, `${before.toFixed(2)} in the groove, ${climbing.toFixed(2)} at its highest`)
    const landed = heard.filter((r, i) => i > 0 && r.drops > heard[i - 1].drops)
    check('exactly the two drops land', landed.length === DROPS.length && DROPS.every((t, i) => landed[i].songAt! >= t && landed[i].songAt! < t + 1.2), landed.map(r => `${r.songAt!.toFixed(2)} s`).join(', '))
    check('each drop starts the roll', landed.length > 0 && landed.every(r => r.rollAge !== null && r.rollAge < .1))
    const range = Math.max(...[0, 1, 2, 3, 4, 5].map(i => { const v = between(2, 8).map(r => r.melody[i]); return Math.max(...v) - Math.min(...v) }))
    check('the lit floors move with the melody', range > .3, `a floor moves by up to ${range.toFixed(2)}`)
    check('it rests after a pause', quiet(paused) < .02, `highest level ${quiet(paused).toFixed(3)} after 4.5 s`)

    await run(`(() => { const e = document.querySelector('input[name=reactivity]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, '0'); e.dispatchEvent(new Event('input', { bubbles: true })) })()`)
    await start()
    await reached(4)
    const off = await rows(), offMoves = off.at(-1)!.kicks - off[0].kicks + off.at(-1)!.snares - off[0].snares + off.at(-1)!.hats - off[0].hats
    check('Reactivity 0 gives no response', offMoves === 0 && most(off, quiet) < .02, `${offMoves} hits, highest level ${most(off, quiet).toFixed(3)}`)
    await press('Stop')

    await reduce(true)
    await open('scene=city')
    await start()
    await reached(4)
    const calm = await rows(), last = calm.at(-1)!
    check('reduced motion shows no hits', calm.length > 10 && last.kicks + last.snares + last.hats === 0 && most(calm, quiet) < .02, `highest level ${most(calm, quiet).toFixed(3)}`)
    const still = await shoot()
    await pause(1000)
    const drift = await changed(still, await shoot())
    notes.push(`info  reduced motion: ${percent(drift)} changed over a second of music`)
    report.song = { counts, buildInGroove: before, buildAtMost: climbing, drops: landed.map(r => r.songAt), restAfterPause: quiet(paused), reducedMotionChanged: drift }
    report.timeline = heard.filter((_, i) => i % 15 === 0).map(r => ({ ...r, ...Object.fromEntries(Object.entries(r).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(v as number).toFixed(3)])), melody: r.melody.map(v => +v.toFixed(2)) }))
  } else if (mode === 'music-flash') {
    // First, the meter itself: it must catch a fast flicker and let a slow one pass.
    const trial = (hz: number, colour: number[]) => {
      const meter = createFlashMeter(128, 72, 4, 60), pixels = new Uint8ClampedArray(128 * 72 * 4)
      for (let f = 0; f < 120; f++) { const on = Math.floor(f / 60 * hz * 2) % 2; for (let i = 0; i < pixels.length; i++) pixels[i] = on ? colour[i % 4] ?? 0 : 0; meter.add(pixels) }
      return meter.reports
    }
    check('the meter catches a 5 Hz flicker and passes a 3 Hz one', trial(5, [255, 255, 255]).general.worstShare === 1 && trial(3, [255, 255, 255]).general.worstShare === 0 && trial(5, [255, 0, 0]).red.worstShare === 1)
    const measured: Record<string, unknown> = {}
    for (const { name, step, from, to, stills } of [
      { name: 'groove, build and drop', step: 'song', from: 6.5, to: 17, stills: { 'music-1-groove': 7.55, 'music-2-build': 12.5, 'music-3-before-drop': 13.9, 'music-4-drop': 14.8, 'music-5-after': 16.05 } },
      { name: 'second, harder drop', step: 'song', from: 25.5, to: 29.5, stills: { 'music-6-second': 28.05 } },
      { name: '174 beats a minute, hits as fast as they come', step: 'hammer', from: .5, to: 7, stills: {} }]) {
      await size(1024, 576)
      await open(`scene=city&step=${step}&from=${from}`)
      await run('window.__neonCity.stepping.step(30)') // let the lights reach the music first
      await run('window.__neonCity.stepping.measure()')
      const go = async (seconds: number) => { while (await run('window.__neonCity.stepping.seconds') < seconds - .01) await run(`window.__neonCity.stepping.step(Math.min(240, Math.round((${seconds} - window.__neonCity.stepping.seconds) * 60)))`) }
      for (const [file, seconds] of Object.entries(stills)) {
        await go(seconds)
        await size(1600, 900) // the music waits while the picture is taken
        await pause(250)
        await save(`${file}.png`, await shoot())
        await size(1024, 576)
        await until('document.querySelector("canvas").width === 1024', 'the small picture', 3000)
        await pause(100)
      }
      await go(to)
      const flashes = await run('window.__neonCity.stepping.flashes()') as Record<'general' | 'red', FlashReport>
      measured[name] = flashes
      check(`the meter saw the city: ${name}`, flashes.general.meanLuminance > .01 && flashes.general.mostFlashes > 0, `mean luminance ${flashes.general.meanLuminance.toFixed(3)}, up to ${flashes.general.mostFlashes} flashes in a second at one spot`)
      const share = (v: number) => `${(v * 100).toFixed(1)}%`
      for (const kind of ['general', 'red'] as const) {
        const f = flashes[kind]
        check(`${kind === 'red' ? 'red' : 'general'} flashes: ${name}`, f.frames > 200 && f.worstShare < .25, `at most ${share(f.worstShare)} of a 10° view flashes over 3 times in a second, ${share(f.worstShareOfPage)} of the page${f.worstAt === null ? '' : `, worst ${(f.worstAt + from + .5).toFixed(1)} s at ${f.worstPlace!.map(v => v.toFixed(2)).join(' ')}`}`)
      }
    }
    report.flashes = measured
    report.note = 'WCAG 2.3.1. A flash is two opposing changes of at least 10% of full white in relative luminance, the darker below 0.80 (red: the same for saturated red). More than three in a second over 25% of any 10° view fails. The 10° view is taken as 341 × 256 of a 1024 × 768 page, slid over the whole picture (worstShare). wcagPixelsShare uses 341 × 256 of a 1600 × 900 page, which is smaller and stricter. Drawn frame by frame at 60 fps and 1024 × 576, averaged over 4 × 4 blocks. This is an automated estimate, not a certified photosensitivity test.'
  } else {
    const live = async () => await run('({ ...__probe.live })') as Record<string, number>
    const heap = async () => { await send('HeapProfiler.collectGarbage'); return (await send('Runtime.getHeapUsage')).usedSize / 2 ** 20 as number }
    const fills = `(() => { const c = __probe.gl().canvas; return Math.abs(c.clientWidth - innerWidth) < 2 && Math.abs(c.clientHeight - innerHeight) < 2 })()`
    const turn = async (width: number, height: number) => {
      await size(width, height)
      await until(fills, `the canvas to fill ${width} × ${height}`, 5000)
      await pause(400)
    }
    await turn(390, 844) // both shapes have been seen once before counting
    await turn(1600, 900)
    const before = await shoot(), objects = await live(), heapStart = await heap()
    for (let i = 0; i < 5; i++) { await turn(390, 844); await turn(1600, 900) }
    const after = await live(), heapEnd = await heap(), drift = await changed(before, await shoot())
    report.resizing = { objects, after, heapMB: [+heapStart.toFixed(1), +heapEnd.toFixed(1)], changed: drift }
    check('five turns to portrait and back keep the same graphics objects', JSON.stringify(objects) === JSON.stringify(after), JSON.stringify(after))
    check('five turns do not grow memory', heapEnd - heapStart < 5, `${heapStart.toFixed(1)} → ${heapEnd.toFixed(1)} MB`)
    check('the still frame looks the same after them', drift < .001, percent(drift))

    await run(`(() => { const gl = __probe.gl(); window.__loss = gl.getExtension('WEBGL_lose_context'); window.__restored = false
      gl.canvas.addEventListener('webglcontextrestored', () => { window.__restored = true }); window.__loss.loseContext() })()`)
    await until('__probe.gl().isContextLost()', 'the context to be lost', 5000)
    await pause(500)
    await run('__loss.restoreContext()')
    await until('window.__restored && !__probe.gl().isContextLost()', 'the context to come back', 5000)
    const drawsAtRestore: number = await run('__probe.draws')
    await pause(1500)
    const back = await shoot(), again = await live(), difference = await changed(before, back)
    await save('after-context-loss.png', back)
    const drawn: number = await run('__probe.draws') - drawsAtRestore
    report.contextLoss = { drawCallsAfter: drawn, changed: difference, objects: again }
    check('it draws again after a lost context', drawn > 0, `${drawn} draw calls in 1.5 s`)
    check('the still frame looks the same after it', difference < .001, percent(difference))

    const heaps: number[] = []
    for (let i = 0; i < 4; i++) { await open(`scene=${i % 2 ? 'nocturne' : 'city'}${i % 2 ? '' : '&t=2.1'}`); heaps.push(+(await heap()).toFixed(1)) }
    report.reloadHeapMB = heaps
    check('it opens again after other pages', true, `heap ${heaps.join(', ')} MB`)
  }
} catch (error) {
  problems.push(error instanceof Error ? error.stack ?? error.message : String(error))
} finally {
  ws?.close(); browser.kill(); server.kill()
  await Promise.race([closed, pause(3000)])
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {})
}
report.notes = notes
report.problems = [...new Set(problems)]
await writeFile(join(out, `${mode}.json`), `${JSON.stringify(report, null, 1)}\n`)
console.log(notes.join('\n'))
console.log(problems.length ? `PROBLEMS (${problems.length}):\n${[...new Set(problems)].slice(0, 8).join('\n')}` : 'No problems')
process.exit(problems.length ? 1 : 0)
