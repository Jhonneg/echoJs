// Pictures of the Starsector test page (starsector-inside.html) in a headless browser, from its own short-lived dev server.
// node scripts/shot-starsector-inside.ts OUT_DIR 'view=aurelia-outside' 'view=aurelia-inside&time=1' ...   ECHO_SIZE=1920x1080
// Ask for a view more than once (add &n=2) to check that it always comes out the same: the hash must match.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer as vite } from 'vite'
const [, , output, ...asks] = process.argv, [width, height] = (process.env.ECHO_SIZE ?? '1920x1080').split('x').map(Number)
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const free = () => new Promise<number>(resolve => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => resolve(port)) }) })
await mkdir(output, { recursive: true })
const site = await free(), port = await free(), profile = await mkdtemp(join(tmpdir(), 'starsector-inside-'))
const server = await vite({ server: { port: site, host: '127.0.0.1', hmr: false }, logLevel: 'error', cacheDir: join(profile, 'vite') }); await server.listen()
const browser = spawn(process.env.ECHO_BROWSER ?? 'brave', ['--headless', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--no-first-run', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' })
try {
  let page: { webSocketDebuggerUrl: string } | undefined
  for (let i = 0; i < 100 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p: { type: string }) => p.type === 'page') } catch { /* starting */ } await pause(100) }
  if (!page) throw Error('The browser did not start')
  const socket = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>(); let id = 0
  await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }))
  socket.addEventListener('message', event => {
    const m = JSON.parse(String(event.data)); if (m.id) waiting.get(m.id)?.(m)
    if (m.method === 'Runtime.exceptionThrown') console.log('PAGE', m.params.exceptionDetails.exception?.description)
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) console.log('PAGE', m.params.args.map((a: any) => a.value ?? a.description).join(' ').slice(0, 1800))
  })
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => { const n = ++id; waiting.set(n, m => m.error ? reject(Error(JSON.stringify(m.error))) : resolve(m.result)); socket.send(JSON.stringify({ id: n, method, params })) })
  const evaluate = async (expression: string) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  for (const ask of asks) {
    await send('Page.navigate', { url: `http://127.0.0.1:${site}/starsector-inside.html?${ask}` })
    let state: { spent?: number, phase?: string } | undefined
    for (let i = 0; i < 250 && !state; i++) { await pause(100); state = await evaluate('window.__inside?.ready&&location.search==="?' + ask + '"?({spent:__inside.spent,phase:__inside.phase}):undefined') }
    if (!state) { console.log('NOT READY', ask); continue }
    await pause(300)
    const { data } = await send('Page.captureScreenshot', { format: 'png' }), query = new URLSearchParams(ask), name = (query.get('view') ?? 'view') + (query.has('at') ? '-' + query.get('at') : '') + (query.has('n') ? '-' + query.get('n') : '')
    await writeFile(join(output, name + '.png'), Buffer.from(data, 'base64')); console.log(name, createHash('sha1').update(data).digest('hex').slice(0, 8), state.phase ?? '', state.spent ? state.spent.toFixed(1) + ' ms a picture' : '')
  }
  socket.close()
} finally { browser.kill(); await server.close(); await pause(400); await rm(profile, { recursive: true, force: true }) }
