// Looks for meshes that vanish for a single frame. Plays each landscape at rest in a fresh
// headless Brave on the production build, reads every rendered frame back in the page, and
// flags tiles that jump and return on the next frame. Reading back makes the driver fault
// behind src/engine/multisample.ts more likely, so this is stricter than watching.
// Usage: node scripts/verify-dropouts.ts [standard|low|high] [landscape ...]
import {spawn} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
import {sceneOrder} from '../src/scenes/scene.ts'
const [quality='standard',...chosen]=process.argv.slice(2),scenes=chosen.length?chosen:sceneOrder
const temporary=await mkdtemp(join(tmpdir(),'echo-dropouts-'))
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p))})})
const [httpPort,debugPort]=await Promise.all([port(),port()])
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--outDir',process.env.ECHO_DIST||'dist','--host','127.0.0.1','--port',String(httpPort),'--strictPort'],{stdio:'ignore'})
const browser=spawn(process.env.ECHO_BROWSER||'brave',['--headless','--enable-gpu',`--use-angle=${process.env.ECHO_ANGLE||'gl'}`,'--mute-audio','--no-sandbox','--disable-dev-shm-usage',`--user-data-dir=${join(temporary,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
// Runs in the page: 16 x 9 tile brightness for each frame, compared with the frames either side.
function watch(){
 const w=window as any,o=document.createElement('canvas');o.width=160;o.height=90
 const g=o.getContext('2d',{willReadFrequently:true})!,seen:Float32Array[]=[];w.__drops={frames:0,hits:[]};const run=w.__run=(w.__run||0)+1
 const frame=()=>{
  if(w.__run!==run)return
  g.drawImage(document.querySelector('main canvas') as HTMLCanvasElement,0,0,160,90)
  const d=g.getImageData(0,0,160,90).data,m=new Float32Array(144)
  for(let i=0;i<14400;i++)m[Math.floor(i/1600)*16+Math.floor(i%160/10)]+=(d[4*i]+d[4*i+1]+d[4*i+2])/300
  seen.push(m);if(seen.length>3)seen.shift();w.__drops.frames++
  if(seen.length===3){let tiles=0;for(let j=0;j<144;j++){const [a,b,c]=seen.map(s=>s[j]),jump=Math.min(Math.abs(b-a),Math.abs(b-c));if(jump>6&&Math.abs(a-c)<jump*.35)tiles++}if(tiles)w.__drops.hits.push(tiles)}
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame);return true
}
let ws:WebSocket|undefined;const errors:string[]=[],failed:string[]=[]
try{
 let pages;for(let i=0;i<120;i++){try{pages=await(await fetch(`http://127.0.0.1:${debugPort}/json`)).json();break}catch{}await pause(100)}assert.ok(pages)
 const socket=new WebSocket(pages[0].webSocketDebuggerUrl);ws=socket;await new Promise(r=>socket.addEventListener('open',r,{once:true}));let id=0;const pending=new Map()
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)})
 const send=(method:string,params={})=>new Promise<any>((r,j)=>{const n=++id;pending.set(n,(m:any)=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));socket.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error(method+' timeout'))},30000).unref()})
 const evaluate=async(expression:string)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async(expression:string)=>{for(let i=0;i<300;i++){if(await evaluate(expression))return;await pause(100)}throw Error('Timed out '+expression)}
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1600,height:900,deviceScaleFactor:1,mobile:false})
 for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${httpPort}/`)).ok)break}catch{}await pause(100)}
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.querySelector(".landscape-picker")')
 await evaluate(`(()=>{const e=document.getElementById('graphics-quality');e.value=${JSON.stringify(quality)};e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`)
 for(const scene of scenes){
  await evaluate(`document.querySelector('.landscape-card[data-scene=${scene}]').click();true`);await pause(2500);await wait('!!document.querySelector("main canvas")')
  await evaluate(`(${watch})()`);await pause(5000)
  const {frames,hits}=await evaluate('window.__drops') as {frames:number,hits:number[]}
  // Redline's posts, signs and lights really do cross a tile or two in one frame.
  const drops=hits.filter(tiles=>tiles>(scene==='redline'?3:0))
  console.log(scene.padEnd(16),quality,`${frames} frames, ${drops.length} dropouts`,drops.length?`largest ${Math.max(...drops)} of 144 tiles`:'',hits.length-drops.length?`(${hits.length-drops.length} small moving details ignored)`:'')
  if(drops.length||frames<100)failed.push(scene)
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[],'Dropouts or too few frames')
}finally{ws?.close();browser.kill();server.kill();await pause(300);await rm(temporary,{recursive:true,force:true})}
