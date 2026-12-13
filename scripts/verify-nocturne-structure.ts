// Nocturne song-structure browser check. Builds a throwaway copy of the app (in the given scratch
// directory) that exposes Nocturne's visual state, plays the BR9 generated song (intro, build
// with a riser, drop, breakdown, silence) through the real file adapter and analysis, and records
// the build, drop surge, fog, glow and light levels. Generated audio only.
// Usage: node scripts/verify-nocturne-structure.ts <scratch-dir>
import {spawn,execFileSync} from 'node:child_process'
import {createServer} from 'node:net'
import {mkdtemp,mkdir,writeFile,readFile,cp,symlink,rm} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const scratch=process.argv[2];if(!scratch)throw Error('usage: verify-nocturne-structure.ts <scratch-dir>')
const root=resolve('.'),build=resolve(scratch,'nocturne-structure-build'),output='docs/evidence/nocturne/structure'
await mkdir(output,{recursive:true});await rm(build,{recursive:true,force:true});await mkdir(build,{recursive:true})
for(const f of ['src','public','index.html','package.json','vite.config.ts','tsconfig.json','tsconfig.app.json','tsconfig.node.json','tsconfig.scripts.json','tsconfig.tests.json'])await cp(join(root,f),join(build,f),{recursive:true}).catch(()=>{})
await symlink(join(root,'node_modules'),join(build,'node_modules'))
const scenePath=join(build,'src/scenes/nocturne/LightingDriver.tsx');let scene=await readFile(scenePath,'utf8')
const hook='    applyNocturneVisualState(bound, state)\n'
if(!scene.includes(hook))throw Error('hook point not found')
scene=scene.replace(hook,hook+'    Object.assign(window, { __nocturne: state })\n')
await writeFile(scenePath,scene)
execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build','--logLevel','error'],{cwd:build,stdio:'inherit'})
const pause=ms=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<any>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const n=(s.address() as {port:number}).port;s.close(()=>r(n))})})
const [http,debug]=await Promise.all([port(),port()]),profile=await mkdtemp(join(tmpdir(),'echo-nocturne-structure-'))
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(http),'--strictPort'],{cwd:build,stdio:'ignore'})
const browser=spawn('brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required',`--user-data-dir=${profile}`,`--remote-debugging-port=${debug}`,'about:blank'],{stdio:'ignore'})
const report:Record<string,any>={source:'Throwaway build exposing the Nocturne visual state; production file adapter and analysis; generated 62 s song (intro 0–14 s, build 14–30 s, drop 30–46 s, breakdown 46–58 s, silence); headless Brave 1440×900.',errors:[],checks:{}}
let ws
try{
 let pages;for(let i=0;i<150;i++){try{pages=await(await fetch(`http://127.0.0.1:${debug}/json`)).json();break}catch{}await pause(100)}
 ws=new WebSocket(pages[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}))
 let id=0;const pending=new Map()
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description)})
 const send=(method,params={})=>new Promise<any>((r,j)=>{const n=++id;pending.set(n,m=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));ws.send(JSON.stringify({id:n,method,params}))})
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async(expression,tries=150)=>{for(let i=0;i<tries;i++){if(await ev(expression))return;await pause(100)}throw Error('Timed out: '+expression)}
 await send('Runtime.enable');await send('Page.enable')
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
 const shot=async name=>{const d=(await send('Page.captureScreenshot',{format:'png'})).data;await writeFile(join(output,name+'.png'),Buffer.from(d,'base64'));console.log('shot',name)}
 const open=async()=>{await send('Page.navigate',{url:`http://127.0.0.1:${http}/`});await wait(`!!document.querySelector('#scene-select')`)
  await ev(`{const s=document.querySelector('#scene-select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'nocturne');s.dispatchEvent(new Event('change',{bubbles:true}))};true`)
  await wait('!!window.__nocturne');await pause(1500)}
 // The generated song (48 kHz mono, deterministic noise). 120 bpm.
 const loadTrack=()=>ev(`{const rate=48000,secs=62,n=rate*secs,b=new ArrayBuffer(44+2*n),d=new DataView(b),txt=(o,t)=>[...t].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));txt(0,'RIFF');d.setUint32(4,36+2*n,true);txt(8,'WAVE');txt(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);txt(36,'data');d.setUint32(40,2*n,true);
  let seed=1;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296*2-1};let hp=0,prev=0,kp=0
  const TAU=2*Math.PI
  for(let i=0;i<n;i++){const t=i/rate;let v=0;const beat=t%0.5,step=t%0.125,noise=rnd();hp=0.6*(hp+noise-prev);prev=noise
   const pad=(Math.sin(TAU*220*t)+Math.sin(TAU*261.6*t)+Math.sin(TAU*329.6*t)+0.5*Math.sin(TAU*440*t))
   if(t<14){v+=pad*0.05+Math.sin(TAU*55*t)*0.08}
   else if(t<30){const k=(t-14)/16;v+=pad*(0.05+0.03*k)+Math.sin(TAU*55*t)*0.08;v+=hp*0.28*k*k;if(t>=22)v+=hp*0.25*Math.exp(-step/0.02);if(t>=22&&beat>=0.25&&beat<0.45)v+=noise*0.15*k*Math.exp(-(beat-0.25)/0.06)}
   else if(t<46){v+=pad*0.04;const kt=beat;kp+=TAU*(42+108*Math.exp(-kt/0.03))/rate;v+=Math.sin(kp)*0.7*Math.exp(-kt/0.18);
    if(beat>=0.25)v+=Math.sign(Math.sin(TAU*55*t))*0.12*Math.exp(-(beat-0.25)/0.1);v+=hp*0.2*Math.exp(-step/0.03);if(t%1>=0.5&&t%1<0.6)v+=noise*0.25*Math.exp(-(t%1-0.5)/0.05)}
   else if(t<58){v+=pad*0.035}
   d.setInt16(44+2*i,Math.max(-1,Math.min(1,v))*32000,true)}
  const dt=new DataTransfer();dt.items.add(new File([b],'generated-structure.wav',{type:'audio/wav'}));const x=document.querySelector('input[type=file]');x.files=dt.files;x.dispatchEvent(new Event('change',{bubbles:true}))};true`)
 const play=()=>ev(`document.querySelector('.scene-player button').click();true`)
 const sample=`(()=>{const n=window.__nocturne,st=n.song.structure;return{build:n.song.build,surge:n.song.surge,drops:st.drops,fogFar:n.atmosphere.fogFar,gate:n.atmosphere.level,magenta:n.channels.magentaMain.level,violet:n.channels.violet.level,bridge:n.channels.bridge.level,window:n.instances.cyanWindows[0]}})()`
 const record=async(seconds,shots={})=>{const rows:any[]=[],start=Date.now(),done=new Set();for(;;){const row=await ev(sample);row.t=(Date.now()-start)/1000;rows.push(row)
   for(const [s,name] of Object.entries(shots))if(!done.has(name)&&row.t>=+s){done.add(name);await shot(name)}
   if(row.t>seconds)return rows;await pause(100)}}
 await open();await loadTrack();await wait(`!!document.querySelector('.scene-player button')`);await play()
 const timeline=await record(42,{12:'intro-12s',29.5:'build-29s',30.9:'drop-31s',41:'after-41s'})
 const round=r=>Object.fromEntries(Object.entries<any>(r).map(([k,v])=>[k,typeof v==='number'&&Number.isFinite(v)?+v.toFixed(3):v]))
 report.timeline=timeline.map(round)
 const near=(t)=>timeline.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a)
 const surgeAt=timeline.find(r=>r.surge>0),peak=timeline.reduce((a,b)=>b.surge>a.surge?b:a)
 const intro=near(12),late=near(29.4)
 report.events={surgeStart:surgeAt?.t,peakSurge:peak.surge,peakAt:peak.t,gate:[late.gate,peak.gate],introBuild:intro.build,lateBuild:late.build,fog:[intro.fogFar,late.fogFar],window:[intro.window,late.window],magenta:[late.magenta,peak.magenta]}
 console.log(JSON.stringify(report.events))
 report.checks.quietIntro=timeline.filter(r=>r.t<14).every(r=>r.build<0.1&&r.surge===0)
 report.checks.buildClosesFogAndBrightensWindows=late.build>0.4&&late.fogFar<intro.fogFar-4&&late.window>intro.window+0.05
 report.checks.oneSurgeAtTheDrop=!!surgeAt&&surgeAt.t>=29.5&&surgeAt.t<33.5&&peak.drops===1&&peak.surge>0.5
 // The furthest the fog reaches within 3 s of the drop (a single sample can miss it if polling stalls).
 const cleared=Math.max(...timeline.filter(r=>surgeAt&&r.t>=surgeAt.t&&r.t<=surgeAt.t+3).map(r=>r.fogFar))
 report.checks.glowBloomsAndFogClears=peak.gate>late.gate+0.15&&cleared>intro.fogFar+4
 report.checks.fadesAfter=near(41).surge<0.1
 report.errors=report.errors.filter(Boolean)
 const failed=Object.entries(report.checks).filter(([,v])=>!v).map(([k])=>k);report.status=failed.length?'FAIL: '+failed.join(', '):'Nocturne structure checks PASS'
 console.log(JSON.stringify(report.checks));console.log(report.status)
 assert.deepEqual(report.errors,[]);assert.deepEqual(failed,[])
}finally{await writeFile(join(output,'capture.json'),JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill();await new Promise(r=>setTimeout(r,500));await rm(profile,{recursive:true,force:true}).catch(()=>{});await rm(build,{recursive:true,force:true}).catch(()=>{})}
