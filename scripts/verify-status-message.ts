// UI07 quieter status: a dot and a word in normal states, nothing with no source, the full box for
// problems. Production build, fresh headless Brave, generated 45 s WAV, a non-audio file and an
// explicitly mocked generated tab stream. No captured media.
import {spawn,spawnSync} from 'node:child_process'
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
const output='docs/evidence/interface-status',temporary=await mkdtemp(join(tmpdir(),'echo-status-'))
await mkdir(output,{recursive:true})
const generated=spawnSync(process.execPath,['scripts/generate-audio-fixture.ts','--long'],{encoding:'utf8'});assert.equal(generated.status,0,generated.stderr)
const fixture=join(tmpdir(),'echo-permitted-tones-long.wav'),broken=join(temporary,'not-audio.wav')
await writeFile(broken,'This is not audio.')
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p))})})
const [httpPort,debugPort]=await Promise.all([port(),port()])
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(httpPort),'--strictPort'],{stdio:'ignore'})
const browser=spawn(process.env.ECHO_BROWSER||'brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required',`--user-data-dir=${join(temporary,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
let ws:WebSocket|undefined
const report:Record<string,any>={source:'Production build, fresh headless Brave/CDP profile, generated 45 s local WAV, a text file named .wav and an explicitly mocked generated tab stream. Native picker, real tab sharing, screen readers and the native tooltip are not verified.',errors:[],screenshots:[],checks:[]}
try{
 let pages;for(let i=0;i<120;i++){try{pages=await(await fetch(`http://127.0.0.1:${debugPort}/json`)).json();break}catch{}await pause(100)}assert.ok(pages)
 const socket=new WebSocket(pages[0].webSocketDebuggerUrl);ws=socket;await new Promise(r=>socket.addEventListener('open',r,{once:true}));let id=0;const pending=new Map()
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)})
 const send=(method:string,params={})=>new Promise<any>((r,j)=>{const n=++id;pending.set(n,(m:any)=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));socket.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error(method+' timeout'))},30000).unref()})
 const evaluate=async(expression:string)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async(expression:string,ms=20000)=>{for(let i=0;i<ms/50;i++){if(await evaluate(expression))return;await pause(50)}throw Error('Timed out '+expression)}
 const metrics=async(width:number,height:number)=>{await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await pause(300)}
 const screenshot=async(name:string)=>{await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:5+Math.random(),y:5});await pause(300);const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(`${output}/${name}.png`,Buffer.from(shot.data,'base64'));report.screenshots.push(name)}
 const setFile=async(path:string)=>{const dom=await send('DOM.getDocument',{depth:-1}),file=await send('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'input[type=file]'});await send('DOM.setFileInputFiles',{nodeId:file.nodeId,files:[path]})}
 const state=()=>evaluate(`(()=>{const f=document.querySelector('.audio-feedback'),b=f.querySelector('.audio-brief'),body=f.querySelector('.audio-feedback-body').getBoundingClientRect(),box=f.getBoundingClientRect(),bar=document.querySelector('.experience-toolbar').getBoundingClientRect(),br=b?.getBoundingClientRect()
  return{display:f.dataset.display,tone:f.dataset.tone,brief:b?.textContent??null,title:b?.title??null,ariaHidden:b?.getAttribute('aria-hidden')??null,live:b?b.querySelector('.audio-dot').hasAttribute('data-live'):null,dotFill:b?getComputedStyle(b.querySelector('.audio-dot')).backgroundColor:null,
   sentence:document.querySelector('#audio-feedback-status').textContent,boxShown:body.width>2&&body.height>2&&[f,f.querySelector('.audio-feedback-body')].every(e=>getComputedStyle(e).clipPath==='none'),feedbackHeight:Math.round(box.height),button:f.querySelector('button')?.textContent??null,
   polite:document.querySelector('.experience-controls > p[role=status]').textContent,alert:document.querySelector('.experience-controls > p[role=alert]').textContent,options:document.querySelector('.source-status')?.textContent??null,
   briefSize:br?[Math.round(br.width),Math.round(br.height)]:null,clearOfToolbar:br?br.bottom<=bar.top+.5:null,overflow:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight}})()`)
 // A normal state: the dot and word are shown, the sentence is kept for screen readers, Options and the tooltip.
 const brief=async(label:string,live:boolean,name:string)=>{
  await wait(`document.querySelector('.audio-brief')?.textContent===${JSON.stringify(label)}`)
  const s=await state()
  assert.equal(s.display,'brief');assert.equal(s.live,live,`${label} dot`);assert.equal(s.boxShown,false,`${label}: box visible`);assert.equal(s.ariaHidden,'true')
  assert.equal(s.title,s.sentence);assert.equal(s.polite,s.sentence);assert.equal(s.options,s.sentence);assert.equal(s.button,null);assert.equal(s.overflow,false);assert.equal(s.clearOfToolbar,true)
  assert.equal(s.dotFill==='rgba(0, 0, 0, 0)',!live,`${label} dot fill ${s.dotFill}`)
  report.checks.push({case:name,...s});return s
 }
 await send('Runtime.enable');await send('Page.enable');await send('DOM.enable');await metrics(1440,810)
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.__audio=this;return play.call(this)}`})
 for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${httpPort}/`)).ok)break}catch{}await pause(100)}
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.getElementById("scene-select")')

 // 1. No source: nothing on screen, and the status takes no room.
 for(const [width,height,label] of [[1440,810,'desktop'],[390,844,'portrait']] as const){
  await metrics(width,height);const s=await state()
  assert.equal(s.display,'hidden');assert.equal(s.boxShown,false);assert.ok(s.feedbackHeight<=1,`height ${s.feedbackHeight}`);assert.equal(s.brief,null)
  assert.equal(s.sentence,'Choose a shared tab or a local audio file.');assert.equal(s.polite,s.sentence);assert.equal(s.options,s.sentence);assert.equal(s.overflow,false)
  await screenshot(label+'-empty');report.checks.push({case:'No source, '+label,...s})
 }
 await metrics(1440,810)

 // 2. A file: ready, playing, paused, ended.
 await setFile(fixture);await brief('Ready to play',false,'File selected, not started')
 await evaluate('document.querySelector(".scene-player button").click();true');await brief('Playing',true,'File playing')
 await screenshot('desktop-playing');await metrics(390,844);await brief('Playing',true,'File playing, portrait');await screenshot('portrait-playing');await metrics(1440,810)

 // 3. An unplayable replacement keeps the full box with its recovery button.
 await setFile(broken)
 // The neutral "Opening…" notice comes first and also gets the full box.
 await wait('document.querySelector(".audio-feedback").dataset.display==="full"')
 report.checks.push({case:'Switch notice while opening the replacement',...await state()})
 await wait('document.querySelector(".audio-feedback").dataset.tone==="error"')
 let s=await state();assert.equal(s.tone,'error');assert.equal(s.boxShown,true);assert.equal(s.brief,null);assert.ok(s.button,'recovery button');assert.ok(s.sentence.includes('could not be played'),s.sentence);assert.equal(s.alert,s.sentence)
 assert.equal(await evaluate('!window.__audio.paused'),true);await screenshot('desktop-error');report.checks.push({case:'Unplayable replacement file: full error box and recovery button while the original keeps playing',...s})

 // 4. Pausing discards the error (UI02) and shows the small form again.
 await evaluate('document.querySelector(".scene-player button").click();true');await wait('window.__audio.paused')
 await brief('Paused',false,'File paused');await screenshot('desktop-paused')
 await evaluate('window.__audio.currentTime=window.__audio.duration-.3;document.querySelector(".scene-player button").click();true')
 await brief('Ended',false,'File ended')

 // 5. Mocked generated tab: receiving, then silent.
 await evaluate(`(()=>{const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain(),out=ctx.createMediaStreamDestination();osc.frequency.value=110;gain.gain.value=.4;osc.connect(gain);gain.connect(out);osc.start();void ctx.resume();
  window.__tabGain=gain;navigator.mediaDevices.getDisplayMedia=async()=>out.stream;document.querySelector('.primary-button').click();return true})()`)
 await brief('Receiving',true,'Mocked tab, sound arriving');await screenshot('desktop-receiving')
 await evaluate('window.__tabGain.gain.value=0;true');await brief('Waiting for sound',false,'Mocked tab, silent')

 assert.deepEqual(report.errors,[]);report.status='passed';console.log('PASS UI07 status: no source, ready, playing, error, paused, ended, receiving, waiting')
}catch(e:any){report.failure=String(e);console.error(report.checks.at(-1));throw e}finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill()}
