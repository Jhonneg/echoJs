// LP-M1: the revealed Lavender Peaks moon no longer reacts to the bass pulse.
// Builds an isolated temporary copy (working tree, or ECHO_LP_REF=<git ref>) with a probe that holds
// every scene input fixed, opens the moon and sets the bass pulse (halo.x) to 0 or 1. Fresh headless
// Brave, no audio. Compares canvas pixels. ECHO_LP_BEFORE=<dir> also compares pulse 0 with that run.
import {spawn,spawnSync} from 'node:child_process'
import {cp,mkdir,mkdtemp,readFile,symlink,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
const ref=process.env.ECHO_LP_REF,label=process.env.ECHO_LP_LABEL||(ref?'before':'after')
const output=resolve('docs/evidence/lavender-peaks/steady-moon',label),root=process.cwd()
await mkdir(output,{recursive:true})
const copy=await mkdtemp(join(tmpdir(),'echo-steady-moon-'))
const files=['src','public','index.html','audio-lab.html','package.json','vite.config.ts','tsconfig.json','tsconfig.app.json','tsconfig.node.json','tsconfig.scripts.json','tsconfig.tests.json']
if(ref){const archive=spawnSync('sh',['-c',`git archive ${ref} ${files.join(' ')} | tar -x -C ${copy}`],{encoding:'utf8'});assert.equal(archive.status,0,archive.stderr)}
else for(const f of files)await cp(f,join(copy,f),{recursive:true})
await symlink(join(root,'node_modules'),join(copy,'node_modules'))
// The probe runs after the scene's own per-frame update, so it wins every frame.
const scenePath=join(copy,'src/scenes/lavender-peaks/LavenderPeaksScene.tsx'),anchor='    look.set(aim.x + motion.driftX, aim.y + motion.driftY)\n'
const scene=await readFile(scenePath,'utf8');assert.equal(scene.split(anchor).length,2,'probe anchor')
await writeFile(scenePath,scene.replace(anchor,anchor+`    const probe = (window as unknown as { __moonProbe?: { pulse: number } }).__moonProbe
    if (probe) {
      light.set(0, 1, 1, 1); halo.set(probe.pulse, 0); accents.set(0, 0, 0, 0); weather.set(0, 0); movement.set(0, 0)
      phases.set(.3, .3, .3, .3); aurora.set(.3, 0); look.set(0, 0)
    }
`))
const built=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build'],{cwd:copy,encoding:'utf8'});assert.equal(built.status,0,built.stderr)
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p))})})
const [httpPort,debugPort]=await Promise.all([port(),port()])
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(httpPort),'--strictPort'],{cwd:copy,stdio:'ignore'})
const browser=spawn(process.env.ECHO_BROWSER||'brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage',`--user-data-dir=${join(copy,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
let ws:WebSocket|undefined
const report:Record<string,any>={source:`Isolated temporary copy of ${ref??'the working tree'} with a scene-input probe, production build, fresh headless Brave/CDP at 960 × 540 Standard, no audio. Moon fully open, valley and meadow light 1, every other input fixed.`,errors:[],checks:{}}
try{
 let pages;for(let i=0;i<120;i++){try{pages=await(await fetch(`http://127.0.0.1:${debugPort}/json`)).json();break}catch{}await pause(100)}assert.ok(pages)
 const socket=new WebSocket(pages[0].webSocketDebuggerUrl);ws=socket;await new Promise(r=>socket.addEventListener('open',r,{once:true}));let id=0;const pending=new Map()
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)})
 const send=(method:string,params={})=>new Promise<any>((r,j)=>{const n=++id;pending.set(n,(m:any)=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));socket.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error(method+' timeout'))},60000).unref()})
 const evaluate=async(expression:string)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async(expression:string,ms=30000)=>{for(let i=0;i<ms/100;i++){if(await evaluate(expression))return;await pause(100)}throw Error('Timed out '+expression)}
 const shot=async(name:string)=>{const s=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(join(output,name+'.png'),Buffer.from(s.data,'base64'));return s.data as string}
 // Software WebGL leaves up to 4 levels of frame-to-frame noise at a held frame; count only larger changes.
 const NOISE=4
 // Pixel comparison in the page: decode both PNGs and count pixels with any channel difference.
 const compare=(a:string,b:string)=>evaluate(`(async()=>{const NOISE=${NOISE};const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+s});const [x,y]=await Promise.all([load(${JSON.stringify(a)}),load(${JSON.stringify(b)})]);const c=document.createElement('canvas');c.width=x.width;c.height=x.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(x,0,0);const p=g.getImageData(0,0,c.width,c.height).data;g.clearRect(0,0,c.width,c.height);g.drawImage(y,0,0);const q=g.getImageData(0,0,c.width,c.height).data;let n=0,s=0,max=0,x0=1e9,y0=1e9,x1=-1,y1=-1;for(let i=0;i<p.length;i+=4){const d=Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]));if(d){n++;max=Math.max(max,d)}if(d>NOISE){s++;const k=i/4,px=k%c.width,py=Math.floor(k/c.width);x0=Math.min(x0,px);y0=Math.min(y0,py);x1=Math.max(x1,px);y1=Math.max(y1,py)}}return{differingPixels:n,maxChannelDifference:max,aboveNoise:s,aboveNoiseBox:s?[x0,y0,x1,y1]:null}})()`)
 await send('Runtime.enable');await send('Page.enable')
 await send('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:1,mobile:false})
 for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${httpPort}/`)).ok)break}catch{}await pause(100)}
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.getElementById("scene-select")')
 await evaluate(`(()=>{const s=document.createElement('style');s.textContent='.experience-controls,.scene-status,[class$="-brand"]{display:none!important}';document.head.append(s);window.__moonProbe={pulse:0};const e=document.getElementById('scene-select');e.value='lavender-peaks';e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`)
 await wait(`document.querySelector('main h1').textContent.startsWith('Lavender Peaks')&&!!document.querySelector('main canvas')`)
 await pause(4000)
 const rest=await shot('pulse-0');await pause(1500);const again=await shot('pulse-0-again')
 report.checks.restRepeat=await compare(rest,again)
 assert.equal(report.checks.restRepeat.aboveNoise,0,'the probe holds the frame still')
 await evaluate('window.__moonProbe.pulse=1;true');await pause(1500)
 const peak=await shot('pulse-1')
 report.checks.pulse0VsPulse1=await compare(rest,peak)
 if(process.env.ECHO_LP_BEFORE){
  const before=(await readFile(join(resolve(process.env.ECHO_LP_BEFORE),'pulse-0.png'))).toString('base64')
  report.checks.pulse0VsBeforePulse0=await compare(before,rest)
 }
 assert.deepEqual(report.errors,[]);report.status='measured';console.log(JSON.stringify(report.checks))
}catch(e:any){report.failure=String(e);throw e}finally{await writeFile(join(output,'results.json'),JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill()}
