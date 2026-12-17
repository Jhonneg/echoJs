// Bloom song-shape browser check. Builds a throwaway copy of the app (in the given scratch
// directory) that exposes Bloom's music state, plays the BR9 generated song (intro, build with a
// riser, drop, breakdown, silence) through the real file adapter and analysis, and records the
// build charge, drop storm, loud-section energy, curtain reach and aurora brightness. Runs the
// whole song at Standard, the drop at Low, and the song under reduced motion. Shader errors are
// logged, not thrown, so console errors count as failures. Generated audio only.
// Usage: node scripts/verify-bloom-song-shape.ts <scratch-dir>
import {spawn,execFileSync} from 'node:child_process'
import {createServer} from 'node:net'
import {mkdtemp,mkdir,writeFile,readFile,cp,symlink,rm} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const scratch=process.argv[2];if(!scratch)throw Error('usage: verify-bloom-song-shape.ts <scratch-dir>')
const root=resolve('.'),build=resolve(scratch,'bloom-song-shape-build'),output=process.env.OUT||'docs/evidence/bloom/song-shape'
await mkdir(output,{recursive:true});await rm(build,{recursive:true,force:true});await mkdir(build,{recursive:true})
for(const f of ['src','public','index.html','package.json','vite.config.ts','tsconfig.json','tsconfig.app.json','tsconfig.node.json','tsconfig.scripts.json','tsconfig.tests.json'])await cp(join(root,f),join(build,f),{recursive:true}).catch(()=>{})
await symlink(join(root,'node_modules'),join(build,'node_modules'))
const scenePath=join(build,'src/scenes/bloom/BloomScene.tsx');let scene=await readFile(scenePath,'utf8')
const hook='    const out = bloomMusicOutputs(music.current)\n'
if(!scene.includes(hook))throw Error('hook point not found')
scene=scene.replace(hook,hook+'    Object.assign(window, { __bloomMusic: music.current, __bloomOut: out })\n')
await writeFile(scenePath,scene)
execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build','--logLevel','error'],{cwd:build,stdio:'inherit'})
const pause=ms=>new Promise(r=>setTimeout(r,ms)),port=()=>new Promise<any>(r=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const n=(s.address() as {port:number}).port;s.close(()=>r(n))})})
const [http,debug]=await Promise.all([port(),port()]),profile=await mkdtemp(join(tmpdir(),'echo-bloom-song-'))
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(http),'--strictPort'],{cwd:build,stdio:'ignore'})
const browser=spawn('brave',['--headless','--enable-gpu','--use-angle=gl','--mute-audio','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required',`--user-data-dir=${profile}`,`--remote-debugging-port=${debug}`,'about:blank'],{stdio:'ignore'})
const report:Record<string,any>={source:'Throwaway build exposing Bloom music state; production file adapter and analysis; generated 62 s BR9 song (intro 0–14 s, build 14–30 s, drop 30–46 s, breakdown 46–58 s, silence); headless Brave 1440×900.',errors:[],checks:{}}
let ws
try{
 let pages;for(let i=0;i<150;i++){try{pages=await(await fetch(`http://127.0.0.1:${debug}/json`)).json();break}catch{}await pause(100)}
 ws=new WebSocket(pages[0].webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}))
 let id=0;const pending=new Map()
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}
  if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description)
  if(m.method==='Runtime.consoleAPICalled'){const text=m.params.args.map(a=>a.value??a.description??'').join(' ');if(m.params.type==='error'||/THREE\.WebGL(Program|Shader)/.test(text))report.errors.push(text.slice(0,400))}})
 const send=(method,params={})=>new Promise<any>((r,j)=>{const n=++id;pending.set(n,m=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));ws.send(JSON.stringify({id:n,method,params}))})
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value}
 const wait=async(expression,tries=150)=>{for(let i=0;i<tries;i++){if(await ev(expression))return;await pause(100)}throw Error('Timed out: '+expression)}
 await send('Runtime.enable');await send('Page.enable')
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
 const shot=async name=>{const d=(await send('Page.captureScreenshot',{format:'png'})).data;await writeFile(join(output,name+'.png'),Buffer.from(d,'base64'));console.log('shot',name)}
 const open=async()=>{await send('Page.navigate',{url:`http://127.0.0.1:${http}/`});await wait('!!window.__bloomMusic');await pause(1000)}
 const setQuality=q=>ev(`{document.querySelector('.audio-chooser').open=true;const x=document.getElementById('graphics-quality');x.value='${q}';x.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('.audio-chooser').open=false};true`)
 // The BR9 generated song (48 kHz mono, deterministic noise), 120 bpm; see scripts/verify-bloom-br9.ts.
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
  const dt=new DataTransfer();dt.items.add(new File([b],'generated-br9.wav',{type:'audio/wav'}));const x=document.querySelector('input[type=file]');x.files=dt.files;x.dispatchEvent(new Event('change',{bubbles:true}))};true`)
 const play=()=>ev(`document.querySelector('.scene-player button').click();true`)
 const start=async()=>{await loadTrack();await wait(`!!document.querySelector('.scene-player button')`);await play()}
 const sample=`(()=>{const m=window.__bloomMusic,o=window.__bloomOut,st=m.structure;return{section:st.section,build:st.build,drop:st.drop,drops:st.drops,charge:o.charge,storm:o.storm,energy:o.energy,reach:o.reach,rolloff:o.rolloff,seamHalo:o.seamHalo,aurora:o.auroraFactor,surge:o.surge.strength,surgeAlong:Math.min(o.surge.along,99),mood:o.mood,fog:o.fog}})()`
 const record=async(seconds,shots={})=>{const rows:any[]=[],begin=Date.now(),done=new Set();for(;;){const row=await ev(sample);row.t=(Date.now()-begin)/1000;rows.push(row)
   for(const [s,name] of Object.entries(shots))if(!done.has(name)&&row.t>=+s){done.add(name);await shot(name)}
   if(row.t>seconds)return rows;await pause(100)}}
 const round=r=>Object.fromEntries(Object.entries<any>(r).map(([k,v])=>[k,Number.isFinite(v)?+v.toFixed(3):v]))
 const max=(rows,k)=>Math.max(...rows.map(r=>r[k])),avg=(rows,k)=>rows.reduce((s,r)=>s+r[k],0)/Math.max(1,rows.length)
 const dropsIn=rows=>{const t:number[]=[];rows.forEach((r,i)=>{if(i&&r.drops>rows[i-1].drops)t.push(r.t)});return t}
 const times=t=>t.map(v=>+v.toFixed(2))
 // 1. The whole song at Standard.
 await open();await start()
 const timeline=await record(75,{10:'intro-10s',29.3:'build-29s',30.6:'drop-30_6s',31.5:'drop-31_5s',42:'loud-42s',52:'breakdown-52s',74:'after-74s'})
 report.timeline=timeline.map(round)
 const at=(a,b)=>timeline.filter(r=>r.t>=a&&r.t<b),dropTimes=dropsIn(timeline),drop=dropTimes[0]??30
 const S={intro:at(5,13.5),build:at(26,drop),storm:at(drop,drop+3),loud:at(38,46),breakdown:at(50,58),after:at(70,75)}
 report.dropTimes=times(dropTimes)
 report.sections=Object.fromEntries(Object.entries(S).map(([k,rows])=>[k,Object.fromEntries(['charge','storm','energy','reach','aurora','seamHalo','surge'].map(v=>[v,{avg:+avg(rows,v).toFixed(3),max:+max(rows,v).toFixed(3)}]))]))
 console.log(JSON.stringify(report.sections));console.log('drops at',report.dropTimes)
 report.checks.quietIntro=max(S.intro,'charge')<0.05&&max(S.intro,'storm')===0&&max(S.intro,'reach')<1.06
 report.checks.buildCharges=max(S.build,'charge')>0.5&&max(S.build,'reach')>1.3&&max(S.build,'seamHalo')>0.35&&max(S.build,'storm')===0
 report.checks.oneStormAtTheDrop=dropTimes.length===1&&drop>=30&&drop<33.5&&max(S.storm,'storm')>0.6&&max(S.storm,'reach')>1.8&&max(S.storm,'surge')>0.5
 report.checks.stormPastTheBuild=max(S.storm,'aurora')>max(S.build,'aurora')+0.5
 report.checks.loudSectionBrighter=avg(S.loud,'storm')<0.1&&avg(S.loud,'reach')>avg(S.intro,'reach')+0.2&&avg(S.loud,'aurora')>avg(S.intro,'aurora')+0.4
 report.checks.breakdownCalms=avg(S.breakdown,'aurora')<avg(S.loud,'aurora')
 report.checks.settlesAfter=max(S.after,'charge')<0.02&&max(S.after,'storm')<0.02&&max(S.after,'energy')<0.02&&max(S.after,'reach')<1.02
 // 2. The drop at Low quality: same storm, simpler shaders.
 await open();await setQuality('low');await pause(500);await start()
 const low=await record(33,{31:'low-drop-31s'})
 report.low={drops:times(dropsIn(low)),maxStorm:+max(low,'storm').toFixed(3)}
 report.checks.lowQuality=report.low.drops.length===1&&report.low.maxStorm>0.6
 await setQuality('standard')
 // 3. Reduced motion: the drop is still found, the build still charges the light, but no storm,
 // surge or taller curtains.
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await open();await start()
 const reduced=await record(40)
 report.reduced={drops:times(dropsIn(reduced)),maxCharge:+max(reduced,'charge').toFixed(3),maxStorm:max(reduced,'storm'),maxReach:max(reduced,'reach'),maxSurge:max(reduced,'surge'),energyAt40:+reduced.at(-1).energy.toFixed(3)}
 report.checks.reducedMotion=report.reduced.drops.length===1&&report.reduced.maxCharge>0.3&&report.reduced.maxStorm===0&&report.reduced.maxReach===1&&report.reduced.maxSurge===0&&report.reduced.energyAt40>0.5
 await send('Emulation.setEmulatedMedia',{features:[]})
 report.errors=report.errors.filter(Boolean);report.checks.noErrors=report.errors.length===0
 const failed=Object.entries(report.checks).filter(([,v])=>!v).map(([k])=>k);report.status=failed.length?'Song shape FAIL: '+failed.join(', '):'Song shape checks PASS'
 console.log(JSON.stringify(report.low));console.log(JSON.stringify(report.reduced));console.log(JSON.stringify(report.checks));console.log(report.status)
 assert.deepEqual(report.errors,[]);assert.deepEqual(failed,[])
}finally{await writeFile(join(output,'capture.json'),JSON.stringify(report,null,2));ws?.close();browser.kill();server.kill();await new Promise(r=>setTimeout(r,500));await rm(profile,{recursive:true,force:true}).catch(()=>{});await rm(build,{recursive:true,force:true}).catch(()=>{})}
