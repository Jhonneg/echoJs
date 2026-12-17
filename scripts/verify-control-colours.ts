// UI10 per-landscape control colours. Production build, fresh headless Brave, generated 45 s WAV.
// Checks the colours in use against controlPalette.ts for all six landscapes and takes screenshots.
import {spawn,spawnSync} from 'node:child_process'
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
import {controlPalettes} from '../src/components/controlPalette.ts'
const output='docs/evidence/interface-colours',temporary=await mkdtemp(join(tmpdir(),'echo-colours-'))
await mkdir(output,{recursive:true})
const generated=spawnSync(process.execPath,['scripts/generate-audio-fixture.ts','--long'],{encoding:'utf8'});assert.equal(generated.status,0,generated.stderr)
const fixture=join(tmpdir(),'echo-permitted-tones-long.wav'),broken=join(temporary,'not-audio.wav')
await writeFile(broken,'This is not audio.')
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p))})})
const [httpPort,debugPort]=await Promise.all([port(),port()])
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(httpPort),'--strictPort'],{stdio:'ignore'})
const browser=spawn(process.env.ECHO_BROWSER||'brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required',`--user-data-dir=${join(temporary,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
let ws:WebSocket|undefined
const report:Record<string,any>={source:'Production build, fresh headless Brave/CDP profile, generated 45 s local WAV. Colours read with getComputedStyle; whether each palette suits its landscape is an owner judgement.',errors:[],screenshots:[],checks:[]}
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
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.getElementById("scene-select")')


 const rgb=(hex:string,alpha=1)=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return alpha===1?`rgb(${r}, ${g}, ${b})`:`rgba(${r}, ${g}, ${b}, ${alpha})`}
 const used=()=>evaluate(`(()=>{const c=s=>getComputedStyle(document.querySelector(s));return{
  share:c('.primary-button').backgroundColor,shareText:c('.primary-button').color,button:c('.file-button').backgroundColor,buttonText:c('.fullscreen-button').color,buttonEdge:c('.fullscreen-button').borderTopColor,
  trigger:c('.chooser-trigger').color,player:c('.scene-player').borderTopColor,playerBack:c('.scene-player').backgroundColor,time:c('.player-time').color,slider:c('.player-progress input').accentColor,
  brief:c('.audio-brief').color,briefBack:c('.audio-brief').backgroundColor,panel:c('.audio-controls').backgroundColor,panelEdge:c('.audio-controls').borderTopColor,heading:c('.options-section h3').color,divider:c('.options-section').borderTopColor,help:c('.source-status').color,
  scene:document.querySelector('#scene-select').value}})()`)
 const expected=(p:any)=>({share:rgb(p.accent),shareText:rgb(p.onAccent),button:rgb(p.surface),buttonText:rgb(p.text),buttonEdge:rgb(p.border),trigger:rgb(p.text),player:rgb(p.line),playerBack:rgb(p.panel,.88),time:rgb(p.label),slider:rgb(p.accent),
  brief:rgb(p.body),briefBack:rgb(p.panel,.94),panel:rgb(p.panel,.97),panelEdge:rgb(p.line),heading:rgb(p.faint),divider:rgb(p.divider),help:rgb(p.soft)})
 const choose=(scene:string)=>evaluate(`(()=>{const s=document.getElementById('scene-select');s.value='${scene}';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`)
 // Shown landscape: its brand title is on screen.
 const names:Record<string,string>={bloom:'Bloom','lavender-peaks':'Lavender Peaks','crimson-horizon':'Crimson Horizon',nocturne:'Nocturne',starsector:'Starsector',redline:'Redline'}
 const shown=(scene:string)=>wait(`[...document.querySelectorAll('main [aria-hidden=true]')].some(e=>e.textContent===${JSON.stringify(names[scene])})||document.querySelector('main h1')?.textContent.startsWith(${JSON.stringify(names[scene])})`,30000)
 // color-mix() reports color(srgb r g b / a) with channels from 0 to 1.
 const close=(a:string,b:string)=>{const n=(s:string)=>{const v=s.match(/[\d.]+/g)!.map(Number);return s.startsWith('color(srgb')?v.map((x,i)=>i<3?x*255:x):v};const x=n(a),y=n(b);return x.length===y.length&&x.every((v,i)=>Math.abs(v-y[i])<=(i===3?.01:1))}
 await setFile(fixture);await wait('!!document.querySelector(".scene-player")')
 await evaluate('document.querySelector(".scene-player button").click();true');await wait('window.__audio&&!window.__audio.paused')
 for(const scene of ['nocturne','bloom','lavender-peaks','crimson-horizon','starsector','redline']){
  await metrics(1440,810);await choose(scene);await shown(scene);await pause(900)
  await evaluate('document.querySelector("details").open=true;true');await pause(200)
  const got=await used(),want=expected((controlPalettes as any)[scene])
  for(const [k,v] of Object.entries(want))assert.ok(close(got[k],v),`${scene} ${k}: ${got[k]} ≠ ${v}`)
  await screenshot(`${scene}-desktop`);await evaluate('document.querySelector("details").open=false;true')
  await metrics(390,844);await screenshot(`${scene}-portrait`)
  report.checks.push({case:scene,colours:got})
 }
 await metrics(1440,810)
 // A change fades over 0.4 s; with reduced motion it is immediate.
 await choose('starsector');await shown('starsector');await pause(900)
 const accent=()=>evaluate(`getComputedStyle(document.querySelector('.primary-button')).backgroundColor`)
 await choose('redline');await shown('redline');const mid=await accent();await pause(700);const end=await accent()
 assert.ok(close(end,rgb(controlPalettes.redline.accent)),end)
 report.checks.push({case:'Starsector to Redline: accent read right after the landscape appeared, then 0.7 s later',first:mid,later:end})
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await choose('nocturne');await shown('nocturne');const instant=await accent()
 assert.ok(close(instant,rgb(controlPalettes.nocturne.accent)),`reduced motion: ${instant}`)
 report.checks.push({case:'Reduced motion: Nocturne accent in place as soon as the landscape appeared',accent:instant})
 // The landscape loading message outside the controls keeps its own colours.
 assert.equal(await evaluate(`[...document.styleSheets].some(s=>{try{return[...s.cssRules].some(r=>r.selectorText==='.scene-status[data-tone="error"]'&&r.style.borderColor.includes('198, 154, 183')||r.cssText?.includes('.scene-status[data-tone="error"] { border-color: rgb(198, 154, 183)'))}catch{return false}})`),true)
 assert.deepEqual(report.errors,[]);report.status='passed';console.log('PASS UI10 control colours: six landscapes at 1440 × 810 and 390 × 844, fade and reduced motion')
}catch(e:any){report.failure=String(e);console.error(report.checks.at(-1));throw e}finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill()}
