import assert from 'node:assert/strict'
import { test } from 'node:test'
import { audioFeedback, type SwitchNotice } from '../src/components/audioFeedback.ts'
import type { CaptureState } from '../src/audio/tabCapture.ts'
import type { LocalFileState } from '../src/audio/localFile.ts'
import type { AnalysisHealth } from '../src/audio/health.ts'
const capture:CaptureState={status:'disconnected',audioTracks:0,message:'Disconnected'},local:LocalFileState={status:'empty',name:'',message:'Choose audio'},running={status:'running',message:'Running'} as AnalysisHealth
test('visible recovery distinguishes capture failure, suspension, silent connection and graph failure',()=>{
 const get=(c:Partial<CaptureState>,h=running,receiving=false)=>audioFeedback('tab',{...capture,...c},local,h,receiving)
 assert.equal(get({status:'connecting'}).action,'cancel')
 assert.equal(get({status:'unsupported',message:'Unavailable'}).action,'choose-file')
 assert.equal(get({status:'error',message:'Denied'}).action,'retry-tab')
 assert.equal(get({status:'connected'}).text,'Tab connected · waiting for sound.')
 assert.equal(get({status:'connected'},running,true).text,'Listening to your shared tab.')
 const failure=get({status:'connected'},{status:'error',message:'Graph failed'})
 assert.equal(failure.text,'Graph failed');assert.equal(failure.action,'reconnect-tab');assert.equal(failure.tone,'error')
 assert.equal(get({status:'connected'},{status:'suspended',message:'Suspended'}).action,'resume')
 assert.equal(get({status:'connected'},{status:'idle',message:'Idle'}).tone,'error')
})
test('file decode and blocked-play errors retain actionable messages without confusing pause with silence',()=>{
 const get=(l:Partial<LocalFileState>)=>audioFeedback('file',capture,{...local,...l},running,false)
 assert.equal(get({status:'error',message:'Decode failed'}).action,'choose-file')
 assert.equal(get({status:'paused',message:'Paused'}).text,'Paused')
 assert.equal(get({status:'paused',message:'Blocked',retryPlayback:true}).action,'play')
 assert.equal(get({status:'playing'}).text,'Playing local audio.')
})
test('APP02: a switch notice overrides source feedback; errors offer a file choice',()=>{
 const connected:CaptureState={...capture,status:'connected'}
 assert.equal(audioFeedback('tab',connected,local,running,true,{text:'Opening x.wav…',tone:'neutral'}).action,null)
 const failed=audioFeedback('tab',connected,local,running,true,{text:'x.wav could not be played',tone:'error'})
 assert.equal(failed.text,'x.wav could not be played');assert.equal(failed.action,'choose-file');assert.equal(failed.tone,'error')
 assert.equal(audioFeedback('tab',connected,local,running,true,null).text,'Listening to your shared tab.')
})
test('UI07: normal states show a dot and a word, no source shows nothing, problems keep the full box',()=>{
 const file=(l:Partial<LocalFileState>,h=running)=>audioFeedback('file',capture,{...local,...l},h,false).display
 const tab=(c:Partial<CaptureState>,h=running,receiving=false,notice:SwitchNotice|null=null)=>audioFeedback('tab',{...capture,...c},local,h,receiving,notice).display
 const brief=(label:string,live=false)=>({kind:'brief',label,live})
 assert.deepEqual(file({status:'empty'}),{kind:'hidden'})
 assert.deepEqual(tab({}),{kind:'hidden'})
 assert.deepEqual(file({status:'ready',message:'File selected.'}),brief('Ready to play'))
 assert.deepEqual(file({status:'playing'}),brief('Playing',true))
 assert.deepEqual(file({status:'paused',message:'Paused'}),brief('Paused'))
 assert.deepEqual(file({status:'ended',message:'Ended'}),brief('Ended'))
 assert.deepEqual(tab({status:'connected'},running,true),brief('Receiving',true))
 assert.deepEqual(tab({status:'connected'}),brief('Waiting for sound'))
 assert.deepEqual(file({status:'playing'},{status:'starting',message:'Starting'}),brief('Starting'))
 assert.deepEqual(tab({status:'connected'},{status:'starting',message:'Starting'}),brief('Starting'))
 const full={kind:'full'}
 assert.deepEqual(file({status:'error',message:'Decode failed'}),full)
 assert.deepEqual(file({status:'paused',message:'Blocked',retryPlayback:true}),full)
 assert.deepEqual(file({status:'playing'},{status:'suspended',message:'Suspended'}),full)
 assert.deepEqual(file({status:'playing'},{status:'idle',message:'Idle'}),full)
 for(const status of ['connecting','unsupported','error','ended'] as const) assert.deepEqual(tab({status,message:'x'}),full,status)
 assert.deepEqual(tab({status:'connected'},{status:'error',message:'Graph failed'}),full)
 assert.deepEqual(tab({status:'connected'},running,true,{text:'Opening x.wav…',tone:'neutral'}),full)
 assert.deepEqual(tab({status:'connected'},running,true,{text:'x.wav could not be played',tone:'error'}),full)
})
test('UI09: problem messages can be closed, analysis faults and messages in progress cannot',()=>{
 const file=(l:Partial<LocalFileState>,h=running,closed:string|null=null,notice:SwitchNotice|null=null)=>audioFeedback('file',capture,{...local,...l},h,false,notice,closed)
 const tab=(c:Partial<CaptureState>,h=running,closed:string|null=null,notice:SwitchNotice|null=null)=>audioFeedback('tab',{...capture,...c},local,h,true,notice,closed)
 const failedSwitch={text:'x.wav could not be played',tone:'error'} as const
 // Closable, and what is left once closed.
 assert.equal(file({status:'playing'},running,null,failedSwitch).closable,true)
 assert.equal(tab({status:'connected'},running,null,failedSwitch).closable,true)
 for(const [l,after] of [[{status:'error',message:'Decode failed'},{kind:'hidden'}],[{status:'paused',message:'Blocked',retryPlayback:true},{kind:'brief',label:'Paused',live:false}]] as const){
  const open=file(l);assert.equal(open.closable,true,l.message);assert.deepEqual(open.display,{kind:'full'})
  const shut=file(l,running,open.text);assert.deepEqual(shut.display,after,l.message);assert.equal(shut.closable,false);assert.equal(shut.action,null);assert.equal(shut.text,open.text)
 }
 for(const status of ['unsupported','error','ended'] as const){
  const open=tab({status,message:'Denied'});assert.equal(open.closable,true,status)
  assert.deepEqual(tab({status,message:'Denied'},running,'Denied').display,{kind:'hidden'},status)
 }
 // A different message is not hidden by an earlier close.
 assert.deepEqual(tab({status:'error',message:'Unsupported'},running,'Denied').display,{kind:'full'})
 // Not closable: analysis faults while a source is connected, and messages in progress.
 for(const health of [{status:'error',message:'Graph failed'},{status:'idle',message:'Idle'},{status:'suspended',message:'Suspended'}] as AnalysisHealth[]){
  assert.equal(file({status:'playing'},health).closable,false,health.status)
  assert.equal(tab({status:'connected'},health).closable,false,health.status)
  assert.deepEqual(tab({status:'connected'},health,health.message).display,{kind:'full'},health.status)
 }
 assert.equal(tab({status:'connecting'}).closable,false)
 assert.equal(file({status:'playing'},running,null,{text:'Opening x.wav…',tone:'neutral'}).closable,false)
 // Normal states have nothing to close.
 assert.equal(file({status:'playing'}).closable,false);assert.equal(tab({status:'connected'}).closable,false);assert.equal(file({status:'empty'}).closable,false)
})
