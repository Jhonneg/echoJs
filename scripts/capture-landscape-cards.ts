// UI11: the landscape card pictures. Renders each landscape at rest, with no audio, in a fresh
// headless Brave on the production build, hides the controls and title, and saves a 640 × 360
// WebP to src/assets/landscapes/. Rerun after a landscape's look changes, then rebuild.
// Name landscapes to redo only those: node scripts/capture-landscape-cards.ts nocturne
import {spawn} from 'node:child_process'
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
import {sceneNames,sceneOrder} from '../src/scenes/scene.ts'
const output='src/assets/landscapes',temporary=await mkdtemp(join(tmpdir(),'echo-cards-'))
await mkdir(output,{recursive:true})
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p))})})
const [httpPort,debugPort]=await Promise.all([port(),port()])
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(httpPort),'--strictPort'],{stdio:'ignore'})
const browser=spawn(process.env.ECHO_BROWSER||'brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage',`--user-data-dir=${join(temporary,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
let ws:WebSocket|undefined
const errors:string[]=[]
try{
 let pages;for(let i=0;i<120;i++){try{pages=await(await fetch(`http://127.0.0.1:${debugPort}/json`)).json();break}catch{}await pause(100)}assert.ok(pages)
 const socket=new WebSocket(pages[0].webSocketDebuggerUrl);ws=socket;await new Promise(r=>socket.addEventListener('open',r,{once:true}));let id=0;const pending=new Map()
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)})
 const send=(method:string,params={})=>new Promise<any>((r,j)=>{const n=++id;pending.set(n,(m:any)=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));socket.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error(method+' timeout'))},30000).unref()})
 const evaluate=async(expression:string)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async(expression:string,ms=30000)=>{for(let i=0;i<ms/50;i++){if(await evaluate(expression))return;await pause(50)}throw Error('Timed out '+expression)}
 await send('Runtime.enable');await send('Page.enable')
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false})
 for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${httpPort}/`)).ok)break}catch{}await pause(100)}
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.querySelector(".landscape-picker")')
 // Only the landscape: no controls, title or loading message.
 await evaluate(`(()=>{const s=document.createElement('style');s.textContent='.experience-controls,.scene-status,[class$="-brand"],.starsector-stage>div:last-child{visibility:hidden!important}';document.head.appendChild(s);return true})()`)
 const only=process.argv.slice(2);for(const scene of sceneOrder.filter(s=>!only.length||only.includes(s))){
  await evaluate(`(()=>{document.querySelector('.landscape-card[data-scene=${scene}]').click();return true})()`)
  await wait(`document.querySelector('main h1')?.textContent.startsWith(${JSON.stringify(sceneNames[scene])})&&!!document.querySelector('main canvas')`)
  await pause(6000) // let textures, fog and idle motion settle
  const shot=await send('Page.captureScreenshot',{format:'webp',quality:82,clip:{x:0,y:0,width:1280,height:720,scale:.5}})
  const bytes=Buffer.from(shot.data,'base64');await writeFile(`${output}/${scene}.webp`,bytes);console.log(scene,Math.round(bytes.length/1024)+' KB')
 }
 assert.deepEqual(errors,[])
}finally{ws?.close();browser.kill();server.kill();await pause(300);await rm(temporary,{recursive:true,force:true})}
