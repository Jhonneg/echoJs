// The jump into the Shell on starsector-stage.html?clip, in a headless browser with its own short-lived dev server.
// The page draws every frame however long it takes. Nothing is played or recorded.
//   node scripts/film-starsector-stage.ts film OUT.mp4 [FROM TO]     seconds, 5 to 30 by default. Needs ffmpeg
//   node scripts/film-starsector-stage.ts stills OUT_DIR SECOND...   pictures, plus graphics time at each
//   node scripts/film-starsector-stage.ts flashes FROM TO            the project's flash estimate, at 1024x768
// ECHO_SIZE=1920x1080   ECHO_CRF=20
import { spawn } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createServer as vite } from 'vite'
import { SONG_RATE, songSamples } from '../src/dev/starsectorStage/song.ts'

const FPS = 60, [, , job, ...rest] = process.argv
const [width, height] = (job === 'flashes' ? '1024x768' : process.env.ECHO_SIZE ?? '1920x1080').split('x').map(Number)
if (!['film', 'stills', 'flashes'].includes(job) || !rest.length) throw Error('Usage: film OUT.mp4 [FROM TO] | stills OUT_DIR SECOND... | flashes FROM TO')
const pause = (ms: number) => new Promise(done => setTimeout(done, ms))
const free = () => new Promise<number>(done => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => done(port)) }) })
const run = (command: string, args: string[]) => new Promise<string>((done, fail) => {
  const p = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] }); let text = '', errors = ''
  p.stdout.on('data', d => { text += d }); p.stderr.on('data', d => { errors += d }); p.on('error', fail)
  p.on('close', code => code ? fail(Error(`${command} failed: ${errors.slice(-800)}`)) : done(text))
})
function wav(samples: Float32Array) {
  const data = Buffer.alloc(44 + samples.length * 2)
  data.write('RIFF', 0); data.writeUInt32LE(36 + samples.length * 2, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22)
  data.writeUInt32LE(SONG_RATE, 24); data.writeUInt32LE(SONG_RATE * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2))
  return data
}

const work = await mkdtemp(join(tmpdir(), 'starsector-film-')), raw = join(work, 'film.h264'), sound = join(work, 'song.wav')
let server: Awaited<ReturnType<typeof vite>> | undefined, browser: ReturnType<typeof spawn> | undefined
try {
  const site = await free(), port = await free()
  server = await vite({ server: { port: site, host: '127.0.0.1', hmr: false }, logLevel: 'error', cacheDir: join(work, 'vite') }); await server.listen()
  browser = spawn(process.env.ECHO_BROWSER ?? 'brave', ['--headless', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--no-first-run', `--user-data-dir=${join(work, 'profile')}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' })
  let page: { webSocketDebuggerUrl: string } | undefined
  for (let i = 0; i < 100 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p: { type: string }) => p.type === 'page') } catch { /* starting */ } await pause(100) }
  if (!page) throw Error('The browser did not start')
  const socket = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>(), pieces = createWriteStream(raw); let id = 0, wrong = 0
  await new Promise(done => socket.addEventListener('open', done, { once: true }))
  socket.addEventListener('close', () => { for (const answer of waiting.values()) answer({ error: 'The browser closed' }); waiting.clear() })
  socket.addEventListener('message', event => {
    const m = JSON.parse(String(event.data)); if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id) }
    if (m.method === 'Runtime.bindingCalled' && m.params.name === 'takePiece') pieces.write(Buffer.from(m.params.payload, 'base64'))
    if (m.method === 'Runtime.exceptionThrown') { wrong++; console.log('PAGE', m.params.exceptionDetails.exception?.description) }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) { if (m.params.type === 'error') wrong++; console.log('PAGE', m.params.args.map((a: any) => a.value ?? a.description).join(' ').slice(0, 1800)) }
  })
  const send = (method: string, params = {}) => new Promise<any>((done, fail) => { const n = ++id; waiting.set(n, m => m.error ? fail(Error(JSON.stringify(m.error))) : done(m.result)); socket.send(JSON.stringify({ id: n, method, params })) })
  const evaluate = async (expression: string) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) throw Error(`The page failed: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`)
    return result.value
  }
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  await send('Runtime.addBinding', { name: 'takePiece' })
  await send('Page.navigate', { url: `http://127.0.0.1:${site}/starsector-stage.html?clip${process.env.ECHO_STAND ? '&stand=' + process.env.ECHO_STAND : ''}` })
  let frames: number | undefined
  for (let i = 0; i < 300 && !frames && !wrong; i++) { await pause(100); frames = await evaluate('window.__stage?.ready ? __stage.clip.frames : undefined') }
  if (!frames) throw Error('The page was not ready within 30 seconds')
  const started = performance.now(), spent = () => ((performance.now() - started) / 1000).toFixed(1) + ' s'

  if (job === 'stills') {
    const [folder, ...seconds] = rest
    await mkdir(folder, { recursive: true })
    for (const second of seconds.map(Number).sort((a, b) => a - b)) {
      const [phase, ms] = await evaluate(`__stage.clip.show(${Math.round(second * FPS)}), [__stage.clip.phase, __stage.clip.time()]`)
      await pause(150)
      await writeFile(join(folder, `${second}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
      console.log(`${second} s: ${phase}, ${ms.toFixed(1)} ms a picture`)
    }
  } else if (job === 'flashes') {
    const [from, to] = rest.map(x => Math.round(Number(x) * FPS))
    console.log(JSON.stringify(await evaluate(`__stage.clip.flashes(${from}, ${to})`), null, 1), spent())
  } else {
    const [out, fromText = '5', toText = '30'] = rest, from = Math.round(Number(fromText) * FPS), to = Math.min(frames, Math.round(Number(toText) * FPS)), target = resolve(out)
    await mkdir(dirname(target), { recursive: true })
    await evaluate(`__stage.clip.film(${from}, ${to}, async piece => takePiece(piece))`)
    await new Promise<void>((done, fail) => { pieces.on('error', fail); pieces.end(done) })
    console.log('Filmed', spent())
    await writeFile(sound, wav(songSamples()))
    await run('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-f', 'h264', '-i', raw, '-ss', String(from / FPS), '-t', String((to - from) / FPS), '-i', sound, '-map', '0:v', '-map', '1:a',
      '-vf', 'scale=in_range=auto:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', process.env.ECHO_CRF ?? '20', '-r', String(FPS),
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', target])
    const made = Number(await run('ffprobe', ['-v', 'error', '-threads', '0', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', target]))
    console.log(`${made} frames in ${target}`, spent())
    if (made !== to - from) throw Error(`Expected ${to - from} frames, the film has ${made}`)
  }
  if (wrong) throw Error(`The page reported ${wrong} errors, so the result can't be trusted`)
  socket.close()
} finally { browser?.kill(); await server?.close(); await pause(400); await rm(work, { recursive: true, force: true, maxRetries: 5 }) }
