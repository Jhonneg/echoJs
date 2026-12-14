// VC01 · generated-only browser check of the lab voice estimate through the real AnalyserNode.
// Run after npm run build. Uses installed Brave/CDP (or ECHO_BROWSER). Never opens a capture picker or user file.
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'
import assert from 'node:assert/strict'

const temporary = await mkdtemp(join(tmpdir(), 'echo-vc01-'))
const freePort = () => new Promise<number>((resolve, reject) => { const socket = createServer(); socket.on('error', reject); socket.listen(0, '127.0.0.1', () => { const port = (socket.address() as { port: number }).port; socket.close(() => resolve(port)) }) })
const [port, browserPort] = await Promise.all([freePort(), freePort()])
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
const browser = spawn(process.env.ECHO_BROWSER || 'brave', ['--headless', '--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', `--user-data-dir=${join(temporary, 'profile')}`, `--remote-debugging-port=${browserPort}`, 'about:blank'], { stdio: 'ignore' })
let ws: WebSocket | undefined
const errors: string[] = []
try {
  let pages: { webSocketDebuggerUrl: string }[] | undefined
  for (let i = 0; i < 80 && !pages; i++) { try { pages = await (await fetch(`http://127.0.0.1:${browserPort}/json`)).json() } catch { await pause(100) } }
  assert.ok(pages, 'Browser must start')
  const socket = new WebSocket(pages[0].webSocketDebuggerUrl)
  ws = socket
  await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }))
  let id = 0
  const pending = new Map<number, (message: { error?: unknown; result?: unknown }) => void>()
  socket.addEventListener('message', event => {
    const message = JSON.parse(String(event.data))
    if (message.id) { pending.get(message.id)?.(message); pending.delete(message.id) }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text)
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map((a: { value?: string; description?: string }) => a.value || a.description).join(' '))
  })
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => {
    const request = ++id
    pending.set(request, message => message.error ? reject(Error(JSON.stringify(message.error))) : resolve(message.result))
    socket.send(JSON.stringify({ id: request, method, params }))
    setTimeout(() => { if (pending.delete(request)) reject(Error(`${method} timed out`)) }, 60000).unref()
  })
  const evaluate = async (expression: string) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description)
    return result.result.value
  }
  const waitFor = async (expression: string, timeout = 30000) => {
    const end = Date.now() + timeout
    while (Date.now() < end) { if (await evaluate(expression)) return; await pause(100) }
    throw Error(`Timed out: ${expression}`)
  }
  await send('Runtime.enable'); await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/audio-lab.html` })
  await waitFor(`!!document.getElementById('voice-meters')`)
  await evaluate(`(()=>{const v=document.getElementById('volume');v.value='0.25';v.dispatchEvent(new Event('input'))})()`)

  // Sample the meter table every 100 ms over 10 s of each generated fixture (rests included).
  const results: Record<string, Record<string, number | string>> = {}
  for (const fixture of ['voice-sung', 'voice-band', 'voice-pad', 'voice-saw-lead', 'voice-drums', 'voice-piano', 'voice-rap-808', 'voice-trap-beat']) {
    await evaluate(`(()=>{document.getElementById('fixture').value=${JSON.stringify(fixture)};document.getElementById('play').click()})()`)
    await waitFor(`document.getElementById('format').textContent.includes('isPlaying true')`)
    results[fixture] = await evaluate(`(async()=>{
      await new Promise(r=>setTimeout(r,1500)); const rows=[], pitches=new Set()
      for(let i=0;i<100;i++){await new Promise(r=>setTimeout(r,100)); rows.push([...document.querySelectorAll('#voice-meters tr')].map(r=>Number(r.children[1].textContent))); pitches.add(document.getElementById('voice-pitch').textContent.split(' · ')[1]??'')}
      const names=['voice','melody','clarity','syllable','vowel','movement','centre'], out={}
      names.forEach((n,k)=>out[n]=Number((rows.reduce((a,r)=>a+r[k],0)/rows.length).toFixed(3)))
      out.stereoRows=rows.filter(r=>r[6]>0).length; out.format=document.getElementById('format').textContent.split('\\n')[0]; out.notes=[...pitches].filter(Boolean).slice(0,6).join(' ')
      return out })()`)
    await evaluate(`document.getElementById('stop').click()`)
    await waitFor(`document.getElementById('format').textContent.includes('reset')`, 10000)
    assert.equal(await evaluate(`Number(document.querySelector('#voice-meters td').textContent)`), 0, `${fixture} voice resets on stop`)
  }
  console.table(results)
  const voice = (id: string) => Number(results[id].voice)
  assert.ok(voice('voice-sung') >= .5, 'sung line reads as voice through the real analyser')
  for (const id of ['voice-pad', 'voice-drums', 'voice-piano', 'voice-trap-beat']) assert.ok(voice(id) <= .2 && voice(id) <= voice('voice-sung') / 2, `${id} stays low`)
  for (const id of Object.keys(results)) assert.equal(results[id].stereoRows, 0, `${id}: mono WAV must not enable the centre cue`)
  await writeFile(join(temporary, 'vc01-voice.json'), JSON.stringify(results, null, 2))
  const screenshot = await send('Page.captureScreenshot')
  await writeFile(join(temporary, 'vc01-lab.png'), Buffer.from(screenshot.data, 'base64'))
  for (const [width, height] of [[390, 844], [1440, 900]] as const) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `no horizontal overflow at ${width}px`)
  }
  // Production exclusion: the lab, fixtures and detector must not ship in dist.
  assert.equal((await readdir('dist')).includes('audio-lab.html'), false)
  for (const asset of (await readdir('dist/assets')).filter(name => name.endsWith('.js'))) {
    const contents = await readFile(join('dist/assets', asset), 'utf8')
    for (const marker of ['VC01', 'syllableRatio', 'voice-saw-lead', 'centsStd']) assert.equal(contents.includes(marker), false, `${asset} contains ${marker}`)
  }
  assert.deepEqual(errors, [])
  console.log(`PASS VC01 voice lab · evidence in ${temporary}`)
} finally { ws?.close(); browser.kill(); server.kill() }
