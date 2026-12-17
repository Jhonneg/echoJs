// NT10 fixed-camera slow atmosphere review. All audio and screenshots are generated-only.
import { spawn, spawnSync } from 'node:child_process'
import { mkdtemp, writeFile, copyFile, readFile, mkdir, cp, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'
import assert from 'node:assert/strict'
const contextOnly=process.env.ECHO_NT10_CONTEXT_ONLY==='1'
const costOnly=process.env.ECHO_NT10_COST_ONLY==='1'
const reduced=process.env.ECHO_NOCTURNE_REDUCED==='1'
const sourceRoot=process.env.ECHO_NT10_ROOT || process.cwd(),label=process.env.ECHO_NT10_LABEL || 'after'
const repository=process.cwd(), temporary=await mkdtemp(join(tmpdir(),'echo-nocturne-review-'))
const root=join(temporary,'app'), output=join(repository,'docs/evidence/nocturne/nt10',label)
await mkdir(root);await mkdir(output,{recursive:true})
for(const path of ['src','public','index.html','package.json','vite.config.ts'])await cp(join(path==='src'?sourceRoot:repository,path),join(root,path),{recursive:true})
await symlink(join(repository,'node_modules'),join(root,'node_modules'),'dir')
const generated=spawnSync(process.execPath,[join(repository,'scripts/generate-nocturne-atmosphere-review.ts')],{encoding:'utf8'})
assert.equal(generated.status,0,generated.stderr)
// Probes live in an isolated copy. Production source and analysis remain byte-identical.
const driverPath=join(root,'src/scenes/nocturne/LightingDriver.tsx')
let driver=await readFile(driverPath,'utf8')
const probe="\n    ;(window as any).__nocturneReview = () => {\n      const view=reviewReader.read()\n      return {camera:camera.position.toArray(),resources:{geometries:gl.info.memory.geometries,textures:gl.info.memory.textures,calls:gl.info.render.calls},feature:{session:view.session,status:view.status,context:{...view.context}},\n        atmosphere:{...state.atmosphere},response:state.context?{...state.context}:null,\n        actual:{gate:bound.gate.emissive.toArray(),haze:bound.haze.uniforms.glow.value.toArray(),fog:bound.fog.color.toArray(),near:bound.fog.near,far:bound.fog.far},\n        channels:Object.fromEntries(Object.entries(state.channels).map(([name,x])=>[name,x.level])),\n        emitters:bound.emitters.map(x=>({channel:x.channel,segment:x.segment,intensity:x.material.emissiveIntensity})),points:bound.lights.map(x=>({channel:x.channel,intensity:x.light.intensity,full:x.full}))}\n    }\n    ;(window as any).__nt10Settle=()=>{for(let i=0;i<7200;i++)updateNocturneVisualState(state,reviewReader,'audio',manual,reactivity,reducedMotion,1/60,performance.now()/1000)}\n"
assert.ok(driver.includes('    applyNocturneVisualState(bound, state)'))
driver=driver.replace('const scene = useThree(state => state.scene)','const {scene, camera, gl} = useThree()')
driver=driver.replace('    updateNocturneVisualState(state, musicFeatures,', `    const control=(window as any).__nt10Context
    const reviewReader={read:()=>{const v=musicFeatures.read();return control?{...v,status:'active' as const,updatedAtSeconds:performance.now()/1000-.001,context:control}:v}}
    updateNocturneVisualState(state, reviewReader,`)
driver=driver.replace('    applyNocturneVisualState(bound, state)', `    if(control){
      for(const name of Object.keys(state.channels) as NocturneVisualChannel[])state.channels[name].level=({magentaMain:.12,magentaSecondary:.04,cyanWindows:.04,cyanDetails:.05,cyanPanel:.1,violet:.025,violetSecondary:.025,bridge:0} as any)[name]
      state.bridge.levels.fill(0)
    }
    applyNocturneVisualState(bound, state)`+probe)
if(costOnly) driver=driver.replace('  const targets =', `  useFrame((_, dt) => {
    const w=window as any
    w.__nt10Cost ||= []
    if(gl.info.autoReset===false) {
      w.__nt10Cost.push({calls:gl.info.render.calls,triangles:gl.info.render.triangles,geometries:gl.info.memory.geometries,textures:gl.info.memory.textures,deltaSeconds:dt})
      if(w.__nt10Cost.length>120) w.__nt10Cost.shift()
    }
    gl.info.autoReset=false
    gl.info.reset()
  }, -2)
  const targets =`)
await writeFile(driverPath,driver)
const localPath=join(root,'src/audio/localFile.ts')
await writeFile(localPath,(await readFile(localPath,'utf8')).replace('      element = current','      element = current\n      ;(window as any).__reviewAudio = current'))
const freePort=()=>new Promise<any>(resolve=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>resolve(p))})})
const [port,debugPort]=await Promise.all([freePort(),freePort()]);const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const server=spawn(process.execPath,[join(root,'node_modules/vite/bin/vite.js'),'--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:root,stdio:'ignore'})
const browser=spawn('brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage',`--user-data-dir=${join(temporary,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
let ws,success=false
const errors:any[]=[], trace:any[]=[], frames:any[]=[]
try{
 let pages;for(let i=0;i<100;i++){try{pages=await(await fetch(`http://127.0.0.1:${debugPort}/json`)).json();break}catch{}await pause(100)}assert.ok(pages)
 ws=new WebSocket(pages[0].webSocketDebuggerUrl);await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}))
 let id=0;const pending=new Map()
 ws.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value||a.description).join(' '))})
 const send=(method,params={})=>new Promise<any>((resolve,reject)=>{const n=++id;pending.set(n,m=>m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result));ws.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))reject(Error(`${method} timed out`))},30000).unref()})
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async expression=>{for(let i=0;i<150;i++){if(await evaluate(expression))return;await pause(100)}throw Error(`Timed out ${expression}`)}
 await send('Runtime.enable');await send('Page.enable');await send('DOM.enable');await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});await send('Emulation.setDeviceMetricsOverride',{width:1440,height:810,deviceScaleFactor:1,mobile:false})
 await send('Page.navigate',{url:`http://127.0.0.1:${port}/`});await wait('!!document.querySelector(".landscape-picker")')
 await evaluate(`document.querySelector('details.audio-chooser').open=true;document.querySelector('.landscape-card[data-scene=nocturne]').click();true`)
 await wait('!!window.__nocturneReview')
 assert.equal(await evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'),reduced)
 if(contextOnly){
  await evaluate('document.querySelector("details.audio-chooser").open=false;true')
  const cases=[['quiet',{intensity:0,activity:0,brightness:.5,brightnessValid:false}],['low-spectrum',{intensity:.6,activity:0,brightness:.1,brightnessValid:true}],['high-spectrum',{intensity:.6,activity:0,brightness:.9,brightnessValid:true}],['dense',{intensity:.6,activity:1,brightness:.9,brightnessValid:true}],['invalid-brightness',{intensity:.6,activity:0,brightness:1,brightnessValid:false}],['maximum',{intensity:1,activity:1,brightness:1,brightnessValid:true}]]
  const casesOut:any[]=[]
  for(const [name,context]of cases){
   await evaluate('window.__nt10Context='+JSON.stringify(context));await pause(100);await evaluate('window.__nt10Settle();true');await pause(600)
   const review=await evaluate('window.__nocturneReview()')
   const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(join(output,'context-'+name+'.png'),Buffer.from(shot.data,'base64'))
   casesOut.push({name,context,review});console.log('context',name,review.actual.far)
  }
  await writeFile(join(output,'controlled-context.json'),JSON.stringify({method:'Synthetic controlled context at held fixture outputs;7200 offline1/60s updates settle the production controller for static comparisons, not a realtime transition claim.',cases:casesOut,errors},null,2))
  assert.deepEqual(errors,[]);success=true
 }else if(costOnly){
  await pause(4500)
  const samples=await evaluate('window.__nt10Cost')
  assert.ok(samples.length>20)
  await writeFile(join(output,'whole-frame-cost.json'),JSON.stringify({method:'Temporary info.autoReset=false; collect previous whole frame and reset at useFrame priority -2 before reflection/main render. Fixed camera, idle, Standard quality, no readback during sample interval. Delta is headless smoke only, not hardware performance acceptance.',samples,errors},null,2))
  assert.deepEqual(errors,[]);success=true;console.log('PASS whole-frame cost',label,samples.length)
 }else{
 const dom=await send('DOM.getDocument',{depth:-1});const file=await send('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'input[type=file]'})
 assert.ok(file.nodeId);await send('DOM.setFileInputFiles',{nodeId:file.nodeId,files:['/tmp/echo-nocturne-atmosphere-review.wav']})
 await wait('!!document.querySelector(".scene-player button")')
 await evaluate(`document.querySelector('details.audio-chooser').open=false;document.querySelector('.scene-player button').click();true`)
 await wait('!!window.__reviewAudio && !window.__reviewAudio.paused && window.__reviewAudio.currentTime>0.05')
 let nextFrame=0, lastPrint=-1
 while(true){
  const sample=await evaluate(`({audioTime:window.__reviewAudio.currentTime,paused:window.__reviewAudio.paused,review:window.__nocturneReview()})`)
  trace.push(sample)
  const t=sample.audioTime
  if(Math.floor(t)!==lastPrint){console.log('time',t.toFixed(2),'intensity',sample.review.feature.context.intensity.toFixed(3),'glow',sample.review.atmosphere.level.toFixed(3),'far',sample.review.actual.far.toFixed(2));lastPrint=Math.floor(t)}
  if(t>=nextFrame&&t<44.9){const result=await send('Page.captureScreenshot',{format:'jpeg',quality:85,captureBeyondViewport:false});const name=`frame-${String(frames.length).padStart(4,'0')}.jpg`;await writeFile(join(temporary,name),Buffer.from(result.data,'base64'));frames.push({name,time:t});nextFrame+=.4}
  if(t>=44.85||sample.paused)break
  await pause(35)
 }
 assert.ok(frames.length>90,`only ${frames.length} frames`)
 const section=(a,b)=>trace.filter(x=>x.audioTime>=a&&x.audioTime<b)
 for(const row of trace){
  const r=row.review;assert.deepEqual(r.camera,[0,1.6,5]);assert.deepEqual(r.actual.gate,r.actual.haze)
  if(label!=='before'){
   assert.equal(r.actual.near,17);assert.equal(r.actual.far,r.atmosphere.fogFar)
   assert.ok(r.actual.far>=66&&r.actual.far<=74);assert.ok(r.atmosphere.level<=.65)
  }
 }
 if(label!=='before'){
  const mean=(a,b)=>section(a,b).reduce((n,x)=>n+x.review.atmosphere.level,0)/section(a,b).length
  assert.ok(mean(17,19)>mean(7,9)*2)
  assert.ok(section(43,44.8).every(x=>x.review.atmosphere.level<(reduced?.04:.01)))
 }
 await evaluate('window.__originalReviewAudio=window.__reviewAudio')
 // UI12: landscapes are chosen by card; other menus keep their own control.
 async function pickLandscape(scene:string){await evaluate(`document.querySelector('.landscape-card[data-scene=${scene}]').click();true`);await pause(500)}
 function select(id:string,value:string){return id==='scene-select'?pickLandscape(value):selectControl(id,value)}
 async function selectControl(id,value){await evaluate(`document.getElementById(${JSON.stringify(id)}).value=${JSON.stringify(value)};document.getElementById(${JSON.stringify(id)}).dispatchEvent(new Event('change',{bubbles:true}));true`);await pause(200)}
 for(const scene of ['bloom','lavender-peaks','crimson-horizon','nocturne']){
  await select('scene-select',scene)
  assert.equal(await evaluate('window.__reviewAudio===window.__originalReviewAudio'),true)
 }
 await select('graphics-quality','low');await select('graphics-quality','standard')
 await select('nocturne-lighting-mode','manual')
 await evaluate(`document.querySelector('details.audio-chooser').open=true;Array.from(document.querySelectorAll('.nocturne-lighting-presets button')).find(b=>b.textContent==='All on').click();true`)
 await pause(300)
 assert.equal((await evaluate('window.__nocturneReview()')).channels.magentaMain,1)
 await select('nocturne-lighting-mode','audio');await pause(1200)
 assert.ok((await evaluate('window.__nocturneReview()')).channels.cyanPanel<.001)
 assert.deepEqual(errors,[])

 const concat=frames.map((f,i)=>`file '${join(temporary,f.name)}'\nduration ${i<frames.length-1?Math.max(.02,frames[i+1].time-f.time):.1}`).join('\n')
 await writeFile(join(temporary,'frames.txt'),concat+'\n')
 const audioStart=frames[0].time
 const ff=spawnSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(temporary,'frames.txt'),'-ss',String(audioStart),'-i','/tmp/echo-nocturne-atmosphere-review.wav','-map','0:v:0','-map','1:a:0','-c:v','libx264','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',join(output,'generated-music-demo.mp4')],{encoding:'utf8'})
 assert.equal(ff.status,0,ff.stderr)
 for(const [name,a,b]of [['quiet',7,9],['energetic',17,19],['recovery',26,28],['silence',43,44.8]] as const){
  const target=(a+b)/2
  const frame=frames.reduce((x,y)=>Math.abs(y.time-target)<Math.abs(x.time-target)?y:x)
  await copyFile(join(temporary,frame.name),join(output,name+'.jpg'))
 }
 await writeFile(join(output,'trace.json'),JSON.stringify({reducedMotion:reduced,source:'generated WAV through unmodified production analysis and app local-file path; temporary isolated-copy probes only',fixture:'/tmp/echo-nocturne-atmosphere-review.wav',sections:JSON.parse(await readFile('/tmp/echo-nocturne-atmosphere-review-sections.json','utf8')),frames,trace,errors,browser:await evaluate('navigator.userAgent')},null,2))
 await copyFile('/tmp/echo-nocturne-atmosphere-review-sections.json',join(output,'signal-sections.json'))
 assert.deepEqual(errors,[]);success=true;console.log('PASS',temporary,frames.length,'frames',trace.length,'samples')
}
}catch(e:any){console.error('FAIL',e);throw e}finally{ws?.close();browser.kill();server.kill();if(!success)console.log('partial temp',temporary)}
