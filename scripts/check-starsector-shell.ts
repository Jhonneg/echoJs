// The Shell, the fifth place on Starsector's route, checked in headless Brave on a throwaway copy of the project.
// The real StarsectorScene is mounted. The copy has one change: the scene hands its flight state to the check, which
// also owns the clock, so every run draws the same pictures. The song is generated and never played. Needs ffmpeg.
//   node scripts/check-starsector-shell.ts stills OUT_DIR         the Shell at four sizes, Low, reduced motion, fades and jumps
//   node scripts/check-starsector-shell.ts flash                  the project's flash estimate: staying, fading, and the jump on its own
//   node scripts/check-starsector-shell.ts speed                  graphics time beside the other places, in turns. Run it alone
//   node scripts/check-starsector-shell.ts life                   laps of the route, resizing, a lost graphics context, reopening
//   node scripts/check-starsector-shell.ts film OUT.mp4 [FROM TO] the jump from The Abyss, seconds of the song, 5 to 30 if left out
//   node scripts/check-starsector-shell.ts preview OUT.webp [FROM] six seconds for the README, like docs/videos/starsector.webp
// Exits 1 when a check fails. Timings are headless and say little about other graphics cards.
import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { createWriteStream, type WriteStream } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { promisify } from 'node:util'
import type { FlashReport } from '../src/dev/neonCity/flashMeter.ts'
import { analyse, hammering } from '../src/dev/neonCity/offline.ts'

const [job, target, ...range] = process.argv.slice(2)
const wantsTarget = ['stills', 'film', 'preview'].includes(job)
if (!['stills', 'flash', 'speed', 'life', 'film', 'preview'].includes(job) || wantsTarget !== !!target) throw Error('Usage: stills OUT_DIR | flash | speed | life | film OUT.mp4 [FROM TO] | preview OUT.webp [FROM]')
const repo = resolve(import.meta.dirname, '..'), exec = promisify(execFile), pause = (ms: number) => new Promise(r => setTimeout(r, ms))

const FPS = 60, RATE = 48000, LIMIT = .25
const PLACES = ['Aurelia', 'Vesper', 'Glacialis', 'The Abyss', 'The Shell'], ABYSS = 3, SHELL = 4
const PASSAGE = 90, DISSOLVE = 6 // as FLIGHT in flight.ts
// Calm, a build, a drop and a chorus with a kick on every beat. The ship jumps on the drop.
const SONG = { build: 8, drop: 14, end: 30 }
function songSamples() {
  const beat = 60 / 128, turn = 2 * Math.PI, out = new Float32Array(SONG.end * RATE), drums = new Float32Array(out.length)
  const note = (steps: number) => 440 * 2 ** (steps / 12), roots = [-33, -37, -40, -35], chords = [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 14]], run = [0, 2, 1, 3, 2, 1, 3, 2]
  let seed = 11
  const noise = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1 }
  const hit = (time: number, kind: 'kick' | 'snare' | 'hat', loud: number) => {
    const from = Math.round(time * RATE), length = { kick: .34, snare: .2, hat: .05 }[kind] * RATE
    let phase = 0, before = 0, bright = 0
    for (let n = Math.max(0, -from); n < length && from + n < out.length; n++) {
      const t = n / RATE, raw = noise()
      bright = .6 * (bright + raw - before); before = raw; phase += turn * (47 + 120 * Math.exp(-t / .026)) / RATE
      const body = kind === 'kick' ? Math.sin(phase) * Math.exp(-t / .13) : kind === 'snare' ? (bright * .5 + .35 * Math.sin(turn * 196 * t) * Math.exp(-t / .05)) * Math.exp(-t / .07) : bright * Math.exp(-t / .016)
      drums[from + n] += loud * Math.min(1, t / .0015) * body
    }
  }
  // Sixteenths are counted from the drop, so it lands on a downbeat.
  for (let step = -Math.floor(SONG.drop / beat) * 4; SONG.drop + step * beat / 4 < SONG.end; step++) {
    const time = SONG.drop + step * beat / 4, place = ((step % 16) + 16) % 16, k = (time - SONG.build) / (SONG.drop - SONG.build)
    if (k < 0) { if (place % 8 === 0) hit(time, 'kick', .3); if (place % 4 === 2) hit(time, 'hat', .1) }
    else if (step < 0) { if (step < -4 && step % (k < .4 ? 4 : k < .75 ? 2 : 1) === 0) { hit(time, 'snare', .14 + .4 * k); if (step % 4 === 0) hit(time, 'kick', .34) } }
    else { if (place % 4 === 0) hit(time, 'kick', .62); if (place % 8 === 4) hit(time, 'snare', .4); if (place % 2 || place % 4 === 2) hit(time, 'hat', place % 2 ? .12 : .3) }
  }
  let last = 0, high = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE, since = t - SONG.drop, chorus = since >= 0, building = !chorus && t >= SONG.build, k = building ? (t - SONG.build) / (SONG.drop - SONG.build) : 0
    const chord = ((Math.floor(since / (beat * 8)) % 4) + 4) % 4, root = roots[chord], pump = chorus ? Math.min(1, since % beat / beat / .45) : 1
    const sixteenth = Math.floor(since / (beat / 4)), into = since / (beat / 4) - sixteenth, lead = note(root + 36 + chords[chord][run[((sixteenth % 8) + 8) % 8]])
    const raw = noise(); high = .62 * (high + raw - last); last = raw
    let v = 0
    for (const up of chords[chord]) for (const cents of [-.06, .05]) { const p = note(root + 24 + up + cents) * t % 1; v += (Math.sin(turn * p) + (chorus ? .55 : .2 + .5 * k) * (2 * p - 1)) * (chorus ? .032 : .03 + .034 * k) * pump }
    v += (Math.sin(turn * lead * t) + .35 * Math.sin(2 * turn * lead * t)) * Math.min(1, into * 12) * Math.exp(-into * 2.4) * (chorus ? .085 : .075 + .13 * k)
    v += chorus ? Math.tanh(2.4 * Math.sin(turn * note(root) * t)) * .26 * pump + high * .22 * Math.exp(-since / .7) : Math.sin(turn * note(root) * t) * .1 * (1 - .7 * k) + high * .26 * k
    if (!chorus && since > -beat * .75) v *= .12
    out[i] = Math.tanh((v + drums[i]) * 1.15) * .92 * Math.min(1, t / .4, (SONG.end - t) / .5)
  }
  return out
}
function wav(samples: Float32Array) {
  const data = Buffer.alloc(44 + samples.length * 2)
  data.write('RIFF', 0); data.writeUInt32LE(36 + samples.length * 2, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22)
  data.writeUInt32LE(RATE, 24); data.writeUInt32LE(RATE * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2))
  return data
}

// Runs in the page before anything else. performance.now and requestAnimationFrame belong to the check from here on.
const clock = `(() => {
  const native = requestAnimationFrame.bind(window), realNow = performance.now.bind(performance), GL = WebGL2RenderingContext.prototype
  const C = window.__check = { frames: [], at: 0, mute: false, alive: {}, contexts: [], held: {}, keep: null, loop: null, stride: 1, realNow }
  let now = 0, queue = new Map(), id = 0, later = 0, sequence = 0
  performance.now = () => now
  window.requestAnimationFrame = callback => { queue.set(++id, callback); return id }
  window.cancelAnimationFrame = n => { queue.delete(n) }
  for (const kind of ['Texture', 'Framebuffer', 'Renderbuffer', 'Buffer', 'Program', 'VertexArray']) {
    const create = GL['create' + kind], remove = GL['delete' + kind]
    C.alive[kind] = []
    GL['create' + kind] = function (...a) { const made = create.apply(this, a); if (made) C.alive[kind].push(new WeakRef(made)); return made }
    GL['delete' + kind] = function (thing) { C.alive[kind] = C.alive[kind].filter(ref => ref.deref() !== thing); return remove.call(this, thing) }
  }
  // Graphics objects nobody deleted and the browser has not collected either.
  C.live = () => Object.fromEntries(Object.entries(C.alive).map(([kind, refs]) => [kind, refs.filter(ref => ref.deref()).length]))
  // Without drawing, it is quick to move along the song.
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const draw = GL[name]
    GL[name] = function (...a) { if (!C.mute) return draw.apply(this, a) }
  }
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const gl = getContext.call(this, type, ...rest)
    if (type === 'webgl2' && gl && !C.contexts.includes(gl)) {
      C.contexts.push(gl)
      // Nothing made before a loss survives it, and nobody deletes it one by one.
      this.addEventListener('webglcontextlost', () => { for (const kind in C.alive) C.alive[kind] = [] }, true)
    }
    return gl
  }
  C.gl = () => C.contexts.filter(gl => gl.canvas.isConnected).at(-1)
  // A looped stretch of the song goes on in time, as the scene expects.
  C.read = () => {
    const f = C.frames[C.at]
    return later ? { ...f, updatedAtSeconds: f.updatedAtSeconds + later, sequence: f.sequence + sequence, events: f.events.map(e => ({ ...e, sequence: e.sequence + sequence, timeSeconds: e.timeSeconds + later, emittedAtSeconds: e.emittedAtSeconds + later })) } : f
  }
  // One picture. With \`still\` no time passes. \`keep\` is flight state that is put back before every picture.
  const tick = C.tick = still => {
    if (!still) {
      C.at += C.stride
      if (C.loop && C.at >= C.loop[1]) C.rewind(C.loop[0])
      C.at = Math.min(C.at, C.frames.length - 1)
    }
    now = C.frames.length ? (C.frames[C.at].updatedAtSeconds + later) * 1000 : 0
    if (C.keep && C.flight) Object.assign(C.flight, C.keep)
    const running = queue; queue = new Map()
    for (const callback of running.values()) callback(now)
  }
  // Play an earlier part of the song next. Time still only goes forward.
  C.rewind = (frame = 0) => { const at = Math.min(C.at, C.frames.length - 1); sequence += C.frames[at].sequence - C.frames[frame].sequence; later += (at - frame + 1) / ${FPS}; C.at = frame }
  const breathe = C.breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r() }; c.port2.postMessage(0) })
  // Move on without drawing, until \`reached\` is true.
  C.until = async (reached, most = 6000) => {
    C.mute = true
    try {
      for (let n = 0; !reached(C.flight); n++) { if (n > most || C.at >= C.frames.length - 1) throw Error('The flight never got there: ' + C.flight.phase + ' in place ' + C.flight.region); tick(); if (n % 60 === 59) await breathe() }
    } finally { C.mute = false }
  }
  C.skipTo = frame => C.until(() => C.at >= frame)
  C.go = async (frame, state) => { C.keep = { phase: 'recovery', elapsed: 0, armed: 0, ...state }; await C.skipTo(frame); C.keep = null }

  // Pictures are read in the task that drew them, while the canvas still holds them. The instruments lie on top.
  let paper
  C.copy = (width, height) => {
    const canvas = C.gl().canvas, glass = document.querySelector('.starsector-stage > canvas')
    width ??= Math.round(innerWidth * devicePixelRatio); height ??= Math.round(innerHeight * devicePixelRatio)
    if (paper?.canvas.width !== width || paper.canvas.height !== height) paper = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
    paper.drawImage(canvas, 0, 0, width, height); paper.drawImage(glass, 0, 0, width, height)
    return paper
  }
  const pixels = () => { const c = C.copy(); return c.getImageData(0, 0, c.canvas.width, c.canvas.height) }
  C.save = async name => {
    tick(true)
    const answer = await fetch('/save/' + name, { method: 'POST', body: await C.copy().canvas.convertToBlob({ type: 'image/png' }) })
    if (!answer.ok) throw Error('could not save ' + name)
    return C.hold(name)
  }
  C.hold = name => {
    tick(true)
    const { data, width, height } = C.held[name] = pixels(); let sum = 0, squares = 0
    for (let i = 0; i < data.length; i += 4) { const y = .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]; sum += y; squares += y * y }
    const n = data.length / 4; return { size: width + ' x ' + height, spread: +Math.sqrt(squares / n - (sum / n) ** 2).toFixed(1) }
  }
  // The share of pixels that differ by more than a rounding step.
  C.differ = (a, b) => {
    const A = C.held[a].data, B = C.held[b].data; if (A.length !== B.length) return 1; let n = 0
    for (let i = 0; i < A.length; i += 4) if (Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])) > 2) n++
    return n / (A.length / 4)
  }
  // How much the picture changes with each frame, 0 to 255.
  C.changes = count => {
    const steps = []; tick(true); let before = pixels().data
    for (let n = 0; n < count; n++) { tick(); const next = pixels().data; let sum = 0; for (let i = 0; i < next.length; i += 4) sum += Math.abs(next[i] - before[i]) + Math.abs(next[i + 1] - before[i + 1]) + Math.abs(next[i + 2] - before[i + 2]); steps.push(sum / (next.length / 4) / 3); before = next }
    return steps
  }
  // H.264 of every \`every\`th frame, sent to the script in pieces.
  C.film = async (to, every = 1) => {
    const width = innerWidth, height = innerHeight, parts = []; let failed, n = 0
    const encoder = new VideoEncoder({ output: chunk => { const bytes = new Uint8Array(chunk.byteLength); chunk.copyTo(bytes); parts.push(bytes) }, error: error => { failed = error } })
    encoder.configure({ codec: 'avc1.640033', width, height, framerate: ${FPS} / every, bitrate: 50e6, latencyMode: 'quality', avc: { format: 'annexb' } })
    const send = async () => { if (!parts.length) return; const answer = await fetch('/film', { method: 'POST', body: new Blob(parts.splice(0)) }); if (!answer.ok) throw Error('could not film') }
    to = Math.min(to, C.frames.length - 1)
    while (C.at < to) {
      C.mute = true; for (let i = 1; i < every; i++) tick(); C.mute = false; tick()
      const frame = new VideoFrame(C.copy(width, height).canvas, { timestamp: n * 1e6 * every / ${FPS} })
      encoder.encode(frame, { keyFrame: n++ % 60 === 0 }); frame.close()
      while (encoder.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 2))
      if (failed) throw failed
      if (n % 30 === 0) await send()
    }
    await encoder.flush(); await send(); encoder.close()
    return n
  }
  // Graphics time of a still picture in each of \`spots\`, taking turns so the card's changing speed affects all alike.
  C.time = async (spots, laps, each = 6, warm = 2) => {
    const gl = C.gl(), timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'), dot = new Uint8Array(4), bind = GL.bindFramebuffer, rows = []
    if (!timer) throw Error('no GPU timer')
    // Reading a pixel waits for the drawing. Read the real canvas: the scene's own multisampled buffer can't be read.
    const finish = () => { const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING); bind.call(gl, gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); bind.call(gl, gl.READ_FRAMEBUFFER, was) }
    for (let lap = 0; lap < laps + warm; lap++) for (let n = 0; n < spots.length; n++) {
      const spot = (lap + n) % spots.length, query = gl.createQuery()
      C.keep = { phase: 'recovery', elapsed: 0, ...spots[spot] }
      tick(true); finish()
      const began = realNow()
      gl.beginQuery(timer.TIME_ELAPSED_EXT, query); for (let i = 0; i < each; i++) tick(true); gl.endQuery(timer.TIME_ELAPSED_EXT)
      finish()
      const waited = (realNow() - began) / each
      for (const end = realNow() + 2000; !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE);) { if (realNow() > end) throw Error('the GPU timer never answered'); await new Promise(r => setTimeout(r, 1)) }
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT) && lap >= warm) rows.push({ spot, gpu: gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6 / each, waited })
      gl.deleteQuery(query)
    }
    C.keep = null
    return rows
  }
  // Plays at the screen's own pace and returns the time between pictures.
  C.play = count => new Promise(done => { const gaps = []; let n = 0, last; const next = stamp => {
    if (n > 12) gaps.push(stamp - last)
    last = stamp
    if (n++ >= count + 12) return done(gaps)
    tick(); native(next)
  }; native(next) })
})()`

const harness = `import { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { _roots } from '@react-three/fiber'
import './index.css'
import StarsectorScene from './scenes/starsector/StarsectorScene'
import { createFlashMeter } from './dev/neonCity/flashMeter'

const C = (window as any).__check, asked = new URLSearchParams(location.search)
const root = createRoot(document.getElementById('root')!)
C.mount = () => root.render(<main className="experience"><Suspense fallback={null}><StarsectorScene quality={asked.get('quality') as any ?? 'standard'} reactivity={1} musicFeatures={{ read: C.read } as any} /></Suspense></main>)
C.unmount = () => { root.render(null); C.flight = undefined }
C.info = () => { const { info } = _roots.get(C.gl().canvas)!.store.getState().gl; return { geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs!.length, ...C.live() } }
// Ready once the cockpit model is in and the scene has stopped gaining shapes.
C.ready = async () => {
  let shape = '', same = 0
  for (const end = C.realNow() + 25000; C.realNow() < end;) {
    C.tick(true)
    const canvas = C.gl()?.canvas, modelled = innerWidth < innerHeight || performance.getEntriesByType('resource').some(r => r.name.endsWith('cockpit.glb') && (r as PerformanceResourceTiming).responseEnd)
    if (canvas && C.flight && modelled) {
      const { render, memory, programs } = _roots.get(canvas)!.store.getState().gl.info, next = [canvas.width, canvas.height, render.calls, render.triangles, memory.geometries, memory.textures, programs!.length].join()
      if (render.triangles > 1000 && next === shape) { if (++same === 10) return } else same = 0
      shape = next
    }
    await new Promise(r => setTimeout(r, 40))
  }
  throw Error('The scene never settled: ' + shape)
}
// The flash estimate from here until \`done\` is true.
C.flashes = async (done: (flight: any) => boolean) => {
  const meter = createFlashMeter(innerWidth, innerHeight, 4, ${FPS}), from = C.at
  while (!done(C.flight) && C.at < C.frames.length - 1) { C.tick(); meter.add(C.copy(innerWidth, innerHeight).getImageData(0, 0, innerWidth, innerHeight).data); if (C.at % 4 === 0) await C.breathe() }
  return { from, to: C.at, ...meter.reports }
}
fetch('/frames/' + (asked.get('frames') ?? 'song')).then(r => r.text()).then(text => {
  // JSON has no infinities, so they travel as words.
  C.frames = JSON.parse(text, (_, v) => v === '-inf' ? -Infinity : v === '+inf' ? Infinity : v)
  C.mount()
  C.loaded = true
})
`

const problems: string[] = []
const say = (text: string) => console.log(text)
const check = (what: string, passed: boolean, detail = '') => {
  say(`${passed ? 'pass' : 'FAIL'}  ${what}${detail && ` (${detail})`}`)
  if (!passed) problems.push(what)
}
const percent = (v: number) => `${(v * 100).toFixed(1)}%`

const temporary = await mkdtemp(join(tmpdir(), 'echo-starsector-shell-')), copy = join(temporary, 'app')
const children = new Set<ChildProcess>()

/** A production build of the working tree with the check's page in it. */
async function build() {
  await mkdir(copy)
  for (const item of ['src', 'public/models/starsector', 'package.json']) await cp(join(repo, item), join(copy, item), { recursive: true })
  await symlink(join(repo, 'node_modules'), join(copy, 'node_modules'))
  const path = join(copy, 'src/scenes/starsector/StarsectorScene.tsx'), scene = await readFile(path, 'utf8')
  if (scene.split('createFlight()').length !== 2) throw Error('StarsectorScene.tsx no longer calls createFlight() exactly once, so the check has no way in')
  await writeFile(path, scene.replace('createFlight()', '((window as any).__check.flight = createFlight())'))
  if (!/from '\.\/shell'/.test(scene)) say('NOTE  StarsectorScene does not use shell.ts yet: everything about the Shell below is from before it was added.')
  await writeFile(join(copy, 'src/__check.tsx'), harness)
  await writeFile(join(copy, 'check.html'), `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>Starsector check</title><link rel="icon" href="data:,"><script>${clock}</script></head><body><div id="root"></div><script type="module" src="./src/__check.tsx"></script></body></html>`)
  await writeFile(join(copy, 'check.config.mjs'), `import react from '@vitejs/plugin-react'
export default { base: './', plugins: [react()], cacheDir: ${JSON.stringify(join(copy, '.vite'))}, logLevel: 'error', build: { outDir: 'dist', copyPublicDir: false, reportCompressedSize: false, chunkSizeWarningLimit: 1e5, rollupOptions: { input: 'check.html' } } }`)
  await exec(process.execPath, [join(repo, 'node_modules/vite/bin/vite.js'), 'build', '--config', 'check.config.mjs'], { cwd: copy, maxBuffer: 1 << 24 })
}

const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' }
const features: Record<string, string> = {}
let pieces: WriteStream | undefined, pictures = ''
function serve() {
  const server = createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url!, 'http://localhost').pathname))
    const answer = (status: number, body: string | Buffer = '', type = 'text/plain') => { response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }); response.end(body) }
    try {
      if (request.method === 'POST') {
        const parts: Buffer[] = []
        for await (const part of request) parts.push(part as Buffer)
        if (path.startsWith('/save/')) await writeFile(join(pictures, `${path.slice(6).replaceAll('/', '-')}.png`), Buffer.concat(parts))
        else pieces!.write(Buffer.concat(parts))
        return answer(200)
      }
      if (path.startsWith('/frames/')) return features[path.slice(8)] ? answer(200, features[path.slice(8)], 'application/json') : answer(404)
      for (const place of ['dist', 'public']) {
        try { return answer(200, await readFile(join(copy, place, path)), types[extname(path)] ?? 'application/octet-stream') } catch { /* try the next place */ }
      }
      answer(404)
    } catch (error) { answer(500, String(error)) }
  })
  return new Promise<{ server: Server, port: number }>(r => server.listen(0, '127.0.0.1', () => r({ server, port: (server.address() as { port: number }).port })))
}

interface Page {
  send(method: string, params?: object): Promise<any>
  run(expression: string): Promise<any>
  until(expression: string, what: string, ms?: number): Promise<void>
  size(width: number, height: number, deviceScaleFactor?: number): Promise<unknown>
  open(query?: string): Promise<void>
}
let port = 0
/** One browser of its own with one page. `visitor` gets the page's controls; the browser closes afterwards. */
async function browse<T>(label: string, visitor: (page: Page) => Promise<T>): Promise<T> {
  const profile = join(temporary, `profile-${label}`)
  await mkdir(profile)
  const browser = spawn(process.env.ECHO_BROWSER || 'brave', ['--headless', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--no-sandbox', '--disable-dev-shm-usage', '--no-first-run', '--disk-cache-size=1', '--disable-component-update', '--disable-gpu-shader-disk-cache',
    `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], { stdio: 'ignore' })
  children.add(browser)
  const closed = new Promise(r => browser.once('exit', () => { children.delete(browser); r(0) }))
  let socket: WebSocket | undefined
  try {
    let address = ''
    for (let i = 0; i < 200 && !address; i++) {
      try {
        const debug = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]
        address = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json() as { type: string, webSocketDebuggerUrl: string }[]).find(p => p.type === 'page')?.webSocketDebuggerUrl ?? ''
      } catch { /* still starting */ }
      if (!address) await pause(100)
    }
    if (!address) throw Error('The browser did not start')
    const ws = socket = new WebSocket(address), pending = new Map<number, (m: any) => void>()
    await new Promise(r => ws.addEventListener('open', r, { once: true }))
    let id = 0
    // three.js reports a lost and restored context, which the life check causes on purpose. The clock warning comes
    // from React Three Fiber and appears in every landscape. The check itself reads pixels back.
    const complain = (text: string) => { if (!/Context (Lost|Restored)|THREE\.Clock: This module has been deprecated|GPU stall due to ReadPixels/i.test(text)) { problems.push(`the page complained (${label})`); say(`PAGE  ${label}: ${text.slice(0, 1500)}`) } }
    ws.addEventListener('close', () => { for (const answer of pending.values()) answer({ error: { message: 'the browser closed' } }); pending.clear() })
    ws.addEventListener('message', event => {
      const m = JSON.parse(String(event.data)), p = m.params
      if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id) }
      else if (m.method === 'Runtime.exceptionThrown') complain(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text)
      else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(p.type)) complain(p.args.map((a: any) => a.value ?? a.description).join(' '))
      else if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(p.entry.level)) complain(`${p.entry.text} ${p.entry.url ?? ''}`)
    })
    const send = (method: string, params = {}) => new Promise<any>((done, fail) => {
      const n = ++id, late = setTimeout(() => { if (pending.delete(n)) fail(Error(`${label}: ${method} timed out`)) }, 240000)
      pending.set(n, m => { clearTimeout(late); if (m.error) fail(Error(`${label}: ${method}: ${m.error.message}`)); else done(m.result) })
      ws.send(JSON.stringify({ id: n, method, params }))
    })
    const run = async (expression: string) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
      if (r.exceptionDetails) throw Error(`${label}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`)
      return r.result.value
    }
    const until = async (expression: string, what: string, ms = 20000) => {
      for (const end = Date.now() + ms; Date.now() < end; await pause(50)) if (await run(expression)) return
      throw Error(`${label}: timed out waiting for ${what}`)
    }
    const size = (width: number, height: number, deviceScaleFactor = 1) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
    const open = async (query = '') => {
      await send('Page.navigate', { url: `http://127.0.0.1:${port}/check.html?${query}` })
      await until('window.__check?.loaded === true', 'the page')
      await run('__check.ready()')
      const card = await run(`(() => { const gl = __check.gl(), info = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })()`)
      if (/swiftshader|llvmpipe/i.test(card)) throw Error(`Drawn without the graphics card: ${card}`)
    }
    for (const domain of ['Runtime', 'Log', 'Page']) await send(`${domain}.enable`)
    await size(1920, 1080)
    return await visitor({ send, run, until, size, open })
  } finally {
    socket?.close()
    browser.kill()
    await Promise.race([closed, pause(4000).then(() => { browser.kill('SIGKILL'); return closed })])
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}

// Part way through a visit, as if the ship had been flying for a while.
const visit = (region: number, more = {}) => JSON.stringify({ region, routeTime: 38, regionDistance: 14, distance: 9, clock: 21, ...more })
/** At a second of the song, settled in one place. The ship is then free to go on from there. */
const settle = (page: Page, second: number, region: number, more = {}) => page.run(`__check.go(${Math.round(second * FPS)}, ${visit(region, more)})`)
/** Leave for the next place with this song's drop: cruising from the first beat, as in the app. */
const cruise = (page: Page, region: number) => page.run(`Object.assign(__check.flight, ${visit(region)})`)
const fading = (mix: number) => ({ routeTime: PASSAGE - DISSOLVE + mix * DISSOLVE })
const LOUD = 20 // seconds into the song: the chorus, with a kick on every beat

async function stills() {
  pictures = resolve(target)
  await mkdir(pictures, { recursive: true })
  const made: string[] = []
  const take = async (page: Page, name: string) => {
    const { size, spread } = await page.run(`__check.save(${JSON.stringify(name)})`) as { size: string, spread: number }
    const [phase, warp, ...weights] = await page.run(`(f => [f.phase, f.warp, f.vesper, f.glacialis, f.abyss, f.shell])(__check.flight)`) as [string, ...number[]]
    made.push(name)
    check(`${name} has a picture`, spread > 8, `${size}, ${phase}, tunnel ${percent(warp)}, ${weights.map((w, i) => w > 0 ? `${PLACES[i + 1]} ${percent(w)}` : '').filter(Boolean).join(', ') || 'Aurelia'}`)
  }
  const steady = (name: string, width: number, height: number, scale = 1, quality = 'standard') => browse(name, async page => {
    await page.size(width, height, scale)
    await page.open(`quality=${quality}`)
    await settle(page, LOUD, SHELL)
    await take(page, name)
  })
  await Promise.all([
    steady('shell-1920x1080', 1920, 1080), steady('shell-1366x768', 1366, 768), steady('shell-390x844', 390, 844, 2), steady('shell-844x390', 844, 390, 2), steady('shell-1920x1080-low', 1920, 1080, 1, 'low'),
    browse('reduced', async page => {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      await page.open()
      await settle(page, LOUD, SHELL)
      await take(page, 'shell-reduced-motion')
      // The instruments may still follow the music slowly. The view itself has to stay where it is.
      const before = await page.run('[__check.flight.clock, __check.flight.distance]')
      await page.run(`__check.skipTo(${(LOUD + 3) * FPS})`)
      await page.run(`__check.hold('later')`)
      check('reduced motion stands still', String(before) === String(await page.run('[__check.flight.clock, __check.flight.distance]')), `${percent(await page.run(`__check.differ('shell-reduced-motion', 'later')`))} of pixels changed over three seconds of chorus`)
    }),
    browse('fades', async page => {
      await page.open()
      for (const [from, name] of [[ABYSS, 'fade-abyss-shell'], [SHELL, 'fade-shell-aurelia']] as const) for (const mix of [.25, .5, .75]) {
        await page.run('__check.rewind()')
        await settle(page, LOUD, from, fading(mix))
        await take(page, `${name}-${mix * 100}`)
      }
      // Calm music, so nothing but the fade itself can make the picture jump.
      await page.size(960, 540)
      await page.until('(__check.tick(true), __check.gl().canvas.width === 960)', 'a smaller picture')
      for (const region of [2, ABYSS, SHELL]) for (const [what, mix] of [['starts', 0], ['is half way', .5], ['ends', 1]] as const) {
        await page.run('__check.rewind()')
        await settle(page, 6, region, { routeTime: fading(mix).routeTime - 6 / FPS })
        const steps = await page.run('__check.changes(12)') as number[], usual = [...steps].sort((a, b) => a - b)[5], most = Math.max(...steps)
        check(`nothing snaps as the fade from ${PLACES[region]} ${what}`, most < usual * 2.5 + .1, `largest change in one frame ${most.toFixed(2)} of 255, usually ${usual.toFixed(2)}`)
      }
    }),
    browse('jumps', async page => {
      for (const [from, name] of [[ABYSS, 'arriving-by-jump'], [SHELL, 'leaving-by-jump']] as const) {
        await page.open()
        await cruise(page, from)
        for (const [what, when] of [['1-charge', `f => f.phase === 'charge' && f.charge > .6`], ['2-opening', `f => f.phase === 'ignition' && f.elapsed > .45`], ['3-tunnel', `f => f.phase === 'tunnel' && f.elapsed > 1`], ['4-uncovering', `f => f.phase === 'exit' && f.elapsed > .2`], ['5-arrived', `f => f.phase === 'recovery' && f.elapsed > 1`]] as const) {
          await page.run(`__check.until(${when})`)
          await take(page, `${name}-${what}`)
        }
      }
    }),
  ])
  const sheet = (names: string[], columns: number, w: number, h: number, file: string) => exec('ffmpeg', ['-v', 'error', '-y', ...names.flatMap(n => ['-i', join(pictures, `${n}.png`)]),
    '-filter_complex', `${names.map((_, i) => `[${i}]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:-1:-1[s${i}]`).join(';')};${names.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${names.length}:layout=${names.map((_, i) => `${i % columns * w}_${Math.floor(i / columns) * h}`).join('|')}:fill=black`,
    '-frames:v', '1', '-q:v', '3', join(pictures, file)])
  const some = (start: string) => made.filter(n => n.startsWith(start)).sort()
  await sheet(some('shell-'), 3, 800, 450, 'sheet-sizes.jpg')
  await sheet([...some('fade-abyss'), ...some('fade-shell')], 3, 800, 450, 'sheet-fades.jpg')
  await sheet([...some('arriving'), ...some('leaving')], 5, 640, 360, 'sheet-jumps.jpg')
  say(`${made.length} pictures and three sheets in ${pictures}`)
}

async function flash() {
  type Reports = Record<'general' | 'red', FlashReport> & { from: number, to: number }
  const measure = (page: Page, done: string) => page.run(`__check.flashes(${done})`) as Promise<Reports>, frame = (second: number) => `() => __check.at >= ${Math.round(second * FPS)}`
  const tell = (what: string, r: Reports, judged: boolean) => {
    const say1 = (kind: 'general' | 'red') => `${percent(r[kind].worstShare)}${r[kind].worstAt === null ? '' : ` at ${(r.from / FPS + r[kind].worstAt!).toFixed(1)} s`}`
    const text = `brightness ${say1('general')}, red ${say1('red')}; ${((r.to - r.from) / FPS).toFixed(1)} s measured`
    if (judged) check(what, r.general.worstShare <= LIMIT && r.red.worstShare <= LIMIT, text)
    else say(`info  ${what} (${text})`)
  }
  say(`The worst share of any 10 degree view that flashes more than three times in a second. Limit ${percent(LIMIT)}. An estimate at 1024 x 768, not a certified test.`)
  const at = (label: string, query: string, visitor: (page: Page) => Promise<[string, Reports, boolean][]>) => browse(label, async page => { await page.size(1024, 768); await page.open(query); return visitor(page) })
  const fade = (from: number) => at(`fade-${from}`, '', async page => {
    await settle(page, SONG.drop + 4, from, { routeTime: PASSAGE - DISSOLVE - 1 })
    return [[`fading from ${PLACES[from]} to ${PLACES[(from + 1) % 5]} in the chorus`, await measure(page, frame(SONG.drop + 12)), true]]
  })
  const jump = (from: number) => at(`jump-${from}`, '', async page => {
    const to = PLACES[(from + 1) % 5]
    await cruise(page, from)
    await page.run(`__check.skipTo(${6 * FPS})`)
    const charging = await measure(page, `f => f.phase === 'ignition'`), tunnel = await measure(page, `f => f.phase === 'recovery'`), after = await measure(page, '() => false')
    return [
      [`the charge at ${PLACES[from]} before the jump, tunnel partly open`, charging, false],
      [`THE JUMP'S TUNNEL from ${PLACES[from]} to ${to}: a known excess from before the Shell, not part of its figure`, tunnel, false],
      [`the chorus at ${to} after the tunnel`, after, from === ABYSS],
    ]
  })
  // Just arrived, the ship can't jump, so the drop lands while it stays.
  const stay = (region: number) => at(`stay-${region}`, '', async page => {
    await settle(page, 6, region)
    await page.run(`__check.keep = { region: ${region}, phase: 'recovery', elapsed: 0, routeTime: 38 }`)
    return [[`staying at ${PLACES[region]} through a build, the drop and the bass hits`, await measure(page, frame(SONG.end - 1)), region === SHELL]]
  })
  const harsh = (region: number) => at(`harsh-${region}`, 'frames=hammer', async page => {
    await page.run(`__check.keep = ${visit(region, { phase: 'recovery', elapsed: 0, clock: undefined, distance: undefined, regionDistance: undefined })}`)
    return [[`staying at ${PLACES[region]} with kicks at 174 a minute, harder than music gets`, await measure(page, '() => false'), region === SHELL]]
  })
  const results = (await Promise.all([stay(SHELL), stay(ABYSS), harsh(SHELL), harsh(ABYSS), fade(ABYSS), fade(SHELL), jump(ABYSS), jump(SHELL)])).flat()
  for (const [what, reports, judged] of results) tell(what, reports, judged)
}

async function speed() {
  const rank = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))]
  const spots = [
    ...PLACES.map((name, region) => ({ name, state: { region, routeTime: 38, regionDistance: 14 } })),
    { name: 'The Shell, just arrived', state: { region: SHELL, routeTime: 2, regionDistance: .5 } },
    { name: 'The Shell, about to leave', state: { region: SHELL, routeTime: 80, regionDistance: 60 } },
    { name: 'half way, The Abyss to The Shell', state: { region: ABYSS, regionDistance: 60, ...fading(.5) } },
    { name: 'half way, The Shell to Aurelia', state: { region: SHELL, regionDistance: 60, ...fading(.5) } },
  ]
  for (const quality of ['high', 'low']) await browse(quality, async page => {
    await page.open(`quality=${quality}`)
    await settle(page, LOUD, SHELL)
    const rows = await page.run(`__check.time(${JSON.stringify(spots.map(s => s.state))}, 15)`) as { spot: number, gpu: number, waited: number }[]
    say(`\n${quality === 'high' ? 'High' : 'Low'} at 1920 x 1080, drawn at ${await page.run('__check.gl().canvas.width + " x " + __check.gl().canvas.height')}. Milliseconds a picture on the graphics card: middle, slowest 5%, and the middle with waiting included.`)
    for (const [n, { name }] of spots.entries()) {
      const mine = rows.filter(r => r.spot === n), gpu = mine.map(r => r.gpu)
      if (gpu.length < 10) { check(`${name} was timed`, false, `${gpu.length} of 15`); continue }
      // A frame at 60 a second lasts 16.7 ms. Leave most of it for the rest of the computer.
      const text = `${rank(gpu, .5).toFixed(2)}, ${rank(gpu, .95).toFixed(2)}, ${rank(mine.map(r => r.waited), .5).toFixed(2)}`
      if (n < SHELL) say(`      ${name}: ${text}`); else check(name, rank(gpu, .95) < 10, text)
    }
    for (const region of [ABYSS, SHELL]) {
      await page.run(`__check.rewind(${LOUD * FPS}); __check.keep = { region: ${region}, phase: 'recovery', elapsed: 0, routeTime: 38 }`)
      const late = (await page.run('__check.play(120)') as number[]).filter(gap => gap > 25).length, text = `${late} of 120 pictures late at the screen's own pace`
      if (region === SHELL) check('The Shell keeps up', late <= 2, text); else say(`      ${PLACES[region]}: ${text}`)
    }
  })
  say('\nHigh equals Standard on a screen with one pixel per point. The app itself offers Starsector only Standard and Low.')
}

async function life() {
  await browse('life', async page => {
    await page.size(1280, 720)
    await page.open()
    const counts = async () => { await page.send('HeapProfiler.collectGarbage'); return await page.run('__check.info()') as Record<string, number> }
    const list = (c: Record<string, number>) => Object.entries(c).map(([k, n]) => `${k} ${n}`).join(', ')
    const grown = (before: Record<string, number>, after: Record<string, number>) => Object.keys(after).filter(k => after[k] > before[k]).map(k => `${k} ${before[k]} to ${after[k]}`).join(', ')
    // Time passes in steps of a twentieth of a second. Every tenth picture is drawn.
    const lap = (how: string, stretch: [number, number]) => page.run(`(async () => {
      const C = __check, [from, to] = ${JSON.stringify(stretch.map(s => s * FPS))}, story = []
      C.stride = 3; C.loop = [from, to]; C.rewind(from)
      let { region, phase } = C.flight, seconds = 0
      for (let n = 1; story.length < 5; n++) {
        C.mute = n % 10 !== 0; C.tick(); seconds += .05
        if (C.flight.region !== region) { region = C.flight.region; story.push([region, phase === 'tunnel' ? 'jump' : 'fade', Math.round(seconds)]) }
        phase = C.flight.phase
        if (n % 100 === 0) await C.breathe()
        if (n > 30000) break
      }
      C.mute = false; C.tick(true); C.stride = 1; C.loop = null
      return story
    })()`) as Promise<[number, string, number][]>
    let first: Record<string, number> | undefined
    for (const [how, stretch] of [['fade', [1, 7]], ['jump', [0, SONG.end]], ['fade', [1, 7]], ['jump', [0, SONG.end]], ['jump', [0, SONG.end]]] as [string, [number, number]][]) {
      const began = await page.run('__check.flight.region') as number, story = await lap(how, stretch), now = await counts()
      const ordered = story.length === 5 && story.every(([region], i) => region === (began + i + 1) % 5)
      check(`a lap by ${how}`, ordered && story.every(s => s[1] === how), `${story.map(([region, by, when]) => `${PLACES[region]} by ${by} at ${when} s`).join(', ')}`)
      if (first) check('the lap left nothing behind', !grown(first, now), grown(first, now) || list(now)); else say(`      after the first lap: ${list(first = now)}`)
    }

    await page.run('__check.rewind()')
    await settle(page, LOUD, SHELL)
    const shape = async (width: number, height: number) => {
      await page.size(width, height)
      await page.until(`(() => { __check.tick(true); const c = __check.gl().canvas; return c.clientWidth === ${width} && c.clientHeight === ${height} && Math.abs(c.width / c.height - ${width / height}) < .01 })()`, `a ${width} x ${height} picture`)
      await page.run('__check.ready()')
      return await page.run(`__check.hold('${width}x${height}')`) as { size: string, spread: number }
    }
    await page.run(`__check.hold('before')`)
    let turned: Record<string, number> | undefined
    for (let round = 0; round < 3; round++) {
      for (const [width, height] of [[390, 844], [844, 390], [1280, 720]]) { const { spread } = await shape(width, height); if (!round) check(`draws at ${width} x ${height}`, spread > 8, `brightness spread ${spread}`) }
      const now = await counts()
      if (turned) check('turning the screen leaves nothing behind', !grown(turned, now), grown(turned, now)); else turned = now
    }
    const resized = await page.run(`__check.differ('before', '1280x720')`) as number
    check('the Shell returns after resizing', resized < .001, `${percent(resized)} of pixels differ`)

    const before = await counts()
    await page.run(`(window.__loss = __check.gl().getExtension('WEBGL_lose_context')).loseContext()`)
    await page.until('__check.gl().isContextLost()', 'the context to be lost')
    await pause(300)
    await page.run('__loss.restoreContext()')
    await page.until('!__check.gl().isContextLost()', 'the context to come back')
    await pause(300)
    for (let i = 0; i < 4; i++) { await page.run('__check.tick(true)'); await pause(60) }
    await page.run(`__check.hold('restored')`)
    const restored = await page.run(`__check.differ('before', 'restored')`) as number, after = await counts()
    check('the Shell returns after a lost graphics context', restored < .001, `${percent(restored)} of pixels differ`)
    check('a lost context leaves nothing behind', !grown(before, after), grown(before, after))

    // Leaving for another landscape and coming back.
    await page.open()
    const rounds: Record<string, number>[] = []
    for (let round = 0; round < 5; round++) {
      if (round) { await page.run('__check.mount()'); await page.run('__check.ready()') }
      await page.run('__check.rewind()')
      await settle(page, 2, SHELL)
      await page.run('__check.tick()')
      rounds.push({ ...await counts(), contexts: await page.run('__check.contexts.filter(gl => !gl.isContextLost()).length') })
      await page.run('__check.unmount()')
      // React Three Fiber lets go of the renderer half a second after it is unmounted.
      await page.until('__check.contexts.every(gl => gl.isContextLost())', 'the graphics context to be released', 5000).catch(() => {})
      await pause(100)
    }
    check('opening it five times leaves nothing behind', rounds.every((r, i) => r.contexts === 1 && (!i || !grown(rounds[i - 1], r))), list(rounds[4]))
  })
}

/** The jump from The Abyss as H.264, from the song's first beat so the flight is the same whatever part is filmed. */
async function shoot(from: number, to: number, every = 1) {
  const raw = join(temporary, 'film.h264')
  pieces = createWriteStream(raw)
  const frames = await browse('film', async page => {
    await page.open()
    await cruise(page, ABYSS)
    await page.run(`__check.skipTo(${Math.round(from * FPS)})`)
    return await page.run(`__check.film(${Math.round(to * FPS)}, ${every})`) as number
  })
  await new Promise<void>((done, fail) => { pieces!.on('error', fail); pieces!.end(done) })
  return { raw, frames }
}
async function film() {
  const [from = 5, to = SONG.end] = range.map(Number), song = join(temporary, 'song.wav'), out = resolve(target)
  const last = Math.min(to, SONG.end)
  await mkdir(dirname(out), { recursive: true })
  await writeFile(song, wav(songSamples()))
  const { raw, frames } = await shoot(from, last)
  await exec('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-f', 'h264', '-i', raw, '-ss', String(from), '-t', String(last - from), '-i', song, '-map', '0:v', '-map', '1:a',
    '-vf', 'scale=in_range=auto:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', process.env.ECHO_CRF ?? '20', '-r', String(FPS),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out])
  const made = Number((await exec('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out])).stdout)
  check('the film is whole', Math.abs(made - (last - from) * FPS) <= 1 && made === frames, `${made} frames, ${((await stat(out)).size / 1e6).toFixed(1)} MB, ${out}`)
}
async function preview() {
  const FROM = Number(range[0] ?? 18), rate = 15, wanted = 1.5e6, out = resolve(target)
  await mkdir(dirname(out), { recursive: true })
  const { raw, frames } = await shoot(FROM, FROM + 6, FPS / rate)
  const make = async (quality: number) => {
    await exec('ffmpeg', ['-v', 'error', '-y', '-framerate', String(rate), '-f', 'h264', '-i', raw, '-vf', 'scale=480:270:flags=lanczos', '-c:v', 'libwebp_anim', '-loop', '0', '-quality', String(quality), out])
    return (await stat(out)).size
  }
  // The best quality that still fits.
  let good = 20, tooBig = 96
  while (tooBig - good > 1) { const middle = (good + tooBig) >> 1; if (await make(middle) <= wanted) good = middle; else tooBig = middle }
  const size = await make(good), [width, height, pace, count] = (await exec('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_packets', '-of', 'csv=p=0', out])).stdout.trim().split(',')
  check('the preview matches the others', width === '480' && height === '270' && pace === '15/1' && Number(count) === 90 && frames === 90 && size <= wanted, `${width} x ${height}, ${pace} a second, ${count} pictures, quality ${good}, ${(size / 1e6).toFixed(2)} MB, ${out}`)
}

let server: Server | undefined
const began = Date.now(), stop = () => { for (const child of children) child.kill('SIGKILL') }
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.once(signal, () => { stop(); process.exit(1) })
try {
  const text = (frames: unknown) => JSON.stringify(frames, (_, v) => v === -Infinity ? '-inf' : v === Infinity ? '+inf' : v)
  features.song = text(analyse(songSamples(), RATE, FPS))
  if (job === 'flash') features.hammer = text(hammering(12, FPS))
  await build()
  ;({ server, port } = await serve())
  await { stills, flash, speed, life, film, preview }[job as 'stills']()
} catch (error) {
  say(String((error as Error).stack ?? error).slice(0, 2500))
  problems.push('the check itself stopped')
} finally {
  stop()
  server?.closeAllConnections()
  server?.close()
  await rm(temporary, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
say(`\n${job}: ${problems.length ? `FAILED, ${problems.length} problem${problems.length > 1 ? 's' : ''}: ${[...new Set(problems)].join('; ')}` : 'passed'} in ${Math.round((Date.now() - began) / 1000)} s`)
process.exit(problems.length ? 1 : 0)
