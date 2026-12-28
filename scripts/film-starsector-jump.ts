// Films the jump on the Starsector test page (starsector-inside.html?view=jump) frame by frame in a headless browser,
// with its generated song. Nothing is played or recorded; the page draws every frame however long it takes.
// node scripts/film-starsector-jump.ts OUT.mp4 [FROM TO]   seconds, 4 to 30 by default   ECHO_CRF=20   ECHO_SIZE=1920x1080
import { spawn } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createServer as vite } from 'vite'
import { SONG_RATE, songSamples } from '../src/dev/starsectorInside/song.ts'

const FPS = 60, [, , out, fromText = '4', toText = '30'] = process.argv, from = Math.round(Number(fromText) * FPS), to = Math.round(Number(toText) * FPS)
const [width, height] = (process.env.ECHO_SIZE ?? '1920x1080').split('x').map(Number), crf = process.env.ECHO_CRF ?? '20'
if (!out || !(from >= 0 && to > from) || !width || !height) throw Error('Usage: node scripts/film-starsector-jump.ts OUT.mp4 [FROM TO]')
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const free = () => new Promise<number>(resolve => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => resolve(port)) }) })
let mark = performance.now()
const stage = (name: string) => { const now = performance.now(); console.log(`${name}: ${((now - mark) / 1000).toFixed(1)} s`); const spent = now - mark; mark = now; return spent / 1000 }
const run = (command: string, args: string[]) => new Promise<string>((done, fail) => {
  const p = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] }); let text = '', errors = ''
  p.stdout.on('data', d => { text += d }); p.stderr.on('data', d => { errors += d }); p.on('error', fail)
  p.on('close', code => code ? fail(Error(`${command} failed (${code}): ${errors.slice(-1500)}`)) : done(text.trim()))
})
function wav(samples: Float32Array) {
  const data = Buffer.alloc(44 + samples.length * 2)
  data.write('RIFF', 0); data.writeUInt32LE(36 + samples.length * 2, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22)
  data.writeUInt32LE(SONG_RATE, 24); data.writeUInt32LE(SONG_RATE * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2))
  return data
}
// Counted by decoding, since a raw H.264 stream carries no frame count.
const countFrames = async (file: string) => Number(await run('ffprobe', ['-v', 'error', '-threads', '0', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', file]))

const target = resolve(out), folder = dirname(target)
await mkdir(folder, { recursive: true })
const work = await mkdtemp(join(folder, '.film-')), profile = await mkdtemp(join(tmpdir(), 'starsector-film-')), raw = join(work, 'film.h264'), sound = join(work, 'song.wav')
let server: Awaited<ReturnType<typeof vite>> | undefined, browser: ReturnType<typeof spawn> | undefined
try {
  const site = await free(), port = await free()
  server = await vite({ server: { port: site, host: '127.0.0.1', hmr: false }, logLevel: 'error', cacheDir: join(profile, 'vite') }); await server.listen()
  browser = spawn(process.env.ECHO_BROWSER ?? 'brave', ['--headless', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--no-first-run', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' })
  let page: { webSocketDebuggerUrl: string } | undefined
  for (let i = 0; i < 100 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p: { type: string }) => p.type === 'page') } catch { /* starting */ } await pause(100) }
  if (!page) throw Error('The browser did not start')
  const socket = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>(), film = createWriteStream(raw); let id = 0, bytes = 0, wrong = 0
  await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }))
  socket.addEventListener('close', () => { for (const answer of waiting.values()) answer({ error: 'The browser closed' }); waiting.clear() })
  socket.addEventListener('message', event => {
    const m = JSON.parse(String(event.data)); if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id) }
    if (m.method === 'Runtime.bindingCalled' && m.params.name === 'takePiece') { const piece = Buffer.from(m.params.payload, 'base64'); bytes += piece.length; film.write(piece) }
    if (m.method === 'Runtime.exceptionThrown') { wrong++; console.log('PAGE', m.params.exceptionDetails.exception?.description) }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) { if (m.params.type === 'error') wrong++; console.log('PAGE', m.params.args.map((a: any) => a.value ?? a.description).join(' ').slice(0, 1800)) }
  })
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => { const n = ++id; waiting.set(n, m => m.error ? reject(Error(JSON.stringify(m.error))) : resolve(m.result)); socket.send(JSON.stringify({ id: n, method, params })) })
  const evaluate = async (expression: string, awaitPromise = false) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true })
    if (exceptionDetails) throw Error(`The page failed: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`)
    return result.value
  }
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  // Pieces arrive as events in the order they were sent, all before the answer to film().
  await send('Runtime.addBinding', { name: 'takePiece' }); await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.take = async piece => { takePiece(piece) }' })
  await send('Page.navigate', { url: `http://127.0.0.1:${site}/starsector-inside.html?view=jump` })
  let frames: number | undefined
  for (let i = 0; i < 300 && !frames; i++) { await pause(100); frames = await evaluate('window.__inside?.ready ? __inside.frames : undefined') }
  if (!frames) throw Error('The page was not ready within 30 seconds')
  if (to > frames) throw Error(`The clip ends at ${frames / FPS} s`)
  stage('Page ready')
  await evaluate(`__inside.film(${from}, ${to})`, true)
  await new Promise<void>((done, fail) => { film.on('error', fail); film.end(done) })
  const spent = stage('Filmed')
  if (wrong) throw Error(`The page reported ${wrong} errors, so the film can't be trusted`)
  console.log(`${((to - from) / spent).toFixed(1)} frames a second, ${(bytes / 1e6).toFixed(1)} MB raw`)
  socket.close(); browser.kill(); browser = undefined

  await writeFile(sound, wav(songSamples()))
  await run('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-f', 'h264', '-i', raw, '-ss', String(from / FPS), '-t', String((to - from) / FPS), '-i', sound, '-map', '0:v', '-map', '1:a',
    '-vf', 'scale=in_range=auto:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-r', String(FPS),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', target])
  stage('Encoded')
  const made = await countFrames(target); stage('Counted')
  console.log(`${made} frames in ${target}`)
  if (made !== to - from) throw Error(`Expected ${to - from} frames, the film has ${made}`)
} finally { browser?.kill(); await server?.close(); await pause(400); await rm(profile, { recursive: true, force: true, maxRetries: 5 }); await rm(work, { recursive: true, force: true }) }
