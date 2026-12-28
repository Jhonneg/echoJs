// Screenshots of the daytime Lavender Peaks, held at chosen moments, from the running dev server in a headless browser. No audio.
// node scripts/shot-lavender-day.ts OUT_DIR '{"calm":{},"curtain":{"light":[0,1,0,0.4],"petals":[5,-1,0,1]}}'
// ECHO_SIZE=1920x1080 ECHO_QUALITY=standard|low ECHO_URL=http://localhost:5173 ECHO_REDUCED=1
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const [, , output, poses = '{"calm":{}}'] = process.argv
const [width, height] = (process.env.ECHO_SIZE ?? '1920x1080').split('x').map(Number), url = process.env.ECHO_URL ?? 'http://localhost:5173'
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const port = await new Promise<number>(resolve => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => resolve(port)) }) })
await mkdir(output, { recursive: true })
const profile = await mkdtemp(join(tmpdir(), 'lavender-day-'))
const browser = spawn(process.env.ECHO_BROWSER ?? 'brave', ['--headless', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--no-first-run', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' })
const errors: string[] = []
try {
  let pages: { type: string, webSocketDebuggerUrl: string }[] | undefined
  for (let i = 0; i < 100 && !pages?.length; i++) { try { pages = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((p: { type: string }) => p.type === 'page') } catch { /* starting */ } await pause(100) }
  if (!pages?.length) throw Error('The browser did not start')
  const socket = new WebSocket(pages[0].webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>(); let id = 0
  await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }))
  socket.addEventListener('message', event => {
    const m = JSON.parse(String(event.data)); if (m.id) waiting.get(m.id)?.(m)
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? 'exception')
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push(m.params.args.map((a: any) => a.value ?? a.description).join(' ').slice(0, 1500))
  })
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => { const n = ++id; waiting.set(n, m => m.error ? reject(Error(JSON.stringify(m.error))) : resolve(m.result)); socket.send(JSON.stringify({ id: n, method, params })) })
  const evaluate = async (expression: string) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value }
  const until = async (expression: string) => { for (let i = 0; i < 300; i++) { if (await evaluate(expression)) return; await pause(100) } throw Error('Timed out: ' + expression) }
  await send('Runtime.enable'); await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  if (process.env.ECHO_REDUCED) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await send('Page.navigate', { url: `${url}/` }); await until('!!document.querySelector("main canvas")'); await pause(800)
  await evaluate(`window.__lavenderDay={};window.dispatchEvent(new KeyboardEvent('keydown',{key:'3',bubbles:true}));document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'3',bubbles:true}));true`)
  await until('!!document.querySelector(".lavender-day canvas")')
  if (process.env.ECHO_QUALITY === 'low') console.log('Low:', await evaluate(`(()=>{const b=[...document.querySelectorAll('button,option,input,label')].find(e=>/^low$/i.test((e.textContent||e.value||'').trim()));const q=b?.closest('select');if(q){Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(q,b.value);q.dispatchEvent(new Event('change',{bubbles:true}));return q.value}b?.click();return !!b})()`))
  await evaluate(`(()=>{const s=document.createElement('style');s.textContent='.experience-controls,.scene-status,.lavender-day-brand{display:none!important}';document.head.append(s)})()`)
  await pause(3000)
  for (const [name, pose] of Object.entries(JSON.parse(poses))) {
    await evaluate(`window.__lavenderDay=${JSON.stringify({ clock: [10, .1, 10, 0], light: [0, 0, 0, .3], gust: [-1, 0, 0, -1], petals: [-1, -1, 0, 0], look: [0, 0], kicks: Array(6).fill([-1, 0]), notes: Array(10).fill([-1, 0, 0, 0]), ...pose as object })};true`)
    await pause(500)
    const { data } = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(join(output, `${name}.png`), Buffer.from(data, 'base64')); console.log('SHOT', name)
  }
  console.log('GPU', await evaluate(`(()=>{const g=document.createElement('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()`))
  socket.close()
} finally { browser.kill(); await pause(400); await rm(profile, { recursive: true, force: true }) }
for (const e of new Set(errors)) console.log('PAGE:', e)
