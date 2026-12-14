// SC01 Starsector cockpit browser check. Builds a throwaway copy of the app in the scratch
// directory and captures the cockpit in headless Brave (GPU) with time frozen: the page clock
// stands still until the scene has loaded, then runs exactly 120 frames of 1/60 s and holds, so
// "before" and "after" captures show the same moment. "before" patches the scene to draw the code
// airframe everywhere (the pre-SC01 cockpit); "after" is the working tree. The after run compares
// against the before shots: portrait keeps the code airframe, so it must match (within the one
// level the 2D HUD canvas antialiases differently between runs).
// Also records draw calls, triangles and resource counts across three scene switches, and one
// live capture with a generated song (checked by eye). Generated audio only.
// Usage: node scripts/verify-starsector-cockpit.ts <scratch-dir> before|after
import { spawn, execFileSync, type ChildProcess } from 'node:child_process'
import { createServer } from 'node:net'
import { mkdtemp, mkdir, writeFile, readFile, cp, symlink, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const [scratch, mode] = process.argv.slice(2)
if (!scratch || (mode !== 'before' && mode !== 'after')) throw Error('usage: verify-starsector-cockpit.ts <scratch-dir> before|after')
const root = resolve('.'), build = resolve(scratch, `sc01-${mode}-build`), raw = resolve(scratch, 'sc01-shots')
const output = 'docs/evidence/starsector/sc01'
const sizes = [[1152, 720], [1920, 1080], [2560, 1080], [1280, 1024], [390, 844]] as const
const FRAMES = 120

await mkdir(output, { recursive: true })
await mkdir(raw, { recursive: true })
await rm(build, { recursive: true, force: true })
await mkdir(build, { recursive: true })
for (const f of ['src', 'public', 'index.html', 'package.json', 'vite.config.ts', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', 'tsconfig.scripts.json', 'tsconfig.tests.json'])
  await cp(join(root, f), join(build, f), { recursive: true }).catch(() => {})
await symlink(join(root, 'node_modules'), join(build, 'node_modules'))

const scenePath = join(build, 'src/scenes/starsector/StarsectorScene.tsx')
let scene = await readFile(scenePath, 'utf8')
const patch = (from: string, to: string) => {
  if (!scene.includes(from)) throw Error('patch point not found: ' + from)
  scene = scene.replace(from, to)
}
patch('    updateFlight(flight,', '    Object.assign(window, { __gl: gl })\n    updateFlight(flight,')
if (mode === 'before') patch('  if (portrait) return code\n', '  return code // before SC01: the code airframe everywhere\n')
await writeFile(scenePath, scene)
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error'], { cwd: build, stdio: 'inherit' })

// Frozen clock, only on #frozen pages: performance.now stands still until window.__run is set,
// then advances 1/60 s per animation frame for that many frames and holds.
const freeze = `if (location.hash === '#frozen') {
  let now = 1000, frames = 0, last = -1
  const raf = window.requestAnimationFrame.bind(window)
  performance.now = () => now
  window.__frames = () => frames
  window.requestAnimationFrame = callback => raf(stamp => {
    if (stamp !== last) { last = stamp; if (frames < (window.__run || 0)) { frames++; now += 1000 / 60 } }
    callback(now)
  })
}`

const pause = (ms: number) => new Promise(r => setTimeout(r, ms))
const port = () => new Promise<number>(r => {
  const s = createServer()
  s.listen(0, '127.0.0.1', () => { const n = (s.address() as { port: number }).port; s.close(() => r(n)) })
})
const [http, debug] = await Promise.all([port(), port()])
const profile = await mkdtemp(join(tmpdir(), 'echo-sc01-'))
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(http), '--strictPort'], { cwd: build, stdio: 'ignore' })
const browser: ChildProcess = spawn('brave', ['--headless', '--enable-gpu', '--use-angle=gl', '--mute-audio', '--no-sandbox', '--disable-dev-shm-usage',
  '--autoplay-policy=no-user-gesture-required', `--user-data-dir=${profile}`, `--remote-debugging-port=${debug}`, 'about:blank'], { stdio: 'ignore' })
const report: Record<string, any> = {
  source: `Throwaway build (${mode}); headless Brave with GPU; clock frozen, then ${FRAMES} frames of 1/60 s; generated audio only for the playing capture.`,
  errors: [], frames: {}, switching: [],
}
let ws: WebSocket | undefined
try {
  let pages: any
  for (let i = 0; i < 150; i++) { try { pages = await (await fetch(`http://127.0.0.1:${debug}/json`)).json(); break } catch { /* not up yet */ } await pause(100) }
  const socket = new WebSocket(pages[0].webSocketDebuggerUrl)
  ws = socket
  await new Promise(r => socket.addEventListener('open', r, { once: true }))
  let id = 0
  const pending = new Map<number, (m: any) => void>()
  socket.addEventListener('message', e => {
    const m = JSON.parse(String(e.data))
    if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id) }
    if (m.method === 'Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.exception?.description)
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') report.errors.push(m.params.args.map((a: any) => a.value ?? a.description).join(' '))
  })
  const send = (method: string, params = {}) => new Promise<any>((res, rej) => {
    const n = ++id
    pending.set(n, m => m.error ? rej(Error(JSON.stringify(m.error))) : res(m.result))
    socket.send(JSON.stringify({ id: n, method, params }))
  })
  const ev = async (expression: string) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true })
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description)
    return r.result.value
  }
  const wait = async (expression: string, tries = 150) => {
    for (let i = 0; i < tries; i++) { if (await ev(expression)) return; await pause(100) }
    throw Error('Timed out: ' + expression)
  }
  const resize = (width: number, height: number) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < height })
  const choose = (sceneId: string) => ev(`{const s=document.querySelector('#scene-select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'${sceneId}');s.dispatchEvent(new Event('change',{bubbles:true}))};true`)
  const modelLoaded = `performance.getEntriesByType('resource').some(r=>r.name.endsWith('/models/starsector/cockpit.glb'))`
  const frameInfo = `new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const g=window.__gl;r({calls:g.info.render.calls,triangles:g.info.render.triangles,geometries:g.info.memory.geometries,textures:g.info.memory.textures,programs:g.info.programs.length})})))`
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Page.addScriptToEvaluateOnNewDocument', { source: freeze })

  for (const [w, h] of sizes) {
    await resize(w, h)
    await send('Page.navigate', { url: `http://127.0.0.1:${http}/#frozen` })
    await wait(`!!document.querySelector('#scene-select')`)
    await choose('starsector')
    await wait('!!window.__gl')
    if (mode === 'after' && w > h) await wait(modelLoaded)
    await pause(1500)
    await ev(`window.__run=${FRAMES};true`)
    await wait(`window.__frames()===${FRAMES}`)
    await pause(300)
    report.frames[`${w}x${h}`] = await ev(frameInfo)
    const png = (await send('Page.captureScreenshot', { format: 'png' })).data
    await writeFile(join(raw, `${mode}-${w}x${h}.png`), Buffer.from(png, 'base64'))
    const jpeg = (await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data
    await writeFile(join(output, `${mode}-${w}x${h}.jpg`), Buffer.from(jpeg, 'base64'))
    console.log('shot', mode, `${w}x${h}`, JSON.stringify(report.frames[`${w}x${h}`]))
  }

  // Resources stay flat across three switches away and back (1920×1080).
  await resize(1920, 1080)
  await send('Page.navigate', { url: `http://127.0.0.1:${http}/` })
  await wait(`!!document.querySelector('#scene-select')`)
  await choose('starsector')
  await wait('!!window.__gl')
  await pause(2500)
  for (let i = 0; i < 3; i++) {
    await choose('lavender-peaks')
    await pause(1500)
    await choose('starsector')
    await pause(2500)
    report.switching.push(await ev(frameInfo))
  }

  // Playing, by eye: a generated 120 bpm loop (kick, bass, hats, pad) through the real file adapter.
  await ev(`{const rate=48000,n=rate*30,b=new ArrayBuffer(44+2*n),d=new DataView(b),txt=(o,t)=>[...t].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));
    txt(0,'RIFF');d.setUint32(4,36+2*n,true);txt(8,'WAVE');txt(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);txt(36,'data');d.setUint32(40,2*n,true);
    let seed=1,kp=0;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296*2-1},TAU=2*Math.PI;
    for(let i=0;i<n;i++){const t=i/rate,beat=t%0.5,step=t%0.125;let v=0.04*(Math.sin(TAU*220*t)+Math.sin(TAU*329.6*t));
      kp+=TAU*(42+108*Math.exp(-beat/0.03))/rate;v+=Math.sin(kp)*0.7*Math.exp(-beat/0.18);
      if(beat>=0.25)v+=Math.sign(Math.sin(TAU*55*t))*0.12*Math.exp(-(beat-0.25)/0.1);v+=rnd()*0.12*Math.exp(-step/0.03);
      d.setInt16(44+2*i,Math.max(-1,Math.min(1,v))*32000,true)}
    const dt=new DataTransfer();dt.items.add(new File([b],'generated-sc01.wav',{type:'audio/wav'}));const x=document.querySelector('input[type=file]');x.files=dt.files;x.dispatchEvent(new Event('change',{bubbles:true}))};true`)
  await wait(`!!document.querySelector('.scene-player button')`)
  await ev(`document.querySelector('.scene-player button').click();true`)
  await pause(9000)
  const playing = (await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data
  await writeFile(join(output, `${mode}-playing-1920x1080.jpg`), Buffer.from(playing, 'base64'))

  if (mode === 'after') {
    // Pixel comparison against the before shots, decoded in the page.
    const comparison: Record<string, any> = {}
    for (const [w, h] of sizes) {
      const before = (await readFile(join(raw, `before-${w}x${h}.png`))).toString('base64')
      const after = (await readFile(join(raw, `after-${w}x${h}.png`))).toString('base64')
      comparison[`${w}x${h}`] = await ev(`(async()=>{const load=async s=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});const c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height).data}
        const a=await load(${JSON.stringify(before)}),b=await load(${JSON.stringify(after)});let changed=0,any=0,most=0;
        for(let p=0;p<a.length;p+=4){const m=Math.max(Math.abs(a[p]-b[p]),Math.abs(a[p+1]-b[p+1]),Math.abs(a[p+2]-b[p+2]));if(m>0)any++;if(m>8)changed++;most=Math.max(most,m)}
        const n=a.length/4;return{changedOver8:+(changed/n*100).toFixed(2),anyDifference:any,largestDifference:most}})()`)
    }
    report.comparison = comparison
    const before = JSON.parse(await readFile(join(output, 'capture-before.json'), 'utf8'))
    report.checks = {
      // The 2D HUD canvas over the scene antialiases a few pixels one level apart run to run.
      portraitUnchanged: comparison['390x844'].largestDifference <= 1,
      portraitSameFrame: JSON.stringify(report.frames['390x844']) === JSON.stringify(before.frames['390x844']),
      sameDrawCalls: sizes.every(([w, h]) => report.frames[`${w}x${h}`].calls === before.frames[`${w}x${h}`].calls),
      switchingStable: report.switching.every((s: any) => JSON.stringify(s) === JSON.stringify(report.switching[0])),
    }
  }
  report.errors = report.errors.filter(Boolean)
  console.log(JSON.stringify({ frames: report.frames, switching: report.switching, comparison: report.comparison, checks: report.checks }, null, 1))
  assert.deepEqual(report.errors, [])
  if (report.checks) assert.deepEqual(Object.entries(report.checks).filter(([, v]) => !v), [])
} finally {
  await writeFile(join(output, `capture-${mode}.json`), JSON.stringify(report, null, 2) + '\n')
  ws?.close()
  browser.kill()
  server.kill()
  await pause(500)
  await rm(profile, { recursive: true, force: true }).catch(() => {})
  await rm(build, { recursive: true, force: true }).catch(() => {})
}
