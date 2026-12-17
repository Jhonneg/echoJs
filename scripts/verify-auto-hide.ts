// UI01 auto-hide controls; production build, fresh headless Brave, generated audio only.
// The tab case uses an explicitly mocked generated stream: no native picker, no captured media.
import {spawn,spawnSync} from 'node:child_process'
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
const output='docs/evidence/interface-auto-hide',temporary=await mkdtemp(join(tmpdir(),'echo-auto-hide-'))
await mkdir(output,{recursive:true})
const generated=spawnSync(process.execPath,['scripts/generate-audio-fixture.ts','--long'],{encoding:'utf8'});assert.equal(generated.status,0,generated.stderr)
const fixture=join(tmpdir(),'echo-permitted-tones-long.wav'),broken=join(temporary,'not-audio.wav')
await writeFile(broken,'This is not audio.')
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p))})})
const [httpPort,debugPort]=await Promise.all([port(),port()])
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(httpPort),'--strictPort'],{stdio:'ignore'})
const browser=spawn(process.env.ECHO_BROWSER||'brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required',`--user-data-dir=${join(temporary,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
let ws:WebSocket|undefined
const report:Record<string,any>={source:'Production build, fresh headless Brave/CDP profile, generated local WAV and an explicitly mocked generated tab stream. Native picker, audibility, touch hardware and screen readers not verified.',errors:[],screenshots:[],checks:[]}
try{
 let pages;for(let i=0;i<120;i++){try{pages=await(await fetch(`http://127.0.0.1:${debugPort}/json`)).json();break}catch{}await pause(100)}assert.ok(pages)
 const socket=new WebSocket(pages[0].webSocketDebuggerUrl);ws=socket;await new Promise(r=>socket.addEventListener('open',r,{once:true}));let id=0;const pending=new Map()
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)})
 const send=(method:string,params={})=>new Promise<any>((r,j)=>{const n=++id;pending.set(n,(m:any)=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));socket.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error(method+' timeout'))},30000).unref()})
 const evaluate=async(expression:string)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async(expression:string,ms=20000)=>{for(let i=0;i<ms/50;i++){if(await evaluate(expression))return;await pause(50)}throw Error('Timed out '+expression)}
 const metrics=async(width:number,height:number)=>{await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await pause(300)}
 const screenshot=async(name:string)=>{const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(`${output}/${name}.png`,Buffer.from(shot.data,'base64'));report.screenshots.push(name)}
 const mouse=async(type:string,x:number,y:number,extra={})=>send('Input.dispatchMouseEvent',{type,x,y,...extra})
 const key=async(k:string,code:string,vk:number)=>{await send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:vk});await send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:vk})}
 const idle=()=>evaluate('document.querySelector(".experience-controls").hasAttribute("data-idle")')
 const center=async(selector:string)=>evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`)
 const look=()=>evaluate(`(()=>{const t=document.querySelector('.experience-toolbar'),s=getComputedStyle(t),b=document.querySelector('.primary-button').getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return{opacity:Number(s.opacity),pointerEvents:s.pointerEvents,transition:s.transitionDuration,cursor:getComputedStyle(document.querySelector('main.experience')).cursor,buttonHit:!!hit&&!!hit.closest('.experience-controls')}})()`)
 // Leave the pointer over the scene, away from every control, and measure the delay from this input.
 const restAway=async()=>{await mouse('mouseMoved',120,120);return evaluate('window.__lastInput')}
 const hiddenAfter=async(since:number)=>{await wait('document.querySelector(".experience-controls").hasAttribute("data-idle")',8000);return (await evaluate('window.__idleAt'))-since}
 const staysVisible=async(ms=4500)=>{const start=Date.now();while(Date.now()-start<ms){assert.equal(await idle(),false,'controls hid unexpectedly');await pause(150)}}
 const setFile=async(path:string)=>{const dom=await send('DOM.getDocument',{depth:-1}),file=await send('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'input[type=file]'});await send('DOM.setFileInputFiles',{nodeId:file.nodeId,files:[path]})}
 ;(globalThis as any).__debug=()=>evaluate(`({active:document.activeElement?.outerHTML.slice(0,120),focusVisible:!!document.querySelector('.experience-controls :focus-visible'),hover:document.querySelector('.experience-controls').matches(':hover'),feedback:document.querySelector('.audio-feedback').dataset.tone+' '+document.querySelector('#audio-feedback-status').textContent,paused:window.__uiAudio?.paused,open:document.querySelector('.audio-chooser').open})`)
 await send('Runtime.enable');await send('Page.enable');await send('DOM.enable');await metrics(1440,810)
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.__uiAudio=this;return play.call(this)};
  window.__lastInput=0;for(const t of ['pointermove','pointerdown','keydown','wheel'])document.addEventListener(t,()=>{window.__lastInput=performance.now()},{capture:true});
  new MutationObserver(()=>{const c=document.querySelector('.experience-controls');if(c&&c.hasAttribute('data-idle')&&!window.__wasIdle)window.__idleAt=performance.now();window.__wasIdle=!!c&&c.hasAttribute('data-idle')}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-idle']})`})
 for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${httpPort}/`)).ok)break}catch{}await pause(100)}
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.querySelector(".landscape-picker")')

 // 1. Without a source the controls never hide.
 await restAway();await staysVisible(4000)
 report.checks.push('No source: controls stayed visible for 4 s without input')

 // 2. A playing file hides them after the delay; the pointer hides too and clicks pass to the scene.
 await setFile(fixture);await wait('!!document.querySelector(".scene-player button")')
 await evaluate('document.querySelector(".scene-player button").click();true');await wait('window.__uiAudio&&!window.__uiAudio.paused&&window.__uiAudio.currentTime>.1')
 let delay=await hiddenAfter(await restAway())
 assert.ok(delay>=2950&&delay<=3600,`hide delay ${delay}`)
 await pause(1000);const hidden=await look()
 assert.equal(hidden.opacity,0);assert.equal(hidden.pointerEvents,'none');assert.equal(hidden.cursor,'none');assert.equal(hidden.buttonHit,false)
 await screenshot('desktop-hidden');report.checks.push({case:'Playing file hides controls and pointer',delayMs:Math.round(delay),hidden})

 // 3. A tap where Play/Pause was only reveals the controls; playback continues.
 // A mouse reveals them as soon as it moves, so the tap (no prior movement) is the real case.
 const player=await center('.scene-player button')
 await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:player.x,y:player.y}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await pause(300);assert.equal(await idle(),false);assert.equal(await evaluate('!window.__uiAudio.paused'),true,'hidden Pause was pressed')
 await mouse('mouseMoved',player.x,player.y);await pause(400);const shown=await look();assert.equal(shown.opacity,1);assert.equal(shown.buttonHit,true);assert.equal(shown.cursor,'auto')
 await screenshot('desktop-revealed');report.checks.push({case:'First tap reveals without pressing the hidden Pause button',shown})

 // 4. The mouse resting on a control keeps them visible; moving away lets them hide.
 await staysVisible(4500)
 delay=await hiddenAfter(await restAway());assert.ok(delay>=2950&&delay<=3600,`hide delay after hover ${delay}`)
 report.checks.push('Pointer resting on Play/Pause kept controls visible for 4.5 s; hid 3 s after moving away')

 // 5. Keyboard: Tab reveals and moves focus into the controls, which stay while focused.
 await key('Tab','Tab',9)
 assert.equal(await idle(),false);assert.equal(await evaluate('!!document.activeElement.closest(".experience-controls")&&document.activeElement.matches(":focus-visible")'),true)
 await staysVisible(4500)
 await evaluate('document.activeElement.blur();true');await wait('document.querySelector(".experience-controls").hasAttribute("data-idle")',5000)
 report.checks.push('Tab revealed controls with visible focus; kept for 4.5 s while focused; hid after focus left')

 // 6. Scroll wheel and a plain mouse move reveal.
 await mouse('mouseWheel',300,300,{deltaX:0,deltaY:40});await pause(200);assert.equal(await idle(),false)
 await hiddenAfter(await restAway());await mouse('mouseMoved',200,200);await pause(200);assert.equal(await idle(),false)
 report.checks.push('Wheel and mouse move revealed hidden controls')

 // 7. Options open keeps them visible.
 await evaluate('document.querySelector(".audio-chooser").open=true;true');await restAway();await staysVisible(4500)
 await key('Escape','Escape',27);await wait('!document.querySelector(".audio-chooser").open')
 // Escape returns keyboard focus to Options, which keeps the controls up until focus leaves.
 assert.equal(await evaluate('document.activeElement.matches("summary:focus-visible")'),true);await restAway();await staysVisible(4000)
 await evaluate('document.activeElement.blur();true');await wait('document.querySelector(".experience-controls").hasAttribute("data-idle")',5000)
 report.checks.push('Options open kept controls visible for 4.5 s; after Escape, keyboard focus on Options kept them visible for 4 s; they hid once focus left')

 // 8. An error notice keeps them visible while the file continues playing.
 await mouse('mouseMoved',200,220);await setFile(broken)
 await wait('document.querySelector(".audio-feedback").dataset.tone==="error"');assert.equal(await evaluate('!window.__uiAudio.paused'),true)
 await restAway();await staysVisible(4500);await screenshot('desktop-error-visible')
 report.checks.push('Unplayable replacement file: error and recovery button kept controls visible for 4.5 s while the original file kept playing')

 // 9. Paused keeps them visible and discards the error; resuming does not bring it back (UI02).
 const errorShown='document.querySelector(".audio-feedback").dataset.tone==="error"||document.querySelector("#audio-feedback-status").textContent.includes("could not be played")'
 await evaluate('document.querySelector(".scene-player button").click();true');await wait('window.__uiAudio.paused')
 assert.equal(await evaluate(errorShown),false,'error still shown while paused')
 await restAway();await staysVisible(4500)
 // Rewind so the 45 s fixture does not end (an ended file correctly keeps the controls up).
 await evaluate('window.__uiAudio.currentTime=0;document.querySelector(".scene-player button").click();true');await wait('!window.__uiAudio.paused')
 await pause(1000);assert.equal(await evaluate(errorShown),false,'error came back after resuming')
 assert.equal(await evaluate('document.querySelector("#audio-feedback-status").textContent'),'Playing local audio.')
 delay=await hiddenAfter(await restAway());assert.ok(delay>=2950&&delay<=3600,`hide delay after resume ${delay}`)
 report.checks.push({case:'Pause discarded the error and kept controls visible for 4.5 s; after resuming the error stayed gone and the controls hid again',delayMs:Math.round(delay)})

 // 10. Reduced motion switches instantly.
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await hiddenAfter(await restAway())
 const instant=await look();assert.equal(instant.transition,'0s');assert.equal(instant.opacity,0)
 await mouse('mouseMoved',200,200);await pause(100);const back=await look();assert.equal(back.opacity,1)
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
 report.checks.push({case:'Reduced motion: no transition, opacity 0 at the moment of hiding and 1 at the moment of input',instant,back})

 // 11. Narrow and short screens.
 for(const [width,height,label] of [[390,844,'portrait'],[844,390,'short']] as const){
  await metrics(width,height);await mouse('mouseMoved',20,20)
  await hiddenAfter(await evaluate('window.__lastInput'));await pause(1000)
  const v=await look();assert.equal(v.opacity,0);assert.equal(v.buttonHit,false);await screenshot(label+'-hidden')
  await mouse('mouseMoved',30,30);await pause(400);assert.equal((await look()).opacity,1);await screenshot(label+'-revealed')
  report.checks.push({viewport:label,hidden:v})
 }
 await metrics(1440,810)

 // 12. Mocked generated tab stream: hides while sound arrives, shows again when it falls silent.
 await evaluate(`(()=>{const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain(),out=ctx.createMediaStreamDestination();osc.frequency.value=110;gain.gain.value=.4;osc.connect(gain);gain.connect(out);osc.start();void ctx.resume();
  window.__tabGain=gain;navigator.mediaDevices.getDisplayMedia=async()=>out.stream;document.querySelector('.primary-button').click();return true})()`)
 await wait(`document.querySelector('.source-status').textContent.includes('Listening to your shared tab')`)
 delay=await hiddenAfter(await restAway());assert.ok(delay>=2950&&delay<=3600,`tab hide delay ${delay}`)
 await evaluate('window.__tabGain.gain.value=0;true')
 await wait(`!document.querySelector(".experience-controls").hasAttribute("data-idle")`,5000)
 await staysVisible(4000);report.checks.push({case:'Mocked generated tab: hid while receiving, reappeared when silent',delayMs:Math.round(delay)})

 assert.deepEqual(report.errors,[]);report.status='passed';console.log('PASS UI01 auto-hide: file, mocked tab, hover, keyboard, wheel, Options, error, pause, reduced motion, portrait/short')
}catch(e:any){report.failure=String(e);try{report.debug=await (globalThis as any).__debug?.()}catch{};console.error(report.debug);console.error(report.checks);throw e}finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill()}
