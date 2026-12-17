// UI05 file player: position bar, time and Space. Production build, fresh headless Brave,
// generated 45 s WAV only. The tab case uses an explicitly mocked generated stream.
import {spawn,spawnSync} from 'node:child_process'
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
const output='docs/evidence/interface-file-player',temporary=await mkdtemp(join(tmpdir(),'echo-file-player-'))
await mkdir(output,{recursive:true})
const generated=spawnSync(process.execPath,['scripts/generate-audio-fixture.ts','--long'],{encoding:'utf8'});assert.equal(generated.status,0,generated.stderr)
const fixture=join(tmpdir(),'echo-permitted-tones-long.wav')
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p))})})
const [httpPort,debugPort]=await Promise.all([port(),port()])
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(httpPort),'--strictPort'],{stdio:'ignore'})
const browser=spawn(process.env.ECHO_BROWSER||'brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required',`--user-data-dir=${join(temporary,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
let ws:WebSocket|undefined
const report:Record<string,any>={source:'Production build, fresh headless Brave/CDP profile, generated 45 s local WAV and an explicitly mocked generated tab stream. Native picker, audibility, touch hardware and real songs not verified.',errors:[],screenshots:[],checks:[]}
try{
 let pages;for(let i=0;i<120;i++){try{pages=await(await fetch(`http://127.0.0.1:${debugPort}/json`)).json();break}catch{}await pause(100)}assert.ok(pages)
 const socket=new WebSocket(pages[0].webSocketDebuggerUrl);ws=socket;await new Promise(r=>socket.addEventListener('open',r,{once:true}));let id=0;const pending=new Map()
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)})
 const send=(method:string,params={})=>new Promise<any>((r,j)=>{const n=++id;pending.set(n,(m:any)=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));socket.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error(method+' timeout'))},30000).unref()})
 const evaluate=async(expression:string)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async(expression:string,ms=20000)=>{for(let i=0;i<ms/50;i++){if(await evaluate(expression))return;await pause(50)}throw Error('Timed out '+expression)}
 const metrics=async(width:number,height:number)=>{await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await pause(300)}
 const screenshot=async(name:string)=>{const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(`${output}/${name}.png`,Buffer.from(shot.data,'base64'));report.screenshots.push(name)}
 const mouse=(type:string,x:number,y:number,extra={})=>send('Input.dispatchMouseEvent',{type,x,y,...extra})
 const key=async(k:string,code:string,vk:number,text?:string)=>{await send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:vk,...(text?{text,unmodifiedText:text}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:vk})}
 const space=()=>key(' ','Space',32,' ')
 const wake=async()=>{await mouse('mouseMoved',5+Math.random(),5);await pause(250)}
 const blur=()=>evaluate('document.activeElement?.blur();true')
 const now=()=>evaluate(`({time:window.__audio.currentTime,paused:window.__audio.paused,ended:window.__audio.ended,labels:[...document.querySelectorAll('.player-time')].map(e=>e.textContent),button:document.querySelector('.scene-player button').textContent,status:document.querySelector('#audio-feedback-status').textContent,scene:document.querySelector('main h1').textContent.replace(' — music visualizer','')})`)
 const near=(a:number,b:number,tolerance:number,label:string)=>assert.ok(Math.abs(a-b)<=tolerance,`${label}: ${a} not within ${tolerance} of ${b}`)
 await send('Runtime.enable');await send('Page.enable');await send('DOM.enable');await metrics(1440,810)
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.__audio=this;window.__plays=(window.__plays||0)+1;return play.call(this)}`})
 for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${httpPort}/`)).ok)break}catch{}await pause(100)}
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.querySelector(".landscape-picker")')
 const dom=await send('DOM.getDocument',{depth:-1}),file=await send('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'input[type=file]'})
 await send('DOM.setFileInputFiles',{nodeId:file.nodeId,files:[fixture]})

 // 1. Times read 0:00 / 0:45 once the length is known, and advance while playing.
 await wait(`[...document.querySelectorAll('.player-time')].map(e=>e.textContent).join('/')==='0:00/0:45'`)
 assert.equal(await evaluate(`document.querySelector('.player-progress input').getAttribute('aria-valuetext')`),'0:00 of 0:45')
 await evaluate('document.querySelector(".scene-player button").click();true');await wait('window.__audio&&!window.__audio.paused&&window.__audio.currentTime>.1')
 await pause(2300);let s=await now();assert.ok(s.time>=2,`time ${s.time}`)
 const seconds=(text:string)=>text.split(':').reduce((sum,part)=>sum*60+Number(part),0)
 // Labels refresh every 250 ms, so allow one refresh of lag.
 near(seconds(s.labels[0]),s.time,1,'elapsed label');assert.equal(s.labels[1],'0:45')
 await screenshot('desktop-playing');report.checks.push({case:'Loaded file reads 0:00 / 0:45; time advances while playing',state:s})

 // 2. Dragging: the label follows the drag, the file jumps only on release, playback continues.
 await wake()
 const bar=await evaluate(`(()=>{const r=document.querySelector('.player-progress input').getBoundingClientRect();return{x:r.x,y:r.y+r.height/2,w:r.width}})()`)
 const before=(await now()).time
 await mouse('mousePressed',bar.x+bar.w*.25,bar.y,{button:'left',clickCount:1});await mouse('mouseMoved',bar.x+bar.w*.5,bar.y,{button:'left'});await pause(400)
 const during=await now();assert.ok(during.time<before+2,`file jumped while dragging: ${before} -> ${during.time}`)
 near(seconds(during.labels[0]),22.5,2,'label follows the drag')
 await mouse('mouseReleased',bar.x+bar.w*.5,bar.y,{button:'left',clickCount:1});await pause(400)
 s=await now();near(s.time,22.5+.4,1.5,'jumped to the release point');assert.equal(s.paused,false);assert.equal(s.status,'Playing local audio.')
 report.checks.push({case:'Drag from 25% to 50%: label followed, file jumped only on release, kept playing',during,after:s})

 // 3. Keyboard on the bar jumps 5 s and does not switch landscape.
 await evaluate('document.querySelector(".player-progress input").focus();true')
 let t=(await now()).time;await key('ArrowRight','ArrowRight',39);await pause(150);s=await now();near(s.time,t+5,.6,'ArrowRight +5 s');assert.equal(s.scene,'Bloom')
 t=s.time;await key('ArrowLeft','ArrowLeft',37);await pause(150);s=await now();near(s.time,t-5,.6,'ArrowLeft -5 s');assert.equal(s.scene,'Bloom')
 await key('Home','Home',36);await pause(150);near((await now()).time,0,.4,'Home')
 report.checks.push('Bar focused: ArrowRight/ArrowLeft jumped 5 s, Home went to the start; landscape stayed Bloom')

 // 4. Space toggles with nothing focused; not on a focused button.
 await blur();await space();await wait('window.__audio.paused',3000);await wait(`document.querySelector('.scene-player button').textContent==='Play'`,2000)
 await space();await wait('!window.__audio.paused',3000)
 await wake();await evaluate('document.querySelector(\'button[aria-label="Next landscape"]\').focus();true');await space();await pause(600)
 s=await now();assert.equal(s.paused,false,'Space on a focused button also toggled playback');assert.equal(s.scene,'Lavender Peaks','Space pressed the focused button')
 report.checks.push('Space paused and resumed with nothing focused; on the focused Next button it pressed the button only (Lavender Peaks), playback continued')

 // 5. Jumping while paused, and after the end, continues from the new point.
 await blur();await space();await wait('window.__audio.paused',3000)
 await evaluate('document.querySelector(".player-progress input").focus();true');await key('End','End',35)
 await wait('window.__audio.ended',3000);await wait(`document.querySelector('.scene-player button').textContent==='Replay'`,2000);s=await now();assert.equal(s.labels[0],'0:45')
 await key('ArrowLeft','ArrowLeft',37);await pause(300);s=await now();near(s.time,40,.6,'back 5 s from the end');assert.equal(s.ended,false);await wait(`document.querySelector('.scene-player button').textContent==='Play'`,2000)
 await blur();await space();await wait('!window.__audio.paused',3000);await pause(300);s=await now();assert.ok(s.time>=40,`continued from 40 s, at ${s.time}`)
 report.checks.push({case:'End reached the end (Replay); ArrowLeft moved to 40 s and offered Play; Space continued from 40 s',state:s})

 // 6. After the end Space replays from the start.
 await wait('window.__audio.ended',10000);await blur();await space();await wait('!window.__audio.paused',3000);s=await now();assert.ok(s.time<2,`replayed from ${s.time}`)
 report.checks.push('Space after the end replayed from the start')

 // 7. Layout.
 for(const [width,height,label] of [[1440,810,'desktop'],[390,844,'portrait'],[320,568,'narrow']] as const){
  await metrics(width,height);await wake()
  const l=await evaluate(`(()=>{const card=document.querySelector('.scene-player').getBoundingClientRect(),bar=document.querySelector('.player-progress input'),b=bar.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2),labels=[...document.querySelectorAll('.player-time')].map(e=>e.getBoundingClientRect());return{overflow:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight,barWidth:Math.round(b.width),barHeight:Math.round(b.height),hit:hit===bar,inside:[b,...labels].every(r=>r.x>=card.x&&r.right<=card.right+.5)}})()`)
  assert.equal(l.overflow,false);assert.equal(l.hit,true);assert.equal(l.inside,true);assert.ok(l.barWidth>=100,`bar ${l.barWidth}`)
  await screenshot(label+'-player');report.checks.push({viewport:label,...l})
 }
 await metrics(1440,810)

 // 8. A shared tab ignores Space.
 await evaluate(`(()=>{const ctx=new AudioContext(),osc=ctx.createOscillator(),out=ctx.createMediaStreamDestination();osc.connect(out);osc.start();void ctx.resume();navigator.mediaDevices.getDisplayMedia=async()=>out.stream;document.querySelector('.primary-button').click();return true})()`)
 await wait(`document.querySelector('#audio-feedback-status').textContent.includes('Listening to your shared tab')`)
 const plays=await evaluate('window.__plays');await blur();await space();await pause(600)
 assert.equal(await evaluate('window.__plays'),plays);assert.equal(await evaluate('!document.querySelector(".scene-player")'),true)
 assert.ok((await evaluate(`document.querySelector('#audio-feedback-status').textContent`)).includes('Listening to your shared tab'))
 report.checks.push('Mocked generated tab: Space started no playback and the tab stayed connected')

 assert.deepEqual(report.errors,[]);report.status='passed';console.log('PASS UI05 file player: times, drag, keyboard, Space, paused and ended jumps, layout, tab')
}catch(e:any){report.failure=String(e);console.error(report.checks);throw e}finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill()}
