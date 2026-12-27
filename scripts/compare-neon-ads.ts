// The neon city's live billboards (src/scenes/neon-city/adArt.ts) beside the approved demo's (ads.py),
// drawn at the same moments and sizes in headless Brave. Needs python3 with Pillow and numpy.
//   node scripts/compare-neon-ads.ts <output-dir>   about ten seconds
// Writes <state>-<aspect>.png (each pair: demo on the left, live on the right) and ads.json with the mean
// absolute difference (0-255) and the share of pixels that change in half a second at rest, live and in the
// demo. Stars, ridges and skylines are random and don't repeat Python's shapes, so the difference is a
// guide: look at the sheets. The live ads are in Japanese since 2026-12-27 and the demo's are not.
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ADS } from '../src/scenes/neon-city/music.ts'

const out = process.argv[2]
if (!out) throw Error('usage: compare-neon-ads.ts <output-dir>')
const HEIGHT = 300, ASPECTS = [1.4, 2.2], MOVES = .8

// `drop` is seconds since the drop, -1 for none, as in the demo. The live values follow from it.
const moment = (t: number, channel: number, drop = -1, hit = 0) => {
  const x = Math.min(1, Math.max(0, drop / .12))
  const hot = drop < 0 ? 0 : x * x * (3 - 2 * x) * Math.exp(-Math.max(0, drop - .5) / 1.1)
  const jump = drop < 0 ? 0 : Math.exp(-(((drop - .55) / .55) ** 2))
  const both = { t, kick: hit, snare: hit, mel: hit || .5 + .4 * Math.sin(Math.PI * t), hot }
  return {
    demo: { ...both, snares: channel, drop },
    live: { ...both, channel, held: drop > .3 ? 1 : 0, jump, vesper: drop > .55, road: t * 1.6 + 2.2 * Math.max(0, drop), aurora: t * (1.1 + hot), stars: t * (.03 + .5 * jump) },
  }
}
// Between them the states show all three Dead Air channels. `later` is rest half a second on, so a wrong
// direction or speed shows there as a difference from the demo.
const STATES = {
  rest: moment(2.1, 0), later: moment(2.6, 0), kick: moment(2.1, 1, -1, 1),
  'drop-0.45': moment(2.1, 2, .45), 'drop-1.2': moment(2.85, 0, 1.2),
}
const PYTHON = `
import json, os, sys
sys.dont_write_bytecode = True
job = json.load(sys.stdin); sys.path.insert(0, job['source'])
import ads
for state, m in job['states'].items():
    for A in job['aspects']:
        for name in job['ads']: ads.ADS[name](A, job['height'], m['t'], m).save(os.path.join(job['out'], f'{state}-{A}-{name}.png'), compress_level=1)
`
// Runs in the page: draws one sheet and measures it.
const sheet = async (live: any, demos: string[], names: string[], aspect: number, height: number, now: any, later: any, before: string[], after: string[]) => {
  const { drawAd } = await import('/src/scenes/neon-city/adArt.ts' as string)
  const width = Math.floor(height * aspect), gap = 6, label = 20, cell = 2 * width + gap, row = height + label + gap
  const page = new OffscreenCanvas(2 * cell + 3 * gap, 4 * row + gap), p = page.getContext('2d')!
  p.fillStyle = '#777'; p.fillRect(0, 0, page.width, page.height); p.font = '14px sans-serif'
  const draw = (name: string, m: any) => {
    const c = new OffscreenCanvas(width, height), ctx = c.getContext('2d', { willReadFrequently: true })!
    drawAd(name, ctx, width, height, m)
    return { c, data: ctx.getImageData(0, 0, width, height).data }
  }
  const read = async (png: string) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob())
    if (image.width !== width || image.height !== height) throw Error(`The demo's picture is ${image.width}x${image.height}`)
    const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(image, 0, 0)
    return { c: ctx.canvas, data: ctx.getImageData(0, 0, width, height).data }
  }
  const moved = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
    let n = 0
    for (let k = 0; k < a.length; k += 4) if (Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2])) > 8) n++
    return +(n / (a.length / 4)).toFixed(4)
  }
  const rows: Record<string, { difference: number, moving: number, demo: number }> = {}
  for (const [i, name] of names.entries()) {
    const x = gap + (i % 2) * (cell + gap), y = gap + (i >> 1) * row
    const demo = await read(demos[i]), b = draw(name, live)
    let sum = 0
    for (let k = 0; k < b.data.length; k++) if (k % 4 < 3) sum += Math.abs(demo.data[k] - b.data[k])
    rows[name] = { difference: +(sum / (b.data.length * .75)).toFixed(2), moving: moved(draw(name, now).data, draw(name, later).data), demo: moved((await read(before[i])).data, (await read(after[i])).data) }
    p.fillStyle = '#000'; p.fillText(`${name}: demo | live, difference ${rows[name].difference}`, x, y + 14)
    p.drawImage(demo.c, x, y + label); p.drawImage(b.c, x + width + gap, y + label)
  }
  const bytes = new Uint8Array(await (await page.convertToBlob()).arrayBuffer())
  let text = ''
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return { png: btoa(text), rows }
}

const pause = (ms: number) => new Promise(r => setTimeout(r, ms))
const port = () => new Promise<number>(r => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const n = (s.address() as { port: number }).port; s.close(() => r(n)) }) })
const began = Date.now()
await mkdir(out, { recursive: true })
const [http, debug] = await Promise.all([port(), port()]), scratch = await mkdtemp(join(tmpdir(), 'echo-neon-ads-'))
const python = spawn('python3', ['-c', PYTHON], { stdio: ['pipe', 'inherit', 'inherit'] })
const rendered = new Promise<void>((resolve, reject) => {
  python.once('error', reject)
  python.once('exit', code => code ? reject(Error(`ads.py stopped with code ${code}`)) : resolve())
})
rendered.catch(() => { /* reported where it is awaited */ })
python.stdin.end(JSON.stringify({ source: 'docs/evidence/nocturne/mix/source', out: scratch, ads: ADS, aspects: ASPECTS, height: HEIGHT, states: Object.fromEntries(Object.entries(STATES).map(([k, m]) => [k, m.demo])) }))
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(http), '--strictPort'], { stdio: 'ignore' })
const browser = spawn(process.env.ECHO_BROWSER || 'brave', ['--headless', '--mute-audio', '--no-sandbox', '--disable-dev-shm-usage',
  `--user-data-dir=${join(scratch, 'profile')}`, `--remote-debugging-port=${debug}`, 'about:blank'], { stdio: 'ignore' })
const closed = new Promise(r => { browser.once('exit', r); browser.once('error', r) })
const problems: string[] = [], states: Record<string, Record<string, number>> = {}, moving: Record<string, number> = {}, demoMoving: Record<string, number> = {}
let ws: WebSocket | undefined
try {
  let target = ''
  for (let i = 0; i < 150 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json() as { type: string, webSocketDebuggerUrl: string }[]).find(p => p.type === 'page')?.webSocketDebuggerUrl ?? '' } catch { /* still starting */ }
    if (!target) await pause(100)
  }
  if (!target) throw Error('The browser did not start')
  // The module's own address is a plain same-origin page: nothing else runs in it.
  const address = `http://127.0.0.1:${http}/src/scenes/neon-city/adArt.ts`
  for (let i = 0; ; i++) {
    try { if ((await fetch(address)).ok) break } catch { /* still starting */ }
    if (i > 150) throw Error('The dev server did not serve adArt.ts')
    await pause(100)
  }
  const socket = ws = new WebSocket(target)
  await new Promise(r => socket.addEventListener('open', r, { once: true }))
  let id = 0
  const pending = new Map<number, (m: any) => void>()
  socket.addEventListener('message', event => { const m = JSON.parse(String(event.data)); pending.get(m.id)?.(m); pending.delete(m.id) })
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => {
    const n = ++id
    const late = setTimeout(() => { if (pending.delete(n)) reject(Error(`${method} timed out`)) }, 30000)
    pending.set(n, m => { clearTimeout(late); if (m.error) reject(Error(`${method}: ${m.error.message}`)); else resolve(m.result) })
    socket.send(JSON.stringify({ id: n, method, params }))
  })
  const run = async (expression: string) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  await send('Page.navigate', { url: address })
  for (let i = 0; !await run(`location.href === ${JSON.stringify(address)} && document.readyState === 'complete'`); i++) {
    if (i > 200) throw Error('The page did not load')
    await pause(50)
  }
  await rendered
  for (const [state, m] of Object.entries(STATES)) for (const aspect of ASPECTS) {
    const [demos, before, after] = await Promise.all([state, 'rest', 'later'].map(s => Promise.all(ADS.map(name => readFile(join(scratch, `${s}-${aspect}-${name}.png`), 'base64')))))
    const made = await run(`(${sheet})(${[m.live, demos, ADS, aspect, HEIGHT, STATES.rest.live, STATES.later.live, before, after].map(v => JSON.stringify(v)).join(', ')})`) as Awaited<ReturnType<typeof sheet>>
    await writeFile(join(out, `${state}-${aspect}.png`), Buffer.from(made.png, 'base64'))
    states[`${state}-${aspect}`] = Object.fromEntries(Object.entries(made.rows).map(([name, r]) => [name, r.difference]))
    for (const [name, r] of Object.entries(made.rows)) {
      moving[name] = Math.min(moving[name] ?? 1, r.moving); demoMoving[name] = Math.min(demoMoving[name] ?? 1, r.demo)
    }
  }
  for (const [name, share] of Object.entries(moving)) if (share < MOVES * demoMoving[name]) problems.push(`${name} moves less at rest than in the demo: ${(share * 100).toFixed(2)}% of pixels in half a second (the demo: ${(demoMoving[name] * 100).toFixed(2)}%)`)
} catch (error) {
  problems.push(error instanceof Error ? error.message : String(error))
} finally {
  ws?.close()
  python.kill(); browser.kill(); server.kill()
  await Promise.race([closed, pause(5000)])
  await rm(scratch, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}
await writeFile(join(out, 'ads.json'), `${JSON.stringify({ seconds: (Date.now() - began) / 1000, moving, demoMoving, difference: states, problems }, null, 1)}\n`)
console.log(Object.entries(moving).map(([name, share]) => `${share < MOVES * demoMoving[name] ? 'FAIL' : 'pass'}  ${name} moves at rest (${(share * 100).toFixed(2)}% of pixels, demo ${(demoMoving[name] * 100).toFixed(2)}%), difference ${Object.values(states).map(s => s[name]).join(' ')}`).join('\n'))
for (const p of problems) console.error(`FAIL  ${p}`)
process.exit(problems.length ? 1 : 0)
