// UI06 Options panel: measures the panel for every landscape and, unless ECHO_OPTIONS_BASELINE=1,
// checks its sections and scene controls. Production build in the current directory, fresh
// headless Brave, no audio source. ECHO_OPTIONS_BASELINE=1 only measures (for the code before UI06).
import {spawn} from 'node:child_process'
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
const baseline=process.env.ECHO_OPTIONS_BASELINE==='1'
const output=process.env.ECHO_OPTIONS_OUTPUT||'docs/evidence/interface-options',temporary=await mkdtemp(join(tmpdir(),'echo-options-'))
await mkdir(output,{recursive:true})
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p))})})
const [httpPort,debugPort]=await Promise.all([port(),port()])
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(httpPort),'--strictPort'],{stdio:'ignore'})
const browser=spawn(process.env.ECHO_BROWSER||'brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage',`--user-data-dir=${join(temporary,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
let ws:WebSocket|undefined
const report:Record<string,any>={source:`Production build, fresh headless Brave/CDP profile, no audio source.${baseline?' Baseline: measurement only.':''}`,errors:[],screenshots:[],panel:{},checks:[]}
const scenes=[['nocturne','Nocturne'],['bloom','Bloom'],['lavender-peaks','Lavender Peaks'],['crimson-horizon','Crimson Horizon'],['starsector','Starsector'],['redline','Redline'],['delirium','Delirium']] as const
try{
 let pages;for(let i=0;i<120;i++){try{pages=await(await fetch(`http://127.0.0.1:${debugPort}/json`)).json();break}catch{}await pause(100)}assert.ok(pages)
 const socket=new WebSocket(pages[0].webSocketDebuggerUrl);ws=socket;await new Promise(r=>socket.addEventListener('open',r,{once:true}));let id=0;const pending=new Map()
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)})
 const send=(method:string,params={})=>new Promise<any>((r,j)=>{const n=++id;pending.set(n,(m:any)=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));socket.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))j(Error(method+' timeout'))},30000).unref()})
 const evaluate=async(expression:string)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async(expression:string,ms=20000)=>{for(let i=0;i<ms/50;i++){if(await evaluate(expression))return;await pause(50)}throw Error('Timed out '+expression)}
 const metrics=async(width:number,height:number)=>{await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await pause(300)}
 const screenshot=async(name:string)=>{const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:80,captureBeyondViewport:false});await writeFile(`${output}/${name}.jpg`,Buffer.from(shot.data,'base64'));report.screenshots.push(name)}
 // UI12: landscapes are chosen by card; other menus keep their own control.
 const pickLandscape=async(scene:string)=>{await evaluate(`document.querySelector('.landscape-card[data-scene=${scene}]').click();true`);await pause(500)}
 const select=(id:string,value:string)=>id==='scene-select'?pickLandscape(value):selectControl(id,value)
 const selectControl=async(id:string,value:string)=>{await evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);await pause(300)}
 const open=async()=>{await evaluate('document.querySelector("details.audio-chooser").open=true;true');await pause(250)}
 await send('Runtime.enable');await send('Page.enable')
 for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${httpPort}/`)).ok)break}catch{}await pause(100)}
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.querySelector(".landscape-picker")')
 for(const [width,height,label] of [[1440,810,'desktop'],[390,844,'portrait'],[320,568,'narrow']] as const){
  await metrics(width,height);report.panel[label]={}
  for(const [scene,name] of scenes){
   await select('scene-select',scene);await wait(`document.querySelector('main h1').textContent.startsWith(${JSON.stringify(name+' —')})`);await open()
   // contentHeight is the panel's full height before any internal scrolling.
   const m=await evaluate(`(()=>{const p=document.querySelector('.audio-controls'),r=p.getBoundingClientRect();return{contentHeight:p.scrollHeight,visibleHeight:Math.round(r.height),scrolls:p.scrollHeight>p.clientHeight+1,inside:r.x>=0&&r.y>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5,pageOverflow:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight}})()`)
   report.panel[label][scene]=m
   if(!baseline){assert.equal(m.inside,true,`${label} ${scene} panel outside the viewport`);assert.equal(m.pageOverflow,false,`${label} ${scene} page overflow`)}
   if(label!=='narrow')await screenshot(`${label}-${scene}`)
  }
 }
 if(!baseline){
  await metrics(1440,810)
  // Sections, headings and the reaction list match the approved data for each landscape.
  const {sceneHelp}=await import('../src/components/sceneHelp.ts')
  for(const [scene,name] of scenes){
   await select('scene-select',scene);await wait(`document.querySelector('main h1').textContent.startsWith(${JSON.stringify(name+' —')})`);await open()
   const s=await evaluate(`(()=>{const p=document.querySelector('.audio-controls'),t=p.querySelector('#scene-heading button'),l=p.querySelector('#scene-reactions');return{expanded:t.getAttribute('aria-expanded'),controls:t.getAttribute('aria-controls'),listShown:l.getClientRects().length>0,headings:[...p.querySelectorAll('h2,h3')].map(h=>h.tagName+':'+h.textContent),pairs:[...p.querySelectorAll('.scene-reactions > div')].map(d=>[d.querySelector('dt').textContent,d.querySelector('dd').textContent]),paragraphs:[...p.querySelectorAll('.source-help')].map(e=>e.textContent.length)}})()`)
   assert.deepEqual(s.headings.slice(1),[`H3:${name} · ${scene==='delirium'?'static preview':'how it reacts'}`,'H3:Display'],scene)
   // Folded by default, and it stays folded across landscapes until opened.
   assert.equal(s.expanded,'false',scene);assert.equal(s.controls,'scene-reactions');assert.equal(s.listShown,false,scene)
   assert.deepEqual(s.pairs,sceneHelp[scene].map(([t,e])=>[t,e]),scene)
   assert.ok(s.paragraphs.every((n:number)=>n<200),`${scene} still has a long help paragraph: ${s.paragraphs}`)
   report.checks.push({scene,headings:s.headings,pairs:s.pairs.length})
  }
  // The heading opens the list, which stays open across landscapes and closes again.
  const toggle=async()=>{await evaluate(`document.querySelector('#scene-heading button').click();true`);await pause(200)}
  const shown=()=>evaluate(`({expanded:document.querySelector('#scene-heading button').getAttribute('aria-expanded'),listShown:document.getElementById('scene-reactions').getClientRects().length>0})`)
  await select('scene-select','bloom');await wait(`document.querySelector('main h1').textContent.startsWith('Bloom —')`);await open()
  await toggle();assert.deepEqual(await shown(),{expanded:'true',listShown:true})
  report.expanded={}
  for(const [width,height,label] of [[1440,810,'desktop'],[320,568,'narrow']] as const){
   await metrics(width,height);await open()
   report.expanded[label]=await evaluate(`(()=>{const p=document.querySelector('.audio-controls');return{bloomContentHeight:p.scrollHeight,inside:p.getBoundingClientRect().bottom<=innerHeight+.5}})()`)
   if(label==='desktop')await screenshot('desktop-bloom-open')
  }
  await metrics(1440,810)
  await select('scene-select','nocturne');await wait(`document.querySelector('main h1').textContent.startsWith('Nocturne —')`);await open()
  assert.deepEqual(await shown(),{expanded:'true',listShown:true},'stays open across landscapes')
  await toggle();assert.deepEqual(await shown(),{expanded:'false',listShown:false})
  report.checks.push({case:'Heading opened the list (aria-expanded true), it stayed open on Nocturne, and closed again',expanded:report.expanded})
  // Scene controls still work.
  await select('scene-select','nocturne');await wait(`document.querySelector('main h1').textContent.startsWith('Nocturne —')`);await open()
  await select('nocturne-lighting-mode','manual');await wait('!!document.getElementById("nocturne-magenta")')
  await evaluate(`(()=>{const e=document.getElementById('nocturne-magenta'),set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(e,'0.3');e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);await pause(200)
  assert.equal(await evaluate(`document.querySelector('label:has(#nocturne-magenta) output').textContent`),'30%')
  assert.equal(await evaluate(`!!document.querySelector('.audio-controls h3 + .scene-reactions ~ .nocturne-lighting-controls')`),true,'Nocturne controls sit in the scene part')
  await select('nocturne-lighting-mode','audio')
  report.checks.push('Nocturne Manual magenta slider set to 30% inside the scene part')
  await select('scene-select','redline');await wait(`document.querySelector('main h1').textContent.startsWith('Redline —')`);await open()
  await evaluate(`document.querySelectorAll('.redline-paints div button')[1].click();true`);await pause(200)
  assert.equal(await evaluate(`document.querySelectorAll('.redline-paints div button')[1].getAttribute('aria-pressed')`),'true')
  assert.equal(await evaluate(`document.querySelectorAll('.redline-paints .source-help').length`),0,'Redline help left the paint picker')
  report.checks.push('Redline paint selection still works; its help is in the list, not the paint picker')
  await select('graphics-quality','high');await select('scene-select','bloom');await wait(`document.querySelector('main h1').textContent.startsWith('Bloom —')`);await open()
  assert.equal(await evaluate(`document.getElementById('graphics-quality').getAttribute('aria-describedby')`),'graphics-quality-note')
  assert.equal(await evaluate(`!!document.querySelector('#display-heading ~ .quality-control #graphics-quality-note')`),true)
  await select('graphics-quality','standard')
  report.checks.push('High note still linked to the quality menu, inside Display')
 }
 assert.deepEqual(report.errors,[]);report.status='passed';console.log(`PASS UI06 Options panel${baseline?' baseline measurement':''}`)
}catch(e:any){report.failure=String(e);throw e}finally{await writeFile(`${output}/results${baseline?'-baseline':''}.json`,JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill()}
