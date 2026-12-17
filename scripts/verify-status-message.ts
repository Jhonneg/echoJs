// UI07 quieter status and UI09 closing problem messages: a dot and a word in normal states, nothing with no source, the full box for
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
   sentence:document.querySelector('#audio-feedback-status').textContent,boxShown:body.width>2&&body.height>2&&[f,f.querySelector('.audio-feedback-body')].every(e=>getComputedStyle(e).clipPath==='none'),feedbackHeight:Math.round(box.height),button:f.querySelector('button:not(.feedback-close)')?.textContent??null,close:!!f.querySelector('.feedback-close'),focus:document.activeElement?.matches('input[type=file]')?'file':document.activeElement?.matches('.primary-button')?'share':document.activeElement?.tagName,
   polite:document.querySelector('.experience-controls > p[role=status]').textContent,alert:document.querySelector('.experience-controls > p[role=alert]').textContent,options:document.querySelector('.source-status')?.textContent??null,
   briefSize:br?[Math.round(br.width),Math.round(br.height)]:null,clearOfToolbar:br?br.bottom<=bar.top+.5:null,overflow:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight}})()`)
 // A normal state: the dot and word are shown, the sentence is kept for screen readers, Options and the tooltip.
 const brief=async(label:string,live:boolean,name:string)=>{
  await wait(`document.querySelector('.audio-brief')?.textContent===${JSON.stringify(label)}`)
  const s=await state()
  assert.equal(s.display,'brief');assert.equal(s.live,live,`${label} dot`);assert.equal(s.boxShown,false,`${label}: box visible`);assert.equal(s.ariaHidden,'true')
  assert.equal(s.title,s.sentence);assert.equal(s.tone==='error'?s.alert:s.polite,s.sentence,'a closed message is not announced again');assert.equal(s.options,s.sentence);assert.equal(s.button,null);assert.equal(s.overflow,false);assert.equal(s.clearOfToolbar,true)
  assert.equal(s.dotFill==='rgba(0, 0, 0, 0)',!live,`${label} dot fill ${s.dotFill}`)
  report.checks.push({case:name,...s});return s
 }
 await send('Runtime.enable');await send('Page.enable');await send('DOM.enable');await metrics(1440,810)
 // Generated faults only: a blocked play and access to the app's audio contexts to suspend them.
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.__audio=this;return window.__playBlocked?Promise.reject(new DOMException('Generated block','NotAllowedError')):play.call(this)}
  const Native=window.AudioContext;window.__contexts=[];window.AudioContext=class extends Native{constructor(...a){super(...a);window.__contexts.push(this)}}`})
 for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${httpPort}/`)).ok)break}catch{}await pause(100)}
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.querySelector(".landscape-picker")')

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

 // UI09. A blocked Play: closing leaves Paused, with Play still in the player.
 const full=async(expect:(s:any)=>boolean,name:string)=>{for(let i=0;i<200;i++){const s=await state();if(s.display==='full'&&expect(s)){report.checks.push({case:name,...s});return s}await pause(50)}throw Error('Timed out: '+name)}
 const clickClose=async()=>{const b=await evaluate(`(()=>{const r=document.querySelector('.feedback-close').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);for(const type of ['mouseMoved','mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x:b.x,y:b.y,button:'left',clickCount:1})}
 const keyClose=async()=>{await evaluate('document.querySelector(".feedback-close").focus();true');for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,...(type==='keyDown'?{text:'\r'}:{})})}
 await evaluate('window.__playBlocked=true;document.querySelector(".scene-player button").click();true')
 s=await full(s=>s.button==='Retry Play','Blocked Play: full box with Retry Play and a close button');assert.equal(s.close,true)
 await screenshot('desktop-blocked');await clickClose();await brief('Paused',false,'Blocked Play closed: Paused')
 await evaluate('window.__playBlocked=false;document.querySelector(".scene-player button").click();true');await brief('Playing',true,'Play after closing')

 // A failed replacement while playing: closing returns to Playing and lets the controls hide again.
 await setFile(broken);s=await full(s=>s.tone==='error','Failed replacement: full box with a close button');assert.equal(s.close,true);assert.equal(s.button,'Open audio file')
 await clickClose();await brief('Playing',true,'Failed replacement closed: Playing');assert.equal((await state()).focus,'file')
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:900,y:120});const moved=Date.now()
 await wait('document.querySelector(".experience-controls").hasAttribute("data-idle")',5000);const hid=Date.now()-moved
 assert.ok(hid>=2900&&hid<=3800,`controls hid after ${hid} ms`);assert.equal(await evaluate('!window.__audio.paused'),true)
 report.checks.push({case:'After closing, the controls hid without further input while the file kept playing',hiddenAfterMs:hid})
 // The same failure again shows in full; closing it with the keyboard keeps focus on Open audio file.
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:300,y:300});await setFile(broken)
 await full(s=>s.tone==='error'&&s.close,'Same failure again: shown in full');await keyClose()
 await brief('Playing',true,'Closed with Enter: Playing');assert.equal((await state()).focus,'file')

 // A denied share with no file: closing leaves nothing; a second denial shows in full again.
 await evaluate('document.querySelector(".audio-chooser").open=true;document.querySelector(".disconnect-button").click();document.querySelector(".audio-chooser").open=false;true')
 await wait('document.querySelector(".audio-feedback").dataset.display==="hidden"')
 await evaluate(`navigator.mediaDevices.getDisplayMedia=async()=>{throw new DOMException('Generated denial','NotAllowedError')};document.querySelector('.primary-button').click();true`)
 s=await full(s=>s.button==='Retry sharing','Denied share: full box with Retry sharing and a close button');assert.equal(s.close,true)
 await screenshot('desktop-denied')
 await metrics(320,568);const narrow=await evaluate(`(()=>{const c=document.querySelector('.feedback-close').getBoundingClientRect(),b=document.querySelector('.audio-feedback-body').getBoundingClientRect(),hit=document.elementFromPoint(c.x+c.width/2,c.y+c.height/2);return{close:[Math.round(c.width),Math.round(c.height)],inside:c.left>=b.left&&c.right<=b.right+.5&&c.right<=innerWidth,hit:hit?.classList.contains('feedback-close'),overflow:document.documentElement.scrollWidth>innerWidth}})()`)
 assert.equal(narrow.inside,true);assert.equal(narrow.hit,true);assert.equal(narrow.overflow,false);assert.ok(narrow.close[0]>=44&&narrow.close[1]>=44,JSON.stringify(narrow))
 await screenshot('narrow-denied');report.checks.push({case:'Denied share at 320 × 568: close button inside the box, 44 px, clickable',...narrow});await metrics(1440,810)
 await keyClose()
 await wait('document.querySelector(".audio-feedback").dataset.display==="hidden"');s=await state()
 assert.equal(s.focus,'share');assert.equal(s.options,s.sentence);report.checks.push({case:'Denied share closed: nothing shown, focus on Share a tab, sentence still in Options',...s})
 await evaluate('document.querySelector(".primary-button").click();true');await pause(300)
 s=await full(s=>s.button==='Retry sharing'&&s.close,'Second denial: shown in full again')

 // 5. Mocked generated tab: receiving, then silent.
 await evaluate(`(()=>{const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain(),out=ctx.createMediaStreamDestination();osc.frequency.value=110;gain.gain.value=.4;osc.connect(gain);gain.connect(out);osc.start();void ctx.resume();
  window.__tabGain=gain;window.__mockCtx=ctx;navigator.mediaDevices.getDisplayMedia=async()=>out.stream;document.querySelector('.primary-button').click();return true})()`)
 await brief('Receiving',true,'Mocked tab, sound arriving');await screenshot('desktop-receiving')
 await evaluate('window.__tabGain.gain.value=0;true');await brief('Waiting for sound',false,'Mocked tab, silent')

 // An analysis fault while a source is connected has no close button.
 await evaluate('window.__contexts.filter(c=>c!==window.__mockCtx&&c.state!=="closed").forEach(c=>c.suspend());true')
 s=await full(s=>s.button==='Resume audio','Suspended analysis: full box, no close button');assert.equal(s.close,false)
 await evaluate('document.querySelector(".audio-feedback button").click();true');await brief('Waiting for sound',false,'Resumed')

 assert.deepEqual(report.errors,[]);report.status='passed';console.log('PASS UI07 status and UI09 closing: no source, ready, playing, error, paused, ended, blocked, closed failures, denied share, receiving, waiting, suspended')
}catch(e:any){report.failure=String(e);console.error(report.checks.at(-1));throw e}finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill()}
