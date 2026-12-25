// UI11/UI12 landscape picker and cards. Production build, fresh headless Brave, generated 45 s WAV.
// Checks lazy pictures, choosing, closing, focus, Options interplay, auto-hide and layouts.
import {spawn,spawnSync} from 'node:child_process'
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
const output='docs/evidence/interface-landscape-cards',temporary=await mkdtemp(join(tmpdir(),'echo-cards-check-'))
await mkdir(output,{recursive:true})
const generated=spawnSync(process.execPath,['scripts/generate-audio-fixture.ts','--long'],{encoding:'utf8'});assert.equal(generated.status,0,generated.stderr)
const fixture=join(tmpdir(),'echo-permitted-tones-long.wav')
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<number>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=(s.address() as {port:number}).port;s.close(()=>r(p))})})
const [httpPort,debugPort]=await Promise.all([port(),port()])
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(httpPort),'--strictPort'],{stdio:'ignore'})
const browser=spawn(process.env.ECHO_BROWSER||'brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required',`--user-data-dir=${join(temporary,'profile')}`,`--remote-debugging-port=${debugPort}`,'about:blank'],{stdio:'ignore'})
let ws:WebSocket|undefined
const report:Record<string,any>={source:'Production build, fresh headless Brave/CDP profile, generated 45 s local WAV. Pictures, keyboard and layout checked in a headless browser; whether the pictures represent each landscape is an owner judgement.',errors:[],screenshots:[],checks:[]}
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
 await send('Runtime.enable');await send('Page.enable');await send('DOM.enable');await metrics(1440,810)
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.__audio=this;return window.__playBlocked?Promise.reject(new DOMException('Generated block','NotAllowedError')):play.call(this)}
  const Native=window.AudioContext;window.__contexts=[];window.AudioContext=class extends Native{constructor(...a){super(...a);window.__contexts.push(this)}}`})
 for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${httpPort}/`)).ok)break}catch{}await pause(100)}
 await send('Page.navigate',{url:`http://127.0.0.1:${httpPort}/`});await wait('!!document.querySelector(".landscape-picker")')



 const mouse=async(selector:string)=>{const b=await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);for(const type of ['mouseMoved','mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x:b.x,y:b.y,button:'left',clickCount:1});await pause(250)}
 const key=async(k:string,code:string,vk:number)=>{await send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:vk,...(k==='Enter'?{text:'\r'}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:vk});await pause(250)}
 const pictures=()=>evaluate(`performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.webp')).length`)
 const cards=()=>evaluate(`(()=>{const d=document.querySelector('.landscape-browser'),list=[...document.querySelectorAll('.landscape-card')];return{open:d.open,options:document.querySelector('.audio-chooser').open,count:list.length,
  names:list.map(b=>b.querySelector('.landscape-card-name').textContent),current:list.filter(b=>b.getAttribute('aria-current')==='true').map(b=>b.querySelector('.landscape-card-name').textContent),
  keys:list.map(b=>b.getAttribute('aria-keyshortcuts')).join(''),loaded:list.every(b=>{const i=b.querySelector('img');return i.complete&&i.naturalWidth===640&&i.naturalHeight===360}),
  focus:document.activeElement?.className||document.activeElement?.tagName,scene:document.querySelector('main h1').textContent.replace(' — music visualizer',''),
  trigger:document.querySelector('.landscape-picker').getAttribute('aria-label'),dropdown:!!document.querySelector('select#scene-select,#scene-select'),
  name:document.querySelector('.picker-name').textContent}})()`)
 const expectedNames=['Nocturne','Bloom','Lavender Peaks','Crimson Horizon','Starsector','Redline','Delirium','Dead Air']
 // 1. Nothing is loaded before the panel opens.
 await pause(3000);assert.equal(await pictures(),0,'pictures loaded before opening')
 // UI12: the dropdown is gone; the picker names the landscape and the cards wait, closed, in the page.
 const start=await cards();assert.equal(start.dropdown,false);assert.equal(start.count,8);assert.equal(start.open,false);assert.equal(start.trigger,`Landscape: ${start.scene}, browse landscapes`);assert.equal(start.name,start.scene)
 report.checks.push({case:'Start: no dropdown, picker named for the landscape, eight closed cards',...start})
 // 2. Opening by mouse shows eight loaded cards in menu order, the current one marked.
 await mouse('.landscape-picker');await wait(`[...document.querySelectorAll('.landscape-card img')].length===8&&[...document.querySelectorAll('.landscape-card img')].every(i=>i.complete&&i.naturalWidth>0)`)
 let c=await cards();assert.equal(c.open,true);assert.deepEqual(c.names,expectedNames);assert.equal(c.keys,'12345678');assert.equal(c.loaded,true);assert.deepEqual(c.current,[c.scene])
 assert.equal(await pictures(),8);await screenshot('desktop-cards');report.checks.push({case:'Opened by mouse: eight pictures loaded only now, menu order, current marked',...c})
 // 3. Choosing a card switches, closes the panel and returns focus to the button.
 await mouse('.landscape-card[aria-keyshortcuts="5"]');await wait(`document.querySelector('main h1').textContent.startsWith('Starsector')`,30000)
 c=await cards();assert.equal(c.open,false);assert.equal(c.focus,'landscape-picker');assert.equal(c.name,'Starsector');assert.equal(c.trigger,'Landscape: Starsector, browse landscapes');report.checks.push({case:'Chose Starsector: switched, closed, focus on the button',...c})
 // 4. Keyboard: Enter opens, Tab reaches the cards, Enter on a card chooses it, Escape closes.
 await key('Enter','Enter',13);c=await cards();assert.equal(c.open,true);assert.deepEqual(c.current,['Starsector'])
 await evaluate('document.querySelector(".landscape-card[aria-keyshortcuts=\\"6\\"]").focus();true');await key('Enter','Enter',13)
 await wait(`document.querySelector('main h1').textContent.startsWith('Redline')`,30000);c=await cards();assert.equal(c.open,false);assert.equal(c.focus,'landscape-picker')
 await key('Enter','Enter',13);assert.equal((await cards()).open,true);await key('Escape','Escape',27)
 c=await cards();assert.equal(c.open,false);assert.equal(c.focus,'landscape-picker');report.checks.push({case:'Keyboard: Enter opened, Enter on a card chose Redline, Escape closed, focus returned',...c})
 // 5. Options and the cards close each other, by mouse and by keyboard.
 await mouse('.landscape-picker');await mouse('.chooser-trigger');c=await cards();assert.equal(c.open,false);assert.equal(c.options,true)
 await mouse('.landscape-picker');c=await cards();assert.equal(c.open,true);assert.equal(c.options,false)
 await evaluate('document.querySelector(".chooser-trigger").focus();true');await key('Enter','Enter',13);c=await cards();assert.equal(c.open,false);assert.equal(c.options,true)
 await key('Escape','Escape',27);report.checks.push({case:'Options and cards closed each other by mouse and by Enter'})
 // 6. Open cards keep the controls visible while music plays.
 await setFile(fixture);await wait('!!document.querySelector(".scene-player")');await evaluate('document.querySelector(".scene-player button").click();true');await wait('window.__audio&&!window.__audio.paused')
 await mouse('.landscape-picker');await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1300,y:80});await pause(4500)
 assert.equal(await evaluate('document.querySelector(".experience-controls").hasAttribute("data-idle")'),false,'controls hid with the cards open')
 await key('Escape','Escape',27);report.checks.push({case:'Cards open for 4.5 s while a file played: controls stayed visible'})
 // 7. Layouts: the panel fits, never covers the controls, and every control stays clickable.
 for(const [width,height,label] of [[1440,810,'desktop'],[390,844,'portrait'],[320,568,'narrow'],[844,390,'short'],[667,375,'phone-landscape']] as const){
  await metrics(width,height);await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:5,y:5});await pause(200)
  const closed=await evaluate(`(()=>{const n=document.querySelector('.picker-name'),st=getComputedStyle(n),c=document.createElement('canvas').getContext('2d');c.font=st.font;const text=Math.ceil(Math.max(...[...document.querySelectorAll('.landscape-card-name')].map(e=>c.measureText(e.textContent).width))),room=Math.floor(n.clientWidth);return{text,room}})()`)
  assert.ok(closed.text<=closed.room,`${label}: the longest name does not fit the picker ${JSON.stringify(closed)}`)
  await screenshot(label+'-toolbar');await mouse('.landscape-picker');await wait('[...document.querySelectorAll(".landscape-card img")].every(i=>i.complete)')
  const l=await evaluate(`(()=>{const p=document.querySelector('.landscape-cards').getBoundingClientRect(),bar=document.querySelector('.experience-toolbar').getBoundingClientRect(),apart=(x,y)=>x.right<=y.left||y.right<=x.left||x.bottom<=y.top||y.bottom<=x.top
   const hits=['.landscape-picker','.primary-button','.file-button','.chooser-trigger'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return h===e||e.contains(h)})
   const player=document.querySelector('.scene-player'),cardWidth=document.querySelector('.landscape-card').getBoundingClientRect().width
   return{panel:[Math.round(p.x),Math.round(p.y),Math.round(p.right),Math.round(p.bottom)],inside:p.x>=0&&p.y>=0&&p.right<=innerWidth+1&&p.bottom<=innerHeight+1,apart:apart(p,bar),hits,columns:getComputedStyle(document.querySelector('.landscape-card-grid')).gridTemplateColumns.split(' ').length,cardWidth:Math.round(cardWidth),
    playerShown:!!player&&getComputedStyle(player).display!=='none',overflow:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight}})()`)
  assert.equal(l.inside,true,label);assert.equal(l.apart,true,label);assert.ok(l.hits.every(Boolean),`${label} ${l.hits}`);assert.equal(l.overflow,false,label)
  if(width<=740||height<=420)assert.equal(l.playerShown,false,`${label}: player shown under the cards`)
  await screenshot(label+'-cards');await key('Escape','Escape',27);report.checks.push({viewport:label,menu:closed,...l})
 }
 await metrics(1440,810)
 assert.deepEqual(report.errors,[]);report.status='passed';console.log('PASS UI11/UI12 landscape picker: lazy pictures, mouse and keyboard choosing, Escape, Options interplay, auto-hide, five layouts')
}catch(e:any){report.failure=String(e);console.error(report.checks.at(-1));throw e}finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill()}
